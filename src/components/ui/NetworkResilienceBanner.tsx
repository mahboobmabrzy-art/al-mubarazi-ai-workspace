import React, { useState } from 'react';
import { NetworkIssueState } from '../../services/networkResilienceService';

interface NetworkResilienceBannerProps {
  issue: NetworkIssueState | null;
  isRetrying?: boolean;
  onRetry: () => void;
  onClearCache: () => Promise<void> | void;
  onDismiss: () => void;
}

export const NetworkResilienceBanner: React.FC<NetworkResilienceBannerProps> = ({
  issue,
  isRetrying = false,
  onRetry,
  onClearCache,
  onDismiss
}) => {
  const [isClearing, setIsClearing] = useState(false);

  if (!issue) return null;

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await onClearCache();
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-3 sm:mx-6 mt-2.5 rounded-2xl border border-amber-500/40 bg-amber-950/85 backdrop-blur-md px-3.5 py-3 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-right"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="text-lg shrink-0 mt-0.5">
          {issue.source === 'chunk' ? '⚠️' : issue.source === 'timeout' ? '⏱️' : '📡'}
        </span>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-black text-amber-200">{issue.title}</p>
          <p className="text-[11px] sm:text-xs text-amber-100/85 leading-relaxed mt-0.5">
            {issue.message}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying || isClearing}
          className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer active:scale-95 touch-manipulation"
        >
          {isRetrying ? '⏳ جاري المحاولة...' : '🔄 إعادة المحاولة'}
        </button>

        <button
          type="button"
          onClick={handleClear}
          disabled={isClearing || isRetrying}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 disabled:opacity-60 text-amber-300 text-xs font-bold transition cursor-pointer active:scale-95 touch-manipulation"
        >
          {isClearing ? '⏳ جاري التفريغ...' : '🧹 تفريغ الكاش'}
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق التنبيه"
          title="إغلاق التنبيه والاستمرار محلياً"
          className="px-2.5 py-1.5 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700 transition cursor-pointer active:scale-95 touch-manipulation"
        >
          ×
        </button>
      </div>
    </div>
  );
};
