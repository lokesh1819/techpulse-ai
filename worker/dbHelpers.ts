import type { ArticleSummary, CategoryRecord, CollectionLogRecord, ContentType, SourceRecord } from '@shared/types';
import { CATEGORY_SEEDS } from '@shared/categories';

const CATEGORY_NAME_MAP = new Map<string, string>(
  CATEGORY_SEEDS.map((c) => [c.slug, c.name])
);

export function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function resolveCategoryName(slug: string, customMap?: Map<string, string>): string {
  return customMap?.get(slug) ?? CATEGORY_NAME_MAP.get(slug) ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

export interface ArticleRow {
  id: string;
  headline: string;
  excerpt: string;
  original_url: string;
  canonical_url: string;
  publisher_name: string;
  publisher_slug: string;
  publisher_website: string;
  author: string | null;
  published_at: string;
  updated_at: string | null;
  collected_at: string;
  primary_category: string;
  secondary_categories_json: string;
  tags_json: string;
  entities_json: string;
  language: string;
  region: string;
  content_type: string;
  thumbnail_url: string | null;
  source_reliability: number;
  trending_score: number;
  is_breaking: number;
  is_featured: number;
  is_editors_pick: number;
  cluster_id: string | null;
  cluster_size?: number | null;
  clicks: number;
  bookmarks: number;
}

export const ARTICLE_SELECT_COLUMNS = `
  a.id, a.headline, a.excerpt, a.original_url, a.canonical_url,
  a.publisher_name, a.publisher_slug, a.publisher_website, a.author,
  a.published_at, a.updated_at, a.collected_at, a.primary_category,
  a.secondary_categories_json, a.tags_json, a.entities_json,
  a.language, a.region, a.content_type, a.thumbnail_url,
  a.source_reliability, a.trending_score, a.is_breaking, a.is_featured,
  a.is_editors_pick, a.cluster_id, a.clicks, a.bookmarks,
  COALESCE(sc.source_count, 1) AS cluster_size
`;

export function mapArticleRow(row: ArticleRow, categoryNames?: Map<string, string>): ArticleSummary {
  return {
    id: row.id,
    headline: row.headline,
    excerpt: row.excerpt,
    originalUrl: row.original_url,
    canonicalUrl: row.canonical_url,
    publisherName: row.publisher_name,
    publisherSlug: row.publisher_slug,
    publisherWebsite: row.publisher_website,
    author: row.author,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    collectedAt: row.collected_at,
    primaryCategory: row.primary_category,
    primaryCategoryName: resolveCategoryName(row.primary_category, categoryNames),
    secondaryCategories: safeJsonArray(row.secondary_categories_json),
    tags: safeJsonArray(row.tags_json),
    entities: safeJsonArray(row.entities_json),
    language: row.language,
    region: row.region,
    contentType: row.content_type as ContentType,
    thumbnailUrl: row.thumbnail_url,
    sourceReliability: row.source_reliability,
    trendingScore: row.trending_score,
    isBreaking: row.is_breaking === 1,
    isFeatured: row.is_featured === 1,
    isEditorsPick: row.is_editors_pick === 1,
    clusterId: row.cluster_id,
    clusterSize: row.cluster_size ?? 1,
    clicks: row.clicks,
    bookmarks: row.bookmarks,
  };
}

export interface SourceRow {
  id: number;
  slug: string;
  name: string;
  website_url: string;
  feed_url: string;
  feed_type: 'rss' | 'atom' | 'rdf';
  source_group: SourceRecord['group'];
  default_category_slug: string;
  language: string;
  region: string;
  reliability_score: number;
  priority: number;
  poll_interval_minutes: number;
  enabled: number;
  permission_status: SourceRecord['permissionStatus'];
  permission_notes: string;
  etag: string | null;
  last_modified: string | null;
  last_fetched_at: string | null;
  last_success_at: string | null;
  last_error: string | null;
  consecutive_failures: number;
  articles_collected: number;
  avg_latency_ms: number | null;
}

export function mapSourceRow(row: SourceRow): SourceRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    websiteUrl: row.website_url,
    feedUrl: row.feed_url,
    feedType: row.feed_type,
    group: row.source_group,
    defaultCategorySlug: row.default_category_slug,
    language: row.language,
    region: row.region,
    reliabilityScore: row.reliability_score,
    priority: row.priority,
    pollIntervalMinutes: row.poll_interval_minutes,
    enabled: row.enabled === 1,
    permissionStatus: row.permission_status,
    permissionNotes: row.permission_notes,
    etag: row.etag,
    lastModified: row.last_modified,
    lastFetchedAt: row.last_fetched_at,
    lastSuccessAt: row.last_success_at,
    lastError: row.last_error,
    consecutiveFailures: row.consecutive_failures,
    articlesCollected: row.articles_collected,
    avgLatencyMs: row.avg_latency_ms,
  };
}

export interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  parent_id: number | null;
  parent_slug: string | null;
  group_slug: string;
  description: string;
  color: string;
  sort_order: number;
  show_in_nav: number;
  keywords_json: string;
  article_count?: number;
}

export function mapCategoryRow(row: CategoryRow): CategoryRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    parentId: row.parent_id,
    parentSlug: row.parent_slug,
    groupSlug: row.group_slug,
    description: row.description,
    color: row.color,
    sortOrder: row.sort_order,
    showInNav: row.show_in_nav === 1,
    keywords: safeJsonArray(row.keywords_json),
    articleCount: row.article_count,
  };
}

export interface LogRow {
  id: number;
  run_id: string;
  source_id: number | null;
  source_name: string | null;
  status: CollectionLogRecord['status'];
  fetched_count: number;
  inserted_count: number;
  duplicate_count: number;
  duration_ms: number;
  http_status: number | null;
  error_message: string | null;
  created_at: string;
}

export function mapLogRow(row: LogRow): CollectionLogRecord {
  return {
    id: row.id,
    runId: row.run_id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    status: row.status,
    fetchedCount: row.fetched_count,
    insertedCount: row.inserted_count,
    duplicateCount: row.duplicate_count,
    durationMs: row.duration_ms,
    httpStatus: row.http_status,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}
