import type { Motion } from './store';

const ease = [0.2, 0.7, 0.2, 1] as const;

/** A short, quiet arrival for the nth item. Calm only fades; Off shows it at once. */
export function entrance(level: Motion, index = 0) {
  if (level === 'off') return { initial: false as const };
  const full = level === 'full';
  return {
    initial: { opacity: 0, y: full ? 8 : 0 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: full ? 0.35 : 0.18, delay: full ? Math.min(index, 6) * 0.05 : 0, ease },
  };
}
