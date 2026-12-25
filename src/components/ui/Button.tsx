import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({
  className,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] border border-transparent shadow-xs',
    secondary:
      'bg-[var(--surface-subtle)] text-[var(--fg)] hover:bg-[var(--border)] border border-[var(--border)]',
    outline:
      'bg-transparent text-[var(--fg)] hover:bg-[var(--surface-subtle)] border border-[var(--border-strong)]',
    ghost:
      'bg-transparent text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] border border-transparent',
    danger:
      'bg-[var(--danger)] text-white hover:opacity-90 border border-transparent',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-9.5 px-4 text-sm rounded-lg gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
    icon: 'h-9 w-9 rounded-lg p-0 justify-center',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
