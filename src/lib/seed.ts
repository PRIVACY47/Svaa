import data from '../data/seed.json';
import type { WorkStyle } from './types';

export interface Archetype { name: string; symbol: string; line: string }
/** [prompt, answers, style each answer points to] */
export type Question = [string, string[], WorkStyle[]];

export const archetypes = data.archetypes as Record<WorkStyle, Archetype>;
export const questions = data.questions as unknown as Question[];
export const styleIds = Object.keys(archetypes) as WorkStyle[];
