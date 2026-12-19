import { useInView } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { useMedia } from '../lib/media';
import { scrollToSection, StartActions } from './parts';
import { reach, ThreadInk, useThread } from './thread';

/*
 * The opening: a night of loose thoughts. Half-finished thoughts from one real week drift around the
 * headline like stars. The thread of light draws itself through the ones that belong together,
 * lighting each as it passes, and ends at the project they became, with its next step.
 * By day the night is porcelain and the stars are ink.
 */

type Star = { text: string; x: number; y: number; d: 1 | 2 | 3; side: 'l' | 'r'; on?: number; up?: boolean };

/** Wide screens: the stars frame the headline. Positions are shares of the sky. */
const wideStars: Star[] = [
  { text: 'they hate chasing, not invoicing', x: 0.065, y: 0.3, d: 1, side: 'r', on: 1 },
  { text: 'Rohan: calm, not salesy', x: 0.13, y: 0.5, d: 1, side: 'r', on: 2 },
  { text: 'headline: get paid on time?', x: 0.07, y: 0.7, d: 1, side: 'r', on: 3 },
  { text: 'competitor pricing, saved', x: 0.3, y: 0.86, d: 1, side: 'r', on: 4, up: true },
  { text: 'ask Rohan for two more quotes', x: 0.55, y: 0.92, d: 1, side: 'l', on: 5, up: true },
  { text: 'draft the launch page', x: 0.925, y: 0.75, d: 1, side: 'l', on: 6 },
  { text: '1 AM: a talk in three beats', x: 0.035, y: 0.11, d: 3, side: 'r' },
  { text: 'outline due Friday', x: 0.17, y: 0.18, d: 2, side: 'r' },
  { text: 'a bug, mentioned in passing', x: 0.205, y: 0.635, d: 3, side: 'r' },
  { text: 'LinkedIn: seven founders, one habit', x: 0.12, y: 0.935, d: 2, side: 'r' },
  { text: 'TEDx opener: your week as one line', x: 0.965, y: 0.12, d: 3, side: 'l' },
  { text: 'cap AI credits', x: 0.86, y: 0.27, d: 2, side: 'l' },
  { text: 'show credits left, before anyone runs out', x: 0.985, y: 0.935, d: 2, side: 'l' },
];

/** Narrow screens: the sky sits below the headline, and the thread zigzags down it. */
const bandStars: Star[] = [
  { text: 'they hate chasing, not invoicing', x: 0.06, y: 0.07, d: 1, side: 'r', on: 1, up: true },
  { text: 'Rohan: calm, not salesy', x: 0.94, y: 0.22, d: 1, side: 'l', on: 2 },
  { text: 'headline: get paid on time?', x: 0.08, y: 0.37, d: 1, side: 'r', on: 3 },
  { text: 'competitor pricing, saved', x: 0.92, y: 0.52, d: 1, side: 'l', on: 4 },
  { text: 'two more customer quotes', x: 0.1, y: 0.66, d: 1, side: 'r', on: 5 },
  { text: '1 AM: a talk idea', x: 0.95, y: 0.025, d: 3, side: 'l' },
  { text: 'outline due Friday', x: 0.05, y: 0.2, d: 3, side: 'r' },
  { text: 'cap AI credits', x: 0.95, y: 0.41, d: 3, side: 'l' },
  { text: 'a bug in passing', x: 0.06, y: 0.52, d: 3, side: 'r' },
];

const card = { wide: { x: 0.79, y: 0.48 }, band: { x: 0.5, y: 0.79 } };

/** Faint points of light, the same every visit. */
function useDust(count: number) {
  return useMemo(() => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: count }, () => ({ x: rnd(), y: rnd(), r: rnd(), t: rnd() }));
  }, [count]);
}

const drawAt = 0.9; // seconds before the line starts
const drawFor = 3.2; // seconds the line takes

export function Hero() {
  const level = useMotionLevel();
  const wide = useMedia('(min-width: 1180px)');
  const field = useRef<HTMLDivElement>(null);
  const stars = wide ? wideStars : bandStars;
  const thread = useThread(
    field,
    (_, w, h) => (wide ? [-0.03 * w, 0.17 * h] : [-0.04 * w, -0.03 * h]),
    undefined,
    wide,
  );
  const seen = useInView(field, { once: true, amount: 0.25 });
  const [go, setGo] = useState(false);
  const still = level === 'off';
  const dust = useDust(wide ? 46 : 22);

  useEffect(() => {
    if (!seen || !thread || go) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    return () => cancelAnimationFrame(id);
  }, [seen, thread, go]);

  // Loose thoughts lean away from the pointer, nearer ones more. Caught ones hold still on the thread.
  useEffect(() => {
    const el = field.current;
    if (!el || level !== 'full' || !wide || matchMedia('(pointer: coarse)').matches) return;
    let raf = 0, x = 0, y = 0;
    const move = (e: PointerEvent) => {
      x = (e.clientX / innerWidth) * 2 - 1;
      y = (e.clientY / innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; el.style.setProperty('--px', x.toFixed(3)); el.style.setProperty('--py', y.toFixed(3)); });
    };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [level, wide]);

  // When the line reaches each caught thought, and the project at its end.
  const lit = (n: number) => `${(drawAt + reach(thread?.marks[n] ?? 0) * drawFor).toFixed(2)}s`;
  const end = card[wide ? 'wide' : 'band'];
  const caught = stars.filter((s) => s.on).length;

  return (
    <section className={`hero sky-hero ${wide ? 'is-wide' : 'is-band'}`} aria-labelledby="hero-title">
      <div className="hero-copy">
        <button type="button" className="hero-pill" onClick={() => scrollToSection('private', level)}>
          <span className="hero-pill-new">New</span> Call notes that stay on your laptop <Icon name="arrow" size={14} />
        </button>
        <h1 id="hero-title" className="hero-title">Your thoughts don’t move in straight lines. <em>Your workspace shouldn’t either.</em></h1>
        <p className="hero-sub">Svaa keeps every half-finished thought, connects the ones that belong together, and brings you back to exactly where you left off.</p>
        <div className="hero-actions"><StartActions secondary="tour" /></div>
        <p className="hero-note">Free for your first three projects · No card needed</p>
      </div>

      <div ref={field} className={`night motion-${level} ${go || still ? 'drawn' : ''}`} aria-hidden="true">
        <div className="dust">
          {dust.map((p, i) => (
            <i key={i} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--r': p.r, '--t': p.t } as CSSProperties} />
          ))}
        </div>

        {thread && (
          <svg className="night-thread" viewBox={`0 0 ${thread.w} ${thread.h}`} style={{ '--len': thread.len, '--draw-at': `${drawAt}s`, '--draw-for': `${drawFor}s` } as CSSProperties}>
            <defs><ThreadInk id="sky-ink" w={thread.w} /></defs>
            <path className="thread-glow" d={thread.d} stroke="url(#sky-ink)" />
            <path className="thread-line" d={thread.d} stroke="url(#sky-ink)" />
            {level === 'full' && (
              <circle className="thread-spark" r="3.2">
                <animateMotion dur="9s" begin={`${drawAt + drawFor + 1}s`} repeatCount="indefinite" path={thread.d} />
              </circle>
            )}
          </svg>
        )}

        {stars.map((s, i) => (
          <div key={s.text} className={`star d${s.d} ${s.on ? 'caught' : 'loose'} side-${s.side} ${s.up ? 'up' : ''}`}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, '--i': i, '--lit': s.on ? lit(s.on - 1) : undefined } as CSSProperties}>
            <span className="star-body">
              <span className="star-dot" data-thread={s.on} />
              <span className="star-text">{s.text}</span>
            </span>
          </div>
        ))}

        <div className={`sky-card ${wide ? 'at-side' : 'at-foot'}`} style={{ left: `${end.x * 100}%`, top: `${end.y * 100}%`, '--lit': lit(caught) } as CSSProperties}>
          <span className="star-dot sky-card-node" data-thread={99} />
          <div className="sky-card-body">
            <p className="sky-card-top"><i /> Ledgerly launch <span>Client work</span></p>
            <p className="sky-card-label">Next step</p>
            <p className="sky-card-step">Pick the launch headline</p>
            <ol className="sky-phases">
              <li className="done">Research</li><li className="now">Position</li><li>Create</li><li>Launch</li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
