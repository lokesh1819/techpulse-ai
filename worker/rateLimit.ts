import type { Env } from './env';
import { getClientIp } from './security';

/**
 * Lightweight fixed-window rate limiter stored in D1.
 * Keeps write overhead low by only running on sensitive / mutating endpoints
 * (login, reports, manual collect, click tracking, search burst protection).
 */
export async function checkRateLimit(
  request: Request,
  env: Env,
  scope: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const ip = getClientIp(request);
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / windowSeconds) * windowSeconds;
  const bucketKey = `${scope}:${ip}:${windowStart}`;

  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_limits (bucket_key, count, window_start)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET count = count + 1
       RETURNING count`
    )
      .bind(bucketKey, windowStart)
      .first<{ count: number }>();

    const count = row?.count ?? 1;
    const retryAfterSeconds = Math.max(1, windowStart + windowSeconds - nowSec);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      retryAfterSeconds,
    };
  } catch {
    // Fail open for non-critical read UX; callers with strict security (login) handle separately
    return { allowed: true, remaining: maxRequests, retryAfterSeconds: 0 };
  }
}
