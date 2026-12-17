import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  accent?: 'blue' | 'rose' | 'emerald' | 'amber';
  subtext?: string;
}

const ACCENT_BORDER = {
  blue: 'border-l-blue-500',
  rose: 'border-l-rose-500',
  emerald: 'border-l-emerald-500',
  amber: 'border-l-amber-500',
} as const;

export function MetricCard({
  label,
  value,
  icon,
  accent = 'blue',
  subtext,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900',
        ACCENT_BORDER[accent]
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {icon && <span className="text-slate-400 dark:text-slate-500">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
        {value}
      </div>
      {subtext && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>
      )}
    </div>
  );
}
