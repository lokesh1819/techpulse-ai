/**
 * Free, fast, deterministic weighted-keyword classifier and entity recognizer.
 * Extensible later with optional open-source embeddings / Workers AI without breaking API contracts.
 */

import { CATEGORY_SEEDS } from '@shared/categories';
import { ENTITY_DICTIONARY } from '@shared/entities';
import type { ContentType } from '@shared/types';

export interface ClassificationResult {
  primaryCategory: string;
  secondaryCategories: string[];
  tags: string[];
  entities: string[];
  contentType: ContentType;
}

export interface CategoryRule {
  slug: string;
  name: string;
  parentSlug: string | null;
  keywords: string[];
}

const DEFAULT_RULES: CategoryRule[] = CATEGORY_SEEDS.map((c) => ({
  slug: c.slug,
  name: c.name,
  parentSlug: c.parentSlug,
  keywords: c.keywords,
}));

export function detectContentType(
  title: string,
  excerpt: string,
  publisherSlug: string,
  defaultCategorySlug: string
): ContentType {
  const hay = ` ${title} ${excerpt} `.toLowerCase();

  if (
    publisherSlug === 'cisa-alerts' ||
    /\b(cve-\d{4}-\d+|security advisory|zero-day|actively exploited|critical vulnerability)\b/i.test(hay)
  ) {
    return 'security_advisory';
  }
  if (
    publisherSlug === 'arxiv-cs-ai' ||
    defaultCategorySlug === 'ai-research' ||
    /\b(arxiv|preprint|peer-reviewed|research paper|ablation|benchmark study)\b/i.test(hay)
  ) {
    return 'research';
  }
  if (/\b(review:|our review|hands-on|verdict|tested:|buying guide)\b/i.test(hay)) {
    return 'review';
  }
  if (/\b(launches|launched|unveils|unveiled|announces|announced|introduces|price in india|released today)\b/i.test(hay)) {
    return 'launch';
  }
  if (/\b(analysis|deep dive|explainer|opinion:|column:|how .* works)\b/i.test(hay)) {
    return 'analysis';
  }
  if (
    ['openai-news', 'google-deepmind', 'google-research', 'hugging-face', 'microsoft-research', 'aws-ml-blog'].includes(
      publisherSlug
    )
  ) {
    return 'blog';
  }
  return 'news';
}

export function extractEntities(title: string, excerpt: string): string[] {
  const hay = ` ${title} ${excerpt} `.toLowerCase();
  const matched: string[] = [];
  for (const entity of ENTITY_DICTIONARY) {
    if (entity.aliases.some((alias) => hay.includes(alias.toLowerCase()))) {
      matched.push(entity.name);
    }
    if (matched.length >= 6) break;
  }
  return matched;
}

export function classifyArticle(input: {
  title: string;
  excerpt: string;
  feedCategories?: string[];
  defaultCategorySlug: string;
  publisherSlug: string;
  rules?: CategoryRule[];
}): ClassificationResult {
  const rules = input.rules && input.rules.length > 0 ? input.rules : DEFAULT_RULES;
  const titleHay = ` ${input.title.toLowerCase()} `;
  const excerptHay = ` ${input.excerpt.toLowerCase()} `;
  const feedCatHay = ` ${(input.feedCategories ?? []).join(' ').toLowerCase()} `;

  const scores = new Map<string, number>();

  for (const rule of rules) {
    let score = 0;
    for (const rawKw of rule.keywords) {
      const kw = rawKw.toLowerCase();
      if (!kw.trim()) continue;
      if (titleHay.includes(kw)) score += 4;
      if (feedCatHay.includes(kw)) score += 3;
      if (excerptHay.includes(kw)) score += 1.5;
    }
    if (rule.slug === input.defaultCategorySlug) {
      score += 2;
    }
    if (score > 0) {
      scores.set(rule.slug, score);
    }
  }

  const ranked = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug]) => slug);

  // Prefer a specific subcategory over generic root when tied closely
  const primaryCategory = ranked[0] ?? input.defaultCategorySlug;

  const secondarySet = new Set<string>();
  const primaryRule = rules.find((r) => r.slug === primaryCategory);
  if (primaryRule?.parentSlug) {
    secondarySet.add(primaryRule.parentSlug);
  }
  for (const slug of ranked.slice(1, 5)) {
    if (slug !== primaryCategory && (scores.get(slug) ?? 0) >= 3) {
      secondarySet.add(slug);
    }
    if (secondarySet.size >= 4) break;
  }

  const entities = extractEntities(input.title, input.excerpt);

  // Build concise, clean tags from entities + matched feed categories + top categories
  const tagSet = new Set<string>();
  for (const entity of entities.slice(0, 4)) {
    tagSet.add(entity);
  }
  for (const rawCat of input.feedCategories ?? []) {
    const trimmed = rawCat.trim();
    if (trimmed.length >= 2 && trimmed.length <= 28 && !/^\d+$/.test(trimmed)) {
      tagSet.add(trimmed);
    }
    if (tagSet.size >= 7) break;
  }
  if (tagSet.size < 4) {
    for (const slug of [primaryCategory, ...secondarySet]) {
      const rule = rules.find((r) => r.slug === slug);
      if (rule) tagSet.add(rule.name);
      if (tagSet.size >= 6) break;
    }
  }

  const contentType = detectContentType(
    input.title,
    input.excerpt,
    input.publisherSlug,
    input.defaultCategorySlug
  );

  return {
    primaryCategory,
    secondaryCategories: [...secondarySet],
    tags: [...tagSet].slice(0, 6),
    entities,
    contentType,
  };
}
