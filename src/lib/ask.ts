// Svaa AI: answers from the person's own work. It reads every card, step, call, file and idea, finds
// what the question is about, and answers in their own words with the place each part came from.
// There is no language model here. To add one, keep `ask()` and hand it the same proofs.
import { firstName, names, terms, words } from './sort';
import { forDay, onDay } from './time';
import { cardLabels, cardsOf, neighbours, nextStep, openSteps, toneOf, waitingOn } from './work';
import type { Call, Card, Idea, Person, Phase, Project, SpokenLine } from './types';

export interface World { projects: Project[]; ideas: Idea[]; calls: Call[]; people: Person[] }
/** Where part of an answer came from. `mark` is the piece of `quote` that proves it. */
export interface Proof { id: string; label: string; tone: string; title: string; quote: string; mark: string; meta: string; to: string }
/** A piece of the answer. `lead` is said in Svaa's voice, `text` comes from the work and points at its proof. */
export interface Claim { lead?: string; text: string; proof?: string }
export interface Answer { claims: Claim[]; proofs: Proof[]; more: string[]; record?: { project: string; title: string }; open?: { to: string; label: string }; empty?: boolean }

/* ---------- Places ---------- */
export const cardPath = (p: Project, id: string) => `/project/${p.id}/canvas?card=${id}`;
export const linePath = (c: Call, line?: string) => `/notes/${c.id}${line ? `?line=${line}` : ''}`;

/* ---------- Small pieces of language ---------- */
const doing = /^(?:add|agree|ask|book|bring|build|buy|call|change|chase|check|choose|collect|compare|confirm|create|decide|design|draft|email|export|find|finish|fix|get|give|hire|invite|launch|list|make|meet|move|open|order|pay|photograph|pick|plan|prepare|print|put|read|record|rehearse|reply|review|say|schedule|sell|send|set|share|show|sign|sketch|start|switch|talk|test|translate|try|update|visit|walk|write)\b/i;
const lower = (s: string) => (/^[A-Z][a-z’']*\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
/** A step as part of a sentence: "send Meera the final design", or its name in quotes when it isn't an action. */
export const asAction = (title: string) => (doing.test(title) ? lower(title) : `look at “${title}”`);
const full = (s: string) => (/[.!?…”"]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const parts = (text: string) => text.split(/\n|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
/** The first clause of a long sentence, so an answer stays short. */
const brief = (s: string) => { const at = s.search(/[,;] /); return s.length > 56 && at > 12 ? s.slice(0, at) : s; };
const list = (items: Claim[]): Claim[] => items.map((c, i) => ({ ...c, lead: i === 0 ? c.lead : `${i === items.length - 1 ? ', and ' : ', '}${c.lead ?? ''}` }));
const end = (claims: Claim[]): Claim[] => claims.map((c, i) => (i === claims.length - 1 ? { ...c, text: full(c.text) } : c));

const same: Record<string, string> = { cost: 'price', pricing: 'price', fee: 'price', photo: 'picture', image: 'picture', slide: 'deck', presentation: 'deck' };
const key = (t: string) => same[t] ?? t;
const keys = (text: string) => terms(text).map(key);

/* ---------- Everything that can be quoted ---------- */
interface Entry { proof: Proof; text: string; keys: Set<string>; at: number; card?: Card; phase?: Phase; project?: Project; call?: Call; line?: SpokenLine }

const cardProof = (p: Project, phase: Phase, card: Card, mark = ''): Proof => ({
  id: card.id, label: cardLabels[card.type], tone: toneOf(card), title: card.title, quote: card.text || card.title,
  mark: mark || card.text || card.title, meta: `${p.name}, ${phase.name}`, to: cardPath(p, card.id),
});
const speaker = (c: Call, l: SpokenLine) => (l.speaker === 'me' ? 'You' : c.other || 'Someone');
const lineProof = (c: Call, l: SpokenLine, mark = l.text): Proof => ({
  id: `${c.id}-${l.id}`, label: speaker(c, l), tone: 'call', title: c.title, quote: l.text, mark,
  meta: `${c.title}, ${onDay(c.at)}`, to: linePath(c, l.id),
});

function entries({ projects, ideas, calls }: World): Entry[] {
  const make = (proof: Proof, text: string, at: number, rest: Partial<Entry> = {}): Entry => ({ proof, text, at, keys: new Set(keys(`${proof.title} ${text}`)), ...rest });
  return [
    ...projects.flatMap((project) => cardsOf(project).map(({ card, phase }) =>
      make(cardProof(project, phase, card), `${card.text}\n${card.subs?.map((s) => s.name).join('\n') ?? ''}`, card.at ?? project.changed, { card, phase, project }))),
    ...projects.flatMap((project) => project.files.map((f) => make(
      { id: `file-${f.id}`, label: 'File', tone: 'file', title: f.name, quote: `${f.name}${f.about ? `. ${f.about}` : ''}`, mark: f.name, meta: `${project.name}, added by ${f.by === 'You' ? 'you' : f.by} ${onDay(f.at)}`, to: `/project/${project.id}/files` },
      `${f.name.replace(/[-_.]/g, ' ')} ${f.about ?? ''}`, f.at, { project }))),
    ...calls.flatMap((call) => call.lines.map((line) => make(lineProof(call, line), line.text, call.at, { call, line, project: projects.find((p) => p.id === call.project) }))),
    ...ideas.filter((i) => !i.home).map((i) => make(
      { id: i.id, label: 'Idea', tone: 'idea', title: i.text, quote: i.text, mark: i.text, meta: `Ideas, ${onDay(i.at)}`, to: `/thoughts?idea=${i.id}` }, i.text, i.at)),
  ];
}

const dated = /\b(\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:january|february|march|april|june|july|august|september|october|november|december)|monday|tuesday|wednesday|thursday|friday|\d+ (?:days?|weeks?|months?))\b/i;

/** Finds what a question is about. Rare words count for more, and a title counts for more than text. */
function search(question: string, from: Entry[], wantsDate = false) {
  const wanted = [...new Set(keys(question))];
  if (!wanted.length) return [];
  const rare = (t: string) => Math.log(1 + from.length / (1 + from.filter((e) => e.keys.has(t)).length));
  const value = new Map(wanted.map((t) => [t, rare(t)]));
  const most = [...value.values()].reduce((a, b) => a + b, 0);
  return from.map((e) => {
    const title = new Set(keys(e.proof.title));
    const hit = wanted.filter((t) => e.keys.has(t));
    let score = hit.reduce((sum, t) => sum + value.get(t)! * (title.has(t) && e.card ? 1.4 : 1), 0) / most;
    if (wantsDate && hit.length && dated.test(e.text)) score += 0.35;
    if (hit.length && e.card) score += e.card.type === 'step' ? -0.12 : 0.08; // what is known, before what is still to do
    return { e, score, hit: hit.length };
  }).filter((r) => r.score >= 0.34).sort((a, b) => b.score - a.score || b.e.at - a.e.at);
}
/** The sentence that says the most about the question. */
function best(text: string, about: string, wantsDate = false) {
  const wanted = new Set(keys(about));
  const wantsFact = /^\s*(?:what|how (?:much|many|big|long))\b/i.test(about);
  const rows = parts(text).map((s, i) => ({ s, n: keys(s).filter((t) => wanted.has(t)).length + (wantsDate && dated.test(s) ? 1.5 : 0) + (wantsFact && /\d/.test(s) ? 1.2 : 0) - i * 0.01 }));
  return rows.sort((a, b) => b.n - a.n)[0]?.s ?? '';
}

/** Everything in the workspace whose words match, for search. */
export function find(text: string, world: World, limit = 8) {
  const wanted = words(text);
  if (!wanted.length) return [];
  return entries(world).map((e) => {
    const title = e.proof.title.toLowerCase(), all = `${title} ${e.text.toLowerCase()} ${e.proof.meta.toLowerCase()}`;
    return { e, score: wanted.every((w) => all.includes(w)) ? wanted.filter((w) => title.includes(w)).length + (title.startsWith(text.trim().toLowerCase()) ? 2 : 0) - (e.call ? 0.5 : 0) + 0.1 : 0 };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score || b.e.at - a.e.at).slice(0, limit).map((r) => r.e.proof);
}

/* ---------- Which project? ---------- */
export function projectIn(question: string, { projects, people }: World): Project | null {
  const said = new Set(terms(question));
  const scored = projects.map((p) => {
    const own = [...terms(p.name), ...terms(p.company)];
    return { p, n: new Set(own.filter((t) => said.has(t))).size + (p.people.some(({ id }) => { const who = people.find((x) => x.id === id); return who && names(question, who); }) ? 0.6 : 0) };
  }).sort((a, b) => b.n - a.n);
  return scored[0]?.n >= 1 && scored[0].n > (scored[1]?.n ?? 0) ? scored[0].p : null;
}

/* ---------- Questions it knows ---------- */
const asks = {
  record: /^(?:please )?(?:record|note|save|write down)?\s*(?:that )?(?:we|i)(?:['’]ve| have)?(?: just)? (?:decided|agreed|chose|picked|settled on)\b/i,
  catchup: /\b(catch me up|catch up|what(?:['’]s| has| is)? (?:changed|happened|new)|where (?:was|were|did) (?:i|we)|while i was away|summar(?:y|i[sz]e)|brief me|remind me where)\b/i,
  waiting: /\b(waiting (?:for|on)|holding (?:\w+ )*up|held up|blocking|blocked|stuck|owes? me|who has what)\b/i,
  open: /\b(open questions?|still open|unanswered|not decided|undecided|don['’]t (?:we )?know)\b/i,
  decided: /\b(decide[ds]?|decisions?|agreed?|settled)\b/i,
  next: /\b(what(?:['’]s| is| comes)? (?:up )?next|what (?:should|can|could|do|must) (?:i|we) (?:do|start|finish|work on|begin)|(?:do|start) (?:first|today|next)|next steps?|where (?:do|should|can) (?:i|we) (?:start|begin)|focus on|to-?dos?|quick wins?)\b/i,
  why: /^\s*(?:so )?why\b|\bhow come\b|\bwhat was the reason\b/i,
  file: /\b(which|where|find|latest|open|show)\b.*\b(file|files|deck|contract|document|pdf|spreadsheet|sheet|slides?|photo|picture|version|attachment)\b|\b(file|deck|contract|pdf|spreadsheet)\b.*\b(where|which)\b/i,
  said: /\b(say|said|says|think|thought|want|wanted|ask|asked|told|mention(?:ed)?|feel|felt)\b/i,
  when: /\b(when|what date|which day|how long|deadline|by when)\b/i,
  map: /\b(diagram|mind ?map|draw (?:it|this)|visuali[sz]e)\b/i,
};

/** Your next step in every open project, the ones with a day first. */
export const nextSteps = (projects: Project[]) =>
  projects.filter((p) => !p.parked).flatMap((project) => { const next = nextStep(project); return next ? [{ project, ...next }] : []; })
    .sort((a, b) => (a.card.by ?? '9').localeCompare(b.card.by ?? '9') || b.project.opened - a.project.opened);

/** The proof for a step: what was said on the call it came from, if it came from one. */
function stepProof(project: Project, phase: Phase, card: Card, calls: Call[]): Proof {
  const call = card.from && calls.find((c) => c.id === card.from!.call);
  const line = call?.lines.find((l) => l.id === card.from!.line);
  return call && line ? { ...lineProof(call, line), id: card.id, title: card.title } : cardProof(project, phase, card);
}
const by = (card: Card) => (card.by ? ` by ${forDay(card.by).replace(/^(Today|Tomorrow)$/, (d) => d.toLowerCase())}` : '');

export function ask(question: string, world: World, scope?: string): Answer {
  const q = question.trim();
  const named = scope ? world.projects.find((p) => p.id === scope) ?? null : projectIn(q, world);
  const projects = named ? [named] : world.projects;
  const here: World = { ...world, projects, calls: named ? world.calls.filter((c) => c.project === named.id) : world.calls, ideas: scope ? [] : world.ideas };
  const active = projects.filter((p) => !p.parked || p === named);
  const more = suggestions(world, scope).filter((s) => s !== q).slice(0, 3);
  const reply = (claims: Claim[], proofs: Proof[], rest: Partial<Answer> = {}): Answer => ({ claims: end(claims), proofs: proofs.filter((p, i) => proofs.findIndex((x) => x.id === p.id) === i), more, ...rest });

  if (asks.record.test(q) && !q.endsWith('?')) {
    const title = q.replace(asks.record, '').replace(/^\s*(?:to|that|on)\s+/i, '').replace(/[.!]+$/, '').trim();
    const project = named ?? world.projects.find((p) => !p.parked);
    if (title && project) return reply([{ lead: `I can add this to ${project.name} as a decision: `, text: title.charAt(0).toUpperCase() + title.slice(1) }], [], { record: { project: project.id, title: title.charAt(0).toUpperCase() + title.slice(1) } });
  }

  if (named && asks.map.test(q)) return reply([{ text: `Here is ${named.name} as a mind map` }], [], { open: { to: `/project/${named.id}/map`, label: 'Open the mind map' } });

  if (asks.why.test(q)) {
    const about = search(q.replace(/^.*?\bwhy\b/i, ''), entries(here).filter((e) => e.card));
    const found = about.find(({ e }) => e.card!.type === 'decision') ?? about[0];
    if (found) {
      const { card, phase, project } = found.e as Required<Pick<Entry, 'card' | 'phase' | 'project'>>;
      const topic = `${q} ${card.title} ${card.text}`;
      const around = neighbours(phase, card.id).filter((c) => c.type !== 'step' && c.type !== 'image' && c.text).slice(0, 2);
      const said = card.from && world.calls.find((c) => c.id === card.from!.call);
      const line = said?.lines.find((l) => l.id === card.from!.line);
      const reasons = around.map((c) => { const s = brief(best(c.text, topic)); return { claim: { lead: ' ', text: full(s), proof: c.id }, proof: cardProof(project, phase, c, s) }; });
      const own = card.text ? best(card.text, topic) : card.title;
      return reply([{ text: full(own), proof: card.id }, ...reasons.map((r) => r.claim)], [line && said ? { ...lineProof(said, line), id: card.id, title: card.title } : cardProof(project, phase, card, own), ...reasons.map((r) => r.proof)]);
    }
  }

  if (asks.catchup.test(q)) {
    if (named) {
      const last = cardsOf(named).filter(({ card }) => card.type === 'decision').sort((a, b) => Number(b.phase.id === named.here) - Number(a.phase.id === named.here))[0];
      const next = nextStep(named), wait = waitingOn(named)[0];
      const phase = named.phases.find((p) => p.id === named.here) ?? named.phases[0];
      const claims: Claim[] = [{ lead: `You were last here ${onDay(named.before ?? named.opened)}, in ${phase.name}. ${named.note ? 'You wrote: ' : ''}`, text: named.note ? full(named.note.text) : full(named.history[0]?.what ?? `There are ${phase.cards.length} cards on its canvas`), ...(named.note && { proof: 'note' }) }];
      const proofs: Proof[] = named.note ? [{ id: 'note', label: 'Your note', tone: 'note', title: 'For next time', quote: named.note.text, mark: named.note.text, meta: `${named.name}, ${onDay(named.note.at)}`, to: `/project/${named.id}/canvas` }] : [];
      if (last) { claims.push({ lead: ' The last thing you decided: ', text: full(last.card.title), proof: last.card.id }); proofs.push(cardProof(named, last.phase, last.card)); }
      if (next) { claims.push({ lead: ' Next, you could ', text: full(asAction(next.card.title) + by(next.card)), proof: next.card.id }); proofs.push(stepProof(named, next.phase, next.card, world.calls)); }
      if (wait) { { const w = waits(wait.card, world.people); claims.push({ ...w, lead: ` You’re waiting for `, text: full(w.text) }); } proofs.push(cardProof(named, wait.phase, wait.card)); }
      return reply(claims, proofs, { open: { to: `/project/${named.id}/canvas`, label: `Open ${named.name}` } });
    }
    const recent = [...active].sort((a, b) => b.changed - a.changed).slice(0, 3);
    return reply(recent.map((p, i) => ({ lead: `${i ? ' ' : ''}${p.name}: `, text: full(p.history[0]?.what ? `${lower(p.history[0].what).replace(/^you /, 'you ')} ${onDay(p.history[0].at)}` : 'nothing new'), proof: p.id })),
      recent.map((p) => ({ id: p.id, label: 'Project', tone: 'plan', title: p.name, quote: p.history[0]?.what ?? p.about, mark: p.history[0]?.what ?? '', meta: p.company, to: `/project/${p.id}/canvas` })));
  }

  if (asks.waiting.test(q)) {
    const rows = active.flatMap((p) => waitingOn(p).map((w) => ({ p, ...w }))).slice(0, 4);
    if (rows.length) {
      const claims = rows.map((r, i) => ({ ...waits(r.card, world.people), lead: i === 0 ? 'You’re waiting for ' : i === rows.length - 1 ? ', and for ' : ', for ' }));
      return reply(claims, rows.map((r) => cardProof(r.p, r.phase, r.card)));
    }
    const next = named && nextStep(named);
    return reply([{ text: 'Nobody. ' }, ...(next ? [{ lead: 'The next step is yours: ', text: asAction(next.card.title), proof: next.card.id }] : [{ text: 'You aren’t waiting on anyone' }])], next && named ? [stepProof(named, next.phase, next.card, world.calls)] : []);
  }

  if (asks.open.test(q)) {
    const rows = active.flatMap((p) => cardsOf(p).filter(({ card }) => card.type === 'question').map((x) => ({ p, ...x }))).slice(0, 4);
    if (rows.length) return reply(rows.map((r, i) => ({ lead: i ? ' ' : '', text: r.card.title, proof: r.card.id })), rows.map((r) => cardProof(r.p, r.phase, r.card)));
    return reply([{ text: 'Nothing is waiting for an answer' }], []);
  }

  if (asks.decided.test(q)) {
    const topic = q.replace(/\b(what|did|we|i|have|decide[ds]?|decisions?|agreed?|about|on|the|made|settled)\b/gi, ' ');
    const rows = active.flatMap((p) => cardsOf(p).filter(({ card }) => card.type === 'decision').map((x) => ({ p, ...x })));
    const wanted = keys(topic).filter((t) => !named || !keys(`${named.name} ${named.company}`).includes(t));
    const about = (text: string) => wanted.length > 0 && keys(text).some((t) => wanted.includes(t));
    const near = rows.filter((r) => about(r.card.title));
    const shown = (near.length ? near : rows.filter((r) => about(r.card.text))).concat(wanted.length ? [] : rows).slice(0, 3);
    if (shown.length) return reply(shown.map((r, i) => ({ lead: i ? ' ' : '', text: full(r.card.title), proof: r.card.id })), shown.map((r) => cardProof(r.p, r.phase, r.card)));
    if (!wanted.length) return reply([{ text: 'No decisions are written down yet' }], []);
  }

  const wantsDate = asks.when.test(q);
  if (asks.file.test(q)) {
    const hits = search(q.replace(/\b(which|where|find|latest|open|show|file|files|document|version)\b/gi, ' '), entries(here).filter((e) => e.proof.label === 'File'));
    // The same file can be a card and a row in Files. The card says more about it.
    const seen = hits.sort((a, b) => Number(!!b.e.card) - Number(!!a.e.card) || b.score - a.score)[0]?.e;
    if (seen) return reply([{ lead: 'It’s ', text: seen.proof.title, proof: seen.proof.id }, { text: `, in ${seen.project!.name}.${seen.card?.text ? ` ${full(seen.card.text.length < 110 ? seen.card.text : brief(parts(seen.card.text)[0]))}` : ''}` }], [seen.proof], { open: { to: seen.proof.to, label: 'Show me' } });
  }

  const person = world.people.find((p) => names(q, p));
  if (asks.said.test(q) && person) {
    const lines = entries(world).filter((e) => e.call && e.line!.speaker === 'others' && e.call.other.toLowerCase() === firstName(person.name).toLowerCase());
    const topic = q.replace(new RegExp(`\\b${firstName(person.name)}(?:['’]s)?\\b`, 'ig'), ' ').replace(asks.said, ' ');
    const kept = lines.filter((e) => e.call!.kept.some((k) => k.line === e.line!.id));
    const hits = search(topic, lines).map((r) => r.e);
    const shown = (hits.length ? hits : kept).slice(0, 2);
    if (shown.length) return reply(shown.map((e, i) => ({ lead: i ? ' And ' : `${firstName(person.name)} said `, text: `“${e.line!.text}”`, proof: e.proof.id })), shown.map((e) => e.proof));
  }

  if (asks.next.test(q)) {
    const quick = /\bquick|small|easy\b/i.test(q);
    const rows = quick
      ? active.flatMap((project) => openSteps(project).filter(({ card }) => card.quick && !card.who).map((x) => ({ project, ...x }))).slice(0, 3)
      : named ? openSteps(named).filter(({ card }) => !card.who).slice(0, 2).map((x) => ({ project: named, ...x })) : nextSteps(active).slice(0, 3);
    if (rows.length) return reply([{ lead: 'You could ', text: asAction(rows[0].card.title) + by(rows[0].card), proof: rows[0].card.id }, ...list([{ text: '' }, ...rows.slice(1).map((r) => ({ text: asAction(r.card.title), proof: r.card.id }))]).slice(1).map((c, i) => ({ ...c, lead: i === 0 ? '. After that, ' : c.lead }))],
      rows.map((r) => stepProof(r.project, r.phase, r.card, world.calls)), { open: { to: cardPath(rows[0].project, rows[0].card.id), label: 'Start with this' } });
    return reply([{ text: named ? `${named.name} has no open steps of yours` : 'You have no open steps' }], []);
  }

  // The project's own name says where to look, not what to look for.
  const about = named ? words(q).filter((w) => !keys(`${named.name} ${named.company}`).includes(keys(w)[0])).join(' ') : q;
  const hits = search(keys(about).length ? about : q, entries(here), wantsDate);
  if (hits.length) {
    const top = hits[0];
    const shown = hits.filter((h, i) => h.score >= top.score * 0.72 && (h.e.card?.type !== 'step' || top.e.card?.type === 'step') && (!wantsDate || !dated.test(top.e.text) || (dated.test(h.e.text) && !h.e.call)) && hits.findIndex((x) => x.e.proof.quote === h.e.proof.quote) === i).slice(0, 3);
    return reply(shown.map(({ e }, i) => {
      const gap = i ? ' ' : '';
      if (e.call) return { lead: `${gap}${speaker(e.call, e.line!)} said: `, text: `“${e.line!.text}”`, proof: e.proof.id };
      if (e.card?.type === 'question') return { lead: `${gap}Still open: `, text: e.card.title + (e.card.text ? ` ${full(e.card.text)}` : ''), proof: e.proof.id };
      if (e.card?.type === 'step') return { lead: gap, text: full(`${e.card.title}${e.card.done ? ' (done)' : by(e.card)}`), proof: e.proof.id };
      const s = e.text.trim() ? best(e.text, q, wantsDate) : e.proof.title;
      e.proof = { ...e.proof, mark: e.proof.quote.includes(s) ? s : e.proof.mark };
      return { lead: gap, text: full(s), proof: e.proof.id };
    }), shown.map(({ e }) => e.proof));
  }
  return { ...reply([{ text: named ? `I couldn’t find that in ${named.name}` : 'I couldn’t find that in your work' }], []), empty: true };
}

function waits(card: Card, people: Person[]): Claim {
  const who = firstName(people.find((p) => p.id === card.who)?.name ?? 'Someone');
  return { text: `${who} ${doing.test(card.title) ? `to ${lower(card.title)}` : `on “${card.title}”`}${by(card)}`, proof: card.id };
}

/** Questions worth asking right now, made from the work itself. */
export function suggestions(world: World, scope?: string): string[] {
  const projects = world.projects.filter((p) => (scope ? p.id === scope : !p.parked));
  const recent = [...projects].sort((a, b) => b.opened - a.opened)[0];
  if (!recent) return [];
  const why = projects.flatMap((p) => cardsOf(p).filter(({ card, phase }) => card.type === 'decision' && neighbours(phase, card.id).some((c) => c.text && c.type !== 'step')).map(({ card, phase }) => ({ card, live: phase.id === p.here }))).sort((a, b) => Number(b.live) - Number(a.live))[0]?.card;
  return [
    'What should I do next?',
    ...(why ? [/^going\b/i.test(why.title) ? `Why are we ${lower(why.title)}?` : doing.test(why.title) ? `Why did we decide to ${lower(why.title)}?` : `Why “${why.title}”?`] : []),
    ...(projects.some((p) => waitingOn(p).length) ? ['Who am I waiting for?'] : []),
    scope ? 'Catch me up' : `Catch me up on ${recent.name}`,
    ...(projects.some((p) => cardsOf(p).some(({ card }) => card.type === 'question')) ? ['What’s still open?'] : []),
  ];
}

/* ---------- What connects ---------- */
export interface Bridge { a: { project: Project; card: Card }; b: { project: Project; card: Card }; shared: string[] }
/** Cards in different projects that talk about the same thing, strongest first, one for each pair of projects. */
/** A shared word as it was written, not the shortened form used for matching. Names keep their capital. */
const written = (k: string, a: Card, b: Card) => {
  const [x, y] = [a, b].map((c) => `${c.title} ${c.text}`.match(/[\p{L}\p{M}\p{N}’']+/gu)?.find((w) => terms(w).map(key).includes(k)) ?? k);
  return x === y ? x : x.toLowerCase();
};
export function bridges(projects: Project[], limit = 3): Bridge[] {
  const cards = projects.filter((p) => !p.parked).flatMap((project) => cardsOf(project).filter(({ card }) => card.type !== 'image' && card.type !== 'link' && !card.done)
    .map(({ card }) => ({ project, card, keys: new Set(keys(`${card.title} ${card.text}`)) })));
  const count = new Map<string, number>();
  cards.forEach((c) => c.keys.forEach((k) => count.set(k, (count.get(k) ?? 0) + 1)));
  const pairs = cards.flatMap((a, i) => cards.slice(i + 1).filter((b) => b.project !== a.project).map((b) => {
    const shared = [...a.keys].filter((k) => b.keys.has(k) && k.length > 3 && !/^\d+$/.test(k));
    return { a, b, shared, score: shared.reduce((s, k) => s + Math.log(cards.length / count.get(k)!), 0) };
  })).filter((p) => p.shared.length > 1).sort((a, b) => b.score - a.score);
  const used = new Set<string>();
  return pairs.filter(({ a, b }) => { const id = [a.project.id, b.project.id].sort().join(); return !used.has(id) && used.add(id); }).slice(0, limit).map((p) => ({ ...p, shared: p.shared.map((k) => written(k, p.a.card, p.b.card)) }));
}

/** Whether something typed reads like a question for Svaa rather than a thought to keep. */
export const isQuestion = (text: string) => text.trim().endsWith('?') || /^(?:what|why|who|whom|when|where|which|how|catch me up|show me|find|summar)/i.test(text.trim()) && words(text).length > 1;
