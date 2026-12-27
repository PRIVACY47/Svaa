// What the recorder is doing. Kept apart from the audio code so the header stays light.
import { create } from 'zustand';
import type { Speaker } from '../lib/types';

export interface State {
  status: 'idle' | 'starting' | 'recording' | 'finishing';
  callId: string | null;
  /** When it started, and how loud the last few seconds were, 0 to 1. */
  since: number;
  levels: number[];
  /** Model download, or null once it is ready. */
  percent: number | null;
  ready: boolean;
  /** Spoken pieces still waiting to be written down. */
  waiting: number;
  sources: Speaker[];
  error: string;
  note: string;
}

export const idle: State = { status: 'idle', callId: null, since: 0, levels: [], percent: null, ready: false, waiting: 0, sources: [], error: '', note: '' };
export const useRecorder = create<State>(() => idle);
