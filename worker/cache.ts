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

export async function matchCache(request: Request): Promise<Response | null> {
  const cache = getEdgeCache();
  if (!cache || request.method !== 'GET') return null;
  try {
    const hit = await cache.match(request);
    if (!hit) return null;
    const headers = new Headers(hit.headers);
    headers.set('X-Cache', 'HIT');
    return new Response(hit.body, {
      status: hit.status,
      statusText: hit.statusText,
      headers,
    });
  } catch {
    return null;
  }
}

export function putCache(
  request: Request,
  response: Response,
  ttlSeconds: number,
  ctx?: ExecutionContext
): void {
  if (request.method !== 'GET' || !response.ok) return;

  // Always set CDN cache headers (works natively on Vercel CDN & Cloudflare)
  try {
    response.headers.set(
      'Cache-Control',
      `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`
    );
  } catch {
    // Immutable response headers (ignore)
  }

  const cache = getEdgeCache();
  if (!cache) return;
  try {
    const cloned = response.clone();
    const headers = new Headers(cloned.headers);
    headers.set('X-Cache', 'MISS');
    const cacheable = new Response(cloned.body, {
      status: cloned.status,
      statusText: cloned.statusText,
      headers,
    });
    const promise = cache.put(request, cacheable).catch(() => {});
    if (ctx) {
      ctx.waitUntil(promise);
    }
  } catch {
    // Ignore cache API errors in local dev
  }
}
