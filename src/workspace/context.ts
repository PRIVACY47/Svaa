import { createContext, useContext } from 'react';
import type { Card, Project } from '../lib/types';

export interface Workspace {
  project: Project;
  stage: number;
  highlight: string | null;
  editCard: (card: Card) => void;
  editPlan: () => void;
  toggleStep: (index: number) => void;
  toggleTick: (card: Card, line: number) => void;
}

export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(WorkspaceContext)!;

/** A name the View Transitions API accepts, so a card can morph between views. */
export const morphName = (id: string) => `card-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

export const cardLabels: Record<string, string> = {
  plan: 'Phase plan', decision: 'Decision', note: 'Note', idea: 'Idea', list: 'Checklist',
  link: 'Link', file: 'Reference', specimen: 'Brand study', image: 'Image',
};
