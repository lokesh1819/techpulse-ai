/**
 * D1-compatible adapter over standard PostgreSQL (`pg.Pool`) for Neon Serverless Postgres.
 * - Uses lazy initialization so build-time evaluation never crashes without DATABASE_URL.
 * - Connects directly to any pooled or direct Postgres URI (including Neon c-10 poolers).
 * - Translates SQLite `?` placeholders -> Postgres `$1, $2, ...` outside string literals.
 * - Translates `INSERT OR IGNORE INTO` -> `INSERT INTO ... ON CONFLICT DO NOTHING`.
 * - Translates 2-argument `MAX(a, b)` -> `GREATEST(a, b)`.
 * - Coerces Postgres bigint/numeric aggregate strings (`COUNT`, `SUM`) to JS numbers.
 */
import pg from 'pg';

const { Pool } = pg;

let cachedPool: pg.Pool | null = null;
let cachedUrl = '';

function sanitizeConnectionUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // node-pg handles sslmode=require via explicit ssl config; remove channel_binding flag for compatibility
    parsed.searchParams.delete('channel_binding');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function getPool(): pg.Pool {
  const rawUrl =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    '';

  if (!rawUrl) {
    throw new Error(
      'Neon Postgres connection string is missing. Set DATABASE_URL or POSTGRES_URL in Vercel Environment Variables.'
    );
  }

  if (!cachedPool || cachedUrl !== rawUrl) {
    const isLocal = /localhost|127\.0\.0\.1/i.test(rawUrl);
    cachedPool = new Pool({
      connectionString: sanitizeConnectionUrl(rawUrl),
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocal ? undefined : { rejectUnauthorized: true },
    });
    cachedUrl = rawUrl;
  }
  return cachedPool;
}

const NUMERIC_COLUMNS = new Set([
  'total',
  'today',
  'count',
  'active',
  'healthy',
  'degraded',
  'failed',
  'article_count',
  'source_count',
  'articles_collected',
  'duplicates_skipped',
  'collection_runs',
  'feed_errors',
  'article_clicks',
  'clicks',
  'bookmarks',
  'cluster_size',
]);

function coerceRowNumbers(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === 'string' && NUMERIC_COLUMNS.has(k) && /^-?\d+(\.\d+)?$/.test(v)) {
      out[k] = Number(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Translates SQLite-style SQL used in worker/ into valid PostgreSQL SQL.
 */
export function translateSqliteToPostgres(rawSql: string): string {
  let sql = rawSql;

  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(sql)) {
    sql = sql.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (!/\bON\s+CONFLICT\b/i.test(sql)) {
      sql = sql.replace(/;?\s*$/, '') + ' ON CONFLICT DO NOTHING';
    }
  }

  sql = sql.replace(/\bMAX\s*\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/gi, 'GREATEST($1, $2)');

  let paramIdx = 0;
  let inSingleQuote = false;
  let result = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        result += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      result += ch;
    } else if (ch === '?' && !inSingleQuote) {
      paramIdx++;
      result += `$${paramIdx}`;
    } else {
      result += ch;
    }
  }

  return result;
}

class NeonStatement {
  readonly rawSql: string;
  readonly args: unknown[];

  constructor(rawSql: string, args: unknown[] = []) {
    this.rawSql = rawSql;
    this.args = args;
  }

  bind(...values: unknown[]): NeonStatement {
    const normalized = values.map((v) => {
      if (v === undefined) return null;
      if (typeof v === 'boolean') return v ? 1 : 0;
      return v;
    });
    return new NeonStatement(this.rawSql, normalized);
  }

  private getPgQuery(): { text: string; params: unknown[] } {
    return { text: translateSqliteToPostgres(this.rawSql), params: this.args };
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: true; meta: { changes: number } }> {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    return {
      results: res.rows.map((r) => coerceRowNumbers(r as Record<string, unknown>) as T),
      success: true,
      meta: { changes: res.rowCount ?? res.rows.length },
    };
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    if (res.rows.length === 0) return null;
    const obj = coerceRowNumbers(res.rows[0] as Record<string, unknown>);
    if (colName) return (obj[colName] as T) ?? null;
    return obj as T;
  }

  async run(): Promise<{ success: true; meta: { changes: number; last_row_id: number } }> {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    return {
      success: true,
      meta: {
        changes: res.rowCount ?? 0,
        last_row_id: Number(((res.rows[0] as Record<string, unknown> | undefined)?.id as number | string | undefined) ?? 0),
      },
    };
  }
}

export function createNeonD1Adapter(): D1Database {
  const adapter = {
    prepare(query: string) {
      return new NeonStatement(query);
    },
    async batch(statements: NeonStatement[]) {
      if (statements.length === 0) return [];
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        const out = [];
        for (const stmt of statements) {
          const text = translateSqliteToPostgres(stmt.rawSql);
          const res = await client.query(text, stmt.args);
          out.push({
            results: res.rows.map((r) => coerceRowNumbers(r as Record<string, unknown>)),
            success: true,
            meta: {
              changes: res.rowCount ?? 0,
              last_row_id: Number(
                ((res.rows[0] as Record<string, unknown> | undefined)?.id as number | string | undefined) ?? 0
              ),
            },
          });
        }
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
  };
  return adapter as unknown as D1Database;
}
