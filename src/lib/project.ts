import type { Project, Step } from './types';

export const progress = (p: Project) =>
  Math.round((p.steps.filter((s) => s.done).length / Math.max(1, p.steps.length)) * 100);

export const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-project';

export const currentStage = (p: Project) =>
  Math.min(p.lastStage ?? Math.max(0, p.stages.findIndex((s) => s.state === 'In motion')), p.stages.length - 1);

/** Open steps, with the current stage's first. */
export function openSteps(p: Project): Step[] {
  const stage = p.stages[currentStage(p)].name;
  const pending = p.steps.filter((s) => !s.done);
  return [...pending.filter((s) => s.stage === stage), ...pending.filter((s) => s.stage !== stage)];
}

export const shorten = (text: string, limit = 300) =>
  text.length > limit ? text.slice(0, limit - 1) + '…' : text;
