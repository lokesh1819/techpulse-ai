import { describe, expect, it } from 'vitest';
import {
  canonicalizeUrl,
  isPrivateOrBlockedHostname,
  validateFeedUrl,
} from '../../worker/urlUtils';

describe('urlUtils', () => {
  it('removes tracking query parameters and normalizes trailing slashes', () => {
    const result = canonicalizeUrl(
      'https://www.Example.com/news/ai-chip/?utm_source=twitter&fbclid=abc123&id=42#section'
    );
    expect(result).toBe('https://example.com/news/ai-chip?id=42');
  });

  it('blocks SSRF targets including localhost, RFC1918, and cloud metadata IPs', () => {
    expect(isPrivateOrBlockedHostname('localhost')).toBe(true);
    expect(isPrivateOrBlockedHostname('127.0.0.1')).toBe(true);
    expect(isPrivateOrBlockedHostname('10.0.0.5')).toBe(true);
    expect(isPrivateOrBlockedHostname('192.168.1.1')).toBe(true);
    expect(isPrivateOrBlockedHostname('169.254.169.254')).toBe(true);
    expect(isPrivateOrBlockedHostname('::1')).toBe(true);
    expect(isPrivateOrBlockedHostname('openai.com')).toBe(false);
  });

  it('rejects non-HTTP(S) schemes and non-standard feed ports', () => {
    expect(validateFeedUrl('file:///etc/passwd')).toBeNull();
    expect(validateFeedUrl('javascript:alert(1)')).toBeNull();
    expect(validateFeedUrl('https://example.com:8080/feed.xml')).toBeNull();
    expect(validateFeedUrl('https://techcrunch.com/feed/')).toBe('https://techcrunch.com/feed/');
  });
});
