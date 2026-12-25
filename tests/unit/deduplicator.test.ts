import { describe, expect, it } from 'vitest';
import { headlineSimilarity, matchAgainstRecentArticles, normalizeHeadline } from '../../worker/deduplicator';
import { computeTrendingScore, evaluateBreakingNews } from '../../worker/ranking';

describe('deduplicator', () => {
  it('detects exact duplicate from same publisher', () => {
    const now = new Date().toISOString();
    const res = matchAgainstRecentArticles(
      'NVIDIA Unveils Next-Gen GPU Architecture',
      'toms-hardware',
      now,
      [
        {
          id: 'abc123',
          clusterId: null,
          headline: 'NVIDIA Unveils Next-Gen GPU Architecture!',
          normalizedHeadline: normalizeHeadline('NVIDIA Unveils Next-Gen GPU Architecture!'),
          publisherSlug: 'toms-hardware',
          publishedAt: now,
        },
      ]
    );
    expect(res.isDuplicate).toBe(true);
  });

  it('clusters similar reporting from different publishers instead of dropping it', () => {
    const now = new Date().toISOString();
    const res = matchAgainstRecentArticles(
      'Apple announces MacBook Pro powered by M5 chip',
      '9to5mac',
      now,
      [
        {
          id: 'def456',
          clusterId: null,
          headline: 'Apple announces new MacBook Pro with M5 chip',
          normalizedHeadline: normalizeHeadline('Apple announces new MacBook Pro with M5 chip'),
          publisherSlug: 'the-verge',
          publishedAt: now,
        },
      ]
    );
    expect(res.isDuplicate).toBe(false);
    expect(res.matchedArticleId).toBe('def456');
    expect(headlineSimilarity('Apple announces MacBook Pro powered by M5 chip', 'Apple announces new MacBook Pro with M5 chip')).toBeGreaterThan(0.5);
  });
});

describe('ranking', () => {
  it('ranks newer multi-source stories higher than older single-source stories', () => {
    const nowMs = Date.now();
    const fresh = computeTrendingScore({
      publishedAt: new Date(nowMs - 30 * 60_000).toISOString(),
      sourceReliability: 95,
      clusterSize: 3,
      clicks: 12,
      bookmarks: 4,
      nowMs,
    });
    const old = computeTrendingScore({
      publishedAt: new Date(nowMs - 36 * 3_600_000).toISOString(),
      sourceReliability: 80,
      clusterSize: 1,
      clicks: 2,
      bookmarks: 0,
      nowMs,
    });
    expect(fresh).toBeGreaterThan(old);
  });

  it('does not label stale articles as breaking news', () => {
    const nowMs = Date.now();
    expect(
      evaluateBreakingNews({
        headline: 'Breaking urgent outage',
        publishedAt: new Date(nowMs - 24 * 3_600_000).toISOString(),
        sourceReliability: 99,
        clusterSize: 5,
        contentType: 'security_advisory',
        nowMs,
      })
    ).toBe(false);
  });
});
