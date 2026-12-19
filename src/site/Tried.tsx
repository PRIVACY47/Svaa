import { useInView, useScroll } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LogoMark } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { curve } from '../lib/curve';

/*
 * "Every system we tried": the About page's story told as one scene. Systems Shivangi writes
 * about in their own posts (planners, dashboards, trackers, second brains, a diary of 200 pages,
 * desktop sticky notes, files that took hours to find) land on a pile and are stamped abandoned.
 * The pile breaks into the pieces each system lost, and one thread connects them into Svaa.
 * On a large screen scroll drives it. On phones and tablets, where people flick past pinned scenes,
 * and with motion off, the same story reads as ordinary text: swipe through the abandoned systems,
 * and the thread draws itself once when the pieces come into view.
 */

type Tone = 'idea' | 'note' | 'decision' | 'file' | 'link' | 'plan';
type System = { name: string; why: string; ui: ReactNode; lost: [tone: Tone, label: string, title: string] };

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const systems: System[] = [
  {
    name: 'A new planner', why: 'Productive for a week.', lost: ['plan', 'Step', 'The next step'],
    ui: <div className="ui-planner">{days.map((d, i) => <span key={i} className={i < 2 ? 'on' : ''}><b>{d}</b>{i < 2 && <><i /><i /><i /></>}</span>)}</div>,
  },
  {
    name: 'The dashboard', why: 'Rebuilt every few months.', lost: ['decision', 'Decision', 'The reason behind it'],
    ui: <div className="ui-dash"><span><small>Focus</small><b>82</b></span><span><small>Streak</small><b>3d</b></span>
      <span className="ui-bars">{[40, 70, 55, 90, 30, 6, 6].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span></div>,
  },
  {
    name: 'The kanban board', why: 'One shape for every project.', lost: ['note', 'Note', 'The client’s brief'],
    ui: <div className="ui-kanban">{([['To do', 4], ['Doing', 3], ['Done', 1]] as const).map(([n, c]) => <span key={n}><small>{n}</small>{Array.from({ length: c }, (_, i) => <i key={i} />)}</span>)}</div>,
  },
  {
    name: 'The tracker sheet', why: 'One more tab to update.', lost: ['plan', 'Date', 'The deadline'],
    ui: <div className="ui-sheet">{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < 4 ? 'h' : i % 4 === 3 ? `s s${i % 3}` : ''} />)}</div>,
  },
  {
    name: 'A very ambitious second brain', why: 'Back to a blank doc in days.', lost: ['idea', 'Idea', 'The idea'],
    ui: <ul className="ui-tree"><li>Areas</li><li>Projects</li><li>Resources</li><li>Archive</li><li className="in">Inbox <em>243</em></li></ul>,
  },
  {
    name: 'The diary', why: 'Ideas lost in 200 pages of notes.', lost: ['note', 'Note', 'The meeting note'],
    ui: <div className="ui-diary"><i /><i /><i /><i /><i /><span>p. 200</span></div>,
  },
  {
    name: 'Desktop sticky notes', why: 'Saved the thought. Did nothing with it.', lost: ['idea', 'Idea', 'The 1 AM thought'],
    ui: <div className="ui-sticky"><span>call R??</span><span>idea!!</span><span>that thing</span></div>,
  },
  {
    name: 'Files on the laptop', why: 'Hours to find again.', lost: ['file', 'File', 'The draft you needed'],
    ui: <ul className="ui-files"><li>plan-final.docx</li><li>plan-final-v2.docx</li><li>plan-FINAL.docx</li><li>notes (3).pdf</li></ul>,
  },
];

// Where each system lands on the pile, and how it is turned.
// A desk covered in them: each one still readable, the newest on top.
const pile = [[-165, -235, -6], [150, -250, 4], [-125, -75, 3], [170, -85, -5], [-170, 95, -4], [125, 85, 6], [-70, 245, 2], [165, 250, -3]];
// Where the lost pieces scatter, in thread order, as fractions of the stage below the header; the last is Svaa.
const wide: [number, number][] = [[0.53, 0.2], [0.565, 0.5], [0.515, 0.8], [0.7, 0.85], [0.73, 0.55], [0.69, 0.25], [0.865, 0.15], [0.9, 0.45], [0.87, 0.77]];
const narrow: [number, number][] = [[0.2, 0.45], [0.5, 0.42], [0.8, 0.46], [0.82, 0.63], [0.5, 0.61], [0.18, 0.64], [0.2, 0.82], [0.5, 0.8], [0.8, 0.83]];
const settle = [-3, 2, -2, 3, -1, 2, -3, 1];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Geo = { h: number; top: number; s: number; fs: number; spread: [number, number]; pile: [number, number]; spots: [number, number][]; marks: number[]; len: number };

const wideQuery = '(min-width: 1000px)';
function useWide() {
  const [wide, setWide] = useState(() => matchMedia(wideQuery).matches);
  useEffect(() => {
    const m = matchMedia(wideQuery);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

export function Tried() {
  const level = useMotionLevel();
  const wide = useWide();
  return level !== 'off' && wide ? <TriedScene /> : <TriedFlow still={level === 'off'} />;
}

const Beats = {
  quote: (
    <figure className="beat">
      <blockquote><p>“For years, I thought I just needed better discipline.”</p></blockquote>
      <figcaption>Shivangi Shrivastava, founder of Svaa</figcaption>
    </figure>
  ),
  systems: <p className="beat">So every few months there was a new system. It felt productive for a week. <em>Then we stopped going back.</em></p>,
  lost: <p className="beat">The tools weren’t the problem. The idea was in one place, the meeting note in another, and <em>the reason behind the task nowhere at all.</em></p>,
  svaa: <p className="beat">So we stopped forcing our minds into one shape, and connected the pieces instead. That became <em>Svaa.</em></p>,
};

function Raw({ system }: { system: System }) {
  return (
    <div className="sys-raw">
      <p className="sys-name">{system.name}</p>
      <div className="sys-ui" aria-hidden="true">{system.ui}</div>
      <p className="sys-why">{system.why}</p>
      <span className="sys-stamp">Abandoned</span>
    </div>
  );
}

// Where the lost pieces sit in the drawing that joins them, as percentages; the last is Svaa.
const joins: [number, number][] = [[17, 12], [50, 7], [83, 14], [84, 48], [50, 44], [16, 50], [18, 86], [50, 84], [82, 87]];

/** The story as ordinary reading, for phones, tablets and motion off. */
function TriedFlow({ still }: { still: boolean }) {
  const desk = useRef<HTMLDivElement>(null);
  const joined = useRef<HTMLDivElement>(null);
  const deskOn = useInView(desk, { once: true, amount: 0.45 }) || still;
  const joinedOn = useInView(joined, { once: true, amount: 0.45 }) || still;
  const path = curve(joins.map(([x, y]) => [x, y * 1.2]));
  return (
    <section className={`section tried-flow ${still ? 'is-still' : ''}`} aria-labelledby="tried-title">
      <h2 id="tried-title" className="s-eyebrow"><span className="mark" aria-hidden="true" />How it started</h2>
      {Beats.quote}
      {Beats.systems}
      <div ref={desk} className={`desk ${deskOn ? 'on' : ''}`} tabIndex={0} role="region" aria-label="Systems we tried">
        <ul>
          {systems.map((x, i) => <li key={x.name} className="sys" style={{ '--i': i } as CSSProperties}><Raw system={x} /></li>)}
        </ul>
      </div>
      <p className="desk-hint" aria-hidden="true">Swipe through them <span>→</span></p>
      {Beats.lost}
      <div ref={joined} className={`joined ${joinedOn ? 'on' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 100 120">
          <defs>
            <linearGradient id="joined-grad" x1="0" x2="1">
              <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
              <stop offset="1" style={{ stopColor: 'var(--thread-b)' }} />
            </linearGradient>
          </defs>
          <path d={path} pathLength={1} className="joined-glow" stroke="url(#joined-grad)" />
          <path d={path} pathLength={1} className="joined-line" stroke="url(#joined-grad)" />
        </svg>
        {systems.map((x, i) => (
          <div key={x.name} className={`chip tone-${x.lost[0]}`} style={{ left: `${joins[i][0]}%`, top: `${joins[i][1]}%`, '--i': i } as CSSProperties}>
            <span className="chip-type"><i />{x.lost[1]}</span>
            <span className="chip-title">{x.lost[2]}</span>
          </div>
        ))}
        <div className="joined-end" style={{ left: `${joins[8][0]}%`, top: `${joins[8][1]}%` }}><LogoMark size={46} /><span>Svaa</span></div>
      </div>
      <p className="sr-only">What those systems lost: {systems.map((x) => x.lost[2].toLowerCase()).join(', ')}. In Svaa they stay connected.</p>
      {Beats.svaa}
    </section>
  );
}

/** The scroll-driven scene, for large screens with motion on. */
function TriedScene() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const line = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const { scrollYProgress: progress } = useScroll({ target: section, offset: ['start start', 'end end'] });

  useEffect(() => {
    let geo: Geo | null = null;
    let frame = 0;

    const layout = () => {
      const st = stage.current;
      if (!st || !line.current) return; // Fonts can settle after the page has been left.
      const w = st.clientWidth, h = st.clientHeight;
      const top = parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.75;
      const H = h - top;
      const isNarrow = matchMedia('(max-width: 999px)').matches;
      const s = isNarrow ? clamp(Math.min(w / 560, H / 1100), 0.56, 0.9) : clamp(Math.min(w / 1440, H / 800), 0.68, 1.05);
      const spots = (isNarrow ? narrow : wide).map(([x, y]) => [x * w, top + y * H] as [number, number]);
      const path = curve(spots);
      line.current!.setAttribute('d', path);
      glow.current!.setAttribute('d', path);
      svg.current!.setAttribute('viewBox', `0 0 ${w} ${h}`);
      // How far along the thread each piece sits, so it lights as the line reaches it.
      const len = line.current!.getTotalLength();
      const samples = Array.from({ length: 241 }, (_, k) => { const pt = line.current!.getPointAtLength((k / 240) * len); return [pt.x, pt.y, (k / 240) * len]; });
      const marks = spots.map(([x, y]) => samples.reduce((best, c) => (Math.hypot(c[0] - x, c[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? c : best))[2] / len);
      for (const el of [line.current!, glow.current!]) el.style.strokeDasharray = `${len}`;
      const [ex, ey] = spots[spots.length - 1];
      end.current!.style.left = `${ex}px`;
      end.current!.style.top = `${ey}px`;
      geo = { h, top, s, fs: isNarrow ? 0.5 : 0.5, spread: isNarrow ? [0.45, 0.42] : [1, 1], pile: [isNarrow ? w / 2 : w * 0.715, top + H * (isNarrow ? 0.63 : 0.52)], spots, marks, len };
    };

    const paint = () => {
      frame = 0;
      if (!geo) return;
      const p = progress.get();
      const st = stage.current!;
      const draw = clamp((p - 0.6) / 0.24);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const [dx, dy, turn] = pile[i];
        const from = i === 0 ? -0.06 : 0.02 + (i - 1) * 0.048;
        const a = clamp((p - from) / 0.055);
        const px = geo!.pile[0] + dx * geo!.s * geo!.spread[0], py = geo!.pile[1] + dy * geo!.s * geo!.spread[1];
        const startY = -el.offsetHeight * geo!.s;
        let x = lerp(px + turn * 12, px, a), y = lerp(startY, py, outBack(a)), r = lerp(turn * 4, turn, a), k = geo!.s;
        const t = inOut(clamp((p - 0.44 - i * 0.01) / 0.12));
        const [sx, sy] = geo!.spots[i];
        x = lerp(x, sx, t); y = lerp(y, sy, t); r = lerp(r, settle[i], t); k = lerp(k, geo!.s * geo!.fs, t);
        el.style.transform = `translate(${(x - el.offsetWidth / 2).toFixed(1)}px, ${(y - el.offsetHeight / 2).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${k.toFixed(3)})`;
        el.style.setProperty('--stamp', smooth(from + 0.06, from + 0.085, p).toFixed(3));
        el.style.setProperty('--lost', smooth(0.3, 0.8, t).toFixed(3));
        el.style.setProperty('--lit', smooth(geo!.marks[i] - 0.03, geo!.marks[i] + 0.01, draw).toFixed(3));
      });
      line.current!.style.strokeDashoffset = `${geo.len * (1 - draw)}`;
      glow.current!.style.strokeDashoffset = `${geo.len * (1 - draw)}`;
      st.style.setProperty('--b1', (1 - smooth(0.15, 0.2, p)).toFixed(3));
      st.style.setProperty('--b2', (smooth(0.16, 0.21, p) * (1 - smooth(0.4, 0.45, p))).toFixed(3));
      st.style.setProperty('--b3', (smooth(0.42, 0.47, p) * (1 - smooth(0.64, 0.69, p))).toFixed(3));
      st.style.setProperty('--b4', smooth(0.66, 0.72, p).toFixed(3));
      st.style.setProperty('--end', smooth(0.82, 0.88, p).toFixed(3));
      st.dataset.phase = p < 0.42 ? 'pile' : p < 0.6 ? 'scatter' : p < 0.86 ? 'thread' : 'end';
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    layout();
    paint();
    const ro = new ResizeObserver(() => { layout(); schedule(); });
    ro.observe(stage.current!);
    const off = progress.on('change', schedule);
    return () => { off(); ro.disconnect(); cancelAnimationFrame(frame); };
  }, [progress]);

  return (
    <section ref={section} className="tried" aria-labelledby="tried-title">
      <div ref={stage} className="tried-stage" data-phase="pile">
        <div className="tried-copy">
          <h2 id="tried-title" className="s-eyebrow"><span className="mark" aria-hidden="true" />How it started</h2>
          <div className="beats">
            {Beats.quote}
            {Beats.systems}
            {Beats.lost}
            {Beats.svaa}
          </div>
        </div>

        <ul className="sr-only">
          {systems.map((x) => <li key={x.name}>{x.name}: {x.why}</li>)}
        </ul>

        <div className="tried-pile" aria-hidden="true">
          {(
            <svg ref={svg} className="tried-thread" preserveAspectRatio="none">
              <defs>
                <linearGradient id="tried-grad" x1="0" x2="1">
                  <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
                  <stop offset="1" style={{ stopColor: 'var(--thread-b)' }} />
                </linearGradient>
              </defs>
              <path ref={glow} className="tried-glow" stroke="url(#tried-grad)" />
              <path ref={line} className="tried-line" stroke="url(#tried-grad)" />
            </svg>
          )}
          {systems.map((x, i) => (
            <div key={x.name} ref={(el) => { cards.current[i] = el; }} className="sys" style={{ zIndex: i + 1 }}>
              <Raw system={x} />
              {(
                <div className={`sys-lost tone-${x.lost[0]}`}>
                  <span className="sys-lost-type"><i />{x.lost[1]}</span>
                  <span className="sys-lost-title">{x.lost[2]}</span>
                </div>
              )}
            </div>
          ))}
          {<div ref={end} className="tried-end"><LogoMark size={60} /><span>Svaa</span></div>}
        </div>
      </div>
    </section>
  );
}
