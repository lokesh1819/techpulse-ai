import { Bookmark, Clock, ExternalLink, Trash2 } from 'lucide-react';
import type { BookmarkEntry, HistoryEntry } from '@shared/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatRelativeTime, safeExternalHref } from '@/lib/format';

interface BookmarksPageProps {
  bookmarks: BookmarkEntry[];
  history: HistoryEntry[];
  onRemoveBookmark: (id: string) => void;
  onClearHistory: () => void;
  onNavigate: (to: string) => void;
}

export function BookmarksPage({
  bookmarks,
  history,
  onRemoveBookmark,
  onClearHistory,
  onNavigate,
}: BookmarksPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-10">
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--fg)]">
              <Bookmark className="h-5 w-5 text-[var(--accent)]" />
              Saved Articles ({bookmarks.length})
            </h1>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              Stored privately in your browser — works offline with no account required.
            </p>
          </div>
        </div>

        {bookmarks.length === 0 ? (
          <EmptyState
            title="No saved articles yet"
            description="Tap the bookmark icon on any story card to save it here for quick offline reading."
            action={
              <Button variant="primary" onClick={() => onNavigate('/')}>
                Browse headlines
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {bookmarks.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--accent-fg)]">
                    {item.primaryCategoryName} · {item.publisherName}
                  </p>
                  <a
                    href={`/article/${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/article/${item.id}`);
                    }}
                    className="mt-1 block text-base font-semibold text-[var(--fg)] hover:text-[var(--accent-fg)] no-underline"
                  >
                    {item.headline}
                  </a>
                  <p className="mt-1 text-xs text-[var(--fg-subtle)]">
                    Saved {formatRelativeTime(item.savedAt)} · Published {formatRelativeTime(item.publishedAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={safeExternalHref(item.originalUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8.5 items-center gap-1 rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] no-underline"
                  >
                    Read
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemoveBookmark(item.id)}
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-[var(--border)] pt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--fg)]">
            <Clock className="h-4.5 w-4.5 text-[var(--fg-subtle)]" />
            Recently Viewed ({history.length})
          </h2>
          {history.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearHistory}>
              Clear history
            </Button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-[var(--fg-subtle)]">No reading history recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {history.slice(0, 20).map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <a
                    href={`/article/${entry.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/article/${entry.id}`);
                    }}
                    className="block truncate text-sm font-medium text-[var(--fg)] hover:text-[var(--accent-fg)] no-underline"
                  >
                    {entry.headline}
                  </a>
                  <p className="text-xs text-[var(--fg-subtle)]">
                    {entry.publisherName} · {entry.primaryCategoryName}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--fg-subtle)]">
                  {formatRelativeTime(entry.viewedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
