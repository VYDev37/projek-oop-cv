import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/cn';
import { kpiCardVariants, TRANSITION_FAST } from '../../lib/motion';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  accent?: 'leaf' | 'good' | 'danger' | 'caution';
  subtext?: string;
}

const ACCENT_BORDER = {
  leaf: 'border-l-accent',
  good: 'border-l-good',
  danger: 'border-l-danger',
  caution: 'border-l-caution',
} as const;

export function MetricCard({
  label,
  value,
  icon,
  accent = 'leaf',
  subtext,
}: MetricCardProps) {
  return (
    <motion.div
      variants={kpiCardVariants}
      whileHover={{ y: -2 }}
      transition={TRANSITION_FAST}
      className={cn(
        'rounded-xl border-y border-r border-y-line border-r-line border-l-4 bg-card p-4 shadow-xs transition-shadow duration-200 hover:shadow-md',
        ACCENT_BORDER[accent]
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        {icon && <span className="text-muted">{icon}</span>}
      </div>
      <div className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight text-ink">
        {value}
      </div>
      {subtext && <p className="mt-1 text-xs text-muted">{subtext}</p>}
    </motion.div>
  );
}
