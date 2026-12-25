import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  AdminOverviewMetrics,
  ArticleSummary,
  CategoryRecord,
  ReportRecord,
  SourceRecord,
} from '@shared/types';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

type AdminTab = 'overview' | 'sources' | 'articles' | 'categories' | 'users' | 'reports' | 'logs' | 'settings';

export function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [articles, setArticles] = useState<Array<ArticleSummary & { isHidden: boolean }>>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [collecting, setCollecting] = useState(false);

  // New source form
  const [newSrcName, setNewSrcName] = useState('');
  const [newSrcWebsite, setNewSrcWebsite] = useState('');
  const [newSrcFeed, setNewSrcFeed] = useState('');
  const [newSrcGroup, setNewSrcGroup] = useState('technology');
  const [testResult, setTestResult] = useState<string | null>(null);

  // New category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState('artificial-intelligence');
  const [newCatKeywords, setNewCatKeywords] = useState('');

  // Site settings form
  const [siteNameSetting, setSiteNameSetting] = useState('TechPulse AI');
  const [siteTaglineSetting, setSiteTaglineSetting] = useState('');
  const [announcementSetting, setAnnouncementSetting] = useState('');
  const [retentionDaysSetting, setRetentionDaysSetting] = useState('45');
  const [maxSourcesSetting, setMaxSourcesSetting] = useState('6');

  // Users management
  const [usersList, setUsersList] = useState<Array<{ id: number; username: string; role: 'admin' | 'editor'; createdAt: string; lastLoginAt: string | null }>>([]);
  const [ownerUsername, setOwnerUsername] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'editor'>('editor');
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);

  useEffect(() => {
    api
      .adminMe()
      .then((res) => {
        if (res.data.authenticated && res.data.user) {
          setUser(res.data.user);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [m, s, a, c, r, st, u] = await Promise.all([
        api.adminMetrics(),
        api.adminSources(),
        api.adminArticles(),
        api.adminCategories(),
        api.adminReports(),
        api.getSettings(),
        api.adminUsers(),
      ]);
      setMetrics(m.data.metrics);
      setSources(s.data.items);
      setArticles(a.data.items);
      setCategories(c.data.items);
      setReports(r.data.items);
      setSiteNameSetting(st.data.settings.siteName);
      setSiteTaglineSetting(st.data.settings.siteTagline);
      setAnnouncementSetting(st.data.settings.announcementBanner);
      setRetentionDaysSetting(String(st.data.settings.articleRetentionDays));
      setMaxSourcesSetting(String(st.data.settings.maxSourcesPerRun));
      setUsersList(u.data.items);
      setOwnerUsername(u.data.ownerUsername);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load admin data.');
    }
  }, []);

  useEffect(() => {
    if (user) void refreshData();
  }, [user, refreshData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await api.adminLogin(username, password);
      setUser(res.data.user);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setUser(null);
    setMetrics(null);
  };

  const runManualCollect = async (sourceId?: number) => {
    setCollecting(true);
    setFeedback(null);
    try {
      const res = await api.adminCollect(sourceId ? { sourceId } : { maxSources: 6 });
      const s = res.data.summary;
      setFeedback(
        `Collection finished (${s.durationMs}ms): polled ${s.sourcesPolled} source(s), inserted ${s.insertedTotal}, skipped ${s.duplicatesTotal} duplicates, errors ${s.errorsTotal}.`
      );
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Collection failed.');
    } finally {
      setCollecting(false);
    }
  };

  const runCleanup = async () => {
    const res = await api.adminCleanup();
    const r = res.data.result;
    setFeedback(`Cleanup complete: removed ${r.deletedArticles} old articles, ${r.deletedLogs} logs, ${r.deletedRateLimits} rate-limit rows.`);
    await refreshData();
  };

  const handleTestFeed = async () => {
    if (!newSrcFeed.trim()) return;
    setTestResult('Testing feed…');
    try {
      const res = await api.adminTestFeed(newSrcFeed.trim());
      if (res.data.ok) {
        setTestResult(`Valid ${res.data.format?.toUpperCase()} feed "${res.data.title}" (${res.data.itemCount} items, ${res.data.latencyMs}ms).`);
      } else {
        setTestResult(`Failed: ${res.data.error}`);
      }
    } catch (err) {
      setTestResult(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleAddSource = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateSource({
        name: newSrcName,
        websiteUrl: newSrcWebsite,
        feedUrl: newSrcFeed,
        group: newSrcGroup,
        defaultCategorySlug: newSrcGroup === 'ai-research' ? 'artificial-intelligence' : newSrcGroup === 'cybersecurity' ? 'cybersecurity' : 'technology',
      });
      setNewSrcName('');
      setNewSrcWebsite('');
      setNewSrcFeed('');
      setTestResult(null);
      setFeedback('Source added successfully.');
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not add source');
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateCategory({
        name: newCatName,
        groupSlug: newCatGroup,
        keywords: newCatKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        showInNav: false,
      });
      setNewCatName('');
      setNewCatKeywords('');
      setFeedback('Category created.');
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not create category');
    }
  };

  if (!authChecked) {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[var(--fg-subtle)]">Checking session…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--fg)]">Admin Sign In</h1>
              <p className="text-xs text-[var(--fg-subtle)]">Protected via PBKDF2-SHA256 &amp; signed HttpOnly cookies</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Username</span>
              <Input
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Password</span>
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {loginError && <p className="text-xs font-medium text-[var(--danger)]">{loginError}</p>}
            <Button type="submit" variant="primary" className="w-full">
              Sign in
            </Button>
          </form>

          <p className="mt-4 text-[11px] leading-relaxed text-[var(--fg-subtle)]">
            No default credentials are hardcoded. Set <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD_HASH</code>,
            and <code>SESSION_SECRET</code> via Wrangler secrets or <code>.dev.vars</code>.
          </p>
        </Card>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="p-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)]">
            <Shield className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-bold text-[var(--fg)]">Administrator Access Required</h1>
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            You are signed in as <strong>{user.username}</strong> ({user.role}). Only administrators can manage
            users, feeds, categories, and site settings.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--fg)]">
            <Shield className="h-5 w-5 text-[var(--accent)]" />
            Admin Dashboard
          </h1>
          <p className="text-xs text-[var(--fg-subtle)]">
            Signed in as <strong>{user.username}</strong> ({user.role})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" disabled={collecting} onClick={() => void runManualCollect()}>
            <Play className="h-3.5 w-3.5" />
            {collecting ? 'Collecting…' : 'Run Collection Now'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void runCleanup()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Cleanup Old Data
          </Button>
          <a
            href="/api/admin/export"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)] no-underline hover:bg-[var(--surface-subtle)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </a>
          <Button variant="ghost" size="sm" onClick={() => void handleLogout()}>
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-blue-500/25 bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--accent-fg)]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-[var(--border)] pb-2">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'sources', label: `Sources (${sources.length})` },
            { id: 'articles', label: `Articles (${articles.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'users', label: `Users (${usersList.length + (ownerUsername ? 1 : 0)})` },
            { id: 'reports', label: `Reports (${reports.length})` },
            { id: 'logs', label: 'Collection Logs' },
            { id: 'settings', label: 'Settings' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && metrics && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Total Articles" value={String(metrics.system.totalArticles)} />
            <StatTile label="Collected Today" value={String(metrics.system.articlesToday)} />
            <StatTile label="Active / Healthy Sources" value={`${metrics.system.healthySources}/${metrics.system.activeSources}`} />
            <StatTile label="Open Reports" value={String(metrics.openReports)} />
          </div>

          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
              <Activity className="h-4 w-4 text-[var(--accent)]" />
              Cloudflare Free-Tier Consumption Estimates
            </h2>
            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-[var(--surface-subtle)] p-3">
                <p className="text-[var(--fg-subtle)]">Estimated Daily Writes</p>
                <p className="mt-1 font-bold text-[var(--fg)]">
                  ~{metrics.estimatedDailyWrites.toLocaleString()} / {metrics.freeTierLimits.d1WritesPerDay.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] p-3">
                <p className="text-[var(--fg-subtle)]">Scheduled Subrequests / Day</p>
                <p className="mt-1 font-bold text-[var(--fg)]">
                  ~{metrics.estimatedDailySubrequests.toLocaleString()} (max 50/run)
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] p-3">
                <p className="text-[var(--fg-subtle)]">D1 Reads Limit</p>
                <p className="mt-1 font-bold text-[var(--fg)]">
                  {metrics.freeTierLimits.d1ReadsPerDay.toLocaleString()} / day
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] p-3">
                <p className="text-[var(--fg-subtle)]">Estimated Stored Rows</p>
                <p className="mt-1 font-bold text-[var(--fg)]">~{metrics.estimatedDbRows.toLocaleString()}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'sources' && (
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[var(--fg)]">
              <Plus className="h-4 w-4" />
              Add Verified RSS / Atom Source
            </h2>
            <form onSubmit={handleAddSource} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input required placeholder="Source Name" value={newSrcName} onChange={(e) => setNewSrcName(e.target.value)} />
              <Input required type="url" placeholder="Website URL (https://...)" value={newSrcWebsite} onChange={(e) => setNewSrcWebsite(e.target.value)} />
              <Input required type="url" placeholder="RSS / Atom Feed URL" value={newSrcFeed} onChange={(e) => setNewSrcFeed(e.target.value)} />
              <select
                value={newSrcGroup}
                onChange={(e) => setNewSrcGroup(e.target.value)}
                className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
              >
                <option value="ai-research">AI &amp; Research</option>
                <option value="technology">Technology</option>
                <option value="hardware">Hardware</option>
                <option value="india-tech">India Tech</option>
                <option value="cybersecurity">Cybersecurity</option>
              </select>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => void handleTestFeed()}>
                  Test Feed URL
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add Source
                </Button>
                {testResult && <span className="self-center text-xs text-[var(--fg-muted)]">{testResult}</span>}
              </div>
            </form>
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
                <tr>
                  <th className="p-3">Source</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Interval</th>
                  <th className="p-3">Collected</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {sources.map((src) => (
                  <tr key={src.id}>
                    <td className="p-3">
                      <p className="font-semibold text-[var(--fg)]">{src.name}</p>
                      <p className="truncate max-w-xs text-[11px] text-[var(--fg-subtle)]">{src.feedUrl}</p>
                      {src.lastError && <p className="mt-1 text-[11px] text-[var(--danger)]">{src.lastError}</p>}
                    </td>
                    <td className="p-3">
                      <Badge variant={!src.enabled ? 'outline' : src.consecutiveFailures >= 3 ? 'danger' : src.consecutiveFailures > 0 ? 'warning' : 'success'}>
                        {!src.enabled ? 'Disabled' : src.consecutiveFailures >= 3 ? `Failed (${src.consecutiveFailures})` : src.consecutiveFailures > 0 ? 'Retry' : 'Healthy'}
                      </Badge>
                    </td>
                    <td className="p-3 text-[var(--fg-muted)]">{src.pollIntervalMinutes}m</td>
                    <td className="p-3 text-[var(--fg-muted)]">{src.articlesCollected}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => void runManualCollect(src.id)}>
                          Poll
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await api.adminUpdateSource(src.id, { enabled: !src.enabled });
                            await refreshData();
                          }}
                        >
                          {src.enabled ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${src.name}`}
                          onClick={async () => {
                            if (window.confirm(`Delete source ${src.name}?`)) {
                              await api.adminDeleteSource(src.id);
                              await refreshData();
                            }
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'articles' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
              <tr>
                <th className="p-3">Headline</th>
                <th className="p-3">Publisher</th>
                <th className="p-3">Category</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {articles.map((art) => (
                <tr key={art.id} className={art.isHidden ? 'opacity-50' : ''}>
                  <td className="p-3 max-w-md font-medium text-[var(--fg)]">{art.headline}</td>
                  <td className="p-3 text-[var(--fg-muted)]">{art.publisherName}</td>
                  <td className="p-3"><Badge variant="accent">{art.primaryCategoryName}</Badge></td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Toggle Featured / Editor Pick"
                        onClick={async () => {
                          await api.adminUpdateArticle(art.id, { isEditorsPick: !art.isEditorsPick });
                          await refreshData();
                        }}
                      >
                        <Star className={`h-3.5 w-3.5 ${art.isEditorsPick ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title={art.isHidden ? 'Unhide' : 'Hide'}
                        onClick={async () => {
                          await api.adminUpdateArticle(art.id, { isHidden: !art.isHidden });
                          await refreshData();
                        }}
                      >
                        {art.isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete article"
                        onClick={async () => {
                          await api.adminDeleteArticle(art.id);
                          await refreshData();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'categories' && (
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-[var(--fg)]">Create Category</h2>
            <form onSubmit={handleAddCategory} className="grid gap-3 sm:grid-cols-3">
              <Input required placeholder="Category Name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
              <select
                value={newCatGroup}
                onChange={(e) => setNewCatGroup(e.target.value)}
                className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
              >
                <option value="artificial-intelligence">Artificial Intelligence</option>
                <option value="technology">Technology</option>
                <option value="hardware-electronics">Electronics &amp; Hardware</option>
              </select>
              <Input placeholder="Keywords (comma separated)" value={newCatKeywords} onChange={(e) => setNewCatKeywords(e.target.value)} />
              <Button type="submit" variant="primary" size="sm" className="w-fit">
                Add Category
              </Button>
            </form>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Card key={cat.slug} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[var(--fg)]">{cat.name}</span>
                  <Badge variant="outline">{cat.groupSlug}</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--fg-subtle)]">Keywords: {cat.keywords.slice(0, 5).join(', ') || '—'}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-1 flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
              <UserPlus className="h-4 w-4 text-[var(--accent)]" />
              Add New User (Works from Any Device)
            </h2>
            <p className="mb-4 text-xs text-[var(--fg-subtle)]">
              Users added here are stored hashed in Neon Postgres and can sign in immediately from any phone,
              tablet, or computer — no redeployment or Vercel settings needed.
            </p>
            <form
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setFeedback(null);
                try {
                  await api.adminCreateUser({
                    username: newUserName.trim(),
                    password: newUserPassword,
                    role: newUserRole,
                  });
                  setFeedback(`Added user "${newUserName.trim()}" (${newUserRole}). They can log in immediately!`);
                  setNewUserName('');
                  setNewUserPassword('');
                  setNewUserRole('editor');
                  await refreshData();
                } catch (err) {
                  setFeedback(err instanceof Error ? err.message : 'Could not add user');
                }
              }}
            >
              <Input
                required
                placeholder="Username (e.g. rahul)"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
              />
              <div className="relative">
                <Input
                  required
                  minLength={6}
                  type={showNewUserPassword ? 'text' : 'password'}
                  placeholder="Password (min 6 chars)"
                  className="pr-10"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowNewUserPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2.5 text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {showNewUserPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as 'admin' | 'editor')}
                className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
              >
                <option value="editor">Reader / Editor (can view portal only)</option>
                <option value="admin">Admin (full control + manage users)</option>
              </select>
              <Button type="submit" variant="primary">
                Add User
              </Button>
            </form>
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
                <tr>
                  <th className="p-3">Username</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Last Login</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {ownerUsername && (
                  <tr>
                    <td className="p-3 font-semibold text-[var(--fg)]">{ownerUsername}</td>
                    <td className="p-3">
                      <Badge variant="accent">owner (env)</Badge>
                    </td>
                    <td className="p-3 text-[var(--fg-subtle)]">Managed via Vercel Env</td>
                    <td className="p-3 text-[11px] text-[var(--fg-subtle)]">Always active</td>
                  </tr>
                )}
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-semibold text-[var(--fg)]">{u.username}</td>
                    <td className="p-3">
                      <select
                        value={u.role}
                        aria-label={`Role for ${u.username}`}
                        onChange={async (e) => {
                          await api.adminUpdateUser(u.id, { role: e.target.value as 'admin' | 'editor' });
                          setFeedback(`Updated role for ${u.username}.`);
                          await refreshData();
                        }}
                        className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-xs"
                      >
                        <option value="editor">editor (read only)</option>
                        <option value="admin">admin (full)</option>
                      </select>
                    </td>
                    <td className="p-3 text-[var(--fg-subtle)]">
                      {u.lastLoginAt ? formatRelativeTime(u.lastLoginAt) : 'Never logged in'}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            const nextPw = window.prompt(`Enter a new password (min 6 chars) for "${u.username}":`);
                            if (!nextPw) return;
                            try {
                              await api.adminUpdateUser(u.id, { password: nextPw });
                              setFeedback(`Password reset for "${u.username}".`);
                            } catch (err) {
                              setFeedback(err instanceof Error ? err.message : 'Failed to reset password');
                            }
                          }}
                        >
                          Reset Password
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${u.username}`}
                          onClick={async () => {
                            if (window.confirm(`Delete user "${u.username}"? They will lose access immediately.`)) {
                              await api.adminDeleteUser(u.id);
                              setFeedback(`Deleted user "${u.username}".`);
                              await refreshData();
                            }
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'reports' && (
        <Card className="overflow-x-auto">
          {reports.length === 0 ? (
            <p className="p-6 text-sm text-[var(--fg-subtle)]">No user reports submitted yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
                <tr>
                  <th className="p-3">Type</th>
                  <th className="p-3">Reporter</th>
                  <th className="p-3">Message</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {reports.map((rep) => (
                  <tr key={rep.id}>
                    <td className="p-3"><Badge variant={rep.reportType === 'copyright' || rep.reportType === 'takedown' ? 'danger' : 'outline'}>{rep.reportType}</Badge></td>
                    <td className="p-3">{rep.reporterName} ({rep.reporterEmail})</td>
                    <td className="p-3 max-w-md">{rep.message}</td>
                    <td className="p-3">
                      <select
                        value={rep.status}
                        onChange={async (e) => {
                          await api.adminUpdateReport(rep.id, e.target.value);
                          await refreshData();
                        }}
                        className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="reviewing">Reviewing</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {tab === 'logs' && metrics && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-subtle)]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Source</th>
                <th className="p-3">Status</th>
                <th className="p-3">Fetched</th>
                <th className="p-3">Inserted</th>
                <th className="p-3">Dup</th>
                <th className="p-3">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {metrics.recentLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3 text-[var(--fg-subtle)]">{formatRelativeTime(log.createdAt)}</td>
                  <td className="p-3 font-medium text-[var(--fg)]">{log.sourceName || 'Batch'}</td>
                  <td className="p-3">
                    <Badge variant={log.status === 'error' ? 'danger' : log.status === 'not_modified' ? 'outline' : 'success'}>
                      {log.status}
                    </Badge>
                  </td>
                  <td className="p-3">{log.fetchedCount}</td>
                  <td className="p-3">{log.insertedCount}</td>
                  <td className="p-3">{log.duplicateCount}</td>
                  <td className="p-3">{log.durationMs}ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'settings' && (
        <Card className="max-w-2xl p-5">
          <h2 className="mb-4 text-sm font-bold text-[var(--fg)]">Site &amp; Automation Settings</h2>
          <form
            className="space-y-3.5"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.adminUpdateSettings({
                  siteName: siteNameSetting,
                  siteTagline: siteTaglineSetting,
                  announcementBanner: announcementSetting,
                  articleRetentionDays: retentionDaysSetting,
                  maxSourcesPerRun: maxSourcesSetting,
                });
                setFeedback('Site settings updated.');
              } catch (err) {
                setFeedback(err instanceof Error ? err.message : 'Failed to update settings');
              }
            }}
          >
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Portal Name</span>
              <Input value={siteNameSetting} onChange={(e) => setSiteNameSetting(e.target.value)} />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Tagline</span>
              <Input value={siteTaglineSetting} onChange={(e) => setSiteTaglineSetting(e.target.value)} />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Top Announcement Banner (leave empty to hide)</span>
              <Input value={announcementSetting} onChange={(e) => setAnnouncementSetting(e.target.value)} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
                <span>Article Retention (days)</span>
                <Input type="number" min={7} max={365} value={retentionDaysSetting} onChange={(e) => setRetentionDaysSetting(e.target.value)} />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
                <span>Max Sources Per Cron Run</span>
                <Input type="number" min={1} max={15} value={maxSourcesSetting} onChange={(e) => setMaxSourcesSetting(e.target.value)} />
              </label>
            </div>
            <Button type="submit" variant="primary" size="sm">
              Save Settings
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-[var(--fg-subtle)]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[var(--fg)]">{value}</p>
    </Card>
  );
}
