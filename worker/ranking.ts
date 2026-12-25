/**
 * Transparent time-decay ranking for Trending, Breaking, and Top Stories.
 * Never fabricates popularity metrics — operates solely on real timestamps,
 * independent source counts, source reliability, and genuine click/bookmark counts.
 */

export interface RankingInput {
  publishedAt: string;
  sourceReliability: number; // 1–100
  clusterSize: number; // number of independent sources covering the story
  clicks: number;
  bookmarks: number;
  isEditorsPick?: boolean;
  nowMs?: number;
}

export function computeTrendingScore(input: RankingInput): number {
  const nowMs = input.nowMs ?? Date.now();
  const pubMs = Date.parse(input.publishedAt);
  const ageHours = Number.isFinite(pubMs) ? Math.max(0.1, (nowMs - pubMs) / 3_600_000) : 48;

  // Source reliability base (0.5 – 1.5)
  const reliabilityFactor = 0.5 + Math.max(0, Math.min(100, input.sourceReliability)) / 100;

  // Multi-source coverage boost (independent confirmation)
  const coverageBoost = Math.max(1, input.clusterSize) * 1.45;

  // Real user engagement boost (log-scaled so viral spikes stay balanced)
  const engagement = Math.log1p(Math.max(0, input.clicks) + Math.max(0, input.bookmarks) * 3) * 1.6;

  // Editorial pick gentle nudge
  const editorialBonus = input.isEditorsPick ? 1.5 : 0;

  // Hacker News-inspired gravity time decay
  const numerator = reliabilityFactor * 2.2 + coverageBoost + engagement + editorialBonus;
  const score = numerator / Math.pow(ageHours + 2, 1.35);

  return Math.round(score * 1000) / 1000;
}

const BREAKING_KEYWORDS = /\b(breaking|urgent|emergency|zero-day|actively exploited|acquired|acquires|launches|unveils|announces|outage|breach|cisa)\b/i;

/**
 * Strict criteria so ordinary articles are NOT labeled breaking news.
 */
export function evaluateBreakingNews(input: {
  headline: string;
  publishedAt: string;
  sourceReliability: number;
  clusterSize: number;
  contentType: string;
  nowMs?: number;
}): boolean {
  const nowMs = input.nowMs ?? Date.now();
  const pubMs = Date.parse(input.publishedAt);
  if (!Number.isFinite(pubMs)) return false;

  const ageHours = (nowMs - pubMs) / 3_600_000;
  if (ageHours > 6 || ageHours < -2) return false;

  // Critical security advisory from trusted authority
  if (input.contentType === 'security_advisory' && input.sourceReliability >= 92) {
    return true;
  }

  // Confirmed by 2+ independent publishers recently
  if (input.clusterSize >= 2 && input.sourceReliability >= 85) {
    return true;
  }

  // Major announcement from a top-tier official/verified publisher
  if (input.sourceReliability >= 94 && BREAKING_KEYWORDS.test(input.headline)) {
    return true;
  }

  return false;
}
