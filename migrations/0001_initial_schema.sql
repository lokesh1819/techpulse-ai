-- TechPulse AI — D1 SQLite Initial Schema
-- All timestamps are stored as ISO-8601 UTC strings.

PRAGMA foreign_keys = ON;

-- 1. Categories & Subcategories (hierarchical via parent_id)
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  group_slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#2563EB',
  sort_order INTEGER NOT NULL DEFAULT 100,
  show_in_nav INTEGER NOT NULL DEFAULT 0 CHECK (show_in_nav IN (0, 1)),
  keywords_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_group ON categories(group_slug, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_nav ON categories(show_in_nav, sort_order);

-- 2. News Sources & Health Tracking
CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  feed_url TEXT NOT NULL UNIQUE,
  feed_type TEXT NOT NULL DEFAULT 'rss' CHECK (feed_type IN ('rss', 'atom', 'rdf')),
  source_group TEXT NOT NULL,
  default_category_slug TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  region TEXT NOT NULL DEFAULT 'Global',
  reliability_score INTEGER NOT NULL DEFAULT 85 CHECK (reliability_score BETWEEN 1 AND 100),
  priority INTEGER NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
  poll_interval_minutes INTEGER NOT NULL DEFAULT 30 CHECK (poll_interval_minutes >= 5),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  permission_status TEXT NOT NULL DEFAULT 'public_feed_attribution'
    CHECK (permission_status IN ('rss_permitted', 'public_feed_attribution', 'pending_review')),
  permission_notes TEXT NOT NULL DEFAULT '',
  etag TEXT,
  last_modified TEXT,
  last_fetched_at TEXT,
  last_success_at TEXT,
  last_error TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  next_poll_at TEXT,
  articles_collected INTEGER NOT NULL DEFAULT 0,
  avg_latency_ms INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_sources_due ON sources(enabled, next_poll_at, priority);
CREATE INDEX IF NOT EXISTS idx_sources_group ON sources(source_group);

-- 3. Story Clusters (groups articles reporting the same event)
CREATE TABLE IF NOT EXISTS story_clusters (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL,
  primary_category TEXT NOT NULL,
  article_count INTEGER NOT NULL DEFAULT 1,
  source_count INTEGER NOT NULL DEFAULT 1,
  first_published_at TEXT NOT NULL,
  last_published_at TEXT NOT NULL,
  trending_score REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_clusters_recent ON story_clusters(last_published_at DESC);
CREATE INDEX IF NOT EXISTS idx_clusters_trending ON story_clusters(trending_score DESC);

-- 4. Articles (stores metadata, headline, permitted short excerpt, attribution — never full copyrighted body)
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  source_id INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  publisher_name TEXT NOT NULL,
  publisher_slug TEXT NOT NULL,
  publisher_website TEXT NOT NULL,
  headline TEXT NOT NULL,
  normalized_headline TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  original_url TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  url_hash TEXT NOT NULL UNIQUE,
  author TEXT,
  published_at TEXT NOT NULL,
  updated_at TEXT,
  collected_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  primary_category TEXT NOT NULL,
  secondary_categories_json TEXT NOT NULL DEFAULT '[]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  entities_json TEXT NOT NULL DEFAULT '[]',
  language TEXT NOT NULL DEFAULT 'en',
  region TEXT NOT NULL DEFAULT 'Global',
  content_type TEXT NOT NULL DEFAULT 'news'
    CHECK (content_type IN ('news', 'research', 'review', 'launch', 'analysis', 'security_advisory', 'blog')),
  thumbnail_url TEXT,
  source_reliability INTEGER NOT NULL DEFAULT 85,
  trending_score REAL NOT NULL DEFAULT 0,
  is_breaking INTEGER NOT NULL DEFAULT 0 CHECK (is_breaking IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  is_editors_pick INTEGER NOT NULL DEFAULT 0 CHECK (is_editors_pick IN (0, 1)),
  is_hidden INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1)),
  cluster_id TEXT REFERENCES story_clusters(id) ON DELETE SET NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  bookmarks INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_articles_pub ON articles(is_hidden, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_cat_pub ON articles(is_hidden, primary_category, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_source_pub ON articles(is_hidden, publisher_slug, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_trending ON articles(is_hidden, trending_score DESC, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_breaking ON articles(is_hidden, is_breaking, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_featured ON articles(is_hidden, is_featured, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_cluster ON articles(cluster_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_clicks ON articles(is_hidden, clicks DESC, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_norm_headline ON articles(normalized_headline, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_collected ON articles(collected_at DESC);

-- 5. Article Categories junction (multi-label querying without JSON full scans)
CREATE TABLE IF NOT EXISTS article_categories (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  PRIMARY KEY (article_id, category_slug)
);

CREATE INDEX IF NOT EXISTS idx_artcat_slug ON article_categories(category_slug, article_id);

-- 6. Tags & Article Tags
CREATE TABLE IF NOT EXISTS tags (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  article_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS article_tags (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag_slug TEXT NOT NULL REFERENCES tags(slug) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_slug)
);

CREATE INDEX IF NOT EXISTS idx_arttag_slug ON article_tags(tag_slug, article_id);

-- 7. Full-Text Search (SQLite FTS5 external-content table synced via triggers)
CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
  headline,
  excerpt,
  publisher_name,
  tags_json,
  entities_json,
  content='articles',
  content_rowid='rowid',
  tokenize='porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, headline, excerpt, publisher_name, tags_json, entities_json)
  VALUES (new.rowid, new.headline, new.excerpt, new.publisher_name, new.tags_json, new.entities_json);
END;

CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, headline, excerpt, publisher_name, tags_json, entities_json)
  VALUES ('delete', old.rowid, old.headline, old.excerpt, old.publisher_name, old.tags_json, old.entities_json);
END;

CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, headline, excerpt, publisher_name, tags_json, entities_json)
  VALUES ('delete', old.rowid, old.headline, old.excerpt, old.publisher_name, old.tags_json, old.entities_json);
  INSERT INTO articles_fts(rowid, headline, excerpt, publisher_name, tags_json, entities_json)
  VALUES (new.rowid, new.headline, new.excerpt, new.publisher_name, new.tags_json, new.entities_json);
END;

-- 8. Collection Logs (observability + duplicate counts + run timing)
CREATE TABLE IF NOT EXISTS collection_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  source_id INTEGER REFERENCES sources(id) ON DELETE SET NULL,
  source_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('success', 'not_modified', 'error', 'skipped', 'completed')),
  fetched_count INTEGER NOT NULL DEFAULT 0,
  inserted_count INTEGER NOT NULL DEFAULT 0,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  http_status INTEGER,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_logs_created ON collection_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_run ON collection_logs(run_id);

-- 9. Website Settings (key/value JSON)
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 10. Administrators (optional DB-backed accounts alongside Wrangler secret bootstrap)
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_login_at TEXT
);

-- 11. User Reports (copyright, takedown, broken links, inaccuracies)
CREATE TABLE IF NOT EXISTS user_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id TEXT,
  article_url TEXT,
  report_type TEXT NOT NULL CHECK (report_type IN ('copyright', 'takedown', 'broken_link', 'inaccuracy', 'spam', 'other')),
  reporter_name TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON user_reports(status, created_at DESC);

-- 12. Lightweight IP Rate Limiting Buckets (auto-pruned by retention job)
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_start INTEGER NOT NULL
);

-- 13. Daily Aggregate Metrics
CREATE TABLE IF NOT EXISTS daily_metrics (
  day TEXT PRIMARY KEY,
  articles_collected INTEGER NOT NULL DEFAULT 0,
  duplicates_skipped INTEGER NOT NULL DEFAULT 0,
  collection_runs INTEGER NOT NULL DEFAULT 0,
  feed_errors INTEGER NOT NULL DEFAULT 0,
  article_clicks INTEGER NOT NULL DEFAULT 0
);
