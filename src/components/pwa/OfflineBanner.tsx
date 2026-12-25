import { WifiOff } from 'lucide-react';

export function OfflineBanner({ offline, staleCache }: { offline: boolean; staleCache?: boolean }) {
  if (!offline && !staleCache) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-500/30 bg-[var(--warning-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--warning)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5" />
        {offline
          ? 'You are offline. Displaying cached articles and saved bookmarks — live updates are paused.'
          : 'Showing cached articles because the live feed is temporarily unavailable.'}
      </span>
    </div>
  );
}
