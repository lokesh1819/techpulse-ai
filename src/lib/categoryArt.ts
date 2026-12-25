/**
 * Deterministic, original geometric category fallback art so cards NEVER show broken images.
 */
const PALETTES: Record<string, { bg: string; accent: string; label: string }> = {
  'artificial-intelligence': { bg: '#0f172a', accent: '#3b82f6', label: 'AI' },
  'machine-learning': { bg: '#172554', accent: '#60a5fa', label: 'ML' },
  'deep-learning': { bg: '#1e1b4b', accent: '#818cf8', label: 'DL' },
  'generative-ai': { bg: '#1e293b', accent: '#38bdf8', label: 'GenAI' },
  'ai-research': { bg: '#0c1a3a', accent: '#60a5fa', label: 'Research' },
  'open-source-ai': { bg: '#064e3b', accent: '#34d399', label: 'OSS AI' },
  cybersecurity: { bg: '#450a0a', accent: '#f87171', label: 'Security' },
  smartphones: { bg: '#2e1065', accent: '#c084fc', label: 'Mobile' },
  laptops: { bg: '#1e1b4b', accent: '#a78bfa', label: 'Laptops' },
  'pc-hardware': { bg: '#1f2937', accent: '#a855f7', label: 'Hardware' },
  gpus: { bg: '#052e16', accent: '#4ade80', label: 'GPU' },
  'npus-accelerators': { bg: '#064e3b', accent: '#2dd4bf', label: 'AI Chip' },
  technology: { bg: '#042f2e', accent: '#2dd4bf', label: 'Tech' },
  startups: { bg: '#431407', accent: '#fb923c', label: 'Startups' },
  'hardware-electronics': { bg: '#3b0764', accent: '#c084fc', label: 'Hardware' },
};

export function getCategoryArtwork(categorySlug: string, categoryName?: string): {
  bg: string;
  accent: string;
  label: string;
} {
  return (
    PALETTES[categorySlug] ?? {
      bg: '#0f172a',
      accent: '#3b82f6',
      label: (categoryName || 'TECH').slice(0, 10),
    }
  );
}
