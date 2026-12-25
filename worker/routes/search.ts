import { APP_CONSTANTS } from '@shared/constants';
import { ARTICLE_SELECT_COLUMNS, mapArticleRow, type ArticleRow } from '../dbHelpers';
import type { Env } from '../env';
import { checkRateLimit } from '../rateLimit';
import { errorResponse, isValidSlug, jsonResponse } from '../security';

/**
 * Converts free-form user input into a safe SQLite FTS5 prefix query.
 * Eliminates FTS syntax errors / operator injection from quotes, colons, parens, etc.
 */
function buildSafeFtsQuery(raw: string): string {
  const tokens = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, '').trim())
    .filter((t) => t.length >= 2 && !['and', 'or', 'not', 'near'].includes(t))
    .slice(0, 6);

  if (tokens.length === 0) return '';
  return tokens.map((t) => `"${t}"*`).join(' ');
}

function getDateCutoff(range: string | null): string | null {
  const now = Date.now();
  switch (range) {
    case '1h':
      return new Date(now - 3_600_000).toISOString();
    case '24h':
      return new Date(now - 86_400_000).toISOString();
    case '7d':
      return new Date(now - 7 * 86_400_000).toISOString();
    case '30d':
      return new Date(now - 30 * 86_400_000).toISOString();
    default:
      return null;
  }
}

export async function handleSearch(request: Request, env: Env): Promise<Response> {
  const rl = await checkRateLimit(request, env, 'search', 45, 60);
  if (!rl.allowed) {
    return errorResponse('Search rate limit reached. Please slow down.', 429);
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
  const category = (url.searchParams.get('category') ?? '').trim();
  const source = (url.searchParams.get('source') ?? '').trim();
  const entity = (url.searchParams.get('entity') ?? '').trim();
  const dateRange = url.searchParams.get('dateRange');
  const language = (url.searchParams.get('language') ?? '').trim();
  const region = (url.searchParams.get('region') ?? '').trim();
  const contentType = (url.searchParams.get('contentType') ?? '').trim();
  const sort = url.searchParams.get('sort') ?? (q ? 'relevant' : 'latest');

  const pageRaw = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
  const limitRaw = Number.parseInt(url.searchParams.get('limit') ?? String(APP_CONSTANTS.DEFAULT_PAGE_SIZE), 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, 100) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(limitRaw, 50) : APP_CONSTANTS.DEFAULT_PAGE_SIZE;
  const offset = (page - 1) * limit;

  const isPostgres = env.DB_DIALECT === 'postgres';
  const ftsQuery = isPostgres ? q : buildSafeFtsQuery(q);
  const where: string[] = ['a.is_hidden = 0'];
  const binds: (string | number)[] = [];
  let joinClause = 'LEFT JOIN story_clusters sc ON sc.id = a.cluster_id';
  let useFts = false;
  let pgRankExpr = '';

  if (ftsQuery) {
    useFts = true;
    if (isPostgres) {
      where.push("a.search_vector @@ websearch_to_tsquery('english', ?)");
      binds.push(ftsQuery);
      pgRankExpr = "ts_rank(a.search_vector, websearch_to_tsquery('english', ?)) DESC";
    } else {
      joinClause = `JOIN articles_fts fts ON fts.rowid = a.rowid ${joinClause}`;
      where.push('articles_fts MATCH ?');
      binds.push(ftsQuery);
    }
  }

  if (category && isValidSlug(category)) {
    joinClause += ' JOIN article_categories ac ON ac.article_id = a.id';
    where.push('ac.category_slug = ?');
    binds.push(category);
  }
  if (source && isValidSlug(source)) {
    where.push('a.publisher_slug = ?');
    binds.push(source);
  }
  if (entity && entity.length <= 40) {
    where.push('LOWER(a.entities_json) LIKE ?');
    binds.push(`%${entity.toLowerCase()}%`);
  }
  const cutoff = getDateCutoff(dateRange);
  if (cutoff) {
    where.push('a.published_at >= ?');
    binds.push(cutoff);
  }
  if (language && /^[a-z]{2,5}$/.test(language)) {
    where.push('a.language = ?');
    binds.push(language);
  }
  if (region && /^[A-Za-z]{2,12}$/.test(region)) {
    where.push('a.region = ?');
    binds.push(region);
  }
  if (contentType && ['news', 'research', 'review', 'launch', 'analysis', 'security_advisory', 'blog'].includes(contentType)) {
    where.push('a.content_type = ?');
    binds.push(contentType);
  }

  let orderBy = 'a.published_at DESC';
  const orderBinds: (string | number)[] = [];
  if (sort === 'relevant' && useFts) {
    if (isPostgres) {
      orderBy = `${pgRankExpr}, a.published_at DESC`;
      orderBinds.push(ftsQuery);
    } else {
      orderBy = 'bm25(articles_fts, 4.0, 2.0, 1.5, 2.0, 2.0), a.published_at DESC';
    }
  } else if (sort === 'oldest') orderBy = 'a.published_at ASC';
  else if (sort === 'trending') orderBy = 'a.trending_score DESC, a.published_at DESC';
  else if (sort === 'most_read') orderBy = 'a.clicks DESC, a.published_at DESC';

  const whereSql = where.join(' AND ');

  try {
    const [rowsRes, countRes] = await Promise.all([
      env.DB.prepare(
        `SELECT ${ARTICLE_SELECT_COLUMNS}
         FROM articles a
         ${joinClause}
         WHERE ${whereSql}
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`
      )
        .bind(...binds, ...orderBinds, limit, offset)
        .all<ArticleRow>(),
      env.DB.prepare(
        `SELECT COUNT(*) AS total
         FROM articles a
         ${joinClause}
         WHERE ${whereSql}`
      )
        .bind(...binds)
        .first<{ total: number }>(),
    ]);

    const items = (rowsRes.results ?? []).map((r) => mapArticleRow(r));
    const total = countRes?.total ?? items.length;
    return jsonResponse({
      ok: true,
      query: q,
      items,
      total,
      page,
      limit,
      hasMore: offset + items.length < total,
      lastUpdatedAt: new Date().toISOString(),
    });
  } catch {
    // Graceful LIKE fallback if FTS5 table is unavailable in an exotic test environment
    if (!q) return jsonResponse({ ok: true, query: q, items: [], total: 0, page, limit, hasMore: false, lastUpdatedAt: null });
    const pattern = `%${q.toLowerCase()}%`;
    const fallbackRes = await env.DB.prepare(
      `SELECT ${ARTICLE_SELECT_COLUMNS}
       FROM articles a
       LEFT JOIN story_clusters sc ON sc.id = a.cluster_id
       WHERE a.is_hidden = 0
         AND (LOWER(a.headline) LIKE ? OR LOWER(a.excerpt) LIKE ? OR LOWER(a.publisher_name) LIKE ?)
       ORDER BY a.published_at DESC
       LIMIT ? OFFSET ?`
    )
      .bind(pattern, pattern, pattern, limit, offset)
      .all<ArticleRow>();
    const items = (fallbackRes.results ?? []).map((r) => mapArticleRow(r));
    return jsonResponse({
      ok: true,
      query: q,
      items,
      total: items.length,
      page,
      limit,
      hasMore: false,
      lastUpdatedAt: new Date().toISOString(),
    });
  }
}

export async function handleSearchSuggest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase().slice(0, 60);
  if (q.length < 2) {
    return jsonResponse({ ok: true, suggestions: [] });
  }

  const pattern = `%${q}%`;
  const [cats, sources, headlines] = await Promise.all([
    env.DB.prepare('SELECT name, slug FROM categories WHERE LOWER(name) LIKE ? LIMIT 4')
      .bind(pattern)
      .all<{ name: string; slug: string }>(),
    env.DB.prepare('SELECT name, slug FROM sources WHERE enabled = 1 AND LOWER(name) LIKE ? LIMIT 4')
      .bind(pattern)
      .all<{ name: string; slug: string }>(),
    env.DB.prepare('SELECT id, headline FROM articles WHERE is_hidden = 0 AND LOWER(headline) LIKE ? ORDER BY published_at DESC LIMIT 5')
      .bind(pattern)
      .all<{ id: string; headline: string }>(),
  ]);

  const suggestions = [
    ...(cats.results ?? []).map((c) => ({ type: 'category', label: c.name, value: c.slug })),
    ...(sources.results ?? []).map((s) => ({ type: 'source', label: s.name, value: s.slug })),
    ...(headlines.results ?? []).map((h) => ({ type: 'article', label: h.headline, value: h.id })),
  ];

  return jsonResponse({ ok: true, suggestions });
}
