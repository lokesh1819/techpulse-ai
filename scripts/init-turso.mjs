#!/usr/bin/env node
/**
 * Apply migrations/0001_initial_schema.sql and 0002_seed_categories_sources.sql
 * to a Turso (libSQL) or local SQLite database.
 *
 * Usage:
 *   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:init:turso
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || undefined;

if (!url) {
  console.error('Error: Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN for remote Turso DB).');
  process.exit(1);
}

const client = createClient({ url, authToken });

for (const file of ['migrations/0001_initial_schema.sql', 'migrations/0002_seed_categories_sources.sql']) {
  const sql = readFileSync(resolve(file), 'utf8');
  console.log(`Applying ${file}...`);
  await client.executeMultiple(sql);
  console.log(`  OK: ${file}`);
}

const counts = await client.execute(
  'SELECT (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM sources) AS sources, (SELECT COUNT(*) FROM site_settings) AS settings'
);
console.log('Seeded database counts:', counts.rows[0]);
client.close();
