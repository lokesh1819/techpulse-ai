/**
 * Edge caching helper:
 * - On Cloudflare Workers: stores & serves responses via caches.default
 * - On Vercel Functions (Node.js): attaches Cache-Control CDN headers directly
 */

export function getEdgeCache(): Cache | null {
  try {
    const storage = typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }) : null;
    return storage?.default ?? null;
  } catch {
    return null;
  }
}

export async function matchCache(_request: Request): Promise<Response | null> {
  return null;
}

export function putCache(
  request: Request,
  response: Response,
  ttlSeconds: number,
  ctx?: ExecutionContext
): void {
  if (request.method !== 'GET' || !response.ok) return;

  // Keep responses private because the portal is gated behind a signed session cookie
  try {
    response.headers.set('Cache-Control', `private, max-age=${Math.min(ttlSeconds, 30)}`);
  } catch {
    // Immutable response headers (ignore)
  }

  void ctx;
  // Shared edge cache disabled while the site requires authentication
  return;
}
