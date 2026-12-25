import { describe, expect, it } from 'vitest';
import { classifyArticle, extractEntities } from '../../worker/classifier';

describe('classifier', () => {
  it('classifies LLM releases accurately with entities', () => {
    const res = classifyArticle({
      title: 'OpenAI unveils new GPT-5 reasoning LLM on ChatGPT',
      excerpt: 'The frontier large language model improves coding benchmarks.',
      defaultCategorySlug: 'technology',
      publisherSlug: 'openai-news',
    });
    expect(res.primaryCategory).toBe('llms');
    expect(res.entities).toContain('OpenAI');
    expect(res.entities).toContain('ChatGPT');
    expect(res.contentType).toBe('launch');
  });

  it('classifies CISA security advisories as cybersecurity', () => {
    const res = classifyArticle({
      title: 'CISA warns of actively exploited zero-day CVE-2026-1234',
      excerpt: 'Patch immediately against ransomware exploit.',
      defaultCategorySlug: 'cybersecurity',
      publisherSlug: 'cisa-alerts',
    });
    expect(res.primaryCategory).toBe('cybersecurity');
    expect(res.contentType).toBe('security_advisory');
    expect(res.entities).toContain('CISA');
  });

  it('extracts major hardware brands', () => {
    const entities = extractEntities('NVIDIA Blackwell GPU vs AMD Radeon', 'TSMC manufactures both chips.');
    expect(entities).toContain('NVIDIA');
    expect(entities).toContain('AMD');
    expect(entities).toContain('TSMC');
  });
});
