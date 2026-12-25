import { Flame, Globe, Hash, Mail, TrendingUp } from 'lucide-react';
import type { ArticleSummary, SourceRecord } from '@shared/types';
import { Card } from '@/components/ui/Card';
import { formatRelativeTime } from '@/lib/format';

interface SidebarProps {
  mostRead: ArticleSummary[];
  tags: Array<{ name: string; slug: string; count: number }>;
  sources: SourceRecord[];
  activeSource?: string;
  onSelectSource?: (slug: string) => void;
  onNavigate: (to: string) => void;
}

const POPULAR_COMPANIES = [
  'OpenAI',
  'Google Gemini',
  'Anthropic',
  'DeepSeek',
  'NVIDIA',
  'Microsoft',
  'Apple',
  'Meta',
  'AMD',
  'Qualcomm',
];

export function Sidebar({
  mostRead,
  tags,
  sources,
  activeSource,
  onSelectSource,
  onNavigate,
}: SidebarProps) {
  return (
    <aside className="space-y-5">
      {/* Trending Topics */}
      {tags.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
            Trending Topics
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 14).map((tag) => (
              <button
                key={tag.slug}
                type="button"
                onClick={() => onNavigate(`/search?q=${encodeURIComponent(tag.name)}`)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
              >
                <Hash className="h-3 w-3 opacity-60" />
                {tag.name}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Most Read */}
      {mostRead.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
            <Flame className="h-4 w-4 text-[var(--danger)]" />
            Most Read
          </div>
          <ol className="space-y-3">
            {mostRead.slice(0, 6).map((article, idx) => (
              <li key={article.id} className="flex gap-3">
                <span className="font-editorial text-lg font-bold leading-none text-[var(--fg-subtle)]">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <a
                    href={`/article/${article.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/article/${article.id}`);
                    }}
                    className="line-clamp-2 text-sm font-medium leading-snug text-[var(--fg)] hover:text-[var(--accent-fg)] no-underline"
                  >
                    {article.headline}
                  </a>
                  <p className="mt-1 text-[11px] text-[var(--fg-subtle)]">
                    {article.publisherName} · {formatRelativeTime(article.publishedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {/* Popular Companies */}
      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
          <Globe className="h-4 w-4 text-emerald-500" />
          Companies &amp; Models
        </div>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_COMPANIES.map((company) => (
            <button
              key={company}
              type="button"
              onClick={() => onNavigate(`/search?entity=${encodeURIComponent(company)}`)}
              className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer"
            >
              {company}
            </button>
          ))}
        </div>
      </Card>

      {/* Source Filters */}
      {sources.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
              Filter by Publisher
            </span>
            {activeSource && onSelectSource && (
              <button
                type="button"
                onClick={() => onSelectSource('')}
                className="text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex max-h-56 flex-col gap-1 overflow-y-auto pr-1">
            {sources.slice(0, 18).map((src) => {
              const selected = activeSource === src.slug;
              return (
                <button
                  key={src.slug}
                  type="button"
                  onClick={() =>
                    onSelectSource
                      ? onSelectSource(selected ? '' : src.slug)
                      : onNavigate(`/search?source=${encodeURIComponent(src.slug)}`)
                  }
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-fg)]'
                      : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
                  }`}
                >
                  <span className="truncate">{src.name}</span>
                  <span className="ml-2 shrink-0 text-[10px] opacity-65">{src.region}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* Newsletter Placeholder (transparent, no fake signup) */}
      <Card className="p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
          <Mail className="h-4 w-4 text-[var(--accent)]" />
          Daily Briefing (RSS)
        </div>
        <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
          Email newsletters are planned for a future release with zero paid trackers. Subscribe right now using
          our free public RSS feed in any reader.
        </p>
        <a
          href="/rss.xml"
          className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] no-underline"
        >
          Subscribe via RSS
        </a>
      </Card>
    </aside>
  );
}
