export function formatRelativeTime(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Just now';
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return 'Recently';

  const diffSec = Math.round((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return `${mins} min${mins === 1 ? '' : 's'} ago`;
  }
  if (diffSec < 86_400) {
    const hrs = Math.floor(diffSec / 3600);
    return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  }
  if (diffSec < 7 * 86_400) {
    const days = Math.floor(diffSec / 86_400);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatExactTime(isoDate: string | null | undefined, timeZone = 'Asia/Kolkata'): string {
  if (!isoDate) return 'Unknown time';
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return 'Unknown time';

  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toUTCString();
  }
}

export function formatNumberCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function safeExternalHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    // invalid url
  }
  return '#';
}
