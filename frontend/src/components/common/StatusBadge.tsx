import { cn } from '../../lib/cn';

export type BadgeVariant = 'danger' | 'success' | 'warning' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  danger: 'bg-danger-soft text-danger border-danger-line',
  success: 'bg-good-soft text-good border-good-line',
  warning: 'bg-caution-soft text-caution border-caution-line',
  info: 'bg-accent-soft text-accent border-line',
  neutral: 'bg-neutral-soft text-muted border-line',
};

export function StatusBadge({
  label,
  variant = 'neutral',
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {label}
    </span>
  );
}
