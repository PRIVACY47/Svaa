// Wording follows legacy/onboarding.js and legacy/studio.js.
import type { IconName } from '../components/Icon';
import type { WorkStyle } from './types';

export const workStyles: Record<WorkStyle, { icon: IconName; moves: string; detail: string; sub: string }> = {
  lightning: { icon: 'zap', moves: 'One step in front of you', detail: 'Your first open action sits at the top, with its project one click away.', sub: 'One step is ready. Small wins sit beside it.' },
  deep: { icon: 'book', moves: 'Your session, ready to resume', detail: 'Your current stage and its working notes come first, so you can recover the context.', sub: 'Pick up the thread of your last session.' },
  branching: { icon: 'branch', moves: 'Threads across your projects', detail: 'Linked ideas are grouped under their projects. Unplaced ideas sit beside them.', sub: 'See where your ideas connect.' },
  visual: { icon: 'grid', moves: 'Your projects at a glance', detail: 'Compare project progress, filter by status and return to your last canvas.', sub: 'Every project, its progress and what comes next.' },
  organizer: { icon: 'target', moves: 'One small step', detail: 'Resume one project, with one gentle suggestion. Everything else waits below.', sub: 'Start in one place. The rest can wait.' },
};

/** A greeting that follows the clock. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
