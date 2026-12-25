import type {
  AdminOverviewMetrics,
  ArticleDetail,
  ArticleSummary,
  CategoryRecord,
  CollectionLogRecord,
  PaginatedResponse,
  ReportPayload,
  ReportRecord,
  SearchFilters,
  SiteSettings,
  SourceRecord,
  StoryCluster,
  SystemStatus,
} from '@shared/types';

export interface ApiResult<T> {
  data: T;
  fromOfflineCache: boolean;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const fromOfflineCache = res.headers.get('X-TechPulse-Offline-Cache') === 'true';
  const payload = (await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))) as T & {
    ok?: boolean;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }

  return { data: payload, fromOfflineCache };
}

function toQueryString(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== '') {
      sp.set(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const api = {
  getNews: (params: {
    category?: string;
    source?: string;
    region?: string;
    contentType?: string;
    tag?: string;
    entity?: string;
    sort?: string;
    since?: string;
    page?: number;
    limit?: number;
  } = {}) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news${toQueryString(params)}`),

  getBreaking: (limit = 8) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news/breaking?limit=${limit}`),
  getTrending: (limit = 10) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news/trending?limit=${limit}`),
  getMostRead: (limit = 8) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news/most-read?limit=${limit}`),
  getFeatured: (limit = 4) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news/featured?limit=${limit}`),
  getEditorsPicks: (limit = 6) => requestJson<PaginatedResponse<ArticleSummary>>(`/api/news/editors-picks?limit=${limit}`),

  getArticle: (id: string) => requestJson<{ ok: true; article: ArticleDetail }>(`/api/news/${encodeURIComponent(id)}`),
  trackClick: (id: string) =>
    fetch(`/api/news/${encodeURIComponent(id)}/click`, { method: 'POST', credentials: 'same-origin' }).catch(() => {}),
  trackBookmark: (id: string, action: 'add' | 'remove') =>
    fetch(`/api/news/${encodeURIComponent(id)}/bookmark`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    }).catch(() => {}),

  getCluster: (id: string) => requestJson<{ ok: true; story: StoryCluster }>(`/api/stories/${encodeURIComponent(id)}`),
  getCategories: () => requestJson<{ ok: true; items: CategoryRecord[] }>('/api/categories'),
  getSources: () => requestJson<{ ok: true; items: SourceRecord[] }>('/api/sources'),
  getTags: () => requestJson<{ ok: true; items: Array<{ name: string; slug: string; count: number }> }>('/api/tags'),
  getStatus: () => requestJson<SystemStatus>('/api/status'),
  getSettings: () => requestJson<{ ok: true; settings: SiteSettings }>('/api/settings'),

  search: (filters: SearchFilters) =>
    requestJson<PaginatedResponse<ArticleSummary> & { query: string }>(
      `/api/search${toQueryString({
        q: filters.q,
        category: filters.category || filters.subcategory,
        source: filters.source,
        entity: filters.entity,
        dateRange: filters.dateRange && filters.dateRange !== 'all' ? filters.dateRange : undefined,
        language: filters.language,
        region: filters.region,
        contentType: filters.contentType,
        sort: filters.sort,
        page: filters.page,
        limit: filters.limit,
      })}`
    ),

  suggest: (q: string) =>
    requestJson<{ ok: true; suggestions: Array<{ type: string; label: string; value: string }> }>(
      `/api/search/suggest${toQueryString({ q })}`
    ),

  submitReport: (payload: ReportPayload) =>
    requestJson<{ ok: true; message: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin endpoints
  adminMe: () => requestJson<{ ok: true; authenticated: boolean; user: { username: string; role: string } | null }>('/api/admin/me'),
  adminLogin: (username: string, password: string) =>
    requestJson<{ ok: true; user: { username: string; role: string } }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  adminLogout: () => requestJson<{ ok: true }>('/api/admin/logout', { method: 'POST' }),
  adminMetrics: () => requestJson<{ ok: true; metrics: AdminOverviewMetrics }>('/api/admin/metrics'),
  adminCollect: (body?: { sourceId?: number; maxSources?: number }) =>
    requestJson<{ ok: true; summary: { runId: string; sourcesPolled: number; insertedTotal: number; duplicatesTotal: number; errorsTotal: number; durationMs: number } }>(
      '/api/admin/collect',
      { method: 'POST', body: JSON.stringify(body ?? {}) }
    ),
  adminCleanup: () =>
    requestJson<{ ok: true; result: { deletedArticles: number; deletedLogs: number; deletedRateLimits: number } }>(
      '/api/admin/cleanup',
      { method: 'POST' }
    ),
  adminLogs: () => requestJson<{ ok: true; items: CollectionLogRecord[] }>('/api/admin/logs'),
  adminSources: () => requestJson<{ ok: true; items: SourceRecord[] }>('/api/admin/sources'),
  adminCreateSource: (payload: Record<string, unknown>) =>
    requestJson<{ ok: true; slug: string }>('/api/admin/sources', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateSource: (id: number, payload: Record<string, unknown>) =>
    requestJson<{ ok: true }>(`/api/admin/sources/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminDeleteSource: (id: number) =>
    requestJson<{ ok: true }>(`/api/admin/sources/${id}`, { method: 'DELETE' }),
  adminTestFeed: (feedUrl: string) =>
    requestJson<{ ok: boolean; format?: string; title?: string; itemCount?: number; latencyMs?: number; error?: string }>(
      '/api/admin/sources/test',
      { method: 'POST', body: JSON.stringify({ feedUrl }) }
    ),
  adminArticles: (q?: string) =>
    requestJson<{ ok: true; items: Array<ArticleSummary & { isHidden: boolean }> }>(
      `/api/admin/articles${toQueryString({ q })}`
    ),
  adminUpdateArticle: (id: string, payload: Record<string, unknown>) =>
    requestJson<{ ok: true }>(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminDeleteArticle: (id: string) =>
    requestJson<{ ok: true }>(`/api/admin/articles/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminCategories: () => requestJson<{ ok: true; items: CategoryRecord[] }>('/api/admin/categories'),
  adminCreateCategory: (payload: Record<string, unknown>) =>
    requestJson<{ ok: true; slug: string }>('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  adminReports: () => requestJson<{ ok: true; items: ReportRecord[] }>('/api/admin/reports'),
  adminUpdateReport: (id: number, status: string) =>
    requestJson<{ ok: true }>(`/api/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminUpdateSettings: (payload: Record<string, unknown>) =>
    requestJson<{ ok: true }>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  adminUsers: () =>
    requestJson<{
      ok: true;
      ownerUsername: string | null;
      items: Array<{ id: number; username: string; role: 'admin' | 'editor'; createdAt: string; lastLoginAt: string | null }>;
    }>('/api/admin/users'),
  adminCreateUser: (payload: { username: string; password: string; role: 'admin' | 'editor' }) =>
    requestJson<{ ok: true; username: string; role: string }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateUser: (id: number, payload: { password?: string; role?: 'admin' | 'editor' }) =>
    requestJson<{ ok: true }>(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminDeleteUser: (id: number) =>
    requestJson<{ ok: true }>(`/api/admin/users/${id}`, { method: 'DELETE' }),
};
