export type ProductCategory = 'optics' | 'audiology' | 'accessories' | 'services';

export interface ProductItem {
  id: string;
  name: string;
  category: ProductCategory;
  brand: string;
  costPriceYER: number;
  sellingPriceYER: number;
  stockQty: number;
  description: string;
  features: string[];
  isHighMargin: boolean;
  barcode?: string;
  sku?: string;
}

export interface PatientExamRecord {
  id: string;
  patientName: string;
  phone: string;
  date: string;
  examType: 'optics_computer' | 'audiometry_hearing' | 'comprehensive';
  notes: string;
  // Optics measurements
  optics?: {
    rightEyeSphere: string;
    rightEyeCylinder: string;
    rightEyeAxis: string;
    leftEyeSphere: string;
    leftEyeCylinder: string;
    leftEyeAxis: string;
    pd: string; // Pupillary Distance
    lensTypeRecommended: string;
  };
  // Audiology measurements
  audiology?: {
    rightEarLossLevel: 'طبيعي' | 'بسيط' | 'متوسط' | 'شديد' | 'شديد جداً';
    leftEarLossLevel: 'طبيعي' | 'بسيط' | 'متوسط' | 'شديد' | 'شديد جداً';
    deviceRecommended: string;
    batteryType: '10' | '312' | '13' | '675';
    needsMold: boolean;
  };
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  category: ProductCategory;
  unitPriceYER: number;
  costPriceYER: number;
  quantity: number;
  totalYER: number;
}

export type PaymentTerm = 'نقداً' | 'أجل' | 'دفعات مجدولة' | 'أقساط' | 'أقساط / دفعات' | 'آجل';
export type PaymentChannelType = 'صندوق_نقدي' | 'حساب_مصرفي';

export interface BranchItem {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  isMain?: boolean;
  cashTillId?: string;
  customerGroupId?: string;
  managerStaffId?: string;
  managerName?: string;
}

export interface CashTillItem {
  id: string;
  name: string;
  branchId: string;
  branchName: string;
  currentBalanceYER: number;
  custodianName: string;
  currency?: CurrencyCode;
  openingBalanceInCurrency?: number;
  currentBalanceInCurrency?: number;
  currencyBalances?: Partial<Record<CurrencyCode, number>>;
}

export type BankEntityType = 'بنك' | 'صراف' | 'محفظة';

export interface BankAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branchId?: string;
  branchName?: string;
  entityType?: BankEntityType;
  active?: boolean;
  currentBalanceYER: number;
  currency?: CurrencyCode;
  openingBalanceInCurrency?: number;
  currentBalanceInCurrency?: number;
  currencyBalances?: Partial<Record<CurrencyCode, number>>;
  branchBalances?: Record<string, Partial<Record<CurrencyCode, number>>>;
}

export interface CustomerGroupItem {
  id: string;
  name: string;
  branchId?: string; // الفرع المرتبط بهذه المجموعة (أو 'all')
  branchName?: string;
  discountPercentage?: number;
  description: string;
  isInsuranceGroup?: boolean; // مجموعة عملاء تأمين مخصصة للفرع
  isOrdersGroup?: boolean; // مجموعة عملاء الطلبيات الخاصة (مرفوعة من الفرع للوحة الإدارة)
  insuranceCompanyId?: string;
  insuranceCompanyName?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  createdAtIso?: string;
  customerName: string;
  customerPhone: string;
  customerGroupId?: string;
  customerGroupName?: string;
  branchId: string;
  branchName: string;
  items: InvoiceItem[];
  subtotalYER: number;
  discountYER: number;
  totalYER: number;     // المبلغ الكلي
  paidYER: number;      // المبلغ الواصل
  remainingYER: number; // المبلغ المتبقي

  // Payment Term & Installment Breakdown
  paymentTerm: PaymentTerm; // نقداً / أقساط / آجل
  installmentDetails?: {
    installmentsCount: number;
    installmentAmountYER: number;
    frequency: string; // شهري / نصف شهري / أسبوعي
    nextDueDate?: string;
  };
  dueDate?: string; // تاريخ استحقاق الآجل أو القسط

  // Payment Channel (Drawer or Bank Deposit)
  paymentChannelType: PaymentChannelType; // صندوق_نقدي / حساب_مصرفي
  cashTillId?: string;
  cashTillName?: string;
  bankAccountId?: string;
  bankAccountName?: string;

  paymentMethod: 'نقداً' | 'كريمي/حوالة' | 'شبكة نقاط بيع';
  status: 'جاهز للتسليم' | 'قيد التجهيز في الورشة' | 'تم الاستلام بالكامل';
  notes?: string;
  // Dual spec notes
  isAudiologyOrder?: boolean;
  isOpticsOrder?: boolean;

  // Multi-Currency fields
  currency?: CurrencyCode;
  exchangeRate?: number;
  totalInCurrency?: number;
  paidInCurrency?: number;
  remainingInCurrency?: number;

  // Manual & Flexible Discount
  discountType?: 'amount' | 'percentage';
  discountValueInput?: number;

  // Staff Commission (مرونة كاملة في عمولات الموظفين)
  salesStaffId?: string;
  salesStaffName?: string;
  commissionType?: 'percentage' | 'fixed' | 'none';
  commissionRate?: number;
  commissionAmountYER?: number;

  // OCR & Image Capture fields
  invoiceImageUrl?: string;
  ocrExtractedData?: {
    extractedAt: string;
    rawText?: string;
    detectedCustomerName?: string;
    detectedPhone?: string;
    detectedAmount?: number;
    detectedDate?: string;
    confidenceScore?: number;
  };

  // Standard Optical Order Measurements & Catalog Specs (حصري لفواتير المبيعات والطلبيات النقدية/الدفعات/الأجل - مستثنى من التأمين)
  opticalOrderDetails?: OpticalOrderDetails;

  // Hearing Aid Warranty & Replacement (ضمان وتبديل السماعات الطبية)
  hearingAidWarranty?: HearingAidWarrantyInfo;
  hasReturns?: boolean;
  returnedAmountYER?: number;
  isApprovedLocked?: boolean;
  isSpecialOrder?: boolean;
  linkedLabOrderId?: string;

  // Medical & Optical Insurance Fields (عملاء ومطالبات التأمين)
  isInsuranceOrder?: boolean;
  insuranceDetails?: {
    companyId?: string;
    companyName?: string;
    insuranceCompanyId?: string;
    insuranceCompanyName?: string;
    insuranceCode: string; // الكود التأميني / رقم بطاقة التأمين
    approvalNumber: string; // رقم الموافقة
    approvalDate: string; // تاريخ الموافقة
    approvalExpiryDate?: string; // تاريخ انتهاء الصلاحية
    doctorName: string; // اسم الدكتور / الفاحص
    totalAmountYER: number; // المبلغ الكلي
    discountAmountYER: number; // الخصم
    netAfterDiscountYER?: number; // الصافي بعد الخصم
    patientCopayPercentage: number; // نسبة التحمل (%)
    patientCopayAmountYER: number; // مبلغ تحمل المريض (المسدد نقداً)
    insuranceNetClaimYER: number; // الصافي على شركة التأمين
    claimStatus: 'جديدة - بانتظار الرفع' | 'تم الرفع للمطالبة' | 'معتمدة ومطابقة' | 'مسددة من التأمين' | 'مرفوضة' | 'مرفوضة جزئياً';
  };
}

export type HearingAidOperationType = 'بيع جديد' | 'صيانة تحت الضمان' | 'تبديل ضمن الضمان';

export interface HearingAidWarrantyInfo {
  deviceModel: string;
  serialNumber: string;
  warrantyDurationValue: number;
  warrantyDurationUnit: 'أشهر' | 'سنوات';
  warrantyStartDate: string;
  warrantyEndDate: string;
  operationType: HearingAidOperationType;
  notes?: string;
}

// ----------------------------------------------------
// Sales Returns & Refunds (فواتير مردود المبيعات المستقلة)
// ----------------------------------------------------
export interface SalesReturnRecord {
  id: string;
  returnNumber: string;
  originalInvoiceId: string;
  originalInvoiceNumber: string;
  customerName: string;
  customerPhone?: string;
  branchId: string;
  branchName: string;
  returnAmountYER: number;
  currency: CurrencyCode;
  exchangeRate: number;
  returnAmountInCurrency: number;
  refundChannelType: 'صندوق_نقدي' | 'حساب_مصرفي';
  cashTillId?: string;
  cashTillName?: string;
  bankAccountId?: string;
  bankAccountName?: string;
  bankReferenceNumber?: string;
  reason: string;
  recordedBy: string;
  approvedBy?: string;
  approvedByPinVerified?: boolean;
  createdAt: string;
  createdAtIso?: string;
}

// ----------------------------------------------------
// Document Image Archiving (الأرشيف المصور للمستندات)
// ----------------------------------------------------
export type DocumentArchiveType =
  | 'فاتورة مبيعات يدوية'
  | 'فاتورة مشتريات'
  | 'مصروف تشغيلي'
  | 'سند إيداع بنكي';

export interface DocumentArchiveRecord {
  id: string;
  docType: DocumentArchiveType;
  title: string;
  referenceNumber?: string;
  partyName?: string;
  amountYER?: number;
  date: string;
  branchId: string;
  branchName: string;
  imageDataUrl: string;
  sizeKB?: number;
  notes?: string;
  recordedBy: string;
  createdAtIso: string;
}

export interface OpticalRxSpec {
  odSph: string;
  odCyl: string;
  odAxis: string;
  odAdd: string;
  osSph: string;
  osCyl: string;
  osAxis: string;
  osAdd: string;
  ipd: string;
}

export interface OpticalOrderDetails {
  itemCategory: string;
  itemType: string;
  color: string;
  rx: OpticalRxSpec;
}

export interface OpticalCatalogSettings {
  items: string[];
  types: string[];
  colors: string[];
  bankDirectory?: string[];
  hiddenBankDirectoryNames?: string[];
  bankEntityTypes?: Record<string, BankEntityType>;
  archivedBankAccountIds?: string[];
  supplierCategories?: string[];
}

export interface ThermalPrinterConfig {
  paperWidth: '80mm' | '58mm';
  printerLabel: string;
  autoPrintOnIssue: boolean;
  copies: number;
  showLogo: boolean;
  showQR: boolean;
  showRxMeasurements: boolean;
  fontSize: 'compact' | 'normal';
  footerNote: string;
}

export type CurrencyCode = 'YER' | 'SAR' | 'USD';

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  rateToYER: number; // For YER: 1, For SAR: e.g. 140, For USD: e.g. 535
  isBase?: boolean;
  updatedAt?: string;
}

export interface ReceiptVoucher {
  id: string;
  voucherNumber: string;
  date: string;
  createdAtIso?: string;
  type: 'قبض' | 'صرف';
  partyName: string;
  amountYER: number;
  category: string;
  referenceInvoiceId?: string;
  branchName?: string;
  channelType?: 'till' | 'bank';
  channelDestination?: string;
  expenseCategoryId?: string;
  linkedSupplierId?: string;
  linkedStaffId?: string;
  postedToExpenses?: boolean;
  receivedBy: string;
  notes: string;
}

export interface MaintenanceTicket {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  itemType: 'نظارة طبية' | 'نظارة شمسية' | 'سماعة رقمية' | 'قالب أذن/ملحقات';
  issueDescription: string;
  technicianNotes?: string;
  costEstimateYER: number;
  paidYER: number;
  status: 'قيد الفحص بالورشة' | 'بانتظار قطع الغيار' | 'تمت الصيانة وجاهز للتسليم' | 'تم التسليم للعميل';
  urgency: 'عادي' | 'عاجل ومستعجل';
  warrantyStatus: 'تحت الضمان المجاني' | 'خارج الضمان (مدفوع)';
  branchId?: string;
  branchName?: string;
}

export interface AIDACampaign {
  id: string;
  title: string;
  targetProduct: string;
  category: 'optics' | 'audiology' | 'bundle';
  audienceSegment: 'طلاب ومستخدمو شاشات' | 'كبار السن وضعاف السمع' | 'باحثون عن الأناقة' | 'أولياء الأمور والأطفال';
  aidaContent: {
    attention: string;
    interest: string;
    desire: string;
    action: string;
  };
  socialCopy: {
    whatsappStatus: string;
    facebookPost: string;
    instagramCaption: string;
  };
  financials: {
    campaignBudgetYER: number;
    expectedReach: number;
    expectedInquiries: number;
    expectedConversions: number;
    productSellingPriceYER: number;
    productCostPriceYER: number;
    estimatedRevenueYER: number;
    estimatedGrossProfitYER: number;
    estimatedNetProfitYER: number;
    roiPercentage: number;
  };
}

export interface CenterInfo {
  name: string;
  shortName: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  workingHours: string;
}

export type UserRole = 'admin' | 'branch_manager' | 'sales' | 'technician';

export type AppNavTab =
  | 'dashboard'
  | 'sales'
  | 'insurance'
  | 'customers'
  | 'suppliers'
  | 'expenses'
  | 'branches'
  | 'staff'
  | 'settings';

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  groupId: string;
  groupName: string;
  branchId: string;
  branchName: string;
  referredBy?: string; // المنسوب / الطبيب المحول أو جهة الإحالة
  notes?: string;
  createdAt: string;
}

export interface SupplierItem {
  id: string;
  name: string;
  company: string;
  category: string;
  phone: string;
  city: string;
  balanceDueYER: number;
  notes?: string;
}

export type StaffShift = 'فترة صباحية' | 'فترة مسائية' | 'دوام كامل';

export interface StaffMember {
  id: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  profession?: string; // المهنة (أخصائي بصريات، مهندس سمعيات، كاشير ومبيعات، فني ورشة...)
  hireDate?: string; // تاريخ التعيين / الإضافة
  branchId: string;
  branchName: string;
  phone: string;
  email?: string;
  salaryYER: number;
  baseSalaryYER?: number;
  commissionPercentage?: number; // نسبة العمولة المئوية المحتسبة من مبيعات الفرع
  allowancesYER?: number;
  deductionsYER?: number;
  supervisorManagerName?: string; // اسم المدير المشرف المعتمد
  permissions?: any; // صلاحيات الموظف الحية
  shift: StaffShift;
  workingHours: string;
  maxAdvanceLimitYER: number; // السقف المحدد للسلف والمسحوبات
  currentAdvanceBalanceYER: number; // رصيد السلف والمسحوبات الحالية
  commissionType?: 'percentage' | 'fixed' | 'none'; // نمط العمولة المرن
  commissionValue?: number; // القيمة أو النسبة المحددة يدوياً بحرية
  totalCommissionsEarnedYER?: number; // إجمالي العمولات المستحقة
  pin?: string; // رمز الدخول الرقمي الشخصي للموظف (PIN)
  assignedCashTillId?: string; // الصندوق النقدي المخصص للموظف عند النقل أو التعيين
  assignedCustomerGroupId?: string; // مجموعة العملاء المخصصة للموظف
  staffScope?: 'branch' | 'general_admin'; // نطاق الموظف: فرع محدد أم طاقم إداري عام لجميع الفروع
  generalAdminRole?: string; // المسمى الإداري العام (المدير العام، المحاسب العام، أمين المخازن...)
  active: boolean;
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  branchId: string;
  branchName: string;
  date: string;
  shift: StaffShift;
  status: 'حاضر' | 'متأخر' | 'نصف دوام' | 'غائب' | 'إجازة رسمية';
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
}

export interface StaffAdvanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  type: 'سلفة شخصية' | 'سلفة مدرسية/أعياد' | 'مسحوبات شخصية/شريك';
  date: string;
  createdAtIso?: string;
  amountYER: number;
  paidFromCashTillId: string;
  paidFromCashTillName: string;
  repaymentStatus: 'قيد الخصم' | 'مخصوم بالكامل' | 'مسدد نقداً';
  monthlyDeductionYER: number;
  totalDeductedYER: number;
  approvedBy: string;
  notes?: string;
}

export interface BankDepositConfirmation {
  id: string;
  date: string;
  remittanceDate?: string;
  bankAccountId: string;
  bankName: string;
  branchId?: string;
  branchName?: string;
  branchManagerName?: string;
  referenceNumber: string;
  amountYER: number;
  amountInCurrency?: number;
  currency?: CurrencyCode;
  depositorName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  status: 'مؤكد ومطابق' | 'بانتظار التأكيد' | 'مرفوض/غير مطابق';
  confirmedBy?: string;
  confirmedAt?: string;
  attachmentImageUrl?: string;
  notes?: string;
}

export type AuditActionCategory =
  | 'price_change'
  | 'invoice_delete'
  | 'invoice_edit'
  | 'exchange_rate'
  | 'expense_delete'
  | 'till_variance'
  | 'security'
  | 'deposit_confirm'
  | 'lab_order'
  | 'reminder'
  | 'accounting_approval';

export interface AuditAlert {
  id: string;
  type:
    | 'overdue_debt'
    | 'limit_exceeded'
    | 'bank_unconfirmed'
    | 'till_variance'
    | 'security_event'
    | 'record_deleted'
    | 'lab_order_overdue'
    | 'insurance_claim_pending'
    | 'lab_order_update'
    | 'branch_reminder'
    | 'deposit_confirmed'
    | 'accounting_approval';
  title: string;
  description: string;
  severity: 'warning' | 'critical' | 'info';
  date: string;
  referenceId?: string;
  isResolved: boolean;
  isRead?: boolean;
  readAt?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolvedByRole?: UserRole;
  resolutionNote?: string;
  actorName?: string;
  actorRole?: UserRole;
  actionCategory?: AuditActionCategory;
  timestamp?: string;
  branchId?: string;
  branchName?: string;
  customerId?: string;
  customerName?: string;
  labOrderId?: string;
  depositRef?: string;
  reminderAt?: string;
  isReminder?: boolean;
  previousValue?: string;
  newValue?: string;
}

export interface ExpenseCategoryItem {
  id: string;
  name: string;
  description?: string;
}

export interface ExpenseItem {
  id: string;
  date: string;
  createdAtIso?: string;
  title: string;
  category: string;
  amountYER: number;
  branchId: string;
  branchName: string;
  paidFromChannel: string; // صندوق الفرع أو حساب مصرفي
  recordedBy: string;
  attachmentImageUrl?: string;
  notes?: string;
}

// ----------------------------------------------------
// Medical & Optical Insurance Management (عملاء ومطالبات التأمين)
// ----------------------------------------------------
export interface InsuranceCompanyItem {
  id: string;
  name: string;
  code: string;
  defaultDiscountPercentage: number;
  defaultCopayPercentage: number;
  phone?: string;
  email?: string;
  address?: string;
  contactPerson?: string;
  notes?: string;
  active: boolean;
}

export type InsuranceServiceType =
  | 'نظارات طبية'
  | 'إطار ونظارة شمسية'
  | 'عدسات لاصقة'
  | 'فحص نظر كمبيوتري'
  | 'سماعات طبية'
  | 'صيانة وقطع غيار';

export type InsuranceClaimStatus =
  | 'جديدة - بانتظار الرفع'
  | 'تم الرفع للمطالبة'
  | 'معتمدة ومطابقة'
  | 'مسددة من التأمين'
  | 'مرفوضة'
  | 'مرفوضة جزئياً';

export interface InsuranceClaimRecord {
  id: string;
  claimNumber: string; // رقم المطالبة مثلاً CLM-2026-081
  patientName: string; // اسم المريض
  patientPhone?: string; // هاتف المريض
  insuranceCompanyId: string; // معرف شركة التأمين
  insuranceCompanyName: string; // اسم شركة التأمين
  insuranceCode: string; // الكود التأميني / رقم بطاقة التأمين
  approvalNumber: string; // رقم الموافقة
  approvalDate: string; // تاريخ الموافقة
  approvalExpiryDate?: string; // تاريخ انتهاء الصلاحية
  doctorName: string; // اسم الدكتور / الفاحص
  serviceType: InsuranceServiceType; // نوع الخدمة
  itemDescription: string; // تفاصيل الصنف أو العدسات
  totalAmountYER: number; // المبلغ الكلي
  discountAmountYER: number; // الخصم
  netAfterDiscountYER: number; // الصافي بعد الخصم
  patientCopayPercentage: number; // نسبة التحمل (%)
  patientCopayAmountYER: number; // مبلغ التحمل (المسدد من المريض)
  insuranceNetClaimYER: number; // الصافي على شركة التأمين (المطالبة)
  insuranceCoverageCapYER?: number; // سقف التغطية التأمينية
  copayPaidStatus: 'مدفوع نقداً' | 'مدفوع عبر بنك' | 'مدفوع إلكتروني' | 'بانتظار السداد' | 'آجل / ذمة';
  claimStatus: InsuranceClaimStatus; // حالة المطالبة
  branchId: string;
  branchName: string;
  linkedInvoiceId?: string;
  linkedInvoiceNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  settledAt?: string;
  settledReference?: string;
}

// ----------------------------------------------------
// External Rx Lab Lens Orders (طلبيات تصنيع العدسات الخارجية)
// ----------------------------------------------------
export type LabOrderStatus =
  | 'بانتظار الاعتماد'
  | 'معتمدة للمورد'
  | 'قيد التجهيز'
  | 'واصلة للفرع'
  | 'مرسلة للمعمل الخارجي'
  | 'قيد التصنيع والقص بالمعمل'
  | 'وصلت من المعمل وفحص الجودة'
  | 'جاهزة للتسليم للعميل'
  | 'تم التسليم للعميل'
  | 'ملغاة';

export interface SupplierOrderChatMessage {
  id: string;
  senderName: string;
  senderRole: 'branch' | 'admin' | 'supplier';
  text: string;
  statusTag?: LabOrderStatus;
  attachmentImageUrl?: string;
  createdAt: string;
}

export interface ExternalLabOrder {
  id: string;
  orderNumber: string; // e.g. LAB-2026-104
  patientId?: string;
  patientName: string;
  patientPhone: string;
  requestedFor?: string; // لمن طُلبت الطلبية (اسم العميل / الطبيب / مخزون الفرع)
  customerGroupId?: string;
  customerGroupName?: string;
  orderDate: string;
  expectedDeliveryDate: string; // موعد التسليم المتوقع لتجنب التأخير والمشاكل مع العميل
  labName: string; // معمل رخيصة، معمل صنعاء، معمل الدولية، معمل الرازي...
  supplierId?: string;
  supplierPhone?: string;
  departmentApproval?: string; // اعتماد / طلب الإدارة المختصة (إدارة البصريات، إدارة السمعيات، الإدارة العامة)
  approvedBy?: string;
  approvedAt?: string;
  isApproved?: boolean;
  lensType: string; // نوع العدسات أو التصنيع المطلوب
  refractionDetails?: {
    rightEyeSphere: string;
    rightEyeCylinder: string;
    rightEyeAxis: string;
    rightEyeAdd?: string;
    leftEyeSphere: string;
    leftEyeCylinder: string;
    leftEyeAxis: string;
    leftEyeAdd?: string;
    pd: string; // IPD البعد البؤري
    addition?: string;
  };
  frameDetails?: string; // إطار العميل / إطار المركز
  orderCurrency?: CurrencyCode;
  priceSAR?: number; // السعر بالريال السعودي (ر.س)
  costSAR?: number; // تكلفة المورد بالريال السعودي (ر.س)
  costYER: number; // تكلفة المعمل
  priceYER: number; // سعر البيع للعميل
  paidYER: number; // العربون / الواصل
  remainingYER: number; // المتبقي
  status: LabOrderStatus;
  isUrgent?: boolean; // عاجل VIP
  notes?: string;
  invoiceAttachmentUrl?: string; // صورة الفاتورة المرفوعة من الفرع للإدارة المختصة والمورد
  supplierChatMessages?: SupplierOrderChatMessage[]; // سجل المتابعة والمحادثة مع المورد الخارجي
  linkedInvoiceId?: string;
  linkedInvoiceNumber?: string;
  branchId?: string;
  branchName: string;
  createdAt: string;
  updatedAt?: string;
}

// ----------------------------------------------------
// Purchases Master Reference Items (جدول أصناف المشتريات المرجعي)
// ----------------------------------------------------
export interface PurchaseReferenceItem {
  id: string;
  itemName: string; // اسم الصنف
  itemType: string; // النوع
  measurement: string; // القياس
  category?: string;
  createdAt?: string;
}

// ----------------------------------------------------
// Supplier Supply Invoices & Purchases (فواتير التوريد والمشتريات)
// ----------------------------------------------------
export interface LensPurchaseRow {
  id: string;
  lensType: string;
  odSph: string;
  odCyl: string;
  odAxis: string;
  odAdd: string;
  osSph: string;
  osCyl: string;
  osAxis: string;
  osAdd: string;
  qty: number;
  unitPriceYER: number;
  rowTotalYER: number;
}

export interface SupplyInvoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  itemsDescription: string;
  lensItems?: LensPurchaseRow[];
  category: string;
  totalAmountYER: number;
  paidAmountYER: number;
  remainingAmountYER: number;
  paymentChannel: 'صندوق_نقدي' | 'حساب_مصرفي' | 'آجل';
  tillOrBankName?: string;
  branchId?: string;
  branchName: string;
  attachmentImageUrl?: string;
  notes?: string;
  createdAt: string;
  createdAtIso?: string;
}

// ----------------------------------------------------
// Auth User Session & RBAC Profiles
// ----------------------------------------------------
export interface AuthUserSession {
  email: string;
  name: string;
  role: UserRole;
  branchId: string;
  branchName: string;
  staffId?: string;
  assignedCashTillId?: string;
  assignedCustomerGroupId?: string;
  permissions?: any;
  token?: string;
  loginTime: string;
}

// ----------------------------------------------------
// End of Day (EOD) Reconciliation & Shift Closing Report
// ----------------------------------------------------
export interface EndOfDayReport {
  id: string;
  reportNumber: string;
  date: string;
  branchId: string;
  branchName: string;
  cashierName: string;
  cashierEmail: string;

  // 1. Sales Breakdown
  totalSalesYER: number;
  cashSalesYER: number;
  creditSalesYER: number;
  insuranceSalesYER: number;
  installmentsSalesYER: number;
  invoicesCount: number;

  // 2. Receipts, Returns & Expenses
  receiptsCollectedYER: number;
  receiptsCount: number;
  salesReturnsYER?: number;
  salesReturnsCashYER?: number;
  salesReturnsCount?: number;
  expensesPaidYER: number;
  expensesCount: number;
  netCashFlowYER: number;
  netCashFlowSAR?: number;
  netCashFlowUSD?: number;
  sarExchangeRate?: number;
  usdExchangeRate?: number;

  // 3. Purchases & Supplier Obligations
  supplyPurchasesYER: number;
  supplyPaidYER: number;
  supplyRemainingDueYER: number;

  // 3b. Staff Advances & Personal Drawings
  advancesCount?: number;
  advancesPaidYER?: number;

  // 4. Cash Till Reconciliation
  openingBalanceYER: number;
  expectedDrawerCashYER: number;
  actualCountedCashYER: number;
  cashVarianceYER: number;
  varianceStatus: 'مطابق تماماً' | 'عجز نقدي' | 'فائض نقدي';

  // 5. Net Cash Deposit & Custody Clearance (إيداع صافي النقدية وإخلاء عهدة الموظف)
  depositChannelType?: 'bank' | 'cash_handover';
  depositBankAccountId?: string;
  depositBankName?: string;
  depositChannelName?: string;
  depositReferenceNumber?: string;
  branchManagerName?: string;
  depositorName?: string;
  depositCurrency?: CurrencyCode;
  depositedAmountInCurrency?: number;
  depositedAmountYER?: number;
  remittanceDate?: string;
  custodyCleared?: boolean;
  custodyClearedAt?: string;

  notes?: string;
  syncedToGoogleSheets: boolean;
  syncedAt?: string;
  closedAtIso?: string;
  createdAt: string;
}

// ----------------------------------------------------
// Desktop ERP Journal Entries (قيود محاسبية معيارية)
// [رقم الحساب | مدين | دائن | البيان]
// ----------------------------------------------------
export interface ERPJournalEntry {
  accountNumber: string;
  accountName: string;
  debitYER: number;
  creditYER: number;
  description: string;
  referenceNumber: string;
  date: string;
  branchName?: string;
}

// ----------------------------------------------------
// Internal Staff Chat & Smart Interactive Work Bot
// ----------------------------------------------------
export type StaffChatChannel = 'general' | 'branch' | 'instructions' | 'frames_inquiry' | 'bot';
export type StaffChatCategory = 'general' | 'opinion' | 'instruction' | 'frame_inquiry' | 'bot_reply';

export interface StaffChatReply {
  id: string;
  senderName: string;
  statusBadge?: string;
  text: string;
  createdAt: string;
}

export interface StaffChatMessage {
  id: string;
  channel: StaffChatChannel;
  category: StaffChatCategory;
  senderName: string;
  senderRole: UserRole;
  branchId: string;
  branchName: string;
  text: string;
  imageDataUrl?: string;
  isBot?: boolean;
  replies?: StaffChatReply[];
  createdAt: string;
}
