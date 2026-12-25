#!/usr/bin/env node
/**
 * Generate a PBKDF2-SHA256 hash compatible with worker/auth.ts.
 * Usage: npm run admin:hash -- "YourStrongPassword123!"
 */
import { webcrypto } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Usage: npm run admin:hash -- "<password-at-least-10-chars>"');
  process.exit(1);
}

const iterations = 100_000;
const salt = webcrypto.getRandomValues(new Uint8Array(16));
const keyMaterial = await webcrypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(password),
  { name: 'PBKDF2' },
  false,
  ['deriveBits']
);
const bits = await webcrypto.subtle.deriveBits(
  { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
  keyMaterial,
  256
);

const b64url = (buf) =>
  Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

console.log(`pbkdf2:${iterations}:${b64url(salt)}:${b64url(bits)}`);
