// A project as plain writing: for the document view, for copying, and for sending to someone.
import { forDay } from './time';
import type { Card, Person, Phase, Project } from './types';

/** The order a canvas would be read in: across, then down. */
export const inOrder = (cards: Card[]) => [...cards].sort((a, b) => Math.round(a.y / 170) - Math.round(b.y / 170) || a.x - b.x);
export function parts(phase: Phase) {
  const cards = inOrder(phase.cards);
  const is = (...types: Card['type'][]) => cards.filter((c) => types.includes(c.type));
  return { decided: is('decision'), written: is('note', 'idea', 'list', 'link', 'file', 'image'), steps: phase.cards.filter((c) => c.type === 'step'), open: is('question') };
}
export const listLines = (card: Card) => card.text.split('\n').map((l) => l.replace(/^\s*[-*•]\s*/, '')).filter((l) => l.trim());

export function projectText(p: Project, people: Pick<Person, 'id' | 'name'>[]) {
  const who = (c: Card) => [c.who && people.find((x) => x.id === c.who)?.name, c.by && forDay(c.by)].filter(Boolean).join(', ');
  const block = (title: string, rows: string[]) => (rows.length ? [title, ...rows, ''] : []);
  return [
    `# ${p.name}`, '', ...(p.about ? [p.about, ''] : []),
    ...p.phases.flatMap((phase) => {
      const { decided, written, steps, open } = parts(phase);
      return [
        `## ${phase.name}`, '',
        ...block('Decided:', decided.map((c) => `- ${c.title}${c.text ? `. ${c.text.replace(/\n/g, ' ')}` : ''}`)),
        ...written.flatMap((c) => [`### ${c.title}`, ...(c.type === 'list' ? listLines(c).map((l, i) => `- [${c.ticks?.includes(i) ? 'x' : ' '}] ${l}`) : c.text ? [c.text] : []), '']),
        ...block('Steps:', steps.flatMap((c) => [`- [${c.done ? 'x' : ' '}] ${c.title}${who(c) ? ` (${who(c)})` : ''}`, ...(c.subs ?? []).map((s) => `  - [${s.done ? 'x' : ' '}] ${s.name}`)])),
        ...block('Still open:', open.map((c) => `- ${c.title}`)),
      ];
    }),
  ].join('\n').trim();
}
