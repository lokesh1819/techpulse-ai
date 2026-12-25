import type { ArticleSummary, DensityMode, ViewMode } from '@shared/types';
import { ArticleCard } from './ArticleCard';
import { cn } from '@/lib/cn';

interface ArticleGridProps {
  articles: ArticleSummary[];
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (article: ArticleSummary) => void;
  onShare: (article: ArticleSummary) => void;
  onNavigate: (to: string) => void;
  timezone: string;
  viewMode?: ViewMode;
  density?: DensityMode;
  columns?: 2 | 3;
}

export function ArticleGrid({
  articles,
  isBookmarked,
  onToggleBookmark,
  onShare,
  onNavigate,
  timezone,
  viewMode = 'grid',
  density = 'comfortable',
  columns = 3,
}: ArticleGridProps) {
  if (viewMode === 'list') {
    return (
      <div className="space-y-3">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            bookmarked={isBookmarked(article.id)}
            onToggleBookmark={onToggleBookmark}
            onShare={onShare}
            onNavigate={onNavigate}
            timezone={timezone}
            layout="list"
            density={density}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'grid gap-4 sm:gap-5 sm:grid-cols-2',
        columns === 3 && 'xl:grid-cols-3'
      )}
    >
      {articles.map((article) => (
        <ArticleCard
          key={article.id}
          article={article}
          bookmarked={isBookmarked(article.id)}
          onToggleBookmark={onToggleBookmark}
          onShare={onShare}
          onNavigate={onNavigate}
          timezone={timezone}
          layout="grid"
          density={density}
        />
      ))}
    </div>
  );
}
