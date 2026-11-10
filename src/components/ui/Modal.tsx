import React, { useEffect, ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  maxWidth,
  size
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const chosenSize = size || maxWidth || 'md';
  const maxWidthClass = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
    '2xl': 'max-w-3xl',
    '3xl': 'max-w-4xl',
    '4xl': 'max-w-5xl'
  }[chosenSize] || 'max-w-md';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div
        className={`w-full ${maxWidthClass} bg-slate-900 border border-slate-700/80 rounded-3xl p-4 sm:p-5 shadow-2xl text-right overflow-y-auto max-h-[92vh] space-y-4 touch-pan-y overscroll-contain`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Navigation Bar with ← رجوع and × Buttons */}
        {title && (
          <div className="sticky -top-4 sm:-top-5 z-30 bg-slate-900/98 backdrop-blur-md -mx-4 -mt-4 px-4 pt-3.5 pb-3 border-b border-slate-800 flex items-center justify-between gap-2 shadow-sm rounded-t-3xl sm:-mx-5 sm:-mt-5 sm:px-5">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="رجوع"
                title="الرجوع وإغلاق النافذة (Esc)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer shrink-0 active:scale-95 shadow-sm"
              >
                <span>← رجوع</span>
              </button>

              {icon && (
                <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <h3 id="modal-title" className="font-bold text-white text-xs sm:text-sm truncate">
                  {title}
                </h3>
                {subtitle && <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">{subtitle}</p>}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق النافذة"
              title="إغلاق النافذة والتراجع (Esc)"
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95 shadow-sm"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="text-xs sm:text-sm text-slate-200">{children}</div>
      </div>
    </div>
  );
};
