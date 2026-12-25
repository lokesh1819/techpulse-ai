export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DB_DIALECT?: 'sqlite' | 'postgres';

  // Config vars (wrangler.jsonc)
  SITE_NAME?: string;
  SITE_TAGLINE?: string;
  SITE_URL?: string;
  DEFAULT_TIMEZONE?: string;
  MAX_SOURCES_PER_RUN?: string;
  MAX_ARTICLES_PER_SOURCE?: string;
  FEED_FETCH_TIMEOUT_MS?: string;
  FEED_MAX_BYTES?: string;
  ARTICLE_RETENTION_DAYS?: string;
  LOG_RETENTION_DAYS?: string;
  ENVIRONMENT?: string;
  ENABLE_ADS?: string;
  ENABLE_AI_SUMMARIES?: string;

  // Secrets (configured via `wrangler secret put` or `.dev.vars`)
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD_HASH?: string;
  SESSION_SECRET?: string;
  CONTACT_EMAIL?: string;
}

export function getIntVar(val: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(val ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}
