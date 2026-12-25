/**
 * URL validation, canonicalization, tracking parameter stripping, SSRF protection, and SHA-256 hashing.
 */

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'utm_name',
  'utm_reader',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'yclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
  'ref_url',
  'rss',
  'source',
  'taid',
  'ncid',
  'ocid',
  'cmpid',
  'smid',
  'guccounter',
  'guce_referrer',
  'guce_referrer_sig',
  's_kwcid',
  'igshid',
]);

const PRIVATE_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
]);

export function isPrivateOrBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (PRIVATE_HOSTNAMES.has(host)) return true;
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    return true;
  }

  // IPv4 checks
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, loopback
    if (a === 169 && b === 254) return true; // link-local & cloud metadata 169.254.169.254
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast/reserved
  }

  // IPv6 checks
  if (host.includes(':')) {
    if (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80') ||
      host.startsWith('ff') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:192.168.') ||
      host.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
  }

  return false;
}

export function validateExternalHttpUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  if (isPrivateOrBlockedHostname(parsed.hostname)) {
    return null;
  }

  return parsed.toString();
}

export function validateFeedUrl(rawUrl: string): string | null {
  const safe = validateExternalHttpUrl(rawUrl);
  if (!safe) return null;
  const parsed = new URL(safe);
  // Require standard web ports for feed fetching (prevents port scanning)
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return null;
  }
  return safe;
}

export function canonicalizeUrl(rawUrl: string): string | null {
  const safe = validateExternalHttpUrl(rawUrl);
  if (!safe) return null;

  const parsed = new URL(safe);
  parsed.hash = '';
  parsed.hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');

  // Strip tracking query params and sort the rest for deterministic dedup
  const kept: Array<[string, string]> = [];
  parsed.searchParams.forEach((value, key) => {
    const lk = key.toLowerCase();
    if (!TRACKING_PARAMS.has(lk) && !lk.startsWith('utm_')) {
      kept.push([lk, value]);
    }
  });
  kept.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  parsed.search = '';
  for (const [k, v] of kept) {
    parsed.searchParams.append(k, v);
  }

  // Normalize trailing slash on non-root paths
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }

  // Upgrade http -> https only for canonical comparison key
  if (parsed.protocol === 'http:') {
    parsed.protocol = 'https:';
  }

  return parsed.toString();
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function validateImageUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://')) return null;
  const safe = validateExternalHttpUrl(trimmed);
  if (!safe) return null;
  // Block common tracking pixels
  if (/1x1|pixel|spacer|blank\.gif|feedburner|doubleclick|googlesyndication/i.test(safe)) {
    return null;
  }
  return safe;
}
