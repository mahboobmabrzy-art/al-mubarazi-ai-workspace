import React, { useEffect } from 'react';
import { Smartphone, Download, CheckCircle2, X, ShieldCheck, Zap } from 'lucide-react';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstall: () => Promise<boolean>;
  isInstallable: boolean;
  isInstalled: boolean;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  onInstall,
  isInstallable,
  isInstalled
}) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border border-sky-500/30 rounded-3xl p-5 shadow-2xl relative overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Prominent Close Button (×) */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-white text-base">تثبيت التطبيق على أندرويد</h3>
              <p className="text-xs text-slate-400">PWA & Mobile Android App</p>
            </div>
          </div>

          {/* Explicit prominent close button (×) */}
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            title="إغلاق النافذة والعودة"
            className="modal-close-button"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3.5 mb-5 text-sm">
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 font-bold text-xs">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>مزايا التطبيق المستقل على شاشة هاتفك:</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              <li>أيقونة مستقلة سريعة في شاشة الهاتف الرئيسية.</li>
              <li>العمل المستمر عند انقطاع الإنترنت (Offline Caching).</li>
              <li>طباعة فورية للفواتير وسندات القبض ومشاركة الواتساب السريعة.</li>
              <li>واجهة مخصصة للهواتف الذكية تمنع الإزاحة الأفقية.</li>
            </ul>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-slate-400 bg-sky-950/30 p-2.5 rounded-xl border border-sky-900/40">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>نظام آمن ومحمي 100%، متوافق مع متصفحات كروم وسامسونج إنترنت على جميع أجهزة أندرويد.</span>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          {isInstalled ? (
            <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center font-bold text-xs flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>التطبيق مثبت بالفعل على جهازك!</span>
            </div>
          ) : isInstallable ? (
            <button
              onClick={async () => {
                const ok = await onInstall();
                if (ok) onClose();
              }}
              className="w-full py-3 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-bold rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-sky-600/30 cursor-pointer active:scale-98"
            >
              <Download className="w-4 h-4" />
              <span>تثبيت الآن على الهاتف</span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-slate-300 text-xs space-y-1">
              <p className="font-semibold text-white">طريقة التثبيت اليدوي من المتصفح:</p>
              <p>اضغط على قائمة خيارات المتصفح (⋮ في أعلى أو أسفل الشاشة) ثم اختر <strong>"إضافة إلى الشاشة الرئيسية" (Add to Home screen)</strong>.</p>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 text-xs text-slate-400 hover:text-white transition rounded-xl font-medium cursor-pointer"
          >
            إغلاق ومتابعة استخدام الويب
          </button>
        </div>
      </div>
    </div>
  );
};
