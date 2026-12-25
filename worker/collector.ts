/**
 * Automated RSS / Atom / RDF news collection engine.
 * Designed strictly for Cloudflare Workers Free Tier:
 * - Polls a staggered batch (default 6 due sources per 5-minute cron)
 * - Uses conditional ETag / Last-Modified headers to skip unchanged feeds
 * - Enforces SSRF validation on feed URLs and every redirect hop
 * - Enforces timeouts and maximum response byte size
 * - Uses exponential backoff on failing sources
 * - Batches D1 inserts to stay well below 50 queries per invocation
 */

import { APP_CONSTANTS } from '@shared/constants';
import { classifyArticle, type CategoryRule } from './classifier';
import { matchAgainstRecentArticles, normalizeHeadline, type ClusterCandidate } from './deduplicator';
import { type Env, getIntVar } from './env';
import { computeTrendingScore, evaluateBreakingNews } from './ranking';
import { runRetentionCleanup } from './retention';
import { cleanExcerpt, cleanHeadline } from './sanitizer';
import { canonicalizeUrl, sha256Hex, validateFeedUrl } from './urlUtils';
import { parseFeedXml } from './xmlParser';

interface DueSourceRow {
  id: number;
  slug: string;
  name: string;
  website_url: string;
  feed_url: string;
  default_category_slug: string;
  language: string;
  region: string;
  reliability_score: number;
  priority: number;
  poll_interval_minutes: number;
  etag: string | null;
  last_modified: string | null;
  consecutive_failures: number;
  articles_collected: number;
  avg_latency_ms: number | null;
}

export interface SourceFetchResult {
  sourceId: number;
  sourceName: string;
  status: 'success' | 'not_modified' | 'error';
  fetchedCount: number;
  insertedCount: number;
  duplicateCount: number;
  durationMs: number;
  httpStatus: number | null;
  errorMessage: string | null;
}

export interface CollectionRunSummary {
  runId: string;
  sourcesPolled: number;
  insertedTotal: number;
  duplicatesTotal: number;
  errorsTotal: number;
  durationMs: number;
  results: SourceFetchResult[];
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  headers: HeadersInit,
  timeoutMs: number,
  maxBytes: number
): Promise<{ status: number; body: string; etag: string | null; lastModified: string | null; notModified: boolean }> {
  let currentUrl = validateFeedUrl(initialUrl);
  if (!currentUrl) {
    throw new Error('Blocked unsafe or invalid feed URL');
  }

  for (let hop = 0; hop <= APP_CONSTANTS.MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('Location');
      if (!location) {
        throw new Error(`HTTP ${response.status} redirect missing Location header`);
      }
      const resolved = new URL(location, currentUrl).toString();
      const safeNext = validateFeedUrl(resolved);
      if (!safeNext) {
        throw new Error('Blocked redirect to unsafe or private destination');
      }
      currentUrl = safeNext;
      continue;
    }

    if (response.status === 304) {
      return {
        status: 304,
        body: '',
        etag: response.headers.get('ETag'),
        lastModified: response.headers.get('Last-Modified'),
        notModified: true,
      };
    }

    if (!response.ok) {
      throw new Error(`Feed responded with HTTP ${response.status}`);
    }

    const contentLengthHeader = response.headers.get('Content-Length');
    if (contentLengthHeader) {
      const len = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(len) && len > maxBytes) {
        throw new Error(`Feed exceeds max size limit (${len} bytes)`);
      }
    }

    const buf = await response.arrayBuffer();
    if (buf.byteLength > maxBytes) {
      throw new Error(`Feed exceeds max size limit (${buf.byteLength} bytes)`);
    }

    const text = new TextDecoder('utf-8').decode(buf);
    return {
      status: response.status,
      body: text,
      etag: response.headers.get('ETag'),
      lastModified: response.headers.get('Last-Modified'),
      notModified: false,
    };
  }

  throw new Error('Exceeded maximum redirect hops');
}

function computeNextPollIso(intervalMinutes: number, consecutiveFailures: number): string {
  // Exponential backoff on failure, capped at 6 hours
  const multiplier = consecutiveFailures > 0 ? Math.min(12, Math.pow(2, consecutiveFailures - 1)) : 1;
  const delayMin = Math.min(360, intervalMinutes * multiplier);
  return new Date(Date.now() + delayMin * 60_000).toISOString();
}

async function loadCategoryRules(db: D1Database): Promise<CategoryRule[]> {
  try {
    const res = await db
      .prepare(
        `SELECT c.slug, c.name, p.slug AS parent_slug, c.keywords_json
         FROM categories c
         LEFT JOIN categories p ON p.id = c.parent_id`
      )
      .all<{ slug: string; name: string; parent_slug: string | null; keywords_json: string }>();

    return (res.results ?? []).map((r) => {
      let keywords: string[] = [];
      try {
        const parsed = JSON.parse(r.keywords_json);
        if (Array.isArray(parsed)) keywords = parsed.filter((k): k is string => typeof k === 'string');
      } catch {
        keywords = [];
      }
      return {
        slug: r.slug,
        name: r.name,
        parentSlug: r.parent_slug,
        keywords,
      };
    });
  } catch {
    return [];
  }
}

export async function runFeedCollection(
  env: Env,
  options?: {
    sourceId?: number;
    maxSources?: number;
    trigger?: 'cron' | 'manual';
  }
): Promise<CollectionRunSummary> {
  const runStart = Date.now();
  const runId = crypto.randomUUID().slice(0, 12);
  const nowIso = new Date().toISOString();

  const maxSources =
    options?.maxSources ??
    getIntVar(env.MAX_SOURCES_PER_RUN, APP_CONSTANTS.DEFAULT_MAX_SOURCES_PER_RUN, 1, 15);
  const maxArticlesPerSource = getIntVar(
    env.MAX_ARTICLES_PER_SOURCE,
    APP_CONSTANTS.DEFAULT_MAX_ARTICLES_PER_SOURCE,
    1,
    40
  );
  const timeoutMs = getIntVar(
    env.FEED_FETCH_TIMEOUT_MS,
    APP_CONSTANTS.DEFAULT_FEED_TIMEOUT_MS,
    2000,
    15000
  );
  const maxBytes = getIntVar(env.FEED_MAX_BYTES, APP_CONSTANTS.MAX_FEED_BYTES, 100_000, 3_000_000);

  // 1. Select due enabled sources (or specific sourceId for manual test)
  const sourcesRes = options?.sourceId
    ? await env.DB.prepare(
        `SELECT id, slug, name, website_url, feed_url, default_category_slug, language, region,
                reliability_score, priority, poll_interval_minutes, etag, last_modified,
                consecutive_failures, articles_collected, avg_latency_ms
         FROM sources WHERE id = ? LIMIT 1`
      )
        .bind(options.sourceId)
        .all<DueSourceRow>()
    : await env.DB.prepare(
        `SELECT id, slug, name, website_url, feed_url, default_category_slug, language, region,
                reliability_score, priority, poll_interval_minutes, etag, last_modified,
                consecutive_failures, articles_collected, avg_latency_ms
         FROM sources
         WHERE enabled = 1 AND (next_poll_at IS NULL OR next_poll_at <= ?)
         ORDER BY priority ASC, COALESCE(next_poll_at, '1970-01-01') ASC
         LIMIT ?`
      )
        .bind(nowIso, maxSources)
        .all<DueSourceRow>();

  const dueSources = sourcesRes.results ?? [];
  if (dueSources.length === 0) {
    return {
      runId,
      sourcesPolled: 0,
      insertedTotal: 0,
      duplicatesTotal: 0,
      errorsTotal: 0,
      durationMs: Date.now() - runStart,
      results: [],
    };
  }

  // 2. Load classification rules & recent article window (for clustering + dedup)
  const [rules, recentRes] = await Promise.all([
    loadCategoryRules(env.DB),
    env.DB.prepare(
      `SELECT id, cluster_id, headline, normalized_headline, publisher_slug, published_at
       FROM articles
       WHERE published_at >= ?
       ORDER BY published_at DESC
       LIMIT 250`
    )
      .bind(new Date(Date.now() - APP_CONSTANTS.DUPLICATE_WINDOW_HOURS * 3_600_000).toISOString())
      .all<{
        id: string;
        cluster_id: string | null;
        headline: string;
        normalized_headline: string;
        publisher_slug: string;
        published_at: string;
      }>(),
  ]);

  const recentPool: ClusterCandidate[] = (recentRes.results ?? []).map((r) => ({
    id: r.id,
    clusterId: r.cluster_id,
    headline: r.headline,
    normalizedHeadline: r.normalized_headline,
    publisherSlug: r.publisher_slug,
    publishedAt: r.published_at,
  }));

  // 3. Fetch all due feeds in parallel within safe subrequest limits
  const fetchSettled = await Promise.allSettled(
    dueSources.map(async (source) => {
      const start = Date.now();
      const reqHeaders: Record<string, string> = {
        'User-Agent': 'TechPulseAI/1.0 (+https://techpulse-ai.workers.dev; automated RSS aggregator)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      };
      if (!options?.sourceId) {
        if (source.etag) reqHeaders['If-None-Match'] = source.etag;
        if (source.last_modified) reqHeaders['If-Modified-Since'] = source.last_modified;
      }

      const fetched = await fetchWithSafeRedirects(source.feed_url, reqHeaders, timeoutMs, maxBytes);
      return { source, fetched, durationMs: Date.now() - start };
    })
  );

  // 4. Process feeds & prepare batched SQL statements
  const statements: D1PreparedStatement[] = [];
  const results: SourceFetchResult[] = [];
  let insertedTotal = 0;
  let duplicatesTotal = 0;
  let errorsTotal = 0;
  const seenUrlHashesInRun = new Set<string>();

  for (let i = 0; i < fetchSettled.length; i++) {
    const outcome = fetchSettled[i];
    const source = dueSources[i];

    if (outcome.status === 'rejected') {
      errorsTotal++;
      const message = String(outcome.reason instanceof Error ? outcome.reason.message : outcome.reason).slice(0, 300);
      const nextFailures = source.consecutive_failures + 1;
      const nextPollAt = computeNextPollIso(source.poll_interval_minutes, nextFailures);

      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_error = ?, consecutive_failures = ?, next_poll_at = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, message, nextFailures, nextPollAt, nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, error_message, created_at)
           VALUES (?, ?, ?, 'error', 0, 0, 0, 0, ?, ?)`
        ).bind(runId, source.id, source.name, message, nowIso)
      );

      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: 'error',
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs: 0,
        httpStatus: null,
        errorMessage: message,
      });
      continue;
    }

    const { fetched, durationMs } = outcome.value;
    const avgLatency = source.avg_latency_ms
      ? Math.round(source.avg_latency_ms * 0.7 + durationMs * 0.3)
      : durationMs;
    const nextPollAt = computeNextPollIso(source.poll_interval_minutes, 0);

    if (fetched.notModified) {
      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_success_at = ?, last_error = NULL, consecutive_failures = 0,
               next_poll_at = ?, avg_latency_ms = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, nowIso, nextPollAt, avgLatency, nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, created_at)
           VALUES (?, ?, ?, 'not_modified', 0, 0, 0, ?, 304, ?)`
        ).bind(runId, source.id, source.name, durationMs, nowIso)
      );

      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: 'not_modified',
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs,
        httpStatus: 304,
        errorMessage: null,
      });
      continue;
    }

    const parsed = parseFeedXml(fetched.body);
    if (parsed.format === 'unknown') {
      errorsTotal++;
      const message = 'Invalid or unsupported RSS/Atom XML format';
      const nextFailures = source.consecutive_failures + 1;
      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_error = ?, consecutive_failures = ?, next_poll_at = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, message, nextFailures, computeNextPollIso(source.poll_interval_minutes, nextFailures), nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, error_message, created_at)
           VALUES (?, ?, ?, 'error', 0, 0, 0, ?, ?, ?, ?)`
        ).bind(runId, source.id, source.name, durationMs, fetched.status, message, nowIso)
      );
      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: 'error',
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs,
        httpStatus: fetched.status,
        errorMessage: message,
      });
      continue;
    }

    const candidateItems = parsed.items.slice(0, maxArticlesPerSource);
    let insertedForSource = 0;
    let duplicatesForSource = 0;

    for (const item of candidateItems) {
      const canonicalUrl = canonicalizeUrl(item.link);
      if (!canonicalUrl) continue;

      const urlHash = await sha256Hex(canonicalUrl);
      if (seenUrlHashesInRun.has(urlHash)) {
        duplicatesForSource++;
        continue;
      }
      seenUrlHashesInRun.add(urlHash);

      const headline = cleanHeadline(item.title);
      if (headline.length < 8) continue;

      const excerpt = cleanExcerpt(item.description);
      const publishedAt = item.publishedAt ?? nowIso;
      const normHeadline = normalizeHeadline(headline);

      const match = matchAgainstRecentArticles(headline, source.slug, publishedAt, recentPool);
      if (match.isDuplicate) {
        duplicatesForSource++;
        continue;
      }

      const classification = classifyArticle({
        title: headline,
        excerpt,
        feedCategories: item.categories,
        defaultCategorySlug: source.default_category_slug,
        publisherSlug: source.slug,
        rules,
      });

      const articleId = urlHash.slice(0, 16);
      let clusterId: string | null = match.matchedClusterId;
      let clusterSize = 1;

      if (match.matchedArticleId && !clusterId) {
        clusterId = `cls_${match.matchedArticleId.slice(0, 10)}`;
        clusterSize = 2;
        statements.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO story_clusters
             (id, title, normalized_title, primary_category, article_count, source_count, first_published_at, last_published_at, trending_score)
             VALUES (?, ?, ?, ?, 2, 2, ?, ?, ?)`
          ).bind(
            clusterId,
            headline,
            normHeadline,
            classification.primaryCategory,
            publishedAt,
            publishedAt,
            computeTrendingScore({
              publishedAt,
              sourceReliability: source.reliability_score,
              clusterSize: 2,
              clicks: 0,
              bookmarks: 0,
            })
          ),
          env.DB.prepare('UPDATE articles SET cluster_id = ? WHERE id = ? AND cluster_id IS NULL').bind(
            clusterId,
            match.matchedArticleId
          )
        );
      } else if (clusterId) {
        clusterSize = 2;
        statements.push(
          env.DB.prepare(
            `UPDATE story_clusters
             SET article_count = article_count + 1,
                 source_count = source_count + 1,
                 last_published_at = MAX(last_published_at, ?),
                 updated_at = ?
             WHERE id = ?`
          ).bind(publishedAt, nowIso, clusterId)
        );
      }

      const trendingScore = computeTrendingScore({
        publishedAt,
        sourceReliability: source.reliability_score,
        clusterSize,
        clicks: 0,
        bookmarks: 0,
      });

      const isBreaking = evaluateBreakingNews({
        headline,
        publishedAt,
        sourceReliability: source.reliability_score,
        clusterSize,
        contentType: classification.contentType,
      })
        ? 1
        : 0;

      statements.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO articles
           (id, source_id, publisher_name, publisher_slug, publisher_website, headline, normalized_headline,
            excerpt, original_url, canonical_url, url_hash, author, published_at, updated_at, collected_at,
            primary_category, secondary_categories_json, tags_json, entities_json, language, region,
            content_type, thumbnail_url, source_reliability, trending_score, is_breaking, cluster_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          articleId,
          source.id,
          source.name,
          source.slug,
          source.website_url,
          headline,
          normHeadline,
          excerpt,
          item.link,
          canonicalUrl,
          urlHash,
          item.author,
          publishedAt,
          item.updatedAt,
          nowIso,
          classification.primaryCategory,
          JSON.stringify(classification.secondaryCategories),
          JSON.stringify(classification.tags),
          JSON.stringify(classification.entities),
          source.language,
          source.region,
          classification.contentType,
          item.thumbnailUrl,
          source.reliability_score,
          trendingScore,
          isBreaking,
          clusterId
        )
      );

      // Keep junction table populated for fast multi-category lookups
      const catSlugs = [classification.primaryCategory, ...classification.secondaryCategories];
      for (let ci = 0; ci < catSlugs.length; ci++) {
        statements.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO article_categories (article_id, category_slug, is_primary)
             VALUES (?, ?, ?)`
          ).bind(articleId, catSlugs[ci], ci === 0 ? 1 : 0)
        );
      }

      // Add to in-memory pool to cluster siblings inside the same collection run
      recentPool.unshift({
        id: articleId,
        clusterId,
        headline,
        normalizedHeadline: normHeadline,
        publisherSlug: source.slug,
        publishedAt,
      });
      insertedForSource++;
    }

    insertedTotal += insertedForSource;
    duplicatesTotal += duplicatesForSource;

    statements.push(
      env.DB.prepare(
        `UPDATE sources
         SET etag = COALESCE(?, etag),
             last_modified = COALESCE(?, last_modified),
             last_fetched_at = ?,
             last_success_at = ?,
             last_error = NULL,
             consecutive_failures = 0,
             next_poll_at = ?,
             articles_collected = articles_collected + ?,
             avg_latency_ms = ?,
             updated_at = ?
         WHERE id = ?`
      ).bind(
        fetched.etag,
        fetched.lastModified,
        nowIso,
        nowIso,
        nextPollAt,
        insertedForSource,
        avgLatency,
        nowIso,
        source.id
      ),
      env.DB.prepare(
        `INSERT INTO collection_logs
         (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, created_at)
         VALUES (?, ?, ?, 'success', ?, ?, ?, ?, ?, ?)`
      ).bind(runId, source.id, source.name, candidateItems.length, insertedForSource, duplicatesForSource, durationMs, fetched.status, nowIso)
    );

    results.push({
      sourceId: source.id,
      sourceName: source.name,
      status: 'success',
      fetchedCount: candidateItems.length,
      insertedCount: insertedForSource,
      duplicateCount: duplicatesForSource,
      durationMs,
      httpStatus: fetched.status,
      errorMessage: null,
    });
  }

  // Update daily metrics roll-up
  const todayKey = nowIso.slice(0, 10);
  statements.push(
    env.DB.prepare(
      `INSERT INTO daily_metrics (day, articles_collected, duplicates_skipped, collection_runs, feed_errors)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(day) DO UPDATE SET
         articles_collected = daily_metrics.articles_collected + excluded.articles_collected,
         duplicates_skipped = daily_metrics.duplicates_skipped + excluded.duplicates_skipped,
         collection_runs = daily_metrics.collection_runs + 1,
         feed_errors = daily_metrics.feed_errors + excluded.feed_errors`
    ).bind(todayKey, insertedTotal, duplicatesTotal, errorsTotal)
  );

  // Execute in safe chunks (D1 free tier caps queries per invocation at 50, so chunk & stay concise)
  const chunkSize = 40;
  for (let offset = 0; offset < statements.length; offset += chunkSize) {
    const slice = statements.slice(offset, offset + chunkSize);
    if (slice.length > 0) {
      await env.DB.batch(slice);
    }
  }

  // Opportunistically run lightweight retention cleanup once per day around 03:00 UTC
  const nowDate = new Date();
  if (options?.trigger === 'cron' && nowDate.getUTCHours() === 3 && nowDate.getUTCMinutes() < 6) {
    await runRetentionCleanup(env).catch(() => {});
  }

  return {
    runId,
    sourcesPolled: dueSources.length,
    insertedTotal,
    duplicatesTotal,
    errorsTotal,
    durationMs: Date.now() - runStart,
    results,
  };
}
