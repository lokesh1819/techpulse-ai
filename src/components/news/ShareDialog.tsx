import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import type { ArticleSummary } from '@shared/types';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { buildShareTargets, copyToClipboard } from '@/lib/share';

interface ShareDialogProps {
  article: ArticleSummary | null;
  onClose: () => void;
}

export function ShareDialog({ article, onClose }: ShareDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!article) return null;

  const shareUrl = article.originalUrl;
  const targets = buildShareTargets(article.headline, shareUrl);

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.headline,
          text: `${article.headline} (${article.publisherName})`,
          url: shareUrl,
        });
      } catch {
        // dismissed
      }
    }
  };

  const channels = [
    { label: 'WhatsApp', href: targets.whatsapp },
    { label: 'Telegram', href: targets.telegram },
    { label: 'LinkedIn', href: targets.linkedin },
    { label: 'X / Twitter', href: targets.x },
    { label: 'Facebook', href: targets.facebook },
    { label: 'Email', href: targets.email },
  ];

  return (
    <Dialog open={Boolean(article)} onClose={onClose} title="Share article">
      <p className="mb-4 text-sm font-medium leading-snug text-[var(--fg)]">{article.headline}</p>
      <p className="mb-3 text-xs text-[var(--fg-subtle)]">
        Links directly to original reporting at {article.publisherName}.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {channels.map((ch) => (
          <a
            key={ch.label}
            href={ch.href}
            target={ch.label === 'Email' ? undefined : '_blank'}
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] no-underline"
          >
            {ch.label}
          </a>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <Button variant="primary" className="flex-1" onClick={handleCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Link copied' : 'Copy original link'}
        </Button>
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <Button variant="outline" onClick={handleNative} aria-label="Native share">
            <Share2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Dialog>
  );
}
