import { runFeedCollection } from './collector';
import type { Env } from './env';
import { routeApi } from './router';
import { applySecurityHeaders, errorResponse, isValidSlug } from './security';
import { handleRobotsTxt, handleRssFeed, handleSitemapXml } from './seo';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path.startsWith('/api/')) {
        return await routeApi(request, env, ctx);
      }
      if (path === '/sitemap.xml') {
        return await handleSitemapXml(env);
      }
      if (path === '/robots.txt') {
        return handleRobotsTxt(env);
      }
      if (path === '/rss.xml') {
        return await handleRssFeed(env);
      }
      const rssCatMatch = /^\/rss\/([a-z0-9-]+)\.xml$/.exec(path);
      if (rssCatMatch && isValidSlug(rssCatMatch[1])) {
        return await handleRssFeed(env, rssCatMatch[1]);
      }

      // Fall back to serving built React static assets (SPA)
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      applySecurityHeaders(headers);
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    } catch (err) {
      console.error('Unhandled Worker error:', err);
      if (path.startsWith('/api/')) {
        return errorResponse('Internal server error', 500, 'INTERNAL_ERROR');
      }
      return new Response('Internal server error', { status: 500 });
    }
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runFeedCollection(env, { trigger: 'cron' }).then((summary) => {
        console.log(
          `[TechPulse Cron] run=${summary.runId} polled=${summary.sourcesPolled} inserted=${summary.insertedTotal} dup=${summary.duplicatesTotal} errors=${summary.errorsTotal} ms=${summary.durationMs}`
        );
      })
    );
  },
} satisfies ExportedHandler<Env>;
