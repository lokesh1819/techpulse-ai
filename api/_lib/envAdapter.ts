import type { Env } from '../../worker/env';
import { createLibsqlD1Adapter } from './libsqlAdapter';
import { createNeonD1Adapter } from './neonAdapter';

const noopAssets = {
  fetch: async () => new Response('Static assets are served directly by Vercel CDN.', { status: 404 }),
} as unknown as Fetcher;

let cachedDb: D1Database | null = null;
let cachedDialect: 'postgres' | 'sqlite' = 'postgres';

function resolveDatabase(): { db: D1Database; dialect: 'postgres' | 'sqlite' } {
  const hasNeon = Boolean(
    process.env.DATABASE_URL_POOLED ||
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.NEON_DATABASE_URL
  );
  const hasTurso = Boolean(process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL);

  if (hasNeon && !hasTurso) {
    if (!cachedDb || cachedDialect !== 'postgres') {
      cachedDb = createNeonD1Adapter();
      cachedDialect = 'postgres';
    }
    return { db: cachedDb, dialect: 'postgres' };
  }

  if (hasTurso) {
    if (!cachedDb || cachedDialect !== 'sqlite') {
      cachedDb = createLibsqlD1Adapter();
      cachedDialect = 'sqlite';
    }
    return { db: cachedDb, dialect: 'sqlite' };
  }

  // Default to Neon adapter (throws a clear message at query time if unconfigured)
  if (!cachedDb || cachedDialect !== 'postgres') {
    cachedDb = createNeonD1Adapter();
    cachedDialect = 'postgres';
  }
  return { db: cachedDb, dialect: 'postgres' };
}

export function getVercelEnv(): Env {
  const { db, dialect } = resolveDatabase();

  return {
    DB: db,
    DB_DIALECT: dialect,
    ASSETS: noopAssets,
    SITE_NAME: process.env.SITE_NAME || 'TechPulse AI',
    SITE_TAGLINE: process.env.SITE_TAGLINE || 'Real-time AI, Technology & Hardware Intelligence',
    SITE_URL:
      process.env.SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : 'http://127.0.0.1:3000'),
    DEFAULT_TIMEZONE: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
    MAX_SOURCES_PER_RUN: process.env.MAX_SOURCES_PER_RUN || '10',
    MAX_ARTICLES_PER_SOURCE: process.env.MAX_ARTICLES_PER_SOURCE || '20',
    FEED_FETCH_TIMEOUT_MS: process.env.FEED_FETCH_TIMEOUT_MS || '8000',
    FEED_MAX_BYTES: process.env.FEED_MAX_BYTES || '1500000',
    ARTICLE_RETENTION_DAYS: process.env.ARTICLE_RETENTION_DAYS || '45',
    LOG_RETENTION_DAYS: process.env.LOG_RETENTION_DAYS || '14',
    ENVIRONMENT: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
    ENABLE_ADS: process.env.ENABLE_ADS || 'false',
    ENABLE_AI_SUMMARIES: process.env.ENABLE_AI_SUMMARIES || 'false',
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    SESSION_SECRET: process.env.SESSION_SECRET,
    CONTACT_EMAIL: process.env.CONTACT_EMAIL,
  };
}

export function createNoopExecutionContext(): ExecutionContext {
  const pending: Promise<unknown>[] = [];
  return {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
    props: {},
  } as unknown as ExecutionContext;
}
