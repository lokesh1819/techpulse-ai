/**
 * Duplicate detection and story clustering using canonical URLs, normalized titles,
 * and stopword-filtered Jaccard token similarity.
 */

import { APP_CONSTANTS } from '@shared/constants';
import { normalizeTextForMatch } from './sanitizer';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can',
  'this', 'that', 'these', 'those', 'it', 'its', 'new', 'now', 'how', 'why', 'what',
  'when', 'who', 'after', 'over', 'into', 'out', 'up', 'about', 'more', 'just', 'here',
  'report', 'says', 'said', 'could', 'gets', 'getting', 'makes', 'making',
]);

export function normalizeHeadline(headline: string): string {
  return normalizeTextForMatch(headline);
}

export function tokenizeHeadline(headline: string): Set<string> {
  const normalized = normalizeHeadline(headline);
  const tokens = normalized
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function headlineSimilarity(a: string, b: string): number {
  const na = normalizeHeadline(a);
  const nb = normalizeHeadline(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  return jaccardSimilarity(tokenizeHeadline(a), tokenizeHeadline(b));
}

export interface ClusterCandidate {
  id: string;
  clusterId: string | null;
  headline: string;
  normalizedHeadline: string;
  publisherSlug: string;
  publishedAt: string;
}

/**
 * Checks whether an incoming article is either:
 * - an exact/syndicated duplicate (same publisher & near-identical headline inside window), or
 * - part of an existing multi-source story cluster.
 */
export function matchAgainstRecentArticles(
  incomingHeadline: string,
  incomingPublisherSlug: string,
  incomingPublishedAt: string,
  recent: ClusterCandidate[]
): {
  isDuplicate: boolean;
  matchedClusterId: string | null;
  matchedArticleId: string | null;
  similarity: number;
} {
  const incomingNorm = normalizeHeadline(incomingHeadline);
  const incomingTokens = tokenizeHeadline(incomingHeadline);
  const incomingTs = Date.parse(incomingPublishedAt) || Date.now();
  const windowMs = APP_CONSTANTS.DUPLICATE_WINDOW_HOURS * 60 * 60 * 1000;

  let bestScore = 0;
  let bestCandidate: ClusterCandidate | null = null;

  for (const candidate of recent) {
    const candTs = Date.parse(candidate.publishedAt) || 0;
    if (Math.abs(incomingTs - candTs) > windowMs) continue;

    // Fast exact normalized match
    if (candidate.normalizedHeadline === incomingNorm && incomingNorm.length >= 12) {
      if (candidate.publisherSlug === incomingPublisherSlug) {
        return {
          isDuplicate: true,
          matchedClusterId: candidate.clusterId,
          matchedArticleId: candidate.id,
          similarity: 1,
        };
      }
      return {
        isDuplicate: false,
        matchedClusterId: candidate.clusterId,
        matchedArticleId: candidate.id,
        similarity: 1,
      };
    }

    const sim = jaccardSimilarity(incomingTokens, tokenizeHeadline(candidate.headline));
    if (sim > bestScore) {
      bestScore = sim;
      bestCandidate = candidate;
    }
  }

  if (bestCandidate && bestScore >= 0.85 && bestCandidate.publisherSlug === incomingPublisherSlug) {
    return {
      isDuplicate: true,
      matchedClusterId: bestCandidate.clusterId,
      matchedArticleId: bestCandidate.id,
      similarity: bestScore,
    };
  }

  if (bestCandidate && bestScore >= APP_CONSTANTS.CLUSTER_SIMILARITY_THRESHOLD) {
    return {
      isDuplicate: false,
      matchedClusterId: bestCandidate.clusterId,
      matchedArticleId: bestCandidate.id,
      similarity: bestScore,
    };
  }

  return {
    isDuplicate: false,
    matchedClusterId: null,
    matchedArticleId: null,
    similarity: bestScore,
  };
}
