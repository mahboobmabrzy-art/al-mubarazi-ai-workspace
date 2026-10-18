import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastData {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
}

interface ToastProps {
  toast: ToastData | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, toast.duration || 4000);

    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const typeConfig = {
    success: {
      border: 'border-emerald-500/40 bg-emerald-950/90 text-emerald-300',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
    },
    error: {
      border: 'border-rose-500/40 bg-rose-950/90 text-rose-300',
      icon: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
    },
    info: {
      border: 'border-sky-500/40 bg-slate-900/95 text-sky-300',
      icon: <Info className="w-4 h-4 text-sky-400 shrink-0" />
    }
  }[toast.type || 'success'];

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-3 pointer-events-none animate-fade-in">
      <div
        className={`pointer-events-auto p-3.5 rounded-2xl border ${typeConfig.border} shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {typeConfig.icon}
          <span className="truncate">{toast.message}</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition shrink-0 cursor-pointer"
          aria-label="إغلاق التنبيه"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
