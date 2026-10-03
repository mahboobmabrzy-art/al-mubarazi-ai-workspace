export type AppTab = 'main' | 'operations' | 'insurance' | 'archive' | 'products' | 'whatsapp' | 'marketing' | 'permissions' | 'settings' | 'github';

export type UserRole = 'customer' | 'employee';

// المستويات الثلاثة الدقيقة للصلاحيات والحوكمة المالية
export type SystemUserRole = 'almubarazi_admin' | 'branch_supervisor' | 'sales_cashier';

// للحفاظ على التوافقية السابقة
export type SystemUserType = SystemUserRole;

export interface RolePermissions {
  roleId: SystemUserRole;
  roleNameArabic: string;
  roleBadge: string;
  description: string;
  canPerformSales: boolean;           // تسجيل عمليات المبيعات وفواتير الزبائن
  canReceiveCash: boolean;            // استلام النقدية وسندات الدفع (الكريمي/التضامن)
  canDispatchToWarehouse: boolean;    // تصوير الفواتير بـ OCR وطلب الصرف من المخازن
  canExecuteShiftClearance: boolean;  // إخلاء العهدة النقدية بنهاية الدوام
  canApproveShiftClearance: boolean;  // اعتماد ومطابقة محاضر إخلاء العهدة
  canViewDailyShiftTotal: boolean;    // رؤية حركة ورديته الحالية فقط
  canViewBranchProfits: boolean;      // رؤية أرباح الفرع (محظور على البائع)
  canViewCompanyTotals: boolean;      // رؤية إجماليات مبيعات المركز والفروع (محظور على البائع والمشرف)
  canViewTotalProfits: boolean;       // رؤية الأرباح الصافية وهوامش الربح COGS (حصري للمبرزي)
  canManageBranches: boolean;         // إضافة وتعديل الفروع ومواقعها (حصري للمبرزي)
  canManagePricingAndCOGS: boolean;   // تعديل أسعار البيع وتكلفة الجملة (حصري للمبرزي)
  canManageEmployees: boolean;        // إضافة وتعديل الموظفين وتحديد صلاحياتهم
  canManageBanks: boolean;            // إضافة وتعديل حسابات البنوك المعتمدة
  canManageInsuranceCompanies: boolean; // إضافة وتعديل شركات التأمين ومجموعات العملاء
  canExportAccountingAndSheets: boolean; // ترحيل القيود للنظام المحاسبي وجداول جوجل
  canApproveArchivedDocs: boolean;    // اعتماد وفحص مستندات الأرشيف وسندات الموردين والمصروفات
}

export const ROLE_PERMISSIONS_CONFIG: Record<SystemUserRole, RolePermissions> = {
  almubarazi_admin: {
    roleId: 'almubarazi_admin',
    roleNameArabic: 'المبرزي (المدير والمحاسب العام)',
    roleBadge: 'مدير كامل الصلاحيات',
    description: 'صلاحيات إدارية ومالية شاملة لكافة الأرقام، الأرباح، التكاليف، شركات التأمين، الموردين، المصروفات، الأرشيف وجداول جوجل.',
    canPerformSales: true,
    canReceiveCash: true,
    canDispatchToWarehouse: true,
    canExecuteShiftClearance: true,
    canApproveShiftClearance: true,
    canViewDailyShiftTotal: true,
    canViewBranchProfits: true,
    canViewCompanyTotals: true,
    canViewTotalProfits: true,
    canManageBranches: true,
    canManagePricingAndCOGS: true,
    canManageEmployees: true,
    canManageBanks: true,
    canManageInsuranceCompanies: true,
    canExportAccountingAndSheets: true,
    canApproveArchivedDocs: true
  },
  branch_supervisor: {
    roleId: 'branch_supervisor',
    roleNameArabic: 'مشرف فرع',
    roleBadge: 'مبيعات + إخلاء عهدة + أرشفة',
    description: 'إدارة مبيعات الفرع، فواتير التأمين والموردين، إخلاء العهدة، أرشفة المصروفات، وتصدير الجداول دون رؤية أرباح المؤسسة الكلية.',
    canPerformSales: true,
    canReceiveCash: true,
    canDispatchToWarehouse: true,
    canExecuteShiftClearance: true,
    canApproveShiftClearance: false,
    canViewDailyShiftTotal: true,
    canViewBranchProfits: false,
    canViewCompanyTotals: false,
    canViewTotalProfits: false,
    canManageBranches: false,
    canManagePricingAndCOGS: false,
    canManageEmployees: false,
    canManageBanks: false,
    canManageInsuranceCompanies: true,
    canExportAccountingAndSheets: true,
    canApproveArchivedDocs: true
  },
  sales_cashier: {
    roleId: 'sales_cashier',
    roleNameArabic: 'بائع / كاشير',
    roleBadge: 'مبيعات وكاشير فقط (مقيد)',
    description: 'واجهة سريعة ومبسطة لتسجيل فواتير الزبائن (نقداً، تأمين، آجل، دفعات)، تصوير وسحب مستندات الوردية للأرشيف، وطباعة الفاتورة الحرارية؛ محظور من رؤية أرباح المؤسسة وإجماليات الفروع.',
    canPerformSales: true,
    canReceiveCash: true,
    canDispatchToWarehouse: true,
    canExecuteShiftClearance: false,
    canApproveShiftClearance: false,
    canViewDailyShiftTotal: false,
    canViewBranchProfits: false,
    canViewCompanyTotals: false,
    canViewTotalProfits: false,
    canManageBranches: false,
    canManagePricingAndCOGS: false,
    canManageEmployees: false,
    canManageBanks: false,
    canManageInsuranceCompanies: false,
    canExportAccountingAndSheets: false,
    canApproveArchivedDocs: false
  }
};

export type CustomerGroupType = 'نقداً' | 'تأمين صحي' | 'دفعات وأقساط' | 'آجل / حسابات مدينة';

export interface InsuranceCompany {
  id: string;
  name: string;
  code: string;
  defaultDiscountPercent: number;
  defaultCopayPercent: number;
  contactPerson: string;
  phone: string;
  activeClaimsCount: number;
  accountCode?: string; // e.g. 110401-INS-UNITED
  policyNotes?: string;
  status: 'نشط' | 'معلق';
}

export interface OpticsEyeExam {
  sphRight: string;
  cylRight: string;
  axisRight: string;
  sphLeft: string;
  cylLeft: string;
  axisLeft: string;
  addPower?: string;
  pupillaryDistance?: string; // PD
  recommendedLens: string;    // عدسات حماية شاشات وبلوكات / ضد كسر / متعددة البؤر
}

export interface AudiologyExam {
  rightEarLossDB: number;     // فقدان السمع للأذن اليمنى بالديسيبل
  leftEarLossDB: number;      // فقدان السمع للأذن اليسرى بالديسيبل
  hearingLossType: 'طبيعي' | 'بسيط (26-40 dB)' | 'متوسط (41-55 dB)' | 'شديد (56-70 dB)' | 'عميق (+71 dB)';
  recommendedAid: string;     // e.g. ReSound LiNX Quattro / ReSound Key
  earMoldType?: string;
}

export interface PatientMedicalRecord {
  id: string;
  recordNumber: string;       // MRN-2026-XXXX
  patientName: string;
  patientPhone: string;
  age: number;
  gender: 'ذكر' | 'أنثى';
  insuranceCompanyId: string;
  insuranceCompanyName: string;
  insuranceCardNumber: string;
  approvalReferenceNo: string;
  approvalDate: string;        // تاريخ الموافقة
  approvalExpiryDate?: string; // تاريخ انتهاء سريان الموافقة (لتنبيهات الصلاحية)
  deliveryDate: string;        // تاريخ التسليم المتوقع أو الفعلي
  deliveryStatus: 'بانتظار التجهيز والمعمل' | 'جاهز للتسليم بالفرع' | 'تم التسليم للمريض';
  deliveryNotes?: string;
  procedureCode: string;
  recordType: 'بصريات (كشف نظر)' | 'سمعيات (تخطيط سمع)' | 'شامل بصريات وسمعيات';
  opticsExam?: OpticsEyeExam;
  audiologyExam?: AudiologyExam;
  clinicalNotes: string;
  diagnosingSpecialist: string;
  date: string;
  branch: string;
  grossAmountYER: number;      // المبلغ الإجمالي الكلي قبل الخصم
  discountPercent: number;     // نسبة الخصم %
  discountAmountYER: number;   // مبلغ الخصم
  copayPercent: number;        // نسبة التحمل %
  patientCopayYER: number;     // مبلغ التحمل الواجب دفعه نقداً
  insuranceClaimYER: number;   // الصافي / صافي مطالبة شركة التأمين
  approvalStatus: 'معتمد' | 'بانتظار الموافقة' | 'مرفوض';
  claimPaymentStatus: 'تم السداد' | 'قيد التحصيل' | 'بانتظار المطالبة';
  invoiceLinkedNo?: string;
  syncedToGoogleSheets: boolean;
}

export interface CustomerInsuranceDetails {
  insuranceCompanyId: string;
  insuranceCompanyName: string;
  insuranceCardNumber: string;    // الرقم التأميني
  approvalReferenceNo: string;    // رقم الموافقة الطبية
  approvalDate: string;           // تاريخ الموافقة
  approvalExpiryDate?: string;    // تاريخ انتهاء الموافقة
  deliveryDate?: string;          // تاريخ التسليم
  deliveryStatus?: 'بانتظار التجهيز والمعمل' | 'جاهز للتسليم بالفرع' | 'تم التسليم للمريض';
  procedureCode: string;          // كود الإجراء / التشخيص (مثال: OPT-2026-LNS)
  discountPercent: number;        // نسبة الخصم %
  discountAmountYER: number;      // مبلغ الخصم
  patientCopayPercent: number;    // نسبة تحمل العميل %
  patientCopayAmountYER: number;  // المبلغ الواجب سداده نقداً من العميل (التحمل)
  insuranceClaimAmountYER: number;// صافي المبلغ المطالب به شركة التأمين (الصافي)
}

export interface CustomerGroupOption {
  id: CustomerGroupType;
  name: string;
  description: string;
  badgeColor: string;
}

export interface CustomerGroupEntity {
  id: string;
  name: string;
  category: CustomerGroupType;
  code: string;
  description: string;
  // Accounting Link
  accountNumber: string; // رقم الحساب في الدليل المحاسبي
  accountName: string;   // اسم الحساب في الدليل المحاسبي
  // Specific Fields Configuration
  discountCode?: string;
  defaultDiscountPercent: number;
  // Insurance specific fields
  insuranceCompanyLinked?: string;
  defaultCopayPercent?: number;
  requiresApprovalNumber?: boolean;
  requiresInsuranceCardNo?: boolean;
  requiresProcedureCode?: boolean;
  // Installment/Credit specific fields
  maxCreditLimitYER?: number;
  maxInstallmentMonths?: number;
  downPaymentMinPercent?: number;
  // Status & Meta
  activeCustomersCount: number;
  totalTransactionsYER: number;
  status: 'نشط' | 'معلق';
}

export interface BranchOrder {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string; // تم حفظ رقم الهاتف لغرض المتابعة والتسويق وإرسال إشعار الإيصال
  customerGroup: CustomerGroupType | string;
  branch: string;
  type: 'بصريات (ضد ليزر)' | 'بصريات (ضد كسر)' | 'عدسات لاصقة' | 'نظارات شمسية' | 'سمعيات ReSound' | 'باقة متكاملة';
  items: string;
  grossAmountYER: number;        // الإجمالي قبل الخصم / المبلغ الكلي
  amountYER: number;             // الصافي المطلوب للفاتورة
  paidAmountYER?: number;        // المبلغ الواصل / المسدد نقداً أو بنكياً
  remainingAmountYER?: number;   // المبلغ المتبقي / الرصيد الآجل
  paymentMethod: string;
  status: 'بانتظار الصرف' | 'قيد التجهيز بالمخازن' | 'جاهز للاستلام' | 'تم التسليم';
  timestamp: string;
  employeeName: string;
  insuranceDetails?: CustomerInsuranceDetails;
  installmentNotes?: string;
  creditNotes?: string;
  whatsappReceiptSent?: boolean;
  receiptSentAt?: string;
  accountingVoucherNo?: string;  // رقم السند المحاسبي
  syncedToGoogleSheets?: boolean;
  sheetsSyncedAt?: string;
}

export interface AccountingJournalEntry {
  id: string;
  voucherNo: string;
  date: string;
  invoiceNo: string;
  customerName: string;
  customerGroup: CustomerGroupType | string;
  debitAccount: string;   // حـ/ الصندوق أو حـ/ ذمم شركة التأمين أو حـ/ عملاء آجل
  creditAccount: string;  // حـ/ إيرادات مبيعات البصريات والسمعيات
  amountYER: number;
  description: string;
  status: 'مرحل للنظام المحاسبي' | 'قيد الترحيل';
  syncedToSheets: boolean;
  timestamp: string;
}

export type ArchivedDocCategory =
  | 'فواتير مبيعات'
  | 'فواتير موردين'
  | 'مصروفات ونثريات'
  | 'موافقات تأمين'
  | 'سندات إيداع بنكي';

export interface ArchivedDocument {
  id: string;
  title: string;
  category: ArchivedDocCategory;
  documentDate: string;
  referenceNo: string;
  entityName: string; // اسم المورد، العميل، أو بند المصروف
  amountYER?: number;
  imageUrl: string;
  ocrExtractedText?: string;
  status: 'بانتظار المراجعة' | 'تمت الأرشفة والاعتماد' | 'مرفوض';
  approvedBy?: string;
  branch: string;
  uploadedBy: string;
  syncedToGoogleSheets: boolean;
  accountingVoucherCode?: string;
  timestamp: string;
  notes?: string;
  tags: string[];
}

export interface SupplierEntity {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  category: 'معامل عدسات نانوية' | 'إطارات ونظارات شمسية' | 'سماعات ReSound وملحقاتها' | 'عدسات لاصقة ومحاليل' | 'مستلزمات عامة';
  totalBalanceDueYER: number;
  totalInvoicesCount: number;
  accountCode: string; // e.g. 210101-SUPP
  city: string;
  status: 'نشط' | 'معلق';
}

export interface ExpenseEntity {
  id: string;
  title: string;
  expenseCategory: 'إيجار فرع' | 'صيانة ومعدات' | 'نثريات وضيافة' | 'كهرباء ومياه ونت' | 'شحن ولوجستيات' | 'أخرى';
  amountYER: number;
  date: string;
  branch: string;
  paidBy: string;
  receiptVoucherNo: string;
  hasReceiptImage: boolean;
  imageUrl?: string;
  status: 'معتمد' | 'قيد التدقيق';
  accountCode: string; // e.g. 510201-EXP
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  role: UserRole;
  text: string;
  timestamp: string;
  type?: 'text' | 'voice' | 'image' | 'financial_alert' | 'logistics_alert';
  mediaUrl?: string;
  meta?: {
    intent?: string;
    invoiceNo?: string;
    amount?: number | string;
    branch?: string;
    escalated?: boolean;
    audioDuration?: string;
  };
}

export interface MarketingCampaign {
  id: string;
  title: string;
  targetProduct: string;
  platform: 'facebook' | 'whatsapp_status' | 'instagram';
  category: 'dual' | 'optics_laser_proof' | 'optics_shatter_proof' | 'contact_lenses' | 'sunglasses' | 'audiology_humanitarian';
  aida: {
    attention: string;
    interest: string;
    desire: string;
    action: string;
  };
  financials: {
    offerPriceYER: number;
    cogsYER: number;
    campaignBudgetYER: number;
    estimatedLeads: number;
    expectedConversions: number;
    grossMarginPercent: number;
    expectedNetProfitYER: number;
    estimatedROI: number;
    breakEvenCustomers: number;
  };
  postCopy: string;
  hashtags: string[];
  callToActionUrl: string;
  rawJsonExport: Record<string, unknown>;
}

export interface BranchInfo {
  id: string;
  name: string;
  address: string;
  phone: string;
  whatsapp: string;
  isMainBranch?: boolean;
  staffCount: number;
  activeOrdersCount: number;
}

export interface EmployeeCustomPermissions {
  canAccessSales: boolean;
  canAccessPurchases: boolean;
  canAccessExpenses: boolean;
  canAccessMarketing: boolean;
  canAccessHRAndStaff: boolean;
  canAccessInsurance: boolean;
  canViewProfits: boolean;
  canAccessGitHub: boolean;
  canAccessSettings: boolean;
  canAccessPastRecords: boolean;
}

export interface ShiftLockAuthorizationRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  branchName: string;
  requestDate: string;
  requestTime: string;
  reason: string;
  otpCode: string;
  status: 'بانتظار موافقة المبرزي' | 'تمت الموافقة وفك القفل' | 'مرفوض';
  approvedAt?: string;
  approvedBy?: string;
}

export interface EmployeeInfo {
  id: string;
  name: string;
  phone: string;
  role: SystemUserRole;
  branch: string;
  status: 'نشط' | 'في إجازة';
  hireDate: string;
  baseSalaryYER?: number;
  nationalId?: string;
  notes?: string;
  customPermissions?: EmployeeCustomPermissions;
  dataLockStatus?: 'مفتوح للوردية' | 'مرحل ومقفل بنهاية الدوام';
  lastShiftClosedAt?: string;
  unlockRequested?: boolean;
  unlockRequestReason?: string;
  unlockOtpCode?: string;
}

export interface EmployeeAttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  branch: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  shift: 'صباحي' | 'مسائي' | 'دوام كامل';
  status: 'حاضر' | 'متأخر' | 'غائب' | 'إجازة رسمية' | 'إجازة مرضية';
  delayMinutes?: number;
  notes?: string;
}

export interface EmployeePersonalDrawing {
  id: string;
  voucherNo: string;
  employeeId: string;
  employeeName: string;
  branch: string;
  amountYER: number;
  date: string;
  drawingType: 'سلفة على الراتب' | 'مسحوبات شخصية' | 'مكافأة' | 'خصم تأديبي';
  approvedBy: string;
  reason: string;
  isDeductedFromSalary: boolean;
  status: 'معتمد ومقيد' | 'قيد المراجعة';
}

export interface BankEntity {
  id: string;
  name: string;
  accountNumber: string;
  accountHolder: string;
  branchLinked: string;
  status: 'نشط' | 'معلق';
}

export interface FinancialDeposit {
  id: string;
  clientName: string;
  amount: number;
  currency: 'ريال يمني' | 'دولار أمريكي';
  bank: string;
  referenceNo: string;
  branch: string;
  status: 'تم التحقق' | 'بانتظار المطابقة';
  timestamp: string;
  verifiedBy: string;
}

export interface ShiftCashClearance {
  id: string;
  shiftId: string;
  employeeName: string;
  branchName: string;
  date: string;
  shiftType: 'صباحي' | 'مسائي' | 'دوام كامل';
  cashHandedOverYER: number; // المبلغ النقدي الفعلي المسلم في الصندوق
  posBankCardsYER: number;   // مبيعات نقاط البيع والكريمي المسجلة
  invoicesCount: number;     // عدد الفواتير المسجلة في الوردية
  expensesPaidOutYER: number; // مصاريف نثرية مخصومة من الصندوق بإيصال
  notes: string;
  status: 'تم الإخلاء واستلام العهدة' | 'بانتظار مراجعة المبرزي';
  clearanceCode: string;     // رمز الإخلاء السري للتحقق
  timestamp: string;
}

export interface HighMarginProduct {
  id: string;
  name: string;
  category: 'ضد الليزر والشاشات' | 'ضد الكسر والصدمات' | 'عدسات لاصقة' | 'نظارات شمسية' | 'سماعات ReSound';
  description: string;
  costPriceYER: number;
  sellingPriceYER: number;
  profitMarginPercent: number;
  targetAudience: string;
  sellingPitch: string;
  warranty: string;
  bundleSuggestion: string;
}

export interface GitHubFile {
  name: string;
  path: string;
  language: string;
  description: string;
  content: string;
}
