import { describe, expect, it } from 'vitest';
import { parseFeedDate, parseFeedXml } from '../../worker/xmlParser';

describe('xmlParser', () => {
  it('parses RSS 2.0 feeds with CDATA, media thumbnails, and categories', () => {
    const rss = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
        <channel>
          <title>Example AI News</title>
          <item>
            <title><![CDATA[OpenAI launches new reasoning model]]></title>
            <link>https://example.com/openai-model?utm_source=rss</link>
            <description><![CDATA[<p>Summary text here.</p><script>alert(1)</script>]]></description>
            <pubDate>Thu, 24 Dec 2026 10:00:00 GMT</pubDate>
            <category>AI</category>
            <media:content url="https://cdn.example.com/hero.jpg" medium="image" />
          </item>
        </channel>
      </rss>`;

    const parsed = parseFeedXml(rss);
    expect(parsed.format).toBe('rss');
    expect(parsed.title).toBe('Example AI News');
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].title).toBe('OpenAI launches new reasoning model');
    expect(parsed.items[0].thumbnailUrl).toBe('https://cdn.example.com/hero.jpg');
    expect(parsed.items[0].categories).toContain('AI');
    expect(parsed.items[0].publishedAt).toBe('2026-12-24T10:00:00.000Z');
  });

  it('parses Atom 1.0 feeds', () => {
    const atom = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <title>The Verge Test</title>
        <entry>
          <id>tag:theverge.com,2026:123</id>
          <title>New Snapdragon chip benchmarked</title>
          <link rel="alternate" type="text/html" href="https://example.com/snapdragon" />
          <author><name>Jane Doe</name></author>
          <published>2026-12-24T12:30:00Z</published>
          <summary>Fast efficiency gains reported.</summary>
        </entry>
      </feed>`;

    const parsed = parseFeedXml(atom);
    expect(parsed.format).toBe('atom');
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].author).toBe('Jane Doe');
    expect(parsed.items[0].link).toBe('https://example.com/snapdragon');
  });

  it('strips DOCTYPE and ENTITY declarations to prevent XXE/expansion attacks', () => {
    const malicious = `<?xml version="1.0"?>
      <!DOCTYPE lolz [<!ENTITY lol "lol">]>
      <rss version="2.0"><channel><title>Safe</title>
      <item><title>Test &lol;</title><link>https://example.com/safe</link></item>
      </channel></rss>`;

    const parsed = parseFeedXml(malicious);
    expect(parsed.format).toBe('rss');
    expect(parsed.items[0].title).not.toContain('<!ENTITY');
  });

  it('rejects implausible dates', () => {
    expect(parseFeedDate('1990-01-01T00:00:00Z')).toBeNull();
    expect(parseFeedDate('not-a-date')).toBeNull();
  });
});
