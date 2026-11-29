import type { Motion } from './store';
import type { WorkStyle } from './types';

const ease = [0.2, 0.75, 0.2, 1] as const;

/** Each work style arrives in its own way. */
const choreography: Record<WorkStyle, { from: Record<string, number>; step: number; duration: number }> = {
  lightning: { from: { x: -56 }, step: 0.06, duration: 0.42 },       // quick sweep
  deep: { from: { y: 18 }, step: 0.18, duration: 0.9 },              // slow settle
  branching: { from: { x: 36, y: 22 }, step: 0.1, duration: 0.6 },   // diagonal growth
  visual: { from: { scale: 0.86 }, step: 0.08, duration: 0.55 },     // pieces come into view
  organizer: { from: { y: 26 }, step: 0.14, duration: 0.7 },         // one thing at a time
};

/** Props for the nth item to appear. Calm only fades; Off shows it at once. */
export function entrance(level: Motion, style: WorkStyle, index = 0) {
  if (level === 'off') return { initial: false as const };
  const c = choreography[style];
  const full = level === 'full';
  return {
    initial: { opacity: 0, ...(full ? c.from : {}) },
    animate: { opacity: 1, x: 0, y: 0, scale: 1 },
    transition: { duration: full ? c.duration : 0.2, delay: full ? index * c.step : 0, ease },
  };
}
