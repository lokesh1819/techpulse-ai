import { ArrowUpRight, Bookmark, Layers, Share2 } from 'lucide-react';
import type { ArticleSummary } from '@shared/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ArticleThumbnail } from '@/components/news/ArticleCard';
import { formatExactTime, formatRelativeTime, safeExternalHref } from '@/lib/format';
import { api } from '@/lib/api';

interface FeaturedStoryProps {
  article: ArticleSummary;
  bookmarked: boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
  timezone: string;
}

export function FeaturedStory({
  article,
  bookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
  timezone,
}: FeaturedStoryProps) {
  return (
    <article className="group grid overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs lg:grid-cols-12">
      <a
        href={`/article/${article.id}`}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(`/article/${article.id}`);
        }}
        className="block aspect-[16/10] w-full overflow-hidden bg-[var(--surface-subtle)] lg:col-span-7 lg:aspect-auto lg:min-h-[340px]"
      >
        <ArticleThumbnail article={article} className="transition-transform duration-500 group-hover:scale-[1.02]" />
      </a>

      <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {article.isBreaking && <Badge variant="danger">Breaking</Badge>}
            <Badge variant="accent">{article.primaryCategoryName}</Badge>
            {article.isEditorsPick && <Badge variant="warning">Editor&apos;s Pick</Badge>}
          </div>

          <h2 className="font-editorial text-2xl font-semibold leading-tight tracking-tight text-[var(--fg)] sm:text-3xl">
            <a
              href={`/article/${article.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/article/${article.id}`);
              }}
              className="hover:text-[var(--accent-fg)] no-underline"
            >
              {article.headline}
            </a>
          </h2>

          {article.excerpt && (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--fg-muted)] sm:text-[15px]">
              {article.excerpt}
            </p>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {article.clusterSize > 1 && article.clusterId && (
            <button
              type="button"
              onClick={() => onNavigate(`/story/${article.clusterId}`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              Full coverage ({article.clusterSize} sources)
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-subtle)]">
            <span className="font-semibold text-[var(--fg)]">{article.publisherName}</span>
            <span>·</span>
            <time dateTime={article.publishedAt} title={formatExactTime(article.publishedAt, timezone)}>
              {formatRelativeTime(article.publishedAt)}
            </time>
            {article.author && (
              <>
                <span>·</span>
                <span className="truncate max-w-[160px]">{article.author}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={safeExternalHref(article.originalUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void api.trackClick(article.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] no-underline"
            >
              Read Original
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <Button variant="secondary" size="sm" onClick={() => onToggleBookmark(article)}>
              <Bookmark className={bookmarked ? 'h-3.5 w-3.5 fill-current text-[var(--accent)]' : 'h-3.5 w-3.5'} />
              {bookmarked ? 'Saved' : 'Save'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onShare(article)}>
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
