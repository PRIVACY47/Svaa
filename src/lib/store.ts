import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildProject, emptyDraft, linkIdea, type ProjectDraft } from './build';
import { seedProjects, seedThoughts } from './seed';
import type { Line, Meeting, Project, Thought, WorkStyle } from './types';

export type Theme = 'light' | 'dark';
export type Motion = 'full' | 'calm' | 'off';
export const STORAGE_KEY = 'svaa.v2';

export interface Quiz { index: number; answers: (number | undefined)[]; result: WorkStyle | null }
const emptyQuiz = (): Quiz => ({ index: 0, answers: [], result: null });

interface State {
  projects: Project[];
  thoughts: Thought[];
  mode: WorkStyle;
  /** null follows the system setting */
  theme: Theme | null;
  motion: Motion | null;
  /** True once the quiz has been finished or skipped. */
  onboarded: boolean;
  lastProject: string;
  quiz: Quiz;
  /** The unfinished new project. Kept while moving around, not across reloads. */
  draft: ProjectDraft;
  canvasGrid: boolean;
  /** Notetaker transcripts, newest first. */
  meetings: Meeting[];
  addMeeting: (language: string) => string;
  addLine: (meetingId: string, line: Line) => void;
  updateMeeting: (id: string, change: Partial<Pick<Meeting, 'title' | 'notes'>>) => void;
  removeMeeting: (id: string) => void;
  removeEmptyMeeting: (id: string) => void;
  restoreMeeting: (meeting: Meeting) => void;
  toast: { id: number; text: string; undo?: () => void } | null;
  setCanvasGrid: (on: boolean) => void;
  updateProject: (id: string, change: (project: Project) => Project) => void;
  setDraft: (draft: Partial<ProjectDraft> | ProjectDraft) => void;
  createProject: () => string;
  setTheme: (theme: Theme) => void;
  setMotion: (motion: Motion) => void;
  setMode: (mode: WorkStyle) => void;
  setQuiz: (quiz: Partial<Quiz>) => void;
  restartQuiz: () => void;
  finishOnboarding: () => void;
  openProject: (id: string, stage: number) => void;
  placeIdea: (thoughtId: string, projectId: string, stage: number) => void;
  addThought: (text: string, tag: string) => void;
  notify: (text: string, undo?: () => void) => void;
  clearToast: () => void;
  resetDemo: () => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      projects: seedProjects(),
      thoughts: seedThoughts(),
      mode: 'lightning',
      theme: null,
      motion: null,
      onboarded: false,
      lastProject: 'ledgerly',
      quiz: emptyQuiz(),
      draft: emptyDraft(),
      canvasGrid: true,
      meetings: [],
      toast: null,
      addMeeting: (language) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const date = now.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
        set((s) => ({ meetings: [{ id, title: `Notes, ${date}`, date, language, lines: [], notes: '' }, ...s.meetings] }));
        return id;
      },
      addLine: (meetingId, line) =>
        set((s) => ({ meetings: s.meetings.map((m) => (m.id === meetingId ? { ...m, lines: [...m.lines, line] } : m)) })),
      updateMeeting: (id, change) => set((s) => ({ meetings: s.meetings.map((m) => (m.id === id ? { ...m, ...change } : m)) })),
      removeMeeting: (id) => set((s) => ({ meetings: s.meetings.filter((m) => m.id !== id) })),
      removeEmptyMeeting: (id) => set((s) => ({ meetings: s.meetings.filter((m) => m.id !== id || m.lines.length > 0 || m.notes.trim() !== '') })),
      restoreMeeting: (meeting) => set((s) => ({ meetings: [meeting, ...s.meetings.filter((m) => m.id !== meeting.id)] })),
      setCanvasGrid: (canvasGrid) => set({ canvasGrid }),
      updateProject: (id, change) => set((s) => ({ projects: s.projects.map((p) => (p.id === id ? change(p) : p)) })),
      setDraft: (draft) => set((s) => ({ draft: { ...s.draft, ...draft } })),
      /** Call only after planError(draft) returns null. */
      createProject: () => {
        let id = '';
        set((s) => {
          const result = buildProject(s.draft, s.thoughts, s.projects.map((p) => p.id), () => crypto.randomUUID().slice(0, 8));
          id = result.project.id;
          return { projects: [result.project, ...s.projects], thoughts: result.thoughts, lastProject: id, draft: emptyDraft() };
        });
        return id;
      },
      setTheme: (theme) => set({ theme }),
      setMotion: (motion) => set({ motion }),
      setMode: (mode) => set({ mode }),
      setQuiz: (quiz) => set((s) => ({ quiz: { ...s.quiz, ...quiz } })),
      restartQuiz: () => set({ quiz: emptyQuiz() }),
      finishOnboarding: () => set({ onboarded: true }),
      openProject: (id, stage) =>
        set((s) => ({
          lastProject: id,
          projects: s.projects.map((p) => (p.id === id ? { ...p, lastStage: Math.max(0, stage) } : p)),
        })),
      placeIdea: (thoughtId, projectId, stage) =>
        set((s) => {
          const thought = s.thoughts.find((t) => t.id === thoughtId);
          const project = s.projects.find((p) => p.id === projectId);
          if (!thought || !project) return s;
          const linked = linkIdea(thought, projectId, project.nodes[stage] ?? [], () => crypto.randomUUID());
          const activity = [`You added an idea to ${project.stages[stage].name}`, 'Just now'];
          return {
            lastProject: projectId,
            thoughts: s.thoughts.map((t) => (t.id === thoughtId ? linked.thought : t)),
            projects: s.projects.map((p) =>
              p.id === projectId
                ? { ...p, lastStage: stage, nodes: { ...p.nodes, [stage]: linked.cards }, activity: [activity, ...p.activity] }
                : p),
          };
        }),
      addThought: (text, tag) =>
        set((s) => ({ thoughts: [{ id: crypto.randomUUID(), text, tag, date: 'Just now', moved: false }, ...s.thoughts] })),
      notify: (text, undo) => set({ toast: { id: Date.now(), text, undo } }),
      clearToast: () => set({ toast: null }),
      // Appearance choices are kept; only the sample work is restored.
      resetDemo: () => set({ projects: seedProjects(), thoughts: seedThoughts(), mode: 'lightning', lastProject: 'ledgerly', quiz: emptyQuiz(), draft: emptyDraft(), meetings: [] }),
    }),
    {
      name: STORAGE_KEY,
      // Version 1 replaced the demo projects with realistic ones; older saves start from the new demo.
      version: 1,
      migrate: (saved, version) => (version < 1 ? { ...(saved as object), projects: seedProjects(), thoughts: seedThoughts(), lastProject: 'ledgerly' } : saved) as State,
      partialize: ({ projects, thoughts, mode, theme, motion, onboarded, lastProject, canvasGrid, meetings }) =>
        ({ projects, thoughts, mode, theme, motion, onboarded, lastProject, canvasGrid, meetings }),
    },
  ),
);
