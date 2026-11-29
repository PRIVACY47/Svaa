// Wording ported from legacy/onboarding.js and legacy/studio.js.
import type { IconName } from '../components/Icon';
import type { WorkStyle } from './types';

export const workStyles: Record<WorkStyle, { icon: IconName; moves: string; detail: string; heading: [string, string]; sub: string }> = {
  lightning: { icon: 'workflow', moves: 'One step in front of you', detail: 'Your first open action sits at the top, with its project one click away.', heading: ['Build', 'momentum'], sub: 'Pick a step and get moving.' },
  deep: { icon: 'notebook', moves: 'Your session, ready to resume', detail: 'Your current stage and its working notes come first, so you can recover the context.', heading: ['Your reading', 'desk'], sub: 'Pick up the thread of your last session.' },
  branching: { icon: 'branch', moves: 'Threads across your projects', detail: 'Linked ideas are grouped under their projects. Unplaced ideas sit beside them.', heading: ['Idea', 'threads'], sub: 'See where your ideas connect.' },
  visual: { icon: 'network', moves: 'Your projects at a glance', detail: 'Compare project progress, filter by status and return to your last canvas.', heading: ['Workspace', 'overview'], sub: 'See your projects, their progress and what comes next.' },
  organizer: { icon: 'inbox', moves: 'One small step', detail: 'Resume one project, with one gentle suggestion. Everything else waits below.', heading: ['Welcome back,', 'Samira'], sub: 'Start in one place. The rest can wait.' },
};
