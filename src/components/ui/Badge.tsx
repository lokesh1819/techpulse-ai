import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'accent' | 'danger' | 'success' | 'warning' | 'outline';
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const variants = {
    default: 'bg-[var(--surface-subtle)] text-[var(--fg-muted)] border-[var(--border)]',
    accent: 'bg-[var(--accent-soft)] text-[var(--accent-fg)] border-blue-500/20',
    danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border-red-500/25',
    success: 'bg-[var(--success-soft)] text-[var(--success)] border-emerald-500/20',
    warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-amber-500/25',
    outline: 'bg-transparent text-[var(--fg-muted)] border-[var(--border-strong)]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
