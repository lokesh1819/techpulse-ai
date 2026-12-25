import { COMMON_TIMEZONES } from '@shared/constants';
import type { LocalUserPreferences, SourceRecord, ThemeMode } from '@shared/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface SettingsPageProps {
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  preferences: LocalUserPreferences;
  onUpdatePreferences: (patch: Partial<LocalUserPreferences>) => void;
  sources: SourceRecord[];
  onResetAll: () => void;
}

export function SettingsPage({
  themeMode,
  onThemeChange,
  preferences,
  onUpdatePreferences,
  sources,
  onResetAll,
}: SettingsPageProps) {
  const toggleHiddenSource = (slug: string) => {
    const exists = preferences.hiddenPublishers.includes(slug);
    const next = exists
      ? preferences.hiddenPublishers.filter((s) => s !== slug)
      : [...preferences.hiddenPublishers, slug];
    onUpdatePreferences({ hiddenPublishers: next });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--fg)]">Preferences &amp; Personalization</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          All settings are stored locally on your device. No account or tracking cookies are required.
        </p>
      </div>

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-semibold text-[var(--fg)]">Appearance</h2>
        <div className="grid grid-cols-3 gap-2">
          {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onThemeChange(mode)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium capitalize cursor-pointer ${
                themeMode === mode
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]'
              }`}
            >
              {mode === 'system' ? 'System Default' : `${mode} Mode`}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-semibold text-[var(--fg)]">Reading Layout &amp; Updates</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--fg)]">Default view</span>
            <select
              value={preferences.viewMode}
              onChange={(e) => onUpdatePreferences({ viewMode: e.target.value as 'grid' | 'list' })}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="grid">Card Grid</option>
              <option value="list">Compact Headline List</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--fg)]">Density</span>
            <select
              value={preferences.density}
              onChange={(e) => onUpdatePreferences({ density: e.target.value as 'comfortable' | 'compact' })}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--fg)]">Display Timezone</span>
            <select
              value={preferences.timezone}
              onChange={(e) => onUpdatePreferences({ timezone: e.target.value })}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--fg)]">Live Check Interval</span>
            <select
              value={String(preferences.autoRefreshSeconds)}
              onChange={(e) => onUpdatePreferences({ autoRefreshSeconds: Number(e.target.value) })}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="30">Every 30 seconds</option>
              <option value="45">Every 45 seconds</option>
              <option value="60">Every 60 seconds</option>
              <option value="0">Manual refresh only</option>
            </select>
          </label>
        </div>
      </Card>

      {sources.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-[var(--fg)]">Mute Publishers</h2>
          <p className="text-xs text-[var(--fg-subtle)]">
            Hide specific sources from your personal homepage feed without affecting anyone else.
          </p>
          <div className="flex flex-wrap gap-2">
            {sources.map((src) => {
              const hidden = preferences.hiddenPublishers.includes(src.slug);
              return (
                <button
                  key={src.slug}
                  type="button"
                  onClick={() => toggleHiddenSource(src.slug)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                    hidden
                      ? 'border-red-500/40 bg-[var(--danger-soft)] text-[var(--danger)] line-through'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]'
                  }`}
                >
                  {src.name}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--fg)]">Reset Local Data</h2>
          <p className="text-xs text-[var(--fg-subtle)]">
            Clears saved bookmarks, reading history, muted publishers, and theme preferences.
          </p>
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            if (window.confirm('Clear all locally saved bookmarks, history, and preferences?')) {
              onResetAll();
            }
          }}
        >
          Reset Everything
        </Button>
      </Card>
    </div>
  );
}
