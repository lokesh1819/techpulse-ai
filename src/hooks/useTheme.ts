import { useEffect, useState } from 'react';
import type { ThemeMode } from '@shared/types';
import { applyTheme, getStoredTheme } from '@/lib/theme';

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => getStoredTheme());
  const [resolved, setResolved] = useState<'light' | 'dark'>(() => applyTheme(getStoredTheme()));

  useEffect(() => {
    setResolved(applyTheme(mode));
    if (mode !== 'system' || !window.matchMedia) return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolved(applyTheme('system'));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [mode]);

  return { mode, resolved, setMode };
}
