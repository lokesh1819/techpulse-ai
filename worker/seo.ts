import { CATEGORY_SEEDS } from '@shared/categories';
import type { Env } from './env';
import { applySecurityHeaders, escapeXml } from './security';

export async function handleSitemapXml(env: Env): Promise<Response> {
  const siteUrl = (env.SITE_URL || 'https://techpulse-ai.workers.dev').replace(/\/$/, '');
  const nowIso = new Date().toISOString().slice(0, 10);

  const staticPaths = [
    '/',
    '/bookmarks',
    '/status',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/disclaimer',
    '/copyright',
    '/editorial-policy',
  ];

  const categoryUrls = CATEGORY_SEEDS.filter((c) => c.showInNav || !c.parentSlug).map(
    (c) => `/category/${c.slug}`
  );

  const entries = [...staticPaths, ...categoryUrls].map(
    (p) => `  <url>
    <loc>${escapeXml(`${siteUrl}${p}`)}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>${p === '/' ? 'hourly' : p.startsWith('/category/') ? 'hourly' : 'monthly'}</changefreq>
    <priority>${p === '/' ? '1.0' : p.startsWith('/category/') ? '0.8' : '0.4'}</priority>
  </url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`;

  const headers = new Headers({
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=3600',
  });
  applySecurityHeaders(headers);
  return new Response(xml, { status: 200, headers });
}

export async function handleRssFeed(env: Env, categorySlug?: string): Promise<Response> {
  const siteUrl = (env.SITE_URL || 'https://techpulse-ai.workers.dev').replace(/\/$/, '');
  const siteName = env.SITE_NAME || 'TechPulse AI';
  const title = categorySlug ? `${siteName} — ${categorySlug}` : `${siteName} — Latest AI & Tech News`;

  const query = categorySlug
    ? env.DB.prepare(
        `SELECT a.id, a.headline, a.excerpt, a.original_url, a.publisher_name, a.published_at, a.primary_category
         FROM articles a
         JOIN article_categories ac ON ac.article_id = a.id
         WHERE a.is_hidden = 0 AND ac.category_slug = ?
         ORDER BY a.published_at DESC
         LIMIT 40`
      ).bind(categorySlug)
    : env.DB.prepare(
        `SELECT id, headline, excerpt, original_url, publisher_name, published_at, primary_category
         FROM articles
         WHERE is_hidden = 0
         ORDER BY published_at DESC
         LIMIT 40`
      );

  const res = await query.all<{
    id: string;
    headline: string;
    excerpt: string;
    original_url: string;
    publisher_name: string;
    published_at: string;
    primary_category: string;
  }>();

  const items = (res.results ?? []).map(
    (a) => `    <item>
      <title>${escapeXml(a.headline)}</title>
      <link>${escapeXml(a.original_url)}</link>
      <guid isPermaLink="false">${escapeXml(a.id)}</guid>
      <pubDate>${new Date(a.published_at).toUTCString()}</pubDate>
      <category>${escapeXml(a.primary_category)}</category>
      <source url="${escapeXml(a.original_url)}">${escapeXml(a.publisher_name)}</source>
      <description>${escapeXml(`${a.excerpt} (Via ${a.publisher_name})`)}</description>
    </item>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(env.SITE_TAGLINE || 'Automated AI and technology news aggregation with source attribution.')}</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>`;

  const headers = new Headers({
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  });
  applySecurityHeaders(headers);
  return new Response(xml, { status: 200, headers });
}

export function handleRobotsTxt(env: Env): Response {
  const siteUrl = (env.SITE_URL || 'https://techpulse-ai.workers.dev').replace(/\/$/, '');
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/admin/
Disallow: /search

Sitemap: ${siteUrl}/sitemap.xml
`;
  const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
  applySecurityHeaders(headers);
  return new Response(body, { status: 200, headers });
}
