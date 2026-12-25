import { ArrowUp } from 'lucide-react';

interface NewArticlesBannerProps {
  count: number;
  onReveal: () => void;
}

export function NewArticlesBanner({ count, onReveal }: NewArticlesBannerProps) {
  if (count <= 0) return null;

  return (
    <div className="sticky top-[74px] z-20 flex justify-center py-2 pointer-events-none">
      <button
        type="button"
        onClick={onReveal}
        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
      >
        <ArrowUp className="h-3.5 w-3.5" />
        {count} new {count === 1 ? 'article' : 'articles'} available — click to show
      </button>
    </div>
  );
}
