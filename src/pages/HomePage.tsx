import { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  Cpu,
  FlaskConical,
  LayoutGrid,
  List,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { ArticleSummary, LocalUserPreferences, SourceRecord } from '@shared/types';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { useNewsPolling } from '@/hooks/useNewsPolling';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ArticleGridSkeleton } from '@/components/ui/Skeleton';
import { FeaturedStory } from '@/components/news/FeaturedStory';
import { ArticleGrid } from '@/components/news/ArticleGrid';
import { Sidebar } from '@/components/news/Sidebar';
import { NewArticlesBanner } from '@/components/news/NewArticlesBanner';

interface HomePageProps {
  preferences: LocalUserPreferences;
  onUpdatePreferences: (patch: Partial<LocalUserPreferences>) => void;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
  onOfflineCacheFlag: (flag: boolean) => void;
  sources: SourceRecord[];
  tags: Array<{ name: string; slug: string; count: number }>;
}

export function HomePage({
  preferences,
  onUpdatePreferences,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
  onOfflineCacheFlag,
  sources,
  tags,
}: HomePageProps) {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [trending, setTrending] = useState<ArticleSummary[]>([]);
  const [mostRead, setMostRead] = useState<ArticleSummary[]>([]);
  const [aiSection, setAiSection] = useState<ArticleSummary[]>([]);
  const [researchSection, setResearchSection] = useState<ArticleSummary[]>([]);
  const [hardwareSection, setHardwareSection] = useState<ArticleSummary[]>([]);
  const [securitySection, setSecuritySection] = useState<ArticleSummary[]>([]);
  const [activeSource, setActiveSource] = useState('');
  const [activeFeedTab, setActiveFeedTab] = useState<'latest' | 'trending' | 'india'>('latest');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (opts?: { append?: boolean; targetPage?: number; silent?: boolean }) => {
      const targetPage = opts?.targetPage ?? 1;
      if (opts?.append) setLoadingMore(true);
      else if (!opts?.silent) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await api.getNews({
          page: targetPage,
          limit: 18,
          source: activeSource || undefined,
          region: activeFeedTab === 'india' ? 'IN' : undefined,
          sort: activeFeedTab === 'trending' ? 'trending' : 'latest',
        });
        onOfflineCacheFlag(res.fromOfflineCache);

        const hidden = new Set(preferences.hiddenPublishers);
        const filtered = res.data.items.filter((a) => !hidden.has(a.publisherSlug));

        setArticles((prev) => (opts?.append ? [...prev, ...filtered] : filtered));
        setHasMore(res.data.hasMore);
        setPage(targetPage);
        setLastUpdated(res.data.lastUpdatedAt ?? new Date().toISOString());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load latest news right now.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [activeSource, activeFeedTab, onOfflineCacheFlag, preferences.hiddenPublishers]
  );

  useEffect(() => {
    void loadFeed({ targetPage: 1 });
  }, [loadFeed]);

  // Load curated homepage sections once on mount
  useEffect(() => {
    void Promise.allSettled([
      api.getTrending(6).then((r) => setTrending(r.data.items)),
      api.getMostRead(6).then((r) => setMostRead(r.data.items)),
      api.getNews({ category: 'artificial-intelligence', limit: 6 }).then((r) => setAiSection(r.data.items)),
      api.getNews({ category: 'ai-research', limit: 3 }).then((r) => setResearchSection(r.data.items)),
      api.getNews({ category: 'hardware-electronics', limit: 3 }).then((r) => setHardwareSection(r.data.items)),
      api.getNews({ category: 'cybersecurity', limit: 3 }).then((r) => setSecuritySection(r.data.items)),
    ]);
  }, []);

  const latestKnownPub = articles[0]?.publishedAt ?? null;
  const { pendingArticles, clearPending } = useNewsPolling(latestKnownPub, preferences.autoRefreshSeconds);

  const revealPending = () => {
    if (pendingArticles.length === 0) return;
    setArticles((prev) => {
      const seen = new Set(prev.map((a) => a.id));
      const fresh = pendingArticles.filter((a) => !seen.has(a.id));
      return [...fresh, ...prev];
    });
    clearPending();
    setLastUpdated(new Date().toISOString());
  };

  const featured = articles[0] ?? null;
  const feedItems = featured && activeFeedTab === 'latest' && !activeSource ? articles.slice(1) : articles;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      <NewArticlesBanner count={pendingArticles.length} onReveal={revealPending} />

      {/* Top status bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--fg)] sm:text-2xl">
            Today&apos;s AI &amp; Technology Briefing
          </h1>
          <p className="mt-0.5 text-xs text-[var(--fg-subtle)]">
            {lastUpdated
              ? `Last synced ${formatRelativeTime(lastUpdated)} · Automatically refreshed from verified RSS & Atom feeds`
              : 'Connecting to live verified feeds…'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => onUpdatePreferences({ viewMode: 'grid' })}
              aria-label="Grid view"
              className={`rounded-md p-1.5 cursor-pointer ${
                preferences.viewMode === 'grid'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'text-[var(--fg-subtle)] hover:text-[var(--fg)]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ viewMode: 'list' })}
              aria-label="List view"
              className={`rounded-md p-1.5 cursor-pointer ${
                preferences.viewMode === 'list'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'text-[var(--fg-subtle)] hover:text-[var(--fg)]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadFeed({ targetPage: 1, silent: true })}
            disabled={refreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Main layout: content + sidebar */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0 space-y-10">
          {/* Featured story */}
          {loading ? (
            <ArticleGridSkeleton count={6} />
          ) : error ? (
            <EmptyState
              title="Could not load headlines"
              description={error}
              action={
                <Button variant="primary" onClick={() => void loadFeed({ targetPage: 1 })}>
                  Try again
                </Button>
              }
            />
          ) : articles.length === 0 ? (
            <EmptyState
              title="No articles collected yet"
              description="If this is a fresh deployment, trigger your first RSS collection cycle from the Admin Dashboard or wait for the next 5-minute Cron Trigger."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="primary" onClick={() => onNavigate('/admin')}>
                    Open Admin Dashboard
                  </Button>
                  <Button variant="outline" onClick={() => void loadFeed({ targetPage: 1 })}>
                    Check again
                  </Button>
                </div>
              }
            />
          ) : (
            <>
              {featured && activeFeedTab === 'latest' && !activeSource && (
                <FeaturedStory
                  article={featured}
                  bookmarked={isBookmarked(featured.id)}
                  onToggleBookmark={onToggleBookmark}
                  onShare={onShare}
                  onNavigate={onNavigate}
                  timezone={preferences.timezone}
                />
              )}

              {/* Main Feed Tabs */}
              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'latest', label: 'Latest News' },
                        { id: 'trending', label: 'Trending Now' },
                        { id: 'india', label: 'India Tech' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveFeedTab(tab.id)}
                        className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                          activeFeedTab === tab.id
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {activeSource && (
                    <button
                      type="button"
                      onClick={() => setActiveSource('')}
                      className="text-xs font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                    >
                      Filtered by: {activeSource} (clear)
                    </button>
                  )}
                </div>

                <ArticleGrid
                  articles={feedItems}
                  isBookmarked={isBookmarked}
                  onToggleBookmark={onToggleBookmark}
                  onShare={onShare}
                  onNavigate={onNavigate}
                  timezone={preferences.timezone}
                  viewMode={preferences.viewMode}
                  density={preferences.density}
                />

                {hasMore && (
                  <div className="mt-6 flex justify-center">
                    <Button
                      variant="outline"
                      size="lg"
                      disabled={loadingMore}
                      onClick={() => void loadFeed({ append: true, targetPage: page + 1 })}
                    >
                      {loadingMore ? 'Loading more…' : 'Load more stories'}
                    </Button>
                  </div>
                )}
              </section>

              {/* Category Spotlights */}
              {aiSection.length > 0 && (
                <SectionBlock
                  title="Artificial Intelligence"
                  icon={<Sparkles className="h-4.5 w-4.5 text-blue-500" />}
                  onSeeAll={() => onNavigate('/category/artificial-intelligence')}
                >
                  <ArticleGrid
                    articles={aiSection}
                    isBookmarked={isBookmarked}
                    onToggleBookmark={onToggleBookmark}
                    onShare={onShare}
                    onNavigate={onNavigate}
                    timezone={preferences.timezone}
                    density="compact"
                  />
                </SectionBlock>
              )}

              {researchSection.length > 0 && (
                <SectionBlock
                  title="Research Paper Highlights"
                  icon={<FlaskConical className="h-4.5 w-4.5 text-indigo-500" />}
                  onSeeAll={() => onNavigate('/category/ai-research')}
                >
                  <ArticleGrid
                    articles={researchSection}
                    isBookmarked={isBookmarked}
                    onToggleBookmark={onToggleBookmark}
                    onShare={onShare}
                    onNavigate={onNavigate}
                    timezone={preferences.timezone}
                    density="compact"
                  />
                </SectionBlock>
              )}

              {hardwareSection.length > 0 && (
                <SectionBlock
                  title="Mobiles, Laptops & Hardware"
                  icon={<Smartphone className="h-4.5 w-4.5 text-purple-500" />}
                  onSeeAll={() => onNavigate('/category/hardware-electronics')}
                >
                  <ArticleGrid
                    articles={hardwareSection}
                    isBookmarked={isBookmarked}
                    onToggleBookmark={onToggleBookmark}
                    onShare={onShare}
                    onNavigate={onNavigate}
                    timezone={preferences.timezone}
                    density="compact"
                  />
                </SectionBlock>
              )}

              {securitySection.length > 0 && (
                <SectionBlock
                  title="Cybersecurity & Advisories"
                  icon={<ShieldAlert className="h-4.5 w-4.5 text-red-500" />}
                  onSeeAll={() => onNavigate('/category/cybersecurity')}
                >
                  <ArticleGrid
                    articles={securitySection}
                    isBookmarked={isBookmarked}
                    onToggleBookmark={onToggleBookmark}
                    onShare={onShare}
                    onNavigate={onNavigate}
                    timezone={preferences.timezone}
                    density="compact"
                  />
                </SectionBlock>
              )}
            </>
          )}
        </div>

        <Sidebar
          mostRead={mostRead.length > 0 ? mostRead : trending}
          tags={tags}
          sources={sources}
          activeSource={activeSource}
          onSelectSource={(slug) => {
            setActiveSource(slug);
            setPage(1);
          }}
          onNavigate={onNavigate}
        />
      </div>
    </div>
  );
}

function SectionBlock({
  title,
  icon,
  onSeeAll,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  onSeeAll: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-[var(--border)] pt-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-[var(--fg)]">
          {icon || <Cpu className="h-4.5 w-4.5" />}
          {title}
        </h2>
        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
        >
          View all
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
      {children}
    </section>
  );
}
