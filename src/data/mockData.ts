import type {
  AIDACampaign,
  AuditAlert,
  BankAccountItem,
  BankDepositConfirmation,
  BranchItem,
  CashTillItem,
  CenterInfo,
  CurrencyConfig,
  CustomerGroupItem,
  CustomerItem,
  ExpenseCategoryItem,
  ExpenseItem,
  ExternalLabOrder,
  InsuranceClaimRecord,
  InsuranceCompanyItem,
  InvoiceRecord,
  MaintenanceTicket,
  OpticalCatalogSettings,
  PatientExamRecord,
  ProductItem,
  PurchaseReferenceItem,
  ReceiptVoucher,
  StaffAdvanceRecord,
  StaffAttendanceRecord,
  StaffChatMessage,
  StaffMember,
  SupplierItem,
  SupplyInvoice,
  ThermalPrinterConfig
} from '../types';

export const INITIAL_BRANCHES: BranchItem[] = [];
export const INITIAL_CASH_TILLS: CashTillItem[] = [];
export const INITIAL_BANK_ACCOUNTS: BankAccountItem[] = [];
export const INITIAL_CUSTOMER_GROUPS: CustomerGroupItem[] = [];
export const INITIAL_EXPENSE_CATEGORIES: ExpenseCategoryItem[] = [];
export const INITIAL_PRODUCTS: ProductItem[] = [];
export const INITIAL_EXAMS: PatientExamRecord[] = [];
export const INITIAL_INVOICES: InvoiceRecord[] = [];
export const INITIAL_RECEIPTS: ReceiptVoucher[] = [];
export const INITIAL_CAMPAIGNS: AIDACampaign[] = [];
export const INITIAL_MAINTENANCE: MaintenanceTicket[] = [];
export const INITIAL_CUSTOMERS: CustomerItem[] = [];
export const INITIAL_SUPPLIERS: SupplierItem[] = [];
export const INITIAL_STAFF: StaffMember[] = [];
export const INITIAL_EXPENSES: ExpenseItem[] = [];
export const INITIAL_ATTENDANCE: StaffAttendanceRecord[] = [];
export const INITIAL_ADVANCES: StaffAdvanceRecord[] = [];
export const INITIAL_BANK_DEPOSITS: BankDepositConfirmation[] = [];
export const INITIAL_AUDIT_ALERTS: AuditAlert[] = [];
export const INITIAL_INSURANCE_COMPANIES: InsuranceCompanyItem[] = [];
export const INITIAL_INSURANCE_CLAIMS: InsuranceClaimRecord[] = [];
export const INITIAL_LAB_ORDERS: ExternalLabOrder[] = [];
export const INITIAL_SUPPLY_INVOICES: SupplyInvoice[] = [];
export const INITIAL_STAFF_CHAT_MESSAGES: StaffChatMessage[] = [];
export const INITIAL_PURCHASE_REFERENCE_ITEMS: PurchaseReferenceItem[] = [];

export const DEFAULT_CENTER_INFO: CenterInfo = {
  name: '',
  shortName: '',
  city: '',
  address: '',
  phone: '',
  whatsapp: '',
  workingHours: ''
};

export const SADA_CENTER_INFO = DEFAULT_CENTER_INFO;
export const DEFAULT_BANK_DIRECTORY: string[] = [];
export const DEFAULT_SUPPLIER_CATEGORIES: string[] = [];

export const DEFAULT_OPTICAL_CATALOG: OpticalCatalogSettings = {
  items: [],
  types: [],
  colors: [],
  bankDirectory: [],
  supplierCategories: []
};

export const DEFAULT_PRINTER_CONFIG: ThermalPrinterConfig = {
  paperWidth: '80mm',
  printerLabel: '',
  autoPrintOnIssue: false,
  copies: 1,
  showLogo: false,
  showQR: false,
  showRxMeasurements: false,
  fontSize: 'normal',
  footerNote: ''
};

export const DEFAULT_CURRENCY_CONFIGS: CurrencyConfig[] = [
  { code: 'YER', name: 'ريال يمني', symbol: 'ر.ي', rateToYER: 1, isBase: true },
  { code: 'SAR', name: 'ريال سعودي', symbol: 'ر.س', rateToYER: 140 },
  { code: 'USD', name: 'دولار أمريكي', symbol: '$', rateToYER: 535 }
];
