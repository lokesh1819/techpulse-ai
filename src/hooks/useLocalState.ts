import { useCallback, useState } from 'react';
import type { ArticleSummary, BookmarkEntry, HistoryEntry, LocalUserPreferences } from '@shared/types';
import {
  loadBookmarks,
  loadHistory,
  loadPreferences,
  resetAllLocalData,
  saveBookmarks,
  saveHistory,
  savePreferences,
  DEFAULT_PREFERENCES,
} from '@/lib/storage';
import { api } from '@/lib/api';

export function useLocalState() {
  const [preferences, setPreferencesState] = useState<LocalUserPreferences>(() => loadPreferences());
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => loadBookmarks());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const updatePreferences = useCallback((patch: Partial<LocalUserPreferences>) => {
    setPreferencesState((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const isBookmarked = useCallback((id: string) => bookmarks.some((b) => b.id === id), [bookmarks]);

  const toggleBookmark = useCallback(
    (article: ArticleSummary) => {
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === article.id);
        const next = exists
          ? prev.filter((b) => b.id !== article.id)
          : [
              {
                id: article.id,
                headline: article.headline,
                excerpt: article.excerpt,
                originalUrl: article.originalUrl,
                publisherName: article.publisherName,
                primaryCategory: article.primaryCategory,
                primaryCategoryName: article.primaryCategoryName,
                publishedAt: article.publishedAt,
                thumbnailUrl: article.thumbnailUrl,
                savedAt: new Date().toISOString(),
              },
              ...prev,
            ];
        saveBookmarks(next);
        void api.trackBookmark(article.id, exists ? 'remove' : 'add');
        return next;
      });
    },
    []
  );

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const recordHistory = useCallback((article: ArticleSummary) => {
    setHistory((prev) => {
      const next = [
        {
          id: article.id,
          headline: article.headline,
          publisherName: article.publisherName,
          primaryCategoryName: article.primaryCategoryName,
          originalUrl: article.originalUrl,
          viewedAt: new Date().toISOString(),
        },
        ...prev.filter((h) => h.id !== article.id),
      ].slice(0, 100);
      saveHistory(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const resetAll = useCallback(() => {
    resetAllLocalData();
    setPreferencesState(DEFAULT_PREFERENCES);
    setBookmarks([]);
    setHistory([]);
  }, []);

  return {
    preferences,
    updatePreferences,
    bookmarks,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    history,
    recordHistory,
    clearHistory,
    resetAll,
  };
}
