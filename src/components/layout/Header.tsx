import {
  Bookmark,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Settings,
  Shield,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '@shared/types';
import { Button } from '@/components/ui/Button';
import { SearchBar } from '@/components/news/SearchBar';

interface HeaderProps {
  siteName: string;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  bookmarkCount: number;
  onNavigate: (to: string) => void;
  onOpenMobileMenu: () => void;
  onLogout?: () => void;
}

export function Header({
  siteName,
  themeMode,
  onThemeChange,
  bookmarkCount,
  onNavigate,
  onOpenMobileMenu,
  onLogout,
}: HeaderProps) {
  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    onThemeChange(next);
  };

  const themeIcon =
    themeMode === 'dark' ? (
      <Moon className="h-4 w-4" />
    ) : themeMode === 'light' ? (
      <Sun className="h-4 w-4" />
    ) : (
      <Monitor className="h-4 w-4" />
    );

  const themeLabel =
    themeMode === 'dark' ? 'Dark theme' : themeMode === 'light' ? 'Light theme' : 'System theme';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm theme-transition">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Brand */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex shrink-0 items-center gap-2.5 text-[var(--fg)] no-underline"
        >
          <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-slate-900 dark:bg-blue-600/20 dark:ring-1 dark:ring-blue-500/40">
            <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
              <path
                d="M10 34h10l6-16 8 28 6-12h12"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="52" cy="34" r="4" fill="#38BDF8" />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight">{siteName}</span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-[var(--fg-subtle)] sm:block">
              AI &amp; Tech Wire
            </span>
          </div>
        </a>

        {/* Desktop Search */}
        <div className="mx-auto hidden w-full max-w-md md:block">
          <SearchBar onNavigate={onNavigate} />
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={cycleTheme}
            aria-label={`Switch appearance (current: ${themeLabel})`}
            title={`Theme: ${themeLabel} — click to cycle`}
          >
            {themeIcon}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => onNavigate('/bookmarks')}
            aria-label={`Saved bookmarks (${bookmarkCount})`}
            title="Bookmarks"
          >
            <Bookmark className="h-4 w-4" />
            {bookmarkCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-white">
                {bookmarkCount > 99 ? '99+' : bookmarkCount}
              </span>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNavigate('/settings')}
            aria-label="Reading preferences and settings"
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex"
            onClick={() => onNavigate('/admin')}
            aria-label="Admin dashboard"
            title="Admin Dashboard"
          >
            <Shield className="h-4 w-4" />
          </Button>

          {onLogout && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Search Row */}
      <div className="border-t border-[var(--border)] px-4 py-2 md:hidden">
        <SearchBar onNavigate={onNavigate} />
      </div>
    </header>
  );
}
