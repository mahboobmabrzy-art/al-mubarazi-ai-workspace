import React, { useEffect } from 'react';
import { Smartphone, Download, CheckCircle2, X, ShieldCheck, Zap, Share2 } from 'lucide-react';
import { CenterInfo } from '../types';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstall: () => Promise<boolean>;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS?: boolean;
  center?: CenterInfo;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  onInstall,
  isInstallable,
  isInstalled,
  isIOS = false,
  center
}) => {
  const brandFull = center?.name || 'المبرزي للبصريات والسمعيات';
  const brandShort = center?.shortName || center?.name || 'المبرزي للبصريات';
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      style={{ touchAction: 'pan-y' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border border-sky-500/30 rounded-3xl shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Top Bar with (← رجوع) & (×) */}
        <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="رجوع"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer shrink-0 active:scale-95"
            >
              <span>← رجوع</span>
            </button>
            <div className="w-8 h-8 rounded-xl overflow-hidden border border-sky-500/40 shrink-0 bg-slate-950">
              <img
                src="/src/assets/images/sada_optics_logo_1794865816235.jpg"
                alt={brandFull}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-white text-xs sm:text-sm truncate">تثبيت تطبيق {brandShort} على الهاتف</h3>
              <p className="text-[10px] text-slate-400 truncate">تطبيق ويب متقدم (PWA)</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            title="إغلاق النافذة والعودة"
            className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 sm:p-5 space-y-4"
          style={{ touchAction: 'pan-y pinch-zoom', WebkitOverflowScrolling: 'touch' }}
        >
          {/* App Identity Preview */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <img
              src="/pwa-192x192.png"
              alt={`أيقونة تطبيق ${brandShort}`}
              className="w-12 h-12 rounded-2xl border border-sky-500/40 shadow-md shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <p className="font-black text-white text-sm truncate">{brandFull}</p>
              <p className="text-[11px] text-sky-300 font-semibold">تثبيت مباشر مثل تطبيقات المتجر</p>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-xs">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>مزايا التطبيق المستقل على شاشة هاتفك:</span>
              </div>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
                <li>أيقونة مستقلة سريعة في شاشة الهاتف الرئيسية (بدون شريط متصفح).</li>
                <li>العمل المستمر عند ضعف أو انقطاع الإنترنت (Offline Caching).</li>
                <li>طباعة فورية للفواتير وسندات القبض والصرف ومشاركة الواتساب.</li>
                <li>سحب أفقي وعمودي مرن متوافق تماماً مع شاشات الهواتف الذكية.</li>
              </ul>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-slate-400 bg-sky-950/30 p-2.5 rounded-xl border border-sky-900/40">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>نظام آمن ومحمي 100%، متوافق مع متصفحات Chrome وSafari وSamsung Internet.</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            {isInstalled ? (
              <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center font-bold text-xs flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>التطبيق مثبت ويعمل بوضع التطبيق المستقل!</span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={async () => {
                  const ok = await onInstall();
                  if (ok) onClose();
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-sky-600/30 cursor-pointer active:scale-98"
              >
                <Download className="w-4 h-4" />
                <span>📲 تثبيت التطبيق الآن على الشاشة الرئيسية</span>
              </button>
            ) : isIOS ? (
              <div className="p-3.5 rounded-2xl bg-sky-950/50 border border-sky-500/30 text-slate-200 text-xs space-y-2">
                <p className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Share2 className="w-4 h-4" />
                  <span>التثبيت على أجهزة iPhone / iPad (Safari):</span>
                </p>
                <ol className="list-decimal list-inside space-y-1 text-slate-300">
                  <li>اضغط على زر <strong>المشاركة (Share)</strong> في شريط Safari السفلي.</li>
                  <li>مرر للأسفل واختر <strong>"إضافة إلى الشاشة الرئيسية" (Add to Home Screen)</strong>.</li>
                  <li>اضغط <strong>"إضافة" (Add)</strong> لتثبيت أيقونة {brandShort}.</li>
                </ol>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-slate-300 text-xs space-y-1.5">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-sky-400" />
                  <span>طريقة التثبيت من متصفح أندرويد (Chrome):</span>
                </p>
                <p>اضغط على قائمة خيارات المتصفح (<strong>⋮</strong> في أعلى الزاوية) ثم اختر <strong>"تثبيت التطبيق"</strong> أو <strong>"إضافة إلى الشاشة الرئيسية"</strong>.</p>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-xs text-slate-400 hover:text-white transition rounded-xl font-medium cursor-pointer"
            >
              إغلاق ومتابعة استخدام النظام
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
