// What a project holds, and every way to change it. Pure functions: each returns a new project.
import { DAY, dayKey } from './time';
import type { Card, CardType, Join, Phase, Project } from './types';

export const uid = () => crypto.randomUUID().slice(0, 8);
export const shorten = (text: string, limit = 300) => (text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text);
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';

/* ---------- Reading ---------- */
export const cardLabels: Record<CardType, string> = {
  note: 'Note', idea: 'Idea', decision: 'Decision', question: 'Open question', step: 'Step', list: 'List', link: 'Link', file: 'File', image: 'Picture',
};
/** The colour family a card belongs to (see .tone-* in the styles). */
export const toneOf = (card: Pick<Card, 'type' | 'tint'>) =>
  card.tint ?? ({ idea: 'idea', decision: 'decision', question: 'link', step: 'plan', list: 'list', link: 'file', file: 'file', image: 'file', note: 'note' })[card.type];

export const phaseOf = (p: Project, id = p.here): Phase => p.phases.find((x) => x.id === id) ?? p.phases[0];
export const cardsOf = (p: Project) => p.phases.flatMap((phase) => phase.cards.map((card) => ({ card, phase })));
export const findCard = (p: Project, id: string) => cardsOf(p).find(({ card }) => card.id === id);
export const stepsOf = (p: Project) => cardsOf(p).filter(({ card }) => card.type === 'step');
export const stepsIn = (phase: Phase) => phase.cards.filter((c) => c.type === 'step');

/** Steps still open, the current phase first, then the rest in order. */
export function openSteps(p: Project) {
  const open = stepsOf(p).filter(({ card }) => !card.done);
  return [...open.filter(({ phase }) => phase.id === p.here), ...open.filter(({ phase }) => phase.id !== p.here)];
}
/** What you could do next: a step of yours with a day close by, or else the first one in this phase. */
export function nextStep(p: Project) {
  const mine = openSteps(p).filter(({ card }) => !card.who);
  const soon = dayKey(Date.now() + 4 * DAY);
  return mine.filter(({ card }) => card.by && card.by <= soon).sort((a, b) => a.card.by!.localeCompare(b.card.by!))[0] ?? mine[0] ?? null;
}
/** Steps someone else has. */
export const waitingOn = (p: Project) => openSteps(p).filter(({ card }) => card.who);

export function share(p: Project) {
  const steps = stepsOf(p);
  return steps.length ? steps.filter(({ card }) => card.done).length / steps.length : 0;
}
export const percent = (p: Project) => Math.round(share(p) * 100);
export const phaseShare = (phase: Phase) => {
  const steps = stepsIn(phase);
  return steps.length ? steps.filter((s) => s.done).length / steps.length : 0;
};

/* ---------- Changing cards ---------- */
export const editPhase = (p: Project, id: string, change: (phase: Phase) => Phase): Project =>
  ({ ...p, phases: p.phases.map((x) => (x.id === id ? change(x) : x)) });

export const editCard = (p: Project, id: string, change: Partial<Card> | ((card: Card) => Card)): Project => ({
  ...p,
  phases: p.phases.map((phase) => (phase.cards.some((c) => c.id === id)
    ? { ...phase, cards: phase.cards.map((c) => (c.id === id ? (typeof change === 'function' ? change(c) : { ...c, ...change }) : c)) }
    : phase)),
});

/** Rough height of a card, for finding room before the browser has measured it. */
type Sized = Pick<Card, 'type' | 'title' | 'text' | 'preview' | 'from' | 'subs' | 'who' | 'by' | 'quick'>;
export const tall = (c: Sized) => {
  const big = c.type === 'idea' || c.type === 'decision' || c.type === 'question';
  const text = c.type === 'list' ? c.text.split('\n').filter(Boolean).length * 29 : c.text.split('\n').reduce((n, l) => n + Math.ceil(l.length / 33), 0) * 21;
  return 32 + (c.type === 'step' || c.preview ? 0 : c.type === 'file' ? 34 : 22) + Math.max(1, Math.ceil(c.title.length / (big ? 25 : c.type === 'step' ? 22 : 27))) * (big ? 25 : 21)
    + text + (text ? 5 : 0) + (c.from ? 27 : 0) + (c.who || c.by || c.quick ? 24 : 0) + (c.subs?.reduce((n, s) => n + Math.ceil(s.name.length / 24) * 20 + 6, 4) ?? 0) + (c.preview ? 136 : 0);
};
export const WIDE = 248;

const clash = (cards: Card[], x: number, y: number, h: number) =>
  cards.some((c) => x < c.x + (c.wide ? 400 : WIDE) + 24 && x + WIDE + 24 > c.x && y < c.y + tall(c) + 24 && y + h + 24 > c.y);
/** The nearest free place: along the last row first, then underneath. */
export function room(cards: Card[], next: Sized) {
  const h = tall(next);
  if (!cards.length) return { x: 60, y: 60 };
  // Line up with the columns already there, and open new ones until there are three.
  const columns = [...new Set(cards.map((c) => c.x))].sort((a, b) => a - b).filter((x, i, all) => !i || x - all[i - 1] > 40);
  while (columns.length < 3) columns.push(columns.at(-1)! + 320);
  const top = Math.min(...cards.map((c) => c.y));
  for (let y = top; y < top + 6000; y += 30) for (const x of columns) if (!clash(cards, x, y, h)) return { x, y };
  return { x: columns[0], y: top };
}
/** The free place nearest to a point, so a new card never covers another. */
export function roomNear(cards: Card[], next: Sized, x: number, y: number) {
  const h = tall(next), tries: [number, number, number][] = [];
  for (let dx = -900; dx <= 900; dx += 60) for (let dy = -720; dy <= 900; dy += 40) tries.push([Math.hypot(dx, dy * 1.3), x + dx, y + dy]);
  const spot = tries.sort((a, b) => a[0] - b[0]).find(([, a, b]) => !clash(cards, a, b, h)) ?? tries[0];
  return { x: Math.round(spot[1]), y: Math.round(spot[2]) };
}
/** Shifts a chosen spot down and right until no card already sits exactly there. */
export function freeSpot(cards: { x: number; y: number }[], x: number, y: number) {
  while (cards.some((c) => Math.abs(c.x - x) < 24 && Math.abs(c.y - y) < 24)) { x += 32; y += 32; }
  return { x: Math.round(x), y: Math.round(y) };
}

export type NewCard = Partial<Card> & Pick<Card, 'type' | 'title'>;
export const makeCard = (c: NewCard): Card => ({ id: uid(), text: '', x: 0, y: 0, at: Date.now(), ...c });
/** Puts a card on a phase's canvas, in the nearest free place unless it says where. */
export function addCard(p: Project, phaseId: string, card: Card, join: string[] = []): Project {
  return editPhase(p, phaseId, (phase) => {
    const at = card.x || card.y ? {} : room(phase.cards, card);
    return { ...phase, cards: [...phase.cards, { ...card, ...at }], lines: [...phase.lines, ...join.map((other): Join => [other, card.id])] };
  });
}
export const removeCards = (p: Project, ids: string[]): Project => ({
  ...p,
  phases: p.phases.map((phase) => ({ ...phase, cards: phase.cards.filter((c) => !ids.includes(c.id)), lines: phase.lines.filter(([a, b]) => !ids.includes(a) && !ids.includes(b)) })),
});
export function moveToPhase(p: Project, id: string, to: string): Project {
  const found = findCard(p, id);
  if (!found || found.phase.id === to) return p;
  return addCard(removeCards(p, [id]), to, { ...found.card, x: 0, y: 0 });
}

const joined = (lines: Join[], a: string, b: string) => lines.some((l) => l.includes(a) && l.includes(b));
export const join = (phase: Phase, a: string, b: string): Phase => (a === b || joined(phase.lines, a, b) ? phase : { ...phase, lines: [...phase.lines, [a, b]] });
export const unjoin = (phase: Phase, a: string, b: string): Phase => ({ ...phase, lines: phase.lines.filter((l) => !(l.includes(a) && l.includes(b))) });
export const neighbours = (phase: Phase, id: string) =>
  phase.lines.filter((l) => l.includes(id)).map(([a, b]) => phase.cards.find((c) => c.id === (a === id ? b : a))).filter((c): c is Card => !!c);

/** Saves what was typed onto a card. A new card left empty is dropped, so a stray double-click leaves nothing. */
export function finishCard(p: Project, id: string, title: string, text: string, fresh: boolean): Project {
  const name = title.trim(), body = text.trim();
  if (fresh && !name && !body) return removeCards(p, [id]);
  return editCard(p, id, (c) => ({ ...c, title: name || c.title || shorten(body.split('\n')[0], 60) || 'Untitled', text: body }));
}

/* ---------- Steps ---------- */
export const toggleStep = (p: Project, id: string) => editCard(p, id, (c) => ({ ...c, done: !c.done }));
export const addSub = (p: Project, id: string, name: string) => editCard(p, id, (c) => ({ ...c, subs: [...(c.subs ?? []), { id: uid(), name: name.trim(), done: false }] }));
export const toggleSub = (p: Project, id: string, sub: string) => editCard(p, id, (c) => ({ ...c, subs: c.subs?.map((s) => (s.id === sub ? { ...s, done: !s.done } : s)) }));
export const removeSub = (p: Project, id: string, sub: string) => editCard(p, id, (c) => ({ ...c, subs: c.subs?.filter((s) => s.id !== sub) }));
export const toggleTick = (p: Project, id: string, line: number) =>
  editCard(p, id, (c) => ({ ...c, ticks: c.ticks?.includes(line) ? c.ticks.filter((t) => t !== line) : [...(c.ticks ?? []), line] }));
/** Moves a step one place earlier or later among the steps of its phase. */
export function shiftStep(p: Project, id: string, by: -1 | 1): Project {
  const found = findCard(p, id);
  if (!found) return p;
  const steps = stepsIn(found.phase);
  const other = steps[steps.findIndex((s) => s.id === id) + by];
  if (!other) return p;
  return editPhase(p, found.phase.id, (phase) => ({ ...phase, cards: phase.cards.map((c) => (c.id === id ? other : c.id === other.id ? found.card : c)) }));
}

/* ---------- Phases ---------- */
export const newPhase = (name: string, cards: Card[] = [], lines: Join[] = []): Phase => ({ id: uid(), name, cards, lines, ink: [] });
export function phaseError(names: string[]) {
  const clean = names.map((n) => n.trim().toLowerCase());
  return clean.some((n) => !n) ? 'Give every phase a name.' : new Set(clean).size !== clean.length ? 'Two phases have the same name.' : null;
}
/** Saves new names and a new order. Cards of a removed phase move to the one before it, so nothing is lost. */
export function setPhases(p: Project, rows: { id: string; name: string }[]): Project {
  const kept = rows.map((r) => ({ ...(p.phases.find((x) => x.id === r.id) ?? { ...newPhase(r.name), id: r.id }), name: r.name.trim() }));
  let next: Project = { ...p, phases: kept, here: kept.some((x) => x.id === p.here) ? p.here : kept[0].id };
  p.phases.forEach((gone, i) => {
    if (kept.some((x) => x.id === gone.id)) return;
    const before = p.phases.slice(0, i).reverse().find((x) => kept.some((k) => k.id === x.id)) ?? kept[0];
    const drop = Math.max(0, ...phaseOf(next, before.id).cards.map((c) => c.y + tall(c))) + 60;
    next = editPhase(next, before.id, (x) => ({ ...x, cards: [...x.cards, ...gone.cards.map((c) => ({ ...c, y: c.y + drop }))], lines: [...x.lines, ...gone.lines], ink: [...x.ink, ...gone.ink.map((s) => s.map(([a, b]) => [a, b + drop]))] }));
  });
  return next;
}

/** Adds a line to the project's history and marks it as changed. */
export const log = (p: Project, what: string, at = Date.now()): Project => ({ ...p, history: [{ what, at }, ...p.history].slice(0, 60), changed: at });
