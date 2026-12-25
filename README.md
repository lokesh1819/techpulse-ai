# TechPulse AI — Automated AI & Technology News Portal

TechPulse AI is a complete, production-ready, fully automated AI, technology, cybersecurity, research, and consumer hardware news aggregator designed to run **24/7 at ₹0 recurring cost** on **Cloudflare Workers + Static Assets + D1 (SQLite + FTS5) + Cron Triggers + Cache API**.

## Features Implemented

- **Automated News Engine (`worker/collector.ts`)**: Polls 30 verified RSS/Atom feeds in staggered batches every 5 minutes using conditional `ETag`/`Last-Modified` requests, SSRF-safe redirects, timeouts, byte limits, and exponential backoff.
- **Safe Zero-Dependency XML Parser (`worker/xmlParser.ts`)**: Parses RSS 2.0, Atom 1.0, and RDF feeds while stripping `<!DOCTYPE>`/`<!ENTITY>` declarations to prevent XXE/expansion attacks.
- **Deduplication & Story Clustering (`worker/deduplicator.ts`)**: Canonical URL normalization, tracking parameter stripping, SHA-256 URL uniqueness, exact & Jaccard fuzzy headline matching, and multi-source story clusters (`"Covered by X sources"`).
- **Weighted Classifier & Entity Tagger (`worker/classifier.ts`)**: Covers 3 top-level pillars and 60+ subcategories across AI, Technology, and Consumer Electronics/Hardware, plus entity detection (OpenAI, ChatGPT, Gemini, Claude, DeepSeek, NVIDIA, Apple, AMD, Intel, Qualcomm, CISA, ISRO, etc.).
- **Full-Text Search (D1 FTS5)**: BM25-ranked instant search with safe query escaping, autocomplete suggestions, recent searches, and filters (category, publisher, entity, date range, region, content type, sort).
- **Editorial Newsroom UI**: React 19 + TypeScript + Vite + Tailwind CSS v4, Light / Dark / System Default themes (zero flash on load), breaking ticker, featured story, grid/list & density toggles, non-intrusive `"New articles available"` banner, share dialog, original geometric fallback art (never broken images).
- **Personalization (Zero Accounts Required)**: Local-storage bookmarks, reading history, muted publishers, timezone selector (IST default + international), and reading layout preferences.
- **PWA & Offline Support**: Web manifest, service worker with app-shell + API cache fallback, offline banner, and `offline.html`.
- **Secure Admin Dashboard (`/admin`)**: PBKDF2-SHA256 authentication + HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Strict` session cookies, free-tier usage estimates, source CRUD + live feed validator, article moderation, category creation, report review, collection logs, cleanup, and JSON metadata export.
- **SEO & Legal Compliance**: `/sitemap.xml`, `/robots.txt`, `/rss.xml`, `/rss/:category.xml`, attribution-first excerpts (never copies full copyrighted articles), copyright/takedown report form (`POST /api/reports`), and configurable legal policy pages.

## Quick Start

```bash
# 1. Install dependencies (Node.js 20+ or 22+ required)
npm install

# 2. Create D1 database & update database_id in wrangler.jsonc
npx wrangler d1 create techpulse-db

# 3. Run migrations locally
npm run db:migrate:local

# 4. Create local admin secrets (.dev.vars — never commit!)
npm run admin:hash -- "ChooseAStrongPassword123!"
# Add ADMIN_USERNAME, ADMIN_PASSWORD_HASH, SESSION_SECRET to .dev.vars

# 5. Run the Worker + D1 locally
npm run build
npm run dev:worker

# 6. Verify tests & types
npm run typecheck
npm test
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete beginner-friendly step-by-step deployment guide.

## Documentation

- [Architecture & Pipeline](docs/ARCHITECTURE.md)
- [Free-Tier Budget & Polling Matrix](docs/FREE_TIER_BUDGET.md)
- [REST API Reference](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Security & Legal Compliance](docs/SECURITY_AND_LEGAL.md)
- [Testing Guide](docs/TESTING.md)
