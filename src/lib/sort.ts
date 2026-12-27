// Works out where things belong, and what in a call is worth keeping. It runs on this device and
// only ever uses the person's own words, so every suggestion can say why it was made.
import { cardsOf } from './work';
import { DAY, dayKey } from './time';
import type { Call, Kept, KeptKind, Person, Project, SpokenLine } from './types';

/* ---------- Words ---------- */
const common = new Set(`a about above after again all almost also always am an and any anything are around as ask at away back be because been before being best better between both but by call came can come could day did do does doing done down each eight eleven else even ever every everything few five four find first for from get gets give go goes going gone good got great had has have having he help her here him his how i if im in into is isnt it its ive just keep kind know last less let lets like little long look looks lot made make makes many maybe me mean mine more most much must my need needs never new next nine no not nothing now of off ok okay on once one ones only or other our out over own part people please project put quite rather ready really right said same say says second see seem send seven she should show since six so some someone something soon still such sure take tell ten than thank thanks that the their them then there these they thing things think this those thought three through time to today together told tomorrow tonight too try twelve two under until up us use very want was way we week well went were what when where which while who whole why will with without word work would yes yesterday yet you your`.split(' '));
export const words = (text: string): string[] => text.toLowerCase().normalize('NFC').replace(/['’]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const stem = (w: string) =>
  w.length > 4 && w.endsWith('ies') ? `${w.slice(0, -3)}y`
    : w.length > 6 && w.endsWith('ing') ? w.slice(0, -3)
      : w.length > 5 && w.endsWith('ed') ? w.slice(0, -2)
        : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
/** The words that carry meaning, in a form that ignores plurals. */
export const terms = (text: string) => words(text).filter((w) => w.length > 1 && !common.has(w)).map(stem);
export const firstName = (name: string) => name.split(' ')[0];
/** Whether someone is named in a sentence, by first or full name. */
export const names = (text: string, person: Person) => words(text).includes(firstName(person.name).toLowerCase()) || words(text).includes(`${firstName(person.name).toLowerCase()}s`);

/* ---------- Which project does this belong to? ---------- */
export interface Fit { project: Project; score: number; why: string[] }

function profile(p: Project, people: Person[]) {
  const weight = new Map<string, number>();
  const add = (text: string, by: number) => terms(text).forEach((t) => weight.set(t, (weight.get(t) ?? 0) + by));
  add(p.name, 5);
  add(p.company, 5);
  add(p.about, 2);
  p.people.forEach(({ id }) => { const who = people.find((x) => x.id === id); if (who) { add(firstName(who.name), 8); add(who.role, 2); } });
  cardsOf(p).forEach(({ card }) => { add(card.title, 1.6); add(card.text, 1); });
  p.files.forEach((f) => add(`${f.name.replace(/\.\w+$/, '')} ${f.about ?? ''}`, 1));
  return weight;
}

/** Every project that shares words with the text, best first. Rare words count for more than common ones. */
export function fits(text: string, projects: Project[], people: Person[]): Fit[] {
  const wanted = [...new Set(terms(text))];
  const open = projects.filter((p) => !p.parked);
  const profiles = open.map((p) => profile(p, people));
  const rare = (t: string) => Math.log(1 + open.length / Math.max(1, profiles.filter((w) => w.has(t)).length));
  const spoken = words(text);
  return open.map((project, i) => {
    const hits = wanted.filter((t) => profiles[i].has(t)).map((t) => ({ t, value: rare(t) * Math.log2(1 + Math.min(16, profiles[i].get(t)!)) }));
    return {
      project,
      score: hits.reduce((sum, h) => sum + h.value, 0),
      why: hits.sort((a, b) => b.value - a.value).slice(0, 2).map(({ t }) => spoken.find((w) => stem(w) === t) ?? t),
    };
  }).filter((f) => f.score > 0).sort((a, b) => b.score - a.score);
}
/** The project a thought most likely belongs to, or nothing when it isn't clear. */
export function suggest(text: string, projects: Project[], people: Person[]): Fit | null {
  const [best, second] = fits(text, projects, people);
  return best && best.score >= 2.4 && best.score >= (second?.score ?? 0) * 1.15 ? best : null;
}

/* ---------- What in a call is worth keeping? ---------- */
const opening = /^(?:(?:so|ok|okay|great|right|well|and|but|yes|yeah|no|sure|good|perfect|look|listen|also|then|now|actually|honestly|maybe|separate thought|one (?:more )?thing|another thing|i think|i guess|you know|you see)\b[\s,.:;–—-]*)+/i;
const small = /\b(how are you|can you hear me|hear me|let['’]s (?:see|start|begin|talk|move on|wait|hear|go through)|what do you think|you know what|does that make sense|is that (?:ok|okay|right|fine)|are you there|share my screen)\b/i;
const unsure = /\b(don['’]t know|not sure|no idea|find out|let me check|i['’]ll (?:check|ask|look)|have to check|get back to you|need to think|good question)\b/i;
const says: [KeptKind, RegExp][] = [
  ['idea', /\b(what if|how about|(?:could|can) (?:we|the|they|it|this)|maybe we|we could|i could|it (?:would|could) be (?:nice|good|great|lovely)|imagine|i have an idea|here['’]s an idea|why not|wouldn['’]t it)\b/i],
  ['decision', /\b(let['’]s|we['’]re going with|i['’]m going with|going with|go with|(?:we|i)(?:['’]ve| have)? decided|we(?:['’]ve| have)? agreed|it['’]s settled|^the (?:first|second|third|last|other) (?:one|option)(?=[.!]?$)|approved|signed off|i prefer|we['’]ll go with)\b/i],
  ['step', /\b(i['’]ll|i will|i['’]m going to|we['’]ll|we will|(?:i|we) (?:need|have|want|ought) to|(?:i|we) (?:should|must)|don['’]t forget to|remind me to|make sure|(?:can|could|would|will) you|please|send me|then give me)\b/i],
];
const taskStart = /^.*?\b(?:i['’]ll|i will|i['’]m going to|we['’]ll|we will|(?:i|we) (?:need|have|want|ought) to|(?:i|we) (?:should|must)|don['’]t forget to|remind me to|(?:can|could|would|will) you(?: please)?|please)\s+/i;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cut = (text: string, limit = 72) => {
  if (text.length <= limit) return text;
  const at = text.lastIndexOf(' ', limit);
  return `${text.slice(0, at > 30 ? at : limit).replace(/[,;:\s]+$/, '')}…`;
};

/** Turns something said into a short title, from your point of view: "I'll send you the design" to "Send Meera the design". */
export function titleFrom(sentence: string, kind: KeptKind, line: Pick<SpokenLine, 'speaker'>, other: string) {
  let text = sentence.trim().replace(opening, '');
  if (kind === 'step') {
    text = text.replace(taskStart, '').replace(/^(?:then )?give me/i, 'give me');
    const them = other || 'them';
    text = line.speaker === 'me'
      ? text.replace(/\byou\b/i, them).replace(/\byour\b/gi, other ? `${other}’s` : 'their')
      : /\b(?:can|could|would|will) you\b|\bplease\b|^\s*(?:then )?(?:send|give) me/i.test(sentence)
        ? text.replace(/\bme\b/i, them).replace(/\bmy\b/gi, other ? `${other}’s` : 'their')
        : text.replace(/\bmy\b/gi, 'their');
  }
  if (kind === 'decision') text = text.replace(/[.!…]+$/, '').replace(/^let['’]s\s+/i, '').replace(/^(the (?:first|second|third|last|other) (?:one|option))$/i, 'Going with $1').replace(/^Going with The/, 'Going with the');
  if (kind === 'idea') text = (/^what if\b/i.test(text) ? text.replace(/\?$/, '') : text).replace(/^(?:what if|how about|imagine)\s+(?:it['’]s\s+)?/i, '').replace(/^(?:maybe )?we could\s+/i, '').replace(/^i could\s+/i, '');
  text = text.trim();
  if (kind !== 'question') text = text.replace(/[.!…]+$/, '');
  return capital(cut(text)) || 'Untitled';
}

const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/** The day named in a sentence, if there is one. */
export function dayIn(text: string, now = Date.now()): string | undefined {
  const today = new Date(now).getDay();
  const until = (day: number) => ((day - today + 6) % 7) + 1;
  if (/\b(today|tonight|this (?:afternoon|evening))\b/i.test(text)) return dayKey(now);
  if (/\btomorrow\b/i.test(text)) return dayKey(now + DAY);
  if (/\bnext week\b/i.test(text)) return dayKey(now + until(1) * DAY);
  if (/\b(this week|end of the week)\b/i.test(text)) return dayKey(now + (today === 5 ? 0 : until(5)) * DAY);
  const named = weekdays.findIndex((d) => new RegExp(`\\b(?:on|by|before|until|this|next)\\s+${d}\\b`, 'i').test(text));
  return named < 0 ? undefined : dayKey(now + until(named) * DAY);
}

const sentences = (text: string) => text.match(/[^.!?…]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/** Makes one kept note from a line, for a note picked out here or chosen by hand. */
export function keep(line: SpokenLine, kind: KeptKind, call: Pick<Call, 'other' | 'at' | 'project'>, people: Person[], sentence = line.text): Kept {
  const theirs = kind === 'step' && line.speaker === 'others' && /\bi(?:['’]ll| will|['’]m going to)\b/i.test(sentence);
  const who = theirs ? people.find((p) => firstName(p.name).toLowerCase() === call.other.toLowerCase())?.id : undefined;
  const by = kind === 'step' ? dayIn(sentence, call.at) : undefined;
  return { id: `k-${line.id}-${kind}`, line: line.id, kind, title: titleFrom(sentence, kind, line, call.other), project: call.project, ...(by && { by }), ...(who && { who }) };
}

/**
 * Picks the decisions, next steps, ideas and open questions out of a call. A question only counts as
 * open when nobody answered it, or when the answer was "I'll find out".
 */
export function pickOut(call: Pick<Call, 'lines' | 'other' | 'at' | 'project'>, people: Person[], limit = 12): Kept[] {
  const lines = [...call.lines].sort((a, b) => a.at - b.at);
  const found: Kept[] = [];
  lines.forEach((line, i) => {
    const mine = new Set<KeptKind>();
    for (const sentence of sentences(line.text)) {
      if (words(sentence).length < 3 || small.test(sentence)) continue;
      const clean = sentence.replace(opening, '');
      let kind = says.find(([, rule]) => rule.test(clean))?.[0];
      if (sentence.endsWith('?')) {
        const answer = lines.slice(i + 1).find((l) => l.speaker !== line.speaker);
        const asksForSomething = /\b(?:can|could|would|will) you\b/i.test(sentence);
        if (kind !== 'idea' && !asksForSomething) kind = !answer || unsure.test(answer.text) ? 'question' : undefined;
      } else if (kind === 'idea' && /\b(?:can|could) (?:the|it|this|they)\b/i.test(clean)) kind = undefined; // "it could rain" is not an idea
      if (kind === 'step' && unsure.test(sentence)) continue;
      if (!kind || mine.has(kind)) continue;
      mine.add(kind);
      found.push(keep(line, kind, call, people, sentence));
    }
  });
  return found.slice(0, limit);
}

/** Splits pasted notes into separate thoughts: one for each line, bullet or paragraph. */
export function splitNotes(text: string) {
  const blocks = /\n\s*\n/.test(text) && !/^\s*[-*•\d]/m.test(text) ? text.split(/\n\s*\n/) : text.split('\n');
  return blocks.map((s) => s.replace(/^\s*(?:(?:[-*•]|\d+[.)]|\[[ x]?\])\s*)+/i, '').replace(/\s+/g, ' ').trim()).filter((s) => s.length > 2).slice(0, 80);
}
