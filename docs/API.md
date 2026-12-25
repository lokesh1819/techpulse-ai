# REST API Reference

Base path: `/api` (also accepts `/api/v1/...`). All responses return JSON with `{ ok: true, ... }` or `{ ok: false, error: "..." }`.

## Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/news` | Paginated feed (`category`, `source`, `region`, `contentType`, `tag`, `entity`, `sort`, `since`, `page`, `limit`) |
| `GET` | `/api/news/latest` | Latest articles ordered by `published_at DESC` |
| `GET` | `/api/news/trending` | Articles ordered by time-decay `trending_score DESC` |
| `GET` | `/api/news/breaking` | Articles matching strict breaking news rules |
| `GET` | `/api/news/featured` | Featured stories |
| `GET` | `/api/news/editors-picks` | Manually curated editor picks |
| `GET` | `/api/news/most-read` | Articles ordered by genuine aggregate clicks |
| `GET` | `/api/news/:id` | Article detail with `relatedArticles` and `alternativeCoverage` |
| `GET` | `/api/news/:id/related` | Related stories in same category |
| `POST` | `/api/news/:id/click` | Record anonymous aggregate outbound click |
| `POST` | `/api/news/:id/bookmark` | Increment/decrement aggregate bookmark counter (`{ action: "add" \| "remove" }`) |
| `GET` | `/api/categories` | All categories & subcategories with counts |
| `GET` | `/api/categories/:slug/news` | Articles belonging to a category |
| `GET` | `/api/tags` | Top trending topics & entities from recent articles |
| `GET` | `/api/sources` | Enabled news sources and health metadata |
| `GET` | `/api/stories/:id` | Story cluster with all linked publisher coverage |
| `GET` | `/api/search` | FTS5 BM25 search (`q`, `category`, `source`, `entity`, `dateRange`, `language`, `region`, `contentType`, `sort`, `page`, `limit`) |
| `GET` | `/api/search/suggest` | Autocomplete suggestions (`q`) |
| `GET` | `/api/status` | Live ingestion & source health status |
| `GET` | `/api/settings` | Public site configuration |
| `POST` | `/api/reports` | Submit copyright, takedown, broken link, or contact report |

## Protected Admin Endpoints (Require `tp_admin_session` HttpOnly cookie)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/admin/login` | Authenticate with `{ username, password }` |
| `POST` | `/api/admin/logout` | Clear session cookie |
| `GET` | `/api/admin/me` | Check current session status |
| `GET` | `/api/admin/metrics` | Overview metrics, logs, and free-tier estimates |
| `POST` | `/api/admin/collect` | Trigger manual batch or single-source collection (`{ sourceId?, maxSources? }`) |
| `POST` | `/api/admin/cleanup` | Run retention cleanup job |
| `GET` | `/api/admin/logs` | Recent 100 collection log entries |
| `GET` / `POST` | `/api/admin/sources` | List or create RSS/Atom sources |
| `POST` | `/api/admin/sources/test` | Validate an RSS/Atom feed URL (SSRF-protected) |
| `PATCH` / `DELETE` | `/api/admin/sources/:id` | Edit, enable/disable, reset errors, or delete source |
| `GET` | `/api/admin/articles` | Moderate collected articles |
| `PATCH` / `DELETE` | `/api/admin/articles/:id` | Hide, feature, mark editor pick, recategorize, or delete |
| `GET` / `POST` | `/api/admin/categories` | List or create categories & keyword rules |
| `GET` | `/api/admin/reports` | List submitted user/copyright reports |
| `PATCH` | `/api/admin/reports/:id` | Update report status |
| `PUT` | `/api/admin/settings` | Update site settings |
| `GET` | `/api/admin/export` | Export permitted article metadata JSON |

## SEO & Syndication Routes

- `GET /rss.xml` — Latest 40 headlines with publisher attribution
- `GET /rss/:category.xml` — Category-filtered RSS 2.0 feed
- `GET /sitemap.xml` — XML sitemap for core & category landing pages
- `GET /robots.txt` — Search engine crawl directives
