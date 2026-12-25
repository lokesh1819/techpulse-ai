import { FREE_TIER_LIMITS } from '@shared/constants';
import {
  authenticateAdmin,
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  getAdminSession,
  hashPassword,
  type AdminSession,
} from '../auth';
import { runFeedCollection } from '../collector';
import { mapCategoryRow, mapLogRow, mapSourceRow, mapArticleRow, ARTICLE_SELECT_COLUMNS, type ArticleRow, type CategoryRow, type LogRow, type SourceRow } from '../dbHelpers';
import type { Env } from '../env';
import { checkRateLimit } from '../rateLimit';
import { runRetentionCleanup } from '../retention';
import { stripHtmlToText } from '../sanitizer';
import { checkSameOrigin, errorResponse, isValidSlug, jsonResponse } from '../security';
import { validateFeedUrl, validateExternalHttpUrl } from '../urlUtils';
import { parseFeedXml } from '../xmlParser';

async function requireAdmin(request: Request, env: Env): Promise<{ session: AdminSession } | { response: Response }> {
  if (request.method !== 'GET' && !checkSameOrigin(request)) {
    return { response: errorResponse('Cross-origin state change rejected', 403) };
  }
  const session = await getAdminSession(request, env);
  if (!session) {
    return { response: errorResponse('Authentication required', 401, 'UNAUTHORIZED') };
  }
  if (session.role !== 'admin') {
    return { response: errorResponse('Administrator role required for this action', 403, 'FORBIDDEN') };
  }
  return { session };
}

export async function handleAdminLogin(request: Request, env: Env): Promise<Response> {
  if (!checkSameOrigin(request)) {
    return errorResponse('Cross-origin login blocked', 403);
  }
  const rl = await checkRateLimit(request, env, 'admin_login', 8, 900);
  if (!rl.allowed) {
    return errorResponse('Too many login attempts. Try again later.', 429);
  }

  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 16) {
    return errorResponse('Server authentication is not configured (missing SESSION_SECRET).', 503);
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { username?: unknown; password?: unknown };
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const auth = await authenticateAdmin(username, password, env);
  if (!auth) {
    return errorResponse('Invalid username or password', 401);
  }

  const token = await createSessionToken(auth, env.SESSION_SECRET);
  return jsonResponse(
    { ok: true, user: auth },
    200,
    { 'Set-Cookie': buildSessionCookie(token, request.url) }
  );
}

export async function handleAdminLogout(request: Request): Promise<Response> {
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildClearSessionCookie(request.url) }
  );
}

export async function handleAdminMe(request: Request, env: Env): Promise<Response> {
  const session = await getAdminSession(request, env);
  if (!session) {
    return jsonResponse({ ok: true, authenticated: false, user: null });
  }
  return jsonResponse({ ok: true, authenticated: true, user: { username: session.username, role: session.role } });
}

export async function handleAdminMetrics(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const todayPrefix = new Date().toISOString().slice(0, 10) + '%';
  const [artStats, srcStats, logsRes, openReports, dupRow, clusterCount, metricsRow] = await Promise.all([
    env.DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN collected_at LIKE ? THEN 1 ELSE 0 END) AS today
       FROM articles`
    )
      .bind(todayPrefix)
      .first<{ total: number; today: number | null }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS active,
              SUM(CASE WHEN consecutive_failures = 0 THEN 1 ELSE 0 END) AS healthy,
              SUM(CASE WHEN consecutive_failures BETWEEN 1 AND 2 THEN 1 ELSE 0 END) AS degraded,
              SUM(CASE WHEN consecutive_failures >= 3 THEN 1 ELSE 0 END) AS failed
       FROM sources WHERE enabled = 1`
    ).first<{ active: number; healthy: number | null; degraded: number | null; failed: number | null }>(),
    env.DB.prepare(
      `SELECT id, run_id, source_id, source_name, status, fetched_count, inserted_count,
              duplicate_count, duration_ms, http_status, error_message, created_at
       FROM collection_logs ORDER BY created_at DESC LIMIT 30`
    ).all<LogRow>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM user_reports WHERE status = 'open'").first<{ count: number }>(),
    env.DB.prepare('SELECT COALESCE(SUM(duplicates_skipped), 0) AS total FROM daily_metrics').first<{ total: number }>(),
    env.DB.prepare('SELECT COUNT(*) AS count FROM story_clusters').first<{ count: number }>(),
    env.DB.prepare('SELECT articles_collected FROM daily_metrics WHERE day = ?')
      .bind(new Date().toISOString().slice(0, 10))
      .first<{ articles_collected: number }>(),
  ]);

  const recentLogs = (logsRes.results ?? []).map(mapLogRow);
  const lastLog = recentLogs[0] ?? null;
  const active = srcStats?.active ?? 0;
  const failed = srcStats?.failed ?? 0;
  const degraded = srcStats?.degraded ?? 0;

  return jsonResponse({
    ok: true,
    metrics: {
      system: {
        ok: true,
        status: failed > active * 0.5 && active > 0 ? 'offline' : failed > 0 || degraded > 2 ? 'degraded' : 'healthy',
        lastCollectionAt: lastLog?.createdAt ?? null,
        lastSuccessfulCollectionAt: recentLogs.find((l) => l.status === 'success' || l.status === 'not_modified')?.createdAt ?? null,
        nextScheduledCollectionAt: new Date(Math.ceil(Date.now() / 300_000) * 300_000).toISOString(),
        totalArticles: artStats?.total ?? 0,
        articlesToday: artStats?.today ?? 0,
        activeSources: active,
        healthySources: srcStats?.healthy ?? 0,
        degradedSources: degraded,
        failedSources: failed,
        duplicateCount: dupRow?.total ?? 0,
        clusterCount: clusterCount?.count ?? 0,
        lastRunDurationMs: lastLog?.durationMs ?? null,
        cronSchedule: '*/5 * * * *',
        environment: env.ENVIRONMENT || 'production',
      },
      estimatedDbRows: (artStats?.total ?? 0) * 3 + recentLogs.length,
      freeTierLimits: FREE_TIER_LIMITS,
      estimatedDailyWrites: Math.max(200, (metricsRow?.articles_collected ?? 0) * 5 + 288 * 12),
      estimatedDailySubrequests: 288 * 6,
      openReports: openReports?.count ?? 0,
      recentLogs,
    },
  });
}

export async function handleAdminCollect(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: { sourceId?: unknown; maxSources?: unknown } = {};
  try {
    body = (await request.json()) as { sourceId?: unknown; maxSources?: unknown };
  } catch {
    body = {};
  }

  const sourceId = typeof body.sourceId === 'number' && Number.isInteger(body.sourceId) ? body.sourceId : undefined;
  const maxSources = typeof body.maxSources === 'number' && Number.isInteger(body.maxSources)
    ? Math.min(12, Math.max(1, body.maxSources))
    : undefined;

  const summary = await runFeedCollection(env, { sourceId, maxSources, trigger: 'manual' });
  return jsonResponse({ ok: true, summary });
}

export async function handleAdminCleanup(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;
  const result = await runRetentionCleanup(env);
  return jsonResponse({ ok: true, result });
}

export async function handleAdminLogs(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const res = await env.DB.prepare(
    `SELECT id, run_id, source_id, source_name, status, fetched_count, inserted_count,
            duplicate_count, duration_ms, http_status, error_message, created_at
     FROM collection_logs ORDER BY created_at DESC LIMIT 100`
  ).all<LogRow>();
  return jsonResponse({ ok: true, items: (res.results ?? []).map(mapLogRow) });
}

export async function handleAdminListSources(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const res = await env.DB.prepare('SELECT * FROM sources ORDER BY priority ASC, name ASC').all<SourceRow>();
  return jsonResponse({ ok: true, items: (res.results ?? []).map(mapSourceRow) });
}

export async function handleAdminCreateSource(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const name = stripHtmlToText(typeof body.name === 'string' ? body.name : '').slice(0, 80);
  const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).slice(0, 60);
  const feedUrl = validateFeedUrl(typeof body.feedUrl === 'string' ? body.feedUrl : '');
  const websiteUrl = validateExternalHttpUrl(typeof body.websiteUrl === 'string' ? body.websiteUrl : '');

  if (!name || !isValidSlug(slug)) return errorResponse('Valid source name and slug are required.', 400);
  if (!feedUrl || !websiteUrl) return errorResponse('Valid public HTTP/HTTPS feedUrl and websiteUrl are required.', 400);

  const feedType = body.feedType === 'atom' || body.feedType === 'rdf' ? body.feedType : 'rss';
  const group = ['ai-research', 'technology', 'hardware', 'india-tech', 'cybersecurity'].includes(String(body.group))
    ? String(body.group)
    : 'technology';
  const defaultCategorySlug = isValidSlug(String(body.defaultCategorySlug ?? '')) ? String(body.defaultCategorySlug) : 'technology';
  const reliabilityScore = Math.min(100, Math.max(1, Number(body.reliabilityScore) || 85));
  const priority = Math.min(3, Math.max(1, Number(body.priority) || 2));
  const pollIntervalMinutes = Math.min(360, Math.max(5, Number(body.pollIntervalMinutes) || 30));
  const permissionStatus = ['rss_permitted', 'public_feed_attribution', 'pending_review'].includes(String(body.permissionStatus))
    ? String(body.permissionStatus)
    : 'public_feed_attribution';
  const permissionNotes = stripHtmlToText(typeof body.permissionNotes === 'string' ? body.permissionNotes : '').slice(0, 300);

  try {
    await env.DB.prepare(
      `INSERT INTO sources
       (slug, name, website_url, feed_url, feed_type, source_group, default_category_slug,
        language, region, reliability_score, priority, poll_interval_minutes, enabled, permission_status, permission_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    )
      .bind(
        slug,
        name,
        websiteUrl,
        feedUrl,
        feedType,
        group,
        defaultCategorySlug,
        String(body.language || 'en').slice(0, 5),
        String(body.region || 'Global').slice(0, 12),
        reliabilityScore,
        priority,
        pollIntervalMinutes,
        permissionStatus,
        permissionNotes
      )
      .run();
    return jsonResponse({ ok: true, slug }, 201);
  } catch (err) {
    return errorResponse(`Could not add source (duplicate slug or feed URL?): ${String(err instanceof Error ? err.message : err)}`, 409);
  }
}

export async function handleAdminUpdateSource(request: Request, env: Env, sourceId: number): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const updates: string[] = [];
  const binds: (string | number | null)[] = [];

  if (typeof body.enabled === 'boolean') {
    updates.push('enabled = ?');
    binds.push(body.enabled ? 1 : 0);
  }
  if (typeof body.pollIntervalMinutes === 'number') {
    updates.push('poll_interval_minutes = ?');
    binds.push(Math.min(360, Math.max(5, Math.round(body.pollIntervalMinutes))));
  }
  if (typeof body.priority === 'number') {
    updates.push('priority = ?');
    binds.push(Math.min(3, Math.max(1, Math.round(body.priority))));
  }
  if (typeof body.reliabilityScore === 'number') {
    updates.push('reliability_score = ?');
    binds.push(Math.min(100, Math.max(1, Math.round(body.reliabilityScore))));
  }
  if (typeof body.permissionNotes === 'string') {
    updates.push('permission_notes = ?');
    binds.push(stripHtmlToText(body.permissionNotes).slice(0, 300));
  }
  if (body.resetErrors === true) {
    updates.push('consecutive_failures = 0', 'last_error = NULL', 'next_poll_at = NULL');
  }

  if (updates.length === 0) return errorResponse('No valid fields to update', 400);
  updates.push('updated_at = ?');
  binds.push(new Date().toISOString(), sourceId);

  await env.DB.prepare(`UPDATE sources SET ${updates.join(', ')} WHERE id = ?`).bind(...binds).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminDeleteSource(request: Request, env: Env, sourceId: number): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  await env.DB.prepare('DELETE FROM sources WHERE id = ?').bind(sourceId).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminTestFeed(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: { feedUrl?: unknown };
  try {
    body = (await request.json()) as { feedUrl?: unknown };
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const safeUrl = validateFeedUrl(typeof body.feedUrl === 'string' ? body.feedUrl : '');
  if (!safeUrl) return errorResponse('Feed URL rejected by SSRF validation.', 400);

  const start = Date.now();
  try {
    const res = await fetch(safeUrl, {
      redirect: 'manual',
      headers: {
        'User-Agent': 'TechPulseAI/1.0 (Feed Validator)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
      },
    });
    if (!res.ok) return jsonResponse({ ok: false, error: `HTTP ${res.status}`, status: res.status }, 200);
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_500_000) return jsonResponse({ ok: false, error: 'Feed exceeds 1.5 MB limit' }, 200);
    const text = new TextDecoder().decode(buf);
    const parsed = parseFeedXml(text);
    return jsonResponse({
      ok: parsed.format !== 'unknown',
      format: parsed.format,
      title: parsed.title,
      itemCount: parsed.items.length,
      sample: parsed.items.slice(0, 3).map((i) => ({ title: i.title, link: i.link, publishedAt: i.publishedAt })),
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err instanceof Error ? err.message : err) }, 200);
  }
}

export async function handleAdminListArticles(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
  const limit = 50;

  const rows = q
    ? await env.DB.prepare(
        `SELECT ${ARTICLE_SELECT_COLUMNS}, a.is_hidden
         FROM articles a
         LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
         WHERE LOWER(a.headline) LIKE ? OR LOWER(a.publisher_name) LIKE ?
         ORDER BY a.collected_at DESC LIMIT ?`
      )
        .bind(`%${q}%`, `%${q}%`, limit)
        .all<ArticleRow & { is_hidden: number }>()
    : await env.DB.prepare(
        `SELECT ${ARTICLE_SELECT_COLUMNS}, a.is_hidden
         FROM articles a
         LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
         ORDER BY a.collected_at DESC LIMIT ?`
      )
        .bind(limit)
        .all<ArticleRow & { is_hidden: number }>();

  return jsonResponse({
    ok: true,
    items: (rows.results ?? []).map((r) => ({ ...mapArticleRow(r), isHidden: r.is_hidden === 1 })),
  });
}

export async function handleAdminUpdateArticle(request: Request, env: Env, articleId: string): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const updates: string[] = [];
  const binds: (string | number)[] = [];

  if (typeof body.isHidden === 'boolean') { updates.push('is_hidden = ?'); binds.push(body.isHidden ? 1 : 0); }
  if (typeof body.isFeatured === 'boolean') { updates.push('is_featured = ?'); binds.push(body.isFeatured ? 1 : 0); }
  if (typeof body.isEditorsPick === 'boolean') { updates.push('is_editors_pick = ?'); binds.push(body.isEditorsPick ? 1 : 0); }
  if (typeof body.isBreaking === 'boolean') { updates.push('is_breaking = ?'); binds.push(body.isBreaking ? 1 : 0); }
  if (typeof body.primaryCategory === 'string' && isValidSlug(body.primaryCategory)) {
    updates.push('primary_category = ?');
    binds.push(body.primaryCategory);
  }

  if (updates.length === 0) return errorResponse('No valid fields to update', 400);
  binds.push(articleId);
  await env.DB.prepare(`UPDATE articles SET ${updates.join(', ')} WHERE id = ?`).bind(...binds).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminDeleteArticle(request: Request, env: Env, articleId: string): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;
  await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(articleId).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminListCategories(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;
  const res = await env.DB.prepare(
    `SELECT c.*, p.slug AS parent_slug FROM categories c
     LEFT JOIN categories p ON p.id = c.parent_id
     ORDER BY c.sort_order ASC, c.name ASC`
  ).all<CategoryRow>();
  return jsonResponse({ ok: true, items: (res.results ?? []).map(mapCategoryRow) });
}

export async function handleAdminCreateCategory(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const name = stripHtmlToText(typeof body.name === 'string' ? body.name : '').slice(0, 60);
  const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).slice(0, 60);
  if (!name || !isValidSlug(slug)) return errorResponse('Valid name and slug are required.', 400);

  const groupSlug = ['artificial-intelligence', 'technology', 'hardware-electronics'].includes(String(body.groupSlug))
    ? String(body.groupSlug)
    : 'technology';
  const keywords = Array.isArray(body.keywords)
    ? body.keywords.filter((k): k is string => typeof k === 'string').slice(0, 30)
    : [];

  try {
    await env.DB.prepare(
      `INSERT INTO categories (slug, name, group_slug, description, color, sort_order, show_in_nav, keywords_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        slug,
        name,
        groupSlug,
        stripHtmlToText(typeof body.description === 'string' ? body.description : '').slice(0, 240),
        typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#2563EB',
        Number(body.sortOrder) || 100,
        body.showInNav ? 1 : 0,
        JSON.stringify(keywords)
      )
      .run();
    return jsonResponse({ ok: true, slug }, 201);
  } catch {
    return errorResponse('Category slug already exists.', 409);
  }
}

export async function handleAdminListReports(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;
  const res = await env.DB.prepare(
    'SELECT id, article_id, article_url, report_type, reporter_name, reporter_email, message, status, created_at FROM user_reports ORDER BY created_at DESC LIMIT 100'
  ).all<{
    id: number;
    article_id: string | null;
    article_url: string | null;
    report_type: string;
    reporter_name: string;
    reporter_email: string;
    message: string;
    status: string;
    created_at: string;
  }>();

  return jsonResponse({
    ok: true,
    items: (res.results ?? []).map((r) => ({
      id: r.id,
      articleId: r.article_id,
      articleUrl: r.article_url,
      reportType: r.report_type,
      reporterName: r.reporter_name,
      reporterEmail: r.reporter_email,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
}

export async function handleAdminUpdateReport(request: Request, env: Env, reportId: number): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;
  let body: { status?: unknown };
  try {
    body = (await request.json()) as { status?: unknown };
  } catch {
    return errorResponse('Invalid JSON', 400);
  }
  const status = String(body.status ?? '');
  if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
    return errorResponse('Invalid status', 400);
  }
  await env.DB.prepare('UPDATE user_reports SET status = ? WHERE id = ?').bind(status, reportId).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminUpdateSettings(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const allowedKeys = [
    'siteName',
    'siteTagline',
    'defaultTimezone',
    'contactEmail',
    'enableAds',
    'enableAiSummaries',
    'maxSourcesPerRun',
    'articleRetentionDays',
    'logRetentionDays',
    'announcementBanner',
  ];

  const stmts: D1PreparedStatement[] = [];
  const now = new Date().toISOString();
  for (const key of allowedKeys) {
    if (key in body) {
      const value = stripHtmlToText(String(body[key] ?? '')).slice(0, 300);
      stmts.push(
        env.DB.prepare(
          `INSERT INTO site_settings (key, value, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        ).bind(key, value, now)
      );
    }
  }
  if (stmts.length > 0) await env.DB.batch(stmts);
  return jsonResponse({ ok: true });
}

export async function handleAdminExport(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const res = await env.DB.prepare(
    `SELECT id, headline, original_url, publisher_name, published_at, primary_category, content_type
     FROM articles ORDER BY published_at DESC LIMIT 1000`
  ).all();
  return jsonResponse(
    { ok: true, exportedAt: new Date().toISOString(), count: res.results?.length ?? 0, items: res.results ?? [] },
    200,
    { 'Content-Disposition': 'attachment; filename="techpulse-metadata-export.json"' }
  );
}

// --- User Management (manage portal logins from any device without redeploys) ---

export async function handleAdminListUsers(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const res = await env.DB.prepare(
    'SELECT id, username, role, created_at, last_login_at FROM admin_users ORDER BY created_at DESC'
  ).all<{ id: number; username: string; role: 'admin' | 'editor'; created_at: string; last_login_at: string | null }>();

  return jsonResponse({
    ok: true,
    ownerUsername: env.ADMIN_USERNAME || null,
    items: (res.results ?? []).map((u) => ({
      id: Number(u.id),
      username: u.username,
      role: u.role,
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
    })),
  });
}

export async function handleAdminCreateUser(request: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: { username?: unknown; password?: unknown; role?: unknown };
  try {
    body = (await request.json()) as { username?: unknown; password?: unknown; role?: unknown };
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role: 'admin' | 'editor' = body.role === 'admin' ? 'admin' : 'editor';

  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    return errorResponse('Username must be 3–40 characters (letters, numbers, dot, underscore, or hyphen).', 400);
  }
  if (env.ADMIN_USERNAME && username.toLowerCase() === env.ADMIN_USERNAME.toLowerCase()) {
    return errorResponse('That username is reserved for the owner account.', 409);
  }
  if (password.length < 6) {
    return errorResponse('Password must be at least 6 characters long.', 400);
  }

  const passwordHash = await hashPassword(password, 100_000);
  try {
    await env.DB.prepare(
      'INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)'
    )
      .bind(username, passwordHash, role)
      .run();
    return jsonResponse({ ok: true, username, role }, 201);
  } catch {
    return errorResponse('A user with that username already exists.', 409);
  }
}

export async function handleAdminUpdateUser(request: Request, env: Env, userId: number): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  let body: { password?: unknown; role?: unknown };
  try {
    body = (await request.json()) as { password?: unknown; role?: unknown };
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const updates: string[] = [];
  const binds: (string | number)[] = [];

  if (body.role === 'admin' || body.role === 'editor') {
    updates.push('role = ?');
    binds.push(body.role);
  }
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 6) {
      return errorResponse('Password must be at least 6 characters long.', 400);
    }
    updates.push('password_hash = ?');
    binds.push(await hashPassword(body.password, 100_000));
  }

  if (updates.length === 0) return errorResponse('No valid fields to update', 400);
  binds.push(userId);
  await env.DB.prepare(`UPDATE admin_users SET ${updates.join(', ')} WHERE id = ?`).bind(...binds).run();
  return jsonResponse({ ok: true });
}

export async function handleAdminDeleteUser(request: Request, env: Env, userId: number): Promise<Response> {
  const auth = await requireAdmin(request, env);
  if ('response' in auth) return auth.response;

  const target = await env.DB.prepare('SELECT username FROM admin_users WHERE id = ? LIMIT 1')
    .bind(userId)
    .first<{ username: string }>();

  if (!target) return errorResponse('User not found', 404);
  if (target.username === auth.session.username) {
    return errorResponse('You cannot delete the account you are currently signed in with.', 400);
  }

  await env.DB.prepare('DELETE FROM admin_users WHERE id = ?').bind(userId).run();
  return jsonResponse({ ok: true });
}
