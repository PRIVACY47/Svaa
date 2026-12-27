import { describe, expect, it } from 'vitest';
import { cleanText, clock, downsample, RATE, Segmenter, takeBatch, callText, type Piece, type Segment } from '../../src/notes/audio';

const sound = (seconds: number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => 0.2 * Math.sin(i / 5));
const silence = (seconds: number) => new Float32Array(Math.round(seconds * RATE));

function run(...parts: Float32Array[]) {
  const out: Segment[] = [];
  const segmenter = new Segmenter((s) => out.push(s));
  // Fed in small uneven blocks, as the browser delivers it.
  for (const part of parts) for (let i = 0; i < part.length; i += 1365) segmenter.push(part.slice(i, i + 1365));
  segmenter.flush();
  return out;
}
const seconds = (s: Segment) => s.samples.length / RATE;

describe('cutting speech into pieces', () => {
  it('sends nothing for silence or a brief click', () => {
    expect(run(silence(30))).toEqual([]);
    expect(run(silence(1), sound(0.1), silence(3))).toEqual([]);
  });

  it('cuts at pauses and records when each piece began', () => {
    const out = run(silence(5), sound(2), silence(2), sound(1), silence(2));
    expect(out).toHaveLength(2);
    expect(out[0].at).toBe(5);
    expect(out[1].at).toBe(9);
    expect(seconds(out[0])).toBeLessThan(3.2);
  });

  it('never sends more than 20 seconds at once', () => {
    const out = run(sound(45));
    expect(out).toHaveLength(3);
    expect(Math.max(...out.map(seconds))).toBeLessThanOrEqual(20);
  });

  it('keeps the last words when recording stops', () => {
    expect(run(sound(1))).toHaveLength(1);
  });
});

describe('catching up when the model falls behind', () => {
  const piece = (speaker: 'me' | 'others', at: number, length: number): Piece => ({ speaker, at, samples: sound(length) });

  it('writes down queued pieces from one speaker together, keeping turns in order', () => {
    const pending = [piece('me', 9, 2), piece('me', 1, 3), piece('others', 12, 2), piece('me', 15, 2)];
    const first = takeBatch(pending);
    expect([first.speaker, first.at, seconds(first)]).toEqual(['me', 1, 5]);
    expect(takeBatch(pending).speaker).toBe('others');
    expect(takeBatch(pending).at).toBe(15);
    expect(pending).toEqual([]);
  });

  it('never goes past 25 seconds', () => {
    const pending = [piece('me', 0, 15), piece('me', 15, 15)];
    expect(seconds(takeBatch(pending))).toBe(15);
    expect(pending).toHaveLength(1);
  });
});

describe('transcript helpers', () => {
  it('lowers the sample rate', () => {
    expect(downsample(new Float32Array(48000).fill(0.5), 48000)).toHaveLength(RATE);
    expect(downsample(new Float32Array([0, 1, 0, 1]), 32000)).toEqual(new Float32Array([0.5, 0.5]));
  });

  it('removes noise descriptions but keeps words in any script', () => {
    expect(cleanText(' [BLANK_AUDIO] ')).toBe('');
    expect(cleanText('(music) ♪')).toBe('');
    expect(cleanText('నమస్కారం  everyone [cough]')).toBe('నమస్కారం everyone');
  });

  it('writes a readable file', () => {
    expect(clock(65)).toBe('1:05');
    const text = callText({ id: 'm', title: 'Weekly', at: Date.now(), seconds: 65, language: 'en', other: 'Meera', notes: 'Ship it', sound: [], project: null,
      kept: [{ id: 'k', line: 'b', kind: 'decision', title: 'Go with blue', project: null }],
      lines: [{ id: 'a', speaker: 'me', at: 0, text: 'Hello' }, { id: 'b', speaker: 'others', at: 4, text: 'Hi' }] });
    expect(text).toContain('Ship it');
    expect(text).toContain('Go with blue');
    expect(text).toContain('Meera');
    expect(text).toContain('[0:00] You: Hello\n[0:04] Meera: Hi');
  });
});
