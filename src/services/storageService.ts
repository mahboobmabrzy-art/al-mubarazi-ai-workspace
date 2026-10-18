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
  AuditAlert
} from '../types';
import {
  SADA_CENTER_INFO,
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
  INITIAL_CUSTOMERS,
  INITIAL_SUPPLIERS,
  INITIAL_STAFF,
  INITIAL_EXPENSES,
  INITIAL_ATTENDANCE,
  INITIAL_ADVANCES,
  INITIAL_BANK_DEPOSITS,
  INITIAL_AUDIT_ALERTS
} from '../data/mockData';

const STORAGE_KEYS = {
  CENTER_INFO: 'sada_center_info_v1',
  PRODUCTS: 'sada_products_v1',
  EXAMS: 'sada_exams_v1',
  INVOICES: 'sada_invoices_v1',
  RECEIPTS: 'sada_receipts_v1',
  CAMPAIGNS: 'sada_campaigns_v1',
  MAINTENANCE: 'sada_maintenance_v1',
  BRANCHES: 'sada_branches_v1',
  CASH_TILLS: 'sada_cash_tills_v1',
  BANK_ACCOUNTS: 'sada_bank_accounts_v1',
  CUSTOMER_GROUPS: 'sada_customer_groups_v1',
  CUSTOMERS: 'sada_customers_v1',
  SUPPLIERS: 'sada_suppliers_v1',
  STAFF: 'sada_staff_v1',
  EXPENSES: 'sada_expenses_v1',
  USER_ROLE: 'sada_user_role_v1',
  BRANCH_FILTER: 'sada_branch_filter_v1',
  ATTENDANCE: 'sada_attendance_v1',
  ADVANCES: 'sada_advances_v1',
  BANK_DEPOSITS: 'sada_bank_deposits_v1',
  AUDIT_ALERTS: 'sada_audit_alerts_v1'
};

function safeGet<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    return parsed as T;
  } catch (err) {
    console.error(`Storage read error for key "${key}":`, err);
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`Storage write error for key "${key}":`, err);
    return false;
  }
}

export const storageService = {
  getCenterInfo(): CenterInfo {
    return safeGet<CenterInfo>(STORAGE_KEYS.CENTER_INFO, SADA_CENTER_INFO);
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
    return safeGet<BranchItem[]>(STORAGE_KEYS.BRANCHES, INITIAL_BRANCHES);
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
    return safeGet<CustomerGroupItem[]>(STORAGE_KEYS.CUSTOMER_GROUPS, INITIAL_CUSTOMER_GROUPS);
  },
  saveCustomerGroups(groups: CustomerGroupItem[]): boolean {
    return safeSet(STORAGE_KEYS.CUSTOMER_GROUPS, groups);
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
    return safeGet<StaffMember[]>(STORAGE_KEYS.STAFF, INITIAL_STAFF);
  },
  saveStaff(staff: StaffMember[]): boolean {
    return safeSet(STORAGE_KEYS.STAFF, staff);
  },

  getExpenses(): ExpenseItem[] {
    return safeGet<ExpenseItem[]>(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
  },
  saveExpenses(expenses: ExpenseItem[]): boolean {
    return safeSet(STORAGE_KEYS.EXPENSES, expenses);
  },

  getUserRole(): UserRole {
    return safeGet<UserRole>(STORAGE_KEYS.USER_ROLE, 'admin');
  },
  saveUserRole(role: UserRole): boolean {
    return safeSet(STORAGE_KEYS.USER_ROLE, role);
  },

  getBranchFilter(): string {
    return safeGet<string>(STORAGE_KEYS.BRANCH_FILTER, 'all');
  },
  saveBranchFilter(branchId: string): boolean {
    return safeSet(STORAGE_KEYS.BRANCH_FILTER, branchId);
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

  // Reset to initial Sada Center defaults
  resetToDefaults() {
    safeSet(STORAGE_KEYS.CENTER_INFO, SADA_CENTER_INFO);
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
  }
};


