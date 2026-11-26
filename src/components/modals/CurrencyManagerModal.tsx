import React, { useState } from 'react';
import {
  Coins,
  X,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Save,
  Calculator,
  ArrowRightLeft,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { NumericInput } from '../ui/NumericInput';
import { CurrencyConfig, CurrencyCode } from '../../types';

interface CurrencyManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencyConfigs: CurrencyConfig[];
  activeCurrency: CurrencyCode;
  onUpdateCurrencies: (configs: CurrencyConfig[]) => void;
  onSelectActiveCurrency: (code: CurrencyCode) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const CurrencyManagerModal: React.FC<CurrencyManagerModalProps> = ({
  isOpen,
  onClose,
  currencyConfigs,
  activeCurrency,
  onUpdateCurrencies,
  onSelectActiveCurrency,
  onShowToast
}) => {
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(() => {
    const map: Record<CurrencyCode, number> = {
      YER: 1,
      SAR: 140,
      USD: 535
    };
    currencyConfigs.forEach((c) => {
      map[c.code] = c.rateToYER;
    });
    return map;
  });
  const [draftActiveCurrency, setDraftActiveCurrency] = useState<CurrencyCode>(activeCurrency);

  // Sync draft when modal opens cleanly
  React.useEffect(() => {
    if (isOpen) {
      const map: Record<CurrencyCode, number> = { YER: 1, SAR: 140, USD: 535 };
      currencyConfigs.forEach((c) => {
        map[c.code] = c.rateToYER;
      });
      setRates(map);
      setDraftActiveCurrency(activeCurrency);
    }
  }, [isOpen, currencyConfigs, activeCurrency]);

  // Calculator State
  const [calcAmount, setCalcAmount] = useState<number>(100000); // 100,000 YER default
  const [calcSourceCurrency, setCalcSourceCurrency] = useState<CurrencyCode>('YER');

  if (!isOpen) return null;

  const isDirty =
    draftActiveCurrency !== activeCurrency ||
    currencyConfigs.some((c) => c.code !== 'YER' && Math.abs((rates[c.code] || c.rateToYER) - c.rateToYER) > 0.0001);

  const handleRateChange = (code: CurrencyCode, newRate: number) => {
    if (code === 'YER') return; // Base currency always 1
    setRates((prev) => ({
      ...prev,
      [code]: Math.max(0.001, newRate)
    }));
  };

  const handleSaveAllRates = () => {
    const updated: CurrencyConfig[] = currencyConfigs.map((c) => ({
      ...c,
      rateToYER: c.code === 'YER' ? 1 : rates[c.code] || c.rateToYER,
      updatedAt: new Date().toISOString().slice(0, 10)
    }));

    onUpdateCurrencies(updated);
    if (draftActiveCurrency !== activeCurrency) {
      onSelectActiveCurrency(draftActiveCurrency);
    }
    onShowToast('تم الحفظ بنجاح', 'success');
  };

  // Live conversion calculator logic
  const calculateConverted = (targetCode: CurrencyCode) => {
    const sourceRate = rates[calcSourceCurrency] || 1;
    const targetRate = rates[targetCode] || 1;
    // Amount in YER = calcAmount * sourceRate
    const amountInYER = calcSourceCurrency === 'YER' ? calcAmount : calcAmount * sourceRate;
    // Convert from YER to target:
    const converted = targetCode === 'YER' ? amountInYER : amountInYER / targetRate;
    return converted;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إدارة العملات المتعددة وأسعار الصرف"
      subtitle="صنعاء - تعديل لحظي لأسعار الصرف وتحويل مباشر للفواتير"
      icon={<Coins className="w-4 h-4" />}
      size="lg"
      hasUnsavedChanges={isDirty}
      unsavedMessage="يوجد تعديلات غير محفوظة في أسعار الصرف أو العملة المعروضة. هل تريد الخروج دون حفظ؟"
    >
      <div className="space-y-6 text-right" dir="rtl">

        {/* Currency Rates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* YER - Base */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                العملة الأساسية
              </span>
              <span className="text-sm font-black text-white">ر.ي (YER)</span>
            </div>
            <div>
              <div className="text-xl font-black text-emerald-400 font-mono">1.00</div>
              <p className="text-[11px] text-slate-400">ريال يمني (أساس كافة القيود المحاسبية)</p>
            </div>
            <button
              type="button"
              onClick={() => setDraftActiveCurrency('YER')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                draftActiveCurrency === 'YER'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {draftActiveCurrency === 'YER' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{draftActiveCurrency === 'YER' ? 'عملة العرض المحددة' : 'اختيار كعملة العرض'}</span>
            </button>
          </div>

          {/* SAR - Saudi Riyal */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                سعر يدوي
              </span>
              <span className="text-sm font-black text-white">ر.س (SAR)</span>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                سعر صرف 1 ر.س بالريال اليمني:
              </label>
              <div className="relative">
                <NumericInput
                  value={rates.SAR}
                  onValueChange={(v) => handleRateChange('SAR', v)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-black text-white font-mono focus:outline-none focus:border-sky-500 transition text-right"
                  min={1}
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">
                  ر.ي
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">المعتاد في صنعاء: ~140 ر.ي</p>
            </div>
            <button
              type="button"
              onClick={() => setDraftActiveCurrency('SAR')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                draftActiveCurrency === 'SAR'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {draftActiveCurrency === 'SAR' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{draftActiveCurrency === 'SAR' ? 'عملة العرض المحددة' : 'اختيار كعملة العرض'}</span>
            </button>
          </div>

          {/* USD - US Dollar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                سعر يدوي
              </span>
              <span className="text-sm font-black text-white">$ (USD)</span>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                سعر صرف 1 دولار بالريال اليمني:
              </label>
              <div className="relative">
                <NumericInput
                  value={rates.USD}
                  onValueChange={(v) => handleRateChange('USD', v)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-black text-white font-mono focus:outline-none focus:border-amber-500 transition text-right"
                  min={1}
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">
                  ر.ي
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">المعتاد في صنعاء: ~535 ر.ي</p>
            </div>
            <button
              type="button"
              onClick={() => setDraftActiveCurrency('USD')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                draftActiveCurrency === 'USD'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {draftActiveCurrency === 'USD' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{draftActiveCurrency === 'USD' ? 'عملة العرض المحددة' : 'اختيار كعملة العرض'}</span>
            </button>
          </div>
        </div>

        {/* Live Currency Converter Tool */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-sky-400" />
              <span>محاسب تحويل العملات الفوري (Live Currency Converter)</span>
            </span>
            <span className="text-[11px] text-slate-500">حساب فوري حسب الأسعار المدخلة</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            {/* Input Amount */}
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">المبلغ المدخل:</label>
              <NumericInput
                value={calcAmount}
                onValueChange={setCalcAmount}
                min={0}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-black text-white font-mono text-right"
              />
            </div>

            {/* Source Currency */}
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">من عملة:</label>
              <select
                value={calcSourceCurrency}
                onChange={(e) => setCalcSourceCurrency(e.target.value as CurrencyCode)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white text-right cursor-pointer"
              >
                <option value="YER">ريال يمني (ر.ي)</option>
                <option value="SAR">ريال سعودي (ر.س)</option>
                <option value="USD">دولار أمريكي ($)</option>
              </select>
            </div>

            {/* Results Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs space-y-1">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>المعادل باليمني:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {Math.round(calculateConverted('YER')).toLocaleString()} ر.ي
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>المعادل بالسعودي:</span>
                <span className="font-mono font-bold text-sky-400">
                  {calculateConverted('SAR').toFixed(2)} ر.س
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>المعادل بالدولار:</span>
                <span className="font-mono font-bold text-amber-400">
                  ${calculateConverted('USD').toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <span className="text-[11px] font-bold text-amber-300">
            {isDirty ? '⚠️ يوجد تغييرات بانتظار الحفظ' : '✅ كافة الإعدادات محفوظة'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAllRates}
              className="px-5 py-2.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ التغييرات</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
