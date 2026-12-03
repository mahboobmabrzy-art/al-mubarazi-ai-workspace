import {
  CenterInfo,
  ProductItem,
  PatientExamRecord,
  InvoiceRecord,
  ReceiptVoucher,
  AIDACampaign,
  MaintenanceTicket,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CustomerGroupItem,
  ExpenseCategoryItem,
  CustomerItem,
  SupplierItem,
  StaffMember,
  ExpenseItem,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  AuditAlert,
  CurrencyConfig,
  InsuranceCompanyItem,
  InsuranceClaimRecord,
  ExternalLabOrder,
  SupplyInvoice,
  OpticalCatalogSettings,
  ThermalPrinterConfig,
  StaffChatMessage,
  PurchaseReferenceItem
} from '../types';

// Dynamic Initial Branches (Fully editable and deletable via Settings)
export const INITIAL_BRANCHES: BranchItem[] = [
  {
    id: 'br-mabarzi-main',
    name: 'المركز الرئيسي - شارع الزبيري',
    code: 'MBR-01',
    city: 'صنعاء',
    address: 'شارع الزبيري - تقاطع المراكز الطبية التخصصية',
    phone: '733367588',
    isMain: true,
    cashTillId: 'till-mabarzi-main',
    customerGroupId: 'grp-branch-main',
    managerStaffId: 'staff-02',
    managerName: 'د. فهد عبدالجليل العبسي'
  },
  {
    id: 'br-mabarzi-hadda',
    name: 'فرع حدة',
    code: 'MBR-02',
    city: 'صنعاء',
    address: 'شارع حدة - جوار المجمعات التجارية',
    phone: '770375650',
    cashTillId: 'till-mabarzi-hadda',
    customerGroupId: 'grp-branch-hadda',
    managerStaffId: 'staff-05',
    managerName: 'ماجد علي الذماري'
  },
  {
    id: 'br-mabarzi-shamila',
    name: 'فرع شميلة',
    code: 'MBR-03',
    city: 'صنعاء',
    address: 'شارع تعز - جولة شميلة',
    phone: '772233114',
    cashTillId: 'till-mabarzi-shamila',
    customerGroupId: 'grp-branch-shamila'
  }
];

// Dynamic Initial Cash Tills (Filtered automatically by active branch)
export const INITIAL_CASH_TILLS: CashTillItem[] = [
  {
    id: 'till-mabarzi-main',
    name: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    currentBalanceYER: 850000,
    custodianName: 'أمين الصندوق'
  },
  {
    id: 'till-mabarzi-workshop',
    name: 'صندوق ورشة الصيانة وقص العدسات',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    currentBalanceYER: 175000,
    custodianName: 'مسؤول الورشة'
  },
  {
    id: 'till-mabarzi-hadda',
    name: 'صندوق فرع حدة',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    currentBalanceYER: 420000,
    custodianName: 'كاشير فرع حدة'
  },
  {
    id: 'till-mabarzi-shamila',
    name: 'صندوق فرع شميلة',
    branchId: 'br-mabarzi-shamila',
    branchName: 'فرع شميلة',
    currentBalanceYER: 310000,
    custodianName: 'كاشير فرع شميلة'
  }
];

// Dynamic Initial Bank & Wallet Accounts
export const INITIAL_BANK_ACCOUNTS: BankAccountItem[] = [
  {
    id: 'bank-kuraimi',
    bankName: 'بنك الكريمي للتمويل الأصغر الإسلامي',
    accountNumber: '300123456',
    accountHolder: 'المبرزي للبصريات والسمعيات',
    branchName: 'صنعاء - الزبيري',
    currentBalanceYER: 2450000
  },
  {
    id: 'bank-tadamon',
    bankName: 'بنك التضامن الإسلامي',
    accountNumber: '1045882',
    accountHolder: 'المبرزي للبصريات والسمعيات',
    branchName: 'صنعاء',
    currentBalanceYER: 1280000
  },
  {
    id: 'bank-onecash',
    bankName: 'محفظة ون كاش الإلكترونية (OneCash)',
    accountNumber: '770375650',
    accountHolder: 'المبرزي للبصريات والسمعيات',
    branchName: 'محفظة رقمية',
    currentBalanceYER: 420000
  },
  {
    id: 'bank-jeeb',
    bankName: 'محفظة جيب الإلكترونية (Jeeb)',
    accountNumber: '733367588',
    accountHolder: 'المبرزي للبصريات والسمعيات',
    branchName: 'محفظة رقمية',
    currentBalanceYER: 310000
  }
];

// Dynamic Initial Customer Groups (Supports branch-specific & insurance customer groups)
export const INITIAL_CUSTOMER_GROUPS: CustomerGroupItem[] = [
  {
    id: 'grp-branch-main',
    name: 'عملاء المركز الرئيسي (الزبيري)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    discountPercentage: 0,
    isInsuranceGroup: false,
    description: 'عملاء المركز الرئيسي بشارع الزبيري (نقدي وآجل)'
  },
  {
    id: 'grp-branch-hadda',
    name: 'عملاء فرع حدة',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    discountPercentage: 0,
    isInsuranceGroup: false,
    description: 'عملاء فرع حدة المخصصون (نقدي وآجل)'
  },
  {
    id: 'grp-branch-shamila',
    name: 'عملاء فرع شميلة',
    branchId: 'br-mabarzi-shamila',
    branchName: 'فرع شميلة',
    discountPercentage: 0,
    isInsuranceGroup: false,
    description: 'عملاء فرع شميلة المخصصون (نقدي وآجل)'
  },
  {
    id: 'grp-retail',
    name: 'عملاء تجزئة ونقدي',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    isInsuranceGroup: false,
    description: 'الزبائن الأفراد والمراجعون اليوميون لخدمات البصريات والسمعيات'
  },
  {
    id: 'grp-vip',
    name: 'عملاء VIP ومتميزون',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    isInsuranceGroup: false,
    description: 'عملاء المركز الدائمون وحاملو بطاقات التميز'
  },
  {
    id: 'grp-orders',
    name: 'عملاء الطلبيات',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    isInsuranceGroup: false,
    isOrdersGroup: true,
    description: 'طلبيات العدسات والتصنيع الخاص المرفوعة من الفروع مباشرة إلى اللوحة للإدارة'
  },
  {
    id: 'grp-insurance-specialized',
    name: 'عملاء المتخصصه للتأمين',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    isInsuranceGroup: true,
    insuranceCompanyId: 'ins-uii',
    insuranceCompanyName: 'الشركة المتحدة للتأمين (UII)',
    description: 'منتسبو وعملاء التأمين الصحي ومطالبات البصريات والسمعيات'
  },
  {
    id: 'grp-insurance',
    name: 'عملاء تأمين صحي ونقابات',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    isInsuranceGroup: true,
    description: 'منتسبو شركات التأمين والنقابات المهنية'
  }
];

// Dynamic Initial Operating Expense Categories (Unified across all branches)
export const INITIAL_EXPENSE_CATEGORIES: ExpenseCategoryItem[] = [
  { id: 'exp-cat-electricity', name: 'الكهرباء', description: 'فواتير الكهرباء والمولدات والطاقة الشمسية للفروع' },
  { id: 'exp-cat-petty', name: 'المصروفات النثرية', description: 'النثريات اليومية، مناديل تنظيف، ضيافة، وأكياس' },
  { id: 'exp-cat-maintenance', name: 'الصيانة', description: 'صيانة أجهزة الفحص، الورشة، والمعدات والأثاث' },
  { id: 'exp-cat-charity', name: 'الصدقات', description: 'الصدقات والتبرعات والمساعدات الإنسانية المعتمدة' },
  { id: 'exp-cat-commissions', name: 'العمولات', description: 'عمولات الموظفين والأطباء والوسطاء والمحصلين' },
  { id: 'exp-cat-1', name: 'قص وتركيب عدسات بالورشة', description: 'أجور الورشة ومعامل قص وتصليب العدسات' },
  { id: 'exp-cat-2', name: 'صيانة ومعدات الورشة', description: 'أدوات الصيانة، المفكات، قطع الغيار والمستهلكات' },
  { id: 'exp-cat-3', name: 'إيجار ومرافق المقر', description: 'إيجارات الفروع، إنترنت، ومياه' },
  { id: 'exp-cat-salaries', name: 'رواتب وأجور الموظفين والكوادر', description: 'المرتبات والأجور ومستحقات العاملين بالمركز' }
];

export const DEFAULT_CENTER_INFO: CenterInfo = {
  name: 'المبرزي للبصريات والسمعيات',
  shortName: 'المبرزي للبصريات',
  city: 'صنعاء',
  address: 'صنعاء - شارع الزبيري (المركز الرئيسي) / فرع حدة / فرع شميلة',
  phone: '733367588',
  whatsapp: '967770375650',
  workingHours: 'السبت - الخميس: 9:00 صباحاً - 9:30 مساءً | الجمعة: 4:00 عصراً - 9:00 مساءً'
};

export const SADA_CENTER_INFO: CenterInfo = DEFAULT_CENTER_INFO;

export const DEFAULT_BANK_DIRECTORY: string[] = [
  'بنك الكريمي للتمويل الأصغر الإسلامي',
  'بنك التضامن الإسلامي',
  'البنك الأهلي اليمني',
  'بنك سبأ الإسلامي',
  'بنك اليمن الدولي',
  'محفظة ون كاش الإلكترونية (OneCash)',
  'محفظة جيب الإلكترونية (Jeeb)',
  'محفظة كاش',
  'محفظة جوالي (Jawali)',
  'محفظة فلوسك (Floosak)',
  'شركة النجم للصرافة والتحويلات',
  'شركة الحزمي للصرافة',
  'شركة البسيري للصرافة'
];

export const DEFAULT_SUPPLIER_CATEGORIES: string[] = [
  'عدسات طبية ورقمية',
  'عدسات لاصقة طبية وتجميلية',
  'إطارات ونظارات شمسية',
  'سماعات رقمية وملحقات',
  'أجهزة فحص ومعدات ورشة'
];

export const DEFAULT_OPTICAL_CATALOG: OpticalCatalogSettings = {
  items: [
    'نظارة طبية كاملة (إطار + عدسات)',
    'عدسات طبية فقط (تركيب على إطار العميل)',
    'إطار نظارة طبية فقط',
    'نظارة شمسية طبية / عادية',
    'عدسات لاصقة طبية / تجميلية',
    'سماعة طبية رقمية لضعف السمع',
    'قالب أذن / صيانة وملحقات'
  ],
  types: [
    'عدسات حماية رقمية Blue-Cut ألمانية',
    'عدسات متلونة بالشمس Photochromic (إنتي ريفلكشن)',
    'عدسات متعددة البؤر Progressive',
    'عدسات مضغوطة 1.67 / 1.74',
    'عدسات قيادة ليلية مضادة للوهج',
    'عدسات زجاجية / بلاستيك عادي CR-39',
    'إطار تيتانيوم طبي مرن',
    'سماعة رقمية مخفية CIC / BTE'
  ],
  colors: [
    'أسود مطفي',
    'بني هافان',
    'ذهبي لامع',
    'فضي معدني',
    'أزرق كحلي',
    'شفاف كريستال',
    'عنابي / بوردو',
    'رمادي دخاني'
  ],
  bankDirectory: DEFAULT_BANK_DIRECTORY,
  supplierCategories: DEFAULT_SUPPLIER_CATEGORIES
};

export const DEFAULT_PRINTER_CONFIG: ThermalPrinterConfig = {
  paperWidth: '80mm',
  printerLabel: 'طابعة الكاشير الحرارية المحلية (USB / Bluetooth)',
  autoPrintOnIssue: false,
  copies: 1,
  showLogo: true,
  showQR: true,
  showRxMeasurements: true,
  fontSize: 'normal',
  footerNote: 'الضمان سارٍ لمدة سنة ضد عيوب الصناعة بموجب أصل هذه الفاتورة.'
};

export const INITIAL_PRODUCTS: ProductItem[] = [
  // Optics
  {
    id: 'prod-opt-01',
    name: 'عدسات حماية رقمية Blue-Cut ألمانية + إطار خفيف مرن',
    category: 'optics',
    brand: 'Zeiss Tech / Titanium',
    costPriceYER: 14000,
    sellingPriceYER: 32000,
    stockQty: 45,
    description: 'فلترة 99% من الضوء الأزرق الصادر من الشاشات مع طبقة نانو مانعة للخدش، مناسبة للطلاب والمبرمجين',
    features: ['حماية 420nm', 'مقاومة للبصمات', 'خفة وزن فائقة'],
    isHighMargin: true,
    barcode: '628100123456',
    sku: 'ZEISS-BC-420'
  },
  {
    id: 'prod-opt-02',
    name: 'نظارة شمسية بولارايزد أصلية مع فلتر UV400',
    category: 'optics',
    brand: 'RayPro Polarized',
    costPriceYER: 12000,
    sellingPriceYER: 28000,
    stockQty: 30,
    description: 'حماية كاملة من الوهج الشمسي الحاد في شوارع صنعاء والمرتفعات الجبلية',
    features: ['عدسات مستقطبة', 'هيكل غير قابل للكسر', 'مظهر أنيق'],
    isHighMargin: true,
    barcode: '628100234567',
    sku: 'RAY-POL-UV400'
  },
  {
    id: 'prod-opt-03',
    name: 'عدسات طبية متعددة البؤر (Progressive) بدون خط فاصل',
    category: 'optics',
    brand: 'Essilor Varilux Opt',
    costPriceYER: 35000,
    sellingPriceYER: 75000,
    stockQty: 18,
    description: 'رؤية واضحة للقريب والبعيد والمسافات المتوسطة بحل واحد لكبار السن والقراء',
    features: ['بدون خط فاصل', 'انتقال بصري سلس', 'طلاء مضاد للوهج'],
    isHighMargin: true,
    barcode: '628100345678',
    sku: 'ESSI-VAR-PROG'
  },
  {
    id: 'prod-opt-04',
    name: 'فحص نظر كمبيوتري فائق الدقة مع تقرير بصري شامل',
    category: 'services',
    brand: 'Auto-Refractometer Pro',
    costPriceYER: 500,
    sellingPriceYER: 3000,
    stockQty: 999,
    description: 'فحص محوسب بدرجة انكسار دقيقة لمحور الإستجماتزم مع فحص قاع العين وقراءة المسافات',
    features: ['جهاز أوتورفراكتور حديث', 'طباعة فورية للقياسات', 'استشارة فنية متخصصة'],
    isHighMargin: true,
    barcode: '628100456789',
    sku: 'SRV-EYE-EXAM'
  },

  // Audiology
  {
    id: 'prod-aud-01',
    name: 'سماعة رقمية مخفية تماماً داخل قناة الأذن (CIC Micro)',
    category: 'audiology',
    brand: 'Phonak Swiss Digital',
    costPriceYER: 140000,
    sellingPriceYER: 260000,
    stockQty: 12,
    description: 'غير مرئية نهائياً من الخارج، تكنولوجيا متقدمة لعزل الضوضاء وتوضيح مخارج الحروف العربية',
    features: ['مخفية 100%', 'معالجة صوتية رقمية', 'برمجة كمبيوتر مخصصة'],
    isHighMargin: true,
    barcode: '761100567890',
    sku: 'PHO-CIC-MIC'
  },
  {
    id: 'prod-aud-02',
    name: 'سماعة طبية ديجيتال خلف الأذن (BTE Power Plus)',
    category: 'audiology',
    brand: 'ReSound GN Denmark',
    costPriceYER: 95000,
    sellingPriceYER: 180000,
    stockQty: 16,
    description: 'مخصصة للفقد السمعي الشديد، نقاء صوتي استثنائي ومقاومة للرطوبة والعرق',
    features: ['تكبير عالي بدون تشويش', 'اتصال بلوتوث مباشر', 'بطارية تدوم طويلاً'],
    isHighMargin: true,
    barcode: '570100678901',
    sku: 'RES-BTE-PWR'
  },
  {
    id: 'prod-aud-03',
    name: 'باكيت بطاريات سماعات ألمانية أصلية (قياس 10 / 13 / 312)',
    category: 'accessories',
    brand: 'Rayovac Extra Advanced',
    costPriceYER: 2500,
    sellingPriceYER: 5000,
    stockQty: 120,
    description: 'شريط بطاريات خالية من الزئبق تضمن ثبات الفولتية وحماية الدوائر الحساسة للسماعة',
    features: ['صناعة ألمانية', 'عمر افتراضي ممتد', 'تغليف محكم الحماية'],
    isHighMargin: true,
    barcode: '500100789012',
    sku: 'BAT-RAY-MIX'
  },
  {
    id: 'prod-aud-04',
    name: 'فحص وتخطيط سمع نقي (Pure Tone Audiometry) شامل',
    category: 'services',
    brand: 'Interacoustics Clinical',
    costPriceYER: 1500,
    sellingPriceYER: 7000,
    stockQty: 999,
    description: 'تخطيط هوائي وعظمي دقيق داخل كابينة معزولة للصوت وتحديد العتبة السمعية بدقة',
    features: ['مخطط سمعي ملون معتمد', 'تحديد نوع ودرجة الضعف', 'توصية فنية للجهاز المناسب'],
    isHighMargin: true,
    barcode: '570200890123',
    sku: 'SRV-PTA-AUD'
  }
];

export const INITIAL_EXAMS: PatientExamRecord[] = [
  {
    id: 'exam-01',
    patientName: 'عبدالرحمن محمد الشامي',
    phone: '771234567',
    date: '2026-10-10',
    examType: 'optics_computer',
    notes: 'إجهاد مستمر عند استخدام الحاسوب وصداع مسائي',
    optics: {
      rightEyeSphere: '-1.50',
      rightEyeCylinder: '-0.75',
      rightEyeAxis: '85°',
      leftEyeSphere: '-1.75',
      leftEyeCylinder: '-0.50',
      leftEyeAxis: '90°',
      pd: '64mm',
      lensTypeRecommended: 'عدسات Blue-Cut ألمانية عالية النقاء'
    }
  },
  {
    id: 'exam-02',
    patientName: 'الحاج صالح قاسم الأكوع',
    phone: '777890123',
    date: '2026-10-09',
    examType: 'audiometry_hearing',
    notes: 'صعوبة في تمييز الكلام وسط المجالس العائلية منذ سنتين',
    audiology: {
      rightEarLossLevel: 'متوسط',
      leftEarLossLevel: 'متوسط',
      deviceRecommended: 'سماعة رقمية فوناك CIC مخفية أو BTE ديجيتال',
      batteryType: '312',
      needsMold: true
    }
  }
];

export const INITIAL_INVOICES: InvoiceRecord[] = [
  {
    id: 'inv-1001',
    invoiceNumber: 'INV-2026-089',
    createdAt: '2026-10-11 11:30',
    customerName: 'هشام يحيى الوزير',
    customerPhone: '775544332',
    customerGroupId: 'grp-retail',
    customerGroupName: 'عملاء تجزئة / نقدي',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    items: [
      {
        productId: 'prod-opt-01',
        productName: 'عدسات حماية رقمية Blue-Cut ألمانية + إطار خفيف مرن',
        category: 'optics',
        unitPriceYER: 32000,
        costPriceYER: 14000,
        quantity: 1,
        totalYER: 32000
      },
      {
        productId: 'prod-opt-04',
        productName: 'فحص نظر كمبيوتري فائق الدقة مع تقرير بصري شامل',
        category: 'services',
        unitPriceYER: 3000,
        costPriceYER: 500,
        quantity: 1,
        totalYER: 3000
      }
    ],
    subtotalYER: 35000,
    discountYER: 2000,
    totalYER: 33000,
    paidYER: 20000,
    remainingYER: 13000,
    paymentTerm: 'أقساط',
    installmentDetails: {
      installmentsCount: 2,
      installmentAmountYER: 6500,
      frequency: 'شهري',
      nextDueDate: '2026-11-10'
    },
    dueDate: '2026-11-10',
    paymentChannelType: 'صندوق_نقدي',
    cashTillId: 'till-mabarzi-main',
    cashTillName: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    paymentMethod: 'نقداً',
    status: 'قيد التجهيز في الورشة',
    notes: 'دفعة أولى 20,000 والباقي على قسطين شهرياً',
    isOpticsOrder: true
  },
  {
    id: 'inv-1002',
    invoiceNumber: 'INV-2026-090',
    createdAt: '2026-10-11 15:45',
    customerName: 'أحمد علي السراجي',
    customerPhone: '772334455',
    customerGroupId: 'grp-vip',
    customerGroupName: 'عملاء VIP ومتميزون',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    items: [
      {
        productId: 'prod-aud-01',
        productName: 'سماعة رقمية مخفية تماماً داخل قناة الأذن (CIC Micro)',
        category: 'audiology',
        unitPriceYER: 260000,
        costPriceYER: 140000,
        quantity: 1,
        totalYER: 260000
      },
      {
        productId: 'prod-aud-03',
        productName: 'باكيت بطاريات سماعات ألمانية أصلية (قياس 10 / 13 / 312)',
        category: 'accessories',
        unitPriceYER: 5000,
        costPriceYER: 2500,
        quantity: 2,
        totalYER: 10000
      }
    ],
    subtotalYER: 270000,
    discountYER: 10000,
    totalYER: 260000,
    paidYER: 260000,
    remainingYER: 0,
    paymentTerm: 'نقداً',
    paymentChannelType: 'حساب_مصرفي',
    bankAccountId: 'bank-kuraimi',
    bankAccountName: 'بنك الكريمي للتمويل الأصغر (حساب: 300123456)',
    paymentMethod: 'كريمي/حوالة',
    status: 'جاهز للتسليم',
    notes: 'سداد كامل عبر تحويل حساب الكريمي مباشرة',
    isAudiologyOrder: true
  },
  {
    id: 'inv-1003',
    invoiceNumber: 'INV-2026-091',
    createdAt: '2026-10-12 17:20',
    customerName: 'د. خالد محمد الأنسي (نقابة الأطباء)',
    customerPhone: '771239988',
    customerGroupId: 'grp-insurance',
    customerGroupName: 'عملاء تأمين صحي ونقابات',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    items: [
      {
        productId: 'prod-opt-03',
        productName: 'عدسات طبية متعددة البؤر (Progressive) بدون خط فاصل',
        category: 'optics',
        unitPriceYER: 75000,
        costPriceYER: 35000,
        quantity: 1,
        totalYER: 75000
      }
    ],
    subtotalYER: 75000,
    discountYER: 11250,
    totalYER: 63750,
    paidYER: 0,
    remainingYER: 63750,
    paymentTerm: 'آجل',
    dueDate: '2026-10-30',
    paymentChannelType: 'صندوق_نقدي',
    cashTillId: 'till-mabarzi-hadda',
    cashTillName: 'صندوق فرع حدة',
    paymentMethod: 'نقداً',
    status: 'قيد التجهيز في الورشة',
    notes: 'آجل بموجب مذكرة التعاقد مع نقابة الأطباء، سداد نهاية الشهر',
    isOpticsOrder: true
  }
];

export const INITIAL_RECEIPTS: ReceiptVoucher[] = [
  {
    id: 'rec-01',
    voucherNumber: 'RCV-0045',
    date: '2026-10-11',
    type: 'قبض',
    partyName: 'هشام يحيى الوزير',
    amountYER: 20000,
    category: 'مبيعات نظارات',
    referenceInvoiceId: 'INV-2026-089',
    receivedBy: 'أمين الصندوق - الزبيري',
    notes: 'دفعة مقدمة لنظارة طبية'
  },
  {
    id: 'rec-02',
    voucherNumber: 'RCV-0046',
    date: '2026-10-11',
    type: 'قبض',
    partyName: 'أحمد علي السراجي',
    amountYER: 260000,
    category: 'مبيعات سماعات',
    referenceInvoiceId: 'INV-2026-090',
    receivedBy: 'المحاسب المالي',
    notes: 'سداد كامل قيمة سماعة CIC مخفية مع بطاريات'
  }
];

export const INITIAL_CAMPAIGNS: AIDACampaign[] = [
  {
    id: 'camp-01',
    title: 'حملة راحة العين من الشاشات (طلاب وموظفو صنعاء)',
    targetProduct: 'عدسات Blue-Cut ألمانية مع فحص كمبيوتري',
    category: 'optics',
    audienceSegment: 'طلاب ومستخدمو شاشات',
    aidaContent: {
      attention: 'هل تشعر بصداع مسائي وحرقة في العين بعد ساعات العمل على الجوال واللابتوب؟',
      interest: 'أكثر من 80% من سكان صنعاء يقضون أكثر من 7 ساعات أمام الشاشات مما يجهد شبكية العين ويسرع ضعف البصر.',
      desire: 'في المبرزي للبصريات (شارع الزبيري)، نوفر لك عدسات الحماية الرقمية الأصلية Blue-Cut مع فحص كمبيوتري دقيق يعيد لعينيك الراحة التامة وخفة الوزن الفائقة.',
      action: 'احجز فحصك الآن عبر واتساب 770375650 واحصل على خصم 20% على الإطارات الطبية المرنة هذا الأسبوع!'
    },
    socialCopy: {
      whatsappStatus: '👓 عينك أمانتك! تخلص من إجهاد الشاشات والصداع مع عدسات Blue-Cut الأصلية في المبرزي للبصريات (صنعاء - شارع الزبيري). احجز فحصك الكمبيوتري الآن: 770375650 📲',
      facebookPost: 'لأن ساعات العمل والدراسة في صنعاء تطلب تركيزاً بصرياً عالياً.. لا تدع إجهاد الشاشات يسرق راحتك!\nفي المبرزي للبصريات والسمعيات نوفر لك:\n✅ فحص نظر كمبيوتري فائق الدقة\n✅ عدسات حماية رقمية Blue-Cut ألمانية مانعة للانعكاس\n✅ إطارات مرنة وخفيفة الوزن لكافة الأذواق\n📍 زورونا في صنعاء - شارع الزبيري\n📞 للاستفسار والحجز: 733367588 | واتساب: 770375650',
      instagramCaption: 'أناقة الرؤية وراحة عينيك تبدأ من هنا ✨👓 تشكيلة حديثة من الإطارات الطبية وعدسات الحماية الرقمية لدى #المبرزي_للبصريات_والسمعيات في #صنعاء شارع الزبيري. تواصل معنا عبر الواتساب 770375650'
    },
    financials: {
      campaignBudgetYER: 35000,
      expectedReach: 12000,
      expectedInquiries: 45,
      expectedConversions: 18,
      productSellingPriceYER: 32000,
      productCostPriceYER: 14000,
      estimatedRevenueYER: 576000,
      estimatedGrossProfitYER: 324000,
      estimatedNetProfitYER: 289000,
      roiPercentage: 825
    }
  },
  {
    id: 'camp-02',
    title: 'حملة استعادة بريق الحديث العائلي (سماعات مخفية تماماً)',
    targetProduct: 'سماعات رقمية مخفية CIC مع فحص تخطيط سمع',
    category: 'audiology',
    audienceSegment: 'كبار السن وضعاف السمع',
    aidaContent: {
      attention: 'كم من لحظة عائلية وضحكة دافئة تفوتك في مجالس الأهل بسبب صعوبة تمييز الكلمات؟',
      interest: 'ضعف السمع ليس قدراً محتوماً، ومع التطور التكنولوجي لم تعد بحاجة لأجهزة ظاهرة أو مزعجة.',
      desire: 'سماعات المبرزي الرقمية المخفية تماماً (CIC) تصمم بقياس مجرى أذنك بدقة، لا يراها أحد وتمنحك صوتاً طبيعياً ونقياً كأنك تسمع للمرة الأولى.',
      action: 'أعد وصل ما انقطع.. زُر المبرزي للسمعيات في شارع الزبيري لإجراء تخطيط سمع مجاني واستشارة فنية متخصصة. واتساب: 770375650'
    },
    socialCopy: {
      whatsappStatus: '🦻 لا تجعل من تحب يشعر بالعزلة.. سماعات المبرزي الرقمية المخفية تماماً تعيد صوت الحياة بأعلى نقاء. فحص تخطيط سمع وتجربة مجانية. صنعاء - شارع الزبيري 📞 733367588 / واتساب: 770375650',
      facebookPost: 'لآبائنا وأمهاتنا وكل غالي على قلوبنا.. صوتكم هو بهجة البيت!\nإذا لاحظت أن والدك يطلب تكرار الكلام أو يرفع صوت التلفاز، فنحن في المبرزي للبصريات والسمعيات نقدم لكم الحل الإنساني الأرقى:\n⭐ سماعات رقمية مخفية تماماً داخل مجرى الأذن (CIC)\n⭐ تقنية عزل الضوضاء والتركيز على صوت المتحدث\n⭐ فحص وتخطيط سمع نقي داخل غرفة معزولة\n📍 صنعاء - شارع الزبيري\n📲 احجز موعد الاستشارة الفنية: 770375650 | 733367588',
      instagramCaption: 'استمع لصوت الحياة من جديد 🤍 سماعات طبية رقمية مخفية تماماً بدون إحراج، مع ضمان وصيانة متكاملة. #المبرزي_للبصريات_والسمعيات #صنعاء #شارع_الزبيري'
    },
    financials: {
      campaignBudgetYER: 50000,
      expectedReach: 15000,
      expectedInquiries: 30,
      expectedConversions: 5,
      productSellingPriceYER: 260000,
      productCostPriceYER: 140000,
      estimatedRevenueYER: 1300000,
      estimatedGrossProfitYER: 600000,
      estimatedNetProfitYER: 550000,
      roiPercentage: 1100
    }
  }
];

export const INITIAL_MAINTENANCE: MaintenanceTicket[] = [
  {
    id: 'maint-01',
    ticketNumber: 'MNT-2026-014',
    customerName: 'فؤاد قاسم المقطري',
    customerPhone: '773123456',
    createdAt: '2026-10-13 10:15',
    itemType: 'نظارة طبية',
    issueDescription: 'كسر في ذراع الإطار التيتانيوم وتخلخل البرغي الأيمن مع حاجة لتنظيف العدسات بأمواج فوق صوتية',
    technicianNotes: 'تم اللحام بدقة وإعادة ضبط ميلان الإطار وتغيير وسائد الأنف السيليكون',
    costEstimateYER: 4000,
    paidYER: 4000,
    status: 'تمت الصيانة وجاهز للتسليم',
    urgency: 'عاجل ومستعجل',
    warrantyStatus: 'خارج الضمان (مدفوع)'
  },
  {
    id: 'maint-02',
    ticketNumber: 'MNT-2026-015',
    customerName: 'الحاجة أم عمار الحاشدي',
    customerPhone: '771987654',
    createdAt: '2026-10-14 11:30',
    itemType: 'سماعة رقمية',
    issueDescription: 'انخفاض مفاجئ في مستوى الصوت مع صفير متقطع في سماعة فوناك السويسرية المخفية (CIC)',
    technicianNotes: 'انسداد فلتر الشمع Cerustop وتجمع شمع على الميكروفون الحساس',
    costEstimateYER: 0,
    paidYER: 0,
    status: 'قيد الفحص بالورشة',
    urgency: 'عادي',
    warrantyStatus: 'تحت الضمان المجاني'
  },
  {
    id: 'maint-03',
    ticketNumber: 'MNT-2026-016',
    customerName: 'طارق عبدالكريم الهمداني',
    customerPhone: '775667788',
    createdAt: '2026-10-14 14:00',
    itemType: 'نظارة شمسية',
    issueDescription: 'انفلات عدسة البولارايزد اليمنى بعد سقوط النظارة وضياع مسمار المفصل',
    technicianNotes: 'تم تركيب مسمار أصلي مع قفل صامولة وإعادة ضبط التوازن',
    costEstimateYER: 2500,
    paidYER: 1000,
    status: 'بانتظار قطع الغيار',
    urgency: 'عادي',
    warrantyStatus: 'خارج الضمان (مدفوع)'
  }
];

export const INITIAL_CUSTOMERS: CustomerItem[] = [
  {
    id: 'cust-01',
    name: 'عبدالرحمن محمد الشامي',
    phone: '771234567',
    groupId: 'grp-insurance-specialized',
    groupName: 'عملاء المتخصصه للتأمين',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referredBy: 'د. خالد عبدالملك - استشاري طب وجراحة العيون',
    notes: 'مستخدم شاشات بكثافة، يعاني من جفاف العين وصداع نصفي متكرر',
    createdAt: '2026-10-10'
  },
  {
    id: 'cust-02',
    name: 'الحاج صالح قاسم الأكوع',
    phone: '777890123',
    groupId: 'grp-branch-main',
    groupName: 'عملاء المركز الرئيسي (الزبيري)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referredBy: 'مستشفى الثورة العام - قسم الأنف والأذن والحنجرة',
    notes: 'ضعف سمعي حسي عصبي ثنائي، يفضل السماعات السويسرية المخفية',
    createdAt: '2026-10-09'
  },
  {
    id: 'cust-03',
    name: 'هشام يحيى الوزير',
    phone: '775544332',
    groupId: 'grp-branch-main',
    groupName: 'عملاء المركز الرئيسي (الزبيري)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referredBy: 'إعلان فيسبوك وواتساب',
    notes: 'طلب نظارة تيتانيوم مرنة كورية مع عدسات Blue-Cut ألمانية',
    createdAt: '2026-10-11'
  },
  {
    id: 'cust-04',
    name: 'أحمد علي السراجي',
    phone: '772334455',
    groupId: 'grp-branch-main',
    groupName: 'عملاء المركز الرئيسي (الزبيري)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referredBy: 'د. نبيل الشجاع - عيادة السمع والنطق',
    notes: 'متابع دوري لتغيير قوالب الأذن وفلاتر الشمع',
    createdAt: '2026-10-11'
  },
  {
    id: 'cust-05',
    name: 'أروى فؤاد المقالح',
    phone: '773456789',
    groupId: 'grp-branch-hadda',
    groupName: 'عملاء فرع حدة',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    referredBy: 'نقابة المعلمين اليمنيين',
    notes: 'عدسات متعددة البؤر بروجريسيف بدون خط فاصل',
    createdAt: '2026-10-12'
  },
  {
    id: 'cust-06',
    name: 'طارق عبدالكريم الهمداني',
    phone: '775667788',
    groupId: 'grp-branch-shamila',
    groupName: 'عملاء فرع شميلة',
    branchId: 'br-mabarzi-shamila',
    branchName: 'فرع شميلة',
    referredBy: 'زبون دائم للمركز',
    notes: 'نظارة شمسية بولارايزد أصلية UV400',
    createdAt: '2026-10-13'
  }
];

export const INITIAL_SUPPLIERS: SupplierItem[] = [
  {
    id: 'sup-01',
    name: 'مؤسسة السلام للمعدات الطبية والسمعيات',
    company: 'وكيل فوناك السويسرية وسيجينيا الألمانية',
    category: 'سماعات رقمية وملحقات',
    phone: '771122334',
    city: 'صنعاء - شارع الزبيري',
    balanceDueYER: 450000,
    notes: 'توريد سماعات ديجيتال مبرمجة وبطاريات ريوفاك ألمانية أصلية'
  },
  {
    id: 'sup-02',
    name: 'مختبر ومعمل صنعاء الرقمي للعدسات الطبية',
    company: 'معامل الأوتو-سيرفيس لقص وتصليب العدسات',
    category: 'عدسات طبية ورقمية',
    phone: '773344556',
    city: 'صنعاء - التحرير',
    balanceDueYER: 280000,
    notes: 'قص عدسات فوتوغراي وبلوكت وعدسات ضغط عالي 1.67'
  },
  {
    id: 'sup-03',
    name: 'شركة الشرق الأوسط للإطارات والشنابر',
    company: 'استيراد الشنابر الكورية والتيتانيوم والسيليكون',
    category: 'إطارات ونظارات شمسية',
    phone: '777654321',
    city: 'صنعاء - الدائري',
    balanceDueYER: 320000,
    notes: 'إطارات ماركات معتمدة وإطارات أطفال مرنة غير قابلة للكسر'
  },
  {
    id: 'sup-04',
    name: 'مكتب توب تكنولوجي للمعدات البصرية',
    company: 'صيانة وتوريد أجهزة الأوتورفراكتور وكبائن تخطيط السمع',
    category: 'أجهزة فحص ومعدات ورشة',
    phone: '733221100',
    city: 'صنعاء - شارع الستين',
    balanceDueYER: 0,
    notes: 'عقد صيانة ومعايرة سنوية لأجهزة المركز'
  }
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'staff-01',
    name: 'محسن السقاف (المدير والمحاسب المالي)',
    role: 'admin',
    roleLabel: 'مدير عام ومحاسب مالي',
    profession: 'مدير عام ومحاسب مالي معتمد',
    hireDate: '2023-01-10',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    phone: '733367588',
    email: 'admin@mabarzi-optics.ye',
    salaryYER: 380000,
    baseSalaryYER: 380000,
    commissionPercentage: 0,
    shift: 'دوام كامل',
    workingHours: '9:00 ص - 9:00 م',
    maxAdvanceLimitYER: 150000,
    currentAdvanceBalanceYER: 0,
    pin: '1234',
    assignedCashTillId: 'till-mabarzi-main',
    assignedCustomerGroupId: 'grp-branch-main',
    active: true
  },
  {
    id: 'staff-02',
    name: 'د. فهد عبدالجليل العبسي',
    role: 'branch_manager',
    roleLabel: 'مدير الفرع واستشاري بصريات',
    profession: 'أخصائي واستشاري بصريات وفاحص نظر',
    hireDate: '2023-05-15',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    phone: '770375650',
    email: 'mgr@mabarzi-optics.ye',
    salaryYER: 320000,
    baseSalaryYER: 320000,
    commissionPercentage: 3.5,
    shift: 'دوام كامل',
    workingHours: '9:30 ص - 8:30 م',
    maxAdvanceLimitYER: 100000,
    currentAdvanceBalanceYER: 35000,
    pin: '2026',
    assignedCashTillId: 'till-mabarzi-main',
    assignedCustomerGroupId: 'grp-branch-main',
    active: true
  },
  {
    id: 'staff-03',
    name: 'أحمد عبدالكريم الصبري',
    role: 'sales',
    roleLabel: 'مسؤول مبيعات وكاشير',
    profession: 'مسؤول مبيعات وكاشير معتمد',
    hireDate: '2024-02-01',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    phone: '774411223',
    email: 'ahmed.main@mabarzi-optics.ye',
    salaryYER: 180000,
    baseSalaryYER: 180000,
    commissionPercentage: 5,
    shift: 'فترة صباحية',
    workingHours: '9:00 ص - 2:00 م',
    maxAdvanceLimitYER: 60000,
    currentAdvanceBalanceYER: 20000,
    pin: '3031',
    assignedCashTillId: 'till-mabarzi-main',
    assignedCustomerGroupId: 'grp-branch-main',
    active: true
  },
  {
    id: 'staff-04',
    name: 'المهندس وسيم قائد الحبيشي',
    role: 'technician',
    roleLabel: 'فني ورشة وتجهيز عدسات وصيانة سمعيات',
    profession: 'فني ورشة وتجهيز عدسات وصيانة سمعيات',
    hireDate: '2023-08-20',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    phone: '775588990',
    email: 'waseem.tech@mabarzi-optics.ye',
    salaryYER: 220000,
    baseSalaryYER: 220000,
    commissionPercentage: 2,
    shift: 'فترة مسائية',
    workingHours: '3:00 م - 9:30 م',
    maxAdvanceLimitYER: 80000,
    currentAdvanceBalanceYER: 15000,
    pin: '4041',
    assignedCashTillId: 'till-mabarzi-workshop',
    assignedCustomerGroupId: 'grp-branch-main',
    active: true
  },
  {
    id: 'staff-05',
    name: 'ماجد علي الذماري',
    role: 'branch_manager',
    roleLabel: 'مدير فرع حدة',
    profession: 'مدير فرع وفاحص نظر',
    hireDate: '2024-06-01',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    phone: '772233114',
    email: 'majed.hadda@mabarzi-optics.ye',
    salaryYER: 280000,
    baseSalaryYER: 280000,
    commissionPercentage: 4,
    shift: 'دوام كامل',
    workingHours: '10:00 ص - 9:00 م',
    maxAdvanceLimitYER: 100000,
    currentAdvanceBalanceYER: 0,
    pin: '5051',
    assignedCashTillId: 'till-mabarzi-hadda',
    assignedCustomerGroupId: 'grp-branch-hadda',
    active: true
  },
  {
    id: 'staff-06',
    name: 'خالد محمد الحميري',
    role: 'sales',
    roleLabel: 'مسؤول مبيعات وكاشير فرع شميلة',
    profession: 'مسؤول مبيعات وبصريات',
    hireDate: '2025-01-15',
    branchId: 'br-mabarzi-shamila',
    branchName: 'فرع شميلة',
    phone: '776655443',
    email: 'khaled.shamila@mabarzi-optics.ye',
    salaryYER: 190000,
    baseSalaryYER: 190000,
    commissionPercentage: 4,
    shift: 'دوام كامل',
    workingHours: '9:30 ص - 9:00 م',
    maxAdvanceLimitYER: 70000,
    currentAdvanceBalanceYER: 0,
    pin: '6061',
    assignedCashTillId: 'till-mabarzi-shamila',
    assignedCustomerGroupId: 'grp-branch-shamila',
    active: true
  }
];

export const INITIAL_EXPENSES: ExpenseItem[] = [
  {
    id: 'exp-01',
    date: '2026-10-15',
    title: 'أجور قص وتركيب عدسات بالورشة (دفعة 15 إطار)',
    category: 'قص وتركيب عدسات بالورشة',
    amountYER: 18000,
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    paidFromChannel: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    recordedBy: 'المهندس وسيم الحبيشي',
    notes: 'قص عدسات بلوكت وفوتوغراي لإطارات الحفظ'
  },
  {
    id: 'exp-02',
    date: '2026-10-14',
    title: 'شراء أدوات صيانة ومفكات دقيقة ومسامير تثبيت شنابر',
    category: 'صيانة ومعدات الورشة',
    amountYER: 9500,
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    paidFromChannel: 'صندوق ورشة الصيانة والدعم الفني',
    recordedBy: 'أمين الصندوق',
    notes: 'علبة مسامير متنوعة ومفكات مغناطيسية للنظارات بدون إطار'
  },
  {
    id: 'exp-03',
    date: '2026-10-12',
    title: 'سداد فاتورة الإنترنت والمولد الكهربائي للمقر',
    category: 'إيجار ومرافق المقر',
    amountYER: 35000,
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    paidFromChannel: 'بنك الكريمي للتمويل الأصغر الإسلامي',
    recordedBy: 'المحاسب المالي',
    notes: 'اشتراك نت ألياف ومولد خط تجاري لضمان استمرار أجهزة الفحص'
  },
  {
    id: 'exp-04',
    date: '2026-10-10',
    title: 'طباعة بروشورات توعية بحماية العين وفحص السمع',
    category: 'ضيافة وتسويق',
    amountYER: 14000,
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    paidFromChannel: 'صندوق فرع حدة',
    recordedBy: 'ماجد الذماري',
    notes: 'بروشورات إرشادية لزوار المركز'
  }
];

export const INITIAL_ATTENDANCE: StaffAttendanceRecord[] = [
  {
    id: 'att-01',
    staffId: 'staff-01',
    staffName: 'محسن السقاف (المدير والمحاسب المالي)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    date: '2026-10-18',
    shift: 'دوام كامل',
    status: 'حاضر',
    checkInTime: '08:55 ص',
    checkOutTime: '08:45 م',
    notes: 'متابعة الحسابات والإشراف المالي'
  },
  {
    id: 'att-02',
    staffId: 'staff-02',
    staffName: 'د. فهد عبدالجليل العبسي',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    date: '2026-10-18',
    shift: 'دوام كامل',
    status: 'حاضر',
    checkInTime: '09:25 ص',
    checkOutTime: '08:30 م',
    notes: 'إجراء 12 فحص نظر كمبيوتري وتخطيط سمع'
  },
  {
    id: 'att-03',
    staffId: 'staff-03',
    staffName: 'أحمد عبدالكريم الصبري',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    date: '2026-10-18',
    shift: 'فترة صباحية',
    status: 'متأخر',
    checkInTime: '09:35 ص',
    checkOutTime: '02:00 م',
    notes: 'تأخير 35 دقيقة بسبب الزحام بشارع الزبيري'
  },
  {
    id: 'att-04',
    staffId: 'staff-04',
    staffName: 'المهندس وسيم قائد الحبيشي',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    date: '2026-10-18',
    shift: 'فترة مسائية',
    status: 'حاضر',
    checkInTime: '03:00 م',
    checkOutTime: '09:30 م',
    notes: 'تجهيز وقص 14 زوج عدسات بالورشة'
  },
  {
    id: 'att-05',
    staffId: 'staff-05',
    staffName: 'ماجد علي الذماري',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    date: '2026-10-18',
    shift: 'دوام كامل',
    status: 'حاضر',
    checkInTime: '10:00 ص',
    checkOutTime: '09:00 م',
    notes: 'إدارة مبيعات فرع حدة وتوريد الصندوق'
  },
  {
    id: 'att-06',
    staffId: 'staff-06',
    staffName: 'خالد محمد الحميري',
    branchId: 'br-mabarzi-shamila',
    branchName: 'فرع شميلة',
    date: '2026-10-18',
    shift: 'دوام كامل',
    status: 'حاضر',
    checkInTime: '09:30 ص',
    checkOutTime: '09:00 م',
    notes: 'إشراف على فرع شميلة ومطابقة الصندوق'
  }
];

export const INITIAL_ADVANCES: StaffAdvanceRecord[] = [
  {
    id: 'adv-01',
    staffId: 'staff-02',
    staffName: 'د. فهد عبدالجليل العبسي',
    type: 'سلفة شخصية',
    date: '2026-10-10',
    amountYER: 35000,
    paidFromCashTillId: 'till-mabarzi-main',
    paidFromCashTillName: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    repaymentStatus: 'قيد الخصم',
    monthlyDeductionYER: 17500,
    totalDeductedYER: 0,
    approvedBy: 'محسن السقاف (المدير والمحاسب)',
    notes: 'سلفة على راتب شهر أكتوبر تخصم على قسطين'
  },
  {
    id: 'adv-02',
    staffId: 'staff-03',
    staffName: 'أحمد عبدالكريم الصبري',
    type: 'سلفة مدرسية/أعياد',
    date: '2026-10-12',
    amountYER: 20000,
    paidFromCashTillId: 'till-mabarzi-main',
    paidFromCashTillName: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    repaymentStatus: 'قيد الخصم',
    monthlyDeductionYER: 10000,
    totalDeductedYER: 0,
    approvedBy: 'محسن السقاف (المدير والمحاسب)',
    notes: 'مستلزمات دراسية للأولاد'
  },
  {
    id: 'adv-03',
    staffId: 'staff-04',
    staffName: 'المهندس وسيم قائد الحبيشي',
    type: 'مسحوبات شخصية/شريك',
    date: '2026-10-14',
    amountYER: 15000,
    paidFromCashTillId: 'till-mabarzi-workshop',
    paidFromCashTillName: 'صندوق ورشة الصيانة وقص العدسات',
    repaymentStatus: 'قيد الخصم',
    monthlyDeductionYER: 15000,
    totalDeductedYER: 0,
    approvedBy: 'محسن السقاف (المدير والمحاسب)',
    notes: 'مسحوبات طارئة تخصم من حساب الحافز'
  }
];

export const INITIAL_BANK_DEPOSITS: BankDepositConfirmation[] = [
  {
    id: 'dep-01',
    date: '2026-10-17 11:20',
    bankAccountId: 'bank-kuraimi',
    bankName: 'بنك الكريمي للتمويل الأصغر الإسلامي',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referenceNumber: 'KUR-9823411',
    amountYER: 150000,
    depositorName: 'أحمد علي السراجي',
    invoiceNumber: 'INV-2026-090',
    status: 'مؤكد ومطابق',
    confirmedBy: 'محسن السقاف (المحاسب المالي)',
    confirmedAt: '2026-10-17 12:00',
    notes: 'إيداع ثمن سماعة رقمية فوناك عبر الكريمي جوال'
  },
  {
    id: 'dep-02',
    date: '2026-10-18 10:15',
    bankAccountId: 'bank-onecash',
    bankName: 'محفظة ون كاش الإلكترونية (OneCash)',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    referenceNumber: 'ONC-554421',
    amountYER: 32000,
    depositorName: 'هشام يحيى الوزير',
    invoiceNumber: 'INV-2026-089',
    status: 'بانتظار التأكيد',
    notes: 'حوالة ون كاش بانتظار مطابقة إشعار الرسالة البنكية'
  },
  {
    id: 'dep-03',
    date: '2026-10-18 12:30',
    bankAccountId: 'bank-tadamon',
    bankName: 'بنك التضامن الإسلامي',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    referenceNumber: 'TAD-881120',
    amountYER: 75000,
    depositorName: 'أروى فؤاد المقالح',
    status: 'بانتظار التأكيد',
    notes: 'سداد عدسات متعددة البؤر بروجريسيف'
  }
];

export const INITIAL_AUDIT_ALERTS: AuditAlert[] = [
  {
    id: 'alert-01',
    type: 'overdue_debt',
    title: 'تأخر سداد قسط آجل مستحق',
    description: 'الفاتورة INV-2026-089 للعميل هشام يحيى الوزير - استحقاق قسط بمبلغ 6,500 ر.ي متأخر منذ يومين.',
    severity: 'warning',
    date: '2026-10-18',
    referenceId: 'INV-2026-089',
    isResolved: false
  },
  {
    id: 'alert-02',
    type: 'bank_unconfirmed',
    title: 'تحويل بنكي بانتظار التأكيد والمطابقة',
    description: 'إيداع بمبلغ 32,000 ر.ي عبر محفظة ون كاش بحاجة لمطابقة كشف الحساب.',
    severity: 'info',
    date: '2026-10-18',
    referenceId: 'ONC-554421',
    isResolved: false
  },
  {
    id: 'alert-03',
    type: 'limit_exceeded',
    title: 'سقف سلف الموظفين',
    description: 'إجمالي سلف الموظف د. فهد العبسي قارب 50% من الراتب الشهري (35,000 من سقف 100,000 ر.ي).',
    severity: 'warning',
    date: '2026-10-15',
    referenceId: 'staff-02',
    isResolved: false
  }
];

export const DEFAULT_CURRENCY_CONFIGS: CurrencyConfig[] = [
  {
    code: 'YER',
    name: 'ريال يمني',
    symbol: 'ر.ي',
    rateToYER: 1,
    isBase: true,
    updatedAt: '2026-10-18'
  },
  {
    code: 'SAR',
    name: 'ريال سعودي',
    symbol: 'ر.س',
    rateToYER: 140, // صنعاء - سعر الصرف الافتراضي للريال السعودي
    isBase: false,
    updatedAt: '2026-10-18'
  },
  {
    code: 'USD',
    name: 'دولار أمريكي',
    symbol: '$',
    rateToYER: 535, // صنعاء - سعر الصرف الافتراضي للدولار الأمريكي
    isBase: false,
    updatedAt: '2026-10-18'
  }
];

// Initial Insurance Providers (شركات التأمين الصحي المعتمدة في اليمن)
export const INITIAL_INSURANCE_COMPANIES: InsuranceCompanyItem[] = [
  {
    id: 'ins-uii',
    name: 'الشركة المتحدة للتأمين (UII)',
    code: 'UII-MED',
    defaultDiscountPercentage: 15,
    defaultCopayPercentage: 20,
    phone: '01-205555',
    email: 'claims@uii-yemen.com',
    address: 'صنعاء - شارع الزبيري - برج المتحدة',
    contactPerson: 'أ. طارق الشامي (مسؤول المطالبات)',
    notes: 'تغطية النظارات الطبية لغاية سقف 40,000 ر.ي سنوياً',
    active: true
  },
  {
    id: 'ins-cac',
    name: 'شركة كاك للتأمين (CAC Insurance)',
    code: 'CAC-INS',
    defaultDiscountPercentage: 10,
    defaultCopayPercentage: 15,
    phone: '01-443322',
    email: 'medical@cacinsurance.com.ye',
    address: 'صنعاء - شارع الستين الجنوبي',
    contactPerson: 'د. نجيب القدسي',
    notes: 'تحمل المريض 15% على العدسات والإطارات الطبية',
    active: true
  },
  {
    id: 'ins-islamic',
    name: 'شركة التأمين الإسلامية اليمنية',
    code: 'YIIC',
    defaultDiscountPercentage: 12,
    defaultCopayPercentage: 20,
    phone: '01-501100',
    email: 'claims@islamic-insurance.ye',
    address: 'صنعاء - حدة - تقاطع الرويشان',
    contactPerson: 'أ. رضوان حميد',
    notes: 'تعتمد الفحوصات والعدسات الطبية بموجب موافقة إلكترونية',
    active: true
  },
  {
    id: 'ins-national',
    name: 'الشركة الوطنية للتأمين',
    code: 'NAT-INS',
    defaultDiscountPercentage: 10,
    defaultCopayPercentage: 10,
    phone: '01-218899',
    email: 'care@national-insurance.com',
    address: 'صنعاء - الدائري الغربي',
    contactPerson: 'أ. عبدالسلام مهيوب',
    notes: 'نسبة تحمل مخفضة 10% لكبار السن ولمنسوبي الجهات الحكومية',
    active: true
  },
  {
    id: 'ins-mednet',
    name: 'شركة الرعاية الطبية المباشرة والتكافل (TPA Care)',
    code: 'TPA-MED',
    defaultDiscountPercentage: 20,
    defaultCopayPercentage: 20,
    phone: '01-419900',
    email: 'approvals@tpacare.ye',
    address: 'صنعاء - الحي التجاري',
    contactPerson: 'د. ياسمين المؤيد',
    notes: 'تتطلب إرفاق صورة الموافقة الطبية والكود التأميني الصالح',
    active: true
  }
];

// Initial Insurance Claims Records (سجلات مطالبات التأمين المعتمدة)
export const INITIAL_INSURANCE_CLAIMS: InsuranceClaimRecord[] = [
  {
    id: 'clm-001',
    claimNumber: 'CLM-2026-081',
    patientName: 'م. عبدالرحمن محمد الآنسي',
    patientPhone: '771234567',
    insuranceCompanyId: 'ins-uii',
    insuranceCompanyName: 'الشركة المتحدة للتأمين (UII)',
    insuranceCode: 'UII-994821-A',
    approvalNumber: 'APR-2026-9041',
    approvalDate: '2026-10-22',
    approvalExpiryDate: '2026-11-22',
    doctorName: 'د. فهد عبدالجليل العبسي',
    serviceType: 'نظارات طبية',
    itemDescription: 'نظارة طبية كاملة إطار تيتانيوم مرن + عدسات بلوكات مضغوطة 1.61',
    totalAmountYER: 45000,
    discountAmountYER: 6750, // 15% discount
    netAfterDiscountYER: 38250,
    patientCopayPercentage: 20, // 20% patient copay
    patientCopayAmountYER: 7650, // مسدد من المريض
    insuranceNetClaimYER: 30600, // مطالبة التأمين
    copayPaidStatus: 'مدفوع نقداً',
    claimStatus: 'معتمدة ومطابقة',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    linkedInvoiceId: 'inv-ins-01',
    linkedInvoiceNumber: 'INV-2026-001',
    notes: 'تم فحص النظر كمبيوترياً وتجهيز العدسات بالورشة بموجب الموافقة',
    createdAt: '2026-10-22 10:30'
  },
  {
    id: 'clm-002',
    claimNumber: 'CLM-2026-082',
    patientName: 'أ. بلقيس علي الحكيمي',
    patientPhone: '733987654',
    insuranceCompanyId: 'ins-cac',
    insuranceCompanyName: 'شركة كاك للتأمين (CAC Insurance)',
    insuranceCode: 'CAC-VIP-7712',
    approvalNumber: 'CAC-APP-4402',
    approvalDate: '2026-10-23',
    approvalExpiryDate: '2026-11-23',
    doctorName: 'د. أحمد القدسي',
    serviceType: 'سماعات طبية',
    itemDescription: 'سماعة رقمية ألمانية خلف الأذن BTE + قالب سيليكون طبي وكرت بطاريات',
    totalAmountYER: 80000,
    discountAmountYER: 8000, // 10% discount
    netAfterDiscountYER: 72000,
    patientCopayPercentage: 15, // 15% copay
    patientCopayAmountYER: 10800,
    insuranceNetClaimYER: 61200,
    copayPaidStatus: 'مدفوع نقداً',
    claimStatus: 'تم الرفع للمطالبة',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    linkedInvoiceId: 'inv-ins-02',
    linkedInvoiceNumber: 'INV-2026-002',
    notes: 'تم إجراء تخطيط السمع وبرمجة السماعة حسب الكود التأميني',
    createdAt: '2026-10-23 16:45'
  },
  {
    id: 'clm-003',
    claimNumber: 'CLM-2026-083',
    patientName: 'د. نجيب شرف اليريمي',
    patientPhone: '775554433',
    insuranceCompanyId: 'ins-national',
    insuranceCompanyName: 'الشركة الوطنية للتأمين',
    insuranceCode: 'NAT-GOV-3310',
    approvalNumber: 'NAT-OK-8819',
    approvalDate: '2026-10-24',
    approvalExpiryDate: '2026-11-24',
    doctorName: 'د. فهد عبدالجليل العبسي',
    serviceType: 'نظارات طبية',
    itemDescription: 'إطار طبي TR90 خفيف + عدسات فوتوكروميك أوتوماتيك مقاومة للانعكاس',
    totalAmountYER: 32000,
    discountAmountYER: 3200, // 10% discount
    netAfterDiscountYER: 28800,
    patientCopayPercentage: 10, // 10% copay
    patientCopayAmountYER: 2880,
    insuranceNetClaimYER: 25920,
    copayPaidStatus: 'مدفوع نقداً',
    claimStatus: 'مسددة من التأمين',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    linkedInvoiceId: 'inv-ins-03',
    linkedInvoiceNumber: 'INV-2026-003',
    notes: 'تم استلام إشعار سداد المطالبة عبر تحويل مصرفي بنك الكريمي',
    createdAt: '2026-10-24 11:15',
    settledAt: '2026-10-25',
    settledReference: 'TRF-KUR-99214'
  }
];

// Initial External Rx Lab Lens Orders (طلبيات تصنيع العدسات بالمعامل الخارجية ومتابعة مواعيد التسليم)
export const INITIAL_LAB_ORDERS: ExternalLabOrder[] = [
  {
    id: 'lab-ord-101',
    orderNumber: 'LAB-2026-101',
    patientName: 'يحيى صالح الحيمي',
    patientPhone: '770375650',
    requestedFor: 'يحيى صالح الحيمي (عميل VIP)',
    customerGroupName: 'عملاء المركز الرئيسي',
    orderDate: '2026-11-01',
    expectedDeliveryDate: '2026-11-04',
    labName: 'مختبر ومعمل صنعاء الرقمي للعدسات الطبية',
    supplierId: 'sup-02',
    supplierPhone: '773344556',
    departmentApproval: 'إدارة البصريات',
    approvedBy: 'معتمد من الإدارة المختصة',
    isApproved: true,
    lensType: 'عدسات ألمانية بروجرسيف Progressive متدرجة مضغوطة 1.67 Blue-Cut',
    refractionDetails: {
      rightEyeSphere: '-2.25',
      rightEyeCylinder: '-0.75',
      rightEyeAxis: '90',
      rightEyeAdd: '+2.00',
      leftEyeSphere: '-2.50',
      leftEyeCylinder: '-0.50',
      leftEyeAxis: '85',
      leftEyeAdd: '+2.00',
      pd: '64',
      addition: '+2.00'
    },
    frameDetails: 'إطار المريض الشخصي - تيتانيوم أسود',
    priceSAR: 300,
    costSAR: 170,
    costYER: 24000,
    priceYER: 42000,
    paidYER: 30000,
    remainingYER: 12000,
    status: 'قيد التصنيع والقص بالمعمل',
    isUrgent: true,
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    notes: 'تصنيع ديجيتال فري فورم حسب فرع الزبيري',
    supplierChatMessages: [
      {
        id: 'chat-101-1',
        senderName: 'إدارة فرع الزبيري',
        senderRole: 'branch',
        text: 'تم رفع طلبية العدسات المتدرجة مع القياسات كاملة للاعتماد والتوجيه للمعمل.',
        statusTag: 'مرسلة للمعمل الخارجي',
        createdAt: '2026-11-01 10:35'
      },
      {
        id: 'chat-101-2',
        senderName: 'إدارة البصريات',
        senderRole: 'admin',
        text: 'تم الاعتماد وإرسال الطلبية إلى مختبر ومعمل صنعاء الرقمي — بانتظار تأكيد البدء.',
        statusTag: 'قيد التصنيع والقص بالمعمل',
        createdAt: '2026-11-01 11:15'
      }
    ],
    createdAt: '2026-11-01 10:30'
  },
  {
    id: 'lab-ord-102',
    orderNumber: 'LAB-2026-102',
    patientName: 'أروى نبيل الشامي',
    patientPhone: '771234567',
    requestedFor: 'أروى نبيل الشامي',
    customerGroupName: 'عملاء المركز الرئيسي',
    orderDate: '2026-11-03',
    expectedDeliveryDate: '2026-11-06',
    labName: 'مؤسسة السلام للمعدات الطبية والسمعيات',
    supplierId: 'sup-01',
    supplierPhone: '771122334',
    departmentApproval: 'إدارة السمعيات',
    approvedBy: 'معتمد من الإدارة المختصة',
    isApproved: true,
    lensType: 'قالب سماعة أذن مخصص ITE + برمجة ترددات',
    frameDetails: 'قالب طبي مخصص',
    priceSAR: 200,
    costSAR: 110,
    costYER: 15000,
    priceYER: 28000,
    paidYER: 28000,
    remainingYER: 0,
    status: 'وصلت من المعمل وفحص الجودة',
    isUrgent: false,
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    notes: 'جاهز للتركيب والتجربة بالفرع',
    supplierChatMessages: [
      {
        id: 'chat-102-1',
        senderName: 'قسم السمعيات',
        senderRole: 'admin',
        text: 'تم استلام القالب من المورد وفحص الجودة بنجاح.',
        statusTag: 'وصلت من المعمل وفحص الجودة',
        createdAt: '2026-11-05 16:20'
      }
    ],
    createdAt: '2026-11-03 14:15'
  },
  {
    id: 'lab-ord-103',
    orderNumber: 'LAB-2026-103',
    patientName: 'المهندس وليد الارياني',
    patientPhone: '778901234',
    requestedFor: 'المهندس وليد الارياني (طلب فرع حدة)',
    customerGroupName: 'عملاء فرع حدة',
    orderDate: '2026-11-04',
    expectedDeliveryDate: '2026-11-08',
    labName: 'مختبر ومعمل صنعاء الرقمي للعدسات الطبية',
    supplierId: 'sup-02',
    supplierPhone: '773344556',
    departmentApproval: 'إدارة البصريات',
    approvedBy: 'بانتظار الاعتماد الإداري',
    isApproved: false,
    lensType: 'عدسات طبية مضغوطة عالية الرقة 1.74 فائقة الوضوح',
    refractionDetails: {
      rightEyeSphere: '-6.50',
      rightEyeCylinder: '-1.50',
      rightEyeAxis: '175',
      rightEyeAdd: '',
      leftEyeSphere: '-6.00',
      leftEyeCylinder: '-1.25',
      leftEyeAxis: '10',
      leftEyeAdd: '',
      pd: '66'
    },
    frameDetails: 'إطار Silhouette بدون إطار Rimless',
    priceSAR: 390,
    costSAR: 210,
    costYER: 29000,
    priceYER: 55000,
    paidYER: 35000,
    remainingYER: 20000,
    status: 'مرسلة للمعمل الخارجي',
    isUrgent: false,
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة',
    notes: 'درجة نظر عالية تتطلب قص دقيق',
    supplierChatMessages: [
      {
        id: 'chat-103-1',
        senderName: 'ماجد الذماري - فرع حدة',
        senderRole: 'branch',
        text: 'مرفق طلبية العدسات المضغوطة 1.74 من فرع حدة للاعتماد من الإدارة المختصة.',
        statusTag: 'مرسلة للمعمل الخارجي',
        createdAt: '2026-11-04 17:05'
      }
    ],
    createdAt: '2026-11-04 17:00'
  }
];

// Initial Supplier Invoices (فواتير التوريد والمشتريات)
export const INITIAL_SUPPLY_INVOICES: SupplyInvoice[] = [
  {
    id: 'sup-inv-01',
    invoiceNumber: 'SUP-INV-2026-101',
    supplierId: 'sup-02',
    supplierName: 'مختبر ومعمل صنعاء الرقمي للعدسات الطبية',
    date: '2026-10-25',
    itemsDescription: 'شحنة عدسات ألمانية Blue-Cut (100 زوج) + عدسات فوتوكروميك (50 زوج)',
    category: 'عدسات طبية ورقمية',
    totalAmountYER: 450000,
    paidAmountYER: 200000,
    remainingAmountYER: 250000,
    paymentChannel: 'حساب_مصرفي',
    tillOrBankName: 'بنك الكريمي للتمويل الأصغر الإسلامي',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    notes: 'دفعة أولى 200 ألف ريال والمتبقي آجل لمدة 30 يوماً',
    createdAt: '2026-10-25 11:00'
  },
  {
    id: 'sup-inv-02',
    invoiceNumber: 'SUP-INV-2026-102',
    supplierId: 'sup-01',
    supplierName: 'مؤسسة السلام للمعدات الطبية والسمعيات',
    date: '2026-10-28',
    itemsDescription: 'سماعات فوناك رقمية CIC داخل القناة (10 حبات) + بطاريات مقاس 312 و 13 (20 كرت)',
    category: 'سماعات رقمية وملحقات',
    totalAmountYER: 780000,
    paidAmountYER: 400000,
    remainingAmountYER: 380000,
    paymentChannel: 'صندوق_نقدي',
    tillOrBankName: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    notes: 'تم فحص أرقام السيريال وضمان الشركة المعتمد',
    createdAt: '2026-10-28 15:30'
  }
];

// Initial Internal Staff Chat & Interactive Bot Messages
export const INITIAL_STAFF_CHAT_MESSAGES: StaffChatMessage[] = [
  {
    id: 'chat-bot-welcome',
    channel: 'bot',
    category: 'bot_reply',
    senderName: '🤖 المساعد التفاعلي',
    senderRole: 'admin',
    branchId: 'all',
    branchName: 'كافة فروع المركز',
    text: 'مرحباً بفريق العمل 👋\nأنا مساعد العمل التفاعلي. يمكنك طرح الأسئلة السريعة مثل: (ملخص اليوم / رصيد الصندوق / توفر إطار / حالة الورشة) أو إرسال صورة إطار من جوالك للاستفسار عن توفره بين الفروع.',
    isBot: true,
    createdAt: '2026-11-16 09:00'
  },
  {
    id: 'chat-instr-01',
    channel: 'instructions',
    category: 'instruction',
    senderName: 'الإدارة العامة',
    senderRole: 'admin',
    branchId: 'all',
    branchName: 'كافة الفروع',
    text: '📢 تعليمة إدارية: يرجى التأكد من مطابقة أرقام الموافقات لعملاء التأمين الصحي وإغلاق الصندوق اليومي مع ترحيل الإيداعات البنكية قبل نهاية الوردية.',
    createdAt: '2026-11-16 09:30'
  },
  {
    id: 'chat-frame-01',
    channel: 'frames_inquiry',
    category: 'frame_inquiry',
    senderName: 'د. فهد العبسي (فرع الزبيري)',
    senderRole: 'branch_manager',
    branchId: 'br-mabarzi-main',
    branchName: 'المركز الرئيسي - شارع الزبيري',
    text: '🔍 استفسار توفر إطار: هل يتوفر إطار تيتانيوم مرن أسود مطفي في فرع حدة أو شميلة لتجهيزه لعميل مستعجل؟',
    replies: [
      {
        id: 'rep-01',
        senderName: 'ماجد الذماري (فرع حدة)',
        statusBadge: 'متوفر بالفرع ✅',
        text: 'متوفر لدينا حبتان، جاهزة للتحويل عبر المندوب.',
        createdAt: '2026-11-16 10:12'
      }
    ],
    createdAt: '2026-11-16 10:05'
  }
];

// Initial Purchases Reference Master Table (جدول أصناف المشتريات المرجعي - التعديل/الإضافة/الحذف للمدير فقط)
export const INITIAL_PURCHASE_REFERENCE_ITEMS: PurchaseReferenceItem[] = [
  {
    id: 'pref-01',
    itemName: 'عدسات حماية رقمية ألمانية Blue-Cut',
    itemType: 'عدسات طبية HMC ضد الأشعة',
    measurement: '1.61 مضغوط (قطر 70mm)',
    category: 'عدسات طبية ورقمية',
    createdAt: '2026-10-15'
  },
  {
    id: 'pref-02',
    itemName: 'عدسات فوتوكروميك متلونة بالشمس',
    itemType: 'Photochromic Grey Antireflex',
    measurement: '1.56 قياس معياري 65/70mm',
    category: 'عدسات طبية ورقمية',
    createdAt: '2026-10-15'
  },
  {
    id: 'pref-03',
    itemName: 'عدسات متعددة البؤر Progressive',
    itemType: 'تصميم رقمي داخلي بدون خط',
    measurement: '1.67 مضغوط +ADD 1.00..3.00',
    category: 'عدسات طبية ورقمية',
    createdAt: '2026-10-16'
  },
  {
    id: 'pref-04',
    itemName: 'شنبر تيتانيوم طبي مرن كوري',
    itemType: 'إطار رجالي/نسائي خفيف الوزن',
    measurement: '54-17-142 mm',
    category: 'إطارات ونظارات شمسية',
    createdAt: '2026-10-17'
  },
  {
    id: 'pref-05',
    itemName: 'شنبر سيليكون طبي مرن للأطفال',
    itemType: 'إطار TR90 غير قابل للكسر',
    measurement: '46-15-130 mm',
    category: 'إطارات ونظارات شمسية',
    createdAt: '2026-10-18'
  },
  {
    id: 'pref-06',
    itemName: 'بطاريات سماعات طبية ألمانية Rayovac',
    itemType: 'بطاريات خالية من الزئبق (Zinc Air)',
    measurement: 'مقاس 312 / 13 / 10 / 675',
    category: 'سماعات رقمية وملحقات',
    createdAt: '2026-10-20'
  }
];

