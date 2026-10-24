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

export type PaymentTerm = 'نقداً' | 'أجل' | 'دفعات مجدولة' | 'أقساط' | 'آجل';
export type PaymentChannelType = 'صندوق_نقدي' | 'حساب_مصرفي';

export interface BranchItem {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  isMain?: boolean;
}

export interface CashTillItem {
  id: string;
  name: string;
  branchId: string;
  branchName: string;
  currentBalanceYER: number;
  custodianName: string;
}

export interface BankAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branchName?: string;
  currentBalanceYER: number;
}

export interface CustomerGroupItem {
  id: string;
  name: string;
  branchId?: string; // الفرع المرتبط بهذه المجموعة (أو 'all')
  branchName?: string;
  discountPercentage?: number;
  description: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  createdAt: string;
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
  type: 'قبض' | 'صرف';
  partyName: string;
  amountYER: number;
  category: 'مبيعات نظارات' | 'مبيعات سماعات' | 'فحص كمبيوتري' | 'صيانة وقطع غيار' | 'مشتريات وبضائع' | 'إيجار ومصاريف تشغيل';
  referenceInvoiceId?: string;
  branchName?: string;
  channelDestination?: string;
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
  category: 'عدسات طبية ورقمية' | 'إطارات ونظارات شمسية' | 'سماعات رقمية وملحقات' | 'أجهزة فحص ومعدات ورشة';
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
  branchId: string;
  branchName: string;
  phone: string;
  email?: string;
  salaryYER: number;
  baseSalaryYER?: number;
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
  status: 'حاضر' | 'متأخر' | 'غائب' | 'إجازة رسمية';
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
  bankAccountId: string;
  bankName: string;
  referenceNumber: string;
  amountYER: number;
  depositorName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  status: 'مؤكد ومطابق' | 'بانتظار التأكيد' | 'مرفوض/غير مطابق';
  confirmedBy?: string;
  confirmedAt?: string;
  notes?: string;
}

export interface AuditAlert {
  id: string;
  type: 'overdue_debt' | 'limit_exceeded' | 'bank_unconfirmed' | 'till_variance';
  title: string;
  description: string;
  severity: 'warning' | 'critical' | 'info';
  date: string;
  referenceId?: string;
  isResolved: boolean;
}

export interface ExpenseCategoryItem {
  id: string;
  name: string;
  description?: string;
}

export interface ExpenseItem {
  id: string;
  date: string;
  title: string;
  category: string;
  amountYER: number;
  branchId: string;
  branchName: string;
  paidFromChannel: string; // صندوق الفرع أو حساب مصرفي
  recordedBy: string;
  notes?: string;
}

