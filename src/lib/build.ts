// Project creation, ported from legacy/workspace.js.
import type { Draft } from './plan';
import { shorten, slug } from './project';
import type { Card, Project, Thought } from './types';

export interface DraftFile { name: string; size: number; type: string; lastModified: number; preview?: string }
export interface PlanRow { id: string; phase: string; task: string }
export interface ProjectDraft extends Draft { files: DraftFile[]; plan: PlanRow[] }

type Uid = () => string;
export const IMAGE_TYPE = /^image\/(png|jpeg|gif|webp)$/;

export const emptyDraft = (): ProjectDraft =>
  ({ name: '', context: '', type: 'Automatic', custom: '', ideas: [], files: [], plan: [] });

/** A new draft started from a saved idea takes its first few words as the name. */
export const draftFromIdea = (idea: Thought): ProjectDraft =>
  ({ ...emptyDraft(), name: idea.text.split(/[.!?\n]/)[0].split(/\s+/).slice(0, 7).join(' '), ideas: [idea.id] });

/** Rows someone has actually written in. */
const filled = (plan: PlanRow[]) => plan.filter((s) => s.phase.trim() || s.task.trim());

/** Only a name is required. Phases are optional, as is each phase's next step. */
export function planError(d: ProjectDraft): { message: string; field: 'name' | 'plan' } | null {
  if (!d.name.trim()) return { message: 'Give your project a name', field: 'name' };
  const phases = filled(d.plan).map((s) => s.phase.trim().toLowerCase());
  if (phases.some((p) => !p) || new Set(phases).size !== phases.length) {
    return { message: 'Give each phase a distinct name', field: 'plan' };
  }
  return null;
}

function placeCard(cards: Card[], type: string, title: string, content: string, uid: Uid, extras: Partial<Card> = {}) {
  const k = cards.length;
  const card: Card = { id: uid(), type, title, content, x: 42 + (k % 3) * 300, y: 48 + Math.floor(k / 3) * 230, ...extras };
  cards.push(card);
  return card;
}

/** Puts an idea on a canvas stage and marks it as linked. */
export function linkIdea(thought: Thought, projectId: string, cards: Card[], uid: Uid): { thought: Thought; cards: Card[] } {
  const next = [...cards];
  const title = shorten(thought.text.split(/[.!?\n]/)[0] || 'Saved idea', 65);
  const card = placeCard(next, 'idea', title, thought.text, uid);
  return { thought: { ...thought, moved: true, project: projectId, card: card.id }, cards: next };
}

export function buildProject(d: ProjectDraft, thoughts: Thought[], takenIds: string[], uid: Uid): { project: Project; thoughts: Thought[] } {
  const name = d.name.trim();
  const written = filled(d.plan).map((s) => ({ phase: s.phase.trim(), task: s.task.trim() }));
  // With no phases, the project starts as one open canvas.
  const plan = written.length ? written : [{ phase: 'Ideas', task: '' }];
  let id = slug(d.name);
  while (takenIds.includes(id)) id = slug(d.name) + '-' + uid();
  const description = d.context.trim() || thoughts.find((t) => d.ideas.includes(t.id))?.text || name;

  const project: Project = {
    id,
    title: name,
    description,
    category: d.type === 'Custom' ? d.custom.trim() || 'Custom' : d.type === 'Automatic' ? 'Project' : d.type,
    color: '#e1eada',
    symbol: name[0].toUpperCase(),
    status: 'In motion',
    updated: 'Just now',
    lastStage: 0,
    files: [],
    nodes: {},
    activity: [['You created this project', 'Just now']],
    stages: plan.map((s, i) => ({ name: s.phase, state: i === 0 ? 'In motion' : 'Later' })),
    steps: plan.filter((s) => s.task).map((s) => ({ stage: s.phase, name: s.task, done: false })),
    summary: description,
    next: plan.find((s) => s.task)?.task ?? '',
  };

  project.stages.forEach((_, i) => {
    project.nodes[i] = [];
    if (plan[i].task) placeCard(project.nodes[i], 'plan', 'Next steps', '', uid);
  });
  const first = project.nodes[0];
  if (d.context.trim()) placeCard(first, 'note', 'Starting context', d.context.trim(), uid);
  for (const link of new Set(d.context.match(/https?:\/\/[^\s<>"']+/gi) ?? [])) {
    const url = link.replace(/[.,;)]+$/, '');
    placeCard(first, 'link', url, url, uid);
  }
  for (const f of d.files) {
    const size = Math.max(1, Math.ceil(f.size / 1024)) + ' KB';
    const image = IMAGE_TYPE.test(f.type);
    placeCard(first, image ? 'image' : 'file', f.name, size + ' · Local reference', uid, image && f.preview ? { preview: f.preview } : {});
    project.files.push([f.name, size, 'You · Just now']);
  }

  const updated = thoughts.map((t) => {
    if (!d.ideas.includes(t.id)) return t;
    const linked = linkIdea(t, id, project.nodes[0], uid);
    project.nodes[0] = linked.cards;
    return linked.thought;
  });
  return { project, thoughts: updated };
}
