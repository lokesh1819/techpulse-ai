import { describe, expect, it } from 'vitest';
import { cleanExcerpt, cleanHeadline, stripHtmlToText } from '../../worker/sanitizer';

describe('sanitizer', () => {
  it('strips script tags and HTML markup completely', () => {
    const dirty = '<p>Hello <b>world</b><script>evil()</script><img src=x onerror=alert(1)></p>';
    expect(stripHtmlToText(dirty)).toBe('Hello world');
  });

  it('does not re-introduce tags from HTML-encoded scripts', () => {
    const dirty = '&lt;script&gt;alert(1)&lt;/script&gt; Safe news';
    expect(stripHtmlToText(dirty)).not.toContain('<script>');
  });

  it('truncates long excerpts on word boundaries', () => {
    const longText = 'word '.repeat(120);
    const out = cleanExcerpt(longText, 120);
    expect(out.length).toBeLessThanOrEqual(121);
    expect(out.endsWith('…')).toBe(true);
  });

  it('removes boilerplate RSS suffixes', () => {
    expect(cleanExcerpt('Breaking tech update. The post Foo appeared first on Bar.')).toBe('Breaking tech update.');
  });

  it('clamps excessively long headlines', () => {
    expect(cleanHeadline('A'.repeat(400)).length).toBeLessThanOrEqual(280);
  });
});
