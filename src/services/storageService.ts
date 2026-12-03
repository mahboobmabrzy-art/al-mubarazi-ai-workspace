import {
  ProductItem,
  PatientExamRecord,
  InvoiceRecord,
  ReceiptVoucher,
  AIDACampaign,
  CenterInfo,
  MaintenanceTicket,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CustomerGroupItem,
  CustomerItem,
  SupplierItem,
  StaffMember,
  ExpenseItem,
  UserRole,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  AuditAlert,
  CurrencyConfig,
  CurrencyCode,
  ExpenseCategoryItem,
  InsuranceCompanyItem,
  InsuranceClaimRecord,
  ExternalLabOrder,
  SupplyInvoice,
  AuthUserSession,
  EndOfDayReport,
  OpticalCatalogSettings,
  ThermalPrinterConfig,
  StaffChatMessage,
  PurchaseReferenceItem,
  SalesReturnRecord,
  DocumentArchiveRecord
} from '../types';
import {
  DEFAULT_CENTER_INFO,
  INITIAL_PRODUCTS,
  INITIAL_EXAMS,
  INITIAL_INVOICES,
  INITIAL_RECEIPTS,
  INITIAL_CAMPAIGNS,
  INITIAL_MAINTENANCE,
  INITIAL_BRANCHES,
  INITIAL_CASH_TILLS,
  INITIAL_BANK_ACCOUNTS,
  INITIAL_CUSTOMER_GROUPS,
  INITIAL_EXPENSE_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_SUPPLIERS,
  INITIAL_STAFF,
  INITIAL_EXPENSES,
  INITIAL_ATTENDANCE,
  INITIAL_ADVANCES,
  INITIAL_BANK_DEPOSITS,
  INITIAL_AUDIT_ALERTS,
  DEFAULT_CURRENCY_CONFIGS,
  INITIAL_INSURANCE_COMPANIES,
  INITIAL_INSURANCE_CLAIMS,
  INITIAL_LAB_ORDERS,
  INITIAL_SUPPLY_INVOICES,
  DEFAULT_OPTICAL_CATALOG,
  DEFAULT_BANK_DIRECTORY,
  DEFAULT_SUPPLIER_CATEGORIES,
  DEFAULT_PRINTER_CONFIG,
  INITIAL_STAFF_CHAT_MESSAGES,
  INITIAL_PURCHASE_REFERENCE_ITEMS
} from '../data/mockData';
import { ensureOwnerStaffRecord, sanitizePinInput } from '../utils/branchIsolation';

export const STORAGE_KEYS = {
  CENTER_INFO: 'mabarzi_center_info_v3',
  PRODUCTS: 'mabarzi_products_v2',
  EXAMS: 'mabarzi_exams_v2',
  INVOICES: 'mabarzi_invoices_v2',
  RECEIPTS: 'mabarzi_receipts_v2',
  CAMPAIGNS: 'mabarzi_campaigns_v2',
  MAINTENANCE: 'mabarzi_maintenance_v2',
  BRANCHES: 'mabarzi_branches_v2',
  CASH_TILLS: 'mabarzi_cash_tills_v2',
  BANK_ACCOUNTS: 'mabarzi_bank_accounts_v2',
  CUSTOMER_GROUPS: 'mabarzi_customer_groups_v2',
  EXPENSE_CATEGORIES: 'mabarzi_expense_categories_v2',
  CUSTOMERS: 'mabarzi_customers_v2',
  SUPPLIERS: 'mabarzi_suppliers_v2',
  STAFF: 'mabarzi_staff_v2',
  EXPENSES: 'mabarzi_expenses_v2',
  USER_ROLE: 'mabarzi_user_role_v2',
  BRANCH_FILTER: 'mabarzi_branch_filter_v2',
  ATTENDANCE: 'mabarzi_attendance_v2',
  ADVANCES: 'mabarzi_advances_v2',
  BANK_DEPOSITS: 'mabarzi_bank_deposits_v2',
  AUDIT_ALERTS: 'mabarzi_audit_alerts_v2',
  CURRENCY_SETTINGS: 'mabarzi_currency_settings_v2',
  ACTIVE_CURRENCY: 'mabarzi_active_currency_v2',
  INSURANCE_COMPANIES: 'mabarzi_insurance_companies_v2',
  INSURANCE_CLAIMS: 'mabarzi_insurance_claims_v2',
  LAB_ORDERS: 'mabarzi_lab_orders_v2',
  SUPPLY_INVOICES: 'mabarzi_supply_invoices_v2',
  AUTH_SESSION: 'mabarzi_auth_session_v2',
  EOD_REPORTS: 'mabarzi_eod_reports_v2',
  OPTICAL_CATALOG: 'mabarzi_optical_catalog_v2',
  PRINTER_SETTINGS: 'mabarzi_printer_settings_v2',
  STAFF_CHAT: 'sada_staff_chat_v2',
  SHIFT_CUTOFF_AT: 'mabarzi_shift_cutoff_at_v2',
  PURCHASE_REF_ITEMS: 'mabarzi_purchase_ref_items_v2',
  SALES_RETURNS: 'mabarzi_sales_returns_v2',
  DOCUMENT_ARCHIVES: 'mabarzi_doc_archives_v2',
  OWNER_BOOT_UNLOCK: 'mabarzi_owner_boot_unlock_v2',
  ACTIVE_TAB: 'mabarzi_active_tab_v1'
};

// IndexedDB Dual Storage Engine
const IDB_NAME = 'SadaOpticsStorageDB';
const IDB_VERSION = 1;
const IDB_STORE = 'key_value_store';

let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

function openStorageDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onclose = () => {
          cachedDbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        cachedDbPromise = null;
        resolve(null);
      };
      request.onblocked = () => resolve(null);
    } catch {
      cachedDbPromise = null;
      resolve(null);
    }
  });
  return cachedDbPromise;
}

async function saveToIndexedDB<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openStorageDB();
    if (!db) return;
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.put({ key, value, updatedAt: new Date().toISOString() });
  } catch (err) {
    console.warn(`IndexedDB write error for ${key}:`, err);
  }
}

async function getFromIndexedDB<T>(key: string): Promise<T | null> {
  try {
    const db = await openStorageDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ? (req.result.value as T) : null);
      req.onerror = () => resolve(null);
    });
  } catch (err) {
    console.warn(`IndexedDB read error for ${key}:`, err);
    return null;
  }
}

function safeGet<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch (err) {
    console.error(`Storage read error for key "${key}":`, err);
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Asynchronously replicate to IndexedDB for dual persistence
    saveToIndexedDB(key, value);
    return true;
  } catch (err) {
    console.error(`Storage write error for key "${key}":`, err);
    saveToIndexedDB(key, value);
    return false;
  }
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeUntrustedJson<T>(input: T, depth = 0): T {
  if (depth > 16 || input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeUntrustedJson(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    clean[k] = sanitizeUntrustedJson(v, depth + 1);
  }
  return clean as T;
}

export interface FullBackupPayload {
  payloadVersion: number;
  exportedAt: string;
  appName: string;
  centerInfo: CenterInfo;
  settings: {
    activeCurrency: CurrencyCode;
    currencies: CurrencyConfig[];
    opticalCatalog: OpticalCatalogSettings;
    printerSettings: ThermalPrinterConfig;
    shiftCutoffAt: string | null;
  };
  datasets: {
    products: ProductItem[];
    exams: PatientExamRecord[];
    invoices: InvoiceRecord[];
    receipts: ReceiptVoucher[];
    campaigns: AIDACampaign[];
    maintenance: MaintenanceTicket[];
    branches: BranchItem[];
    cashTills: CashTillItem[];
    bankAccounts: BankAccountItem[];
    customerGroups: CustomerGroupItem[];
    expenseCategories: ExpenseCategoryItem[];
    customers: CustomerItem[];
    suppliers: SupplierItem[];
    staff: StaffMember[];
    expenses: ExpenseItem[];
    attendance: StaffAttendanceRecord[];
    advances: StaffAdvanceRecord[];
    bankDeposits: BankDepositConfirmation[];
    auditAlerts: AuditAlert[];
    insuranceCompanies: InsuranceCompanyItem[];
    insuranceClaims: InsuranceClaimRecord[];
    labOrders: ExternalLabOrder[];
    supplyInvoices: SupplyInvoice[];
    staffChatMessages: StaffChatMessage[];
    purchaseReferenceItems: PurchaseReferenceItem[];
    salesReturns: SalesReturnRecord[];
    documentArchives: DocumentArchiveRecord[];
    endOfDayReports: EndOfDayReport[];
  };
}

export const storageService = {
  // Purge legacy v1 dropdown stores from localStorage (never delete security PIN or session state)
  purgeLegacyDropdowns(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          key.includes('_v1') &&
          key !== 'mabarzi_supervisor_pin_v1' &&
          key !== 'mabarzi_owner_boot_unlock_v1'
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      console.warn('Purge legacy keys warning:', e);
    }
  },

  // Dual Persistence Engine initialization (chunked & yielded so mobile Main Thread stays responsive)
  async initDualPersistence(): Promise<void> {
    try {
      this.purgeLegacyDropdowns();
      const db = await openStorageDB();
      if (!db) return;
      const keys = Object.values(STORAGE_KEYS);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        try {
          const lsVal = localStorage.getItem(key);
          if (!lsVal) {
            const idbVal = await getFromIndexedDB(key);
            if (idbVal !== null && idbVal !== undefined) {
              localStorage.setItem(key, JSON.stringify(idbVal));
            }
          } else {
            const parsed = JSON.parse(lsVal);
            await saveToIndexedDB(key, parsed);
          }
        } catch (keyErr) {
          console.warn(`Dual persistence warning for key ${key}:`, keyErr);
        }
        if ((i + 1) % 4 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 12));
        }
      }
    } catch (err) {
      console.warn('Dual persistence initialization error:', err);
    }
  },

  async clearIndexedDB(): Promise<void> {
    try {
      const db = await openStorageDB();
      if (!db) return;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
    } catch (err) {
      console.warn('IndexedDB clear error:', err);
    }
  },

  getCenterInfo(): CenterInfo {
    const info = safeGet<CenterInfo>(STORAGE_KEYS.CENTER_INFO, DEFAULT_CENTER_INFO);
    return {
      ...DEFAULT_CENTER_INFO,
      ...info,
      name: info?.name?.trim() ? info.name : DEFAULT_CENTER_INFO.name,
      shortName: info?.shortName?.trim()
        ? info.shortName
        : info?.name?.trim() || DEFAULT_CENTER_INFO.shortName,
      city: info?.city?.trim() ? info.city : DEFAULT_CENTER_INFO.city,
      address: info?.address?.trim() ? info.address : DEFAULT_CENTER_INFO.address,
      phone: info?.phone?.trim() ? info.phone : DEFAULT_CENTER_INFO.phone,
      whatsapp: info?.whatsapp?.trim() ? info.whatsapp : DEFAULT_CENTER_INFO.whatsapp,
      workingHours: info?.workingHours?.trim() ? info.workingHours : DEFAULT_CENTER_INFO.workingHours
    };
  },
  saveCenterInfo(info: CenterInfo): boolean {
    return safeSet(STORAGE_KEYS.CENTER_INFO, info);
  },

  getProducts(): ProductItem[] {
    return safeGet<ProductItem[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
  },
  saveProducts(products: ProductItem[]): boolean {
    return safeSet(STORAGE_KEYS.PRODUCTS, products);
  },

  getExams(): PatientExamRecord[] {
    return safeGet<PatientExamRecord[]>(STORAGE_KEYS.EXAMS, INITIAL_EXAMS);
  },
  saveExams(exams: PatientExamRecord[]): boolean {
    return safeSet(STORAGE_KEYS.EXAMS, exams);
  },

  getInvoices(): InvoiceRecord[] {
    return safeGet<InvoiceRecord[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
  },
  saveInvoices(invoices: InvoiceRecord[]): boolean {
    return safeSet(STORAGE_KEYS.INVOICES, invoices);
  },

  getReceipts(): ReceiptVoucher[] {
    return safeGet<ReceiptVoucher[]>(STORAGE_KEYS.RECEIPTS, INITIAL_RECEIPTS);
  },
  saveReceipts(receipts: ReceiptVoucher[]): boolean {
    return safeSet(STORAGE_KEYS.RECEIPTS, receipts);
  },

  getCampaigns(): AIDACampaign[] {
    return safeGet<AIDACampaign[]>(STORAGE_KEYS.CAMPAIGNS, INITIAL_CAMPAIGNS);
  },
  saveCampaigns(campaigns: AIDACampaign[]): boolean {
    return safeSet(STORAGE_KEYS.CAMPAIGNS, campaigns);
  },

  getMaintenance(): MaintenanceTicket[] {
    return safeGet<MaintenanceTicket[]>(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE);
  },
  saveMaintenance(tickets: MaintenanceTicket[]): boolean {
    return safeSet(STORAGE_KEYS.MAINTENANCE, tickets);
  },

  getBranches(): BranchItem[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.BRANCHES);
      if (item === null) {
        safeSet(STORAGE_KEYS.BRANCHES, INITIAL_BRANCHES);
        return INITIAL_BRANCHES;
      }
      return JSON.parse(item) as BranchItem[];
    } catch {
      return INITIAL_BRANCHES;
    }
  },
  saveBranches(branches: BranchItem[]): boolean {
    return safeSet(STORAGE_KEYS.BRANCHES, branches);
  },

  getCashTills(): CashTillItem[] {
    return safeGet<CashTillItem[]>(STORAGE_KEYS.CASH_TILLS, INITIAL_CASH_TILLS);
  },
  saveCashTills(tills: CashTillItem[]): boolean {
    return safeSet(STORAGE_KEYS.CASH_TILLS, tills);
  },

  getBankAccounts(): BankAccountItem[] {
    return safeGet<BankAccountItem[]>(STORAGE_KEYS.BANK_ACCOUNTS, INITIAL_BANK_ACCOUNTS);
  },
  saveBankAccounts(accounts: BankAccountItem[]): boolean {
    return safeSet(STORAGE_KEYS.BANK_ACCOUNTS, accounts);
  },

  getCustomerGroups(): CustomerGroupItem[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.CUSTOMER_GROUPS);
      if (item === null) {
        safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, INITIAL_CUSTOMER_GROUPS);
        return INITIAL_CUSTOMER_GROUPS;
      }
      const parsed = JSON.parse(item) as CustomerGroupItem[];
      let updated = Array.isArray(parsed) ? [...parsed] : [...INITIAL_CUSTOMER_GROUPS];
      let changed = false;

      if (!updated.some((g) => g.name.includes('المتخصصه'))) {
        updated.push({
          id: 'grp-insurance-specialized',
          name: 'عملاء المتخصصه للتأمين',
          branchId: 'all',
          branchName: 'كافة الفروع',
          discountPercentage: 0,
          isInsuranceGroup: true,
          description: 'منتسبو وعملاء شركة المتخصصة للتأمين الصحي ومطالبات البصريات والسمعيات'
        });
        changed = true;
      }
      if (!updated.some((g) => g.isOrdersGroup || g.id === 'grp-orders' || g.name.includes('الطلبيات'))) {
        updated.push({
          id: 'grp-orders',
          name: 'عملاء الطلبيات',
          branchId: 'all',
          branchName: 'كافة الفروع',
          discountPercentage: 0,
          isInsuranceGroup: false,
          isOrdersGroup: true,
          description: 'طلبيات العدسات والتصنيع الخاص المرفوعة من الفروع مباشرة إلى اللوحة للإدارة'
        });
        changed = true;
      }

      if (changed) {
        safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, updated);
      }
      return updated;
    } catch {
      return INITIAL_CUSTOMER_GROUPS;
    }
  },
  saveCustomerGroups(groups: CustomerGroupItem[]): boolean {
    return safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, groups);
  },

  getExpenseCategories(): ExpenseCategoryItem[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.EXPENSE_CATEGORIES);
      if (item === null) {
        safeSet(STORAGE_KEYS.EXPENSE_CATEGORIES, INITIAL_EXPENSE_CATEGORIES);
        try {
          localStorage.setItem('mabarzi_unified_exp_cats_seeded_v1', '1');
        } catch {}
        return INITIAL_EXPENSE_CATEGORIES;
      }
      const parsed = JSON.parse(item) as ExpenseCategoryItem[];
      const seededFlag = localStorage.getItem('mabarzi_unified_exp_cats_seeded_v1');
      if (!seededFlag && Array.isArray(parsed)) {
        const existingNames = new Set(parsed.map((c) => String(c.name || '').trim()));
        const additions = INITIAL_EXPENSE_CATEGORIES.filter(
          (std) => !existingNames.has(std.name.trim())
        );
        const merged = additions.length > 0 ? [...parsed, ...additions] : parsed;
        if (additions.length > 0) {
          safeSet(STORAGE_KEYS.EXPENSE_CATEGORIES, merged);
        }
        try {
          localStorage.setItem('mabarzi_unified_exp_cats_seeded_v1', '1');
        } catch {}
        return merged;
      }
      return Array.isArray(parsed) ? parsed : INITIAL_EXPENSE_CATEGORIES;
    } catch {
      return INITIAL_EXPENSE_CATEGORIES;
    }
  },
  saveExpenseCategories(categories: ExpenseCategoryItem[]): boolean {
    return safeSet(STORAGE_KEYS.EXPENSE_CATEGORIES, categories);
  },

  getCustomers(): CustomerItem[] {
    return safeGet<CustomerItem[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  },
  saveCustomers(customers: CustomerItem[]): boolean {
    return safeSet(STORAGE_KEYS.CUSTOMERS, customers);
  },

  getSuppliers(): SupplierItem[] {
    return safeGet<SupplierItem[]>(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS);
  },
  saveSuppliers(suppliers: SupplierItem[]): boolean {
    return safeSet(STORAGE_KEYS.SUPPLIERS, suppliers);
  },

  getStaff(): StaffMember[] {
    const raw = safeGet<StaffMember[]>(STORAGE_KEYS.STAFF, INITIAL_STAFF);
    const normalized = raw.map((member, idx) => {
      const seed = INITIAL_STAFF.find((s) => s.id === member.id);
      const fallbackPin = seed?.pin || String(2100 + idx);
      const cleanedPin = sanitizePinInput(member.pin || '');
      return {
        ...member,
        pin: cleanedPin.length > 0 ? cleanedPin : fallbackPin,
        active: member.active !== false
      };
    });
    return ensureOwnerStaffRecord(normalized);
  },
  saveStaff(staff: StaffMember[]): boolean {
    const safeguarded = ensureOwnerStaffRecord(staff);
    return safeSet(STORAGE_KEYS.STAFF, safeguarded);
  },

  getExpenses(): ExpenseItem[] {
    return safeGet<ExpenseItem[]>(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
  },
  saveExpenses(expenses: ExpenseItem[]): boolean {
    return safeSet(STORAGE_KEYS.EXPENSES, expenses);
  },

  ensureOwnerDefaultAdminBoot(): void {
    if (typeof window === 'undefined') return;
    try {
      const unlocked =
        localStorage.getItem(STORAGE_KEYS.OWNER_BOOT_UNLOCK) ||
        localStorage.getItem('mabarzi_owner_boot_unlock_v1');
      if (!unlocked) {
        localStorage.setItem(STORAGE_KEYS.OWNER_BOOT_UNLOCK, '1');
      }
    } catch {}
  },

  getUserRole(): UserRole {
    this.ensureOwnerDefaultAdminBoot();
    const raw = safeGet<UserRole>(STORAGE_KEYS.USER_ROLE, 'sales');
    return raw === 'admin' ? 'admin' : 'sales';
  },
  saveUserRole(role: UserRole): boolean {
    const normalized: UserRole = role === 'admin' ? 'admin' : 'sales';
    return safeSet(STORAGE_KEYS.USER_ROLE, normalized);
  },

  getBranchFilter(): string {
    return safeGet<string>(STORAGE_KEYS.BRANCH_FILTER, 'all');
  },
  saveBranchFilter(branchId: string): boolean {
    return safeSet(STORAGE_KEYS.BRANCH_FILTER, branchId);
  },

  getActiveTab(): string | null {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB);
    } catch {
      return null;
    }
  },
  saveActiveTab(tabId: string): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tabId);
    } catch {}
  },

  getAttendance(): StaffAttendanceRecord[] {
    return safeGet<StaffAttendanceRecord[]>(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
  },
  saveAttendance(attendance: StaffAttendanceRecord[]): boolean {
    return safeSet(STORAGE_KEYS.ATTENDANCE, attendance);
  },

  getAdvances(): StaffAdvanceRecord[] {
    return safeGet<StaffAdvanceRecord[]>(STORAGE_KEYS.ADVANCES, INITIAL_ADVANCES);
  },
  saveAdvances(advances: StaffAdvanceRecord[]): boolean {
    return safeSet(STORAGE_KEYS.ADVANCES, advances);
  },

  getBankDeposits(): BankDepositConfirmation[] {
    return safeGet<BankDepositConfirmation[]>(STORAGE_KEYS.BANK_DEPOSITS, INITIAL_BANK_DEPOSITS);
  },
  saveBankDeposits(deposits: BankDepositConfirmation[]): boolean {
    return safeSet(STORAGE_KEYS.BANK_DEPOSITS, deposits);
  },

  getAuditAlerts(): AuditAlert[] {
    return safeGet<AuditAlert[]>(STORAGE_KEYS.AUDIT_ALERTS, INITIAL_AUDIT_ALERTS);
  },
  saveAuditAlerts(alerts: AuditAlert[]): boolean {
    return safeSet(STORAGE_KEYS.AUDIT_ALERTS, alerts);
  },

  getCurrencySettings(): CurrencyConfig[] {
    return safeGet<CurrencyConfig[]>(STORAGE_KEYS.CURRENCY_SETTINGS, DEFAULT_CURRENCY_CONFIGS);
  },
  saveCurrencySettings(currencies: CurrencyConfig[]): boolean {
    return safeSet(STORAGE_KEYS.CURRENCY_SETTINGS, currencies);
  },

  getActiveCurrency(): CurrencyCode {
    return safeGet<CurrencyCode>(STORAGE_KEYS.ACTIVE_CURRENCY, 'YER');
  },
  saveActiveCurrency(currency: CurrencyCode): boolean {
    return safeSet(STORAGE_KEYS.ACTIVE_CURRENCY, currency);
  },

  getInsuranceCompanies(): InsuranceCompanyItem[] {
    try {
      const item = localStorage.getItem(STORAGE_KEYS.INSURANCE_COMPANIES);
      if (item === null) {
        safeSet(STORAGE_KEYS.INSURANCE_COMPANIES, INITIAL_INSURANCE_COMPANIES);
        return INITIAL_INSURANCE_COMPANIES;
      }
      return JSON.parse(item) as InsuranceCompanyItem[];
    } catch {
      return INITIAL_INSURANCE_COMPANIES;
    }
  },
  saveInsuranceCompanies(companies: InsuranceCompanyItem[]): boolean {
    return safeSet(STORAGE_KEYS.INSURANCE_COMPANIES, companies);
  },

  getInsuranceClaims(): InsuranceClaimRecord[] {
    return safeGet<InsuranceClaimRecord[]>(STORAGE_KEYS.INSURANCE_CLAIMS, INITIAL_INSURANCE_CLAIMS);
  },
  saveInsuranceClaims(claims: InsuranceClaimRecord[]): boolean {
    return safeSet(STORAGE_KEYS.INSURANCE_CLAIMS, claims);
  },

  getLabOrders(): ExternalLabOrder[] {
    return safeGet<ExternalLabOrder[]>(STORAGE_KEYS.LAB_ORDERS, INITIAL_LAB_ORDERS);
  },
  saveLabOrders(orders: ExternalLabOrder[]): boolean {
    return safeSet(STORAGE_KEYS.LAB_ORDERS, orders);
  },

  getSupplyInvoices(): SupplyInvoice[] {
    return safeGet<SupplyInvoice[]>(STORAGE_KEYS.SUPPLY_INVOICES, INITIAL_SUPPLY_INVOICES);
  },
  saveSupplyInvoices(invoices: SupplyInvoice[]): boolean {
    return safeSet(STORAGE_KEYS.SUPPLY_INVOICES, invoices);
  },

  getAuthSession(): AuthUserSession {
    this.ensureOwnerDefaultAdminBoot();
    const fallbackSession: AuthUserSession = {
      email: 'unauthenticated@center.local',
      name: 'غير مسجل الدخول',
      role: 'sales',
      branchId: '',
      branchName: '',
      token: '',
      loginTime: ''
    };
    const raw = safeGet<AuthUserSession>(STORAGE_KEYS.AUTH_SESSION, fallbackSession);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return fallbackSession;
    }
    const normalizedRole: UserRole = raw.role === 'admin' ? 'admin' : 'sales';
    return {
      ...fallbackSession,
      ...raw,
      role: normalizedRole
    };
  },
  saveAuthSession(session: AuthUserSession): boolean {
    const normalized: AuthUserSession = {
      ...session,
      role: session.role === 'admin' ? 'admin' : 'sales'
    };
    return safeSet(STORAGE_KEYS.AUTH_SESSION, normalized);
  },

  getEndOfDayReports(): EndOfDayReport[] {
    return safeGet<EndOfDayReport[]>(STORAGE_KEYS.EOD_REPORTS, []);
  },
  saveEndOfDayReports(reports: EndOfDayReport[]): boolean {
    return safeSet(STORAGE_KEYS.EOD_REPORTS, reports);
  },
  addEndOfDayReport(report: EndOfDayReport): boolean {
    const existing = this.getEndOfDayReports();
    const updated = [report, ...existing.filter((r) => r.id !== report.id)];
    return this.saveEndOfDayReports(updated);
  },

  getShiftCutoffAt(): string | null {
    return safeGet<string | null>(STORAGE_KEYS.SHIFT_CUTOFF_AT, null);
  },
  saveShiftCutoffAt(iso: string | null): boolean {
    if (!iso) {
      try {
        localStorage.removeItem(STORAGE_KEYS.SHIFT_CUTOFF_AT);
      } catch {}
      return true;
    }
    return safeSet(STORAGE_KEYS.SHIFT_CUTOFF_AT, iso);
  },

  getOpticalCatalog(): OpticalCatalogSettings {
    const raw = safeGet<OpticalCatalogSettings>(STORAGE_KEYS.OPTICAL_CATALOG, DEFAULT_OPTICAL_CATALOG);
    const hiddenBanks = Array.from(
      new Set((Array.isArray(raw.hiddenBankDirectoryNames) ? raw.hiddenBankDirectoryNames : []).map((n) => String(n || '').trim()).filter(Boolean))
    );
    const hiddenSet = new Set(hiddenBanks);
    const archivedIds = Array.from(
      new Set((Array.isArray(raw.archivedBankAccountIds) ? raw.archivedBankAccountIds : []).filter(Boolean))
    );
    const archivedSet = new Set(archivedIds);
    const existingActiveBanks = this.getBankAccounts()
      .filter((b) => !archivedSet.has(b.id) && b.active !== false)
      .map((b) => String(b.bankName || '').trim())
      .filter(Boolean);
    const existingSupCats = this.getSuppliers().map((s) => s.category).filter(Boolean);
    const configuredBanks =
      Array.isArray(raw.bankDirectory) && raw.bankDirectory.length > 0
        ? raw.bankDirectory
        : DEFAULT_BANK_DIRECTORY;
    const mergedBanks = Array.from(
      new Set([
        ...configuredBanks.map((n) => String(n || '').trim()).filter(Boolean),
        ...existingActiveBanks
      ])
    ).filter((name) => !hiddenSet.has(name));
    const mergedSupCats = Array.from(
      new Set([
        ...(Array.isArray(raw.supplierCategories) && raw.supplierCategories.length > 0
          ? raw.supplierCategories
          : DEFAULT_SUPPLIER_CATEGORIES),
        ...DEFAULT_SUPPLIER_CATEGORIES,
        ...existingSupCats
      ])
    );
    return {
      ...DEFAULT_OPTICAL_CATALOG,
      ...raw,
      items: Array.isArray(raw.items) && raw.items.length > 0 ? raw.items : DEFAULT_OPTICAL_CATALOG.items,
      types: Array.isArray(raw.types) && raw.types.length > 0 ? raw.types : DEFAULT_OPTICAL_CATALOG.types,
      colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors : DEFAULT_OPTICAL_CATALOG.colors,
      bankDirectory: mergedBanks,
      hiddenBankDirectoryNames: hiddenBanks,
      bankEntityTypes: raw.bankEntityTypes && typeof raw.bankEntityTypes === 'object' ? raw.bankEntityTypes : {},
      archivedBankAccountIds: archivedIds,
      supplierCategories: mergedSupCats
    };
  },
  saveOpticalCatalog(catalog: OpticalCatalogSettings): boolean {
    return safeSet(STORAGE_KEYS.OPTICAL_CATALOG, catalog);
  },

  getPrinterSettings(): ThermalPrinterConfig {
    return safeGet<ThermalPrinterConfig>(STORAGE_KEYS.PRINTER_SETTINGS, DEFAULT_PRINTER_CONFIG);
  },
  savePrinterSettings(config: ThermalPrinterConfig): boolean {
    return safeSet(STORAGE_KEYS.PRINTER_SETTINGS, config);
  },

  getStaffChatMessages(): StaffChatMessage[] {
    return safeGet<StaffChatMessage[]>(STORAGE_KEYS.STAFF_CHAT, INITIAL_STAFF_CHAT_MESSAGES);
  },
  saveStaffChatMessages(messages: StaffChatMessage[]): boolean {
    return safeSet(STORAGE_KEYS.STAFF_CHAT, messages);
  },

  getPurchaseReferenceItems(): PurchaseReferenceItem[] {
    return safeGet<PurchaseReferenceItem[]>(
      STORAGE_KEYS.PURCHASE_REF_ITEMS,
      INITIAL_PURCHASE_REFERENCE_ITEMS
    );
  },
  savePurchaseReferenceItems(items: PurchaseReferenceItem[]): boolean {
    return safeSet(STORAGE_KEYS.PURCHASE_REF_ITEMS, items);
  },

  getSalesReturns(): SalesReturnRecord[] {
    return safeGet<SalesReturnRecord[]>(STORAGE_KEYS.SALES_RETURNS, []);
  },
  saveSalesReturns(returns: SalesReturnRecord[]): boolean {
    return safeSet(STORAGE_KEYS.SALES_RETURNS, returns);
  },

  getDocumentArchives(): DocumentArchiveRecord[] {
    return safeGet<DocumentArchiveRecord[]>(STORAGE_KEYS.DOCUMENT_ARCHIVES, []);
  },
  saveDocumentArchives(docs: DocumentArchiveRecord[]): boolean {
    return safeSet(STORAGE_KEYS.DOCUMENT_ARCHIVES, docs);
  },

  exportFullBackupPayload(): FullBackupPayload {
    const centerInfo = this.getCenterInfo();
    return {
      payloadVersion: 1,
      exportedAt: new Date().toISOString(),
      appName: centerInfo.name || DEFAULT_CENTER_INFO.name,
      centerInfo,
      settings: {
        activeCurrency: this.getActiveCurrency(),
        currencies: this.getCurrencySettings(),
        opticalCatalog: this.getOpticalCatalog(),
        printerSettings: this.getPrinterSettings(),
        shiftCutoffAt: this.getShiftCutoffAt()
      },
      datasets: {
        products: this.getProducts(),
        exams: this.getExams(),
        invoices: this.getInvoices(),
        receipts: this.getReceipts(),
        campaigns: this.getCampaigns(),
        maintenance: this.getMaintenance(),
        branches: this.getBranches(),
        cashTills: this.getCashTills(),
        bankAccounts: this.getBankAccounts(),
        customerGroups: this.getCustomerGroups(),
        expenseCategories: this.getExpenseCategories(),
        customers: this.getCustomers(),
        suppliers: this.getSuppliers(),
        staff: this.getStaff(),
        expenses: this.getExpenses(),
        attendance: this.getAttendance(),
        advances: this.getAdvances(),
        bankDeposits: this.getBankDeposits(),
        auditAlerts: this.getAuditAlerts(),
        insuranceCompanies: this.getInsuranceCompanies(),
        insuranceClaims: this.getInsuranceClaims(),
        labOrders: this.getLabOrders(),
        supplyInvoices: this.getSupplyInvoices(),
        staffChatMessages: this.getStaffChatMessages(),
        purchaseReferenceItems: this.getPurchaseReferenceItems(),
        salesReturns: this.getSalesReturns(),
        documentArchives: this.getDocumentArchives(),
        endOfDayReports: this.getEndOfDayReports()
      }
    };
  },

  validateBackupPayload(raw: unknown): {
    valid: boolean;
    error?: string;
    payload?: FullBackupPayload;
    counts?: {
      invoices: number;
      customers: number;
      products: number;
      expenses: number;
      branches: number;
    };
  } {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { valid: false, error: 'صيغة الملف غير صالحة: يجب أن يكون ملف JSON كائناً منظماً.' };
    }
    const clean = sanitizeUntrustedJson(raw) as Record<string, unknown>;
    if (typeof clean.payloadVersion !== 'number' || clean.payloadVersion < 1) {
      return { valid: false, error: 'ملف النسخة الاحتياطية لا يحتوي على رقم إصدار صالح (payloadVersion).' };
    }
    const centerRaw = clean.centerInfo;
    if (!centerRaw || typeof centerRaw !== 'object' || Array.isArray(centerRaw)) {
      return { valid: false, error: 'بيانات المركز (centerInfo) مفقودة أو غير صالحة في النسخة الاحتياطية.' };
    }
    const centerObj = centerRaw as Record<string, unknown>;
    if (typeof centerObj.name !== 'string' || !centerObj.name.trim()) {
      return { valid: false, error: 'اسم المركز في النسخة الاحتياطية مفقود.' };
    }
    const datasetsRaw = clean.datasets;
    if (!datasetsRaw || typeof datasetsRaw !== 'object' || Array.isArray(datasetsRaw)) {
      return { valid: false, error: 'سجلات البيانات (datasets) مفقودة أو غير صالحة.' };
    }
    const ds = datasetsRaw as Record<string, unknown>;
    const requiredArrays = ['invoices', 'customers', 'products', 'branches'] as const;
    for (const key of requiredArrays) {
      if (!Array.isArray(ds[key])) {
        return { valid: false, error: `جدول "${key}" مفقود أو تالف داخل ملف النسخة الاحتياطية.` };
      }
    }
    const optionalArrays = [
      'exams',
      'receipts',
      'campaigns',
      'maintenance',
      'cashTills',
      'bankAccounts',
      'customerGroups',
      'expenseCategories',
      'suppliers',
      'staff',
      'expenses',
      'attendance',
      'advances',
      'bankDeposits',
      'auditAlerts',
      'insuranceCompanies',
      'insuranceClaims',
      'labOrders',
      'supplyInvoices',
      'staffChatMessages',
      'purchaseReferenceItems',
      'salesReturns',
      'documentArchives',
      'endOfDayReports'
    ] as const;
    for (const key of optionalArrays) {
      if (ds[key] !== undefined && !Array.isArray(ds[key])) {
        return { valid: false, error: `تنسيق جدول "${key}" غير سليم.` };
      }
    }

    const typedPayload = clean as unknown as FullBackupPayload;
    return {
      valid: true,
      payload: typedPayload,
      counts: {
        invoices: typedPayload.datasets.invoices.length,
        customers: typedPayload.datasets.customers.length,
        products: typedPayload.datasets.products.length,
        expenses: Array.isArray(typedPayload.datasets.expenses) ? typedPayload.datasets.expenses.length : 0,
        branches: typedPayload.datasets.branches.length
      }
    };
  },

  restoreFullBackupPayload(raw: unknown): {
    success: boolean;
    error?: string;
    payload?: FullBackupPayload;
  } {
    const check = this.validateBackupPayload(raw);
    if (!check.valid || !check.payload) {
      return { success: false, error: check.error || 'فشل التحقق من النسخة الاحتياطية.' };
    }
    const p = check.payload;
    const ds = p.datasets;
    const mergedCenter: CenterInfo = {
      ...DEFAULT_CENTER_INFO,
      ...p.centerInfo
    };

    this.saveCenterInfo(mergedCenter);
    if (p.settings && typeof p.settings === 'object') {
      if (p.settings.activeCurrency) this.saveActiveCurrency(p.settings.activeCurrency);
      if (Array.isArray(p.settings.currencies)) this.saveCurrencySettings(p.settings.currencies);
      if (p.settings.opticalCatalog && typeof p.settings.opticalCatalog === 'object') {
        this.saveOpticalCatalog(p.settings.opticalCatalog);
      }
      if (p.settings.printerSettings && typeof p.settings.printerSettings === 'object') {
        this.savePrinterSettings(p.settings.printerSettings);
      }
      this.saveShiftCutoffAt(p.settings.shiftCutoffAt ?? null);
    }

    this.saveProducts(ds.products);
    if (Array.isArray(ds.exams)) this.saveExams(ds.exams);
    this.saveInvoices(ds.invoices);
    if (Array.isArray(ds.receipts)) this.saveReceipts(ds.receipts);
    if (Array.isArray(ds.campaigns)) this.saveCampaigns(ds.campaigns);
    if (Array.isArray(ds.maintenance)) this.saveMaintenance(ds.maintenance);
    this.saveBranches(ds.branches);
    if (Array.isArray(ds.cashTills)) this.saveCashTills(ds.cashTills);
    if (Array.isArray(ds.bankAccounts)) this.saveBankAccounts(ds.bankAccounts);
    if (Array.isArray(ds.customerGroups)) this.saveCustomerGroups(ds.customerGroups);
    if (Array.isArray(ds.expenseCategories)) this.saveExpenseCategories(ds.expenseCategories);
    this.saveCustomers(ds.customers);
    if (Array.isArray(ds.suppliers)) this.saveSuppliers(ds.suppliers);
    if (Array.isArray(ds.staff)) this.saveStaff(ds.staff);
    if (Array.isArray(ds.expenses)) this.saveExpenses(ds.expenses);
    if (Array.isArray(ds.attendance)) this.saveAttendance(ds.attendance);
    if (Array.isArray(ds.advances)) this.saveAdvances(ds.advances);
    if (Array.isArray(ds.bankDeposits)) this.saveBankDeposits(ds.bankDeposits);
    if (Array.isArray(ds.auditAlerts)) this.saveAuditAlerts(ds.auditAlerts);
    if (Array.isArray(ds.insuranceCompanies)) this.saveInsuranceCompanies(ds.insuranceCompanies);
    if (Array.isArray(ds.insuranceClaims)) this.saveInsuranceClaims(ds.insuranceClaims);
    if (Array.isArray(ds.labOrders)) this.saveLabOrders(ds.labOrders);
    if (Array.isArray(ds.supplyInvoices)) this.saveSupplyInvoices(ds.supplyInvoices);
    if (Array.isArray(ds.staffChatMessages)) this.saveStaffChatMessages(ds.staffChatMessages);
    if (Array.isArray(ds.purchaseReferenceItems)) {
      this.savePurchaseReferenceItems(ds.purchaseReferenceItems);
    }
    if (Array.isArray(ds.salesReturns)) this.saveSalesReturns(ds.salesReturns);
    if (Array.isArray(ds.documentArchives)) this.saveDocumentArchives(ds.documentArchives);
    if (Array.isArray(ds.endOfDayReports)) this.saveEndOfDayReports(ds.endOfDayReports);

    return { success: true, payload: { ...p, centerInfo: mergedCenter } };
  },

  // Reset only master dropdowns to clean dynamic state (without deleting business data)
  resetDropdownsToCleanSlate(): void {
    safeSet(STORAGE_KEYS.BRANCHES, INITIAL_BRANCHES);
    safeSet(STORAGE_KEYS.CASH_TILLS, INITIAL_CASH_TILLS);
    safeSet(STORAGE_KEYS.BANK_ACCOUNTS, INITIAL_BANK_ACCOUNTS);
    safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, INITIAL_CUSTOMER_GROUPS);
    safeSet(STORAGE_KEYS.EXPENSE_CATEGORIES, INITIAL_EXPENSE_CATEGORIES);
    safeSet(STORAGE_KEYS.INSURANCE_COMPANIES, INITIAL_INSURANCE_COMPANIES);
    safeSet(STORAGE_KEYS.OPTICAL_CATALOG, DEFAULT_OPTICAL_CATALOG);
    safeSet(STORAGE_KEYS.PURCHASE_REF_ITEMS, INITIAL_PURCHASE_REFERENCE_ITEMS);
    this.purgeLegacyDropdowns();
  },

  // Reset to initial defaults
  resetToDefaults() {
    safeSet(STORAGE_KEYS.CENTER_INFO, DEFAULT_CENTER_INFO);
    safeSet(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    safeSet(STORAGE_KEYS.EXAMS, INITIAL_EXAMS);
    safeSet(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
    safeSet(STORAGE_KEYS.RECEIPTS, INITIAL_RECEIPTS);
    safeSet(STORAGE_KEYS.CAMPAIGNS, INITIAL_CAMPAIGNS);
    safeSet(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE);
    safeSet(STORAGE_KEYS.BRANCHES, INITIAL_BRANCHES);
    safeSet(STORAGE_KEYS.CASH_TILLS, INITIAL_CASH_TILLS);
    safeSet(STORAGE_KEYS.BANK_ACCOUNTS, INITIAL_BANK_ACCOUNTS);
    safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, INITIAL_CUSTOMER_GROUPS);
    safeSet(STORAGE_KEYS.EXPENSE_CATEGORIES, INITIAL_EXPENSE_CATEGORIES);
    safeSet(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    safeSet(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS);
    safeSet(STORAGE_KEYS.STAFF, INITIAL_STAFF);
    safeSet(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
    safeSet(STORAGE_KEYS.USER_ROLE, 'admin');
    safeSet(STORAGE_KEYS.BRANCH_FILTER, 'all');
    safeSet(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
    safeSet(STORAGE_KEYS.ADVANCES, INITIAL_ADVANCES);
    safeSet(STORAGE_KEYS.BANK_DEPOSITS, INITIAL_BANK_DEPOSITS);
    safeSet(STORAGE_KEYS.AUDIT_ALERTS, INITIAL_AUDIT_ALERTS);
    safeSet(STORAGE_KEYS.INSURANCE_COMPANIES, INITIAL_INSURANCE_COMPANIES);
    safeSet(STORAGE_KEYS.INSURANCE_CLAIMS, INITIAL_INSURANCE_CLAIMS);
    safeSet(STORAGE_KEYS.LAB_ORDERS, INITIAL_LAB_ORDERS);
    safeSet(STORAGE_KEYS.SUPPLY_INVOICES, INITIAL_SUPPLY_INVOICES);
    safeSet(STORAGE_KEYS.STAFF_CHAT, INITIAL_STAFF_CHAT_MESSAGES);
    safeSet(STORAGE_KEYS.PURCHASE_REF_ITEMS, INITIAL_PURCHASE_REFERENCE_ITEMS);
    safeSet(STORAGE_KEYS.SALES_RETURNS, []);
    safeSet(STORAGE_KEYS.DOCUMENT_ARCHIVES, []);
    try {
      localStorage.removeItem(STORAGE_KEYS.SHIFT_CUTOFF_AT);
    } catch {}
    this.purgeLegacyDropdowns();
    this.clearIndexedDB();
  }
};
