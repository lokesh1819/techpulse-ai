import { APP_CONSTANTS } from '@shared/constants';
import type { SiteSettings, SystemStatus } from '@shared/types';
import { matchCache, putCache } from '../cache';
import {
  ARTICLE_SELECT_COLUMNS,
  mapArticleRow,
  mapCategoryRow,
  mapSourceRow,
  type ArticleRow,
  type CategoryRow,
  type SourceRow,
} from '../dbHelpers';
import type { Env } from '../env';
import { checkRateLimit } from '../rateLimit';
import { errorResponse, isValidSlug, jsonResponse, sanitizeEmail } from '../security';
import { stripHtmlToText } from '../sanitizer';
import { validateExternalHttpUrl } from '../urlUtils';

function parsePagination(url: URL): { page: number; limit: number; offset: number } {
  const pageRaw = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
  const limitRaw = Number.parseInt(url.searchParams.get('limit') ?? String(APP_CONSTANTS.DEFAULT_PAGE_SIZE), 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, 200) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1
    ? Math.min(limitRaw, APP_CONSTANTS.MAX_PAGE_SIZE)
    : APP_CONSTANTS.DEFAULT_PAGE_SIZE;
  return { page, limit, offset: (page - 1) * limit };
}

export async function handleListNews(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  preset?: 'latest' | 'trending' | 'breaking' | 'featured' | 'editors-picks' | 'most-read',
  categorySlugOverride?: string
): Promise<Response> {
  const cached = await matchCache(request);
  if (cached) return cached;

  const url = new URL(request.url);
  const { page, limit, offset } = parsePagination(url);

  const category = categorySlugOverride || url.searchParams.get('category')?.trim() || '';
  const source = url.searchParams.get('source')?.trim() || '';
  const region = url.searchParams.get('region')?.trim() || '';
  const language = url.searchParams.get('language')?.trim() || '';
  const contentType = url.searchParams.get('contentType')?.trim() || '';
  const tag = url.searchParams.get('tag')?.trim() || '';
  const entity = url.searchParams.get('entity')?.trim() || '';
  const since = url.searchParams.get('since')?.trim() || '';
  const sort = preset || url.searchParams.get('sort')?.trim() || 'latest';

  const where: string[] = ['a.is_hidden = 0'];
  const binds: (string | number)[] = [];
  let joinClause = 'LEFT JOIN story_clusters sc ON sc.id = a.cluster_id';

  if (category && isValidSlug(category)) {
    joinClause += ' JOIN article_categories ac ON ac.article_id = a.id';
    where.push('ac.category_slug = ?');
    binds.push(category);
  }
  if (source && isValidSlug(source)) {
    where.push('a.publisher_slug = ?');
    binds.push(source);
  }
  if (region && /^[A-Za-z]{2,12}$/.test(region)) {
    where.push('a.region = ?');
    binds.push(region);
  }
  if (language && /^[a-z]{2,5}$/.test(language)) {
    where.push('a.language = ?');
    binds.push(language);
  }
  if (contentType && ['news', 'research', 'review', 'launch', 'analysis', 'security_advisory', 'blog'].includes(contentType)) {
    where.push('a.content_type = ?');
    binds.push(contentType);
  }
  if (tag && tag.length <= 40) {
    where.push('LOWER(a.tags_json) LIKE ?');
    binds.push(`%${tag.toLowerCase()}%`);
  }
  if (entity && entity.length <= 40) {
    where.push('LOWER(a.entities_json) LIKE ?');
    binds.push(`%${entity.toLowerCase()}%`);
  }
  if (since && Number.isFinite(Date.parse(since))) {
    where.push('a.published_at > ?');
    binds.push(new Date(since).toISOString());
  }

  if (preset === 'breaking') {
    where.push('a.is_breaking = 1');
  } else if (preset === 'featured') {
    where.push('a.is_featured = 1');
  } else if (preset === 'editors-picks') {
    where.push('a.is_editors_pick = 1');
  }

  let orderBy = 'a.published_at DESC';
  if (sort === 'trending') orderBy = 'a.trending_score DESC, a.published_at DESC';
  else if (sort === 'oldest') orderBy = 'a.published_at ASC';
  else if (sort === 'most_read' || sort === 'most-read') orderBy = 'a.clicks DESC, a.trending_score DESC, a.published_at DESC';

  const whereSql = where.join(' AND ');

  const [rowsRes, countRes] = await Promise.all([
    env.DB.prepare(
      `SELECT ${ARTICLE_SELECT_COLUMNS}
       FROM articles a
       ${joinClause}
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
      .bind(...binds, limit, offset)
      .all<ArticleRow>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS total, MAX(a.collected_at) AS last_updated
       FROM articles a
       ${joinClause}
       WHERE ${whereSql}`
    )
      .bind(...binds)
      .first<{ total: number; last_updated: string | null }>(),
  ]);

  const items = (rowsRes.results ?? []).map((row) => mapArticleRow(row));
  const total = countRes?.total ?? items.length;

  const response = jsonResponse({
    ok: true,
    items,
    total,
    page,
    limit,
    hasMore: offset + items.length < total,
    lastUpdatedAt: countRes?.last_updated ?? null,
  });

  // Short cache TTL for near-real-time updates while saving D1 reads
  putCache(request, response, preset === 'breaking' ? 20 : 45, ctx);
  return response;
}

export async function handleGetArticle(
  request: Request,
  env: Env,
  articleId: string
): Promise<Response> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(articleId)) {
    return errorResponse('Invalid article identifier', 400);
  }

  const row = await env.DB.prepare(
    `SELECT ${ARTICLE_SELECT_COLUMNS}
     FROM articles a
     LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
     WHERE a.id = ? AND a.is_hidden = 0
     LIMIT 1`
  )
    .bind(articleId)
    .first<ArticleRow>();

  if (!row) {
    return errorResponse('Article not found', 404);
  }

  const article = mapArticleRow(row);

  const [relatedRes, altRes] = await Promise.all([
    env.DB.prepare(
      `SELECT ${ARTICLE_SELECT_COLUMNS}
       FROM articles a
       LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
       WHERE a.is_hidden = 0 AND a.id != ? AND a.primary_category = ?
       ORDER BY a.published_at DESC
       LIMIT 6`
    )
      .bind(article.id, article.primaryCategory)
      .all<ArticleRow>(),
    article.clusterId
      ? env.DB.prepare(
          `SELECT ${ARTICLE_SELECT_COLUMNS}
           FROM articles a
           LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
           WHERE a.is_hidden = 0 AND a.id != ? AND a.cluster_id = ?
           ORDER BY a.published_at DESC
           LIMIT 12`
        )
          .bind(article.id, article.clusterId)
          .all<ArticleRow>()
      : Promise.resolve({ results: [] as ArticleRow[] }),
  ]);

  const categoryDetails = [article.primaryCategory, ...article.secondaryCategories].map((slug) => ({
    slug,
    name: slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
  }));

  void request;
  return jsonResponse({
    ok: true,
    article: {
      ...article,
      relatedArticles: (relatedRes.results ?? []).map((r) => mapArticleRow(r)),
      alternativeCoverage: (altRes.results ?? []).map((r) => mapArticleRow(r)),
      categoryDetails,
    },
  });
}

export async function handleTrackClick(request: Request, env: Env, articleId: string): Promise<Response> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(articleId)) {
    return errorResponse('Invalid article ID', 400);
  }
  const rl = await checkRateLimit(request, env, 'click', 30, 60);
  if (!rl.allowed) {
    return jsonResponse({ ok: true, throttled: true });
  }

  const today = new Date().toISOString().slice(0, 10);
  await env.DB.batch([
    env.DB.prepare('UPDATE articles SET clicks = clicks + 1 WHERE id = ? AND is_hidden = 0').bind(articleId),
    env.DB.prepare(
      `INSERT INTO daily_metrics (day, article_clicks)
       VALUES (?, 1)
       ON CONFLICT(day) DO UPDATE SET article_clicks = article_clicks + 1`
    ).bind(today),
  ]);
  return jsonResponse({ ok: true });
}

export async function handleTrackBookmark(request: Request, env: Env, articleId: string): Promise<Response> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(articleId)) {
    return errorResponse('Invalid article ID', 400);
  }
  const rl = await checkRateLimit(request, env, 'bookmark', 30, 60);
  if (!rl.allowed) return jsonResponse({ ok: true });

  let body: { action?: string } = {};
  try {
    body = (await request.json()) as { action?: string };
  } catch {
    body = {};
  }
  const delta = body.action === 'remove' ? -1 : 1;
  await env.DB.prepare(
    'UPDATE articles SET bookmarks = MAX(0, bookmarks + ?) WHERE id = ? AND is_hidden = 0'
  )
    .bind(delta, articleId)
    .run();

  return jsonResponse({ ok: true });
}

export async function handleGetRelated(env: Env, articleId: string): Promise<Response> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(articleId)) {
    return errorResponse('Invalid article ID', 400);
  }
  const base = await env.DB.prepare('SELECT primary_category FROM articles WHERE id = ? LIMIT 1')
    .bind(articleId)
    .first<{ primary_category: string }>();

  if (!base) return errorResponse('Article not found', 404);

  const rows = await env.DB.prepare(
    `SELECT ${ARTICLE_SELECT_COLUMNS}
     FROM articles a
     LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
     WHERE a.is_hidden = 0 AND a.id != ? AND a.primary_category = ?
     ORDER BY a.trending_score DESC, a.published_at DESC
     LIMIT 8`
  )
    .bind(articleId, base.primary_category)
    .all<ArticleRow>();

  return jsonResponse({ ok: true, items: (rows.results ?? []).map((r) => mapArticleRow(r)) });
}

export async function handleGetCluster(env: Env, clusterId: string): Promise<Response> {
  if (!/^[a-zA-Z0-9_-]{5,40}$/.test(clusterId)) {
    return errorResponse('Invalid story cluster ID', 400);
  }
  const cluster = await env.DB.prepare(
    `SELECT id, title, primary_category, article_count, source_count, first_published_at, last_published_at, trending_score
     FROM story_clusters WHERE id = ? LIMIT 1`
  )
    .bind(clusterId)
    .first<{
      id: string;
      title: string;
      primary_category: string;
      article_count: number;
      source_count: number;
      first_published_at: string;
      last_published_at: string;
      trending_score: number;
    }>();

  if (!cluster) return errorResponse('Story cluster not found', 404);

  const articlesRes = await env.DB.prepare(
    `SELECT ${ARTICLE_SELECT_COLUMNS}
     FROM articles a
     LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
     WHERE a.is_hidden = 0 AND a.cluster_id = ?
     ORDER BY a.published_at DESC`
  )
    .bind(clusterId)
    .all<ArticleRow>();

  return jsonResponse({
    ok: true,
    story: {
      id: cluster.id,
      title: cluster.title,
      primaryCategory: cluster.primary_category,
      articleCount: cluster.article_count,
      sourceCount: cluster.source_count,
      firstPublishedAt: cluster.first_published_at,
      lastPublishedAt: cluster.last_published_at,
      trendingScore: cluster.trending_score,
      articles: (articlesRes.results ?? []).map((r) => mapArticleRow(r)),
    },
  });
}

export async function handleListCategories(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const cached = await matchCache(request);
  if (cached) return cached;

  const res = await env.DB.prepare(
    `SELECT c.id, c.slug, c.name, c.parent_id, p.slug AS parent_slug, c.group_slug,
            c.description, c.color, c.sort_order, c.show_in_nav, c.keywords_json,
            COUNT(ac.article_id) AS article_count
     FROM categories c
     LEFT JOIN categories p ON p.id = c.parent_id
     LEFT JOIN article_categories ac ON ac.category_slug = c.slug
     GROUP BY c.id, p.slug
     ORDER BY c.sort_order ASC, c.name ASC`
  ).all<CategoryRow>();

  const response = jsonResponse({
    ok: true,
    items: (res.results ?? []).map(mapCategoryRow),
  });
  putCache(request, response, 300, ctx);
  return response;
}

export async function handleListSources(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const cached = await matchCache(request);
  if (cached) return cached;

  const res = await env.DB.prepare(
    `SELECT id, slug, name, website_url, feed_url, feed_type, source_group, default_category_slug,
            language, region, reliability_score, priority, poll_interval_minutes, enabled,
            permission_status, permission_notes, etag, last_modified, last_fetched_at, last_success_at,
            last_error, consecutive_failures, articles_collected, avg_latency_ms
     FROM sources
     WHERE enabled = 1
     ORDER BY reliability_score DESC, name ASC`
  ).all<SourceRow>();

  const response = jsonResponse({
    ok: true,
    items: (res.results ?? []).map((row) => {
      const mapped = mapSourceRow(row);
      // Omit conditional headers from public listing
      return { ...mapped, etag: undefined, lastModified: undefined };
    }),
  });
  putCache(request, response, 300, ctx);
  return response;
}

export async function handleListTags(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const cached = await matchCache(request);
  if (cached) return cached;

  // Compute trending topics from the most recent 200 articles
  const recent = await env.DB.prepare(
    `SELECT entities_json, tags_json FROM articles WHERE is_hidden = 0 ORDER BY published_at DESC LIMIT 200`
  ).all<{ entities_json: string; tags_json: string }>();

  const counts = new Map<string, number>();
  for (const row of recent.results ?? []) {
    try {
      const entities = JSON.parse(row.entities_json) as string[];
      if (Array.isArray(entities)) {
        for (const e of entities) counts.set(e, (counts.get(e) ?? 0) + 2);
      }
      const tags = JSON.parse(row.tags_json) as string[];
      if (Array.isArray(tags)) {
        for (const t of tags) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    } catch {
      // ignore malformed row
    }
  }

  const items = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([name, score]) => ({
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      count: score,
    }));

  const response = jsonResponse({ ok: true, items });
  putCache(request, response, 180, ctx);
  return response;
}

export async function handleGetStatus(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const cached = await matchCache(request);
  if (cached) return cached;

  const todayPrefix = new Date().toISOString().slice(0, 10) + '%';

  const [artStats, srcStats, lastLog, clusterCount, dupRow] = await Promise.all([
    env.DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN collected_at LIKE ? THEN 1 ELSE 0 END) AS today
       FROM articles WHERE is_hidden = 0`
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
      `SELECT created_at, status, duration_ms
       FROM collection_logs ORDER BY created_at DESC LIMIT 1`
    ).first<{ created_at: string; status: string; duration_ms: number }>(),
    env.DB.prepare('SELECT COUNT(*) AS count FROM story_clusters').first<{ count: number }>(),
    env.DB.prepare('SELECT COALESCE(SUM(duplicates_skipped), 0) AS total FROM daily_metrics').first<{ total: number }>(),
  ]);

  const active = srcStats?.active ?? 0;
  const failed = srcStats?.failed ?? 0;
  const degraded = srcStats?.degraded ?? 0;

  let status: SystemStatus['status'] = 'healthy';
  if (active > 0 && failed > active * 0.5) status = 'offline';
  else if (failed > 0 || degraded > 2) status = 'degraded';

  const lastCollectionAt = lastLog?.created_at ?? null;
  const nextScheduledCollectionAt = new Date(Math.ceil(Date.now() / 300_000) * 300_000).toISOString();

  const payload: SystemStatus = {
    ok: true,
    status,
    lastCollectionAt,
    lastSuccessfulCollectionAt: lastCollectionAt,
    nextScheduledCollectionAt,
    totalArticles: artStats?.total ?? 0,
    articlesToday: artStats?.today ?? 0,
    activeSources: active,
    healthySources: srcStats?.healthy ?? 0,
    degradedSources: degraded,
    failedSources: failed,
    duplicateCount: dupRow?.total ?? 0,
    clusterCount: clusterCount?.count ?? 0,
    lastRunDurationMs: lastLog?.duration_ms ?? null,
    cronSchedule:
      env.DB_DIALECT === 'postgres'
        ? 'Every 15 minutes (Vercel Schedules)'
        : 'Every 5 minutes (staggered batch)',
    environment: env.ENVIRONMENT || 'production',
  };

  const response = jsonResponse(payload);
  putCache(request, response, 30, ctx);
  return response;
}

export async function handleGetSettings(env: Env): Promise<Response> {
  const res = await env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>();
  const map = new Map((res.results ?? []).map((r) => [r.key, r.value]));

  const settings: SiteSettings = {
    siteName: map.get('siteName') || env.SITE_NAME || APP_CONSTANTS.SITE_NAME,
    siteTagline: map.get('siteTagline') || env.SITE_TAGLINE || APP_CONSTANTS.SITE_TAGLINE,
    siteUrl: env.SITE_URL || '',
    defaultTimezone: map.get('defaultTimezone') || env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
    contactEmail: map.get('contactEmail') || env.CONTACT_EMAIL || 'editorial@example.com',
    enableAds: (map.get('enableAds') || env.ENABLE_ADS) === 'true',
    enableAiSummaries: (map.get('enableAiSummaries') || env.ENABLE_AI_SUMMARIES) === 'true',
    maxSourcesPerRun: Number.parseInt(map.get('maxSourcesPerRun') || env.MAX_SOURCES_PER_RUN || '6', 10) || 6,
    articleRetentionDays: Number.parseInt(map.get('articleRetentionDays') || env.ARTICLE_RETENTION_DAYS || '45', 10) || 45,
    logRetentionDays: Number.parseInt(map.get('logRetentionDays') || env.LOG_RETENTION_DAYS || '14', 10) || 14,
    announcementBanner: map.get('announcementBanner') || '',
  };

  return jsonResponse({ ok: true, settings });
}

export async function handleSubmitReport(request: Request, env: Env): Promise<Response> {
  const rl = await checkRateLimit(request, env, 'report', 5, 600);
  if (!rl.allowed) {
    return errorResponse('Too many reports submitted recently. Please wait a few minutes.', 429);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorResponse('Invalid JSON payload', 400);
  }

  const reportType = String(body.reportType ?? 'other');
  if (!['copyright', 'takedown', 'broken_link', 'inaccuracy', 'spam', 'other'].includes(reportType)) {
    return errorResponse('Invalid report type', 400);
  }

  const reporterName = stripHtmlToText(typeof body.reporterName === 'string' ? body.reporterName : '').slice(0, 100);
  const reporterEmail = sanitizeEmail(body.reporterEmail);
  const message = stripHtmlToText(typeof body.message === 'string' ? body.message : '').slice(0, 2000);
  const articleId = typeof body.articleId === 'string' ? body.articleId.trim().slice(0, 32) : null;
  const rawUrl = typeof body.articleUrl === 'string' ? body.articleUrl.trim() : '';
  const articleUrl = rawUrl ? validateExternalHttpUrl(rawUrl) : null;

  if (reporterName.length < 2) return errorResponse('Please provide your name.', 400);
  if (!reporterEmail) return errorResponse('Please provide a valid email address.', 400);
  if (message.length < 10) return errorResponse('Please describe the issue (at least 10 characters).', 400);

  await env.DB.prepare(
    `INSERT INTO user_reports (article_id, article_url, report_type, reporter_name, reporter_email, message)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(articleId || null, articleUrl, reportType, reporterName, reporterEmail, message)
    .run();

  return jsonResponse({ ok: true, message: 'Report submitted successfully. Our editorial team will review it.' }, 201);
}
