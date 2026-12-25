#!/usr/bin/env node
/**
 * Initialize & seed Neon PostgreSQL using migrations/postgres/0001_initial_schema.sql
 * and shared seed data converted safely from migrations/0002_seed_categories_sources.sql.
 *
 * Uses `pg` with an automatic fallback to public DNS (1.1.1.1 / 8.8.8.8) if the local
 * network DNS refuses *.neon.tech resolution.
 *
 * Usage:
 *   $env:DATABASE_URL = "postgresql://..."
 *   npm.cmd run db:init:neon
 */
import dns from 'node:dns';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';

const rawUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
if (!rawUrl) {
  console.error('Error: Set DATABASE_URL (your Neon connection string).');
  process.exit(1);
}

// Remove channel_binding=require only if unsupported by older node-pg versions (sslmode=require stays enforced)
const parsedUrl = new URL(rawUrl);
parsedUrl.searchParams.delete('channel_binding');

async function resolveWithFallback(hostname) {
  try {
    const res = await dns.promises.lookup(hostname, { family: 4 });
    return res.address;
  } catch {
    const resolver = new dns.promises.Resolver();
    resolver.setServers(['1.1.1.1', '8.8.8.8']);
    const addresses = await resolver.resolve4(hostname);
    if (!addresses || addresses.length === 0) {
      throw new Error(`Could not resolve ${hostname}`);
    }
    return addresses[0];
  }
}

const originalHost = parsedUrl.hostname;
const targetIp = await resolveWithFallback(originalHost);

const client = new pg.Client({
  host: targetIp,
  port: Number(parsedUrl.port) || 5432,
  database: parsedUrl.pathname.replace(/^\//, '') || 'neondb',
  user: decodeURIComponent(parsedUrl.username),
  password: decodeURIComponent(parsedUrl.password),
  ssl: {
    servername: originalHost,
    rejectUnauthorized: true,
  },
});

function splitStatements(script) {
  const statements = [];
  let current = '';
  let inSingleQuote = false;
  for (let i = 0; i < script.length; i++) {
    const ch = script[i];
    if (ch === '-' && script[i + 1] === '-' && !inSingleQuote) {
      while (i < script.length && script[i] !== '\n') i++;
      continue;
    }
    if (ch === "'") {
      current += ch;
      if (inSingleQuote && script[i + 1] === "'") {
        current += "'";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
    } else if (ch === ';' && !inSingleQuote) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

await client.connect();
console.log(`Connected to Neon Postgres (${originalHost} via ${targetIp}).`);

try {
  console.log('1/2 Applying Neon Postgres schema...');
  const schemaSql = readFileSync(resolve('migrations/postgres/0001_initial_schema.sql'), 'utf8');
  for (const stmt of splitStatements(schemaSql)) {
    await client.query(stmt);
  }
  console.log('  OK: Schema & GIN full-text search index created.');

  console.log('2/2 Seeding categories, 30 verified RSS/Atom sources & default settings...');
  const rawSeed = readFileSync(resolve('migrations/0002_seed_categories_sources.sql'), 'utf8');
  for (const stmt of splitStatements(rawSeed)) {
    let pgStmt = stmt.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
    if (/^\s*INSERT\s+INTO\s+/i.test(pgStmt) && !/\bON\s+CONFLICT\b/i.test(pgStmt)) {
      pgStmt += ' ON CONFLICT DO NOTHING';
    }
    await client.query(pgStmt);
  }

  const counts = await client.query(
    'SELECT (SELECT COUNT(*)::int FROM categories) AS categories, (SELECT COUNT(*)::int FROM sources) AS sources, (SELECT COUNT(*)::int FROM site_settings) AS settings'
  );
  console.log('Seeded Neon DB counts:', counts.rows[0]);
} finally {
  await client.end();
}
