// What the recorder is doing. Kept apart from the audio code so the header stays light.
import { create } from 'zustand';
import type { Speaker } from '../lib/types';

export interface State {
  status: 'idle' | 'starting' | 'recording' | 'finishing';
  meetingId: string | null;
  /** Model download, or null once it is ready. */
  percent: number | null;
  ready: boolean;
  /** Spoken pieces still waiting to be written down. */
  waiting: number;
  sources: Speaker[];
  error: string;
  note: string;
}

export const idle: State = { status: 'idle', meetingId: null, percent: null, ready: false, waiting: 0, sources: [], error: '', note: '' };
export const useRecorder = create<State>(() => idle);
