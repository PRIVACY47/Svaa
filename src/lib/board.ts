// Pure canvas operations, following legacy/notebook.js and legacy/studio.js.
import type { Card, Project } from './types';

export interface Board { cards: Card[]; edges: string[][]; ink: number[][][] }

/**
 * What a phase's canvas holds. As in the original, a phase with steps gets a
 * next-step card, and cards with no saved connections hang off the first one.
 */
export function getBoard(p: Project, stage: number): Board {
  const cards = [...(p.nodes[stage] ?? [])];
  if (!cards.some((c) => c.type === 'plan') && p.steps.some((s) => s.stage === p.stages[stage].name)) {
    const bottom = cards.length ? Math.max(...cards.map((c) => c.y)) + 260 : 48;
    cards.push({ id: `plan-${p.id}-${stage}`, type: 'plan', title: 'Next steps', content: '', x: 42, y: bottom });
  }
  const edges = p.relationships?.[stage] ?? cards.slice(1).map((c) => [cards[0].id, c.id]);
  return { cards, edges, ink: p.drawings?.[stage] ?? [] };
}

export function setBoard(p: Project, stage: number, board: Board, note?: string): Project {
  return {
    ...p,
    nodes: { ...p.nodes, [stage]: board.cards },
    relationships: { ...p.relationships, [stage]: board.edges },
    drawings: { ...p.drawings, [stage]: board.ink },
    activity: note ? [[note, 'Just now'], ...p.activity] : p.activity,
    updated: note ? 'Just now' : p.updated,
  };
}

const connected = (edges: string[][], a: string, b: string) => edges.some((e) => e.includes(a) && e.includes(b));

export const connect = (board: Board, a: string, b: string): Board =>
  a === b || connected(board.edges, a, b) ? board : { ...board, edges: [...board.edges, [a, b]] };

/** Makes a card's connections exactly the ones listed. */
export function setConnections(board: Board, id: string, others: string[]): Board {
  const kept = board.edges.filter((e) => !e.includes(id) || others.includes(e[0] === id ? e[1] : e[0]));
  return others.reduce((b, other) => connect(b, id, other), { ...board, edges: kept });
}

export const removeCard = (board: Board, id: string): Board =>
  ({ ...board, cards: board.cards.filter((c) => c.id !== id), edges: board.edges.filter((e) => !e.includes(id)) });

/**
 * Saves what was typed straight onto a card. A brand-new card left empty is
 * dropped, so a stray double-click leaves nothing behind.
 */
export function finishCard(board: Board, id: string, title: string, content: string, fresh: boolean): Board {
  const name = title.trim();
  const text = content.trim();
  if (fresh && !name && !text) return removeCard(board, id);
  return { ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, title: name || c.title || 'Untitled', content: text } : c)) };
}

/** Shifts a spot down and right until no card already sits there. */
export function freeSpot(cards: { x: number; y: number }[], x: number, y: number) {
  while (cards.some((c) => Math.abs(c.x - x) < 30 && Math.abs(c.y - y) < 30)) { x += 36; y += 36; }
  return { x: Math.round(x), y: Math.round(y) };
}

export function nextSpot(count: number) {
  return { x: 65 + (count % 3) * 300, y: 65 + Math.floor(count / 3) * 240 };
}

export const toggleStep = (p: Project, index: number): Project => {
  const step = p.steps[index];
  const done = !step.done;
  return {
    ...p,
    steps: p.steps.map((s, i) => (i === index ? { ...s, done } : s)),
    activity: [[`${done ? 'Completed' : 'Reopened'} ${step.name}`, 'Just now'], ...p.activity],
    updated: 'Just now',
  };
};

const log = (p: Project, note: string): Project => ({ ...p, activity: [[note, 'Just now'], ...p.activity], updated: 'Just now' });

/** Adds a step to the end of a phase. */
export const addStep = (p: Project, stage: string, name: string): Project =>
  log({ ...p, steps: [...p.steps, { stage, name: name.trim(), done: false }] }, `You added ${name.trim()}`);

export const addSubStep = (p: Project, index: number, name: string): Project =>
  log({ ...p, steps: p.steps.map((s, i) => (i === index ? { ...s, subs: [...(s.subs ?? []), { name: name.trim(), done: false }] } : s)) }, `You split ${p.steps[index].name} into smaller steps`);

export const toggleSubStep = (p: Project, index: number, sub: number): Project => ({
  ...p,
  updated: 'Just now',
  steps: p.steps.map((s, i) => (i === index ? { ...s, subs: (s.subs ?? []).map((x, j) => (j === sub ? { ...x, done: !x.done } : x)) } : s)),
});

export const removeSubStep = (p: Project, index: number, sub: number): Project => ({
  ...p,
  steps: p.steps.map((s, i) => (i === index ? { ...s, subs: (s.subs ?? []).filter((_, j) => j !== sub) } : s)),
});

export function stageNamesError(names: string[]) {
  const trimmed = names.map((n) => n.trim());
  return trimmed.some((n) => !n) || new Set(trimmed.map((n) => n.toLowerCase())).size !== trimmed.length
    ? 'Give each phase a distinct name'
    : null;
}

/** Renames phases (steps follow their phase) and appends any new ones. */
export function renameStages(p: Project, names: string[]): Project {
  const trimmed = names.map((n) => n.trim());
  return {
    ...p,
    steps: p.steps.map((s) => {
      const i = p.stages.findIndex((stage) => stage.name === s.stage);
      return i >= 0 ? { ...s, stage: trimmed[i] } : s;
    }),
    stages: trimmed.map((name, i) => ({ name, state: p.stages[i]?.state ?? 'Later' })),
  };
}
