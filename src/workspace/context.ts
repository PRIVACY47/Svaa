import { createContext, useContext } from 'react';
import type { Card, Project, SourceRef } from '../lib/types';

export interface Workspace {
  project: Project;
  stage: number;
  highlight: string | null;
  editCard: (card: Card) => void;
  editPlan: () => void;
  toggleStep: (index: number) => void;
  addStep: (name: string) => void;
  addSub: (index: number, name: string) => void;
  toggleSub: (index: number, sub: number) => void;
  removeSub: (index: number, sub: number) => void;
  toggleTick: (card: Card, line: number) => void;
  /** Opens Svaa AI with this question. */
  ask: (question: string) => void;
  /** Goes to a card, step or file, wherever it is. */
  goTo: (ref: SourceRef) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(WorkspaceContext)!;

/** A name the View Transitions API accepts, so a card can morph between views. */
export const morphName = (id: string) => `card-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

export const cardLabels: Record<string, string> = {
  plan: 'Next steps', decision: 'Decision', note: 'Note', idea: 'Idea', list: 'Checklist',
  link: 'Link', file: 'Reference', specimen: 'Brand study', image: 'Image',
};

/** Which colour family a card type uses (see --tint-* in index.css). */
export const cardTone = (type: string) =>
  ({ idea: 'idea', decision: 'decision', list: 'list', plan: 'plan', link: 'link', file: 'file', image: 'file', specimen: 'file' })[type] ?? 'note';
