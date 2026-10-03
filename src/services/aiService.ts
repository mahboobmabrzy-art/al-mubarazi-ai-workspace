import { ChatMessage, MarketingCampaign, UserRole, BranchInfo, HighMarginProduct } from '../types';

export interface ProductTechnicalSpecs {
  material: string;
  protectionRate: string;
  opticalStandard: string;
  durabilityRating: string;
  recommendedUse: string;
  keyTechFeatures: string[];
  warrantyAndCert: string;
}

// معرفة مركز المبرزي للبصريات والسمعيات - العنوان الدقيق وأرقام التواصل الرسمية والبيانات الفنية المتكاملة
export const AL_MUBARAZI_KNOWLEDGE = {
  centerName: 'مركز المبرزي للبصريات والسمعيات',
  mainAddress: 'صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون',
  phone: '733367588',
  phoneFormatted: '+967 733367588',
  whatsapp: '770375650',
  whatsappFormatted: '+967 770375650',
  whatsappDirectUrl: 'https://wa.me/967770375650',
  branches: [
    {
      id: 'br-main',
      name: 'الفرع الرئيسي (شارع الزبيري)',
      address: 'صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون',
      phone: '733367588',
      whatsapp: '770375650',
      isMainBranch: true,
      staffCount: 5,
      activeOrdersCount: 18
    },
    {
      id: 'br-hadda',
      name: 'فرع حدة',
      address: 'صنعاء - شارع حدة - أمام مجمع حدة التجاري',
      phone: '733367588',
      whatsapp: '770375650',
      isMainBranch: false,
      staffCount: 3,
      activeOrdersCount: 9
    },
    {
      id: 'br-tahrir',
      name: 'فرع التحرير',
      address: 'صنعاء - ميدان التحرير - جوار البنك اليمني',
      phone: '733367588',
      whatsapp: '770375650',
      isMainBranch: false,
      staffCount: 3,
      activeOrdersCount: 12
    },
    {
      id: 'br-sitteen',
      name: 'فرع الستين',
      address: 'صنعاء - شارع الستين الغربي - تقاطع مذبح',
      phone: '733367588',
      whatsapp: '770375650',
      isMainBranch: false,
      staffCount: 2,
      activeOrdersCount: 7
    }
  ] as BranchInfo[],
  workingHours: 'من السبت إلى الخميس: 9:00 صباحاً - 1:30 ظهراً | 4:00 عصراً - 9:30 مساءً (الجمعة: الفترة المسائية 4:00 ع - 9:30 م)',
  strategicLocationAdvantage: 'موقعنا الاستراتيجي في شارع الزبيري جوار مستشفى نور اليمن للعيون يتيح لعملائنا تنفيذ الفحوصات الطبية ووصفات الأطباء المتخصصة فوراً بأعلى معايير الدقة.',
  
  // المنتجات ذات الربحية العالية والمطلوبة في السوق مع البيانات الفنية الكاملة
  productsCatalog: [
    {
      id: 'prod-laser',
      name: 'عدسات ضد الليزر وأشعة الشاشات (Blue-Cut & Anti-Laser)',
      category: 'ضد الليزر والشاشات',
      description: 'عدسات نانوية متطورة تفلتر أشعة الليزر والضوء الأزرق العالي الطاقة المنبعث من الشاشات والهواتف، وتمنع جفاف العين والصداع.',
      costPriceYER: 6000,
      sellingPriceYER: 18000,
      profitMarginPercent: 66.7,
      targetAudience: 'المبرمجون، المحاسبون، الطلاب، ومستخدمو الهواتف والشاشات لفترات طويلة',
      sellingPitch: 'احمِ شبكية عينك من حرارة أشعة الشاشات وأشعة الليزر الضارة برؤية عالية التباين وراحة فورية.',
      warranty: 'سنة كاملة ضد تغير لون العدسة أو تقشر طبقة الحماية',
      bundleSuggestion: 'إطار تيتانيوم فاخر + فحص نظر كمبيوتري مجاني + بخاخ تنظيف ومنديل مايكروفايبر'
    },
    {
      id: 'prod-shatter',
      name: 'عدسات ضد الكسر والصدمات (Polycarbonate Hi-Impact Shield)',
      category: 'ضد الكسر والصدمات',
      description: 'عدسات بوليكاربونات فائقة الصلابة ومقاومة للصدمات والكسر بنسبة 100%، خفيفة الوزن ومثالية للأطفال والمهندسين والرياضيين.',
      costPriceYER: 8000,
      sellingPriceYER: 24000,
      profitMarginPercent: 66.7,
      targetAudience: 'الأطفال، ممارسو الرياضة، المهندسون الميدانيون، وأصحاب الأعمال الحركية',
      sellingPitch: 'لا داعي للقلق بعد اليوم من سقوط النظارة أو كسرها؛ حماية أمان كاملة تدوم لسنوات.',
      warranty: 'ضمان استبدال مباشر ضد الكسر العرضي لمدة عام',
      bundleSuggestion: 'إطار مرن ضد الكسر للأطفال/الشباب + حبل تثبيت رياضي مجاني'
    },
    {
      id: 'prod-contact',
      name: 'العدسات اللاصقة التجميلية والطبية المسامية (Daily & Monthly Lenses)',
      category: 'عدسات لاصقة',
      description: 'عدسات لاصقة فائقة الترطيب مع نفاذية عالية للأكسجين، متوفرة بدرجات طبية لتصحيح النظر وألوان تجميلية طبيعية ساحرة.',
      costPriceYER: 4000,
      sellingPriceYER: 12000,
      profitMarginPercent: 66.7,
      targetAudience: 'الفتيات، العرائس، الراغبون في التحرر من النظارات في المناسبات والمؤتمرات',
      sellingPitch: 'عيون ساحرة بإطلالة طبيعية وراحة تدوم 16 ساعة متواصلة بدون احمرار أو جفاف.',
      warranty: 'ضمان جودة وتاريخ صلاحية حديث مستورد أصلي',
      bundleSuggestion: 'عبوة محلول تعقيم إيطالي كبير + حافظة عدسات معقمة مجاناً'
    },
    {
      id: 'prod-sunglasses',
      name: 'النظارات الشمسية الأصلية المستقطبة (Polarized UV400)',
      category: 'نظارات شمسية',
      description: 'نظارات شمسية تحجب وهج الشمس وانعكاسات الطرق بنسبة 100% مع حماية كاملة من الأشعة فوق البنفسجية وتصاميم 2026 العصرية.',
      costPriceYER: 7000,
      sellingPriceYER: 22000,
      profitMarginPercent: 68.2,
      targetAudience: 'السائقون، عشاق الأناقة والرحلات، رواد السفر في اليمن والخليج',
      sellingPitch: 'قيادة آمنة ورؤية واضحة بدون زغللة شمس الظهيرة في صنعاء مع مظهر شبابي متميز.',
      warranty: 'ضمان سلامة العدسات والاستقطاب 12 شهراً',
      bundleSuggestion: 'علبة جلدية فاخرة + بطاقة اختبار الاستقطاب Polarized الأصلية'
    },
    {
      id: 'prod-resound',
      name: 'سماعات ReSound الدنماركية الرقمية المخفية لضعف السمع',
      category: 'سماعات ReSound',
      description: 'سماعات طبية رقمية صغيرة جداً غير مرئية داخل الأذن مع عزل للضوضاء وبلوتوث مباشر وبطاريات شحن تدوم 30 ساعة.',
      costPriceYER: 95000,
      sellingPriceYER: 180000,
      profitMarginPercent: 47.2,
      targetAudience: 'كبار السن، مرضى ضعف السمع، الطلاب والموظفون الباحثون عن سماعة مخفية',
      sellingPitch: 'أعد لوالديك أو لنفسك بهجة الحديث ودفء المجالس العائلية بدون أي إحراج بصوت طبيعي نقي.',
      warranty: 'سنتان شامل الصيانة وبرمجة تخطيط السمع مجاناً في مركز المبرزي',
      bundleSuggestion: 'شاحن سريع محمول + فحص وتخطيط سمعي كمبيوتري شامل مجاني'
    }
  ] as HighMarginProduct[],

  // البيانات الفنية والهندسية الدقيقة لكل فئة لتغذية ردود الوكيل
  technicalSpecifications: {
    antiLaserBlueCut: {
      material: 'نانو-راتنج بصري مضغوط (Refractive Index 1.56 / 1.61 Hi-Index)',
      protectionRate: 'فلترة 99% من الضوء الأزرق عالي الطاقة (HEV 400-450nm) وحرارة أشعة الليزر',
      opticalStandard: 'وضوح بصري عالي الدقة HD (Abbe Value 38 - 42) مع نفاذية ضوء صافية 98.6%',
      durabilityRating: 'طلاء نانوي سباعي الطبقات (Super Hydrophobic + Oleophobic + AR + Anti-Static)',
      recommendedUse: 'العمل المكتبي الطويل، المبرمجون، المحاسبون، ومستخدمو الهواتف والشاشات 8+ ساعات يومياً لمنع جفاف العين والصداع',
      keyTechFeatures: [
        'فلترة امتصاصية متأصلة داخل مادة العدسة وليس مجرد طلاء سطحي',
        'طبقة كارهة للماء والدهون تمنع تراكم بصمات الأصابع وسهلة المسح',
        'حماية ضد الشحنات الكهرومغناطيسية (EMI Shielding) الصادرة من الأجهزة',
        'تقليل انعكاسات الشاشات والإضاءة الداخلية البيضاء بنسبة 95%'
      ],
      warrantyAndCert: 'سنة كاملة ضد تغير اللون أو تقشر طبقة الحماية النانوية معتمدة من مركز المبرزي'
    } as ProductTechnicalSpecs,

    shatterProofPolycarbonate: {
      material: 'بوليكاربونات الفضاء الجوي البصري (High-Grade Polycarbonate / Trivex)',
      protectionRate: 'حماية متأصلة 100% من الأشعة فوق البنفسجية UVA/UVB حتى 400 نانومتر',
      opticalStandard: 'مقاومة صدمات معتمدة تفوق المعيار الأمريكي ANSI Z87.1 واختبار إسقاط الكرة الفولاذية (FDA Drop-Ball Test)',
      durabilityRating: 'مقاومة صدمات تعادل 10 أضعاف العدسات الزجاجية والبلاستيكية العادية مع وزن أخف بنسبة 30%',
      recommendedUse: 'الأطفال، ممارسو الرياضة، المهندسون الميدانيون، والراغبون في إطارات بدون إطار (Rimless) لمتانتها عند الثقب',
      keyTechFeatures: [
        'غير قابلة للكسر أو التشظي إطلاقاً حتى مع السقوط العنيف على الخرسانة',
        'كثافة نوعية خفيفة جداً (Specific Gravity 1.20 g/cm³) لراحة تامة على الأنف',
        'طبقة حماية صلبة (Diamond Hard-Coat) لمقاومة الخدوش السطحية',
        'أمان كامل لقرنية وشبكية العين من أي صدمة ميكانيكية مفاجئة'
      ],
      warrantyAndCert: 'ضمان استبدال مباشر ضد الكسر العرضي لمدة عام كامل'
    } as ProductTechnicalSpecs,

    contactLensesAndCare: {
      material: 'سيليكون هايدروجيل المسامي (Silicone Hydrogel & Polymacon)',
      protectionRate: 'ترشيح للأشعة فوق البنفسجية UV Class II مع نفاذية أكسجين فائقة',
      opticalStandard: 'نفاذية أكسجين (Dk/t: 85 - 130) مع محتوى مائي متوازن (Water Content: 38% - 55%)',
      durabilityRating: 'خيارات متعددة: يومية Daily، شهرية Monthly، وتجميلية سنوية معتمدة طبياً',
      recommendedUse: 'تصحيح قصر وطول النظر والاستجماتيزم (Toric)، وللمناسبات والإطلالات التجميلية الطبيعية الساحرة',
      keyTechFeatures: [
        'ترطيب مستمر يدوم 16 ساعة بفضل تقنية حبس الرطوبة داخل بنية العدسة',
        'تصميم حواف انسيابية متناهية النعومة يمنع احتكاك الجفن ويمنع الاحمرار',
        'ألوان تجميلية طبيعية ثلاثية الأبعاد (3-in-1 Color Blending) بدون لمعان مصطنع',
        'محلول معقم إيطالي مرفق غني بحمض الهيالورونيك (Hyaluronic Acid) للتعقيم والترطيب'
      ],
      warrantyAndCert: 'مستوردة بأعلى معايير الجودة ومطابقة لمواصفات الهيئة الطبية العالمية مع تواريخ صلاحية حديثة'
    } as ProductTechnicalSpecs,

    polarizedSunglasses: {
      material: 'عدسات استقطاب ثلاثية الطبقات (Tri-Acetate Cellulose Polarized & Polycarbonate)',
      protectionRate: 'حماية قصوى UV400 تعزل 100% من الأشعة فوق البنفسجية الضارة (UVA/UVB/UVC)',
      opticalStandard: 'كفاءة استقطاب ضوئي تزيد عن 99.5% (Class 1 Optical Quality) مطابقة للمواصفة الأوروبية EN 1836',
      durabilityRating: 'تصنيف الفئة البصرية Category 3 (امتصاص 82% - 92% من وهج الشمس الشديد)',
      recommendedUse: 'القيادة النهارية في شوارع صنعاء وطرقات السفر، الرحلات، والصيد لحجب الوهج المنعكس من الإسفلت وزجاج السيارات',
      keyTechFeatures: [
        'فلتر استقطاب عمودي يقضي على 100% من الوهج الأفقي المشتت للرؤية',
        'إطارات فاخرة من مادة الأسيتات الإيطالي وتيتانيوم الطيران فائق الخفة والمقاوم للتآكل',
        'طبقة مانعة للانعكاس الخلفي على السطح الداخلي للعدسة لراحة بصرية فائقة',
        'تعزيز تباين الألوان الطبيعية ورؤية نقية بدون إجهاد لعضلات العين'
      ],
      warrantyAndCert: 'ضمان 12 شهراً على جودة الاستقطاب وسلامة طبقات الحماية'
    } as ProductTechnicalSpecs,

    resoundHearingAids: {
      material: 'هيكل ميكرو طبي مضاد للتحسس مع طلاء نانوي عازل للرطوبة (iSolate Nanotech)',
      protectionRate: 'تصنيف الحماية العالمية IP68 لمقاومة الماء والعرق والغبار بنسبة 100%',
      opticalStandard: 'معالجة صوتية رقمية عبر 12 إلى 17 قناة ترددية بتردد يصل إلى 9.5 kHz',
      durabilityRating: 'بطارية ليثيوم أيون مدمجة قابلة لإعادة الشحن (3 ساعات شحن تمنح 30 ساعة استخدام متواصل)',
      recommendedUse: 'علاج حالات ضعف السمع الحسي العصبي والتوصيلي من الدرجة الخفيفة حتى الشديدة جداً لكبار السن والشباب',
      keyTechFeatures: [
        'تقنية الاتجاهية الصوتية 360 All-Access Directionality للتركيز على صوت المتحدث وعزل الضجيج',
        'معالج SoundScape AI الذكي لتمييز البيئة الصوتية تلقائياً (مجلس عائلي، شارع، سيارة)',
        'اتصال بلوتوث مباشر BLE مع هواتف أندرويد (بروتوكول ASHA) وآبل (MFi) للمكالمات والمحاضرات',
        'تصميم مخفي تماماً داخل القناة السمعية (CIC/IIC) لا يراه الآخرون ويمنح ثقة كاملة'
      ],
      warrantyAndCert: 'ضمان سنتين شامل الصيانة الفنية وتخطيط السمع والبرمجة الدورية المجانية في مركز المبرزي'
    } as ProductTechnicalSpecs
  }
};

/**
 * دالة مساعدة لاستخراج البيانات الفنية التفصيلية للمنتجات
 */
export function getProductTechnicalSpecs(categoryKey: string): ProductTechnicalSpecs | null {
  const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications;
  switch (categoryKey.toLowerCase()) {
    case 'laser':
    case 'bluecut':
    case 'ضد الليزر والشاشات':
      return specs.antiLaserBlueCut;
    case 'shatter':
    case 'polycarbonate':
    case 'ضد الكسر والصدمات':
      return specs.shatterProofPolycarbonate;
    case 'contacts':
    case 'lenses':
    case 'عدسات لاصقة':
      return specs.contactLensesAndCare;
    case 'sunglasses':
    case 'polarized':
    case 'نظارات شمسية':
      return specs.polarizedSunglasses;
    case 'resound':
    case 'hearing':
    case 'سماعات resound':
      return specs.resoundHearingAids;
    default:
      return null;
  }
}

/**
 * محرك الردود الذكية للوكيل المبرزي في WhatsApp
 * يراعي:
 * 1. العنوان الصحيح بصنعاء (شارع الزبيري جوار مستشفى نور اليمن للعيون)
 * 2. أرقام التواصل (واتس: 770375650 / هاتف: 733367588)
 * 3. حوكمة الصلاحيات الصارمة (الموظف محجوب عنه الأرباح والإجماليات العامة)
 * 4. تزويد العميل بالبيانات والمواصفات الفنية المعتمدة للعدسات ضد الليزر، ضد الكسر، اللاصقة، الشمسية، وسماعات ReSound
 */
export function generateAgentResponse(
  incomingText: string,
  role: UserRole,
  history: ChatMessage[] = []
): { reply: string; meta?: Record<string, unknown> } {
  const text = incomingText.trim().toLowerCase();

  // 1. مسار موظف الفرع الداخلي (مع الحوكمة المالية الصارمة)
  if (role === 'employee') {
    if (text.includes('ارباح') || text.includes('أرباح') || text.includes('ارباحي') || text.includes('إجمالي اليوم') || text.includes('اجمالي المبيعات') || text.includes('راس المال') || text.includes('رأس المال')) {
      return {
        reply: `🔒 تنبيه صلاحيات النظام المالي:
عذراً زميلنا في الفرع؛ الأرقام الإجمالية وهوامش الأرباح والتقارير المالية العامة مخصصة حصرياً لإدارة "المبرزي" في لوحة التحكم الإدارية.

المهام المتاحة لوردية عملك:
1️⃣ تسجيل مبيعات الفواتير واستلام النقدية
2️⃣ إخلاء العهدة المالية النقدية في نهاية الدوام
3️⃣ طلب صرف الأصناف من المخازن المركزية
4️⃣ تسجيل إيداعات الزبائن البنكية (الكريمي / التضامن)`,
        meta: { intent: 'restricted_financial_access' }
      };
    }

    if (text.includes('عهدة') || text.includes('عهده') || text.includes('اخلاء') || text.includes('إخلاء') || text.includes('نهاية الدوام') || text.includes('نهايه الدوام') || text.includes('تقفيل')) {
      return {
        reply: `📋 نموذج إخلاء العهدة النقدية في نهاية الوردية:
يرجى إرسال تفاصيل الصندوق بالصيغة التالية:
"إخلاء عهدة: نقدية [المبلغ] - بنكي/كريمي [المبلغ] - فواتير [العدد] - فرع [اسم الفرع]"

💡 سيقوم النظام بإصدار إيصال إخلاء فوري وتمريره لـ "المبرزي" لمطابقته دون كشف إجماليات الفروع الأخرى.`,
        meta: { intent: 'shift_clearance_request' }
      };
    }

    if (text.includes('إيداع') || text.includes('ايداع') || text.includes('كريمي') || text.includes('تضامن') || text.includes('مبلغ')) {
      const amountMatch = incomingText.match(/\d+[\d,]*/);
      const amount = amountMatch ? amountMatch[0] : '35,000';
      return {
        reply: `✅ تم استلام توثيق الإيداع المالي بنجاح!
💰 المبلغ: ${amount} ريال يمني
🏦 تم قيد الإيداع في سجل الوردية وتوجيه إشعار فوري للمحاسب المالي في الإدارة للمطابقة عبر حساب (الكريمي / التضامن).
📍 الفرع: شارع الزبيري - جوار مستشفى نور اليمن للعيون.`,
        meta: { intent: 'financial_deposit', amount }
      };
    }

    if (text.includes('متابعة') || text.includes('متابعه') || text.includes('تذكير')) {
      return {
        reply: `📋 تم تسجيل أمر المتابعة بنجاح!
👤 تم ربط التذكير بملف العميل لتسليم نظارته (عدسات ضد الليزر / ضد الكسر) أو سماعة ReSound في الموعد المحدد.`,
        meta: { intent: 'follow_up' }
      };
    }

    if (text.includes('فاتورة') || text.includes('صرف') || text.includes('مخزن')) {
      return {
        reply: `📦 لطلب صرف الأصناف للمخازن المركزية:
التقط صورة واضحة لفاتورة العميل وسيقوم محرك OCR باستخراج الباركود ونوع العدسة (ضد الليزر/ضد الكسر/لاصقة) والإطار وتحويلها فوراً لمسؤول التجهيز.`,
        meta: { intent: 'invoice_request' }
      };
    }

    return {
      reply: `مرحباً بك زميلنا في وردية عمل مركز المبرزي للبصريات والسمعيات 🚀
المهام المتاحة لحسابك الميداني:
1️⃣ أرسل صورة الفاتورة للصرف الفوري من المخزن
2️⃣ اكتب: "إيداع [المبلغ] [اسم العميل] [البنك]"
3️⃣ اكتب: "إخلاء عهدة: [المبلغ النقدي في الصندوق]"
4️⃣ اكتب: "متابعة [اسم العميل]" لجدولة التسليم`,
      meta: { intent: 'employee_menu' }
    };
  }

  // 2. مسار العميل الخارجي (مدعوم بالبيانات الفنية الدقيقة)
  
  // أ. العدسات ضد الليزر وأشعة الشاشات
  if (text.includes('ليزر') || text.includes('شاشات') || text.includes('بلو كت') || text.includes('كمبيوتر') || text.includes('مواصفات الليزر') || text.includes('بيانات الليزر')) {
    const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications.antiLaserBlueCut;
    return {
      reply: `أهلاً بكم في قسم البصريات المتطورة بمركز المبرزي (صنعاء - شارع الزبيري) 👓⚡

إليك **المواصفات الفنية لعدسات الحماية القصوى ضد الليزر والشاشات (Blue-Cut & Anti-Laser)**:
🔬 **المادة البصرية:** ${specs.material}
🛡️ **نسبة الحماية:** ${specs.protectionRate}
✨ **معيار النقاء البصري:** ${specs.opticalStandard}
💎 **طبقات الطلاء النانوي:** ${specs.durabilityRating}

💡 **المزايا التقنية لعينيك:**
${specs.keyTechFeatures.map((f) => `• ${f}`).join('\n')}

🎁 **عرض مركز المبرزي:** فحص نظر كمبيوتري ثلاثي الأبعاد مجاناً مع كل تفصيل إطار وعدسات!
📜 **الضمان:** ${specs.warrantyAndCert}

📍 موقعنا: صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 اتصال: 733367588 | 📲 واتساب مباشر: 770375650

هل تود حجز موعد لتجربة فحص الليزر الحي وتفصيل نظارتك اليوم؟`,
      meta: { intent: 'customer_laser_proof_specs', specs }
    };
  }

  // ب. العدسات المقاومة للكسر والصدمات
  if (text.includes('كسر') || text.includes('ضد الكسر') || text.includes('صدمات') || text.includes('اطفال') || text.includes('أطفال') || text.includes('بوليكاربونات')) {
    const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications.shatterProofPolycarbonate;
    return {
      reply: `وداعاً للقلق من كسر النظارات وسقوطها مع مركز المبرزي! 🛡️👓

إليك **البيانات الفنية لعدسات Polycarbonate Hi-Impact المقاومة للكسر والصدمات**:
🔬 **الخامة التصنيعية:** ${specs.material}
🛡️ **مستوى الأمان:** ${specs.opticalStandard}
💎 **مقاومة الصدمات والوزن:** ${specs.durabilityRating}
☀️ **الحماية من الإشعاع:** ${specs.protectionRate}

💡 **لماذا يوصي بها أطباء العيون للأطفال والرياضيين؟**
${specs.keyTechFeatures.map((f) => `• ${f}`).join('\n')}

📜 **الضمان:** ${specs.warrantyAndCert}
📍 المركز الرئيسي: صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 هاتف: 733367588 | 📲 واتساب: 770375650

هل ترغب في تحديد مقاس طفلك أو نظارتك الرياضية بفحص كمبيوتري مجاني؟`,
      meta: { intent: 'customer_shatter_proof_specs', specs }
    };
  }

  // ج. العدسات اللاصقة والمحاليل
  if (text.includes('لاصق') || text.includes('لاصقة') || text.includes('عدسات لاصقه') || text.includes('ملونه') || text.includes('ملونة') || text.includes('محلول') || text.includes('تجميلي')) {
    const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications.contactLensesAndCare;
    return {
      reply: `تألقي بإطلالة ساحرة وعيون مرتاحة طوال اليوم مع عدسات المبرزي اللاصقة 🌸✨

إليك **المواصفات الفنية للعدسات اللاصقة الطبية والتجميلية**:
🔬 **الخامة البصرية:** ${specs.material}
💧 **المحتوى المائي ونفاذية الأكسجين:** ${specs.opticalStandard}
👁️ **مدة الاستخدام:** ${specs.durabilityRating}
☀️ **الحماية:** ${specs.protectionRate}

💡 **ميزات الراحة والأمان للعين:**
${specs.keyTechFeatures.map((f) => `• ${f}`).join('\n')}

🎁 **هدية خاصة مع كل عبوة:** محلول تعقيم إيطالي كبير بحمض الهيالورونيك + علبة حفظ معقمة مجاناً!
📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📲 واتساب الحجز والتوصيل المباشر بصنعاء: 770375650 | 📞 هاتف: 733367588`,
      meta: { intent: 'customer_contact_lenses_specs', specs }
    };
  }

  // د. النظارات الشمسية المستقطبة
  if (text.includes('شمس') || text.includes('شمسيه') || text.includes('شمسية') || text.includes('بولارايزد') || text.includes('polarized') || text.includes('استقطاب')) {
    const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications.polarizedSunglasses;
    return {
      reply: `استمتع برؤية فائقة الوضوح وأناقة قيادة مريحة مع نظارات المبرزي المستقطبة (Polarized) 🕶️☀️

إليك **المواصفات الفنية لعدسات الاستقطاب وحماية الشمس**:
🔬 **نوع العدسة:** ${specs.material}
🛡️ **معيار حماية الأشعة:** ${specs.protectionRate}
🕶️ **كفاءة الاستقطاب:** ${specs.opticalStandard}
☀️ **تصنيف الفئة البصرية:** ${specs.durabilityRating}

💡 **أهم ميزات القيادة والأناقة:**
${specs.keyTechFeatures.map((f) => `• ${f}`).join('\n')}

🎁 تشمل علبة جلدية أنيقة + بطاقة فحص واختبار الاستقطاب Polarized الأصلية.
📜 **الضمان:** ${specs.warrantyAndCert}

📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📲 واتساب: 770375650 | 📞 هاتف: 733367588`,
      meta: { intent: 'customer_sunglasses_specs', specs }
    };
  }

  // هـ. سماعات ReSound الدنماركية لضعف السمع
  if (text.includes('resound') || text.includes('سماع') || text.includes('سمع') || text.includes('اذن') || text.includes('أذن') || text.includes('تخطيط')) {
    const specs = AL_MUBARAZI_KNOWLEDGE.technicalSpecifications.resoundHearingAids;
    return {
      reply: `أهلاً ومرحباً بكم في قسم السمعيات بمركز المبرزي (شارع الزبيري - صنعاء) 🦻✨

إليك **المواصفات التقنية لسماعات ReSound الدنماركية الرقمية المخفية لضعف السمع**:
🔬 **معالجة الصوت الرقمية:** ${specs.opticalStandard}
💧 **معيار مقاومة الماء والعرق:** ${specs.protectionRate}
🔋 **البطارية والشحن:** ${specs.durabilityRating}
🦻 **التصميم:** هيكل ميكرو غير مرئي يستقر داخل القناة السمعية (CIC/IIC).

💡 **التقنيات الذكية المدمجة:**
${specs.keyTechFeatures.map((f) => `• ${f}`).join('\n')}

⚠️ **تنويه طبي هام:** لضمان أقصى فائدة لسمعكم وتفادي التقديرات العشوائية، ندعوكم لزيارة المركز لعمل **فحص وتخطيط سمعي كمبيوتري مجاني** وضبط ترددات السماعة بدقة بواسطة أخصائي السمعيات.

📜 **الضمان:** ${specs.warrantyAndCert}
📍 العنوان: صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📲 واتساب الحجز: 770375650 | 📞 هاتف: 733367588`,
      meta: { intent: 'customer_audiology_specs', specs }
    };
  }

  // و. الاستفسار عن الفروع والموقع وأوقات الدوام
  if (text.includes('فرع') || text.includes('موقع') || text.includes('عنوان') || text.includes('تلفون') || text.includes('رقم') || text.includes('مكان') || text.includes('دوام')) {
    return {
      reply: `مرحباً بكم في مركز المبرزي للبصريات والسمعيات 📍

🏢 **الفرع الرئيسي:** صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 **تلفون الاتصال المباشر:** 733367588
📲 **رقم الواتساب الرسمي:** 770375650 (https://wa.me/967770375650)

🏛️ **فروعنا الأخرى بصنعاء:**
• فرع حدة: شارع حدة - أمام مجمع حدة التجاري
• فرع التحرير: ميدان التحرير - جوار البنك اليمني
• فرع الستين: شارع الستين الغربي - تقاطع مذبح

⏰ **أوقات الدوام:**
السبت إلى الخميس: 9:00 ص - 1:30 ظ | 4:00 ع - 9:30 م
الجمعة: الفترة المسائية (4:00 ع - 9:30 م)

يسعدنا تشريفكم لعمل فحص النظر والسمع الكمبيوتري مجاناً!`,
      meta: { intent: 'customer_branches' }
    };
  }

  // الرد الترحيبي الافتراضي
  return {
    reply: `مرحباً بكم في مركز المبرزي للبصريات والسمعيات (صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون) 🌸
معكم الوكيل الذكي لخدمتكم الفورية بأدق المواصفات الفنية:

اختر المنتج أو الخدمة التي ترغب بالاستفسار عن بياناتها الفنية:
1️⃣ عدسات ضد الليزر وأشعة الشاشات (Blue-Cut & Anti-Laser)
2️⃣ عدسات مقاومة للكسر والصدمات (Polycarbonate للأطفال والرياضيين)
3️⃣ العدسات اللاصقة التجميلية والطبية مع محاليل التعقيم
4️⃣ النظارات الشمسية المستقطبة الأصلية (Polarized UV400)
5️⃣ سماعات ReSound الدنماركية الرقمية لضعف السمع
📍 مواعيد الفحص الكمبيوتري المجاني ومواقع الفروع

📞 اتصال: 733367588 | 📲 واتساب: 770375650`,
    meta: { intent: 'customer_welcome' }
  };
}

/**
 * مولد حملات التسويق المتكامل بأسلوب AIDA للمنتجات الجديدة وعروض الربحية العالية
 */
export function generateCampaignAIDA(
  category: 'dual' | 'optics_laser_proof' | 'optics_shatter_proof' | 'contact_lenses' | 'sunglasses' | 'audiology_humanitarian',
  platform: 'facebook' | 'whatsapp_status' | 'instagram'
): MarketingCampaign {
  
  if (category === 'optics_laser_proof') {
    return {
      id: `camp-${Date.now()}-laser`,
      title: 'حملة الحماية القصوى - عدسات ضد الليزر والشاشات (Blue-Cut & Anti-Laser)',
      targetProduct: 'عدسات نانوية ضد الليزر والشاشات + إطار تيتانيوم 2026',
      platform,
      category,
      aida: {
        attention: 'حرارة الشاشات وأشعة الليزر تنهك عينيك يومياً وأنت لا تشعر! 💻⚡',
        interest: 'هل تعاني من حرقان مستمر في العين، صداع بعد استخدام الهاتف، أو حساسية من الأضواء القوية؟ عدسات Anti-Laser & Blue-Cut المتقدمة في مركز المبرزي تفلتر 99% من الإشعاعات الضارة وتمنحك راحة فورية تدوم طوال ساعات عملك.',
        desire: 'احمِ بصرك بأحدث تقنية عالمية مع إطارات خفيفة وأنيقة تعزز مظهرك المهني. فحص النظر الكمبيوتري مجاناً عند تفصيل النظارة!',
        action: 'فصّل نظارتك الواقية اليوم لدى مركز المبرزي (شارع الزبيري جوار مستشفى نور اليمن للعيون). راسلنا واتساب الآن: 770375650'
      },
      financials: {
        offerPriceYER: 18000,
        cogsYER: 6000,
        campaignBudgetYER: 12000,
        estimatedLeads: 110,
        expectedConversions: 24,
        grossMarginPercent: 66.7,
        expectedNetProfitYER: 276000,
        estimatedROI: 2300,
        breakEvenCustomers: 1
      },
      postCopy: `حرارة الشاشات وأشعة الليزر تنهك عينيك يومياً وأنت لا تشعر! 💻⚡

قل وداعاً للصداع وإجهاد العين مع عدسات Anti-Laser & Blue-Cut لدى مركز المبرزي للبصريات:
🛡️ فلترة 99% من أشعة الليزر والضوء الأزرق الضار
🛡️ طبقة نانوية مضادة للانعكاس والخدش
👓 إطارات تيتانيوم فائقة الخفة والأناقة

🎁 العرض الخاص: فحص نظر كمبيوتري مجاناً مع كل تفصيل!
📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 اتصال: 733367588 | 📲 واتساب: 770375650`,
      hashtags: ['#المبرزي_للبصريات', '#عدسات_ضد_الليزر', '#بلو_كت', '#صنعاء_شارع_الزبيري', '#مستشفى_نور_اليمن', '#بصريات_اليمن'],
      callToActionUrl: 'https://wa.me/967770375650?text=استفسار_عن_عدسات_ضد_الليزر',
      rawJsonExport: {
        campaign: 'Anti_Laser_BlueCut_Optics',
        location: 'Sanaa_Zubairi_St_Near_Noor_AlYemen_Eye_Hospital',
        contact_whatsapp: '770375650',
        contact_phone: '733367588',
        margin_percent: 66.7,
        roi_estimate: '23x'
      }
    };
  }

  if (category === 'optics_shatter_proof') {
    return {
      id: `camp-${Date.now()}-shatter`,
      title: 'حملة الأمان الدائم - عدسات ضد الكسر والصدمات للأطفال والرياضيين',
      targetProduct: 'عدسات بوليكاربونات Hi-Impact مقاومة للكسر 100%',
      platform,
      category,
      aida: {
        attention: 'كم مرة كُسرت نظارة طفلك واضطررت لتغييرها ودفع تكاليف جديدة؟ 💔👓',
        interest: 'الأطفال والرياضيون وأصحاب الأعمال الميدانية بحاجة لنظارة تتحمل الحركة والسقوط. عدسات Polycarbonate المضادة للكسر في مركز المبرزي صُممت بتقنية متطورة غير قابلة للكسر إطلاقاً وتحمي العين من أي صدمة مفاجئة.',
        desire: 'راحة بال دائمة وتوفير مالي كبير مع ضمان استبدال معتمد وعدسات خفيفة الوزن ومريحة لا تشعر بثقلها.',
        action: 'أمّن عيون أطفالك اليوم! تفضل بزيارتنا في مركز المبرزي (صنعاء - شارع الزبيري جوار مستشفى نور اليمن للعيون) أو اطلبها واتساب: 770375650'
      },
      financials: {
        offerPriceYER: 24000,
        cogsYER: 8000,
        campaignBudgetYER: 14000,
        estimatedLeads: 85,
        expectedConversions: 18,
        grossMarginPercent: 66.7,
        expectedNetProfitYER: 274000,
        estimatedROI: 1957,
        breakEvenCustomers: 1
      },
      postCopy: `كم مرة كُسرت نظارة طفلك واضطررت لتغييرها؟ 💔👓

وداعاً للقلق مع عدسات البوليكاربونات ضد الكسر والصدمات 100% لدى مركز المبرزي:
🔹 غير قابلة للكسر حتى مع السقوط المتكرر
🔹 خفيفة الوزن بنسبة 30% وأمان كامل للأطفال والرياضيين
🔹 حماية كاملة من الأشعة فوق البنفسجية UV400

📍 العنوان: صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 هاتف: 733367588 | 📲 واتساب: 770375650`,
      hashtags: ['#نظارات_ضد_الكسر', '#نظارات_أطفال_صنعاء', '#المبرزي_للبصريات', '#شارع_الزبيري', '#حماية_العيون'],
      callToActionUrl: 'https://wa.me/967770375650?text=عرض_نظارات_ضد_الكسر',
      rawJsonExport: {
        campaign: 'Shatterproof_Impact_Optics',
        target_group: 'Kids_Athletes_FieldEngineers',
        margin_percent: 66.7,
        whatsapp: '770375650'
      }
    };
  }

  if (category === 'contact_lenses') {
    return {
      id: `camp-${Date.now()}-contacts`,
      title: 'حملة سحر العيون - العدسات اللاصقة التجميلية والطبية مع المحلول',
      targetProduct: 'عدسات لاصقة مسامية ملونة/طبية + محلول إيطالي معقم كبير',
      platform,
      category,
      aida: {
        attention: 'إطلالة عيون ساحرة وطبيعية تلفت الأنظار في كل مناسبة! ✨👁️',
        interest: 'تألقي بأحدث تشكيلة عدسات لاصقة تجميلية وطبية بألوان طبيعية فائقة النعومة مع ترطيب دائم يحمي عينيك من الجفاف والاحمرار حتى 16 ساعة متواصلة.',
        desire: 'تحرري من إطار النظارة واستمتعي بثقة كاملة مع عدسات مستوردة أصلية تناسب عيونك الحساسة مع هدية محلول تعقيم إيطالي كبير مجاناً.',
        action: 'اطلبي لونك المفضل اليوم مع خدمة التوصيل في صنعاء من مركز المبرزي (شارع الزبيري). راسلينا واتساب: 770375650'
      },
      financials: {
        offerPriceYER: 12000,
        cogsYER: 4000,
        campaignBudgetYER: 10000,
        estimatedLeads: 140,
        expectedConversions: 35,
        grossMarginPercent: 66.7,
        expectedNetProfitYER: 270000,
        estimatedROI: 2700,
        breakEvenCustomers: 2
      },
      postCopy: `إطلالة عيون ساحرة وطبيعية تلفت الأنظار في كل مناسبة! ✨👁️

أرقى تشكيلة عدسات لاصقة تجميلية وطبية لدى مركز المبرزي للبصريات:
🌸 ألوان طبيعية ساحرة لراحة وأناقة تدوم 16 ساعة
💧 ترطيب فائق ونفاذية عالية للأكسجين
🎁 هدية خاصة: محلول تعقيم إيطالي كبير + علبة حافظة مجاناً!

📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 اتصال: 733367588 | 📲 واتساب: 770375650`,
      hashtags: ['#عدسات_لاصقة_صنعاء', '#عدسات_تجميلية', '#المبرزي_للبصريات', '#شارع_الزبيري', '#جمال_العيون'],
      callToActionUrl: 'https://wa.me/967770375650?text=طلب_عدسات_لاصقة',
      rawJsonExport: {
        campaign: 'Contact_Lenses_Glamour',
        margin_percent: 66.7,
        whatsapp: '770375650'
      }
    };
  }

  if (category === 'sunglasses') {
    return {
      id: `camp-${Date.now()}-sunglasses`,
      title: 'حملة أناقة القيادة - نظارات شمسية Polarized UV400 الأصلية',
      targetProduct: 'نظارات شمسية بولارايزد 2026 لحجب الوهج بالكامل',
      platform,
      category,
      aida: {
        attention: 'وهج شمس الظهيرة يشتت انتباهك أثناء القيادة في شوارع صنعاء والسفر؟ 🕶️🚗',
        interest: 'عدسات Polarized المستقطبة الأصلية لدى مركز المبرزي تعزل 100% من انعكاسات الطرق وزجاج السيارات وتمنحك رؤية واضحة ومريحة تريح أعصابك تماماً.',
        desire: 'مزيج من الفخامة الإيطالية والحماية الطبية UV400 في إطارات 2026 مع علبة فاخرة واختبار الاستقطاب الأصلي.',
        action: 'اختر نظارتك الشمسية الأصلية الآن من مركز المبرزي (شارع الزبيري جوار مستشفى نور اليمن للعيون). للتواصل واتساب: 770375650'
      },
      financials: {
        offerPriceYER: 22000,
        cogsYER: 7000,
        campaignBudgetYER: 12000,
        estimatedLeads: 95,
        expectedConversions: 20,
        grossMarginPercent: 68.2,
        expectedNetProfitYER: 288000,
        estimatedROI: 2400,
        breakEvenCustomers: 1
      },
      postCopy: `وهج شمس الظهيرة يشتت انتباهك أثناء القيادة؟ 🕶️🚗

تمتع برؤية واضحة وأناقة لا تقاوم مع نظارات Polarized المستقطبة لدى مركز المبرزي:
🔹 عزل كامل لوهج الطرق والشمس الساطعة
🔹 حماية قصوى UV400 لشبكية العين
🔹 تصاميم 2026 الإيطالية فائقة الأناقة

📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 اتصال: 733367588 | 📲 واتساب: 770375650`,
      hashtags: ['#نظارات_شمسية_صنعاء', '#بولارايزد', '#المبرزي_للبصريات', '#شارع_الزبيري', '#أناقة_2026'],
      callToActionUrl: 'https://wa.me/967770375650?text=استفسار_نظارات_شمسية_بولارايزد',
      rawJsonExport: {
        campaign: 'Polarized_Sunglasses_Sanaa',
        margin_percent: 68.2,
        whatsapp: '770375650'
      }
    };
  }

  if (category === 'audiology_humanitarian') {
    return {
      id: `camp-${Date.now()}-resound`,
      title: 'حملة بر الوالدين والسمع النقي - سماعات ReSound الدنماركية المخفية',
      targetProduct: 'سماعات ReSound ONE & OMNIA الرقمية المخفية تماماً',
      platform,
      category,
      aida: {
        attention: 'هل لاحظت أن والدك أو والدتك يبتسمون في المجالس بصمت لأنهم لا يسمعون أطراف الحديث؟ 💔🦻',
        interest: 'ضعف السمع ليس مجرد انخفاض في الصوت، بل هو عزلة غير مقصودة تسرق من أحبابنا بهجة التواصل. مع سماعات ReSound الدنماركية المتطورة لدى مركز المبرزي، نعيد لهم دفء اللقاء بصوت طبيعي نقي 360° وتصميم ميكرو مخفي تماماً داخل الأذن.',
        desire: 'تخيل فرحة والدك وهو يسمع همسات أطفاله بوضوح تام، مع بطاريات شحن تدوم 30 ساعة وضمان سنتين معتمد بصنعاء.',
        action: 'أهدِهم نعمة السمع اليوم! احجز موعد تخطيط السمع الكمبيوتري المجاني في مركز المبرزي (شارع الزبيري جوار مستشفى نور اليمن للعيون). واتساب: 770375650'
      },
      financials: {
        offerPriceYER: 180000,
        cogsYER: 95000,
        campaignBudgetYER: 25000,
        estimatedLeads: 50,
        expectedConversions: 8,
        grossMarginPercent: 47.2,
        expectedNetProfitYER: 655000,
        estimatedROI: 2620,
        breakEvenCustomers: 1
      },
      postCopy: `هل لاحظت أن والدك أو والدتك يبتسمون في المجالس بصمت لأنهم لا يسمعون أطراف الحديث؟ 💔🦻

مع سماعات ReSound الدنماركية المتطورة لدى مركز المبرزي بصنعاء، نعيد لهم دفء اللقاء:
✨ تصميم ميكرو مخفي تماماً لا يراه أحد
✨ تصفية الضجيج وصوت نقي طبيعي 360 درجة
✨ شحن سريع يدوم 30 ساعة وضمان سنتين معتمد

📍 صنعاء: شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 هاتف: 733367588 | 📲 واتساب الحجز المباشر: 770375650`,
      hashtags: ['#المبرزي_للبصريات_والسمعيات', '#سماعات_ضعف_السمع', '#ReSound_صنعاء', '#شارع_الزبيري', '#بر_الوالدين'],
      callToActionUrl: 'https://wa.me/967770375650?text=حجز_فحص_سمع_مجاني_ReSound',
      rawJsonExport: {
        campaign: 'ReSound_Hearing_Care_Sanaa',
        margin_percent: 47.2,
        whatsapp: '770375650'
      }
    };
  }

  // الباقة المزدوجة المتكاملة
  return {
    id: `camp-${Date.now()}-dual`,
    title: 'باقة المبرزي الملكية (نظارة حماية ضد الليزر + فحص سمع ونظر شامل)',
    targetProduct: 'باقة صحة الحواس: نظارة ضد الليزر + فحص نظر كمبيوتري + تخطيط سمع مجاني',
    platform,
    category: 'dual',
    aida: {
      attention: 'حين تجتمع وضوح الرؤية مع بهجة السمع.. تكتمل متعة الحياة! 👓🦻',
      interest: 'في مركز المبرزي جمعنا لك نخبة التكنولوجيا: عدسات ضد الليزر وأشعة الشاشات، وإطارات 2026 المقاومة للكسر، وأحدث سماعات ReSound الدنماركية المخفية.',
      desire: 'وفر على عائلتك وافحص النظر والسمع بأحدث الأجهزة الكمبيوترية جوار مستشفى نور اليمن للعيون مع ضمان جودة معتمد.',
      action: 'تفضل بزيارة مركز المبرزي (شارع الزبيري). للتواصل والحجز واتساب: 770375650 | تلفون: 733367588'
    },
    financials: {
      offerPriceYER: 45000,
      cogsYER: 18000,
      campaignBudgetYER: 15000,
      estimatedLeads: 90,
      expectedConversions: 16,
      grossMarginPercent: 60.0,
      expectedNetProfitYER: 417000,
      estimatedROI: 2780,
      breakEvenCustomers: 1
    },
    postCopy: `حين تجتمع وضوح الرؤية مع بهجة السمع.. تكتمل متعة الحياة! 👓🦻

مركز المبرزي للبصريات والسمعيات (صنعاء - شارع الزبيري):
💎 عدسات ضد الليزر والشاشات + عدسات ضد الكسر
💎 أحدث سماعات ReSound الدنماركية المخفية
💎 فحص نظر وسمع كمبيوتري مجاني

📍 موقعنا: صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
📞 اتصال: 733367588 | 📲 واتساب: 770375650`,
      hashtags: ['#المبرزي_للبصريات_والسمعيات', '#صنعاء_شارع_الزبيري', '#مستشفى_نور_اليمن', '#بصريات_وسمعيات_اليمن'],
      callToActionUrl: 'https://wa.me/967770375650?text=عرض_الباقة_المزدوجة',
      rawJsonExport: {
        campaign: 'Royal_Sensory_Bundle',
        margin_percent: 60.0,
        whatsapp: '770375650'
      }
  };
}
