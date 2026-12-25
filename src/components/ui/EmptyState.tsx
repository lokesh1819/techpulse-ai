import type { ReactNode } from 'react';
import { Newspaper } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
        {icon ?? <Newspaper className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-[var(--fg)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--fg-muted)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
