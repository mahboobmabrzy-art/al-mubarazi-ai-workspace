import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  X,
  AlertTriangle,
  KeyRound,
  CheckCircle2,
  Delete
} from 'lucide-react';
import { securityService } from '../../services/securityService';

interface SupervisorPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
  actionLabel?: string;
}

export const SupervisorPinModal: React.FC<SupervisorPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'التحقق من رمز أمان المشرف / المدير المالي',
  description = 'هذا الإجراء يتطلب التحقق من صلاحيات الإدارة العليا لمنع التلاعب وحفظ الأمانة المالية.',
  actionLabel = 'تأكيد الصلاحية'
}) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [changeSuccess, setChangeSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setErrorMsg('');
      setIsChangingPin(false);
      setNewPin('');
      setConfirmNewPin('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key) && pin.length < 6) {
        setPin((prev) => prev + e.key);
        setErrorMsg('');
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setErrorMsg('');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitPin();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pin]);

  if (!isOpen) return null;

  const handleSubmitPin = () => {
    if (pin.length < 4) {
      setErrorMsg('الرجاء إدخال رمز الأمان المكون من 4 أرقام على الأقل');
      return;
    }

    if (securityService.verifyPin(pin)) {
      onSuccess();
      onClose();
    } else {
      setAttempts((a) => a + 1);
      setErrorMsg('رمز الأمان غير صحيح! يرجى التأكد والمحاولة مجدداً');
      setPin('');
    }
  };

  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityService.verifyPin(pin)) {
      setErrorMsg('رمز الأمان الحالي غير صحيح');
      return;
    }
    if (newPin.length < 4) {
      setErrorMsg('رمز الأمان الجديد يجب أن يتكون من 4 أرقام على الأقل');
      return;
    }
    if (newPin !== confirmNewPin) {
      setErrorMsg('رمز الأمان الجديد غير متطابق');
      return;
    }

    const res = securityService.setSupervisorPin(pin, newPin);
    if (res.success) {
      setChangeSuccess(true);
      setTimeout(() => {
        setChangeSuccess(false);
        setIsChangingPin(false);
        onSuccess();
        onClose();
      }, 1000);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleKeypadPress = (val: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + val);
      setErrorMsg('');
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in text-right"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-white text-sm">{title}</h3>
              <p className="text-[11px] text-slate-400">نظام الأمان والرقابة المالية</p>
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

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-2xl border border-slate-800/80">
            {description}
          </p>

          {!isChangingPin ? (
            <>
              {/* PIN Display Dots */}
              <div className="flex flex-col items-center justify-center space-y-2 py-2">
                <div className="flex items-center gap-3">
                  {[0, 1, 2, 3].map((idx) => {
                    const isFilled = idx < pin.length;
                    return (
                      <div
                        key={idx}
                        className={`w-4 h-4 rounded-full transition-all duration-200 border ${
                          isFilled
                            ? 'bg-amber-400 border-amber-300 scale-125 shadow-md shadow-amber-400/40'
                            : 'bg-slate-950 border-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[10px] text-slate-500 font-mono">
                  {pin.length > 0 ? `تم إدخال ${pin.length} أرقام` : 'الرمز الافتراضي: 1234'}
                </span>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 animate-shake">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Fast Touch Keypad */}
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleKeypadPress(digit)}
                    className="h-12 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-mono text-lg font-black transition cursor-pointer active:scale-95 shadow-sm"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  className="h-12 rounded-2xl bg-slate-950 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 text-xs font-bold transition cursor-pointer active:scale-95"
                >
                  مسح
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadPress('0')}
                  className="h-12 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-mono text-lg font-black transition cursor-pointer active:scale-95 shadow-sm"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="h-12 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer active:scale-95"
                  aria-label="تراجع"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleSubmitPin}
                  disabled={pin.length < 4}
                  className={`w-full py-3 rounded-2xl text-xs font-black transition cursor-pointer shadow-md flex items-center justify-center gap-2 active:scale-95 ${
                    pin.length >= 4
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{actionLabel}</span>
                </button>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <button
                    type="button"
                    onClick={() => setIsChangingPin(true)}
                    className="text-slate-400 hover:text-amber-300 transition cursor-pointer"
                  >
                    تغيير رمز الأمان؟
                  </button>
                  <span className="text-slate-500 font-mono">المبرزي للبصريات</span>
                </div>
              </div>
            </>
          ) : (
            /* Change PIN Sub-form */
            <form onSubmit={handleChangePinSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">رمز الأمان الحالي:</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="أدخل الرمز الحالي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono text-center tracking-widest text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">رمز الأمان الجديد (4 أرقام أو أكثر):</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="الرمز الجديد"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono text-center tracking-widest text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">تأكيد الرمز الجديد:</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  value={confirmNewPin}
                  onChange={(e) => setConfirmNewPin(e.target.value)}
                  placeholder="أعد إدخال الرمز الجديد"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono text-center tracking-widest text-sm"
                />
              </div>

              {errorMsg && (
                <div className="p-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs">
                  {errorMsg}
                </div>
              )}

              {changeSuccess && (
                <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تم تحديث رمز الأمان بنجاح!</span>
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsChangingPin(false)}
                  className="py-2 px-3 rounded-xl bg-slate-800 text-slate-300"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  حفظ الرمز الجديد
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
