import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Moon, Sun, Monitor } from 'lucide-react';
import type { ThemeMode } from '@shared/types';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface LoginGatePageProps {
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  onAuthenticated: (user: { username: string; role: string }) => void;
}

export function LoginGatePage({ themeMode, onThemeChange, onAuthenticated }: LoginGatePageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    onThemeChange(order[(order.indexOf(themeMode) + 1) % order.length]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.adminLogin(username.trim(), password);
      onAuthenticated(res.data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--fg)] theme-transition">
      <div className="fixed right-4 top-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={cycleTheme}
          aria-label="Switch appearance"
          title="Switch light/dark/system theme"
        >
          {themeMode === 'dark' ? (
            <Moon className="h-4 w-4" />
          ) : themeMode === 'light' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Monitor className="h-4 w-4" />
          )}
        </Button>
      </div>

      <Card className="w-full max-w-sm p-6 sm:p-8 shadow-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 dark:bg-blue-600/20 dark:ring-1 dark:ring-blue-500/40">
            <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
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
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--fg)]">TechPulse AI</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
            <Lock className="h-3.5 w-3.5" />
            Private portal — sign in to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5 text-xs font-medium text-[var(--fg-muted)]">
            <span>Username</span>
            <Input
              autoComplete="username"
              autoFocus
              required
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-[var(--fg-muted)]">
            <span>Password</span>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="Enter password"
                className="pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2.5 text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/25 bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger)]">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in to TechPulse AI'}
          </Button>
        </form>

        <p className="mt-5 text-center text-[11px] text-[var(--fg-subtle)]">
          Protected with PBKDF2-SHA256 &amp; signed HttpOnly session cookies.
        </p>
      </Card>
    </div>
  );
}
