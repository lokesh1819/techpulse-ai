/**
 * D1-compatible adapter over Neon serverless Postgres (@neondatabase/serverless).
 * - Uses lazy initialization so build-time module evaluation never crashes without DATABASE_URL.
 * - Translates SQLite `?` placeholders -> Postgres `$1, $2, ...` outside string literals.
 * - Translates `INSERT OR IGNORE INTO` -> `INSERT INTO ... ON CONFLICT DO NOTHING`.
 * - Translates 2-argument `MAX(a, b)` -> `GREATEST(a, b)`.
 * - Coerces Postgres bigint/numeric aggregate strings (`COUNT`, `SUM`) to JS numbers.
 */
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedUrl = '';

function getSqlClient(): NeonQueryFunction<false, false> {
  const url =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    '';

  if (!url) {
    throw new Error(
      'Neon Postgres connection string is missing. Connect Neon in Vercel Marketplace (sets DATABASE_URL / POSTGRES_URL).'
    );
  }

  if (!cachedSql || cachedUrl !== url) {
    cachedSql = neon(url);
    cachedUrl = url;
  }
  return cachedSql;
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

  // Convert INSERT OR IGNORE INTO ... -> INSERT INTO ... ON CONFLICT DO NOTHING
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(sql)) {
    sql = sql.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (!/\bON\s+CONFLICT\b/i.test(sql)) {
      sql = sql.replace(/;?\s*$/, '') + ' ON CONFLICT DO NOTHING';
    }
  }

  // Convert SQLite 2-arg scalar MAX(a, b) -> PostgreSQL GREATEST(a, b)
  sql = sql.replace(/\bMAX\s*\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/gi, 'GREATEST($1, $2)');

  // Replace positional ? with $1, $2, ... outside single-quoted string literals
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
    const rows = (await getSqlClient().query(text, params)) as Record<string, unknown>[];
    return {
      results: rows.map((r) => coerceRowNumbers(r) as T),
      success: true,
      meta: { changes: rows.length },
    };
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const { text, params } = this.getPgQuery();
    const rows = (await getSqlClient().query(text, params)) as Record<string, unknown>[];
    if (!rows || rows.length === 0) return null;
    const obj = coerceRowNumbers(rows[0]);
    if (colName) return (obj[colName] as T) ?? null;
    return obj as T;
  }

  async run(): Promise<{ success: true; meta: { changes: number; last_row_id: number } }> {
    const { text, params } = this.getPgQuery();
    const rows = (await getSqlClient().query(text, params)) as Record<string, unknown>[];
    return {
      success: true,
      meta: {
        changes: rows.length,
        last_row_id: Number((rows[0]?.id as number | string | undefined) ?? 0),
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
      const sql = getSqlClient();
      const queries = statements.map((s) =>
        sql.query(translateSqliteToPostgres(s.rawSql), s.args)
      );
      const batchResults = (await sql.transaction(queries)) as Record<string, unknown>[][];
      return batchResults.map((rows) => ({
        results: (rows ?? []).map((r) => coerceRowNumbers(r)),
        success: true,
        meta: {
          changes: rows?.length ?? 0,
          last_row_id: Number((rows?.[0]?.id as number | string | undefined) ?? 0),
        },
      }));
    },
  };
  return adapter as unknown as D1Database;
}
