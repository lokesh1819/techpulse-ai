import { useState } from 'react';
import {
  Bookmark,
  Check,
  ExternalLink,
  Layers,
  Share2,
} from 'lucide-react';
import type { ArticleSummary, DensityMode } from '@shared/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatExactTime, formatRelativeTime, safeExternalHref } from '@/lib/format';
import { getCategoryArtwork } from '@/lib/categoryArt';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

interface ArticleCardProps {
  article: ArticleSummary;
  bookmarked: boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
  timezone: string;
  layout?: 'grid' | 'list';
  density?: DensityMode;
}

export function ArticleThumbnail({
  article,
  className,
}: {
  article: ArticleSummary;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const art = getCategoryArtwork(article.primaryCategory, article.primaryCategoryName);

  if (article.thumbnailUrl && !failed) {
    return (
      <img
        src={article.thumbnailUrl}
        alt={article.headline}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover', className)}
      />
    );
  }

  return (
    <div
      className={cn('relative flex h-full w-full flex-col justify-between overflow-hidden p-4', className)}
      style={{ backgroundColor: art.bg }}
      aria-hidden="true"
    >
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-20"
        style={{ backgroundColor: art.accent }}
      />
      <div
        className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full opacity-10"
        style={{ backgroundColor: art.accent }}
      />
      <span
        className="relative z-10 w-fit rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white/90"
        style={{ backgroundColor: `${art.accent}40`, border: `1px solid ${art.accent}60` }}
      >
        {art.label}
      </span>
      <span className="relative z-10 truncate text-xs font-semibold text-white/75">
        {article.publisherName}
      </span>
    </div>
  );
}

export function ArticleCard({
  article,
  bookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
  timezone,
  layout = 'grid',
  density = 'comfortable',
}: ArticleCardProps) {
  const exactTime = formatExactTime(article.publishedAt, timezone);
  const isCompact = density === 'compact';

  const openOriginal = () => {
    void api.trackClick(article.id);
  };

  if (layout === 'list') {
    return (
      <article className="group flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)] sm:flex-row sm:items-start">
        <a
          href={`/article/${article.id}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/article/${article.id}`);
          }}
          className="block aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl bg-[var(--surface-subtle)] sm:h-28 sm:w-44"
        >
          <ArticleThumbnail article={article} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        </a>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {article.isBreaking && <Badge variant="danger">Breaking</Badge>}
            <a
              href={`/category/${article.primaryCategory}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${article.primaryCategory}`);
              }}
              className="no-underline"
            >
              <Badge variant="accent">{article.primaryCategoryName}</Badge>
            </a>
            {article.contentType === 'research' && <Badge variant="outline">Paper</Badge>}
            {article.contentType === 'security_advisory' && <Badge variant="danger">Advisory</Badge>}
            {article.clusterSize > 1 && article.clusterId && (
              <button
                type="button"
                onClick={() => onNavigate(`/story/${article.clusterId}`)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
              >
                <Layers className="h-3 w-3" />
                {article.clusterSize} sources
              </button>
            )}
          </div>

          <h3 className={cn('font-semibold leading-snug text-[var(--fg)]', isCompact ? 'text-sm' : 'text-base')}>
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
          </h3>

          {!isCompact && article.excerpt && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              {article.excerpt}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-subtle)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--fg-muted)]">{article.publisherName}</span>
              <span>·</span>
              <time dateTime={article.publishedAt} title={`Published: ${exactTime}`}>
                {formatRelativeTime(article.publishedAt)}
              </time>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7.5 w-7.5"
                onClick={() => onToggleBookmark(article)}
                aria-label={bookmarked ? 'Remove bookmark' : 'Save bookmark'}
                title={bookmarked ? 'Saved' : 'Save'}
              >
                {bookmarked ? (
                  <Bookmark className="h-3.5 w-3.5 fill-current text-[var(--accent)]" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7.5 w-7.5"
                onClick={() => onShare(article)}
                aria-label="Share article"
                title="Share"
              >
                <Share2 className="h-3.5 w-3.5" />
              </Button>
              <a
                href={safeExternalHref(article.originalUrl)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={openOriginal}
                className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-[11px] font-medium text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] no-underline"
              >
                Original
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all hover:border-[var(--border-strong)] hover:shadow-md">
      <a
        href={`/article/${article.id}`}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(`/article/${article.id}`);
        }}
        className="relative block aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)]"
      >
        <ArticleThumbnail article={article} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        {article.isBreaking && (
          <div className="absolute left-3 top-3">
            <Badge variant="danger" className="bg-[var(--danger)] text-white border-transparent shadow-sm">
              Breaking
            </Badge>
          </div>
        )}
      </a>

      <div className={cn('flex flex-1 flex-col', isCompact ? 'p-3.5' : 'p-4')}>
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <a
            href={`/category/${article.primaryCategory}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/category/${article.primaryCategory}`);
            }}
            className="no-underline"
          >
            <Badge variant="accent">{article.primaryCategoryName}</Badge>
          </a>
          {article.contentType === 'research' && <Badge variant="outline">Paper</Badge>}
          {article.contentType === 'security_advisory' && <Badge variant="danger">Advisory</Badge>}
          {article.region === 'IN' && <Badge variant="success">India</Badge>}
        </div>

        <h3 className={cn('font-semibold leading-snug text-[var(--fg)]', isCompact ? 'text-[15px]' : 'text-base')}>
          <a
            href={`/article/${article.id}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/article/${article.id}`);
            }}
            className="line-clamp-3 hover:text-[var(--accent-fg)] no-underline"
          >
            {article.headline}
          </a>
        </h3>

        {!isCompact && article.excerpt && (
          <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
            {article.excerpt}
          </p>
        )}

        {article.tags.length > 0 && !isCompact && (
          <div className="mt-3 flex flex-wrap gap-1">
            {article.tags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onNavigate(`/search?q=${encodeURIComponent(tag)}`)}
                className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto pt-3.5">
          {article.clusterSize > 1 && article.clusterId && (
            <button
              type="button"
              onClick={() => onNavigate(`/story/${article.clusterId}`)}
              className="mb-2.5 inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
            >
              <Layers className="h-3 w-3" />
              Covered by {article.clusterSize} sources
            </button>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-subtle)]">
            <div className="min-w-0 truncate">
              <span className="font-semibold text-[var(--fg-muted)]">{article.publisherName}</span>
              <span className="mx-1">·</span>
              <time dateTime={article.publishedAt} title={`Published: ${exactTime}`}>
                {formatRelativeTime(article.publishedAt)}
              </time>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-7.5 w-7.5"
                onClick={() => onToggleBookmark(article)}
                aria-label={bookmarked ? 'Remove bookmark' : 'Save bookmark'}
                title={bookmarked ? 'Saved' : 'Save bookmark'}
              >
                {bookmarked ? (
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7.5 w-7.5"
                onClick={() => onShare(article)}
                aria-label="Share article"
                title="Share"
              >
                <Share2 className="h-3.5 w-3.5" />
              </Button>
              <a
                href={safeExternalHref(article.originalUrl)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={openOriginal}
                aria-label={`Read original article at ${article.publisherName}`}
                title={`Read on ${article.publisherName}`}
                className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--accent-fg)]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
