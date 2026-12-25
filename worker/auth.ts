/**
 * Admin authentication using Web Crypto PBKDF2-SHA256 password hashing
 * and HMAC-SHA256 signed HttpOnly SameSite=Strict session cookies.
 * Zero hardcoded credentials: requires ADMIN_USERNAME, ADMIN_PASSWORD_HASH, SESSION_SECRET.
 */

import { APP_CONSTANTS } from '@shared/constants';
import type { Env } from './env';
import { timingSafeEqualStr } from './security';

export interface AdminSession {
  username: string;
  role: 'admin' | 'editor';
  exp: number;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function hashPassword(password: string, iterations = 100_000): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2:${iterations}:${bytesToBase64Url(salt)}:${bytesToBase64Url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 500_000) return false;

  try {
    const salt = base64UrlToBytes(parts[2]);
    const expectedB64 = parts[3];
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    const computedB64 = bytesToBase64Url(new Uint8Array(bits));
    return timingSafeEqualStr(computedB64, expectedB64);
  } catch {
    return false;
  }
}

async function signPayload(payloadB64: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function createSessionToken(
  session: Omit<AdminSession, 'exp'>,
  secret: string
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + APP_CONSTANTS.SESSION_TTL_SECONDS;
  const full: AdminSession = { ...session, exp };
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(full)));
  const sig = await signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export async function verifySessionToken(token: string, secret: string): Promise<AdminSession | null> {
  if (!token || !secret || secret.length < 16) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = await signPayload(payloadB64, secret);
  if (!timingSafeEqualStr(sig, expectedSig)) return null;

  try {
    const json = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(json) as Partial<AdminSession>;
    if (
      typeof parsed.username !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'editor') ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed as AdminSession;
  } catch {
    return null;
  }
}

function getCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function buildSessionCookie(token: string, requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://');
  const attrs = [
    `${APP_CONSTANTS.SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${APP_CONSTANTS.SESSION_TTL_SECONDS}`,
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildClearSessionCookie(requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://');
  const attrs = [
    `${APP_CONSTANTS.SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export async function getAdminSession(request: Request, env: Env): Promise<AdminSession | null> {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 16) {
    return null;
  }
  const token = getCookieValue(request.headers.get('Cookie'), APP_CONSTANTS.SESSION_COOKIE_NAME);
  if (!token) return null;
  return verifySessionToken(token, env.SESSION_SECRET);
}

export async function authenticateAdmin(
  username: string,
  password: string,
  env: Env
): Promise<{ username: string; role: 'admin' | 'editor' } | null> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return null;

  // 1. Check DB-backed admin users first
  const dbUser = await env.DB.prepare(
    'SELECT id, username, password_hash, role FROM admin_users WHERE username = ? LIMIT 1'
  )
    .bind(cleanUser)
    .first<{ id: number; username: string; password_hash: string; role: 'admin' | 'editor' }>();

  if (dbUser) {
    const valid = await verifyPassword(password, dbUser.password_hash);
    if (!valid) return null;
    await env.DB.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), dbUser.id)
      .run();
    return { username: dbUser.username, role: dbUser.role };
  }

  // 2. Fall back to Wrangler secret bootstrap credentials
  if (env.ADMIN_USERNAME && env.ADMIN_PASSWORD_HASH) {
    const userMatches = timingSafeEqualStr(cleanUser, env.ADMIN_USERNAME);
    const passMatches = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);
    if (userMatches && passMatches) {
      return { username: env.ADMIN_USERNAME, role: 'admin' };
    }
  }

  return null;
}
