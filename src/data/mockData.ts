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
  CurrencyConfig
} from '../types';
import { ENV_CONFIG } from '../config/envConfig';

// Dynamic Initial Branches (Fully editable and deletable via Dashboard / Branches view)
export const INITIAL_BRANCHES: BranchItem[] = [
  {
    id: 'br-mabarzi-main',
    name: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    code: 'MAB-01',
    city: 'صنعاء',
    address: 'شارع الزبيري - تقاطع المراكز الطبية التخصصية',
    phone: '733367588',
    isMain: true
  },
  {
    id: 'br-mabarzi-hadda',
    name: 'فرع حدة - المبرزي للبصريات',
    code: 'MAB-02',
    city: 'صنعاء',
    address: 'شارع حدة - جوار المجمعات التجارية',
    phone: '770375650'
  }
];

// Dynamic Initial Cash Tills (Filtered automatically by active branch)
export const INITIAL_CASH_TILLS: CashTillItem[] = [
  {
    id: 'till-mabarzi-main',
    name: 'صندوق كاشير المبيعات الرئيسي - الزبيري',
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    currentBalanceYER: 850000,
    custodianName: 'أمين الصندوق'
  },
  {
    id: 'till-mabarzi-workshop',
    name: 'صندوق ورشة الصيانة والدعم الفني',
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    currentBalanceYER: 175000,
    custodianName: 'مسؤول الورشة'
  },
  {
    id: 'till-mabarzi-hadda',
    name: 'صندوق فرع حدة',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة - المبرزي للبصريات',
    currentBalanceYER: 420000,
    custodianName: 'كاشير فرع حدة'
  }
];

// Dynamic Initial Bank & Wallet Accounts for "المبرزي للبصريات والسمعيات"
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

// Dynamic Initial Customer Groups (Non-rigid, freely editable and deletable)
export const INITIAL_CUSTOMER_GROUPS: CustomerGroupItem[] = [
  {
    id: 'grp-retail',
    name: 'عملاء تجزئة ونقدي',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    description: 'الزبائن الأفراد والمراجعون اليوميون لخدمات البصريات والسمعيات'
  },
  {
    id: 'grp-vip',
    name: 'عملاء VIP ومتميزون',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    description: 'عملاء المركز الدائمون وحاملو بطاقات التميز'
  },
  {
    id: 'grp-insurance',
    name: 'عملاء تأمين صحي ونقابات',
    branchId: 'all',
    branchName: 'كافة الفروع',
    discountPercentage: 0,
    description: 'منتسبو شركات التأمين والنقابات المهنية'
  }
];

// Dynamic Initial Operating Expense Categories
export const INITIAL_EXPENSE_CATEGORIES: ExpenseCategoryItem[] = [
  { id: 'exp-cat-1', name: 'قص وتركيب عدسات بالورشة', description: 'أجور الورشة ومعامل قص وتصليب العدسات' },
  { id: 'exp-cat-2', name: 'صيانة ومعدات الورشة', description: 'أدوات الصيانة، المفكات، قطع الغيار والمستهلكات' },
  { id: 'exp-cat-3', name: 'إيجار ومرافق المقر', description: 'إيجارات الفروع، كهرباء ومولدات، إنترنت، ومياه' },
  { id: 'exp-cat-4', name: 'مشتريات مستهلكات ونثريات', description: 'علب النظارات، مناديل تنظيف، أكياس، ومطبوعات' },
  { id: 'exp-cat-5', name: 'ضيافة وتسويق', description: 'ضيافة العملاء وإعلانات المركز الترويجية' }
];

export const SADA_CENTER_INFO: CenterInfo = {
  name: 'المبرزي للبصريات والسمعيات',
  shortName: 'المبرزي للبصريات والسمعيات',
  city: 'صنعاء',
  address: 'صنعاء - شارع الزبيري (المركز الرئيسي) / فرع حدة',
  phone: '733367588',
  whatsapp: '967770375650',
  workingHours: 'السبت - الخميس: 9:00 صباحاً - 9:30 مساءً | الجمعة: 4:00 عصراً - 9:00 مساءً'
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
    isHighMargin: true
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
    isHighMargin: true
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
    isHighMargin: true
  },
  {
    id: 'prod-opt-04',
    name: 'فحص نظر كمبيوتري فائق الدقة مع تقرير بصري شامل',
    category: 'services',
    brand: 'Auto-Refractometer Sada',
    costPriceYER: 500,
    sellingPriceYER: 3000,
    stockQty: 999,
    description: 'فحص محوسب بدرجة انكسار دقيقة لمحور الإستجماتزم مع فحص قاع العين وقراءة المسافات',
    features: ['جهاز أوتورفراكتور حديث', 'طباعة فورية للقياسات', 'استشارة فنية متخصصة'],
    isHighMargin: true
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
    isHighMargin: true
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
    isHighMargin: true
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
    isHighMargin: true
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
    isHighMargin: true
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    cashTillId: 'till-zubairi-main',
    cashTillName: 'صندوق فرع الزبيري الرئيسي (كاشير المبيعات)',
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
    customerGroupId: 'grp-audiology',
    customerGroupName: 'عملاء السمعيات وكبار السن',
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    cashTillId: 'till-zubairi-main',
    cashTillName: 'صندوق فرع الزبيري الرئيسي (كاشير المبيعات)',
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
    receivedBy: 'أمين الصندوق - المبرزي الزبيري',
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
    groupId: 'grp-insurance',
    groupName: 'عملاء تأمين صحي ونقابات',
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
    referredBy: 'د. خالد عبدالملك - استشاري طب وجراحة العيون',
    notes: 'مستخدم شاشات بكثافة، يعاني من جفاف العين وصداع نصفي متكرر',
    createdAt: '2026-10-10'
  },
  {
    id: 'cust-02',
    name: 'الحاج صالح قاسم الأكوع',
    phone: '777890123',
    groupId: 'grp-audiology',
    groupName: 'عملاء السمعيات وكبار السن',
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
    referredBy: 'مستشفى الثورة العام - قسم الأنف والأذن والحنجرة',
    notes: 'ضعف سمعي حسي عصبي ثنائي، يفضل السماعات السويسرية المخفية',
    createdAt: '2026-10-09'
  },
  {
    id: 'cust-03',
    name: 'هشام يحيى الوزير',
    phone: '775544332',
    groupId: 'grp-retail',
    groupName: 'عملاء تجزئة / نقدي',
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
    referredBy: 'إعلان فيسبوك وواتساب',
    notes: 'طلب نظارة تيتانيوم مرنة كورية مع عدسات Blue-Cut ألمانية',
    createdAt: '2026-10-11'
  },
  {
    id: 'cust-04',
    name: 'أحمد علي السراجي',
    phone: '772334455',
    groupId: 'grp-audiology',
    groupName: 'عملاء السمعيات وكبار السن',
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
    referredBy: 'د. نبيل الشجاع - عيادة السمع والنطق',
    notes: 'متابع دوري لتغيير قوالب الأذن وفلاتر الشمع',
    createdAt: '2026-10-11'
  },
  {
    id: 'cust-05',
    name: 'أروى فؤاد المقالح',
    phone: '773456789',
    groupId: 'grp-insurance',
    groupName: 'عملاء تأمين صحي ونقابات',
    branchId: 'br-hadda',
    branchName: 'فرع حدة - صنعاء',
    referredBy: 'نقابة المعلمين اليمنيين',
    notes: 'عدسات متعددة البؤر بروجريسيف بدون خط فاصل',
    createdAt: '2026-10-12'
  },
  {
    id: 'cust-06',
    name: 'طارق عبدالكريم الهمداني',
    phone: '775667788',
    groupId: 'grp-retail',
    groupName: 'عملاء تجزئة / نقدي',
    branchId: 'br-taiz',
    branchName: 'فرع شارع تعز - صنعاء',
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
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    phone: '733367588',
    email: 'admin@mabarzi-optics.ye',
    salaryYER: 380000,
    shift: 'دوام كامل',
    workingHours: '9:00 ص - 9:00 م',
    maxAdvanceLimitYER: 150000,
    currentAdvanceBalanceYER: 0,
    active: true
  },
  {
    id: 'staff-02',
    name: 'د. فهد عبدالجليل العبسي',
    role: 'branch_manager',
    roleLabel: 'مدير الفرع واستشاري بصريات',
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    phone: '770375650',
    email: 'mgr@mabarzi-optics.ye',
    salaryYER: 320000,
    shift: 'دوام كامل',
    workingHours: '9:30 ص - 8:30 م',
    maxAdvanceLimitYER: 100000,
    currentAdvanceBalanceYER: 35000,
    active: true
  },
  {
    id: 'staff-03',
    name: 'أحمد عبدالكريم الصبري',
    role: 'sales',
    roleLabel: 'مسؤول مبيعات وكاشير',
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    phone: '774411223',
    salaryYER: 180000,
    shift: 'فترة صباحية',
    workingHours: '9:00 ص - 2:00 م',
    maxAdvanceLimitYER: 60000,
    currentAdvanceBalanceYER: 20000,
    active: true
  },
  {
    id: 'staff-04',
    name: 'المهندس وسيم قائد الحبيشي',
    role: 'technician',
    roleLabel: 'فني ورشة وتجهيز عدسات وصيانة سمعيات',
    branchId: 'br-mabarzi-main',
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
    phone: '775588990',
    salaryYER: 220000,
    shift: 'فترة مسائية',
    workingHours: '3:00 م - 9:30 م',
    maxAdvanceLimitYER: 80000,
    currentAdvanceBalanceYER: 15000,
    active: true
  },
  {
    id: 'staff-05',
    name: 'ماجد علي الذماري',
    role: 'branch_manager',
    roleLabel: 'مدير فرع حدة',
    branchId: 'br-mabarzi-hadda',
    branchName: 'فرع حدة - المبرزي للبصريات',
    phone: '772233114',
    salaryYER: 280000,
    shift: 'دوام كامل',
    workingHours: '10:00 ص - 9:00 م',
    maxAdvanceLimitYER: 100000,
    currentAdvanceBalanceYER: 0,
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
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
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
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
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
    branchName: 'المبرزي للبصريات والسمعيات - المركز الرئيسي (شارع الزبيري)',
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
    branchName: 'فرع حدة - المبرزي للبصريات',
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    branchId: 'br-zubairi',
    branchName: 'فرع الزبيري الرئيسي - صنعاء',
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
    branchId: 'br-hadda',
    branchName: 'فرع حدة - صنعاء',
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
    staffName: 'منير سلطان التهامي',
    branchId: 'br-hodeidah',
    branchName: 'فرع الحديدة - شارع الميناء',
    date: '2026-10-18',
    shift: 'دوام كامل',
    status: 'حاضر',
    checkInTime: '08:30 ص',
    checkOutTime: '08:30 م',
    notes: 'إشراف على فرع الحديدة ومطابقة الصندوق'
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
    paidFromCashTillId: 'till-zubairi-main',
    paidFromCashTillName: 'صندوق فرع الزبيري الرئيسي (كاشير المبيعات)',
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
    paidFromCashTillId: 'till-zubairi-main',
    paidFromCashTillName: 'صندوق فرع الزبيري الرئيسي (كاشير المبيعات)',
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
    paidFromCashTillId: 'till-workshop',
    paidFromCashTillName: 'صندوق ورشة الصيانة والدعم الفني',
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



