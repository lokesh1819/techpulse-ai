/**
 * Vercel Functions catch-all handler for /api/*, /rss.xml, /rss/:slug.xml, /sitemap.xml, and /robots.txt.
 * Reuses the exact same router, security controls, FTS5 search, and SEO generators as Cloudflare Workers.
 */
import { routeApi } from '../worker/router';
import { errorResponse, isValidSlug } from '../worker/security';
import { handleRobotsTxt, handleRssFeed, handleSitemapXml } from '../worker/seo';
import { createNoopExecutionContext, getVercelEnv } from './_lib/envAdapter';

async function handler(request: Request): Promise<Response> {
  const env = getVercelEnv();
  const ctx = createNoopExecutionContext();
  const incomingUrl = new URL(request.url);

  // Restore original path when rewritten via vercel.json (?__tp_path=...)
  const rewrittenPath = incomingUrl.searchParams.get('__tp_path');
  let effectiveRequest = request;
  let path = incomingUrl.pathname;

  if (rewrittenPath) {
    const cleanTarget = new URL(rewrittenPath.startsWith('/') ? rewrittenPath : `/${rewrittenPath}`, incomingUrl.origin);
    incomingUrl.searchParams.forEach((value, key) => {
      if (key !== '__tp_path') cleanTarget.searchParams.append(key, value);
    });
    path = cleanTarget.pathname;
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    effectiveRequest = new Request(cleanTarget.toString(), {
      method: request.method,
      headers: request.headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
    });
  }

  try {
    if (path === '/sitemap.xml') return await handleSitemapXml(env);
    if (path === '/robots.txt') return handleRobotsTxt(env);
    if (path === '/rss.xml') return await handleRssFeed(env);
    const rssCatMatch = /^\/rss\/([a-z0-9-]+)\.xml$/.exec(path);
    if (rssCatMatch && isValidSlug(rssCatMatch[1])) {
      return await handleRssFeed(env, rssCatMatch[1]);
    }
    if (path.startsWith('/api/')) {
      return await routeApi(effectiveRequest, env, ctx);
    }
    return errorResponse(`Route not found: ${path}`, 404, 'NOT_FOUND');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('[TechPulse Vercel API]', message);
    return errorResponse(message, 500, 'INTERNAL_ERROR');
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
