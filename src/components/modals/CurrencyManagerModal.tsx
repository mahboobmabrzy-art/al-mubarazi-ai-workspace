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

  // Calculator State
  const [calcAmount, setCalcAmount] = useState<number>(100000); // 100,000 YER default
  const [calcSourceCurrency, setCalcSourceCurrency] = useState<CurrencyCode>('YER');

  if (!isOpen) return null;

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
    onShowToast('تم تحديث أسعار الصرف بنجاح وحفظها في النظام', 'success');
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
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="p-4 sm:p-6 space-y-6 text-right select-none" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>إدارة العملات المتعددة وأسعار الصرف</span>
                <span className="text-xs font-normal text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  صنعاء - سوق الصرف
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                تعديل يدوي لحظي لأسعار صرف الريال السعودي والدولار مع تحويل مباشر للفواتير والمبيعات
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
            >
              ← رجوع
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer active:scale-95"
              aria-label="إغلاق"
              title="إغلاق (×)"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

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
              onClick={() => onSelectActiveCurrency('YER')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeCurrency === 'YER'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {activeCurrency === 'YER' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{activeCurrency === 'YER' ? 'العملة المعروضة حالياً' : 'تفعيل كعملة العرض'}</span>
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
                <input
                  type="number"
                  value={rates.SAR}
                  onChange={(e) => handleRateChange('SAR', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-black text-white font-mono focus:outline-none focus:border-sky-500 transition text-right"
                  step="0.5"
                  min="1"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">
                  ر.ي
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">المعتاد في صنعاء: ~140 ر.ي</p>
            </div>
            <button
              onClick={() => onSelectActiveCurrency('SAR')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeCurrency === 'SAR'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {activeCurrency === 'SAR' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{activeCurrency === 'SAR' ? 'العملة المعروضة حالياً' : 'تفعيل كعملة العرض'}</span>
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
                <input
                  type="number"
                  value={rates.USD}
                  onChange={(e) => handleRateChange('USD', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-black text-white font-mono focus:outline-none focus:border-amber-500 transition text-right"
                  step="1"
                  min="1"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">
                  ر.ي
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">المعتاد في صنعاء: ~535 ر.ي</p>
            </div>
            <button
              onClick={() => onSelectActiveCurrency('USD')}
              className={`w-full py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeCurrency === 'USD'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {activeCurrency === 'USD' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>{activeCurrency === 'USD' ? 'العملة المعروضة حالياً' : 'تفعيل كعملة العرض'}</span>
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
              <input
                type="number"
                value={calcAmount}
                onChange={(e) => setCalcAmount(parseFloat(e.target.value) || 0)}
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
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
          >
            إلغاء
          </button>
          <button
            onClick={() => {
              handleSaveAllRates();
              onClose();
            }}
            className="px-5 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>حفظ وتثبيت أسعار الصرف</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
