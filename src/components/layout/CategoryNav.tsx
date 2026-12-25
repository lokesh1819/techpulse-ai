import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CATEGORY_GROUPS, CATEGORY_SEEDS } from '@shared/categories';
import { cn } from '@/lib/cn';

interface CategoryNavProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'AI', to: '/category/artificial-intelligence' },
  { label: 'Machine Learning', to: '/category/machine-learning' },
  { label: 'Deep Learning', to: '/category/deep-learning' },
  { label: 'Generative AI', to: '/category/generative-ai' },
  { label: 'Technology', to: '/category/technology' },
  { label: 'Mobiles', to: '/category/smartphones' },
  { label: 'Laptops', to: '/category/laptops' },
  { label: 'PC & Hardware', to: '/category/pc-hardware' },
  { label: 'Electronics', to: '/category/hardware-electronics' },
  { label: 'Cybersecurity', to: '/category/cybersecurity' },
  { label: 'Research', to: '/category/ai-research' },
];

export function CategoryNav({ currentPath, onNavigate }: CategoryNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <nav
      aria-label="Primary categories"
      className="relative border-b border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="mx-auto flex max-w-[1440px] items-center px-4 sm:px-6">
        <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto py-2">
          {NAV_LINKS.map((link) => {
            const active =
              link.to === '/'
                ? currentPath === '/'
                : currentPath === link.to;
            return (
              <a
                key={link.to}
                href={link.to}
                onClick={(e) => {
                  e.preventDefault();
                  setMoreOpen(false);
                  onNavigate(link.to);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors no-underline',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
                )}
              >
                {link.label}
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
          >
            More Categories
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', moreOpen && 'rotate-180')} />
          </button>
        </div>
      </div>

      {moreOpen && (
        <div
          className="absolute left-0 right-0 top-full z-30 border-b border-[var(--border)] bg-[var(--surface)] shadow-xl"
          onMouseLeave={() => setMoreOpen(false)}
        >
          <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 md:grid-cols-3">
            {CATEGORY_GROUPS.map((group) => {
              const items = CATEGORY_SEEDS.filter((c) => c.groupSlug === group.slug && c.parentSlug !== null);
              return (
                <div key={group.slug}>
                  <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
                    {group.name}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((cat) => (
                      <a
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          setMoreOpen(false);
                          onNavigate(`/category/${cat.slug}`);
                        }}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] no-underline"
                      >
                        {cat.name}
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
