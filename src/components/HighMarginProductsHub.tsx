import React, { useState } from 'react';
import { AL_MUBARAZI_KNOWLEDGE } from '../services/aiService';
import { HighMarginProduct, SystemUserRole } from '../types';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  Eye,
  Sun,
  Ear,
  TrendingUp,
  DollarSign,
  Award,
  Zap,
  CheckCircle2,
  PackagePlus,
  HelpCircle,
  Share2,
  Copy,
  Check,
  Lock
} from 'lucide-react';

interface HighMarginProductsHubProps {
  currentUserType?: SystemUserRole;
}

export const HighMarginProductsHub: React.FC<HighMarginProductsHubProps> = ({
  currentUserType = 'almubarazi_admin'
}) => {
  const isAlmubarazi = currentUserType === 'almubarazi_admin';
  const [selectedProduct, setSelectedProduct] = useState<HighMarginProduct>(
    AL_MUBARAZI_KNOWLEDGE.productsCatalog[0]
  );
  const [dailySalesTarget, setDailySalesTarget] = useState<number>(5);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const profitPerUnit = selectedProduct.sellingPriceYER - selectedProduct.costPriceYER;
  const monthlyProfitEstimate = profitPerUnit * dailySalesTarget * 26; // 26 working days per month

  const handleCopyPitch = () => {
    navigator.clipboard.writeText(
      `ميزة ${selectedProduct.name}:\n${selectedProduct.sellingPitch}\n\nالعرض الموصى به: ${selectedProduct.bundleSuggestion}\nالضمان: ${selectedProduct.warranty}\nالفرع: مركز المبرزي للبصريات - صنعاء شارع الزبيري جوار مستشفى نور اليمن للعيون (تلفون: 733367588 / واتساب: 770375650)`
    );
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2000);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          دليل الربحية العالية والمنتجات الأسهل والأكثر مبيعاً في عالم البصريات
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
              كتالوج منتجات البصريات الأكثر ربحاً واستراتيجيات البيع السريع
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              دليل عملي للمبرزي لتحقيق أقصى عائد مالي (ROI) من العدسات ضد الليزر، ضد الكسر، اللاصقة، الشمسية، وسماعات ReSound مع استغلال الموقع الملاصق لمستشفى نور اليمن للعيون.
            </p>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-sans">متوسط هامش الربح الإجمالي</span>
              <span className="text-lg font-bold font-mono-numbers text-emerald-400">
                63.2% صافي هامش
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 High-Margin Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {AL_MUBARAZI_KNOWLEDGE.productsCatalog.map((prod) => {
          const isSelected = selectedProduct.id === prod.id;
          const unitProfit = prod.sellingPriceYER - prod.costPriceYER;
          return (
            <button
              key={prod.id}
              onClick={() => setSelectedProduct(prod)}
              className={`p-4 rounded-3xl border text-right transition-all flex flex-col justify-between ${
                isSelected
                  ? 'bg-gradient-to-b from-teal-950/60 to-slate-900 border-teal-500 shadow-lg shadow-teal-950/40 ring-1 ring-teal-500'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    prod.category === 'ضد الليزر والشاشات' ? 'bg-indigo-950 text-indigo-300 border border-indigo-800' :
                    prod.category === 'ضد الكسر والصدمات' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                    prod.category === 'عدسات لاصقة' ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                    prod.category === 'نظارات شمسية' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                    'bg-teal-950 text-teal-300 border border-teal-800'
                  }`}>
                    {prod.category}
                  </span>
                  {isAlmubarazi ? (
                    <span className="text-xs font-mono-numbers text-emerald-400 font-bold">
                      +{prod.profitMarginPercent}% ربح
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono-numbers text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5 text-teal-400" />
                      <span>صنف معتمد</span>
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-xs text-white line-clamp-2 mb-2 leading-relaxed">
                  {prod.name}
                </h3>
              </div>

              <div className="pt-3 border-t border-slate-800/80 space-y-1 text-[11px] font-mono-numbers">
                <div className="flex justify-between text-slate-400">
                  <span className="font-sans">سعر البيع للزبون:</span>
                  <span className="text-white font-bold">{prod.sellingPriceYER.toLocaleString()} ريال</span>
                </div>
                {isAlmubarazi ? (
                  <div className="flex justify-between text-emerald-400 font-bold">
                    <span className="font-sans">الربح للقطعة:</span>
                    <span>+{unitProfit.toLocaleString()} ريال</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-teal-300">
                    <span className="font-sans">الضمان المعتمد:</span>
                    <span className="font-semibold">{prod.warranty}</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Product In-Depth Profit & Selling Strategy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left: Product Deep Dive & Sales Pitch */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs text-teal-400 font-semibold">{selectedProduct.category}</span>
              <h2 className="text-xl font-display font-bold text-white tracking-tight mt-0.5">
                {selectedProduct.name}
              </h2>
            </div>
            <button
              onClick={handleCopyPitch}
              className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              {copiedPitch ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>تم نسخ أسلوب الإقناع!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ أسلوب الإقناع للبائع</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {selectedProduct.description}
          </p>

          {/* Sales Arguments Box for Staff */}
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-teal-300 text-xs font-bold">
              <Zap className="w-4 h-4 text-teal-400" />
              <span>جملة الإقناع السحرية للبائع (Selling Pitch):</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
              "{selectedProduct.sellingPitch}"
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <span className="text-slate-400 block text-[11px] mb-0.5">الجمهور المستهدف:</span>
                <span className="text-white font-medium">{selectedProduct.targetAudience}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px] mb-0.5">الضمان المعتمد:</span>
                <span className="text-emerald-400 font-semibold">{selectedProduct.warranty}</span>
              </div>
            </div>
          </div>

          {/* Bundle / Upsell Strategy */}
          <div className="p-4 bg-emerald-950/30 border border-emerald-800/60 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <PackagePlus className="w-4 h-4 text-emerald-400" />
              <span>اقتراح الحزمة الذكية (Bundle Upsell) لزيادة المبيعات:</span>
            </div>
            <p className="text-xs text-emerald-200/90 leading-relaxed">
              {selectedProduct.bundleSuggestion}
            </p>
          </div>
        </div>

        {/* Right: Profit Engine (Visible for Admin) or Security Shield (for Sales Staff) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
          {isAlmubarazi ? (
            <>
              <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    حاسبة الأرباح الشهرية التقديرية
                  </h3>
                  <p className="text-xs text-slate-400">
                    حساب صافي الأرباح المحققة من هذا الصنف شهرياً
                  </p>
                </div>
              </div>

              {/* Unit Cost Breakdown */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono-numbers">
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">سعر التكلفة (الجملة)</span>
                  <span className="font-bold text-slate-300 text-sm">
                    {selectedProduct.costPriceYER.toLocaleString()} ريال
                  </span>
                </div>
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">سعر البيع المقترح</span>
                  <span className="font-bold text-white text-sm">
                    {selectedProduct.sellingPriceYER.toLocaleString()} ريال
                  </span>
                </div>
                <div className="p-3 bg-slate-950 rounded-2xl border border-teal-800 bg-teal-950/20">
                  <span className="text-[10px] text-teal-300 block font-sans">الربح الصافي للقطعة</span>
                  <span className="font-bold text-emerald-400 text-sm">
                    +{profitPerUnit.toLocaleString()} ريال
                  </span>
                </div>
              </div>

              {/* Daily Sales Slider */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>المبيعات اليومية المستهدفة (عدد القطع في فروع صنعاء):</span>
                  <span className="font-mono-numbers text-teal-300 font-bold">
                    {dailySalesTarget} {dailySalesTarget === 1 ? 'قطعة' : 'قطع'} يومياً
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="1"
                  value={dailySalesTarget}
                  onChange={(e) => setDailySalesTarget(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </div>

              {/* Projected Monthly Profit Box */}
              <div className="p-4 bg-gradient-to-tr from-emerald-950/60 to-slate-950 border border-emerald-500/60 rounded-2xl space-y-2">
                <span className="text-[11px] text-emerald-300 font-semibold block">
                  💰 العائد الشهري الصافي المتوقع (26 يوم عمل):
                </span>
                <div className="text-3xl font-bold font-mono-numbers text-white flex items-baseline gap-2">
                  <span>{monthlyProfitEstimate.toLocaleString()}</span>
                  <span className="text-xs font-sans text-emerald-400">ريال يمني صافي ربح</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  تحقيق هذا الهدف يعتمد على تجهيز حزم العروض (Bundling) وعرض عينات فحص العدسات ضد الليزر والكسر أمام الزبائن في الفرع الرئيسي بشارع الزبيري.
                </p>
              </div>
            </>
          ) : (
            <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white mb-1">
                  أرقام وهوامش الأرباح وتكاليف التوريد مشفرة ومحمية
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                  وفق بروتوكول الأمان وسرية البيانات لمركز المبرزي للبصريات، تتاح لك أسعار البيع والضمان وأساليب الإقناع، بينما تظل تكاليف الجملة وهوامش الربح محصورة بالمبرزي.
                </p>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs text-teal-300 font-mono-numbers">
                سعر البيع المعتمد للزبون: <strong className="text-white">{selectedProduct.sellingPriceYER.toLocaleString()} ريال</strong>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* 4 Golden Rules to Profit from Optics in Sana'a */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-teal-400" />
          أسرار واستراتيجيات الربح الذكي في عالم البصريات (خاص لمركز المبرزي)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
            <span className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-400 font-bold flex items-center justify-center text-xs">
              1
            </span>
            <span className="font-bold text-white block">استغلال الموقع (مستشفى نور اليمن)</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              استقبال مراجعي المستشفى وتوفير العدسات الطبية المتخصصة (ضد الكسر، عدسات الانحراف، وحماية ما بعد العمليات) بجودة فورية وسعر منافس.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
            <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs">
              2
            </span>
            <span className="font-bold text-white block">العرض التوضيحي بالليزر (Live Demo)</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              استخدام قلم ليزر أزرق في المركز لتسليط الضوء على العدسة العادية ثم عدسة Blue-Cut أمام الزبون؛ إثبات الحماية بالعين يرفع نسبة الإغلاق إلى 90%!
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
            <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-xs">
              3
            </span>
            <span className="font-bold text-white block">تكرار مبيعات العدسات اللاصقة</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              العدسات اللاصقة والمحاليل تمتاز بسرعة الدوران؛ كل زبونة تعود لشراء المحلول والعدسات كل شهرين إلى 4 أشهر، مما يولد تدفقاً نقدياً مستمراً.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5">
            <span className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center text-xs">
              4
            </span>
            <span className="font-bold text-white block">سماعات ReSound ذات العائد الضخم</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              بيع سماعة واحدة من ReSound يحقق ربحاً صافياً يعادل بيع 15 نظارة طبية، لذا يُعد قسم السمعيات الركيزة الكبرى لنمو رأس المال.
            </p>
          </div>

        </div>
      </div>

    </div>
  );
};
