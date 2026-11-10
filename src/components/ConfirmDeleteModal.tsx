import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  itemName: string;
  warningText?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  itemName,
  warningText = 'هل أنت متأكد من رغبتك في حذف هذا العنصر؟ لا يمكن التراجع عن هذه العملية بعد التأكيد.',
  onConfirm,
  onClose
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border border-red-500/30 rounded-3xl p-5 shadow-2xl relative text-right space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Prominent Red (X) Close Button */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-red-500/20 text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="font-black text-white text-base">{title}</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              aria-label="رجوع"
              title="الرجوع وإغلاق النافذة"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 shadow-sm"
            >
              <span>← رجوع</span>
            </button>
            <button
              onClick={onClose}
              aria-label="إغلاق النافذة والتراجع"
              title="إغلاق النافذة"
              className="modal-close-button"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Content Details */}
        <div className="space-y-2 text-xs">
          <p className="text-slate-300 leading-relaxed">{warningText}</p>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 font-semibold text-white truncate">
            {itemName}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl transition cursor-pointer text-xs"
          >
            إلغاء وتراجع
          </button>

          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="py-2.5 px-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl transition flex items-center justify-center gap-1.5 cursor-pointer text-xs shadow-lg shadow-red-600/30"
          >
            <Trash2 className="w-4 h-4" />
            <span>نعم، تأكيد الحذف</span>
          </button>
        </div>
      </div>
    </div>
  );
};
