#!/usr/bin/env node
/**
 * Initialize & seed Neon PostgreSQL using migrations/postgres/0001_initial_schema.sql
 * and shared seed data converted safely from migrations/0002_seed_categories_sources.sql.
 *
 * Usage:
 *   $env:DATABASE_URL = "postgresql://..."
 *   npm.cmd run db:init:neon
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
if (!url) {
  console.error('Error: Set DATABASE_URL (your Neon direct connection string).');
  process.exit(1);
}

const sql = neon(url);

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

console.log('1/2 Applying Neon Postgres schema...');
const schemaSql = readFileSync(resolve('migrations/postgres/0001_initial_schema.sql'), 'utf8');
for (const stmt of splitStatements(schemaSql)) {
  await sql.query(stmt);
}
console.log('  OK: Schema & GIN full-text search index created.');

console.log('2/2 Seeding categories, 30 verified RSS/Atom sources & default settings...');
const rawSeed = readFileSync(resolve('migrations/0002_seed_categories_sources.sql'), 'utf8');
for (const stmt of splitStatements(rawSeed)) {
  let pgStmt = stmt.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
  if (/^\s*INSERT\s+INTO\s+/i.test(pgStmt) && !/\bON\s+CONFLICT\b/i.test(pgStmt)) {
    pgStmt += ' ON CONFLICT DO NOTHING';
  }
  await sql.query(pgStmt);
}

const counts = await sql.query(
  'SELECT (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM sources) AS sources, (SELECT COUNT(*) FROM site_settings) AS settings'
);
console.log('Seeded Neon DB counts:', counts[0]);
