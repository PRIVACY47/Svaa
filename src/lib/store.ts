import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { buildProject, emptyDraft, ideaCard, type Draft } from './plan';
import { sampleCalls, sampleIdeas, samplePeople, sampleProjects } from './sample';
import { styleDefaults, type Defaults } from './workStyles';
import { addCard, log, makeCard, newPhase, slug, uid } from './work';
import type { Call, Idea, Kept, Person, Project, SpokenLine, WorkStyle } from './types';

export type Theme = 'light' | 'dark';
export type Motion = 'full' | 'calm' | 'off';
export const STORAGE_KEY = 'svaa.v2';
/** Questions to Svaa AI each month on Pro. */
export const QUESTIONS = 1000;

export interface Quiz { index: number; answers: (number | undefined)[]; result: WorkStyle | null }
const emptyQuiz = (): Quiz => ({ index: 0, answers: [], result: null });
const month = () => new Date().toISOString().slice(0, 7);

/** The work itself, which can be undone, exported and imported as one piece. */
export interface Work { projects: Project[]; ideas: Idea[]; calls: Call[]; people: Person[] }

interface State extends Work {
  me: { name: string; role: string };
  style: WorkStyle;
  /** Changes to what the work style sets. They stay when the style changes. */
  own: Partial<Defaults>;
  /** null follows the system setting */
  theme: Theme | null;
  motion: Motion | null;
  text: 'normal' | 'large';
  contrast: 'normal' | 'more';
  /** True once the quiz has been finished or skipped. */
  onboarded: boolean;
  /** True while the example workspace is open. */
  example: boolean;
  quiz: Quiz;
  /** The unfinished new project. Kept while moving around, not across reloads. */
  draft: Draft;
  grid: boolean;
  focus: boolean;
  /** Projects you asked not to be reminded about for now. */
  hushed: string[];
  asked: { month: string; count: number; recent: string[] };
  toast: { id: number; text: string; undo?: () => void } | null;

  set: (change: Partial<Pick<State, 'me' | 'style' | 'own' | 'theme' | 'motion' | 'text' | 'contrast' | 'onboarded' | 'grid' | 'focus' | 'hushed' | 'draft'>>) => void;
  setTheme: (theme: Theme) => void;
  setQuiz: (quiz: Partial<Quiz>) => void;
  /** Remembers the work as it is now. Calling what it returns puts it back. */
  mark: () => () => void;
  /** Changes a project. With `what`, the change is added to its history. */
  change: (id: string, change: (project: Project) => Project, what?: string) => void;
  removeProject: (id: string) => void;
  copyProject: (id: string) => string;
  addProject: (project: Project, people?: Person[]) => string;
  moveProject: (id: string, before: string) => void;
  /** Call only when the draft has a name. */
  createProject: () => string;
  addIdea: (text: string, tag: string, how?: Idea['how']) => string;
  editIdea: (id: string, change: Partial<Idea>) => void;
  removeIdea: (id: string) => void;
  placeIdea: (id: string, projectId: string) => void;
  addCall: (call: Pick<Call, 'language' | 'other' | 'title'>) => string;
  addLine: (callId: string, line: SpokenLine) => void;
  editCall: (id: string, change: Partial<Call>) => void;
  removeCall: (id: string) => void;
  /** Puts notes from a call where they belong: on a project's canvas, or in Ideas. */
  placeKept: (callId: string, keptIds: string[]) => void;
  addPerson: (person: Omit<Person, 'id'>) => string;
  countQuestion: (question: string) => void;
  notify: (text: string, undo?: () => void) => void;
  clearToast: () => void;
  load: (work: Work, example: boolean) => void;
  clearDesk: (style: WorkStyle) => void;
}

/** Saving can fail when the browser is full. Say so once, instead of losing work in silence. */
let told = false;
const safe: StateStorage = {
  getItem: (key) => localStorage.getItem(key),
  removeItem: (key) => localStorage.removeItem(key),
  setItem: (key, value) => {
    try { localStorage.setItem(key, value); told = false; } catch {
      if (told) return;
      told = true;
      setTimeout(() => useStore.getState().notify('This browser is out of space, so new changes aren’t being saved. Remove some pictures or old recordings, or save a copy in Settings.'));
    }
  },
};

export const sampleWork = (): Work => ({ projects: sampleProjects(), ideas: sampleIdeas(), calls: sampleCalls(), people: samplePeople() });
const keptKinds = { decision: 'decision', step: 'step', idea: 'idea', question: 'question' } as const;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...sampleWork(),
      me: { name: 'Samira Khan', role: 'Openslot and Mossgate' },
      style: 'lightning',
      own: {},
      theme: null,
      motion: null,
      text: 'normal',
      contrast: 'normal',
      onboarded: false,
      example: true,
      quiz: emptyQuiz(),
      draft: emptyDraft(),
      grid: true,
      focus: false,
      hushed: [],
      asked: { month: month(), count: 0, recent: [] },
      toast: null,

      set: (change) => set(change),
      setTheme: (theme) => set({ theme }),
      setQuiz: (quiz) => set((s) => ({ quiz: { ...s.quiz, ...quiz } })),
      mark: () => {
        const { projects, ideas, calls, people } = get();
        return () => set({ projects, ideas, calls, people });
      },

      change: (id, change, what) => set((s) => ({ projects: s.projects.map((p) => (p.id === id ? (what ? log(change(p), what) : change(p)) : p)) })),
      removeProject: (id) => set((s) => ({
        projects: s.projects.filter((p) => p.id !== id),
        ideas: s.ideas.map((i) => (i.home?.project === id ? { ...i, home: undefined } : i)),
        calls: s.calls.map((c) => ({ ...c, project: c.project === id ? null : c.project, kept: c.kept.map((k) => (k.project === id ? { ...k, project: null, placed: undefined } : k)) })),
      })),
      copyProject: (id) => {
        const p = get().projects.find((x) => x.id === id)!;
        return get().addProject({ ...structuredClone(p), name: `${p.name} (copy)`, note: undefined, history: [] });
      },
      addProject: (project, people = []) => {
        const now = Date.now();
        let id = slug(project.name);
        while (get().projects.some((p) => p.id === id)) id = `${slug(project.name)}-${uid().slice(0, 4)}`;
        set((s) => ({
          projects: [{ ...project, id, parked: false, opened: now, changed: now, history: [{ what: 'You made this copy', at: now }, ...project.history] }, ...s.projects],
          people: [...s.people, ...people.filter((p) => !s.people.some((x) => x.id === p.id))],
        }));
        return id;
      },
      moveProject: (id, before) => set((s) => {
        const moving = s.projects.find((p) => p.id === id);
        if (!moving || id === before) return s;
        const rest = s.projects.filter((p) => p.id !== id);
        const at = rest.findIndex((p) => p.id === before);
        return { projects: at < 0 ? [...rest, moving] : [...rest.slice(0, at), moving, ...rest.slice(at)] };
      }),
      createProject: () => {
        const { draft, ideas, projects } = get();
        const made = buildProject(draft, ideas, projects);
        set({ projects: [made.project, ...projects], ideas: made.ideas, draft: emptyDraft() });
        return made.project.id;
      },

      addIdea: (text, tag, how = 'typed') => {
        const id = uid();
        set((s) => ({ ideas: [{ id, text: text.trim(), tag, at: Date.now(), how }, ...s.ideas] }));
        return id;
      },
      editIdea: (id, change) => set((s) => ({ ideas: s.ideas.map((i) => (i.id === id ? { ...i, ...change } : i)) })),
      removeIdea: (id) => set((s) => ({ ideas: s.ideas.filter((i) => i.id !== id) })),
      placeIdea: (id, projectId) => {
        const idea = get().ideas.find((i) => i.id === id);
        if (!idea) return;
        const card = ideaCard(idea);
        get().change(projectId, (p) => addCard(p, p.here, card), 'You added an idea');
        get().editIdea(id, { home: { project: projectId, card: card.id } });
      },

      addCall: ({ language, other, title }) => {
        const id = uid();
        set((s) => ({ calls: [{ id, title, at: Date.now(), seconds: 0, language, other, lines: [], notes: '', kept: [], sound: [], project: null }, ...s.calls] }));
        return id;
      },
      addLine: (callId, line) => set((s) => ({ calls: s.calls.map((c) => (c.id === callId ? { ...c, lines: [...c.lines, line].sort((a, b) => a.at - b.at) } : c)) })),
      editCall: (id, change) => set((s) => ({ calls: s.calls.map((c) => (c.id === id ? { ...c, ...change } : c)) })),
      removeCall: (id) => set((s) => ({ calls: s.calls.filter((c) => c.id !== id) })),
      placeKept: (callId, keptIds) => {
        const call = get().calls.find((c) => c.id === callId);
        if (!call) return;
        const placed = new Map<string, Kept['placed']>();
        const made = call.kept.filter((k) => keptIds.includes(k.id) && !k.placed);
        for (const projectId of new Set(made.map((k) => k.project))) {
          const own = made.filter((k) => k.project === projectId);
          if (!projectId) { own.forEach((k) => placed.set(k.id, { project: null, card: get().addIdea(k.title, 'Loose idea', 'call') })); continue; }
          const cards = own.map((k) => ({ k, card: makeCard({ type: keptKinds[k.kind], title: k.title, from: { call: callId, line: k.line }, ...(k.by && { by: k.by }), ...(k.who && { who: k.who }) }) }));
          get().change(projectId, (p) => cards.reduce((now, { card }) => addCard(now, now.here, card), p), `You added ${own.length} ${own.length === 1 ? 'note' : 'notes'} from “${call.title}”`);
          cards.forEach(({ k, card }) => placed.set(k.id, { project: projectId, card: card.id }));
        }
        get().editCall(callId, { kept: get().calls.find((c) => c.id === callId)!.kept.map((k) => (placed.has(k.id) ? { ...k, placed: placed.get(k.id) } : k)) });
      },
      addPerson: (person) => {
        let id = slug(person.name);
        while (get().people.some((p) => p.id === id)) id = `${slug(person.name)}-${uid().slice(0, 4)}`;
        set((s) => ({ people: [...s.people, { ...person, id }] }));
        return id;
      },

      countQuestion: (question) => set((s) => ({
        asked: { month: month(), count: (s.asked.month === month() ? s.asked.count : 0) + 1, recent: [question, ...s.asked.recent.filter((q) => q !== question)].slice(0, 8) },
      })),
      notify: (text, undo) => set({ toast: { id: Date.now() + Math.random(), text, undo } }),
      clearToast: () => set({ toast: null }),
      load: (work, example) => set({ ...work, example, hushed: [], draft: emptyDraft() }),
      clearDesk: (style) => {
        const now = Date.now();
        // The gentle organizer starts with one ready-made place, so nothing has to be set up first.
        const start: Project[] = style !== 'organizer' ? [] : [{
          id: 'capture-everything', name: 'Capture everything', company: 'Yours', kind: 'Personal', hue: 'aqua', about: 'Put anything in here. Sorting can wait.', here: 'capture', files: [], people: [], opened: now, changed: now,
          history: [{ what: 'Svaa made this to start you off', at: now }],
          phases: [{ ...newPhase('Capture'), id: 'capture' }, { ...newPhase('Organise'), id: 'organise' }],
        }];
        set({ projects: start, ideas: [], calls: [], people: [], example: false, hushed: [], draft: emptyDraft() });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => safe),
      partialize: ({ toast: _toast, draft: _draft, ...s }) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as unknown as State,
      // Version 1 held the old example world. Its comfort settings carry over, and a copy of the rest is kept.
      migrate: (old, version) => {
        if (version >= 2) return old as State;
        const was = (old ?? {}) as { theme?: Theme; motion?: Motion; onboarded?: boolean; mode?: WorkStyle; canvasGrid?: boolean; projects?: unknown };
        if (was.projects) try { localStorage.setItem('svaa.v1.copy', JSON.stringify(old)); } catch { /* No room for a copy. */ }
        return { ...(was.theme && { theme: was.theme }), ...(was.motion && { motion: was.motion }), ...(was.onboarded && { onboarded: true }), ...(was.mode && { style: was.mode }), ...(was.canvasGrid !== undefined && { grid: was.canvasGrid }) } as unknown as State;
      },
    },
  ),
);

/** What the work style sets, with the person's own changes on top. */
export const useDefaults = (): Defaults => {
  const style = useStore((s) => s.style), own = useStore((s) => s.own);
  return { ...styleDefaults[style], ...own };
};
export const useProject = (id?: string) => useStore((s) => s.projects.find((p) => p.id === id));
export const personName = (people: Person[], id?: string) => people.find((p) => p.id === id)?.name.split(' ')[0] ?? '';
