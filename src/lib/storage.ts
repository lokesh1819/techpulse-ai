import type { BookmarkEntry, HistoryEntry, LocalUserPreferences } from '@shared/types';
import { APP_CONSTANTS } from '@shared/constants';

const KEYS = {
  prefs: 'techpulse_preferences_v1',
  bookmarks: 'techpulse_bookmarks_v1',
  history: 'techpulse_history_v1',
  recentSearches: 'techpulse_recent_searches_v1',
} as const;

export const DEFAULT_PREFERENCES: LocalUserPreferences = {
  theme: 'system',
  viewMode: 'grid',
  density: 'comfortable',
  timezone: 'Asia/Kolkata',
  favoriteCategories: [],
  favoritePublishers: [],
  hiddenPublishers: [],
  preferredTopics: [],
  autoRefreshSeconds: APP_CONSTANTS.AUTO_REFRESH_SECONDS_DEFAULT,
  notificationsEnabled: false,
  notifyBreaking: true,
  notifyTopics: [],
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadPreferences(): LocalUserPreferences {
  return { ...DEFAULT_PREFERENCES, ...readJson<Partial<LocalUserPreferences>>(KEYS.prefs, {}) };
}

export function savePreferences(prefs: LocalUserPreferences): void {
  writeJson(KEYS.prefs, prefs);
}

export function loadBookmarks(): BookmarkEntry[] {
  return readJson<BookmarkEntry[]>(KEYS.bookmarks, []);
}

export function saveBookmarks(items: BookmarkEntry[]): void {
  writeJson(KEYS.bookmarks, items.slice(0, 200));
}

export function loadHistory(): HistoryEntry[] {
  return readJson<HistoryEntry[]>(KEYS.history, []);
}

export function saveHistory(items: HistoryEntry[]): void {
  writeJson(KEYS.history, items.slice(0, 100));
}

export function loadRecentSearches(): string[] {
  return readJson<string[]>(KEYS.recentSearches, []);
}

export function addRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (!clean) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  writeJson(KEYS.recentSearches, next);
  return next;
}

export function clearRecentSearches(): void {
  writeJson(KEYS.recentSearches, []);
}

export function resetAllLocalData(): void {
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
