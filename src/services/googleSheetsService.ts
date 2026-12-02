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

const knownSpreadsheetTabsCache = new Map<string, Set<string>>();

export const MONTHLY_BRANCH_HEADERS = [
  'معرف السجل',
  'التاريخ',
  'نوع الحركة',
  'المرجع / الرقم',
  'الطرف / العميل / المورد',
  'رقم الجوال',
  'التفاصيل / البيان',
  'الفرع',
  'القناة المالية',
  'المبلغ الإجمالي (ر.ي)',
  'المدفوع / الوارد (ر.ي)',
  'المتبقي / الصادر (ر.ي)',
  'الحالة / الاعتماد',
  'وقت الترحيل'
];

export function extractMonthKey(rawDate?: string): string {
  const s = String(rawDate || '').trim();
  const isoMatch = s.match(/(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  }
  const slashMatch = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}`;
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function sanitizeSheetTitle(rawTitle: string): string {
  const cleaned = String(rawTitle || '')
    .replace(/[\[\]\*\?:\/\\]/g, '-')
    .replace(/^'+|'+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'الفرع').slice(0, 95);
}

export function getMonthlyBranchSheetTitle(branchName?: string, rawDate?: string): string {
  const raw = String(branchName || '').trim();
  const isGlobal =
    !raw ||
    raw === 'all' ||
    raw === 'كافة الفروع' ||
    raw === 'كافة فروع صنعاء' ||
    raw === 'كافة الفروع والإدارات' ||
    raw === 'جميع فروع صنعاء';
  const resolvedBranch = isGlobal ? 'الإدارة العامة' : raw;
  const monthKey = extractMonthKey(rawDate);
  return sanitizeSheetTitle(`${resolvedBranch}_${monthKey}`);
}

function escapeA1SheetName(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

async function ensureSheetExists(
  activeId: string,
  sheetTitle: string,
  token: string,
  forceRefresh = false
): Promise<void> {
  let tabSet = knownSpreadsheetTabsCache.get(activeId);
  if (!tabSet || forceRefresh) {
    const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}?fields=sheets.properties(sheetId,title)`;
    const metaRes = await fetchWithTimeout(
      metaUrl,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      },
      8000
    );
    if (metaRes.status === 401) {
      clearStoredAccessTokenOnly();
      throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
    }
    if (!metaRes.ok) {
      const errText = await metaRes.text();
      throw new Error(`تعذر قراءة أوراق جدول Google (${metaRes.status}): ${errText}`);
    }
    const metaJson = (await metaRes.json()) as {
      sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
    };
    tabSet = new Set(
      (metaJson.sheets || [])
        .map((s) => s.properties?.title)
        .filter((t): t is string => Boolean(t))
    );
    knownSpreadsheetTabsCache.set(activeId, tabSet);
  }

  if (tabSet.has(sheetTitle)) return;

  const createUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}:batchUpdate`;
  const createRes = await fetchWithTimeout(
    createUrl,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: sheetTitle,
                rightToLeft: true
              }
            }
          }
        ]
      })
    },
    8000
  );

  if (createRes.status === 401) {
    clearStoredAccessTokenOnly();
    throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
  }

  if (!createRes.ok) {
    const errText = await createRes.text();
    if (errText.includes('already exists')) {
      tabSet.add(sheetTitle);
      return;
    }
    throw new Error(`تعذر إنشاء ورقة الشهر للفرع [${sheetTitle}] (${createRes.status}): ${errText}`);
  }

  tabSet.add(sheetTitle);
}

export interface MonthlySheetEntry {
  key: string;
  row: (string | number)[];
}

/**
 * كتابة وتحديث السجلات في الورقة الشهرية الموحدة للفرع دون حذف البيانات السابقة أو تكرار الصفوف
 */
export async function upsertRowsToMonthlyBranchSheet(
  sheetTitle: string,
  entries: MonthlySheetEntry[],
  headers: string[] = MONTHLY_BRANCH_HEADERS
): Promise<{ updated: number; appended: number }> {
  if (entries.length === 0) return { updated: 0, appended: 0 };

  const token = await getAccessToken();
  if (!token) {
    throw new Error('جلسة Google Sheets غير نشطة — يرجى ربط أو تجديد الجلسة من أيقونة المزامنة');
  }

  const activeId = getSpreadsheetId();
  await ensureSheetExists(activeId, sheetTitle, token);

  // Deduplicate incoming batch by key (latest payload wins)
  const dedupedMap = new Map<string, MonthlySheetEntry>();
  for (const entry of entries) {
    if (!entry.key) continue;
    dedupedMap.set(entry.key, entry);
  }
  const dedupedEntries = Array.from(dedupedMap.values());
  if (dedupedEntries.length === 0) return { updated: 0, appended: 0 };

  const encodedRange = encodeURIComponent(`${escapeA1SheetName(sheetTitle)}!A:A`);
  const readUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/${encodedRange}`;
  let readRes = await fetchWithTimeout(
    readUrl,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    },
    8000
  );

  if (readRes.status === 401) {
    clearStoredAccessTokenOnly();
    throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
  }

  if (!readRes.ok && readRes.status === 400) {
    // Cache might be stale if tab was manually renamed/deleted; refresh and re-ensure
    await ensureSheetExists(activeId, sheetTitle, token, true);
    readRes = await fetchWithTimeout(
      readUrl,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      },
      8000
    );
  }

  if (!readRes.ok) {
    const errText = await readRes.text();
    throw new Error(`تعذر قراءة ورقة [${sheetTitle}] (${readRes.status}): ${errText}`);
  }

  const readJson = (await readRes.json()) as { values?: string[][] };
  const colA = readJson.values || [];
  const isSheetEmpty = colA.length === 0;

  const existingRowByKey = new Map<string, number>();
  colA.forEach((cellRow, idx) => {
    const k = String(cellRow?.[0] || '').trim();
    if (k && idx > 0) {
      existingRowByKey.set(k, idx + 1);
    } else if (k && idx === 0 && k !== headers[0]) {
      existingRowByKey.set(k, 1);
    }
  });

  const colCount = headers.length;
  const lastColLetter = String.fromCharCode(64 + colCount); // e.g., N for 14 columns
  const normalizeRow = (entry: MonthlySheetEntry): (string | number)[] => {
    const out: (string | number)[] = [entry.key, ...entry.row];
    while (out.length < colCount) out.push('');
    return out.slice(0, colCount);
  };

  const updateData: Array<{ range: string; values: (string | number)[][] }> = [];
  const appendRows: (string | number)[][] = [];

  if (isSheetEmpty) {
    appendRows.push(headers);
  }

  for (const entry of dedupedEntries) {
    const normalized = normalizeRow(entry);
    const existingRowNum = existingRowByKey.get(entry.key);
    if (existingRowNum) {
      updateData.push({
        range: `${escapeA1SheetName(sheetTitle)}!A${existingRowNum}:${lastColLetter}${existingRowNum}`,
        values: [normalized]
      });
    } else {
      appendRows.push(normalized);
    }
  }

  if (updateData.length > 0) {
    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values:batchUpdate`;
    const batchRes = await fetchWithTimeout(
      batchUrl,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updateData
        })
      },
      10000
    );
    if (batchRes.status === 401) {
      clearStoredAccessTokenOnly();
      throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
    }
    if (!batchRes.ok) {
      const errText = await batchRes.text();
      throw new Error(`فشل تحديث السجلات في [${sheetTitle}] (${batchRes.status}): ${errText}`);
    }
  }

  if (appendRows.length > 0) {
    const appendRange = encodeURIComponent(`${escapeA1SheetName(sheetTitle)}!A1`);
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${activeId}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
    const appendRes = await fetchWithTimeout(
      appendUrl,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          majorDimension: 'ROWS',
          values: appendRows
        })
      },
      10000
    );
    if (appendRes.status === 401) {
      clearStoredAccessTokenOnly();
      throw new Error('انتهت صلاحية رمز جلسة Google — يرجى تجديد الربط بنقرة واحدة من أيقونة المزامنة');
    }
    if (!appendRes.ok) {
      const errText = await appendRes.text();
      throw new Error(`فشل إلحاق السجلات في [${sheetTitle}] (${appendRes.status}): ${errText}`);
    }
  }

  return {
    updated: updateData.length,
    appended: isSheetEmpty ? Math.max(0, appendRows.length - 1) : appendRows.length
  };
}

function buildMonthlyEntryForEntity(
  entity: SyncQueueItem['entity'],
  p: any,
  fallbackBranchName?: string,
  fallbackDate?: string,
  actionNote?: string
): { sheetTitle: string; entry: MonthlySheetEntry } | null {
  if (!p) return null;
  const nowStr = new Date().toLocaleString('ar-YE');
  const defaultDate = fallbackDate || new Date().toISOString().slice(0, 10);

  switch (entity) {
    case 'invoice': {
      const dateStr = String(p.createdAt || p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.invoiceNumber || p.id || `INV-${Date.now()}`;
      const itemsText = Array.isArray(p.items)
        ? p.items.map((it: any) => `${it.productName || ''} (${it.quantity || 1})`).join(' | ')
        : p.notes || '';
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `INV:${ref}`,
          row: [
            dateStr,
            'فاتورة مبيعات',
            ref,
            p.customerName || p.patientName || 'عميل نقدي',
            p.customerPhone || p.patientPhone || '',
            itemsText ? `${p.paymentTerm || 'نقداً'} | ${itemsText}` : p.paymentTerm || 'نقداً',
            branch,
            p.bankAccountName || p.cashTillName || `صندوق ${branch}`,
            p.totalYER || p.totalAmountYER || 0,
            p.paidYER || 0,
            p.remainingYER || 0,
            actionNote || p.status || 'جاهز للتسليم',
            nowStr
          ]
        }
      };
    }

    case 'receipt': {
      const dateStr = String(p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.voucherNumber || p.id || `REC-${Date.now()}`;
      const isOut = p.type === 'صرف';
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `REC:${ref}`,
          row: [
            dateStr,
            isOut ? 'سند صرف' : 'سند قبض',
            ref,
            p.partyName || p.customerName || '',
            '',
            `${p.category || ''}${p.notes ? ' | ' + p.notes : ''}`.trim() || 'سند مالي',
            branch,
            p.channelDestination || (p.channelType === 'bank' ? 'حساب مصرفي' : `صندوق ${branch}`),
            p.amountYER || 0,
            isOut ? 0 : p.amountYER || 0,
            isOut ? p.amountYER || 0 : 0,
            p.receivedBy || 'أمين الصندوق',
            nowStr
          ]
        }
      };
    }

    case 'expense': {
      const dateStr = String(p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.id || `EXP-${Date.now()}`;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `EXP:${ref}`,
          row: [
            dateStr,
            'مصروف تشغيلي',
            ref,
            p.recordedBy || 'موظف الفرع',
            '',
            `${p.category || 'عام'}: ${p.title || ''}${p.notes ? ' | ' + p.notes : ''}`,
            branch,
            p.paidFromChannel || `صندوق ${branch}`,
            p.amountYER || 0,
            0,
            p.amountYER || 0,
            'مصروف معتمد',
            nowStr
          ]
        }
      };
    }

    case 'supply_invoice': {
      const dateStr = String(p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.invoiceNumber || p.id || `SUP-${Date.now()}`;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `SUP:${ref}`,
          row: [
            dateStr,
            'فاتورة مشتريات',
            ref,
            p.supplierName || 'مورد',
            '',
            p.itemsDescription || 'توريد بضائع',
            branch,
            p.tillOrBankName || `صندوق ${branch}`,
            p.totalAmountYER || 0,
            0,
            p.paidAmountYER || 0,
            `متبقي: ${(p.remainingAmountYER || 0).toLocaleString()} ر.ي`,
            nowStr
          ]
        }
      };
    }

    case 'advance': {
      const dateStr = String(p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'الإدارة العامة';
      const ref = p.id || `ADV-${Date.now()}`;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `ADV:${ref}`,
          row: [
            dateStr,
            p.type || 'سلفة موظف',
            ref,
            p.staffName || '',
            '',
            `قسط شهري: ${(p.monthlyDeductionYER || 0).toLocaleString()} ر.ي${p.notes ? ' | ' + p.notes : ''}`,
            branch,
            p.paidFromCashTillName || `صندوق ${branch}`,
            p.amountYER || 0,
            0,
            p.amountYER || 0,
            p.repaymentStatus || 'قيد الخصم',
            nowStr
          ]
        }
      };
    }

    case 'sales_return': {
      const dateStr = String(p.createdAt || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.returnNumber || p.id || `RET-${Date.now()}`;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `RET:${ref}`,
          row: [
            dateStr,
            'مردود مبيعات',
            ref,
            p.customerName || '',
            '',
            `أصل الفاتورة: ${p.originalInvoiceNumber || '-'} | ${p.reason || ''}`,
            branch,
            p.refundChannelType === 'حساب_مصرفي'
              ? `${p.bankAccountName || 'مصرف'} (${p.bankReferenceNumber || ''})`
              : p.cashTillName || `صندوق ${branch}`,
            p.returnAmountYER || 0,
            0,
            p.returnAmountYER || 0,
            p.approvedBy ? `اعتماد: ${p.approvedBy}` : p.recordedBy || '',
            nowStr
          ]
        }
      };
    }

    case 'eod_report': {
      const dateStr = String(p.remittanceDate || p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.reportNumber || p.id || `EOD-${dateStr}`;
      const managerName = p.branchManagerName || p.depositorName || p.cashierName || '';
      const bankName = p.depositBankName || p.depositChannelName || `صندوق ${branch}`;
      const depCurrency = p.depositCurrency || 'YER';
      const depAmount = p.depositedAmountInCurrency ?? p.depositedAmountYER ?? p.actualCountedCashYER ?? 0;
      const depRef = p.depositReferenceNumber || ref;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `EOD:${dateStr}:${p.branchId || branch}`,
          row: [
            dateStr,
            'إغلاق نهاية الدوام',
            ref,
            managerName,
            `${depAmount.toLocaleString()} ${depCurrency}`,
            `الفرع: ${branch} | مدير الفرع: ${managerName} | البنك/المصرف: ${bankName} | المرجع: ${depRef} | المبلغ: ${depAmount.toLocaleString()} ${depCurrency} | التاريخ: ${dateStr} | مبيعات: ${(p.totalSalesYER || 0).toLocaleString()} | نقدي: ${(p.cashSalesYER || 0).toLocaleString()} | مصروف: ${(p.expensesPaidYER || 0).toLocaleString()} | جرد: ${(p.actualCountedCashYER || 0).toLocaleString()} (${p.varianceStatus || 'مطابق'})`,
            branch,
            bankName,
            p.totalSalesYER || 0,
            p.netCashFlowYER || 0,
            p.expensesPaidYER || 0,
            p.custodyCleared ? `مخلى العهدة (${depRef})` : 'قيد الانتظار',
            nowStr
          ]
        }
      };
    }

    case 'bank_deposit': {
      const dateStr = String(p.remittanceDate || p.date || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'المركز الرئيسي';
      const ref = p.referenceNumber || p.id || `DEP-${Date.now()}`;
      const managerName = p.branchManagerName || p.depositorName || '';
      const bankName = p.bankName || 'تسليم نقدي';
      const cur = p.currency || 'YER';
      const nativeAmt = p.amountInCurrency ?? p.amountYER ?? 0;
      const amtYER = p.amountYER ?? nativeAmt;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, dateStr),
        entry: {
          key: `DEP:${ref}`,
          row: [
            dateStr,
            'توريد نقدية نهاية الدوام',
            ref,
            managerName,
            `${nativeAmt.toLocaleString()} ${cur}`,
            `الفرع: ${branch} | مدير الفرع: ${managerName} | البنك/المصرف: ${bankName} | المرجع: ${ref} | المبلغ: ${nativeAmt.toLocaleString()} ${cur} | التاريخ: ${dateStr}`,
            branch,
            bankName,
            amtYER,
            0,
            amtYER,
            p.status || 'بانتظار التأكيد',
            nowStr
          ]
        }
      };
    }

    case 'staff': {
      const dateStr = String(p.hireDate || defaultDate).slice(0, 10);
      const branch = p.branchName || fallbackBranchName || 'الإدارة العامة';
      const ref = p.id || `STF-${Date.now()}`;
      return {
        sheetTitle: getMonthlyBranchSheetTitle(branch, defaultDate),
        entry: {
          key: `STF:${ref}`,
          row: [
            dateStr,
            'سجل موظف',
            ref,
            p.name || '',
            p.phone || '',
            `${p.profession || p.roleLabel || ''} | ${p.shift || ''} | عمولة ${p.commissionPercentage || 0}%`,
            branch,
            'الموارد البشرية',
            p.salaryYER || p.baseSalaryYER || 0,
            0,
            0,
            p.active === false ? 'موقوف' : 'نشط',
            nowStr
          ]
        }
      };
    }

    default:
      return null;
  }
}

/**
 * إلحاق صف جديد في جدول جوجل بواسطة Sheets API v4 (مع الحفاظ على التوافقية السابقة)
 */
export async function appendRowToSheet(
  sheetName: string,
  rowValues: (string | number)[]
): Promise<boolean> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('جلسة Google Sheets غير نشطة — يرجى ربط أو تجديد الجلسة من أيقونة المزامنة');
  }

  const activeId = getSpreadsheetId();
  await ensureSheetExists(activeId, sheetName, token);

  const encodedSheet = encodeURIComponent(escapeA1SheetName(sheetName));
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
        range: `${escapeA1SheetName(sheetName)}!A1`,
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
    throw new Error(`فشلت المزامنة مع Google Sheets (${res.status}): ${errText}`);
  }

  return true;
}

/**
 * مزامنة عنصر من طابور العمليات المعلقة إلى الورقة الشهرية الموحدة للفرع
 */
export async function syncQueueItem(item: SyncQueueItem): Promise<boolean> {
  const p = item.payload;
  if (!p) return true;

  if (item.entity === 'branch') {
    return await appendRowToSheet('الفروع', [
      p.code || '',
      p.name || '',
      p.city || 'صنعاء',
      p.address || '',
      p.phone || '',
      p.isMain ? 'نعم (رئيسي)' : 'فرعي'
    ]);
  }

  const built = buildMonthlyEntryForEntity(
    item.entity,
    p,
    p.branchName,
    undefined,
    item.action === 'create' ? undefined : 'تحديث'
  );
  if (!built) return true;

  await upsertRowsToMonthlyBranchSheet(built.sheetTitle, [built.entry]);
  return true;
}

/**
 * تصدير فوري ومباشر لعنصر محدد إلى الورقة الشهرية الموحدة للفرع في Google Sheets
 */
export async function exportImmediateToGoogleSheets(
  entity: 'invoice' | 'receipt' | 'expense' | 'supply_invoice' | 'staff' | 'advance' | 'eod_report' | 'sales_return',
  data: any
): Promise<{ success: boolean; message: string; method: 'api' | 'clipboard' }> {
  try {
    const token = await getAccessToken();

    if (token) {
      const built = buildMonthlyEntryForEntity(entity, data, data?.branchName);
      if (built) {
        await upsertRowsToMonthlyBranchSheet(built.sheetTitle, [built.entry]);
        return {
          success: true,
          message: `تم الترحيل تلقائياً في ورقة الفرع الشهرية [${built.sheetTitle}] بجدول Google Sheets`,
          method: 'api'
        };
      }
    }
  } catch (err: any) {
    console.warn('Sheets API background upsert deferred to queue:', err);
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
 * تصدير البيانات الشاملة إلى جدول جوجل موزعة تلقائياً على ورقة شهرية واحدة لكل فرع دون تكرار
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

  const groupedBySheet = new Map<string, MonthlySheetEntry[]>();
  const pushToSheet = (sheetTitle: string, entry: MonthlySheetEntry) => {
    const list = groupedBySheet.get(sheetTitle) || [];
    list.push(entry);
    groupedBySheet.set(sheetTitle, list);
  };

  for (const inv of invoices) {
    const built = buildMonthlyEntryForEntity('invoice', inv, inv.branchName);
    if (built) pushToSheet(built.sheetTitle, built.entry);
  }

  for (const rec of receipts) {
    const built = buildMonthlyEntryForEntity('receipt', rec, rec.branchName);
    if (built) pushToSheet(built.sheetTitle, built.entry);
  }

  for (const exp of expenses) {
    const built = buildMonthlyEntryForEntity('expense', exp, exp.branchName);
    if (built) pushToSheet(built.sheetTitle, built.entry);
  }

  let totalCount = 0;
  for (const [sheetTitle, entries] of groupedBySheet.entries()) {
    const res = await upsertRowsToMonthlyBranchSheet(sheetTitle, entries);
    totalCount += res.appended + res.updated;
  }

  // Keep branch directory updated safely via upsert
  if (branches.length > 0) {
    const branchHeaders = ['الرمز', 'اسم الفرع', 'المدينة', 'العنوان', 'الهاتف', 'النوع'];
    const branchEntries: MonthlySheetEntry[] = branches.map((b) => ({
      key: b.code || b.id,
      row: [b.name, b.city, b.address, b.phone, b.isMain ? 'رئيسي' : 'فرعي']
    }));
    await upsertRowsToMonthlyBranchSheet('الفروع', branchEntries, branchHeaders).catch(() => {});
  }

  return {
    success: true,
    syncedCount: totalCount,
    message: `تم ترحيل وتحديث ${totalCount} سجل بنجاح في ${groupedBySheet.size} ورقة شهرية للفروع دون تكرار`
  };
}

/**
 * ترحيل وإغلاق كافة حركات الوردية / اليوم دفعة واحدة إلى الورقة الشهرية الموحدة للفرع في Google Sheets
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

  const groupedBySheet = new Map<
    string,
    Array<{ entity: SyncQueueItem['entity']; entry: MonthlySheetEntry; rawRecord: any }>
  >();

  const enqueueRecord = (
    entity: SyncQueueItem['entity'],
    rawRecord: any,
    actionNote?: string
  ) => {
    const built = buildMonthlyEntryForEntity(
      entity,
      rawRecord,
      eodReport.branchName,
      eodReport.date,
      actionNote
    );
    if (!built) return;
    const list = groupedBySheet.get(built.sheetTitle) || [];
    list.push({ entity, entry: built.entry, rawRecord: { ...rawRecord, branchName: rawRecord.branchName || eodReport.branchName } });
    groupedBySheet.set(built.sheetTitle, list);
  };

  invoices.forEach((inv) =>
    enqueueRecord('invoice', inv, `إغلاق دوام (${eodReport.reportNumber})`)
  );
  receipts.forEach((rec) => enqueueRecord('receipt', rec));
  expenses.forEach((exp) => enqueueRecord('expense', exp));
  advances.forEach((adv) => enqueueRecord('advance', adv));
  supplyInvoices.forEach((sup) => enqueueRecord('supply_invoice', sup));
  salesReturns.forEach((ret) => enqueueRecord('sales_return', ret));
  enqueueRecord('eod_report', eodReport);

  if (eodReport.custodyCleared && eodReport.depositReferenceNumber) {
    const effectiveRemitDate = eodReport.remittanceDate || eodReport.date;
    enqueueRecord('bank_deposit', {
      date: effectiveRemitDate,
      remittanceDate: effectiveRemitDate,
      branchId: eodReport.branchId,
      branchName: eodReport.branchName,
      branchManagerName: eodReport.branchManagerName || eodReport.depositorName || eodReport.cashierName,
      bankName: eodReport.depositBankName || eodReport.depositChannelName || 'تسليم نقدي',
      amountInCurrency: eodReport.depositedAmountInCurrency ?? eodReport.depositedAmountYER ?? eodReport.actualCountedCashYER,
      currency: eodReport.depositCurrency || 'YER',
      amountYER: eodReport.depositedAmountYER ?? eodReport.actualCountedCashYER,
      referenceNumber: eodReport.depositReferenceNumber,
      depositorName: eodReport.depositorName || eodReport.cashierName,
      status: eodReport.depositChannelType === 'cash_handover' ? 'مؤكد ومطابق' : 'بانتظار التأكيد',
      notes: `إخلاء عهدة وردية ${eodReport.reportNumber}`
    });
  }

  let syncedRows = 0;
  let queuedCount = 0;
  let allSheetsSynced = Boolean(token) && (typeof navigator === 'undefined' || navigator.onLine);
  const targetMonthlySheet = getMonthlyBranchSheetTitle(eodReport.branchName, eodReport.date);

  for (const [sheetTitle, items] of groupedBySheet.entries()) {
    if (token && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        const res = await upsertRowsToMonthlyBranchSheet(
          sheetTitle,
          items.map((i) => i.entry)
        );
        syncedRows += res.appended + res.updated;
      } catch {
        allSheetsSynced = false;
        items.forEach((i) => {
          syncQueueService.enqueue(i.entity, 'create', i.rawRecord);
          queuedCount++;
        });
      }
    } else {
      allSheetsSynced = false;
      items.forEach((i) => {
        syncQueueService.enqueue(i.entity, 'create', i.rawRecord);
        queuedCount++;
      });
    }
  }

  const totalMovements =
    invoices.length +
    receipts.length +
    expenses.length +
    advances.length +
    supplyInvoices.length +
    salesReturns.length;
  const syncedToApi = allSheetsSynced && queuedCount === 0;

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
      ? `تم إغلاق الدوام وترحيل ${syncedRows} سجل إلى ورقة الفرع الشهرية [${targetMonthlySheet}] دون تكرار وتصفير الواجهة!`
      : `تم إغلاق الدوام وتصفير الواجهة، وحفظ ${totalMovements} حركة مع تقرير الإغلاق في طابور المزامنة الآلية لورقة [${targetMonthlySheet}]`
  };
}
