# System Architecture

TechPulse AI uses a single-deployment **Cloudflare Workers + Static Assets** architecture backed by **Cloudflare D1 (SQLite + FTS5)**, **Cloudflare Cache API**, and **Cron Triggers**.

```mermaid
flowchart LR
  Feeds["30+ Verified RSS/Atom Feeds"] --> Cron["Cron Trigger (*/5 min)"]
  Cron --> Collector["worker/collector.ts"]
  Collector --> Parser["Safe XML Parser"]
  Parser --> Sanitize["Sanitizer + URL Canonicalizer"]
  Sanitize --> Dedup["Deduplicator & Clusterer"]
  Dedup --> Classify["Classifier + Entity Tagger"]
  Classify --> Rank["Time-Decay Ranking"]
  Rank --> D1[("Cloudflare D1 + FTS5")]
  D1 --> API["REST API (worker/routes/*)"]
  API --> Cache["Cloudflare Cache API"]
  Cache --> SPA["React 19 + Vite + Tailwind SPA"]
  SPA --> PWA["Service Worker + LocalStorage"]
```

## Why Cloudflare Workers Static Assets + D1?

- **Single origin, zero CORS complexity**: The Worker serves `/api/*`, `/rss.xml`, `/sitemap.xml`, and `/robots.txt` first (`run_worker_first`), and serves the compiled React SPA from `./dist` for all other routes.
- **₹0 recurring cost**: No separate VPS, Redis, Algolia, or paid hosting bill. FTS5 provides real BM25 full-text search inside D1.
- **24/7 hands-off automation**: Cron Triggers run inside Cloudflare's edge network without requiring any PC to stay on.
- **Extensible AI pipeline**: `worker/classifier.ts` exposes a clean deterministic interface so optional future Workers AI / embeddings classification can be plugged in behind the `ENABLE_AI_SUMMARIES` flag.
