import React, { useEffect, useState, ReactNode } from 'react';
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
  hasUnsavedChanges?: boolean;
  unsavedMessage?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  maxWidth,
  size,
  hasUnsavedChanges = false,
  unsavedMessage = 'يوجد تعديلات غير محفوظة داخل هذه النافذة. هل تريد تجاهل التعديلات والخروج؟'
}) => {
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowUnsavedConfirm(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setShowUnsavedConfirm(false);
    }
  }, [hasUnsavedChanges]);

  const handleRequestClose = () => {
    if (hasUnsavedChanges) {
      setShowUnsavedConfirm(true);
      return;
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (hasUnsavedChanges) {
          setShowUnsavedConfirm(true);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, hasUnsavedChanges]);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      style={{ touchAction: 'auto' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div
        className={`w-full ${maxWidthClass} bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl text-right flex flex-col max-h-[92vh] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Top Navigation Bar with ← رجوع and × Buttons */}
        {title && (
          <div className="shrink-0 sticky top-0 z-30 bg-slate-900/98 backdrop-blur-md px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleRequestClose}
                aria-label="رجوع"
                title="الرجوع وإغلاق النافذة (Esc)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer shrink-0 active:scale-95 shadow-sm touch-manipulation"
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
              onClick={handleRequestClose}
              aria-label="إغلاق النافذة"
              title="إغلاق النافذة والتراجع (Esc)"
              className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95 shadow-sm touch-manipulation"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Inline Unsaved Changes Guard Banner */}
        {showUnsavedConfirm && (
          <div className="shrink-0 bg-amber-950/95 border-b border-amber-500/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 z-30">
            <div className="text-xs font-bold text-amber-200 leading-relaxed">
              ⚠️ {unsavedMessage}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowUnsavedConfirm(false)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer active:scale-95"
              >
                ↩️ البقاء للحفظ
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedConfirm(false);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer active:scale-95"
              >
                🗑️ تجاهل والخروج
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Modal Body */}
        <div
          className={`flex-1 overflow-auto text-xs sm:text-sm text-slate-200 ${
            title ? 'p-4 sm:p-5' : ''
          }`}
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
