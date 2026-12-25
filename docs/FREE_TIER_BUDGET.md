# Cloudflare Free-Tier Resource Budget & Polling Analysis

All calculations below are based on verified Cloudflare Workers and D1 Free Tier limits (as of late 2026):

| Resource | Free-Tier Limit |
|---|---|
| Worker Requests | **100,000 / day** |
| Worker CPU Time | **10 ms / request** |
| Worker Memory | **128 MB** |
| Subrequests per Invocation | **50** |
| Cron Triggers per Account | **5** |
| D1 Rows Read | **5,000,000 / day** (rows *scanned*) |
| D1 Rows Written | **100,000 / day** (`INSERT`/`UPDATE`/`DELETE`) |
| D1 Queries per Worker Invocation | **50** |
| D1 Storage | **500 MB / database** (5 GB total account) |

> TechPulse AI stays strictly within these limits by batching SQL writes with `env.DB.batch()`, polling a **staggered subset of due sources** per cron run, using conditional `ETag`/`Last-Modified` requests (`304 Not Modified`), caching public API GET responses with Cloudflare Cache API (20–300s TTL), indexing every hot query, and running daily retention cleanup.

---

## Outbound Subrequests & Estimated D1 Writes per Day

Assumptions:
- Average ~25% of polled feeds return new articles on a given poll (rest return `304` or duplicates).
- Each newly inserted article performs ~4 row writes (`articles` + FTS5 trigger + `article_categories` + `sources` update).
- Fixed cron runs per day = `1440 / interval_minutes`.

| Sources | Poll Interval | Cron Runs/Day | Subrequests/Run | Outbound Req/Day | Est. D1 Writes/Day | Fits Free Tier? |
|---:|---:|---:|---:|---:|---:|---|
| **30** | 1 min | 1,440 | 30 | 43,200 | ~22,000 | Risky (CPU spikes, publisher rate-limits) |
| **30** | **5 min** *(staggered 6/run)* | **288** | **6** | **1,728** | **~3,500–6,000** | **YES — Recommended** |
| **30** | 10 min | 144 | 15 | 2,160 | ~3,500 | YES |
| **30** | 15 min | 96 | 30 | 2,880 | ~3,000 | YES |
| **30** | 30 min | 48 | 30 | 1,440 | ~2,500 | YES |
| **70** | 5 min *(staggered 6/run)* | 288 | 6 | 1,728 | ~5,500–8,500 | YES (~1 hr avg cycle) |
| **70** | 10 min *(staggered 10/run)* | 144 | 10 | 1,440 | ~5,000 | YES (~70 min avg cycle) |
| **70** | 15 min *(staggered 12/run)* | 96 | 12 | 1,152 | ~4,500 | YES |
| **100** | 5 min *(staggered 8/run)* | 288 | 8 | 2,304 | ~8,000–12,000 | YES (~60 min avg cycle) |
| **100** | 10 min *(staggered 12/run)* | 144 | 12 | 1,728 | ~7,500 | YES |
| **200** | 5 min *(staggered 10/run)* | 288 | 10 | 2,880 | ~15,000–22,000 | YES (~100 min avg cycle) |
| **200** | 15 min *(staggered 20/run)* | 96 | 20 | 1,920 | ~14,000 | Watch 10ms CPU limit |
| **500** | 1 min | 1,440 | 50+ | 72,000+ | >100,000 | **NO** — exceeds D1 writes & subrequests |
| **500** | 5 min *(staggered 12/run)* | 288 | 12 | 3,456 | ~25,000–38,000 | **Tight** (~3.5 hr full cycle; CPU care) |
| **500** | 30 min *(split across 5 crons)* | 240 | 12 | 2,880 | ~22,000 | Feasible w/ aggressive `ETag` & backoff |

## Recommended Initial Configuration (₹0/month)

- **Active Sources:** 30 verified RSS/Atom feeds
- **Cron Trigger:** `*/5 * * * *` (every 5 minutes)
- **Max Sources per Run:** `6` (full sweep every 25 minutes; priority-1 sources with shorter `poll_interval_minutes` get polled first!)
- **Article Retention:** 45 days (~10,000–25,000 articles ≈ 15–40 MB, <10% of the 500 MB D1 cap)
- **Log Retention:** 14 days
- **API Caching:** 20–45s on live feeds, 180–300s on categories/tags/sources

## Scaling Path Beyond 200+ Sources

When scaling past 200 active feeds, keep costs ₹0 by adding staggered **GitHub Actions** cron workflows or splitting feeds across up to 5 Cloudflare Cron Triggers (`MAX_SOURCES_PER_RUN=10`). Only consider paid Workers ($5/mo) if CPU time exceeds 10 ms or D1 writes approach 80k/day.
