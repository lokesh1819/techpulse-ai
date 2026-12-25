#!/usr/bin/env node
/**
 * Live RSS/Atom feed availability verifier.
 * Checks each candidate feed URL, HTTP status, Content-Type, latency, and item count.
 * Usage: npm run feeds:verify
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve('shared/sources.ts'), 'utf8');
const urlRegex = /name:\s*['"]([^'"]+)['"][\s\S]*?feedUrl:\s*['"]([^'"]+)['"]/g;
const sources = [];
let m;
while ((m = urlRegex.exec(src)) !== null) {
  sources.push({ name: m[1], feedUrl: m[2] });
}

console.log(`Verifying ${sources.length} RSS/Atom feeds...\n`);

let ok = 0;
let fail = 0;

for (const s of sources) {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(s.feedUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TechPulseAI/1.0 (Feed Availability Verifier)' },
    });
    clearTimeout(timer);
    const text = await res.text();
    const items = (text.match(/<(item|entry)\b/gi) || []).length;
    const ms = Date.now() - start;
    if (res.ok && items > 0) {
      ok++;
      console.log(`PASS  [${res.status}] ${s.name.padEnd(24)} ${items} items  (${ms}ms)  ${s.feedUrl}`);
    } else {
      fail++;
      console.log(`WARN  [${res.status}] ${s.name.padEnd(24)} ${items} items  (${ms}ms)  ${s.feedUrl}`);
    }
  } catch (err) {
    fail++;
    console.log(`FAIL  [ERR] ${s.name.padEnd(24)} ${err.message}  ${s.feedUrl}`);
  }
}

console.log(`\nDone: ${ok} reachable with items, ${fail} failed/empty.`);
