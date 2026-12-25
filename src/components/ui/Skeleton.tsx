import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-[var(--surface-subtle)]', className)}
    />
  );
}

export function ArticleGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <Skeleton className="mb-4 aspect-[16/9] w-full rounded-xl" />
          <Skeleton className="mb-2.5 h-4 w-20 rounded-full" />
          <Skeleton className="mb-2 h-5 w-full" />
          <Skeleton className="mb-3 h-5 w-4/5" />
          <Skeleton className="mb-1.5 h-3.5 w-full" />
          <Skeleton className="mb-4 h-3.5 w-2/3" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}
