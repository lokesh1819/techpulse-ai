import { useEffect, useRef, useState } from 'react';
import type { ArticleSummary } from '@shared/types';
import { api } from '@/lib/api';

/**
 * Gently polls for newly published articles without interrupting scroll position
 * or reloading the page. Surfaces a non-intrusive "New articles available" pill.
 */
export function useNewsPolling(latestKnownPublishedAt: string | null, intervalSeconds: number) {
  const [pendingArticles, setPendingArticles] = useState<ArticleSummary[]>([]);
  const knownRef = useRef(latestKnownPublishedAt);
  knownRef.current = latestKnownPublishedAt;

  useEffect(() => {
    if (!intervalSeconds || intervalSeconds < 20 || !latestKnownPublishedAt) return;

    const timer = window.setInterval(async () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      try {
        const res = await api.getNews({ since: knownRef.current || undefined, limit: 15 });
        if (res.data.items.length > 0) {
          setPendingArticles((prev) => {
            const seen = new Set(prev.map((a) => a.id));
            const additions = res.data.items.filter((a) => !seen.has(a.id));
            return additions.length > 0 ? [...additions, ...prev] : prev;
          });
        }
      } catch {
        // Silent background failure — retry next cycle
      }
    }, intervalSeconds * 1000);

    return () => window.clearInterval(timer);
  }, [intervalSeconds, latestKnownPublishedAt]);

  const clearPending = () => setPendingArticles([]);

  return { pendingArticles, clearPending };
}
