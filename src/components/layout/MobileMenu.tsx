import { X } from 'lucide-react';
import { CATEGORY_GROUPS, CATEGORY_SEEDS } from '@shared/categories';
import { Button } from '@/components/ui/Button';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (to: string) => void;
}

export function MobileMenu({ open, onClose, onNavigate }: MobileMenuProps) {
  if (!open) return null;

  const go = (to: string) => {
    onClose();
    onNavigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div className="fixed inset-0 bg-slate-950/60" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <span className="text-base font-bold text-[var(--fg)]">TechPulse AI</span>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" onClick={() => go('/')}>Home</Button>
          <Button variant="secondary" size="sm" onClick={() => go('/bookmarks')}>Bookmarks</Button>
          <Button variant="secondary" size="sm" onClick={() => go('/status')}>System Status</Button>
          <Button variant="secondary" size="sm" onClick={() => go('/admin')}>Admin</Button>
        </div>

        <div className="space-y-5">
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.slug}>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
                {group.name}
              </h3>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => go(`/category/${group.slug}`)}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    All {group.name}
                  </button>
                </li>
                {CATEGORY_SEEDS.filter((c) => c.groupSlug === group.slug && c.parentSlug !== null)
                  .slice(0, 10)
                  .map((cat) => (
                    <li key={cat.slug}>
                      <button
                        type="button"
                        onClick={() => go(`/category/${cat.slug}`)}
                        className="w-full rounded-lg px-2.5 py-1.5 text-left text-sm text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        {cat.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
