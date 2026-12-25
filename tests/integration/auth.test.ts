import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from '../../worker/auth';

describe('admin auth cryptography', () => {
  it('hashes and verifies passwords with PBKDF2-SHA256', async () => {
    const hash = await hashPassword('StrongTestPass!2026', 100_000);
    expect(hash.startsWith('pbkdf2:100000:')).toBe(true);
    expect(await verifyPassword('StrongTestPass!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword!', hash)).toBe(false);
  });

  it('signs and validates HMAC-SHA256 session tokens and rejects tampering', async () => {
    const secret = 'a-very-long-test-session-secret-1234567890';
    const token = await createSessionToken({ username: 'admin', role: 'admin' }, secret);
    const verified = await verifySessionToken(token, secret);
    expect(verified?.username).toBe('admin');
    expect(verified?.role).toBe('admin');

    const tampered = token.slice(0, -2) + 'xx';
    expect(await verifySessionToken(tampered, secret)).toBeNull();
    expect(await verifySessionToken(token, 'different-secret-0987654321-abcdef')).toBeNull();
  });
});
