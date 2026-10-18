import { AIDACampaign, ProductCategory } from '../types';

export interface CampaignGenerationParams {
  productName: string;
  category: ProductCategory;
  unitCostYER: number;
  sellingPriceYER: number;
  campaignBudgetYER: number;
  targetAudience: string;
  keyFeature: string;
}

export function calculateCampaignFinancials(
  budgetYER: number,
  sellingPriceYER: number,
  unitCostYER: number
) {
  // Conservative conversion model for Sana'a local market
  const costPer1000Reach = 2500; // 2,500 YER per 1k impressions
  const expectedReach = Math.floor((budgetYER / costPer1000Reach) * 1000);
  const inquiryRate = 0.0035; // 0.35% inquiry rate
  const expectedInquiries = Math.max(5, Math.floor(expectedReach * inquiryRate));
  const conversionRate = 0.25; // 25% close rate from inquiries
  const expectedConversions = Math.max(1, Math.floor(expectedInquiries * conversionRate));

  const estimatedRevenueYER = expectedConversions * sellingPriceYER;
  const estimatedProductCostYER = expectedConversions * unitCostYER;
  const estimatedGrossProfitYER = estimatedRevenueYER - estimatedProductCostYER;
  const estimatedNetProfitYER = estimatedGrossProfitYER - budgetYER;
  
  const roiPercentage = budgetYER > 0 
    ? Math.round((estimatedNetProfitYER / budgetYER) * 100) 
    : 0;

  return {
    campaignBudgetYER: budgetYER,
    expectedReach,
    expectedInquiries,
    expectedConversions,
    productSellingPriceYER: sellingPriceYER,
    productCostPriceYER: unitCostYER,
    estimatedRevenueYER,
    estimatedGrossProfitYER,
    estimatedNetProfitYER,
    roiPercentage
  };
}

export function generateAIDACampaign(params: CampaignGenerationParams): AIDACampaign {
  const financials = calculateCampaignFinancials(
    params.campaignBudgetYER,
    params.sellingPriceYER,
    params.unitCostYER
  );

  const isAudiology = params.category === 'audiology';
  
  let attention = '';
  let interest = '';
  let desire = '';
  let action = '';
  let whatsappStatus = '';
  let facebookPost = '';
  let instagramCaption = '';

  if (isAudiology) {
    attention = `هل تشعر بأن الأصوات في مجالس صنعاء ومحادثات العائلة أصبحت باهتة أو غير مفهومة؟`;
    interest = `ضعف السمع التدريجي يسبب عزلة اجتماعية وإرهاقاً ذهنياً، في حين أن الحل الطبي والتقني أصبح متاحاً بدقة فائقة وبشكل خفي تماماً.`;
    desire = `في مركز صدى للبصريات والسمعيات (شارع الزبيري)، نوفر لك ${params.productName} المزودة بـ ${params.keyFeature}. تجربة استماع نقية 100% دون أن يلاحظ أحد وجودها داخل الأذن مع ضمان فني كامل.`;
    action = `احجز موعد تخطيط السمع المجاني الآن عبر واتساب 770375650 أو هاتف 733367588، واستعد متعة المشاركة مع أحبابك.`;

    whatsappStatus = `🦻 أعد لصوت الحياة نقاءه! ${params.productName} المخفية بالكامل في مركز صدى للسمعيات (صنعاء - شارع الزبيري). فحص تخطيط سمع واستشارة فنية: 770375650 📲`;
    
    facebookPost = `لأن راحة السمع وحضورك بين الأهل لا يقدران بثمن.. 🌸
يقدم مركز صدى للبصريات والسمعيات في صنعاء:
⭐ ${params.productName}
⭐ ${params.keyFeature}
⭐ برمجة محوسبة دقيقة وتخطيط سمع معتمد
📍 صنعاء - شارع الزبيري
📞 للتواصل والحجز: 733367588 | واتساب مباشر: 770375650`;

    instagramCaption = `صوت نقي يربطك بمن تحب ✨ سماعات ديجيتال متطورة مع فحص وبرمجة كمبيوترية متخصصة. زورونا في #مركز_صدى_للبصريات_والسمعيات #صنعاء #شارع_الزبيري 📲 واتساب: 770375650`;
  } else {
    attention = `صداع دائم وإجهاد في العين بعد استخدام الهاتف أو القيادة في شمس صنعاء؟`;
    interest = `الأشعة فوق البنفسجية وإشعاع الشاشات الأزرق يجهدان عضلات العين ويؤديان إلى تدني حدة الإبصار تدريجياً دون أن تشعر.`;
    desire = `مركز صدى للبصريات يوفر لك ${params.productName} المميزة بـ ${params.keyFeature}، مع فحص نظر كمبيوتري فائق الدقة يضمن لك راحة بصرية فائقة ومظهراً عصرياً جذاباً.`;
    action = `تفضل بزيارتنا في شارع الزبيري، أو تواصل فوراً عبر واتساب 770375650 للحصول على فحص مجاني عند تفصيل النظارة!`;

    whatsappStatus = `👓 احمِ عينيك بأناقة وأمان! ${params.productName} مع فحص كمبيوتري دقيق في مركز صدى للبصريات (صنعاء - الزبيري). احجز الآن: 770375650 📲`;
    
    facebookPost = `الرؤية الواضحة والأناقة تجتمعان في مكان واحد! 🌿
مركز صدى للبصريات والسمعيات (صنعاء - شارع الزبيري) يوفر لكم:
👓 ${params.productName}
👓 ${params.keyFeature}
👓 فحص كمبيوتري دقيق وسرعة في تجهيز العدسات
📍 صنعاء - شارع الزبيري
📞 للحجز والاستفسار: 733367588 | واتساب: 770375650`;

    instagramCaption = `إطلالة أنيقة ورؤية فائقة النقاء ✨ تشكيلات حصرية من النظارات الطبية والشمسية مع حماية الشاشات Blue-Cut. #مركز_صدى_للبصريات #صنعاء #شارع_الزبيري 📲 واتساب: 770375650`;
  }

  return {
    id: `camp-${Date.now()}`,
    title: `حملة ${params.productName} (${params.targetAudience})`,
    targetProduct: params.productName,
    category: params.category === 'audiology' ? 'audiology' : 'optics',
    audienceSegment: 'طلاب ومستخدمو شاشات',
    aidaContent: {
      attention,
      interest,
      desire,
      action
    },
    socialCopy: {
      whatsappStatus,
      facebookPost,
      instagramCaption
    },
    financials
  };
}
