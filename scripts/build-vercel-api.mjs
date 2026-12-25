#!/usr/bin/env node
/**
 * Bundles Vercel Functions (server/vercel-index.ts & server/vercel-collect.ts)
 * into self-contained ESM files (api/index.js & api/collect.js) so Node.js 26
 * never fails on extensionless relative imports or @shared/* path aliases.
 */
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

mkdirSync(resolve('api'), { recursive: true });

const sharedConfig = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: false,
  minify: false,
  external: ['pg', '@libsql/client', '@neondatabase/serverless', '@vercel/schedules'],
  alias: {
    '@shared': resolve('shared'),
  },
  logLevel: 'info',
};

await Promise.all([
  build({
    ...sharedConfig,
    entryPoints: [resolve('api/_src/index.ts')],
    outfile: resolve('api/index.js'),
  }),
  build({
    ...sharedConfig,
    entryPoints: [resolve('api/_src/collect.ts')],
    outfile: resolve('api/collect.js'),
  }),
]);

console.log('Bundled Vercel Functions -> api/index.js & api/collect.js');
