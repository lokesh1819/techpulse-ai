import { Zap } from 'lucide-react';
import type { ArticleSummary } from '@shared/types';
import { formatRelativeTime } from '@/lib/format';

interface BreakingTickerProps {
  items: ArticleSummary[];
  onNavigate: (to: string) => void;
}

export function BreakingTicker({ items, onNavigate }: BreakingTickerProps) {
  if (items.length === 0) return null;

  // Duplicate list for seamless continuous marquee on desktop
  const loop = [...items, ...items];

  return (
    <div
      className="overflow-hidden border-b border-red-500/20 bg-[var(--danger-soft)]"
      role="region"
      aria-label="Breaking news ticker"
    >
      <div className="mx-auto flex max-w-[1440px] items-center">
        <div className="z-10 flex shrink-0 items-center gap-1.5 bg-[var(--danger)] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white sm:px-4">
          <Zap className="h-3.5 w-3.5 fill-current" />
          <span>Breaking</span>
        </div>

        <div className="relative flex-1 overflow-hidden py-2">
          <div className="ticker-track items-center gap-8 px-4">
            {loop.map((item, idx) => (
              <a
                key={`${item.id}-${idx}`}
                href={`/article/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/article/${item.id}`);
                }}
                className="flex shrink-0 items-center gap-2 text-xs font-medium text-[var(--fg)] hover:text-[var(--accent-fg)] no-underline"
              >
                <span className="max-w-[360px] truncate">{item.headline}</span>
                <span className="text-[11px] text-[var(--fg-subtle)]">
                  · {item.publisherName} · {formatRelativeTime(item.publishedAt)}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
