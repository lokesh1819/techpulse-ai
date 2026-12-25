/**
 * Lightweight D1-compatible adapter over @libsql/client (Turso / libSQL / local SQLite).
 * Lets the entire worker/ codebase (SQLite + FTS5 + triggers) run unchanged on Vercel Functions.
 */
import { createClient, type Client, type InValue, type ResultSet } from '@libsql/client';

let cachedClient: Client | null = null;
let cachedKey = '';

function getClient(): Client {
  const url =
    process.env.TURSO_DATABASE_URL ||
    process.env.LIBSQL_URL ||
    process.env.DATABASE_URL ||
    '';
  const authToken =
    process.env.TURSO_AUTH_TOKEN ||
    process.env.LIBSQL_AUTH_TOKEN ||
    undefined;

  if (!url) {
    throw new Error(
      'Database URL is not configured. Connect Turso (or set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN) in Vercel Environment Variables.'
    );
  }

  const key = `${url}|${authToken ?? ''}`;
  if (!cachedClient || cachedKey !== key) {
    cachedClient = createClient({ url, authToken });
    cachedKey = key;
  }
  return cachedClient;
}

function normalizeArg(value: unknown): InValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value instanceof Uint8Array || value instanceof ArrayBuffer) return value;
  return String(value);
}

function rowToObject(rs: ResultSet, idx: number): Record<string, unknown> {
  const row = rs.rows[idx];
  const obj: Record<string, unknown> = {};
  for (let c = 0; c < rs.columns.length; c++) {
    obj[rs.columns[c]] = row[c];
  }
  return obj;
}

class LibsqlStatement {
  readonly sql: string;
  readonly args: InValue[];

  constructor(sql: string, args: InValue[] = []) {
    this.sql = sql;
    this.args = args;
  }

  bind(...values: unknown[]): LibsqlStatement {
    return new LibsqlStatement(this.sql, values.map(normalizeArg));
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: true; meta: { changes: number } }> {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    const results = rs.rows.map((_, i) => rowToObject(rs, i) as T);
    return { results, success: true, meta: { changes: rs.rowsAffected } };
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    if (rs.rows.length === 0) return null;
    const obj = rowToObject(rs, 0);
    if (colName) return (obj[colName] as T) ?? null;
    return obj as T;
  }

  async run(): Promise<{ success: true; meta: { changes: number; last_row_id: number } }> {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    return {
      success: true,
      meta: {
        changes: rs.rowsAffected,
        last_row_id: Number(rs.lastInsertRowid ?? 0),
      },
    };
  }
}

export function createLibsqlD1Adapter(): D1Database {
  const adapter = {
    prepare(query: string) {
      return new LibsqlStatement(query);
    },
    async batch(statements: LibsqlStatement[]) {
      if (statements.length === 0) return [];
      const results = await getClient().batch(
        statements.map((s) => ({ sql: s.sql, args: s.args })),
        'write'
      );
      return results.map((rs) => ({
        results: rs.rows.map((_, i) => rowToObject(rs, i)),
        success: true,
        meta: {
          changes: rs.rowsAffected,
          last_row_id: Number(rs.lastInsertRowid ?? 0),
        },
      }));
    },
  };
  return adapter as unknown as D1Database;
}
