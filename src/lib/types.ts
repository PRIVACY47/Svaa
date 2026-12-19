export type WorkStyle = 'lightning' | 'deep' | 'branching' | 'visual' | 'organizer';

export interface Card {
  id: string;
  type: string;
  title: string;
  content: string;
  x: number;
  y: number;
  ticks?: Record<number, boolean>;
  preview?: string;
}
export interface Stage { name: string; state: string }
export interface SubStep { name: string; done: boolean }
/** A step can be split into smaller sub-steps. They are optional. */
export interface Step { name: string; stage: string; done: boolean; quickWin?: boolean; subs?: SubStep[] }
export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  color: string;
  symbol: string;
  status: string;
  updated: string;
  summary: string;
  next: string;
  stages: Stage[];
  steps: Step[];
  nodes: Record<string, Card[]>;
  files: string[][];
  activity: string[][];
  lastStage?: number;
  relationships?: Record<string, string[][]>;
  drawings?: Record<string, number[][][]>;
}
export interface Thought {
  id: string;
  text: string;
  tag: string;
  date: string;
  moved: boolean;
  project?: string;
  card?: string;
}
export type Speaker = 'me' | 'others';
export interface Line { id: string; speaker: Speaker; /** seconds from the start */ at: number; text: string }
export interface Meeting {
  id: string;
  title: string;
  date: string;
  language: string;
  lines: Line[];
  notes: string;
}
export interface SourceRef {
  project: string;
  tab: 'canvas' | 'library' | 'steps';
  index?: number;
  id?: string;
  label: string;
  name?: string;
}
