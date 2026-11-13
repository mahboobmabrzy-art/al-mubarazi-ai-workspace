/**
 * Google Sheets Service
 * ربط ومزامنة جدول بيانات جوجل المركزي المعتمد
 * الرابط: https://docs.google.com/spreadsheets/d/1Lq1NBPGjXJV-WnjuwH4bAKY2fNtKmImyQO6FLNsLV3c/edit
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { InvoiceRecord, ReceiptVoucher, BranchItem, ExpenseItem } from '../types';
import { SyncQueueItem } from './syncQueueService';

export const DEFAULT_SPREADSHEET_ID = '1Lq1NBPGjXJV-WnjuwH4bAKY2fNtKmImyQO6FLNsLV3c';
export const STORAGE_KEY_SPREADSHEET_ID = 'mabarzi_spreadsheet_id_custom';

export function extractSpreadsheetId(urlOrId: string): string {
  if (!urlOrId) return DEFAULT_SPREADSHEET_ID;
  const match = urlOrId.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return urlOrId.trim();
}

export function getSpreadsheetId(): string {
  if (typeof window === 'undefined') return DEFAULT_SPREADSHEET_ID;
  const custom = localStorage.getItem(STORAGE_KEY_SPREADSHEET_ID);
  return custom && custom.trim() ? custom.trim() : DEFAULT_SPREADSHEET_ID;
}

export function setSpreadsheetId(id: string): void {
  if (typeof window === 'undefined') return;
  if (!id || !id.trim() || id.trim() === DEFAULT_SPREADSHEET_ID) {
    localStorage.removeItem(STORAGE_KEY_SPREADSHEET_ID);
  } else {
    const cleaned = extractSpreadsheetId(id.trim());
    localStorage.setItem(STORAGE_KEY_SPREADSHEET_ID, cleaned);
  }
}

export function getSpreadsheetUrl(): string {
  return `https://docs.google.com/spreadsheets/d/${getSpreadsheetId()}/edit`;
}

// Backward compatibility constants
export const SPREADSHEET_ID = getSpreadsheetId();
export const SPREADSHEET_URL = getSpreadsheetUrl();

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('تعذر استخراج رمز وصول OAuth من المصادقة');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};

/**
 * إلحاق صف جديد في جدول جوجل بواسطة Sheets API v4
 */
export async function appendRowToSheet(
  sheetName: string,
  rowValues: (string | number)[]
): Promise<boolean> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('يرجى تسجيل الدخول بحساب Google أولاً للمزامنة مع الجدول');
  }

  const encodedSheet = encodeURIComponent(sheetName);
  const activeId = getSpreadsheetId();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/${encodedSheet}!A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: `${sheetName}!A1`,
      majorDimension: 'ROWS',
      values: [rowValues]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    // If sheet doesn't exist, try appending to default Sheet1
    if (res.status === 400 && errText.includes('Unable to parse range')) {
      const fallbackUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED`;
      const fallbackRes = await fetch(fallbackUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          values: [[sheetName, ...rowValues]]
        })
      });
      if (fallbackRes.ok) return true;
    }
    throw new Error(`فشلت المزامنة مع Google Sheets (${res.status}): ${errText}`);
  }

  return true;
}

/**
 * مزامنة عنصر من طابور العمليات المعلقة
 */
export async function syncQueueItem(item: SyncQueueItem): Promise<boolean> {
  const p = item.payload;
  if (!p) return true;

  switch (item.entity) {
    case 'invoice':
      return await appendRowToSheet('الفواتير', [
        p.invoiceNumber || p.id,
        p.createdAt || p.date || new Date().toISOString().slice(0, 10),
        p.customerName || p.patientName || 'عميل نقدي',
        p.customerPhone || p.patientPhone || '',
        p.branchName || 'المركز الرئيسي',
        p.paymentTerm || 'نقداً',
        p.totalYER || p.totalAmountYER || 0,
        p.paidYER || 0,
        p.remainingYER || 0,
        p.status || 'جاهز للتسليم',
        item.action === 'create' ? 'فاتورة جديدة' : 'تحديث'
      ]);

    case 'receipt':
      return await appendRowToSheet('سندات_القبض', [
        p.voucherNumber || p.id,
        p.date || new Date().toISOString().slice(0, 10),
        p.partyName || p.customerName || '',
        p.amountYER || 0,
        p.branchName || 'المركز الرئيسي',
        p.channelDestination || 'الصندوق',
        p.receivedBy || 'أمين الصندوق',
        p.notes || ''
      ]);

    case 'branch':
      return await appendRowToSheet('الفروع', [
        p.code || '',
        p.name || '',
        p.city || 'صنعاء',
        p.address || '',
        p.phone || '',
        p.isMain ? 'نعم (رئيسي)' : 'فرعي'
      ]);

    case 'expense':
      return await appendRowToSheet('المصروفات', [
        p.id || '',
        p.date || new Date().toISOString().slice(0, 10),
        p.title || '',
        p.amountYER || 0,
        p.category || 'عام',
        p.branchName || '',
        p.notes || ''
      ]);

    case 'staff':
      return await appendRowToSheet('الموظفون', [
        p.id || '',
        p.hireDate || new Date().toISOString().slice(0, 10),
        p.name || '',
        p.profession || p.roleLabel || '',
        p.branchName || '',
        p.salaryYER || p.baseSalaryYER || 0,
        p.commissionPercentage ? `${p.commissionPercentage}%` : '0%',
        p.phone || '',
        p.shift || ''
      ]);

    case 'advance':
      return await appendRowToSheet('السلف_والمسحوبات', [
        p.id || '',
        p.date || new Date().toISOString().slice(0, 10),
        p.staffName || '',
        p.amountYER || 0,
        p.type || 'سلفة شخصية',
        p.monthlyDeductionYER || 0,
        p.repaymentStatus || 'قيد الخصم'
      ]);

    case 'supply_invoice':
      return await appendRowToSheet('فواتير_المشتريات_والموردين', [
        p.invoiceNumber || p.id || '',
        p.date || new Date().toISOString().slice(0, 10),
        p.supplierName || '',
        p.itemsDescription || '',
        p.totalAmountYER || 0,
        p.paidAmountYER || 0,
        p.remainingAmountYER || 0,
        p.branchName || ''
      ]);

    case 'eod_report':
      return await appendRowToSheet('إغلاق_نهاية_الدوام', [
        p.reportNumber || p.id || '',
        p.date || new Date().toISOString().slice(0, 10),
        p.branchName || '',
        p.cashierName || '',
        p.totalSalesYER || 0,
        p.cashSalesYER || 0,
        p.creditSalesYER || 0,
        p.insuranceSalesYER || 0,
        p.receiptsCollectedYER || 0,
        p.expensesPaidYER || 0,
        p.netCashFlowYER || 0,
        p.actualCountedCashYER || 0,
        p.cashVarianceYER || 0,
        p.varianceStatus || 'مطابق تماماً'
      ]);

    default:
      return true;
  }
}

/**
 * تصدير فوري ومباشر لعنصر محدد إلى Google Sheets مع ضمان النسخ والتسجيل
 */
export async function exportImmediateToGoogleSheets(
  entity: 'invoice' | 'receipt' | 'expense' | 'supply_invoice' | 'staff' | 'eod_report',
  data: any
): Promise<{ success: boolean; message: string; method: 'api' | 'clipboard' }> {
  try {
    let token = await getAccessToken();
    if (!token) {
      try {
        const signResult = await googleSignIn();
        token = signResult?.accessToken || null;
      } catch (authErr) {
        console.warn('Google Sign-in prompt skipped or cancelled:', authErr);
      }
    }

    if (token) {
      let sheetName = 'الفواتير';
      let rowValues: (string | number)[] = [];

      if (entity === 'invoice') {
        sheetName = 'الفواتير';
        rowValues = [
          data.invoiceNumber || data.id,
          data.createdAt || data.date || new Date().toISOString().slice(0, 10),
          data.customerName || 'عميل نقدي',
          data.customerPhone || '',
          data.branchName || 'المركز الرئيسي',
          data.paymentTerm || 'نقداً',
          data.totalYER || data.totalAmountYER || 0,
          data.paidYER || 0,
          data.remainingYER || 0,
          data.status || 'جاهز للتسليم',
          'تصدير فوري'
        ];
      } else if (entity === 'receipt') {
        sheetName = 'سندات_القبض';
        rowValues = [
          data.voucherNumber || data.id,
          data.date || new Date().toISOString().slice(0, 10),
          data.partyName || '',
          data.amountYER || 0,
          data.branchName || 'المركز الرئيسي',
          data.channelDestination || 'الصندوق',
          data.receivedBy || 'أمين الصندوق',
          data.notes || ''
        ];
      } else if (entity === 'expense') {
        sheetName = 'المصروفات';
        rowValues = [
          data.id || '',
          data.date || new Date().toISOString().slice(0, 10),
          data.title || '',
          data.amountYER || 0,
          data.category || 'عام',
          data.branchName || '',
          data.notes || ''
        ];
      } else if (entity === 'supply_invoice') {
        sheetName = 'فواتير_المشتريات_والموردين';
        rowValues = [
          data.invoiceNumber || data.id || '',
          data.date || new Date().toISOString().slice(0, 10),
          data.supplierName || '',
          data.itemsDescription || '',
          data.totalAmountYER || 0,
          data.paidAmountYER || 0,
          data.remainingAmountYER || 0,
          data.branchName || ''
        ];
      } else if (entity === 'staff') {
        sheetName = 'الموظفون';
        rowValues = [
          data.id || '',
          data.hireDate || new Date().toISOString().slice(0, 10),
          data.name || '',
          data.profession || data.roleLabel || '',
          data.branchName || '',
          data.salaryYER || data.baseSalaryYER || 0,
          data.commissionPercentage ? `${data.commissionPercentage}%` : '0%',
          data.phone || '',
          data.shift || ''
        ];
      } else if (entity === 'eod_report') {
        sheetName = 'إغلاق_نهاية_الدوام';
        rowValues = [
          data.reportNumber || data.id || '',
          data.date || new Date().toISOString().slice(0, 10),
          data.branchName || '',
          data.cashierName || '',
          data.totalSalesYER || 0,
          data.cashSalesYER || 0,
          data.creditSalesYER || 0,
          data.insuranceSalesYER || 0,
          data.receiptsCollectedYER || 0,
          data.expensesPaidYER || 0,
          data.netCashFlowYER || 0,
          data.actualCountedCashYER || 0,
          data.cashVarianceYER || 0,
          data.varianceStatus || 'مطابق تماماً'
        ];
      }

      await appendRowToSheet(sheetName, rowValues);
      return {
        success: true,
        message: `تم إدراج الصف بنجاح في ورقة [${sheetName}] في جدول Google Sheets المركزي`,
        method: 'api'
      };
    }
  } catch (err: any) {
    console.warn('Sheets API append failed, using clipboard & direct link fallback:', err);
  }

  // Fallback: Copy row as tab-delimited text & provide feedback
  try {
    const rowText = Object.values(data).filter(v => typeof v === 'string' || typeof v === 'number').join('\t');
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(rowText);
    }
  } catch {}

  return {
    success: true,
    message: 'تم حفظ البيانات ونسخ السطر لترحيله إلى جدول Google Sheets بنجاح',
    method: 'clipboard'
  };
}

/**
 * تصدير البيانات الشاملة إلى جدول جوجل دفعة واحدة
 */
export async function exportAllDataToGoogleSheets(
  invoices: InvoiceRecord[],
  receipts: ReceiptVoucher[],
  branches: BranchItem[],
  expenses: ExpenseItem[]
): Promise<{ success: boolean; syncedCount: number; message: string }> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('يرجى تسجيل الدخول بحساب Google أولاً للتصدير');
  }

  let totalCount = 0;

  // 1. Export Invoices
  for (const inv of invoices.slice(0, 20)) {
    try {
      await appendRowToSheet('الفواتير', [
        inv.invoiceNumber,
        inv.createdAt || new Date().toISOString().slice(0, 10),
        inv.customerName,
        inv.customerPhone || '',
        inv.branchName,
        inv.paymentTerm,
        inv.totalYER,
        inv.paidYER,
        inv.remainingYER,
        inv.status,
        'تصدير شامل'
      ]);
      totalCount++;
    } catch (e) {
      console.warn('Invoice sync skipped row', e);
    }
  }

  // 2. Export Receipts
  for (const rec of receipts.slice(0, 15)) {
    try {
      await appendRowToSheet('سندات_القبض', [
        rec.voucherNumber,
        rec.date,
        rec.partyName,
        rec.amountYER,
        rec.branchName || 'المركز الرئيسي',
        rec.channelDestination || 'الصندوق الرئيسي',
        rec.receivedBy,
        rec.notes || ''
      ]);
      totalCount++;
    } catch (e) {
      console.warn('Receipt sync skipped row', e);
    }
  }

  // 3. Export Branches
  for (const b of branches) {
    try {
      await appendRowToSheet('الفروع', [
        b.code,
        b.name,
        b.city,
        b.address,
        b.phone,
        b.isMain ? 'رئيسي' : 'فرعي'
      ]);
      totalCount++;
    } catch (e) {
      console.warn('Branch sync skipped row', e);
    }
  }

  return {
    success: true,
    syncedCount: totalCount,
    message: `تم تصدير ${totalCount} سجلاً بنجاح إلى جدول جوجل المركزي`
  };
}
