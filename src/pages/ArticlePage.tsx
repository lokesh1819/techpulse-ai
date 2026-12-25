import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Bookmark, Layers, Share2, Flag } from 'lucide-react';
import type { ArticleDetail, ArticleSummary, LocalUserPreferences } from '@shared/types';
import { api } from '@/lib/api';
import { formatExactTime, formatRelativeTime, safeExternalHref } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ArticleThumbnail } from '@/components/news/ArticleCard';
import { ArticleGrid } from '@/components/news/ArticleGrid';

interface ArticlePageProps {
  articleId: string;
  preferences: LocalUserPreferences;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onRecordHistory: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
}

export function ArticlePage({
  articleId,
  preferences,
  isBookmarked,
  onToggleBookmark,
  onRecordHistory,
  onShare,
  onNavigate,
}: ArticlePageProps) {
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getArticle(articleId)
      .then((res) => {
        setArticle(res.data.article);
        onRecordHistory(res.data.article);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Article not found'))
      .finally(() => setLoading(false));
  }, [articleId, onRecordHistory]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Story not found"
          description={error || 'This article may have expired under our retention policy or been removed.'}
          action={
            <Button variant="primary" onClick={() => onNavigate('/')}>
              Return home
            </Button>
          }
        />
      </div>
    );
  }

  const saved = isBookmarked(article.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to headlines
      </button>

      <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)] max-h-[440px]">
          <ArticleThumbnail article={article} />
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {article.isBreaking && <Badge variant="danger">Breaking</Badge>}
            <Badge variant="accent">{article.primaryCategoryName}</Badge>
            <Badge variant="outline">{article.contentType.replace('_', ' ')}</Badge>
            <span className="text-xs text-[var(--fg-subtle)]">Source: {article.publisherName}</span>
          </div>

          <h1 className="font-editorial text-2xl font-bold leading-tight text-[var(--fg)] sm:text-4xl">
            {article.headline}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--fg-subtle)]">
            <span>
              Published by <strong className="text-[var(--fg)]">{article.publisherName}</strong>
              {article.author ? ` · ${article.author}` : ''}
            </span>
            <time dateTime={article.publishedAt}>
              {formatRelativeTime(article.publishedAt)} ({formatExactTime(article.publishedAt, preferences.timezone)})
            </time>
            <span>Collected: {formatExactTime(article.collectedAt, preferences.timezone)}</span>
          </div>

          <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              Permitted Publisher Excerpt
            </p>
            <p className="mt-2 text-base leading-relaxed text-[var(--fg)]">
              {article.excerpt || 'Visit the original publisher page to read the full story.'}
            </p>
            <p className="mt-3 text-xs text-[var(--fg-subtle)]">
              TechPulse AI displays only headlines, brief permitted excerpts, and attribution. Full reporting belongs
              to {article.publisherName}.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <a
              href={safeExternalHref(article.originalUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void api.trackClick(article.id)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] no-underline"
            >
              Read full article on {article.publisherName}
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <Button variant="secondary" size="lg" onClick={() => onToggleBookmark(article)}>
              <Bookmark className={saved ? 'h-4 w-4 fill-current text-[var(--accent)]' : 'h-4 w-4'} />
              {saved ? 'Saved' : 'Save'}
            </Button>
            <Button variant="outline" size="lg" onClick={() => onShare(article)}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate(`/report?articleId=${encodeURIComponent(article.id)}&url=${encodeURIComponent(article.originalUrl)}`)}
            >
              <Flag className="h-3.5 w-3.5" />
              Report
            </Button>
          </div>

          {article.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-5">
              {article.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onNavigate(`/search?q=${encodeURIComponent(tag)}`)}
                  className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </article>

      {article.alternativeCoverage.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--fg)]">
              <Layers className="h-4.5 w-4.5 text-[var(--accent)]" />
              Alternative Coverage ({article.alternativeCoverage.length})
            </h2>
            {article.clusterId && (
              <Button variant="ghost" size="sm" onClick={() => onNavigate(`/story/${article.clusterId}`)}>
                View full story cluster
              </Button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {article.alternativeCoverage.map((alt) => (
              <Card key={alt.id} className="p-4">
                <p className="text-xs font-semibold text-[var(--accent-fg)]">{alt.publisherName}</p>
                <a
                  href={`/article/${alt.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/article/${alt.id}`);
                  }}
                  className="mt-1 block text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent-fg)] no-underline"
                >
                  {alt.headline}
                </a>
                <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">{formatRelativeTime(alt.publishedAt)}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {article.relatedArticles.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold text-[var(--fg)]">Related Coverage</h2>
          <ArticleGrid
            articles={article.relatedArticles}
            isBookmarked={isBookmarked}
            onToggleBookmark={onToggleBookmark}
            onShare={onShare}
            onNavigate={onNavigate}
            timezone={preferences.timezone}
            density="compact"
          />
        </section>
      )}
    </div>
  );
}
