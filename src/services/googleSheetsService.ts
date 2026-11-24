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
  setPersistence,
  browserLocalPersistence,
  User
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  InvoiceRecord,
  ReceiptVoucher,
  BranchItem,
  ExpenseItem,
  StaffAdvanceRecord,
  SupplyInvoice,
  EndOfDayReport,
  SalesReturnRecord
} from '../types';
import { SyncQueueItem, syncQueueService } from './syncQueueService';
import { fetchWithTimeout } from './networkResilienceService';

export const DEFAULT_SPREADSHEET_ID = '1Lq1NBPGjXJV-WnjuwH4bAKY2fNtKmImyQO6FLNsLV3c';
export const STORAGE_KEY_SPREADSHEET_ID = 'mabarzi_spreadsheet_id_custom';
export const STORAGE_KEY_OAUTH_SESSION = 'mabarzi_gsheets_oauth_session_v1';
export const STORAGE_KEY_GOOGLE_ACCOUNT_HINT = 'mabarzi_gsheets_account_hint_v1';

export interface PersistedGoogleSessionInfo {
  accessToken: string | null;
  expiresAt: number;
  email: string | null;
  displayName: string | null;
  uid: string | null;
  hasValidToken: boolean;
  remainingMinutes: number;
}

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
  try {
    const custom = localStorage.getItem(STORAGE_KEY_SPREADSHEET_ID);
    return custom && custom.trim() ? custom.trim() : DEFAULT_SPREADSHEET_ID;
  } catch {
    return DEFAULT_SPREADSHEET_ID;
  }
}

export function setSpreadsheetId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!id || !id.trim() || id.trim() === DEFAULT_SPREADSHEET_ID) {
      localStorage.removeItem(STORAGE_KEY_SPREADSHEET_ID);
    } else {
      const cleaned = extractSpreadsheetId(id.trim());
      localStorage.setItem(STORAGE_KEY_SPREADSHEET_ID, cleaned);
    }
  } catch {}
}

export function getSpreadsheetUrl(): string {
  return `https://docs.google.com/spreadsheets/d/${getSpreadsheetId()}/edit`;
}

// Backward compatibility constants
export const SPREADSHEET_ID = getSpreadsheetId();
export const SPREADSHEET_URL = getSpreadsheetUrl();

// Initialize Firebase App with Persistent Browser Storage
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

function createGoogleProvider(forceAccountSelect = false, loginHint?: string): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  p.addScope('https://www.googleapis.com/auth/spreadsheets');
  const params: Record<string, string> = {};
  if (forceAccountSelect) {
    params.prompt = 'select_account';
  } else if (loginHint) {
    params.login_hint = loginHint;
  } else {
    params.prompt = 'select_account';
  }
  p.setCustomParameters(params);
  return p;
}

interface StoredOAuthPayload {
  accessToken: string;
  expiresAt: number;
  email: string;
  displayName?: string;
  uid?: string;
}

function readStoredOAuthSession(): StoredOAuthPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OAUTH_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOAuthPayload;
    if (!parsed?.accessToken || !parsed?.expiresAt) return null;
    // Consider valid if more than 60 seconds remain
    if (parsed.expiresAt <= Date.now() + 60_000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function readAccountHint(): { email: string; displayName?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GOOGLE_ACCOUNT_HINT);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistOAuthSession(payload: StoredOAuthPayload): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_OAUTH_SESSION, JSON.stringify(payload));
    if (payload.email) {
      localStorage.setItem(
        STORAGE_KEY_GOOGLE_ACCOUNT_HINT,
        JSON.stringify({ email: payload.email, displayName: payload.displayName || '' })
      );
    }
  } catch {}
}

function clearStoredAccessTokenOnly(): void {
  if (typeof window === 'undefined') return;
  cachedAccessToken = null;
  try {
    localStorage.removeItem(STORAGE_KEY_OAUTH_SESSION);
  } catch {}
}

const initialStored = readStoredOAuthSession();
let cachedAccessToken: string | null = initialStored?.accessToken || null;
let isSigningIn = false;

export const getPersistedGoogleSessionInfo = (): PersistedGoogleSessionInfo => {
  const stored = readStoredOAuthSession();
  const hint = readAccountHint();
  const fbUser = auth.currentUser;
  const activeToken = cachedAccessToken || stored?.accessToken || null;
  const expiresAt = stored?.expiresAt || 0;
  const remainingMinutes = expiresAt > Date.now() ? Math.max(1, Math.round((expiresAt - Date.now()) / 60000)) : 0;

  return {
    accessToken: activeToken,
    expiresAt,
    email: fbUser?.email || stored?.email || hint?.email || null,
    displayName: fbUser?.displayName || stored?.displayName || hint?.displayName || null,
    uid: fbUser?.uid || stored?.uid || null,
    hasValidToken: Boolean(activeToken),
    remainingMinutes
  };
};

export const hasValidAccessToken = (): boolean => {
  if (cachedAccessToken) {
    const stored = readStoredOAuthSession();
    if (!stored || stored.expiresAt > Date.now() + 60_000) {
      return true;
    }
    cachedAccessToken = null;
  }
  const stored = readStoredOAuthSession();
  if (stored?.accessToken) {
    cachedAccessToken = stored.accessToken;
    return true;
  }
  return false;
};

export const initAuth = (
  onAuthSuccess?: (user: { email: string; displayName?: string; uid?: string }, token: string) => void,
  onAuthFailure?: () => void
) => {
  // Immediately hydrate UI from persisted localStorage session before async Firebase settles
  const persisted = getPersistedGoogleSessionInfo();
  if (persisted.hasValidToken && persisted.accessToken && persisted.email) {
    cachedAccessToken = persisted.accessToken;
    if (onAuthSuccess) {
      onAuthSuccess(
        {
          email: persisted.email,
          displayName: persisted.displayName || undefined,
          uid: persisted.uid || undefined
        },
        persisted.accessToken
      );
    }
  }

  return onAuthStateChanged(auth, async (user: User | null) => {
    const stored = readStoredOAuthSession();
    if (stored?.accessToken) {
      cachedAccessToken = stored.accessToken;
    }

    if (user && cachedAccessToken) {
      if (onAuthSuccess) {
        onAuthSuccess(
          {
            email: user.email || stored?.email || '',
            displayName: user.displayName || stored?.displayName,
            uid: user.uid
          },
          cachedAccessToken
        );
      }
    } else if (stored?.accessToken && stored.email) {
      // Keep cached OAuth token alive even while Firebase finishes background check
      if (onAuthSuccess) {
        onAuthSuccess(
          {
            email: stored.email,
            displayName: stored.displayName,
            uid: stored.uid
          },
          stored.accessToken
        );
      }
    } else if (!isSigningIn) {
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (
  forceAccountSelect = false
): Promise<{ user: User; accessToken: string } | null> => {
  if (isSigningIn) {
    return null;
  }

  try {
    isSigningIn = true;
    const hint = readAccountHint();
    const provider = createGoogleProvider(forceAccountSelect, hint?.email);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('تعذر استخراج رمز وصول Google Sheets من جلسة المصادقة');
    }
    cachedAccessToken = credential.accessToken;
    persistOAuthSession({
      accessToken: credential.accessToken,
      // Standard Google OAuth access token lasts 60 minutes; cache safely for 55 minutes
      expiresAt: Date.now() + 55 * 60 * 1000,
      email: result.user.email || hint?.email || '',
      displayName: result.user.displayName || undefined,
      uid: result.user.uid
    });
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    const code = error?.code || '';
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/user-cancelled'
    ) {
      // User closed or cancelled the OAuth popup intentionally; treat as a clean cancellation.
      return null;
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('تم حظر نافذة تسجيل الدخول المنبثقة من المتصفح — يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً');
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('تعذر الاتصال بخدمة Google بسبب ضعف أو انقطاع الإنترنت');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('نطاق التشغيل الحالي غير مفعل في إعدادات المصادقة — يرجى فتح التطبيق من الرابط الرسمي المعتمد');
    }
    throw new Error(error?.message || 'تعذر إتمام تسجيل الدخول بحساب Google حالياً');
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  if (cachedAccessToken) {
    const stored = readStoredOAuthSession();
    if (!stored || stored.expiresAt > Date.now() + 60_000) {
      return cachedAccessToken;
    }
    cachedAccessToken = null;
  }
  const stored = readStoredOAuthSession();
  if (stored?.accessToken) {
    cachedAccessToken = stored.accessToken;
    return stored.accessToken;
  }
  return null;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  clearStoredAccessTokenOnly();
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY_GOOGLE_ACCOUNT_HINT);
    } catch {}
  }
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
    throw new Error('جلسة Google Sheets غير نشطة — يرجى ربط أو تجديد الجلسة من أيقونة المزامنة');
  }

  const encodedSheet = encodeURIComponent(sheetName);
  const activeId = getSpreadsheetId();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/${encodedSheet}!A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const res = await fetchWithTimeout(
    url,
    {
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
    },
    8000
  );

  if (res.status === 401) {
    clearStoredAccessTokenOnly();
    throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
  }

  if (!res.ok) {
    const errText = await res.text();
    // If sheet doesn't exist, try appending to default Sheet1
    if (res.status === 400 && errText.includes('Unable to parse range')) {
      const fallbackUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED`;
      const fallbackRes = await fetchWithTimeout(
        fallbackUrl,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            values: [[sheetName, ...rowValues]]
          })
        },
        8000
      );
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
        p.channelDestination || (p.channelType === 'bank' ? 'حساب مصرفي' : `صندوق ${p.branchName || 'الفرع'}`),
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
        p.varianceStatus || 'مطابق تماماً',
        p.depositChannelName || '',
        p.depositReferenceNumber || '',
        p.depositorName || '',
        p.custodyCleared ? 'مخلى العهدة' : 'قيد الانتظار'
      ]);

    case 'bank_deposit':
      return await appendRowToSheet('إيداعات_وإخلاء_العهدة', [
        p.date || new Date().toISOString().slice(0, 16).replace('T', ' '),
        p.branchName || '',
        p.bankName || '',
        p.amountYER || 0,
        p.referenceNumber || '',
        p.depositorName || '',
        p.status || 'بانتظار التأكيد',
        p.notes || ''
      ]);

    case 'sales_return':
      return await appendRowToSheet('مردودات_المبيعات', [
        p.returnNumber || p.id || '',
        p.createdAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
        p.originalInvoiceNumber || '',
        p.customerName || '',
        p.branchName || '',
        p.returnAmountYER || 0,
        p.currency || 'YER',
        p.returnAmountInCurrency || p.returnAmountYER || 0,
        p.refundChannelType === 'حساب_مصرفي'
          ? `${p.bankAccountName || 'مصرف'} (${p.bankReferenceNumber || ''})`
          : (p.cashTillName || 'صندوق الفرع'),
        p.reason || '',
        p.recordedBy || '',
        p.approvedBy || ''
      ]);

    default:
      return true;
  }
}

/**
 * تصدير فوري ومباشر لعنصر محدد إلى Google Sheets مع ضمان النسخ والتسجيل
 */
export async function exportImmediateToGoogleSheets(
  entity: 'invoice' | 'receipt' | 'expense' | 'supply_invoice' | 'staff' | 'advance' | 'eod_report' | 'sales_return',
  data: any
): Promise<{ success: boolean; message: string; method: 'api' | 'clipboard' }> {
  try {
    const token = await getAccessToken();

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
          data.channelDestination || (data.channelType === 'bank' ? 'حساب مصرفي' : `صندوق ${data.branchName || 'الفرع'}`),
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
      } else if (entity === 'advance') {
        sheetName = 'السلف_والمسحوبات';
        rowValues = [
          data.id || '',
          data.date || new Date().toISOString().slice(0, 10),
          data.staffName || '',
          data.amountYER || 0,
          data.type || 'سلفة شخصية',
          data.monthlyDeductionYER || 0,
          data.repaymentStatus || 'قيد الخصم'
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
          data.varianceStatus || 'مطابق تماماً',
          data.depositChannelName || '',
          data.depositReferenceNumber || '',
          data.depositorName || '',
          data.custodyCleared ? 'مخلى العهدة' : 'قيد الانتظار',
          data.salesReturnsYER || 0,
          data.netCashFlowSAR || 0,
          data.netCashFlowUSD || 0,
          data.advancesPaidYER || 0,
          data.supplyPurchasesYER || 0
        ];
      } else if (entity === 'sales_return') {
        sheetName = 'مردودات_المبيعات';
        rowValues = [
          data.returnNumber || data.id || '',
          data.createdAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
          data.originalInvoiceNumber || '',
          data.customerName || '',
          data.branchName || '',
          data.returnAmountYER || 0,
          data.currency || 'YER',
          data.returnAmountInCurrency || data.returnAmountYER || 0,
          data.refundChannelType === 'حساب_مصرفي'
            ? `${data.bankAccountName || 'مصرف'} (${data.bankReferenceNumber || ''})`
            : (data.cashTillName || 'صندوق الفرع'),
          data.reason || '',
          data.recordedBy || '',
          data.approvedBy || ''
        ];
      }

      await appendRowToSheet(sheetName, rowValues);
      return {
        success: true,
        message: `تم إدراج الصف تلقائياً في ورقة [${sheetName}] بجدول Google Sheets`,
        method: 'api'
      };
    }
  } catch (err: any) {
    console.warn('Sheets API background append deferred to queue:', err);
  }

  // Enqueue in persistent offline-first queue (without interrupting user with OAuth popups) + clipboard fallback
  try {
    syncQueueService.enqueue(entity, 'create', data);
  } catch {}

  try {
    const rowText = Object.values(data).filter(v => typeof v === 'string' || typeof v === 'number').join('\t');
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(rowText);
    }
  } catch {}

  return {
    success: true,
    message: 'تم الحفظ محلياً وفي طابور المزامنة ونسخ السطر (اربط Google مرة واحدة من أيقونة المزامنة للترحيل الآلي)',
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

/**
 * ترحيل وإغلاق كافة حركات الوردية / اليوم دفعة واحدة إلى Google Sheets مع ضمان الجدولة عند عدم توفر اتصال
 */
export async function exportShiftClosureToGoogleSheets(payload: {
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  advances: StaffAdvanceRecord[];
  supplyInvoices: SupplyInvoice[];
  salesReturns?: SalesReturnRecord[];
  eodReport: EndOfDayReport;
}): Promise<{
  syncedToApi: boolean;
  exportedCounts: {
    invoices: number;
    receipts: number;
    expenses: number;
    advances: number;
    supplyInvoices: number;
    salesReturns: number;
    total: number;
  };
  queuedCount: number;
  message: string;
}> {
  const { invoices, receipts, expenses, advances, supplyInvoices, salesReturns = [], eodReport } = payload;
  const token = await getAccessToken();

  let syncedInvoices = 0;
  let syncedReceipts = 0;
  let syncedExpenses = 0;
  let syncedAdvances = 0;
  let syncedSupplies = 0;
  let syncedReturns = 0;
  let queuedCount = 0;

  const tryPushOrQueue = async (
    entity: SyncQueueItem['entity'],
    sheetName: string,
    rowValues: (string | number)[],
    rawRecord: any
  ): Promise<boolean> => {
    if (token && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        await appendRowToSheet(sheetName, rowValues);
        return true;
      } catch {
        syncQueueService.enqueue(entity, 'create', rawRecord);
        queuedCount++;
        return false;
      }
    } else {
      syncQueueService.enqueue(entity, 'create', rawRecord);
      queuedCount++;
      return false;
    }
  };

  for (const inv of invoices) {
    const ok = await tryPushOrQueue(
      'invoice',
      'الفواتير',
      [
        inv.invoiceNumber || inv.id,
        inv.createdAt || eodReport.date,
        inv.customerName || 'عميل نقدي',
        inv.customerPhone || '',
        inv.branchName || eodReport.branchName,
        inv.paymentTerm || 'نقداً',
        inv.totalYER || 0,
        inv.paidYER || 0,
        inv.remainingYER || 0,
        inv.status || 'جاهز للتسليم',
        `إغلاق دوام (${eodReport.reportNumber})`
      ],
      inv
    );
    if (ok) syncedInvoices++;
  }

  for (const rec of receipts) {
    const ok = await tryPushOrQueue(
      'receipt',
      'سندات_القبض',
      [
        rec.voucherNumber || rec.id,
        rec.date || eodReport.date,
        rec.partyName || '',
        rec.amountYER || 0,
        rec.branchName || eodReport.branchName,
        rec.channelDestination || `صندوق ${rec.branchName || eodReport.branchName}`,
        rec.receivedBy || eodReport.cashierName,
        rec.notes || ''
      ],
      rec
    );
    if (ok) syncedReceipts++;
  }

  for (const exp of expenses) {
    const ok = await tryPushOrQueue(
      'expense',
      'المصروفات',
      [
        exp.id || '',
        exp.date || eodReport.date,
        exp.title || '',
        exp.amountYER || 0,
        exp.category || 'تشغيلي',
        exp.branchName || eodReport.branchName,
        exp.notes || ''
      ],
      exp
    );
    if (ok) syncedExpenses++;
  }

  for (const adv of advances) {
    const ok = await tryPushOrQueue(
      'advance',
      'السلف_والمسحوبات',
      [
        adv.id || '',
        adv.date || eodReport.date,
        adv.staffName || '',
        adv.amountYER || 0,
        adv.type || 'سلفة شخصية',
        adv.monthlyDeductionYER || 0,
        adv.repaymentStatus || 'قيد الخصم'
      ],
      adv
    );
    if (ok) syncedAdvances++;
  }

  for (const sup of supplyInvoices) {
    const ok = await tryPushOrQueue(
      'supply_invoice',
      'فواتير_المشتريات_والموردين',
      [
        sup.invoiceNumber || sup.id,
        sup.date || eodReport.date,
        sup.supplierName || '',
        sup.itemsDescription || '',
        sup.totalAmountYER || 0,
        sup.paidAmountYER || 0,
        sup.remainingAmountYER || 0,
        sup.branchName || eodReport.branchName
      ],
      sup
    );
    if (ok) syncedSupplies++;
  }

  for (const ret of salesReturns) {
    const ok = await tryPushOrQueue(
      'sales_return',
      'مردودات_المبيعات',
      [
        ret.returnNumber || ret.id,
        ret.createdAt || eodReport.date,
        ret.originalInvoiceNumber || '',
        ret.customerName || '',
        ret.branchName || eodReport.branchName,
        ret.returnAmountYER || 0,
        ret.currency || 'YER',
        ret.returnAmountInCurrency || ret.returnAmountYER || 0,
        ret.refundChannelType === 'حساب_مصرفي'
          ? `${ret.bankAccountName || 'مصرف'} (${ret.bankReferenceNumber || ''})`
          : (ret.cashTillName || `صندوق ${ret.branchName || eodReport.branchName}`),
        ret.reason || '',
        ret.recordedBy || eodReport.cashierName,
        ret.approvedBy || ''
      ],
      ret
    );
    if (ok) syncedReturns++;
  }

  const eodOk = await tryPushOrQueue(
    'eod_report',
    'إغلاق_نهاية_الدوام',
    [
      eodReport.reportNumber,
      eodReport.date,
      eodReport.branchName,
      eodReport.cashierName,
      eodReport.totalSalesYER,
      eodReport.cashSalesYER,
      eodReport.creditSalesYER,
      eodReport.insuranceSalesYER,
      eodReport.receiptsCollectedYER,
      eodReport.expensesPaidYER,
      eodReport.netCashFlowYER,
      eodReport.actualCountedCashYER,
      eodReport.cashVarianceYER,
      eodReport.varianceStatus,
      eodReport.depositChannelName || '',
      eodReport.depositReferenceNumber || '',
      eodReport.depositorName || '',
      eodReport.custodyCleared ? 'مخلى العهدة' : 'قيد الانتظار',
      eodReport.salesReturnsYER || 0,
      eodReport.netCashFlowSAR || 0,
      eodReport.netCashFlowUSD || 0,
      eodReport.advancesPaidYER || 0,
      eodReport.supplyPurchasesYER || 0
    ],
    eodReport
  );

  if (eodReport.custodyCleared && eodReport.depositReferenceNumber) {
    await tryPushOrQueue(
      'bank_deposit',
      'إيداعات_وإخلاء_العهدة',
      [
        eodReport.custodyClearedAt || eodReport.date,
        eodReport.branchName,
        eodReport.depositChannelName || 'تسليم نقدي',
        eodReport.depositedAmountYER ?? eodReport.actualCountedCashYER,
        eodReport.depositReferenceNumber,
        eodReport.depositorName || eodReport.cashierName,
        eodReport.depositChannelType === 'cash_handover' ? 'مسلم نقداً للإدارة' : 'بانتظار مطابقة المحاسب',
        `إخلاء عهدة وردية ${eodReport.reportNumber}`
      ],
      {
        date: eodReport.custodyClearedAt || eodReport.date,
        branchName: eodReport.branchName,
        bankName: eodReport.depositChannelName || 'تسليم نقدي',
        amountYER: eodReport.depositedAmountYER ?? eodReport.actualCountedCashYER,
        referenceNumber: eodReport.depositReferenceNumber,
        depositorName: eodReport.depositorName || eodReport.cashierName,
        status: eodReport.depositChannelType === 'cash_handover' ? 'مؤكد ومطابق' : 'بانتظار التأكيد',
        notes: `إخلاء عهدة وردية ${eodReport.reportNumber}`
      }
    );
  }

  const syncedRows = syncedInvoices + syncedReceipts + syncedExpenses + syncedAdvances + syncedSupplies + syncedReturns;
  const totalMovements = invoices.length + receipts.length + expenses.length + advances.length + supplyInvoices.length + salesReturns.length;
  const syncedToApi = Boolean(token) && eodOk && queuedCount === 0;

  return {
    syncedToApi,
    exportedCounts: {
      invoices: invoices.length,
      receipts: receipts.length,
      expenses: expenses.length,
      advances: advances.length,
      supplyInvoices: supplyInvoices.length,
      salesReturns: salesReturns.length,
      total: totalMovements
    },
    queuedCount,
    message: syncedToApi
      ? `تم إغلاق الدوام وترحيل جميع الحركات (${syncedRows} حركة + تقرير الإغلاق) فوراً إلى Google Sheets وتصفير الواجهة!`
      : `تم إغلاق الدوام وتصفير الواجهة، وحفظ ${totalMovements} حركة مع تقرير الإغلاق في طابور المزامنة الآلية مع Google Sheets`
  };
}
