// What the page and the transcription worker say to each other.
export type Quality = 'fast' | 'accurate';

export const models: Record<Quality, { id: string; label: string; size: string }> = {
  fast: { id: 'onnx-community/whisper-base', label: 'Faster', size: 'about 80 MB' },
  accurate: { id: 'onnx-community/whisper-small', label: 'More accurate', size: 'about 250 MB' },
};

export type ToWorker =
  | { type: 'load'; model: string }
  | { type: 'transcribe'; id: number; audio: Float32Array; language: string };

export type FromWorker =
  | { type: 'progress'; percent: number }
  | { type: 'ready' }
  | { type: 'result'; id: number; text: string }
  | { type: 'failed'; id?: number; message: string };
