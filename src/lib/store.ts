import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildProject, emptyDraft, linkIdea, type ProjectDraft } from './build';
import { seedProjects, seedThoughts } from './seed';
import type { Project, Thought, WorkStyle } from './types';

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
      lastProject: 'aster',
      quiz: emptyQuiz(),
      draft: emptyDraft(),
      canvasGrid: true,
      toast: null,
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
      resetDemo: () => set({ projects: seedProjects(), thoughts: seedThoughts(), mode: 'lightning', lastProject: 'aster', quiz: emptyQuiz(), draft: emptyDraft() }),
    }),
    {
      name: STORAGE_KEY,
      partialize: ({ projects, thoughts, mode, theme, motion, onboarded, lastProject, canvasGrid }) =>
        ({ projects, thoughts, mode, theme, motion, onboarded, lastProject, canvasGrid }),
    },
  ),
);
