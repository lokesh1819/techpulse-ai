/**
 * Safe, zero-dependency RSS 2.0 / Atom 1.0 / RDF (RSS 1.0) parser for Cloudflare Workers.
 * Hardened against XXE, entity expansion (billion laughs), and oversized inputs.
 */

import { decodeEntities, extractFirstImageFromHtml, stripHtmlToText } from './sanitizer';
import { validateImageUrl } from './urlUtils';

export interface ParsedFeedItem {
  title: string;
  link: string;
  description: string;
  author: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
  categories: string[];
  thumbnailUrl: string | null;
  guid: string | null;
}

export interface ParsedFeed {
  format: 'rss' | 'atom' | 'rdf' | 'unknown';
  title: string;
  items: ParsedFeedItem[];
}

const MAX_ITEMS = 60;

/**
 * Strip DOCTYPE and ENTITY declarations to prevent XML entity expansion / XXE attacks.
 */
function stripXmlDeclarations(xml: string): string {
  return xml
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?(?:\]>|>)/gi, '')
    .replace(/<!ENTITY[\s\S]*?>/gi, '');
}

function unwrapCdata(raw: string): string {
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

function getTagBlocks(source: string, tagName: string): string[] {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'gi');
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    results.push(match[1]);
    if (results.length >= MAX_ITEMS + 5) break;
  }
  return results;
}

function getFirstTagContent(source: string, tagNames: string[]): string {
  for (const tagName of tagNames) {
    const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = re.exec(source);
    if (match && match[1]) {
      return unwrapCdata(match[1]).trim();
    }
  }
  return '';
}

function getAttr(tagFragment: string, attrName: string): string | null {
  const re = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const match = re.exec(tagFragment);
  const val = match?.[1] ?? match?.[2];
  return val ? decodeEntities(val.trim()) : null;
}

function extractAtomLink(entryXml: string): string {
  const linkTags = entryXml.match(/<link\b[^>]*\/?>/gi) ?? [];
  let fallback = '';
  for (const tag of linkTags) {
    const href = getAttr(tag, 'href');
    if (!href) continue;
    const rel = (getAttr(tag, 'rel') ?? 'alternate').toLowerCase();
    const type = (getAttr(tag, 'type') ?? '').toLowerCase();
    if (rel === 'alternate' && (!type || type.includes('html'))) {
      return href;
    }
    if (!fallback && rel !== 'self' && rel !== 'enclosure' && !type.startsWith('image/')) {
      fallback = href;
    }
  }
  return fallback;
}

function extractThumbnail(itemXml: string, rawDescription: string): string | null {
  // 1. media:content / media:thumbnail
  const mediaTags = itemXml.match(/<media:(?:content|thumbnail)\b[^>]*\/?>/gi) ?? [];
  for (const tag of mediaTags) {
    const url = getAttr(tag, 'url');
    const medium = (getAttr(tag, 'medium') ?? '').toLowerCase();
    const type = (getAttr(tag, 'type') ?? '').toLowerCase();
    if (url && (medium === 'image' || type.startsWith('image/') || !type)) {
      const safe = validateImageUrl(url);
      if (safe) return safe;
    }
  }

  // 2. enclosure with image type
  const enclosures = itemXml.match(/<enclosure\b[^>]*\/?>/gi) ?? [];
  for (const tag of enclosures) {
    const type = (getAttr(tag, 'type') ?? '').toLowerCase();
    const url = getAttr(tag, 'url');
    if (url && type.startsWith('image/')) {
      const safe = validateImageUrl(url);
      if (safe) return safe;
    }
  }

  // 3. Atom link rel="enclosure" with image type
  const links = itemXml.match(/<link\b[^>]*\/?>/gi) ?? [];
  for (const tag of links) {
    const rel = (getAttr(tag, 'rel') ?? '').toLowerCase();
    const type = (getAttr(tag, 'type') ?? '').toLowerCase();
    const href = getAttr(tag, 'href');
    if (href && rel === 'enclosure' && type.startsWith('image/')) {
      const safe = validateImageUrl(href);
      if (safe) return safe;
    }
  }

  // 4. First <img> in description/content HTML
  const imgFromHtml = extractFirstImageFromHtml(rawDescription);
  return validateImageUrl(imgFromHtml);
}

function extractCategories(itemXml: string): string[] {
  const out: string[] = [];
  const re = /<category\b([^>]*?)(?:\/>|>([\s\S]*?)<\/category>)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(itemXml)) !== null) {
    const attrs = match[1] ?? '';
    const inner = match[2] ? unwrapCdata(match[2]) : '';
    const label = getAttr(attrs, 'label') || getAttr(attrs, 'term') || stripHtmlToText(inner);
    if (label && label.length <= 60) {
      out.push(label.trim());
    }
    if (out.length >= 8) break;
  }
  return out;
}

export function parseFeedDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = stripHtmlToText(raw).trim();
  if (!cleaned) return null;
  const timestamp = Date.parse(cleaned);
  if (!Number.isFinite(timestamp)) return null;
  // Reject implausible dates (> 2 days in the future or before 2000)
  const now = Date.now();
  const safeTs = timestamp > now + 1000 * 60 * 60 * 48 ? now : timestamp;
  if (safeTs < Date.UTC(2000, 0, 1)) return null;
  return new Date(safeTs).toISOString();
}

export function parseFeedXml(rawXml: string): ParsedFeed {
  if (!rawXml || typeof rawXml !== 'string') {
    return { format: 'unknown', title: '', items: [] };
  }

  const xml = stripXmlDeclarations(rawXml);
  const lowerHead = xml.slice(0, 1200).toLowerCase();

  // Atom 1.0 feed
  if (lowerHead.includes('<feed') && (lowerHead.includes('<entry') || xml.toLowerCase().includes('<entry'))) {
    const feedTitle = stripHtmlToText(getFirstTagContent(xml, ['title']));
    const entries = getTagBlocks(xml, 'entry').slice(0, MAX_ITEMS);
    const items: ParsedFeedItem[] = [];

    for (const entry of entries) {
      const title = stripHtmlToText(getFirstTagContent(entry, ['title']));
      const link = extractAtomLink(entry);
      const rawDesc = getFirstTagContent(entry, ['summary', 'content']);
      const authorBlock = getFirstTagContent(entry, ['author']);
      const author =
        stripHtmlToText(getFirstTagContent(authorBlock, ['name'])) ||
        stripHtmlToText(authorBlock) ||
        null;
      const publishedAt = parseFeedDate(getFirstTagContent(entry, ['published', 'updated']));
      const updatedAt = parseFeedDate(getFirstTagContent(entry, ['updated']));
      const guid = stripHtmlToText(getFirstTagContent(entry, ['id'])) || null;
      const categories = extractCategories(entry);
      const thumbnailUrl = extractThumbnail(entry, rawDesc);

      if (title && link) {
        items.push({
          title,
          link: decodeEntities(link).trim(),
          description: rawDesc,
          author: author ? author.slice(0, 120) : null,
          publishedAt,
          updatedAt,
          categories,
          thumbnailUrl,
          guid,
        });
      }
    }

    return { format: 'atom', title: feedTitle, items };
  }

  // RSS 2.0 or RDF / RSS 1.0
  const isRdf = lowerHead.includes('<rdf:rdf');
  const format: ParsedFeed['format'] = isRdf
    ? 'rdf'
    : lowerHead.includes('<rss') || lowerHead.includes('<channel')
      ? 'rss'
      : 'unknown';

  if (format === 'unknown') {
    return { format: 'unknown', title: '', items: [] };
  }

  const channelBlock = getFirstTagContent(xml, ['channel']) || xml;
  const feedTitle = stripHtmlToText(getFirstTagContent(channelBlock, ['title']));
  const rawItems = getTagBlocks(xml, 'item').slice(0, MAX_ITEMS);
  const items: ParsedFeedItem[] = [];

  for (const item of rawItems) {
    const title = stripHtmlToText(getFirstTagContent(item, ['title']));
    let link = decodeEntities(getFirstTagContent(item, ['link'])).trim();
    if (!link) {
      const guidCandidate = decodeEntities(getFirstTagContent(item, ['guid'])).trim();
      if (/^https?:\/\//i.test(guidCandidate)) {
        link = guidCandidate;
      }
    }
    const rawDesc = getFirstTagContent(item, ['description', 'content:encoded', 'summary']);
    const author =
      stripHtmlToText(getFirstTagContent(item, ['dc:creator', 'author', 'creator'])) || null;
    const publishedAt = parseFeedDate(
      getFirstTagContent(item, ['pubDate', 'dc:date', 'published', 'updated'])
    );
    const updatedAt = parseFeedDate(getFirstTagContent(item, ['atom:updated', 'updated']));
    const guid = stripHtmlToText(getFirstTagContent(item, ['guid', 'id'])) || null;
    const categories = extractCategories(item);
    const thumbnailUrl = extractThumbnail(item, rawDesc);

    if (title && link) {
      items.push({
        title,
        link,
        description: rawDesc,
        author: author ? author.slice(0, 120) : null,
        publishedAt,
        updatedAt,
        categories,
        thumbnailUrl,
        guid,
      });
    }
  }

  return { format, title: feedTitle, items };
}
