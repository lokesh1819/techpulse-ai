import { APP_CONSTANTS } from '@shared/constants';
import { type Env, getIntVar } from './env';

/**
 * Deletes expired non-featured articles, old logs, orphan clusters, and stale rate-limit buckets.
 * Keeps D1 storage well inside the 500 MB free-tier database limit.
 */
export async function runRetentionCleanup(env: Env): Promise<{
  deletedArticles: number;
  deletedLogs: number;
  deletedRateLimits: number;
}> {
  const articleDays = getIntVar(env.ARTICLE_RETENTION_DAYS, APP_CONSTANTS.DEFAULT_ARTICLE_RETENTION_DAYS, 7, 365);
  const logDays = getIntVar(env.LOG_RETENTION_DAYS, APP_CONSTANTS.DEFAULT_LOG_RETENTION_DAYS, 3, 90);

  const now = Date.now();
  const articleCutoff = new Date(now - articleDays * 86_400_000).toISOString();
  const logCutoff = new Date(now - logDays * 86_400_000).toISOString();
  const rateLimitCutoff = Math.floor(now / 1000) - 3600;

  const [artRes, logRes, rateRes] = await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM articles
       WHERE published_at < ?
         AND is_featured = 0
         AND is_editors_pick = 0`
    ).bind(articleCutoff),
    env.DB.prepare('DELETE FROM collection_logs WHERE created_at < ?').bind(logCutoff),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(rateLimitCutoff),
    env.DB.prepare(
      `DELETE FROM story_clusters
       WHERE id NOT IN (SELECT DISTINCT cluster_id FROM articles WHERE cluster_id IS NOT NULL)`
    ),
  ]);

  return {
    deletedArticles: artRes.meta?.changes ?? 0,
    deletedLogs: logRes.meta?.changes ?? 0,
    deletedRateLimits: rateRes.meta?.changes ?? 0,
  };
}
