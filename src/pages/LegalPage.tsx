import { useState, type FormEvent } from 'react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';

const LEGAL_COPY: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  about: {
    title: 'About TechPulse AI',
    sections: [
      {
        heading: 'Our Mission',
        body: 'TechPulse AI provides a fast, calm, single destination to discover newly published AI research, technology journalism, cybersecurity advisories, and consumer hardware updates from verified sources worldwide — without duplicating full copyrighted articles or using intrusive trackers.',
      },
      {
        heading: 'How It Works',
        body: 'Automated workers poll public RSS and Atom feeds on staggered schedules, validate and sanitize metadata, remove duplicate syndicated entries, group related stories, and display headlines with concise excerpts and prominent links back to the original reporting.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy (Template — Review Before Launch)',
    sections: [
      {
        heading: 'Data We Store Locally',
        body: 'Bookmarks, reading history, theme preference, timezone, and muted publishers are stored exclusively in your browser localStorage. TechPulse AI does not require accounts or advertising tracking cookies.',
      },
      {
        heading: 'Server Logs & Rate Limiting',
        body: 'Minimal transient IP rate-limit counters protect search, reporting, and admin endpoints from abuse. These buckets are automatically purged during daily retention cleanup.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions (Template — Review Before Launch)',
    sections: [
      {
        heading: 'Use of the Service',
        body: 'TechPulse AI is an informational aggregation service. Third-party headlines, excerpts, and links remain governed by their respective publishers’ terms and copyright.',
      },
      {
        heading: 'No Warranty',
        body: 'Aggregated feeds are provided as-is without warranty of completeness or uninterrupted availability. Always verify critical news and security advisories directly at the original publisher source.',
      },
    ],
  },
  disclaimer: {
    title: 'Disclaimer',
    sections: [
      {
        heading: 'Editorial Independence',
        body: 'TechPulse AI does not claim authorship of third-party reporting linked from this portal. Automated categorization and trending rankings are algorithmic and distinct from Editor’s Picks.',
      },
    ],
  },
  copyright: {
    title: 'Copyright & Content Removal Policy',
    sections: [
      {
        heading: 'Respecting Publisher Rights',
        body: 'We never bypass paywalls, scrape full copyrighted bodies, or republish unauthorized images. Every entry attributes the publisher and links prominently to the original URL.',
      },
      {
        heading: 'Requesting Removal',
        body: 'If you are a publisher or rights holder and would like an item removed or your feed excluded, submit a takedown request using the Report an Issue form below. Valid requests are prioritized for prompt action.',
      },
    ],
  },
  cookies: {
    title: 'Cookie & Local Storage Policy',
    sections: [
      {
        heading: 'Essential Storage Only',
        body: 'Public visitors receive zero advertising or cross-site tracking cookies. An HttpOnly, Secure, SameSite=Strict session cookie is set only when an authorized administrator signs in to the Admin Dashboard.',
      },
    ],
  },
  'editorial-policy': {
    title: 'Editorial & Source Attribution Policy',
    sections: [
      {
        heading: 'Source Verification',
        body: 'Only reviewed, reputable publications, official company blogs, academic preprint feeds, and public government security advisories are enabled in production.',
      },
      {
        heading: 'Transparent Rankings',
        body: 'Trending scores are computed transparently from recency, independent source cluster size, source reliability, and genuine click/bookmark counts. No readership numbers are fabricated.',
      },
    ],
  },
  contact: {
    title: 'Contact & Editorial Desk',
    sections: [
      {
        heading: 'Get in Touch',
        body: 'For feedback, source suggestions, partnerships, or copyright inquiries, use the form below to send a message directly to our team.',
      },
    ],
  },
};

export function LegalPage({ pageKey, search }: { pageKey: string; search: string }) {
  const sp = new URLSearchParams(search);
  const isReportView = pageKey === 'report' || pageKey === 'contact' || pageKey === 'copyright';
  const copy = LEGAL_COPY[pageKey] ?? {
    title: 'Report an Issue / Content Removal',
    sections: [
      {
        heading: 'Submit a Report',
        body: 'Let us know about broken links, inaccuracies, copyright concerns, or source removal requests.',
      },
    ],
  };

  const [reportType, setReportType] = useState<'copyright' | 'takedown' | 'broken_link' | 'inaccuracy' | 'spam' | 'other'>(
    pageKey === 'copyright' ? 'copyright' : 'broken_link'
  );
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [articleUrl, setArticleUrl] = useState(sp.get('url') ?? '');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await api.submitReport({
        articleId: sp.get('articleId') ?? undefined,
        articleUrl: articleUrl || undefined,
        reportType,
        reporterName,
        reporterEmail,
        message,
      });
      setStatusMsg({ ok: true, text: res.data.message });
      setReporterName('');
      setReporterEmail('');
      setArticleUrl('');
      setMessage('');
    } catch (err) {
      setStatusMsg({ ok: false, text: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <h1 className="text-2xl font-bold text-[var(--fg)] sm:text-3xl">{copy.title}</h1>

      <Card className="p-6 space-y-5">
        {copy.sections.map((s) => (
          <div key={s.heading}>
            <h2 className="text-base font-semibold text-[var(--fg)]">{s.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">{s.body}</p>
          </div>
        ))}
      </Card>

      {isReportView && (
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-[var(--fg)]">Submit a Request or Report</h2>
          <form onSubmit={onSubmit} className="space-y-3.5">
            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Request Type</span>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as typeof reportType)}
                className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
              >
                <option value="copyright">Copyright / Attribution Issue</option>
                <option value="takedown">Content Takedown Request</option>
                <option value="broken_link">Broken Link</option>
                <option value="inaccuracy">Factual / Category Inaccuracy</option>
                <option value="spam">Spam or Low-Quality Feed Item</option>
                <option value="other">General Contact / Feedback</option>
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
                <span>Your Name</span>
                <Input required value={reporterName} onChange={(e) => setReporterName(e.target.value)} />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
                <span>Email Address</span>
                <Input required type="email" value={reporterEmail} onChange={(e) => setReporterEmail(e.target.value)} />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Article URL (optional)</span>
              <Input type="url" value={articleUrl} onChange={(e) => setArticleUrl(e.target.value)} placeholder="https://..." />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[var(--fg-muted)]">
              <span>Details</span>
              <textarea
                required
                minLength={10}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                placeholder="Describe the issue or request clearly..."
              />
            </label>

            {statusMsg && (
              <p className={`text-xs font-medium ${statusMsg.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                {statusMsg.text}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Request'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
