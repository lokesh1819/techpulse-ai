import { useEffect, useState } from 'react';
import type { ArticleSummary, SourceRecord } from '@shared/types';
import { api } from '@/lib/api';
import { useTheme } from '@/hooks/useTheme';
import { useRouter } from '@/hooks/useRouter';
import { useLocalState } from '@/hooks/useLocalState';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { Header } from '@/components/layout/Header';
import { CategoryNav } from '@/components/layout/CategoryNav';
import { BreakingTicker } from '@/components/layout/BreakingTicker';
import { MobileMenu } from '@/components/layout/MobileMenu';
import { Footer } from '@/components/layout/Footer';
import { ShareDialog } from '@/components/news/ShareDialog';
import { OfflineBanner } from '@/components/pwa/OfflineBanner';
import { HomePage } from '@/pages/HomePage';
import { CategoryPage } from '@/pages/CategoryPage';
import { SearchPage } from '@/pages/SearchPage';
import { ArticlePage } from '@/pages/ArticlePage';
import { StoryClusterPage } from '@/pages/StoryClusterPage';
import { BookmarksPage } from '@/pages/BookmarksPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StatusPage } from '@/pages/StatusPage';
import { LegalPage } from '@/pages/LegalPage';
import { AdminPage } from '@/pages/AdminPage';
import { LoginGatePage } from '@/pages/LoginGatePage';

const LEGAL_ROUTES = new Set([
  'about',
  'contact',
  'privacy',
  'terms',
  'disclaimer',
  'copyright',
  'cookies',
  'editorial-policy',
  'report',
]);

export function App() {
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const { pathname, search, navigate } = useRouter();
  const online = useOnlineStatus();
  const {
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
  } = useLocalState();

  const [authState, setAuthState] = useState<'checking' | 'unauthenticated' | 'authenticated'>('checking');
  const [siteName, setSiteName] = useState('TechPulse AI');
  const [announcement, setAnnouncement] = useState('');
  const [breaking, setBreaking] = useState<ArticleSummary[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [tags, setTags] = useState<Array<{ name: string; slug: string; count: number }>>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareArticle, setShareArticle] = useState<ArticleSummary | null>(null);
  const [staleCache, setStaleCache] = useState(false);

  useEffect(() => {
    api
      .adminMe()
      .then((res) => {
        setAuthState(res.data.authenticated ? 'authenticated' : 'unauthenticated');
      })
      .catch(() => {
        setAuthState('unauthenticated');
      });
  }, []);

  useEffect(() => {
    if (authState !== 'authenticated') return;
    void Promise.allSettled([
      api.getSettings().then((r) => {
        setSiteName(r.data.settings.siteName || 'TechPulse AI');
        setAnnouncement(r.data.settings.announcementBanner || '');
      }),
      api.getBreaking(8).then((r) => setBreaking(r.data.items)),
      api.getSources().then((r) => setSources(r.data.items)),
      api.getTags().then((r) => setTags(r.data.items)),
    ]);
  }, [authState]);

  const handleLogout = async () => {
    await api.adminLogout().catch(() => {});
    setAuthState('unauthenticated');
    setBreaking([]);
    setSources([]);
    setTags([]);
    navigate('/');
  };

  if (authState === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--fg-subtle)]">
        Checking session…
      </div>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <LoginGatePage
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        onAuthenticated={() => setAuthState('authenticated')}
      />
    );
  }

  // Route matching
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const categoryMatch = /^\/category\/([a-z0-9-]+)$/.exec(cleanPath);
  const articleMatch = /^\/article\/([a-zA-Z0-9_-]+)$/.exec(cleanPath);
  const storyMatch = /^\/story\/([a-zA-Z0-9_-]+)$/.exec(cleanPath);
  const legalKey = cleanPath.slice(1);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)] theme-transition">
      <OfflineBanner offline={!online} staleCache={staleCache} />

      {announcement && (
        <div className="bg-[var(--accent)] px-4 py-1.5 text-center text-xs font-medium text-white">
          {announcement}
        </div>
      )}

      <Header
        siteName={siteName}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        bookmarkCount={bookmarks.length}
        onNavigate={navigate}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onLogout={() => void handleLogout()}
      />

      <CategoryNav currentPath={cleanPath} onNavigate={navigate} />

      {cleanPath === '/' && <BreakingTicker items={breaking} onNavigate={navigate} />}

      <main id="main-content" className="flex-1">
        {cleanPath === '/' && (
          <HomePage
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onShare={setShareArticle}
            onNavigate={navigate}
            onOfflineCacheFlag={setStaleCache}
            sources={sources}
            tags={tags}
          />
        )}

        {categoryMatch && (
          <CategoryPage
            slug={categoryMatch[1]}
            preferences={preferences}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onShare={setShareArticle}
            onNavigate={navigate}
          />
        )}

        {cleanPath === '/search' && (
          <SearchPage
            search={search}
            preferences={preferences}
            sources={sources}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onShare={setShareArticle}
            onNavigate={navigate}
          />
        )}

        {articleMatch && (
          <ArticlePage
            articleId={articleMatch[1]}
            preferences={preferences}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onRecordHistory={recordHistory}
            onShare={setShareArticle}
            onNavigate={navigate}
          />
        )}

        {storyMatch && (
          <StoryClusterPage
            clusterId={storyMatch[1]}
            preferences={preferences}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onShare={setShareArticle}
            onNavigate={navigate}
          />
        )}

        {cleanPath === '/bookmarks' && (
          <BookmarksPage
            bookmarks={bookmarks}
            history={history}
            onRemoveBookmark={removeBookmark}
            onClearHistory={clearHistory}
            onNavigate={navigate}
          />
        )}

        {cleanPath === '/settings' && (
          <SettingsPage
            themeMode={themeMode}
            onThemeChange={setThemeMode}
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            sources={sources}
            onResetAll={resetAll}
          />
        )}

        {cleanPath === '/status' && <StatusPage timezone={preferences.timezone} />}

        {cleanPath === '/admin' && <AdminPage />}

        {LEGAL_ROUTES.has(legalKey) && <LegalPage pageKey={legalKey} search={search} />}

        {/* Fallback route */}
        {cleanPath !== '/' &&
          !categoryMatch &&
          !articleMatch &&
          !storyMatch &&
          cleanPath !== '/search' &&
          cleanPath !== '/bookmarks' &&
          cleanPath !== '/settings' &&
          cleanPath !== '/status' &&
          cleanPath !== '/admin' &&
          !LEGAL_ROUTES.has(legalKey) && (
            <HomePage
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              isBookmarked={isBookmarked}
              onToggleBookmark={toggleBookmark}
              onShare={setShareArticle}
              onNavigate={navigate}
              onOfflineCacheFlag={setStaleCache}
              sources={sources}
              tags={tags}
            />
          )}
      </main>

      <Footer siteName={siteName} onNavigate={navigate} />

      <MobileMenu open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} onNavigate={navigate} />

      <ShareDialog article={shareArticle} onClose={() => setShareArticle(null)} />
    </div>
  );
}
