import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/cn';
import { kpiCardVariants, TRANSITION_FAST } from '../../lib/motion';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  accent?: 'blue' | 'rose' | 'emerald' | 'amber';
  subtext?: string;
}

const ACCENT_BORDER = {
  blue: 'border-l-blue-500 dark:border-l-blue-400',
  rose: 'border-l-rose-500 dark:border-l-rose-400',
  emerald: 'border-l-emerald-500 dark:border-l-emerald-400',
  amber: 'border-l-amber-500 dark:border-l-amber-400',
} as const;

export function MetricCard({
  label,
  value,
  icon,
  accent = 'blue',
  subtext,
}: MetricCardProps) {
  return (
    <motion.div
      variants={kpiCardVariants}
      whileHover={{ y: -2 }}
      transition={TRANSITION_FAST}
      className={cn(
        'rounded-xl border-y border-r border-slate-200 border-l-4 bg-white p-4 shadow-xs transition-shadow duration-200 hover:shadow-md dark:border-y-slate-800 dark:border-r-slate-800 dark:bg-slate-900',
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
    </motion.div>
  );
}
