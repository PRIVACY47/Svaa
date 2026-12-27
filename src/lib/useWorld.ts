import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { ask, type Answer, type World } from './ask';
import { useStore } from './store';
import { uid } from './work';

/** The work itself, for anything that reads all of it. */
export const useWorld = (): World => useStore(useShallow((s) => ({ projects: s.projects, ideas: s.ideas, calls: s.calls, people: s.people })));

export interface Turn { id: string; q: string; answer: Answer; done?: boolean }
interface Asking { turns: Record<string, Turn[]>; panel: boolean; setPanel: (open: boolean) => void; send: (q: string, scope?: string) => void; settle: (scope: string, id: string) => void; clear: (scope: string) => void }

/** What has been asked, for the whole workspace ('') and for each project. Kept while the app is open. */
export const useAsking = create<Asking>((set) => ({
  turns: {},
  panel: false,
  setPanel: (panel) => set({ panel }),
  send: (q, scope = '') => {
    const { projects, ideas, calls, people, countQuestion } = useStore.getState();
    countQuestion(q.trim());
    const turn = { id: uid(), q: q.trim(), answer: ask(q, { projects, ideas, calls, people }, scope || undefined) };
    set((s) => ({ turns: { ...s.turns, [scope]: [...(s.turns[scope] ?? []), turn] }, ...(scope && { panel: true }) }));
  },
  settle: (scope, id) => set((s) => ({ turns: { ...s.turns, [scope]: s.turns[scope].map((t) => (t.id === id ? { ...t, done: true } : t)) } })),
  clear: (scope) => set((s) => ({ turns: { ...s.turns, [scope]: [] } })),
}));
