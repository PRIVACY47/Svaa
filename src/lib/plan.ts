// Turns loose material into phases with a first step each. It picks the shape that fits the words,
// then uses the person's own sentences as the steps, so the plan reads like their work and not a form.
import { fileRow, IMAGE_TYPE, type AddedFile } from './files';
import { terms, titleFrom, words } from './sort';
import { addCard, makeCard, newPhase, shorten, slug, uid } from './work';
import { hues, type Hue, type Idea, type Project, type WorkStyle } from './types';

type Part = [name: string, first: string, hints: RegExp];
export interface Shape { id: string; name: string; hint: string; about?: RegExp; parts: Part[] }

/** Shapes for a kind of work, chosen by what the notes talk about. */
const topics: Shape[] = [
  { id: 'raise', name: 'Fundraising', hint: 'Story, deck, meetings, close', about: /\b(rais(?:e|ing)|series [a-d]|seed|investors?|pitch|deck|funding|valuation|vc)\b/gi, parts: [
    ['Story', 'Write the story on one page', /\b(story|why|problem|market|vision)\b/i], ['Deck', 'Draft the deck', /\b(deck|slides?|churn|revenue|numbers?|chart|pitch)\b/i],
    ['Meetings', 'List the first ten investors', /\b(meet(?:ing)?s?|investors?|intros?|introductions?|call)\b/i], ['Close', 'Choose a lawyer for the round', /\b(terms?|lawyer|legal|diligence|sign|close|board)\b/i]] },
  { id: 'market', name: 'Opening a new market', hint: 'Price, partners, first customers, launch', about: /\b(launch|expand|market|partners?|distributors?|country|region|singapore|dubai|berlin|india|resellers?|first customers)\b/gi, parts: [
    ['Price', 'Agree the price', /\b(pric(?:e|es|ing)|cost|margin|charge|discount)\b/i], ['Partners', 'Choose a local partner', /\b(partners?|contract|sign(?:ed|ature)?|distributors?|suppliers?|agreement|hir(?:e|ing))\b/i],
    ['First customers', 'List the first ten customers', /\b(customers?|clients?|buyers?|ten|hotels?|visits?|pilot|sales)\b/i], ['Launch', 'Pick the launch date', /\b(launch|open|announce|press|invite|event|first week)\b/i]] },
  { id: 'brand', name: 'Brand or design', hint: 'Research, design, make, open', about: /\b(brand(?:ing)?|rebrand|identity|logo|design|website|redesign|print(?:er|ing)?|signs?|packaging)\b/gi, parts: [
    ['Research', 'Read what customers say today', /\b(research|survey|guests?|audience|competitors?|brief|interview)\b/i], ['Design', 'Choose a direction', /\b(design|logo|look|colou?rs?|draft|concept|mood)\b/i],
    ['Make', 'List everything that needs making', /\b(print(?:er|ing)?|build|website|signs?|menus?|copy|photos?)\b/i], ['Opening', 'Pick the day it goes live', /\b(open(?:ing)?|live|launch|season|deadline|ready)\b/i]] },
  { id: 'hire', name: 'Hiring', hint: 'Role, shortlist, interviews, offer', about: /\b(hir(?:e|ing)|recruit|candidates?|role|head of|interviews?|cvs?|salary)\b/gi, parts: [
    ['Role', 'Write the role on one page', /\b(role|brief|description|need|takes? over)\b/i], ['Shortlist', 'Find five people to meet', /\b(candidates?|shortlist|cvs?|names?|linkedin|refer(?:ral|red)?)\b/i],
    ['Interviews', 'Write three questions to ask everyone', /\b(interviews?|questions?|meet|ask)\b/i], ['Offer', 'Agree the offer', /\b(offer|salary|pay|options|contract|start date)\b/i]] },
  { id: 'talk', name: 'Talk or workshop', hint: 'Idea, outline, rehearse, on stage', about: /\b(talk|keynote|speech|speaking|workshop|conference|panel|summit|webinar|audience|stage)\b/gi, parts: [
    ['Idea', 'Choose the one thing to remember', /\b(idea|message|remember|theme|point)\b/i], ['Outline', 'Write the three parts', /\b(outline|parts?|opening|story|stories|slides?)\b/i],
    ['Rehearse', 'Say it out loud with a timer', /\b(rehears(?:e|al)|practi[cs]e|timer|minutes)\b/i], ['On stage', 'List what you need on the day', /\b(stage|day|travel|clicker|venue|organi[sz]ers?)\b/i]] },
  { id: 'product', name: 'Product work', hint: 'Problem, plan, build, release', about: /\b(product|feature|app|software|saas|prototype|users?|beta|release|bug|roadmap)\b/gi, parts: [
    ['Problem', 'Write down the problem in one line', /\b(problem|why|users?|complain|feedback|research)\b/i], ['Plan', 'Choose the smallest version worth testing', /\b(plan|scope|roadmap|spec|smallest|design)\b/i],
    ['Build', 'Build the first working version', /\b(build|code|prototype|develop|bugs?|test)\b/i], ['Release', 'Write the release note', /\b(release|ship|launch|announce|beta)\b/i]] },
  { id: 'campaign', name: 'Campaign', hint: 'Brief, idea, make, results', about: /\b(campaign|marketing|ads?|members(?:hip)?|newsletter|posts?|audience|social|reach|sign-?ups?)\b/gi, parts: [
    ['Brief', 'Write the goal as one number', /\b(brief|goal|budget|target|audience|number)\b/i], ['Idea', 'Choose one idea to lead with', /\b(idea|concept|message|line|story)\b/i],
    ['Make', 'List what needs making', /\b(make|write|posts?|film|video|email|ads?|design)\b/i], ['Results', 'Decide what you will measure', /\b(results?|measure|report|learn|sign-?ups?)\b/i]] },
];
const general: Shape = { id: 'general', name: 'Any project', hint: 'Gather, shape, make, share', parts: [
  ['Gather', 'Read through what you have', /\b(read|notes?|research|collect|find|gather)\b/i], ['Shape', 'Choose a direction', /\b(choose|decide|plan|direction|agree)\b/i],
  ['Make', 'Finish a first version', /\b(write|make|build|draft|design|create)\b/i], ['Share', 'Send it to the first person', /\b(send|share|review|present|publish|launch)\b/i]] };

/** A light shape for each work style, for when someone would rather not think about phases. */
export const styleShapes: Record<WorkStyle, Shape> = {
  lightning: { id: 'quick', name: 'Quick finish', hint: 'Define, build, ship', parts: [['Define', 'Write down what done looks like', /\b(define|goal|done|why|scope)\b/i], ['Build', 'Make the roughest version that works', /\b(build|make|write|draft|design)\b/i], ['Ship', 'Send it to one person', /\b(ship|send|launch|share|publish)\b/i]] },
  deep: { id: 'deepwork', name: 'Deep work', hint: 'Question, reading, thinking, writing', parts: [['Question', 'Write the question you are really answering', /\b(question|why|problem)\b/i], ['Reading', 'Collect the three best sources', /\b(read|research|sources?|find)\b/i], ['Thinking', 'Write down what you believe so far', /\b(think|decide|compare|work out)\b/i], ['Writing', 'Draft the first section', /\b(write|draft|present|share)\b/i]] },
  branching: { id: 'explore', name: 'Explore, then decide', hint: 'Explore, decide, make, share', parts: [['Explore', 'Put every direction on the canvas', /\b(ideas?|explore|options?|maybe|research)\b/i], ['Decide', 'Choose one direction and say why', /\b(decide|choose|agree|pick)\b/i], ['Make', 'Finish a first version', /\b(make|build|write|draft|design)\b/i], ['Share', 'Show it to someone who will be honest', /\b(send|share|launch|review)\b/i]] },
  visual: { id: 'picture', name: 'Picture first', hint: 'Map, sketch, make, show', parts: [['Map', 'Draw everything you know so far', /\b(map|know|research|notes?)\b/i], ['Sketch', 'Sketch three versions', /\b(sketch|design|look|layout|options?)\b/i], ['Make', 'Make the version you like best', /\b(make|build|write|print)\b/i], ['Show', 'Show it to the first person', /\b(show|send|present|launch)\b/i]] },
  organizer: { id: 'start', name: 'Just start', hint: 'Capture, organise', parts: [['Capture', 'Put everything in, in any order', /./], ['Organise', 'Pick one thing to begin with', /\b(sort|organi[sz]e|plan|choose)\b/i]] },
};

export interface Row { id: string; name: string; first: string }
export interface Draft { name: string; company: string; kind: string; text: string; ideas: string[]; files: AddedFile[]; shape: string; rows: Row[]; edited: boolean }
export const emptyDraft = (): Draft => ({ name: '', company: '', kind: 'Client', text: '', ideas: [], files: [], shape: 'suggest', rows: [], edited: false });
export const kinds = ['Client', 'My company', 'Talk', 'Personal'];

export const topicFor = (text: string): Shape => {
  const scored = topics.map((t) => ({ t, n: new Set((text.match(t.about!) ?? []).map((w) => w.toLowerCase())).size })).sort((a, b) => b.n - a.n);
  return scored[0].n > 0 ? scored[0].t : general;
};
export const shapeById = (id: string) => [...topics, general, ...Object.values(styleShapes)].find((s) => s.id === id);

/** A line of someone's notes as a step, if it reads like something to do. */
const doing = /^(?:agree|ask|book|bring|build|buy|call|change|chase|check|choose|collect|compare|confirm|create|decide|design|draft|email|find|finish|fix|get|hire|invite|launch|list|make|meet|move|open|order|pay|pick|plan|prepare|print|read|reply|review|schedule|sell|send|set|share|show|sign|start|talk|test|translate|update|visit|write)\b/i;
const mustDo = /\b(?:i['’]ll|(?:i|we) (?:need|have) to|(?:i|we) (?:should|must)|don['’]t forget to|remember to|to-?do:?)\s+/i;
export function stepsInText(text: string) {
  return text.split(/\n|(?<=[.!?])\s+|;\s*/).map((s) => s.replace(/^\s*(?:(?:[-*•]|\d+[.)]|\[[ x]?\])\s*)+/i, '').trim()).flatMap((s) => {
    const said = mustDo.exec(s);
    const task = said ? s.slice(said.index + said[0].length) : s;
    return words(task).length >= 2 && words(task).length <= 18 && !task.endsWith('?') && doing.test(task) ? [titleFrom(task, 'step', { speaker: 'me' }, '')] : [];
  });
}

/** Phases and first steps for what someone has written so far. */
export function planFrom(draft: Pick<Draft, 'name' | 'text' | 'shape'>, extra = ''): Row[] {
  const text = `${draft.name}\n${draft.text}\n${extra}`;
  const shape = shapeById(draft.shape) ?? topicFor(text);
  const steps = stepsInText(`${draft.text}\n${extra}`);
  const used = new Set<string>();
  return shape.parts.map(([name, first, hints]) => {
    const own = steps.find((s) => !used.has(s) && hints.test(s));
    if (own) used.add(own);
    return { id: uid(), name, first: own ?? first };
  });
}
export const draftFromIdea = (idea: Idea): Draft => ({ ...emptyDraft(), name: shorten(idea.text.split(/[.!?\n]/)[0], 48), ideas: [idea.id] });

/** Builds the project. Everything someone brought lands on the first canvas, in their own words. */
export function buildProject(draft: Draft, ideas: Idea[], projects: Project[]): { project: Project; ideas: Idea[] } {
  const now = Date.now();
  const rows = draft.rows.filter((r) => r.name.trim());
  const phases = (rows.length ? rows : [{ id: uid(), name: 'Canvas', first: '' }]).map((r) => newPhase(r.name.trim()));
  let id = slug(draft.name);
  while (projects.some((p) => p.id === id)) id = `${slug(draft.name)}-${uid().slice(0, 4)}`;
  const taken = projects.filter((p) => !p.parked).map((p) => p.hue);
  const hue: Hue = hues.find((h) => !taken.includes(h)) ?? hues[projects.length % hues.length];
  let p: Project = {
    id, name: draft.name.trim(), about: shorten(draft.text.trim().split(/\n/)[0] ?? '', 220), company: draft.company.trim() || draft.kind, kind: draft.kind, hue,
    phases, here: phases[0].id, files: [], history: [{ what: 'You created this project', at: now }], people: [], opened: now, changed: now,
  };
  rows.forEach((r, i) => { if (r.first.trim()) p = addCard(p, phases[i].id, makeCard({ type: 'step', title: r.first.trim() })); });
  const first = phases[0].id;
  if (draft.text.trim()) p = addCard(p, first, makeCard({ type: 'note', title: 'Where it started', text: draft.text.trim(), wide: draft.text.length > 220 }));
  for (const url of new Set((draft.text.match(/https?:\/\/[^\s<>"']+/gi) ?? []).map((u) => u.replace(/[.,;)]+$/, '')))) {
    p = addCard(p, first, makeCard({ type: 'link', title: new URL(url).hostname.replace(/^www\./, ''), text: url }));
  }
  for (const f of draft.files) {
    const image = IMAGE_TYPE.test(f.type);
    p = addCard(p, first, makeCard({ type: image ? 'image' : 'file', title: f.name, text: '', ...(f.preview && { preview: f.preview }) }));
    p = { ...p, files: [...p.files, fileRow(f, 'You', now)] };
  }
  const placed = ideas.map((idea) => {
    if (!draft.ideas.includes(idea.id)) return idea;
    const card = ideaCard(idea);
    p = addCard(p, first, card);
    return { ...idea, home: { project: p.id, card: card.id } };
  });
  return { project: p, ideas: placed };
}

/** An idea as a card: its first sentence is the title, and the rest is the text. */
export function ideaCard(idea: Pick<Idea, 'text'>) {
  const [first, ...rest] = idea.text.match(/[^.!?\n]+[.!?]*|\n+/g)?.map((s) => s.trim()).filter(Boolean) ?? [idea.text];
  return first.length <= 80
    ? makeCard({ type: 'idea', title: first.replace(/\.$/, ''), text: rest.join(' ') })
    : makeCard({ type: 'idea', title: shorten(first, 64), text: idea.text });
}
export const wordCount = (text: string) => terms(text).length;
