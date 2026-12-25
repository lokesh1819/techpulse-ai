import { useEffect, useState, type FormEvent } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { CATEGORY_SEEDS } from '@shared/categories';
import type { ArticleSummary, ContentType, LocalUserPreferences, SortOption, SourceRecord } from '@shared/types';
import { api } from '@/lib/api';
import { addRecentSearch } from '@/lib/storage';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ArticleGrid } from '@/components/news/ArticleGrid';
import { ArticleGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

interface SearchPageProps {
  search: string;
  preferences: LocalUserPreferences;
  sources: SourceRecord[];
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
}

export function SearchPage({
  search,
  preferences,
  sources,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
}: SearchPageProps) {
  const sp = new URLSearchParams(search);
  const [q, setQ] = useState(sp.get('q') ?? '');
  const [category, setCategory] = useState(sp.get('category') ?? '');
  const [source, setSource] = useState(sp.get('source') ?? '');
  const [entity, setEntity] = useState(sp.get('entity') ?? '');
  const [dateRange, setDateRange] = useState<'all' | '1h' | '24h' | '7d' | '30d'>(
    (sp.get('dateRange') as 'all' | '1h' | '24h' | '7d' | '30d') || 'all'
  );
  const [region, setRegion] = useState(sp.get('region') ?? '');
  const [contentType, setContentType] = useState<ContentType | ''>((sp.get('contentType') as ContentType) || '');
  const [sort, setSort] = useState<SortOption>((sp.get('sort') as SortOption) || (sp.get('q') ? 'relevant' : 'latest'));

  const [results, setResults] = useState<ArticleSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(search);
    setQ(params.get('q') ?? '');
    setCategory(params.get('category') ?? '');
    setSource(params.get('source') ?? '');
    setEntity(params.get('entity') ?? '');
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.search({
          q,
          category: category || undefined,
          source: source || undefined,
          entity: entity || undefined,
          dateRange,
          region: region || undefined,
          contentType: contentType || undefined,
          sort,
          limit: 30,
        });
        setResults(res.data.items);
        setTotal(res.data.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed.');
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => window.clearTimeout(timer);
  }, [q, category, source, entity, dateRange, region, contentType, sort]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) addRecentSearch(q.trim());
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (category) next.set('category', category);
    if (source) next.set('source', source);
    if (entity) next.set('entity', entity);
    onNavigate(`/search?${next.toString()}`);
  };

  const resetFilters = () => {
    setQ('');
    setCategory('');
    setSource('');
    setEntity('');
    setDateRange('all');
    setRegion('');
    setContentType('');
    setSort('latest');
    onNavigate('/search');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-[var(--fg)]">Search News &amp; Research</h1>

      <form onSubmit={handleSubmit} className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--fg-subtle)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search headlines, excerpts, models, CVEs, companies..."
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="primary">
            Search
          </Button>
          <Button type="button" variant="outline" onClick={resetFilters}>
            Reset
          </Button>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
        </div>

        <div className="mt-2 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="">All Categories</option>
            {CATEGORY_SEEDS.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            aria-label="Filter by publisher"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="">All Publishers</option>
            {sources.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | '1h' | '24h' | '7d' | '30d')}
            aria-label="Filter by date range"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="all">Any time</option>
            <option value="1h">Past hour</option>
            <option value="24h">Past 24 hours</option>
            <option value="7d">Past 7 days</option>
            <option value="30d">Past 30 days</option>
          </select>

          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            aria-label="Filter by region"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="">All Regions</option>
            <option value="IN">India</option>
            <option value="US">United States</option>
            <option value="UK">United Kingdom</option>
            <option value="DE">Europe / Germany</option>
            <option value="Global">Global</option>
          </select>

          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as ContentType | '')}
            aria-label="Filter by content type"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="">All Types</option>
            <option value="news">News</option>
            <option value="research">Research Paper</option>
            <option value="review">Review</option>
            <option value="launch">Product Launch</option>
            <option value="security_advisory">Security Advisory</option>
            <option value="analysis">Analysis</option>
            <option value="blog">Official Blog</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort results"
            className="h-9.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="relevant">Most Relevant</option>
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
            <option value="trending">Trending</option>
            <option value="most_read">Most Read</option>
          </select>
        </div>

        {entity && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <span>Company / entity filter:</span>
            <strong className="text-[var(--accent-fg)]">{entity}</strong>
            <button
              type="button"
              onClick={() => setEntity('')}
              className="underline hover:text-[var(--fg)] cursor-pointer"
            >
              clear
            </button>
          </div>
        )}
      </form>

      <div className="mb-4 text-xs font-medium text-[var(--fg-subtle)]">
        {loading ? 'Searching…' : `${total} ${total === 1 ? 'result' : 'results'} found`}
      </div>

      {loading ? (
        <ArticleGridSkeleton count={6} />
      ) : error ? (
        <EmptyState title="Search unavailable" description={error} />
      ) : results.length === 0 ? (
        <EmptyState
          title="No matching articles"
          description="Try broader keywords, remove date filters, or search for a publisher or technology company."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <ArticleGrid
          articles={results}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
          onShare={onShare}
          onNavigate={onNavigate}
          timezone={preferences.timezone}
          viewMode={preferences.viewMode}
        />
      )}
    </div>
  );
}
