import data from '../data/seed.json';
import type { Project, Thought, WorkStyle } from './types';

export interface Archetype { name: string; symbol: string; line: string; defaults: string[] }
/** [prompt, answers, style each answer points to] */
export type Question = [string, string[], WorkStyle[]];

export const archetypes = data.archetypes as Record<WorkStyle, Archetype>;
export const questions = data.questions as unknown as Question[];
export const seedProjects = (): Project[] => structuredClone(data.projects) as unknown as Project[];
export const seedThoughts = (): Thought[] => structuredClone(data.thoughts) as Thought[];
