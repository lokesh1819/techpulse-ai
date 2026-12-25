export type ThemeMode = 'light' | 'dark' | 'system';
export type ViewMode = 'grid' | 'list';
export type DensityMode = 'comfortable' | 'compact';

export type ContentType =
  | 'news'
  | 'research'
  | 'review'
  | 'launch'
  | 'analysis'
  | 'security_advisory'
  | 'blog';

export type SourceGroup =
  | 'ai-research'
  | 'technology'
  | 'hardware'
  | 'india-tech'
  | 'cybersecurity';

export type SortOption = 'latest' | 'oldest' | 'relevant' | 'trending' | 'most_read';

export type PermissionStatus = 'rss_permitted' | 'public_feed_attribution' | 'pending_review';

export interface CategoryRecord {
  id: number;
  slug: string;
  name: string;
  parentId: number | null;
  parentSlug: string | null;
  groupSlug: string;
  description: string;
  color: string;
  sortOrder: number;
  showInNav: boolean;
  keywords: string[];
  articleCount?: number;
}

export interface SourceRecord {
  id: number;
  slug: string;
  name: string;
  websiteUrl: string;
  feedUrl: string;
  feedType: 'rss' | 'atom' | 'rdf';
  group: SourceGroup;
  defaultCategorySlug: string;
  language: string;
  region: string;
  reliabilityScore: number; // 1–100
  priority: number; // 1 (highest) – 3 (lowest)
  pollIntervalMinutes: number;
  enabled: boolean;
  permissionStatus: PermissionStatus;
  permissionNotes: string;
  etag?: string | null;
  lastModified?: string | null;
  lastFetchedAt?: string | null;
  lastSuccessAt?: string | null;
  lastError?: string | null;
  consecutiveFailures: number;
  articlesCollected: number;
  avgLatencyMs?: number | null;
}

export interface ArticleSummary {
  id: string;
  headline: string;
  excerpt: string;
  originalUrl: string;
  canonicalUrl: string;
  publisherName: string;
  publisherSlug: string;
  publisherWebsite: string;
  author: string | null;
  publishedAt: string; // UTC ISO
  updatedAt: string | null; // UTC ISO
  collectedAt: string; // UTC ISO
  primaryCategory: string; // slug
  primaryCategoryName: string;
  secondaryCategories: string[];
  tags: string[];
  entities: string[];
  language: string;
  region: string;
  contentType: ContentType;
  thumbnailUrl: string | null;
  sourceReliability: number;
  trendingScore: number;
  isBreaking: boolean;
  isFeatured: boolean;
  isEditorsPick: boolean;
  clusterId: string | null;
  clusterSize: number;
  clicks: number;
  bookmarks: number;
}

export interface ArticleDetail extends ArticleSummary {
  relatedArticles: ArticleSummary[];
  alternativeCoverage: ArticleSummary[];
  categoryDetails: Array<{ slug: string; name: string }>;
}

export interface StoryCluster {
  id: string;
  title: string;
  primaryCategory: string;
  articleCount: number;
  sourceCount: number;
  firstPublishedAt: string;
  lastPublishedAt: string;
  trendingScore: number;
  articles: ArticleSummary[];
}

export interface SearchFilters {
  q?: string;
  category?: string;
  subcategory?: string;
  source?: string;
  tag?: string;
  entity?: string;
  dateRange?: '1h' | '24h' | '7d' | '30d' | 'all';
  language?: string;
  region?: string;
  contentType?: ContentType | '';
  sort?: SortOption;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  ok: true;
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  lastUpdatedAt: string | null;
  cached?: boolean;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  code?: string;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  defaultTimezone: string;
  contactEmail: string;
  enableAds: boolean;
  enableAiSummaries: boolean;
  maxSourcesPerRun: number;
  articleRetentionDays: number;
  logRetentionDays: number;
  announcementBanner: string;
}

export interface SystemStatus {
  ok: true;
  status: 'healthy' | 'degraded' | 'offline';
  lastCollectionAt: string | null;
  lastSuccessfulCollectionAt: string | null;
  nextScheduledCollectionAt: string | null;
  totalArticles: number;
  articlesToday: number;
  activeSources: number;
  healthySources: number;
  degradedSources: number;
  failedSources: number;
  duplicateCount: number;
  clusterCount: number;
  lastRunDurationMs: number | null;
  cronSchedule: string;
  environment: string;
}

export interface CollectionLogRecord {
  id: number;
  runId: string;
  sourceId: number | null;
  sourceName: string | null;
  status: 'success' | 'not_modified' | 'error' | 'skipped' | 'completed';
  fetchedCount: number;
  insertedCount: number;
  duplicateCount: number;
  durationMs: number;
  httpStatus: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface ReportPayload {
  articleId?: string;
  articleUrl?: string;
  reportType: 'copyright' | 'takedown' | 'broken_link' | 'inaccuracy' | 'spam' | 'other';
  reporterName: string;
  reporterEmail: string;
  message: string;
}

export interface ReportRecord extends ReportPayload {
  id: number;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AdminOverviewMetrics {
  system: SystemStatus;
  estimatedDbRows: number;
  freeTierLimits: {
    d1ReadsPerDay: number;
    d1WritesPerDay: number;
    d1StorageMbPerDb: number;
    workerRequestsPerDay: number;
    workerCpuMsPerRequest: number;
    subrequestsPerInvocation: number;
    d1QueriesPerInvocation: number;
    cronTriggersMax: number;
  };
  estimatedDailyWrites: number;
  estimatedDailySubrequests: number;
  openReports: number;
  recentLogs: CollectionLogRecord[];
}

export interface LocalUserPreferences {
  theme: ThemeMode;
  viewMode: ViewMode;
  density: DensityMode;
  timezone: string;
  favoriteCategories: string[];
  favoritePublishers: string[];
  hiddenPublishers: string[];
  preferredTopics: string[];
  autoRefreshSeconds: number; // 0 to disable, default 45
  notificationsEnabled: boolean;
  notifyBreaking: boolean;
  notifyTopics: string[];
}

export interface BookmarkEntry {
  id: string;
  headline: string;
  excerpt: string;
  originalUrl: string;
  publisherName: string;
  primaryCategory: string;
  primaryCategoryName: string;
  publishedAt: string;
  thumbnailUrl: string | null;
  savedAt: string;
}

export interface HistoryEntry {
  id: string;
  headline: string;
  publisherName: string;
  primaryCategoryName: string;
  originalUrl: string;
  viewedAt: string;
}
