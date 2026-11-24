import React, { useRef, useState } from 'react';
import { compressImageFile } from '../../utils/imageCompression';

interface DocumentCaptureFieldProps {
  label?: string;
  helperText?: string;
  imageUrl?: string | null;
  onImageChange: (dataUrl: string | null, sizeKB?: number) => void;
  onError?: (msg: string) => void;
  accentColor?: 'sky' | 'emerald' | 'amber' | 'rose';
  compact?: boolean;
}

export const DocumentCaptureField: React.FC<DocumentCaptureFieldProps> = ({
  label = '📷 تصوير أو إرفاق صورة المستند (ضغط تلقائي سريع)',
  helperText = 'التقط صورة واضحة بالكاميرا الخلفية أو اختر من الاستوديو — يتم ضغطها تلقائياً للحفظ السحابي والمحلي',
  imageUrl,
  onImageChange,
  onError,
  accentColor = 'sky',
  compact = false
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastSizeKB, setLastSizeKB] = useState<number | null>(null);
  const [showZoomModal, setShowZoomModal] = useState(false);

  const borderAccent =
    accentColor === 'emerald'
      ? 'border-emerald-500/35'
      : accentColor === 'amber'
      ? 'border-amber-500/35'
      : accentColor === 'rose'
      ? 'border-rose-500/35'
      : 'border-sky-500/35';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    try {
      const result = await compressImageFile(file, {
        maxWidth: 960,
        maxHeight: 960,
        quality: 0.62
      });
      setLastSizeKB(result.sizeKB);
      onImageChange(result.dataUrl, result.sizeKB);
    } catch (err: any) {
      const msg = err?.message || 'تعذر ضغط أو قراءة الصورة';
      if (onError) onError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={`p-3 bg-slate-950/80 border ${borderAccent} rounded-2xl space-y-2.5 text-right`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
          <span>{label}</span>
        </span>
        {lastSizeKB !== null && imageUrl && (
          <span className="text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
            ✅ مضغوطة ({lastSizeKB} KB)
          </span>
        )}
      </div>

      {!compact && <p className="text-[11px] text-slate-400 leading-relaxed">{helperText}</p>}

      {/* Hidden inputs for Camera & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => cameraInputRef.current?.click()}
          className="min-h-[42px] py-2 px-3 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 disabled:opacity-60"
        >
          <span>{isProcessing ? '⏳' : '📷'}</span>
          <span>{isProcessing ? 'جاري الضغط...' : 'تصوير بالكاميرا'}</span>
        </button>

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => galleryInputRef.current?.click()}
          className="min-h-[42px] py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 disabled:opacity-60"
        >
          <span>🖼️</span>
          <span>من الاستوديو</span>
        </button>
      </div>

      {imageUrl && (
        <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setShowZoomModal(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer group"
            title="اضغط لمعاينة الصورة بالحجم الكامل"
          >
            <img
              src={imageUrl}
              alt="مستند مرفق"
              className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0 group-hover:opacity-90"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-300 truncate">📎 تم إرفاق صورة المستند</div>
              <div className="text-[10px] text-sky-400 underline">👁️ معاينة مكبرة</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              setLastSizeKB(null);
              onImageChange(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold cursor-pointer shrink-0 active:scale-95"
          >
            🗑️ إزالة
          </button>
        </div>
      )}

      {/* Fullscreen Lightbox Preview with sticky ← رجوع + × */}
      {showZoomModal && imageUrl && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/95 flex flex-col"
          style={{ touchAction: 'pan-y' }}
          onClick={() => setShowZoomModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="sticky top-0 z-20 bg-slate-900/95 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowZoomModal(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold cursor-pointer active:scale-95"
            >
              ← رجوع
            </button>
            <span className="text-xs font-bold text-white truncate">🖼️ معاينة صورة المستند</span>
            <button
              type="button"
              onClick={() => setShowZoomModal(false)}
              aria-label="إغلاق"
              className="w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-black text-sm flex items-center justify-center cursor-pointer active:scale-95"
            >
              ×
            </button>
          </div>
          <div
            className="flex-1 overflow-auto p-3 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={imageUrl}
              alt="معاينة المستند"
              className="max-w-full max-h-[82vh] rounded-2xl border border-slate-700 shadow-2xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
