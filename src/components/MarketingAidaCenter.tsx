import React, { useState } from 'react';
import { generateCampaignAIDA } from '../services/aiService';
import { MarketingCampaign } from '../types';
import {
  Sparkles,
  TrendingUp,
  DollarSign,
  Copy,
  Check,
  Code,
  Share2,
  Sliders,
  ShieldCheck,
  Eye,
  Ear,
  Target,
  ArrowRight,
  Layers,
  Zap,
  ShieldAlert,
  Sun,
  MapPin,
  Phone,
  MessageCircle
} from 'lucide-react';

export const MarketingAidaCenter: React.FC = () => {
  const [category, setCategory] = useState<'dual' | 'optics_laser_proof' | 'optics_shatter_proof' | 'contact_lenses' | 'sunglasses' | 'audiology_humanitarian'>('optics_laser_proof');
  const [platform, setPlatform] = useState<'facebook' | 'whatsapp_status' | 'instagram'>('facebook');
  
  // Financial accounting parameters state
  const [campaign, setCampaign] = useState<MarketingCampaign>(() => generateCampaignAIDA('optics_laser_proof', 'facebook'));
  const [customPrice, setCustomPrice] = useState<number>(campaign.financials.offerPriceYER);
  const [customCogs, setCustomCogs] = useState<number>(campaign.financials.cogsYER);
  const [customBudget, setCustomBudget] = useState<number>(campaign.financials.campaignBudgetYER);
  const [customConversions, setCustomConversions] = useState<number>(campaign.financials.expectedConversions);

  const [copiedText, setCopiedText] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [activeView, setActiveView] = useState<'visual' | 'json'>('visual');

  // Recalculate campaign when category/platform changes
  const handleGenerate = (cat: typeof category, plat: typeof platform) => {
    setCategory(cat);
    setPlatform(plat);
    const newCamp = generateCampaignAIDA(cat, plat);
    setCampaign(newCamp);
    setCustomPrice(newCamp.financials.offerPriceYER);
    setCustomCogs(newCamp.financials.cogsYER);
    setCustomBudget(newCamp.financials.campaignBudgetYER);
    setCustomConversions(newCamp.financials.expectedConversions);
  };

  // Dynamic Accounting calculations
  const unitProfit = Math.max(0, customPrice - customCogs);
  const grossMarginPercent = customPrice > 0 ? ((unitProfit / customPrice) * 100).toFixed(1) : '0';
  const totalRevenue = customPrice * customConversions;
  const totalCogs = customCogs * customConversions;
  const netProfit = totalRevenue - totalCogs - customBudget;
  const roiPercent = customBudget > 0 ? ((netProfit / customBudget) * 100).toFixed(0) : '0';
  const breakEvenCustomers = unitProfit > 0 ? Math.ceil(customBudget / unitProfit) : 0;

  const handleCopyPost = () => {
    navigator.clipboard.writeText(campaign.postCopy);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleCopyJson = () => {
    const jsonOutput = {
      campaign_id: campaign.id,
      title: campaign.title,
      platform: campaign.platform,
      category: campaign.category,
      aida_model: campaign.aida,
      accounting_metrics: {
        currency: 'YER (ريال يمني)',
        unit_price: customPrice,
        unit_cogs: customCogs,
        gross_margin_percent: `${grossMarginPercent}%`,
        ad_budget: customBudget,
        break_even_leads: breakEvenCustomers,
        expected_conversions: customConversions,
        projected_net_profit: netProfit,
        roi_percentage: `${roiPercent}%`
      },
      post_text: campaign.postCopy,
      hashtags: campaign.hashtags,
      center_location: 'صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون',
      phone_contact: '733367588',
      whatsapp_contact: '770375650'
    };
    navigator.clipboard.writeText(JSON.stringify(jsonOutput, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          الوكيل الذكي للتسويق المتكامل · تحت إشراف المبرزي (المدير والمحاسب المالي العام)
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
              صانع حملات AIDA والتحليل المحاسبي للعائد المالي (ROI)
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              توليد محتوى تسويقي متخصص لمنتجات: <strong>العدسات ضد الليزر، ضد الكسر، اللاصقة، الشمسية، وسماعات ReSound</strong> مع استغلال ميزة الموقع بشارع الزبيري جوار مستشفى نور اليمن للعيون.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('visual')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeView === 'visual'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>معاينة الحملة والعائد</span>
            </button>
            <button
              onClick={() => setActiveView('json')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeView === 'json'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Code className="w-4 h-4" />
              <span>مخرجات JSON للمطورين</span>
            </button>
          </div>
        </div>
      </div>

      {/* Control Panel: 6 Category Options + Platforms */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* Category Selector */}
        <div className="md:col-span-8 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2.5">
            اختر منتج الحملة التسويقية:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            
            <button
              onClick={() => handleGenerate('optics_laser_proof', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'optics_laser_proof'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-teal-300">⚡ ضد الليزر والشاشات</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                فلترة 99% من الضوء الأزرق وحرارة الليزر للمبرمجين والمكاتب.
              </p>
            </button>

            <button
              onClick={() => handleGenerate('optics_shatter_proof', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'optics_shatter_proof'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-amber-300">🛡️ ضد الكسر والصدمات</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                بوليكاربونات للأطفال والرياضيين مع ضمان استبدال.
              </p>
            </button>

            <button
              onClick={() => handleGenerate('contact_lenses', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'contact_lenses'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-rose-300">👁️ عدسات لاصقة مع محلول</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                تجميلية وطبية مسامية ومحلول تعقيم إيطالي كبير مجاناً.
              </p>
            </button>

            <button
              onClick={() => handleGenerate('sunglasses', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'sunglasses'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-emerald-300">🕶️ شمسية Polarized</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                حجب كامل لوهج الطرق في شوارع صنعاء وحماية UV400.
              </p>
            </button>

            <button
              onClick={() => handleGenerate('audiology_humanitarian', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'audiology_humanitarian'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-indigo-300">🦻 سماعات ReSound المخفية</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                بر الوالدين وصوت طبيعي نقي وتخطيط سمعي كمبيوتري مجاني.
              </p>
            </button>

            <button
              onClick={() => handleGenerate('dual', platform)}
              className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                category === 'dual'
                  ? 'bg-teal-500/10 border-teal-500 text-white shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-xs text-teal-300">👑 باقة المبرزي الملكية</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">
                نظارة ضد الليزر + فحص نظر وسمع شامل (أعلى قيمة مضافة).
              </p>
            </button>

          </div>
        </div>

        {/* Platform Selector */}
        <div className="md:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2.5">
            المنصة المستهدفة للنشر:
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleGenerate(category, 'facebook')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                platform === 'facebook'
                  ? 'bg-teal-500/20 border-teal-500 text-white font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span className="text-xs block">Facebook</span>
              <span className="text-[10px] text-slate-500">منشور مفصل</span>
            </button>

            <button
              onClick={() => handleGenerate(category, 'whatsapp_status')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                platform === 'whatsapp_status'
                  ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span className="text-xs block">WhatsApp</span>
              <span className="text-[10px] text-slate-500">حالة 770375650</span>
            </button>

            <button
              onClick={() => handleGenerate(category, 'instagram')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                platform === 'instagram'
                  ? 'bg-rose-500/20 border-rose-500 text-white font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span className="text-xs block">Instagram</span>
              <span className="text-[10px] text-slate-500">ريلز / بوست</span>
            </button>
          </div>
        </div>

      </div>

      {activeView === 'visual' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: AIDA Structure & Post Text */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* AIDA Formula Breakdown Box */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-teal-400" />
                  تحليل هيكل الحملة بأسلوب AIDA
                </h3>
                <span className="text-xs font-mono-numbers px-2.5 py-1 bg-slate-800 text-teal-300 rounded-md border border-slate-700">
                  {campaign.targetProduct}
                </span>
              </div>

              <div className="space-y-4">
                
                {/* Attention */}
                <div className="p-3.5 bg-slate-950/70 border-r-4 border-r-rose-500 border border-slate-800/80 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-5 h-5 rounded-md bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center justify-center">A</span>
                    <span className="text-xs font-bold text-rose-300">جذب الانتباه (Attention)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {campaign.aida.attention}
                  </p>
                </div>

                {/* Interest */}
                <div className="p-3.5 bg-slate-950/70 border-r-4 border-r-amber-500 border border-slate-800/80 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-5 h-5 rounded-md bg-amber-500/20 text-amber-400 font-bold text-xs flex items-center justify-center">I</span>
                    <span className="text-xs font-bold text-amber-300">إثارة الاهتمام (Interest)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {campaign.aida.interest}
                  </p>
                </div>

                {/* Desire */}
                <div className="p-3.5 bg-slate-950/70 border-r-4 border-r-teal-500 border border-slate-800/80 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-5 h-5 rounded-md bg-teal-500/20 text-teal-400 font-bold text-xs flex items-center justify-center">D</span>
                    <span className="text-xs font-bold text-teal-300">خلق الرغبة (Desire)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {campaign.aida.desire}
                  </p>
                </div>

                {/* Action */}
                <div className="p-3.5 bg-slate-950/70 border-r-4 border-r-emerald-500 border border-slate-800/80 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center">A</span>
                    <span className="text-xs font-bold text-emerald-300">الدعوة للإجراء (Action) - شارع الزبيري</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {campaign.aida.action}
                  </p>
                </div>

              </div>
            </div>

            {/* Ready to Publish Post Copy */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-emerald-400" />
                  نص المنشور الجاهز للنشر المباشر ({platform})
                </h3>
                <button
                  onClick={handleCopyPost}
                  className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  {copiedText ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم النسخ!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ النص</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs sm:text-[13px] text-slate-200 leading-relaxed whitespace-pre-line">
                {campaign.postCopy}
              </div>

              {/* Hashtags */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {campaign.hashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] text-teal-400 bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-900/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Accounting & ROI Engine */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4 border-b border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    حاسبة العائد المالي وهامش الأمان المحاسبي
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    نمذجة أرباح الحملة بالريال اليمني لضمان عدم تآكل هامش الربح
                  </p>
                </div>
              </div>

              {/* Sliders / Inputs */}
              <div className="space-y-4 text-xs mb-6">
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>سعر العرض للعميل (سعر البيع):</span>
                    <span className="font-mono-numbers text-teal-300 font-bold">
                      {customPrice.toLocaleString('en-US')} ريال يمني
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5000"
                    max="250000"
                    step="1000"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(Number(e.target.value))}
                    className="w-full accent-teal-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>تكلفة البضاعة المباشرة (COGS):</span>
                    <span className="font-mono-numbers text-slate-400">
                      {customCogs.toLocaleString('en-US')} ريال يمني
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2000"
                    max="150000"
                    step="1000"
                    value={customCogs}
                    onChange={(e) => setCustomCogs(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>ميزانية إعلانات الحملة (Ad Spend):</span>
                    <span className="font-mono-numbers text-amber-300 font-bold">
                      {customBudget.toLocaleString('en-US')} ريال يمني
                    </span>
                  </div>
                  <input
                    type="range"
                    min="3000"
                    max="60000"
                    step="1000"
                    value={customBudget}
                    onChange={(e) => setCustomBudget(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>العملاء المتوقع إتمام الشراء منهم:</span>
                    <span className="font-mono-numbers text-emerald-400 font-bold">
                      {customConversions} عملاء
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    step="1"
                    value={customConversions}
                    onChange={(e) => setCustomConversions(Number(e.target.value))}
                    className="w-full accent-teal-400"
                  />
                </div>
              </div>

              {/* Financial Metrics Cards */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block mb-1">نسبة هامش الربح الإجمالي</span>
                  <span className="text-xl font-bold font-mono-numbers text-emerald-400">
                    {grossMarginPercent}%
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    ربح {unitProfit.toLocaleString()} ريال / قطعة
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block mb-1">نقطة التعادل (Break-Even)</span>
                  <span className="text-xl font-bold font-mono-numbers text-teal-300">
                    {breakEvenCustomers} {breakEvenCustomers === 1 ? 'عميل' : 'عملاء'}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    لتغطية مصاريف الإعلان بالكامل
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block mb-1">صافي الربح المتوقع</span>
                  <span className="text-xl font-bold font-mono-numbers text-white">
                    {netProfit.toLocaleString()} <span className="text-xs font-sans text-slate-400">ريال</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 block mt-0.5">
                    بعد خصم الإعلانات والتكلفة
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block mb-1">مضاعف العائد (ROI)</span>
                  <span className="text-xl font-bold font-mono-numbers text-amber-400">
                    {roiPercent}%
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    عائد على كل ريال إعلاني
                  </span>
                </div>
              </div>

              {/* Location Badge */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl text-xs space-y-1.5 text-slate-300">
                <div className="flex items-center gap-1.5 text-teal-400 font-bold">
                  <MapPin className="w-4 h-4" />
                  <span>توجيه الزبائن لنقطة البيع الرئيسية:</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون
                </p>
                <div className="flex items-center gap-3 pt-1 text-[11px] font-mono-numbers text-emerald-400">
                  <span>هاتف: 733367588</span>
                  <span>واتس: 770375650</span>
                </div>
              </div>

            </div>

          </div>

        </div>
      ) : (
        /* JSON View for React Developers */
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Code className="w-5 h-5 text-teal-400" />
                هيكل بيانات الحملة البرمجي (JSON Data Structure)
              </h3>
              <p className="text-xs text-slate-400">
                جاهز للنسخ والاستخدام المباشر داخل مصفوفات وتطبيقات React / Next.js
              </p>
            </div>
            <button
              onClick={handleCopyJson}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-sm"
            >
              {copiedJson ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>تم نسخ الـ JSON!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>نسخ كود JSON</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-mono-numbers text-teal-300 overflow-x-auto leading-relaxed max-h-[500px]">
            {JSON.stringify(
              {
                campaign_id: campaign.id,
                title: campaign.title,
                target_product: campaign.targetProduct,
                platform: campaign.platform,
                category: campaign.category,
                aida_framework: campaign.aida,
                financial_model: {
                  currency: 'YER',
                  offer_price: customPrice,
                  cogs: customCogs,
                  gross_margin: `${grossMarginPercent}%`,
                  ad_budget: customBudget,
                  expected_units: customConversions,
                  net_profit: netProfit,
                  roi_multiplier: `${(Number(roiPercent) / 100).toFixed(1)}x`
                },
                content: {
                  post_copy: campaign.postCopy,
                  hashtags: campaign.hashtags,
                  cta_whatsapp_url: campaign.callToActionUrl
                },
                center_metadata: {
                  center_name: 'مركز المبرزي للبصريات والسمعيات',
                  address: 'صنعاء - شارع الزبيري - جوار مستشفى نور اليمن للعيون',
                  phone: '733367588',
                  whatsapp: '770375650'
                }
              },
              null,
              2
            )}
          </pre>
        </div>
      )}

    </div>
  );
};
