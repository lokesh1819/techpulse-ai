import { useEffect, useState } from 'react';
import { Rss } from 'lucide-react';
import { CATEGORY_SEEDS } from '@shared/categories';
import type { ArticleSummary, LocalUserPreferences } from '@shared/types';
import { api } from '@/lib/api';
import { ArticleGrid } from '@/components/news/ArticleGrid';
import { ArticleGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

interface CategoryPageProps {
  slug: string;
  preferences: LocalUserPreferences;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
}

export function CategoryPage({
  slug,
  preferences,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
}: CategoryPageProps) {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [sort, setSort] = useState<'latest' | 'trending' | 'most_read'>('latest');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const meta = CATEGORY_SEEDS.find((c) => c.slug === slug);
  const subcategories = CATEGORY_SEEDS.filter((c) => c.parentSlug === slug);

  useEffect(() => {
    setPage(1);
    setLoading(true);
    setError(null);
    api
      .getNews({ category: slug, sort, page: 1, limit: 24 })
      .then((res) => {
        setArticles(res.data.items);
        setHasMore(res.data.hasMore);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load category'))
      .finally(() => setLoading(false));
  }, [slug, sort]);

  const loadMore = async () => {
    const nextPage = page + 1;
    const res = await api.getNews({ category: slug, sort, page: nextPage, limit: 24 });
    setArticles((prev) => [...prev, ...res.data.items]);
    setHasMore(res.data.hasMore);
    setPage(nextPage);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2 text-xs text-[var(--fg-subtle)]">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-[var(--accent-fg)] no-underline"
            >
              Home
            </a>
            <span className="mx-1.5">/</span>
            <span className="text-[var(--fg-muted)]">{meta?.name ?? slug}</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
            {meta?.name ?? slug.replace(/-/g, ' ')}
          </h1>
          {meta?.description && (
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--fg-muted)]">{meta.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'latest' | 'trending' | 'most_read')}
            aria-label="Sort articles"
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)]"
          >
            <option value="latest">Latest First</option>
            <option value="trending">Trending</option>
            <option value="most_read">Most Read</option>
          </select>

          <a
            href={`/rss/${slug}.xml`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] no-underline"
          >
            <Rss className="h-3.5 w-3.5" />
            RSS
          </a>
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {subcategories.map((sub) => (
            <button
              key={sub.slug}
              type="button"
              onClick={() => onNavigate(`/category/${sub.slug}`)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <ArticleGridSkeleton count={6} />
      ) : error ? (
        <EmptyState title="Unable to load category" description={error} />
      ) : articles.length === 0 ? (
        <EmptyState
          title="No articles in this category yet"
          description="Our automated collector updates feeds every 5 minutes. Check back shortly or explore another topic."
          action={
            <Button variant="primary" onClick={() => onNavigate('/')}>
              Back to Home
            </Button>
          }
        />
      ) : (
        <>
          <ArticleGrid
            articles={articles}
            isBookmarked={isBookmarked}
            onToggleBookmark={onToggleBookmark}
            onShare={onShare}
            onNavigate={onNavigate}
            timezone={preferences.timezone}
            viewMode={preferences.viewMode}
            density={preferences.density}
          />
          {hasMore && (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" size="lg" onClick={() => void loadMore()}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
