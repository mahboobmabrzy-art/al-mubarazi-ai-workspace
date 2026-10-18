import React, { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  color?: 'sky' | 'emerald' | 'amber' | 'purple' | 'blue' | 'rose';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon,
  trend,
  color = 'sky',
  onClick
}) => {
  const colorStyles = {
    sky: 'border-sky-500/20 bg-sky-950/20 text-sky-400',
    emerald: 'border-emerald-500/20 bg-emerald-950/20 text-emerald-400',
    amber: 'border-amber-500/20 bg-amber-950/20 text-amber-400',
    purple: 'border-purple-500/20 bg-purple-950/20 text-purple-400',
    blue: 'border-blue-500/20 bg-blue-950/20 text-blue-400',
    rose: 'border-rose-500/20 bg-rose-950/20 text-rose-400'
  }[color];

  return (
    <div
      onClick={onClick}
      className={`p-3.5 sm:p-4 rounded-2xl bg-slate-900/90 border border-slate-800 transition ${
        onClick ? 'hover:border-slate-700 cursor-pointer hover:shadow-lg' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-400">{title}</span>
        <div className={`p-2 rounded-xl border ${colorStyles} shrink-0`}>
          {icon}
        </div>
      </div>

      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
        <span className="text-lg sm:text-2xl font-black text-white">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </span>
        {unit && <span className="text-[11px] text-slate-400 font-sans">{unit}</span>}
      </div>

      {(subtitle || trend) && (
        <div className="flex items-center justify-between mt-2 text-[11px]">
          {subtitle && <span className="text-slate-500 truncate">{subtitle}</span>}
          {trend && (
            <span
              className={`font-semibold shrink-0 ${
                trend.isPositive ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
