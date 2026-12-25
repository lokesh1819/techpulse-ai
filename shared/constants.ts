export const APP_CONSTANTS = {
  SITE_NAME: 'TechPulse AI',
  SITE_TAGLINE: 'Real-time AI, Technology & Hardware Intelligence',
  DEFAULT_PAGE_SIZE: 24,
  MAX_PAGE_SIZE: 60,
  AUTO_REFRESH_SECONDS_DEFAULT: 45,
  AUTO_REFRESH_SECONDS_MIN: 30,
  AUTO_REFRESH_SECONDS_MAX: 120,
  MAX_EXCERPT_LENGTH: 360,
  MAX_HEADLINE_LENGTH: 280,
  MAX_FEED_BYTES: 1_500_000,
  DEFAULT_FEED_TIMEOUT_MS: 8_000,
  DEFAULT_MAX_SOURCES_PER_RUN: 6,
  DEFAULT_MAX_ARTICLES_PER_SOURCE: 20,
  DEFAULT_ARTICLE_RETENTION_DAYS: 45,
  DEFAULT_LOG_RETENTION_DAYS: 14,
  MAX_REDIRECTS: 3,
  SESSION_COOKIE_NAME: 'tp_admin_session',
  SESSION_TTL_SECONDS: 60 * 60 * 12, // 12 hours
  DUPLICATE_WINDOW_HOURS: 48,
  CLUSTER_SIMILARITY_THRESHOLD: 0.56,
  BREAKING_MAX_AGE_HOURS: 6,
  BREAKING_MIN_SOURCES_OR_RELIABILITY: 2,
  API_VERSION: 'v1',
} as const;

export const FREE_TIER_LIMITS = {
  d1ReadsPerDay: 5_000_000,
  d1WritesPerDay: 100_000,
  d1StorageMbPerDb: 500,
  workerRequestsPerDay: 100_000,
  workerCpuMsPerRequest: 10,
  subrequestsPerInvocation: 50,
  d1QueriesPerInvocation: 50,
  cronTriggersMax: 5,
} as const;

export const COMMON_TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'IST (India, UTC+5:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'ET (New York)' },
  { value: 'America/Los_Angeles', label: 'PT (San Francisco)' },
  { value: 'Europe/London', label: 'GMT/BST (London)' },
  { value: 'Europe/Berlin', label: 'CET (Berlin)' },
  { value: 'Asia/Singapore', label: 'SGT (Singapore)' },
  { value: 'Asia/Tokyo', label: 'JST (Tokyo)' },
] as const;
