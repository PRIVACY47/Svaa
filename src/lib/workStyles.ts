// What a work style changes. It only sets where things start: everything stays available, and every
// one of these can be changed in Settings.
import type { IconName } from '../components/Icon';
import type { WorkStyle } from './types';

export type View = 'canvas' | 'map' | 'steps' | 'document';
export interface Defaults {
  /** The label a new idea starts with. */
  tag: string;
  /** The shape a new project starts with, when its notes don't suggest one. */
  shape: string;
  /** What a project opens to. */
  view: View;
  /** Hide the sidebar and panels while a project is open. */
  focus: boolean;
  /** Ask about a project that has gone quiet. */
  nudge: boolean;
  /** Ask for a note to yourself when you leave a project. */
  note: boolean;
  /** A bigger place to write at the bottom of the screen. */
  bigBar: boolean;
}
export const ideaTags = ['Loose idea', 'Client work', 'Post', 'Talk', 'Product idea', 'Tangent'];

export const styleDefaults: Record<WorkStyle, Defaults> = {
  lightning: { tag: 'Loose idea', shape: 'quick', view: 'steps', focus: false, nudge: true, note: false, bigBar: false },
  deep: { tag: 'Loose idea', shape: 'deepwork', view: 'canvas', focus: true, nudge: false, note: true, bigBar: false },
  branching: { tag: 'Tangent', shape: 'explore', view: 'map', focus: false, nudge: true, note: false, bigBar: false },
  visual: { tag: 'Loose idea', shape: 'picture', view: 'canvas', focus: false, nudge: true, note: false, bigBar: false },
  organizer: { tag: 'Loose idea', shape: 'start', view: 'canvas', focus: false, nudge: false, note: false, bigBar: true },
};

export const workStyles: Record<WorkStyle, { icon: IconName; said: string; moves: string; detail: string; sub: string }> = {
  lightning: { icon: 'zap', said: 'Give me something I can finish.', moves: 'One step in front of you', detail: 'Your first open step sits at the top, with quick wins beside it.', sub: 'One step is ready. Small wins sit beside it.' },
  deep: { icon: 'book', said: 'Let me get back into it.', moves: 'The page you left open', detail: 'Your last project comes first, with your note, its files and what was said.', sub: 'Pick up the thread of your last session.' },
  branching: { icon: 'branch', said: 'Show me what connects.', moves: 'Threads across your projects', detail: 'Ideas from different projects sit side by side, joined where they meet.', sub: 'See where your ideas connect.' },
  visual: { icon: 'grid', said: 'I need to see all of it.', moves: 'Every canvas on one wall', detail: 'Your projects as pictures, so you can find your place by looking.', sub: 'Every project, its progress and what comes next.' },
  organizer: { icon: 'target', said: 'Just one thing, please.', moves: 'One small step', detail: 'One gentle suggestion in the middle. Everything else waits.', sub: 'Start in one place. The rest can wait.' },
};

/** A greeting that follows the clock. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
