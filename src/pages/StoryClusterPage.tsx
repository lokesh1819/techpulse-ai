import { useEffect, useState } from 'react';
import { ArrowLeft, Layers } from 'lucide-react';
import type { ArticleSummary, LocalUserPreferences, StoryCluster } from '@shared/types';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { ArticleGrid } from '@/components/news/ArticleGrid';
import { ArticleGridSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

interface StoryClusterPageProps {
  clusterId: string;
  preferences: LocalUserPreferences;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
}

export function StoryClusterPage({
  clusterId,
  preferences,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
}: StoryClusterPageProps) {
  const [story, setStory] = useState<StoryCluster | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getCluster(clusterId)
      .then((res) => setStory(res.data.story))
      .catch((err) => setError(err instanceof Error ? err.message : 'Story cluster not found'))
      .finally(() => setLoading(false));
  }, [clusterId]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to headlines
      </button>

      {loading ? (
        <ArticleGridSkeleton count={4} />
      ) : error || !story ? (
        <EmptyState title="Story cluster not found" description={error || 'Unable to locate this story group.'} />
      ) : (
        <>
          <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-fg)]">
              <Layers className="h-4 w-4" />
              Covered by {story.sourceCount} independent sources
            </div>
            <h1 className="font-editorial text-2xl font-bold text-[var(--fg)] sm:text-3xl">{story.title}</h1>
            <p className="mt-2 text-xs text-[var(--fg-subtle)]">
              First reported {formatRelativeTime(story.firstPublishedAt)} · Latest update{' '}
              {formatRelativeTime(story.lastPublishedAt)}
            </p>
          </div>

          <ArticleGrid
            articles={story.articles}
            isBookmarked={isBookmarked}
            onToggleBookmark={onToggleBookmark}
            onShare={onShare}
            onNavigate={onNavigate}
            timezone={preferences.timezone}
            viewMode="list"
          />
        </>
      )}
    </div>
  );
}
