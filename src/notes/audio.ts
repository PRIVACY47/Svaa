// Pure audio and transcript helpers for the Notetaker.
import type { Meeting, Speaker } from '../lib/types';

export const RATE = 16000; // what the speech model expects

/** Averages samples down to the model's rate. */
export function downsample(input: Float32Array, from: number, to = RATE): Float32Array {
  if (from === to) return input;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / (end - start);
  }
  return out;
}

export interface Segment { at: number; samples: Float32Array }

const FRAME = RATE / 10; // 100ms
const LOUD = 0.006;      // quieter than this counts as silence
const PRE_ROLL = 3;      // frames kept before speech starts, so first sounds are not clipped
const PAUSE = 7;         // frames of silence that end a sentence
const MAX = 200;         // 20s, the longest piece sent at once
const MIN_SPEECH = 3;    // shorter noises are ignored

/**
 * Cuts a running stream into spoken pieces at natural pauses. Silence is never
 * sent to the model, which would otherwise invent words for it.
 */
export class Segmenter {
  private pending = new Float32Array(0);
  private frames: Float32Array[] = [];
  private speech = 0;
  private quiet = 0;
  private count = 0;   // frames seen so far
  private first = 0;   // frame number of frames[0]

  constructor(private readonly emit: (segment: Segment) => void) {}

  push(samples: Float32Array) {
    const joined = new Float32Array(this.pending.length + samples.length);
    joined.set(this.pending);
    joined.set(samples, this.pending.length);
    let offset = 0;
    for (; offset + FRAME <= joined.length; offset += FRAME) this.frame(joined.slice(offset, offset + FRAME));
    this.pending = joined.slice(offset);
  }

  /** Sends whatever is left, for when recording stops. */
  flush() {
    if (this.speech >= MIN_SPEECH) {
      const samples = new Float32Array(this.frames.length * FRAME);
      this.frames.forEach((f, i) => samples.set(f, i * FRAME));
      this.emit({ at: Math.round(this.first / 10), samples });
    }
    this.frames = [];
    this.speech = 0;
    this.quiet = 0;
  }

  private frame(frame: Float32Array) {
    let sum = 0;
    for (const value of frame) sum += value * value;
    const loud = Math.sqrt(sum / frame.length) >= LOUD;
    if (!this.frames.length) this.first = this.count;
    this.count++;
    this.frames.push(frame);
    if (loud) { this.speech++; this.quiet = 0; } else this.quiet++;

    if (!this.speech && this.frames.length > PRE_ROLL) { this.frames.shift(); this.first++; }
    else if (this.speech && (this.quiet >= PAUSE || this.frames.length >= MAX)) this.flush();
  }
}

export interface Piece extends Segment { speaker: Speaker }

/**
 * Takes the next stretch to write down. The model needs about as long for two
 * seconds as for twenty-five, so pieces that queued up from the same speaker go
 * together. Another speaker in between ends the stretch, to keep turns in order.
 */
export function takeBatch(pending: Piece[], limit = 25 * RATE): Piece {
  pending.sort((a, b) => a.at - b.at);
  const parts = [pending.shift()!];
  let length = parts[0].samples.length;
  while (pending[0]?.speaker === parts[0].speaker && length + pending[0].samples.length <= limit) {
    length += pending[0].samples.length;
    parts.push(pending.shift()!);
  }
  const samples = new Float32Array(length);
  let offset = 0;
  for (const part of parts) { samples.set(part.samples, offset); offset += part.samples.length; }
  return { speaker: parts[0].speaker, at: parts[0].at, samples };
}

/** Drops the sound descriptions the model writes for noise, such as "[BLANK_AUDIO]" or "(music)". */
export const cleanText = (text: string) =>
  text.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ').replace(/\s+/g, ' ').trim();

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export const speakerName: Record<Speaker, string> = { me: 'You', others: 'Others' };

export function transcriptText(m: Meeting): string {
  const lines = m.lines.map((l) => `[${clock(l.at)}] ${speakerName[l.speaker]}: ${l.text}`);
  return [m.title, m.date, '', ...(m.notes.trim() ? ['My notes', m.notes.trim(), ''] : []), 'Transcript', ...lines, ''].join('\n');
}
