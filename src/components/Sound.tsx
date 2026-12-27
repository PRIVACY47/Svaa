import type { Call } from '../lib/types';
import { css } from './Parts';

export const keptTone = { decision: 'decision', step: 'plan', idea: 'idea', question: 'link' } as const;

/** A recording as sound. The moments worth keeping stand out in the colour of the note they became. */
export function Sound({ call, bars = 104, className = '' }: { call: Call; bars?: number; className?: string }) {
  if (!call.sound.length) return null;
  return (
    <span className={`sound ${className}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const from = i / bars, to = (i + 1) / bars;
        const level = call.sound[Math.floor(from * call.sound.length)];
        const kept = call.kept.find((k) => { const line = call.lines.find((l) => l.id === k.line); const at = line ? line.at / call.seconds : -1; return at >= from && at < to; });
        return <i key={i} className={kept ? `tone-${keptTone[kept.kind]}` : undefined} style={css({ height: `${Math.round((kept ? Math.max(0.78, level) : level) * 100)}%`, '--x': from })} />;
      })}
    </span>
  );
}
/** The last few seconds of what the microphone hears. */
export const LiveSound = ({ levels, bars = 28 }: { levels: number[]; bars?: number }) => (
  <span className="sound sound-live" aria-hidden="true">
    {Array.from({ length: bars }, (_, i) => <i key={i} style={{ height: `${Math.round(Math.max(0.08, levels[levels.length - bars + i] ?? 0) * 100)}%` }} />)}
  </span>
);
