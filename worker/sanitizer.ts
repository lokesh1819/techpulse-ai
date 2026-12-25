import { APP_CONSTANTS } from '@shared/constants';

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
};

export function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => {
      return HTML_ENTITIES[name.toLowerCase()] ?? full;
    });
}

/**
 * Converts arbitrary externally supplied HTML/CDATA into clean plain text.
 * Strips script/style/iframe/object/embed blocks and all tags, decoding entities once.
 */
export function stripHtmlToText(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return '';

  let cleaned = input
    // Remove CDATA markers if any leaked
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    // Remove dangerous containers entirely including contents
    .replace(/<(script|style|iframe|object|embed|noscript|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    // Remove HTML comments
    .replace(/<!--[\s\S]*?-->/g, ' ')
    // Strip remaining tags
    .replace(/<[^>]+>/g, ' ');

  // Decode entities after stripping tags so &lt;script&gt; cannot become active HTML
  cleaned = decodeEntities(cleaned);

  // Strip any angle-bracket remnants after decoding so output is guaranteed plain text
  cleaned = cleaned.replace(/[<>]/g, '');

  // Collapse whitespace & control characters
  return cleaned.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function cleanHeadline(input: string | null | undefined): string {
  const text = stripHtmlToText(input);
  if (text.length <= APP_CONSTANTS.MAX_HEADLINE_LENGTH) return text;
  return text.slice(0, APP_CONSTANTS.MAX_HEADLINE_LENGTH - 1).trimEnd() + '…';
}

export function cleanExcerpt(input: string | null | undefined, maxLen = APP_CONSTANTS.MAX_EXCERPT_LENGTH): string {
  let text = stripHtmlToText(input);
  // Remove common boilerplate endings from RSS feeds
  text = text
    .replace(/\s*(Read more|Continue reading|The post .*? appeared first on .*?\.?|Comments)\s*$/i, '')
    .trim();

  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trimEnd() + '…';
}

export function normalizeTextForMatch(input: string): string {
  return stripHtmlToText(input)
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract the first plausible https image URL from an HTML snippet (e.g. description img tag).
 */
export function extractFirstImageFromHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  const match = /<img[^>]+src\s*=\s*["'](https:\/\/[^"']+)["']/i.exec(html);
  return match ? decodeEntities(match[1]) : null;
}
