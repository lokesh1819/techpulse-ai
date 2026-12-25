import { Rss } from 'lucide-react';

interface FooterProps {
  siteName: string;
  onNavigate: (to: string) => void;
}

export function Footer({ siteName, onNavigate }: FooterProps) {
  const link = (to: string, label: string) => (
    <a
      href={to}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(to);
      }}
      className="text-sm text-[var(--fg-muted)] hover:text-[var(--accent-fg)] no-underline"
    >
      {label}
    </a>
  );

  return (
    <footer className="mt-14 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-[var(--fg)]">{siteName}</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-muted)]">
              An automated, attribution-first AI and technology news aggregator indexing verified RSS and Atom
              feeds from global labs, engineering blogs, and tech journalism publications.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="/rss.xml"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] no-underline"
              >
                <Rss className="h-3.5 w-3.5" />
                RSS Feed
              </a>
              <a
                href="/sitemap.xml"
                className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent-fg)] no-underline"
              >
                Sitemap
              </a>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
              Coverage
            </h3>
            <ul className="space-y-2">
              <li>{link('/category/artificial-intelligence', 'Artificial Intelligence')}</li>
              <li>{link('/category/ai-research', 'AI Research Papers')}</li>
              <li>{link('/category/cybersecurity', 'Cybersecurity Alerts')}</li>
              <li>{link('/category/smartphones', 'Smartphones & Mobiles')}</li>
              <li>{link('/category/pc-hardware', 'PC & Hardware')}</li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
              Platform
            </h3>
            <ul className="space-y-2">
              <li>{link('/about', 'About Us')}</li>
              <li>{link('/status', 'System Status')}</li>
              <li>{link('/editorial-policy', 'Editorial & Source Attribution')}</li>
              <li>{link('/contact', 'Contact')}</li>
              <li>{link('/report', 'Report an Issue / Takedown')}</li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
              Legal
            </h3>
            <ul className="space-y-2">
              <li>{link('/privacy', 'Privacy Policy')}</li>
              <li>{link('/terms', 'Terms & Conditions')}</li>
              <li>{link('/disclaimer', 'Disclaimer')}</li>
              <li>{link('/copyright', 'Copyright Policy')}</li>
              <li>{link('/cookies', 'Cookie & Storage Policy')}</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--fg-subtle)] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {siteName}. All headlines, trademarks, and original articles belong to
            their respective publishers.
          </p>
          <p>
            Zero-tracking local preferences · Built for fast, ethical news discovery.
          </p>
        </div>
      </div>
    </footer>
  );
}
