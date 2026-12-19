import { useEffect, useSyncExternalStore } from 'react';
import { useStore, type Motion, type Theme } from './store';

function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/** The saved motion level, or the system preference when none is saved. */
export function useMotionLevel(): Motion {
  const systemReduced = useMedia('(prefers-reduced-motion: reduce)');
  return useStore((s) => s.motion) ?? (systemReduced ? 'off' : 'full');
}

/** Resolves saved choices against system preferences and applies them to <html>. */
export function useAppearance(): { theme: Theme; motion: Motion } {
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const theme = useStore((s) => s.theme) ?? (systemDark ? 'dark' : 'light');
  const motion = useMotionLevel();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.motion = motion;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a0c13' : '#f1f2f6');
  }, [theme, motion]);

  return { theme, motion };
}
