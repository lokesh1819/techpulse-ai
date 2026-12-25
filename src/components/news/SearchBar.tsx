import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search, ArrowRight, Building2, FolderKanban, Newspaper } from 'lucide-react';
import { api } from '@/lib/api';
import { addRecentSearch, loadRecentSearches } from '@/lib/storage';
import { cn } from '@/lib/cn';

interface SearchBarProps {
  onNavigate: (to: string) => void;
  initialQuery?: string;
  className?: string;
  placeholder?: string;
}

export function SearchBar({
  onNavigate,
  initialQuery = '',
  className,
  placeholder = 'Search AI, chips, models, security...',
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ type: string; label: string; value: string }>>([]);
  const [recent, setRecent] = useState<string[]>(() => loadRecentSearches());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.suggest(clean);
        setSuggestions(res.data.suggestions);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) {
      onNavigate('/search');
      return;
    }
    setRecent(addRecentSearch(clean));
    setOpen(false);
    onNavigate(`/search?q=${encodeURIComponent(clean)}`);
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <form onSubmit={submit} role="search" className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--fg-subtle)]" />
        <input
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search news articles"
          className="h-9.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
        />
      </form>

      {open && (suggestions.length > 0 || (query.trim().length < 2 && recent.length > 0)) && (
        <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
          {suggestions.length > 0 ? (
            <ul className="divide-y divide-[var(--border)]">
              {suggestions.map((item, idx) => (
                <li key={`${item.type}-${item.value}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (item.type === 'category') onNavigate(`/category/${item.value}`);
                      else if (item.type === 'source') onNavigate(`/search?source=${encodeURIComponent(item.value)}`);
                      else onNavigate(`/article/${encodeURIComponent(item.value)}`);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    {item.type === 'category' && <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                    {item.type === 'source' && <Building2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                    {item.type === 'article' && <Newspaper className="h-3.5 w-3.5 shrink-0 text-[var(--fg-subtle)]" />}
                    <span className="truncate text-[var(--fg)]">{item.label}</span>
                    <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                      {item.type}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-2">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Recent Searches
              </div>
              {recent.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery(item);
                    setOpen(false);
                    onNavigate(`/search?q=${encodeURIComponent(item)}`);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <span className="truncate">{item}</span>
                  <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
