import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { withPromiseTimeout, isNetworkOrTimeoutError } from './networkResilienceService';
import {
  CenterInfo,
  CurrencyConfig,
  CurrencyCode,
  OpticalCatalogSettings,
  ThermalPrinterConfig,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  InvoiceRecord,
  ReceiptVoucher,
  ExpenseItem,
  CustomerGroupItem,
  ExpenseCategoryItem,
  ProductItem,
  CustomerItem,
  PatientExamRecord,
  SupplierItem,
  SupplyInvoice,
  StaffMember,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  MaintenanceTicket,
  ExternalLabOrder,
  InsuranceCompanyItem,
  InsuranceClaimRecord,
  BankDepositConfirmation,
  AuditAlert,
  EndOfDayReport,
  StaffChatMessage,
  PurchaseReferenceItem
} from '../types';

export const WORKSPACE_ID = 'sada-main';
export const ADMIN_EMAIL = 'mahboobmabrzy@gmail.com';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type CloudSyncState = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

export function sanitizeDocId(rawId: string, prefix = 'rec'): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  if (!cleaned) {
    return `${prefix}_${Date.now()}`;
  }
  return cleaned;
}

function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeFirestorePayload<T>(raw: T): T {
  const cloned = JSON.parse(JSON.stringify(raw));
  try {
    const serialized = JSON.stringify(cloned);
    if (serialized.length <= 720000) {
      return cloned;
    }
    if (cloned && typeof cloned === 'object' && !Array.isArray(cloned)) {
      const obj = cloned as Record<string, any>;
      if (typeof obj.attachmentImage === 'string' && obj.attachmentImage.length > 100000) {
        obj.attachmentImage = '';
      }
      if (typeof obj.imageDataUrl === 'string' && obj.imageDataUrl.length > 100000) {
        obj.imageDataUrl = '';
      }
    }
  } catch {
    // Fallback to cloned
  }
  return cloned;
}

const PENDING_CLOUD_OPS_KEY = 'mabarzi_pending_cloud_ops_v1';

interface PendingCloudOp {
  op: 'typed' | 'relational' | 'delete';
  col: string;
  id: string;
  data?: any;
  updatedAt: string;
}

function readPendingCloudOps(): PendingCloudOp[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(PENDING_CLOUD_OPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingCloudOps(ops: PendingCloudOp[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (ops.length === 0) {
      localStorage.removeItem(PENDING_CLOUD_OPS_KEY);
    } else {
      localStorage.setItem(PENDING_CLOUD_OPS_KEY, JSON.stringify(ops.slice(-150)));
    }
  } catch {
    // Ignore storage quota warnings
  }
}

function enqueuePendingCloudOp(entry: PendingCloudOp): void {
  const list = readPendingCloudOps().filter((x) => !(x.col === entry.col && x.id === entry.id));
  list.push(entry);
  writePendingCloudOps(list);
}

function clearPendingCloudOp(col: string, id: string): void {
  const list = readPendingCloudOps();
  const next = list.filter((x) => !(x.col === col && x.id === id));
  if (next.length !== list.length) {
    writePendingCloudOps(next);
  }
}

export function getPendingCloudSnapshotState(col: string): { pendingUpserts: any[]; deletedIds: Set<string> } {
  const list = readPendingCloudOps().filter((x) => x.col === col);
  const pendingUpserts: any[] = [];
  const deletedIds = new Set<string>();
  for (const item of list) {
    if (item.op === 'delete') {
      deletedIds.add(item.id);
    } else if (item.data) {
      pendingUpserts.push(item.data);
    }
  }
  return { pendingUpserts, deletedIds };
}

function getAllowedEmails(memberEmails: string[] = []): string[] {
  const set = new Set<string>([ADMIN_EMAIL]);
  if (auth.currentUser?.email) {
    set.add(auth.currentUser.email.toLowerCase());
  }
  for (const em of memberEmails) {
    if (em && em.includes('@')) {
      set.add(em.trim().toLowerCase());
    }
  }
  return Array.from(set).slice(0, 25);
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    await withPromiseTimeout(
      getDocFromServer(doc(db, 'test', 'connection')),
      4000,
      'انتهت مهلة التحقق من اتصال Firestore'
    );
    connectionTested = true;
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is currently offline — continuing with local data.');
    }
    return connectionTested;
  }
}

export async function ensureWorkspaceExists(
  user: User,
  center: CenterInfo,
  activeCurrency: CurrencyCode,
  currencies: CurrencyConfig[],
  opticalCatalog: OpticalCatalogSettings,
  printerSettings: ThermalPrinterConfig
): Promise<string[]> {
  if (!user.emailVerified) return [ADMIN_EMAIL];
  const wsPath = `workspaces/${WORKSPACE_ID}`;
  const wsRef = doc(db, 'workspaces', WORKSPACE_ID);
  try {
    const snap = await getDoc(wsRef);
    if (!snap.exists()) {
      const payload = {
        id: WORKSPACE_ID,
        ownerUid: user.uid,
        ownerEmail: clampStr(user.email || ADMIN_EMAIL, 160),
        name: clampStr(center.name || 'المبرزي للبصريات والسمعيات', 120),
        shortName: clampStr(center.shortName || 'المبرزي للبصريات', 60),
        phone: clampStr(center.phone, 40),
        whatsapp: clampStr(center.whatsapp, 40),
        city: clampStr(center.city || 'صنعاء', 60),
        address: clampStr(center.address, 200),
        activeCurrency,
        memberEmails: getAllowedEmails(),
        currenciesJson: JSON.stringify(currencies).slice(0, 3900),
        opticalCatalogJson: JSON.stringify(opticalCatalog).slice(0, 7900),
        printerSettingsJson: JSON.stringify(printerSettings).slice(0, 3900),
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp()
      };
      await setDoc(wsRef, payload);
      return payload.memberEmails;
    }
    const existing = snap.data();
    return Array.isArray(existing.memberEmails) ? existing.memberEmails : [ADMIN_EMAIL];
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, wsPath);
  }
}

export async function syncWorkspaceSettingsToFirestore(
  center: CenterInfo,
  activeCurrency: CurrencyCode,
  currencies: CurrencyConfig[],
  opticalCatalog: OpticalCatalogSettings,
  printerSettings: ThermalPrinterConfig,
  memberEmails?: string[]
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const wsPath = `workspaces/${WORKSPACE_ID}`;
  const wsRef = doc(db, 'workspaces', WORKSPACE_ID);
  try {
    const snap = await getDoc(wsRef);
    if (!snap.exists()) {
      await ensureWorkspaceExists(user, center, activeCurrency, currencies, opticalCatalog, printerSettings);
      return;
    }
    const data = snap.data();
    await setDoc(
      wsRef,
      {
        id: WORKSPACE_ID,
        ownerUid: data.ownerUid || user.uid,
        ownerEmail: data.ownerEmail || user.email || ADMIN_EMAIL,
        name: clampStr(center.name || 'المبرزي للبصريات والسمعيات', 120),
        shortName: clampStr(center.shortName || 'المبرزي للبصريات', 60),
        phone: clampStr(center.phone, 40),
        whatsapp: clampStr(center.whatsapp, 40),
        city: clampStr(center.city || 'صنعاء', 60),
        address: clampStr(center.address, 200),
        activeCurrency,
        memberEmails: memberEmails ? getAllowedEmails(memberEmails) : data.memberEmails || getAllowedEmails(),
        currenciesJson: JSON.stringify(currencies).slice(0, 3900),
        opticalCatalogJson: JSON.stringify(opticalCatalog).slice(0, 7900),
        printerSettingsJson: JSON.stringify(printerSettings).slice(0, 3900),
        serverCreatedAt: data.serverCreatedAt || serverTimestamp(),
        serverUpdatedAt: serverTimestamp()
      },
      { merge: false }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, wsPath);
  }
}

function buildBranchDoc(b: BranchItem, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(b.id, 'br');
  return {
    id,
    ownerUid,
    allowedEmails,
    name: clampStr(b.name, 120),
    code: clampStr(b.code, 40),
    city: clampStr(b.city || 'صنعاء', 60),
    address: clampStr(b.address, 200),
    phone: clampStr(b.phone, 40),
    isMain: Boolean(b.isMain),
      defaultCashTillId: clampStr(b.cashTillId, 128),
    defaultCustomerGroupId: clampStr(b.customerGroupId, 128),
    managerStaffId: clampStr(b.managerStaffId, 128),
    managerName: clampStr(b.managerName, 120),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

function buildCashTillDoc(t: CashTillItem, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(t.id, 'till');
  return {
    id,
    ownerUid,
    allowedEmails,
    name: clampStr(t.name, 120),
    branchId: clampStr(t.branchId || 'br-main', 128),
    branchName: clampStr(t.branchName, 120),
    balanceYER: Number(t.currentBalanceYER) || 0,
    currency: t.currency || 'YER',
    currencyBalance: Number(t.currentBalanceInCurrency ?? t.currentBalanceYER) || 0,
    custodianName: clampStr(t.custodianName, 120),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

function buildBankAccountDoc(b: BankAccountItem, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(b.id, 'bank');
  return {
    id,
    ownerUid,
    allowedEmails,
    bankName: clampStr(b.bankName, 120),
    accountNumber: clampStr(b.accountNumber, 80),
    accountHolder: clampStr(b.accountHolder, 120),
    balanceYER: Number(b.currentBalanceYER) || 0,
    currency: b.currency || 'YER',
    currencyBalance: Number(b.currentBalanceInCurrency ?? b.currentBalanceYER) || 0,
    branchId: clampStr(b.branchName, 128),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

function buildInvoiceDoc(inv: InvoiceRecord, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(inv.id, 'inv');
  return {
    id,
    ownerUid,
    allowedEmails,
    invoiceNumber: clampStr(inv.invoiceNumber || id, 64),
    customerId: clampStr(inv.customerGroupId || inv.customerPhone, 128),
    customerName: clampStr(inv.customerName || 'عميل نقدي', 120),
    customerPhone: clampStr(inv.customerPhone, 40),
    branchId: clampStr(inv.branchId || 'br-main', 128),
    branchName: clampStr(inv.branchName, 120),
    totalYER: Math.max(0, Number(inv.totalYER) || 0),
    paidYER: Math.max(0, Number(inv.paidYER) || 0),
    remainingYER: Math.max(0, Number(inv.remainingYER) || 0),
    paymentTerm: clampStr(inv.paymentTerm, 60),
    status: clampStr(inv.status, 60),
    createdAt: clampStr(inv.createdAt, 60),
    payload: sanitizeFirestorePayload(inv),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

function buildReceiptDoc(rec: ReceiptVoucher, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(rec.id, 'rec');
  return {
    id,
    ownerUid,
    allowedEmails,
    voucherNumber: clampStr(rec.voucherNumber || id, 64),
    date: clampStr(rec.date, 40),
    type: rec.type === 'صرف' ? 'صرف' : 'قبض',
    partyName: clampStr(rec.partyName, 120),
    amountYER: Math.max(0, Number(rec.amountYER) || 0),
    category: clampStr(rec.category, 120),
    referenceInvoiceId: clampStr(rec.referenceInvoiceId, 128),
    linkedSupplierId: clampStr(rec.linkedSupplierId, 128),
    linkedStaffId: clampStr(rec.linkedStaffId, 128),
    branchName: clampStr(rec.branchName, 120),
    channelDestination: clampStr(rec.channelDestination, 120),
    payload: sanitizeFirestorePayload(rec),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

function buildExpenseDoc(exp: ExpenseItem, ownerUid: string, allowedEmails: string[], existingCreatedAt?: Timestamp) {
  const id = sanitizeDocId(exp.id, 'exp');
  return {
    id,
    ownerUid,
    allowedEmails,
    date: clampStr(exp.date || new Date().toISOString().slice(0, 10), 40),
    title: clampStr(exp.title || 'مصروف تشغيلي', 200),
    category: clampStr(exp.category || 'عام', 120),
    amountYER: Math.max(0, Number(exp.amountYER) || 0),
    branchId: clampStr(exp.branchId || 'br-main', 128),
    branchName: clampStr(exp.branchName, 120),
    paidFromChannel: clampStr(exp.paidFromChannel, 120),
    recordedBy: clampStr(exp.recordedBy, 120),
    notes: clampStr(exp.notes, 500),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

export type RelationalCollectionName =
  | 'suppliers'
  | 'supplyInvoices'
  | 'customers'
  | 'exams'
  | 'products'
  | 'staff'
  | 'attendance'
  | 'advances'
  | 'customerGroups'
  | 'expenseCategories'
  | 'labOrders'
  | 'insuranceCompanies'
  | 'insuranceClaims'
  | 'maintenance'
  | 'bankDeposits'
  | 'auditAlerts'
  | 'eodReports'
  | 'staffChat'
  | 'purchaseReferenceItems'
  | 'salesReturns'
  | 'documentArchives';

function buildRelationalDoc(
  collectionName: RelationalCollectionName,
  item: { id: string; branchId?: string },
  ownerUid: string,
  allowedEmails: string[],
  existingCreatedAt?: Timestamp
) {
  const id = sanitizeDocId(item.id, collectionName.slice(0, 3));
  return {
    id,
    ownerUid,
    allowedEmails,
    entityType: collectionName,
    branchId: clampStr(item.branchId || '', 128),
    payload: sanitizeFirestorePayload(item),
    serverCreatedAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp()
  };
}

async function getPreservedMeta(path: string, id: string): Promise<{ ownerUid: string; serverCreatedAt?: Timestamp }> {
  const user = auth.currentUser;
  const fallbackUid = user?.uid || 'system';
  try {
    const snap = await getDoc(doc(db, path, id));
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerUid: data.ownerUid || fallbackUid,
        serverCreatedAt: data.serverCreatedAt
      };
    }
  } catch {
    // New document or permission fallback
  }
  return { ownerUid: fallbackUid };
}

export async function syncTypedDoc(
  collectionName: 'branches' | 'cashTills' | 'bankAccounts' | 'invoices' | 'receipts' | 'expenses',
  rawItem: any,
  memberEmails: string[] = []
): Promise<void> {
  if (!rawItem?.id) return;
  const docId = sanitizeDocId(rawItem.id, collectionName.slice(0, 3));
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    enqueuePendingCloudOp({ op: 'typed', col: collectionName, id: docId, data: rawItem, updatedAt: new Date().toISOString() });
    return;
  }
  const path = `workspaces/${WORKSPACE_ID}/${collectionName}`;
  try {
    const meta = await getPreservedMeta(path, docId);
    const allowed = getAllowedEmails(memberEmails);
    let payload: any;
    if (collectionName === 'branches') payload = buildBranchDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    else if (collectionName === 'cashTills') payload = buildCashTillDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    else if (collectionName === 'bankAccounts') payload = buildBankAccountDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    else if (collectionName === 'invoices') payload = buildInvoiceDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    else if (collectionName === 'receipts') payload = buildReceiptDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    else payload = buildExpenseDoc(rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);

    await setDoc(doc(db, path, docId), payload);
    clearPendingCloudOp(collectionName, docId);
  } catch (err) {
    enqueuePendingCloudOp({ op: 'typed', col: collectionName, id: docId, data: rawItem, updatedAt: new Date().toISOString() });
    handleFirestoreError(err, OperationType.WRITE, `${path}/${docId}`);
  }
}

export async function syncRelationalDoc(
  collectionName: RelationalCollectionName,
  rawItem: { id: string; branchId?: string },
  memberEmails: string[] = []
): Promise<void> {
  if (!rawItem?.id) return;
  const docId = sanitizeDocId(rawItem.id, collectionName.slice(0, 3));
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    enqueuePendingCloudOp({ op: 'relational', col: collectionName, id: docId, data: rawItem, updatedAt: new Date().toISOString() });
    return;
  }
  const path = `workspaces/${WORKSPACE_ID}/${collectionName}`;
  try {
    const meta = await getPreservedMeta(path, docId);
    const allowed = getAllowedEmails(memberEmails);
    const payload = buildRelationalDoc(collectionName, rawItem, meta.ownerUid, allowed, meta.serverCreatedAt);
    await setDoc(doc(db, path, docId), payload);
    clearPendingCloudOp(collectionName, docId);
  } catch (err) {
    enqueuePendingCloudOp({ op: 'relational', col: collectionName, id: docId, data: rawItem, updatedAt: new Date().toISOString() });
    handleFirestoreError(err, OperationType.WRITE, `${path}/${docId}`);
  }
}

export async function deleteCloudDoc(collectionName: string, rawId: string): Promise<void> {
  if (!rawId) return;
  const docId = sanitizeDocId(rawId);
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    enqueuePendingCloudOp({ op: 'delete', col: collectionName, id: docId, updatedAt: new Date().toISOString() });
    return;
  }
  const path = `workspaces/${WORKSPACE_ID}/${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, `workspaces/${WORKSPACE_ID}/${collectionName}`, docId));
    clearPendingCloudOp(collectionName, docId);
  } catch (err) {
    enqueuePendingCloudOp({ op: 'delete', col: collectionName, id: docId, updatedAt: new Date().toISOString() });
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function flushPendingCloudOps(): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return 0;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
  const pending = readPendingCloudOps();
  if (pending.length === 0) return 0;
  let flushed = 0;
  for (const item of pending) {
    try {
      if (item.op === 'delete') {
        await deleteDoc(doc(db, `workspaces/${WORKSPACE_ID}/${item.col}`, item.id));
        clearPendingCloudOp(item.col, item.id);
        flushed++;
      } else if (item.op === 'typed' && item.data) {
        await syncTypedDoc(item.col as any, item.data);
        flushed++;
      } else if (item.op === 'relational' && item.data) {
        await syncRelationalDoc(item.col as RelationalCollectionName, item.data);
        flushed++;
      }
    } catch {
      // Keep failed items for the next online flush attempt
    }
  }
  return flushed;
}

/**
 * Atomic Relational Batch Sync for Invoice Creation (Invoice + Till/Bank + Customer + Products + Claim)
 */
export async function syncInvoiceRelationalBatch(params: {
  invoice: InvoiceRecord;
  updatedTill?: CashTillItem;
  updatedBank?: BankAccountItem;
  updatedCustomer?: CustomerItem;
  updatedProducts?: ProductItem[];
  createdClaim?: InsuranceClaimRecord;
  memberEmails?: string[];
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    enqueuePendingCloudOp({
      op: 'typed',
      col: 'invoices',
      id: sanitizeDocId(params.invoice.id, 'inv'),
      data: params.invoice,
      updatedAt: new Date().toISOString()
    });
    if (params.updatedTill) {
      enqueuePendingCloudOp({ op: 'typed', col: 'cashTills', id: sanitizeDocId(params.updatedTill.id, 'till'), data: params.updatedTill, updatedAt: new Date().toISOString() });
    }
    if (params.updatedBank) {
      enqueuePendingCloudOp({ op: 'typed', col: 'bankAccounts', id: sanitizeDocId(params.updatedBank.id, 'bank'), data: params.updatedBank, updatedAt: new Date().toISOString() });
    }
    if (params.updatedCustomer) {
      enqueuePendingCloudOp({ op: 'relational', col: 'customers', id: sanitizeDocId(params.updatedCustomer.id, 'cust'), data: params.updatedCustomer, updatedAt: new Date().toISOString() });
    }
    if (params.createdClaim) {
      enqueuePendingCloudOp({ op: 'relational', col: 'insuranceClaims', id: sanitizeDocId(params.createdClaim.id, 'clm'), data: params.createdClaim, updatedAt: new Date().toISOString() });
    }
    return;
  }

  const allowed = getAllowedEmails(params.memberEmails);
  const batch = writeBatch(db);
  const basePath = `workspaces/${WORKSPACE_ID}`;

  try {
    const invId = sanitizeDocId(params.invoice.id, 'inv');
    const invMeta = await getPreservedMeta(`${basePath}/invoices`, invId);
    batch.set(
      doc(db, `${basePath}/invoices`, invId),
      buildInvoiceDoc(params.invoice, invMeta.ownerUid, allowed, invMeta.serverCreatedAt)
    );

    if (params.updatedTill) {
      const tillId = sanitizeDocId(params.updatedTill.id, 'till');
      const tillMeta = await getPreservedMeta(`${basePath}/cashTills`, tillId);
      batch.set(
        doc(db, `${basePath}/cashTills`, tillId),
        buildCashTillDoc(params.updatedTill, tillMeta.ownerUid, allowed, tillMeta.serverCreatedAt)
      );
    }

    if (params.updatedBank) {
      const bankId = sanitizeDocId(params.updatedBank.id, 'bank');
      const bankMeta = await getPreservedMeta(`${basePath}/bankAccounts`, bankId);
      batch.set(
        doc(db, `${basePath}/bankAccounts`, bankId),
        buildBankAccountDoc(params.updatedBank, bankMeta.ownerUid, allowed, bankMeta.serverCreatedAt)
      );
    }

    if (params.updatedCustomer) {
      const custId = sanitizeDocId(params.updatedCustomer.id, 'cust');
      const custMeta = await getPreservedMeta(`${basePath}/customers`, custId);
      batch.set(
        doc(db, `${basePath}/customers`, custId),
        buildRelationalDoc('customers', params.updatedCustomer, custMeta.ownerUid, allowed, custMeta.serverCreatedAt)
      );
    }

    if (params.updatedProducts) {
      for (const prod of params.updatedProducts) {
        const prodId = sanitizeDocId(prod.id, 'prod');
        const prodMeta = await getPreservedMeta(`${basePath}/products`, prodId);
        batch.set(
          doc(db, `${basePath}/products`, prodId),
          buildRelationalDoc('products', prod, prodMeta.ownerUid, allowed, prodMeta.serverCreatedAt)
        );
      }
    }

    if (params.createdClaim) {
      const claimId = sanitizeDocId(params.createdClaim.id, 'clm');
      const claimMeta = await getPreservedMeta(`${basePath}/insuranceClaims`, claimId);
      batch.set(
        doc(db, `${basePath}/insuranceClaims`, claimId),
        buildRelationalDoc('insuranceClaims', params.createdClaim, claimMeta.ownerUid, allowed, claimMeta.serverCreatedAt)
      );
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${basePath}/invoices/${params.invoice.id}`);
  }
}

/**
 * Push full local snapshot cleanly to Firestore in batched chunks (up to 400 writes per batch)
 */
export async function pushAllLocalSnapshotToFirestore(snapshot: {
  center: CenterInfo;
  activeCurrency: CurrencyCode;
  currencies: CurrencyConfig[];
  opticalCatalog: OpticalCatalogSettings;
  printerSettings: ThermalPrinterConfig;
  branches: BranchItem[];
  cashTills: CashTillItem[];
  bankAccounts: BankAccountItem[];
  customerGroups: CustomerGroupItem[];
  expenseCategories: ExpenseCategoryItem[];
  products: ProductItem[];
  customers: CustomerItem[];
  exams: PatientExamRecord[];
  invoices: InvoiceRecord[];
  receipts: ReceiptVoucher[];
  expenses: ExpenseItem[];
  suppliers: SupplierItem[];
  supplyInvoices: SupplyInvoice[];
  staff: StaffMember[];
  attendance: StaffAttendanceRecord[];
  advances: StaffAdvanceRecord[];
  maintenance: MaintenanceTicket[];
  labOrders: ExternalLabOrder[];
  insuranceCompanies: InsuranceCompanyItem[];
  insuranceClaims: InsuranceClaimRecord[];
  bankDeposits: BankDepositConfirmation[];
  auditAlerts: AuditAlert[];
  eodReports: EndOfDayReport[];
  staffChat: StaffChatMessage[];
  purchaseReferenceItems?: PurchaseReferenceItem[];
  salesReturns?: any[];
  documentArchives?: any[];
}): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('يرجى تسجيل الدخول بحساب Google الموثق أولاً للمزامنة مع قاعدة البيانات السحابية');
  }

  const memberEmails = await ensureWorkspaceExists(
    user,
    snapshot.center,
    snapshot.activeCurrency,
    snapshot.currencies,
    snapshot.opticalCatalog,
    snapshot.printerSettings
  );
  const allowed = getAllowedEmails(memberEmails);
  const basePath = `workspaces/${WORKSPACE_ID}`;

  const relPairs: Array<[RelationalCollectionName, Array<{ id: string; branchId?: string }>]> = [
    ['suppliers', snapshot.suppliers],
    ['supplyInvoices', snapshot.supplyInvoices],
    ['customers', snapshot.customers],
    ['exams', snapshot.exams],
    ['products', snapshot.products],
    ['staff', snapshot.staff],
    ['attendance', snapshot.attendance],
    ['advances', snapshot.advances],
    ['customerGroups', snapshot.customerGroups],
    ['expenseCategories', snapshot.expenseCategories],
    ['labOrders', snapshot.labOrders],
    ['insuranceCompanies', snapshot.insuranceCompanies],
    ['insuranceClaims', snapshot.insuranceClaims],
    ['maintenance', snapshot.maintenance],
    ['bankDeposits', snapshot.bankDeposits],
    ['auditAlerts', snapshot.auditAlerts],
    ['eodReports', snapshot.eodReports],
    ['staffChat', snapshot.staffChat],
    ['purchaseReferenceItems', snapshot.purchaseReferenceItems || []],
    ['salesReturns', snapshot.salesReturns || []],
    ['documentArchives', snapshot.documentArchives || []]
  ];

  // Fetch existing doc metadata per collection so updates preserve ownerUid & serverCreatedAt per firestore.rules
  const allColNames = [
    'branches',
    'cashTills',
    'bankAccounts',
    'invoices',
    'receipts',
    'expenses',
    ...relPairs.map(([c]) => c)
  ];
  const existingMetaMap = new Map<string, { ownerUid: string; serverCreatedAt?: Timestamp }>();
  await Promise.allSettled(
    allColNames.map(async (colName) => {
      try {
        const snap = await getDocs(collection(db, `${basePath}/${colName}`));
        snap.docs.forEach((d) => {
          const data = d.data();
          existingMetaMap.set(`${colName}:${d.id}`, {
            ownerUid: data.ownerUid || user.uid,
            serverCreatedAt: data.serverCreatedAt
          });
        });
      } catch {
        // Ignore read fallback for new/unreadable collections
      }
    })
  );

  const metaFor = (colName: string, docId: string) =>
    existingMetaMap.get(`${colName}:${docId}`) || { ownerUid: user.uid, serverCreatedAt: undefined };

  const operations: Array<{ path: string; id: string; data: any }> = [];

  snapshot.branches.forEach((b) => {
    const id = sanitizeDocId(b.id, 'br');
    const m = metaFor('branches', id);
    operations.push({ path: `${basePath}/branches`, id, data: buildBranchDoc(b, m.ownerUid, allowed, m.serverCreatedAt) });
  });
  snapshot.cashTills.forEach((t) => {
    const id = sanitizeDocId(t.id, 'till');
    const m = metaFor('cashTills', id);
    operations.push({ path: `${basePath}/cashTills`, id, data: buildCashTillDoc(t, m.ownerUid, allowed, m.serverCreatedAt) });
  });
  snapshot.bankAccounts.forEach((b) => {
    const id = sanitizeDocId(b.id, 'bank');
    const m = metaFor('bankAccounts', id);
    operations.push({ path: `${basePath}/bankAccounts`, id, data: buildBankAccountDoc(b, m.ownerUid, allowed, m.serverCreatedAt) });
  });
  snapshot.invoices.forEach((i) => {
    const id = sanitizeDocId(i.id, 'inv');
    const m = metaFor('invoices', id);
    operations.push({ path: `${basePath}/invoices`, id, data: buildInvoiceDoc(i, m.ownerUid, allowed, m.serverCreatedAt) });
  });
  snapshot.receipts.forEach((r) => {
    const id = sanitizeDocId(r.id, 'rec');
    const m = metaFor('receipts', id);
    operations.push({ path: `${basePath}/receipts`, id, data: buildReceiptDoc(r, m.ownerUid, allowed, m.serverCreatedAt) });
  });
  snapshot.expenses.forEach((e) => {
    const id = sanitizeDocId(e.id, 'exp');
    const m = metaFor('expenses', id);
    operations.push({ path: `${basePath}/expenses`, id, data: buildExpenseDoc(e, m.ownerUid, allowed, m.serverCreatedAt) });
  });

  for (const [col, items] of relPairs) {
    items.forEach((item) => {
      if (!item?.id) return;
      const id = sanitizeDocId(item.id, col.slice(0, 3));
      const m = metaFor(col, id);
      operations.push({
        path: `${basePath}/${col}`,
        id,
        data: buildRelationalDoc(col, item, m.ownerUid, allowed, m.serverCreatedAt)
      });
    });
  }

  // Commit in chunks of 350 to stay well under Firestore 500-write batch limit
  try {
    for (let i = 0; i < operations.length; i += 350) {
      const chunk = operations.slice(i, i + 350);
      const batch = writeBatch(db);
      for (const op of chunk) {
        batch.set(doc(db, op.path, op.id), op.data);
      }
      await batch.commit();
    }
    writePendingCloudOps([]);
    return operations.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, basePath);
  }
}

export interface WorkspaceListenersCallbacks {
  onWorkspaceSettings?: (data: {
    center?: Partial<CenterInfo>;
    activeCurrency?: CurrencyCode;
    currencies?: CurrencyConfig[];
    opticalCatalog?: OpticalCatalogSettings;
    printerSettings?: ThermalPrinterConfig;
    memberEmails?: string[];
  }) => void;
  onCollectionUpdate: (collectionName: string, items: any[]) => void;
  onSyncStateChange: (state: CloudSyncState) => void;
  onNetworkError?: (message: string) => void;
}

function isTransientFirestoreNetworkError(error: unknown): boolean {
  const code = String((error as any)?.code || '').toLowerCase();
  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code === 'cancelled' ||
    code === 'resource-exhausted'
  ) {
    return true;
  }
  return isNetworkOrTimeoutError(error);
}

export function startFirestoreRealtimeSync(callbacks: WorkspaceListenersCallbacks): () => void {
  let unsubscribers: Array<() => void> = [];

  const cleanupSubs = () => {
    unsubscribers.forEach((u) => {
      try {
        u();
      } catch {}
    });
    unsubscribers = [];
  };

  const handleListenerError = (error: unknown, op: OperationType, path: string) => {
    callbacks.onSyncStateChange('error');
    if (isTransientFirestoreNetworkError(error)) {
      callbacks.onNetworkError?.(
        'تعذر الوصول للخادم السحابي بسبب ضعف أو تقييد الشبكة — يستمر العمل بالبيانات المحلية بأمان'
      );
      return;
    }
    try {
      handleFirestoreError(error, op, path);
    } catch {
      callbacks.onNetworkError?.('تعذرت مزامنة بعض البيانات السحابية — يرجى المحاولة لاحقاً');
    }
  };

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    cleanupSubs();
    if (!user || !user.emailVerified) {
      callbacks.onSyncStateChange('local');
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      callbacks.onSyncStateChange('local');
      return;
    }

    callbacks.onSyncStateChange('connecting');
    // Non-blocking connection verification and pending offline cloud flush in background
    void testFirestoreConnection();
    void flushPendingCloudOps();

    const basePath = `workspaces/${WORKSPACE_ID}`;

    // Workspace settings listener
    unsubscribers.push(
      onSnapshot(
        doc(db, 'workspaces', WORKSPACE_ID),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          const parsed: any = {
            center: {
              name: d.name,
              shortName: d.shortName,
              phone: d.phone,
              whatsapp: d.whatsapp,
              city: d.city,
              address: d.address
            },
            activeCurrency: d.activeCurrency,
            memberEmails: d.memberEmails
          };
          try {
            if (d.currenciesJson) parsed.currencies = JSON.parse(d.currenciesJson);
            if (d.opticalCatalogJson) parsed.opticalCatalog = JSON.parse(d.opticalCatalogJson);
            if (d.printerSettingsJson) parsed.printerSettings = JSON.parse(d.printerSettingsJson);
          } catch {}
          callbacks.onWorkspaceSettings?.(parsed);
          callbacks.onSyncStateChange('synced');
        },
        (error) => {
          handleListenerError(error, OperationType.GET, basePath);
        }
      )
    );

    const typedCols: Array<'branches' | 'cashTills' | 'bankAccounts' | 'invoices' | 'receipts' | 'expenses'> = [
      'branches',
      'cashTills',
      'bankAccounts',
      'invoices',
      'receipts',
      'expenses'
    ];

    typedCols.forEach((colName) => {
      const colPath = `${basePath}/${colName}`;
      unsubscribers.push(
        onSnapshot(
          collection(db, colPath),
          (snapshot) => {
            if (snapshot.empty) return;
            const items = snapshot.docs.map((docSnap) => {
              const raw = docSnap.data();
              if ((colName === 'invoices' || colName === 'receipts') && raw.payload) {
                return raw.payload;
              }
              const { ownerUid: _o, allowedEmails: _a, serverCreatedAt: _c, serverUpdatedAt: _u, ...rest } = raw;
              if (colName === 'branches') {
                return {
                  ...rest,
                  cashTillId: rest.defaultCashTillId || rest.cashTillId || '',
                  customerGroupId: rest.defaultCustomerGroupId || rest.customerGroupId || ''
                };
              }
              if (colName === 'cashTills') {
                return {
                  ...rest,
                  currentBalanceYER: Number(rest.balanceYER ?? rest.currentBalanceYER) || 0,
                  currentBalanceInCurrency: Number(rest.currencyBalance ?? rest.currentBalanceInCurrency ?? rest.balanceYER) || 0
                };
              }
              if (colName === 'bankAccounts') {
                return {
                  ...rest,
                  currentBalanceYER: Number(rest.balanceYER ?? rest.currentBalanceYER) || 0,
                  currentBalanceInCurrency: Number(rest.currencyBalance ?? rest.currentBalanceInCurrency ?? rest.balanceYER) || 0,
                  branchName: rest.branchId || rest.branchName || ''
                };
              }
              return rest;
            });
            callbacks.onCollectionUpdate(colName, items);
            callbacks.onSyncStateChange('synced');
          },
          (error) => {
            handleListenerError(error, OperationType.LIST, colPath);
          }
        )
      );
    });

    const relCols: RelationalCollectionName[] = [
      'suppliers',
      'supplyInvoices',
      'customers',
      'exams',
      'products',
      'staff',
      'attendance',
      'advances',
      'customerGroups',
      'expenseCategories',
      'labOrders',
      'insuranceCompanies',
      'insuranceClaims',
      'maintenance',
      'bankDeposits',
      'auditAlerts',
      'eodReports',
      'staffChat',
      'purchaseReferenceItems',
      'salesReturns',
      'documentArchives'
    ];

    relCols.forEach((colName) => {
      const colPath = `${basePath}/${colName}`;
      unsubscribers.push(
        onSnapshot(
          collection(db, colPath),
          (snapshot) => {
            if (snapshot.empty) return;
            const items = snapshot.docs.map((docSnap) => docSnap.data().payload).filter(Boolean);
            if (items.length > 0) {
              callbacks.onCollectionUpdate(colName, items);
              callbacks.onSyncStateChange('synced');
            }
          },
          (error) => {
            handleListenerError(error, OperationType.LIST, colPath);
          }
        )
      );
    });
  });

  return () => {
    cleanupSubs();
    unsubAuth();
  };
}
