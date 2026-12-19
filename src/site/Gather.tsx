import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useScroll } from 'motion/react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { StartActions } from './parts';
import { Card, lanes, pieces } from './week';
import '../styles/gather.css';

/*
 * Home's opening, and the only part of the site tied to the scroll. Nine pieces of one ordinary week
 * float around the promise, each looking like what it really was: a client's message, a voice note, a
 * thought at 1:17 AM. As you scroll, each piece turns into a Svaa card and settles into the project
 * it belongs to, and every project shows its next step.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Geo = { w: number; h: number; narrow: boolean; fit: number; sw: number; sh: number; top: number; bottom: number; slots: { x: number; y: number }[] };

export function Gather() {
  const level = useMotionLevel();
  const still = level === 'off';
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const endInner = useRef<HTMLDivElement>(null);
  const frags = useRef<(HTMLDivElement | null)[]>([]);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const { scrollYProgress: progress } = useScroll({ target: section, offset: ['start start', 'end end'] });

  useEffect(() => {
    const stageEl = stage.current;
    const copyEl = copy.current;
    const endEl = end.current;
    const inner = endInner.current;
    if (still || !stageEl || !copyEl || !endEl || !inner) return;
    const live = level === 'full';
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let geo: Geo | null = null;

    // The sorted board is scaled down, if it must be, to fit a short screen.
    const measure = () => {
      const first = slots.current[0];
      if (!first) return; // the fonts can finish loading after the visitor has left
      inner.style.scale = '1';
      const room = endEl.clientHeight - parseFloat(getComputedStyle(endEl).paddingTop) - parseFloat(getComputedStyle(endEl).paddingBottom);
      const fit = Math.min(1, room / inner.offsetHeight);
      inner.style.scale = fit.toFixed(3);
      const box = stageEl.getBoundingClientRect();
      const words = [...copyEl.children].filter((n) => (n as HTMLElement).offsetHeight) as HTMLElement[];
      const last = words[words.length - 1];
      geo = {
        w: box.width, h: box.height, narrow: matchMedia('(max-width: 999px)').matches, fit, sw: first.offsetWidth, sh: first.offsetHeight,
        top: copyEl.offsetTop + words[0].offsetTop, bottom: copyEl.offsetTop + last.offsetTop + last.offsetHeight,
        slots: slots.current.map((el) => { const r = el!.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }; }),
      };
      for (const f of frags.current) if (f) { f.style.width = `${geo.sw}px`; f.style.height = `${geo.sh}px`; }
      paint();
    };

    const paint = () => {
      if (!geo) return;
      const p = progress.get();
      const now = performance.now() / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      pieces.forEach((piece, i) => {
        const el = frags.current[i];
        const slot = geo!.slots[i];
        if (!el || !slot) return;
        const away = geo!.narrow && !piece.narrow;
        const [fx, fy, depth, turn] = away ? [piece.wide[0], 1.12, piece.wide[2], piece.wide[3]] : geo!.narrow ? piece.narrow! : piece.wide;
        const s0 = (0.8 + depth * 0.2) * (geo!.narrow ? 0.76 : clamp(geo!.w / 1440, 0.84, 1));
        // On a phone the pieces keep to the space above and below the words, or stay out of sight if there is none.
        let home = fy * geo!.h;
        let hidden = away;
        if (geo!.narrow && !away) {
          const half = (el.firstElementChild as HTMLElement).offsetHeight * s0 * 0.5 + 9;
          home = fy < 0.5 ? Math.min(home, geo!.top - half) : Math.max(home, geo!.bottom + half);
          hidden = home < copyEl.offsetTop + half * 0.7 || home > geo!.h - half * 0.4;
        }
        // The first card of every project lands, then the second, then the third.
        const order = (i % 3) * 3 + Math.floor(i / 3);
        const t = inOut(clamp((p - 0.08 - order * 0.022) / 0.4));
        const sway = live ? 1 - t : 0;
        const ax = fx * geo!.w + (Math.sin(now * 0.45 + i * 1.7) * 7 + pointer.x * 24 * depth) * sway;
        const ay = home + (Math.cos(now * 0.38 + i * 2.3) * 9 + pointer.y * 16 * depth) * sway;
        const x = lerp(ax, slot.x, t);
        const y = lerp(ay, slot.y, t) - Math.sin(Math.PI * t) * geo!.h * 0.05;
        const s = lerp(s0, geo!.fit, t);
        el.style.transform = `translate3d(${(x - geo!.sw / 2).toFixed(1)}px, ${(y - geo!.sh / 2).toFixed(1)}px, 0) rotate(${lerp(turn, 0, t).toFixed(2)}deg) scale(${s.toFixed(3)})`;
        el.style.setProperty('--card', smooth(0.45, 0.85, t).toFixed(3));
        el.style.opacity = (hidden ? smooth(0.05, 0.5, t) : lerp(0.5 + depth * 0.5, 1, smooth(0, 0.6, t))).toFixed(3);
      });
      const st = stageEl.style;
      st.setProperty('--copy', (1 - smooth(0.015, 0.14, p)).toFixed(3));
      st.setProperty('--board', smooth(0.38, 0.64, p).toFixed(3));
      st.setProperty('--caption', smooth(0.56, 0.74, p).toFixed(3));
      st.setProperty('--next', smooth(0.72, 0.86, p).toFixed(3));
      stageEl.dataset.phase = p < 0.3 ? 'start' : 'end';
    };

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(stageEl);
    document.fonts?.ready.then(measure);

    // In full motion the pieces drift and lean away from the pointer, so the scene runs every
    // frame while it is on screen. Otherwise it only moves when you scroll.
    let raf = 0;
    let onScreen = true;
    const loop = () => { paint(); raf = requestAnimationFrame(loop); };
    const run = () => { cancelAnimationFrame(raf); if (live && onScreen && !document.hidden) raf = requestAnimationFrame(loop); };
    const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (!onScreen) paint(); run(); });
    seen.observe(section.current!);
    const move = (e: PointerEvent) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; };
    const fine = matchMedia('(pointer: fine)').matches;
    if (live && fine) addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', run);
    const stop = live ? () => {} : progress.on('change', paint);
    run();
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', run);
      stop();
    };
  }, [still, level, progress]);

  // A keyboard visit scrolls the scene to the part that holds the focused link.
  const reveal = (to: number) => {
    const el = section.current;
    if (still || !el || Math.abs(progress.get() - to) < 0.15) return;
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (el.offsetHeight - innerHeight) * to, behavior: 'instant' });
  };

  return (
    <section ref={section} className={`gather ${still ? 'gather-still' : ''}`} aria-labelledby="hero-title">
      <div ref={stage} className="gather-stage" data-phase="start">
        <div ref={copy} className="gather-copy" onFocus={(e) => { if (e.target.matches(':focus-visible')) reveal(0); }}>
          <p className="kicker"><span className="kicker-dot" /> A workspace for non-linear minds</p>
          <h1 id="hero-title" className="hero-title">Your thoughts don’t move in straight lines. <em>Your workspace shouldn’t either.</em></h1>
          <p className="hero-sub">An investor’s question, a 1 AM idea, a decision made on a call. Svaa holds every project you run in one place, then helps you shape it into work you can move.</p>
          <StartActions />
          <p className="hero-note">Free for your first three projects · set up in about 90 seconds</p>
        </div>

        {!still && (
          <div className="gather-pieces" aria-hidden="true">
            {pieces.map((piece, i) => (
              <div key={piece.id} ref={(el) => { frags.current[i] = el; }} className="frag" style={{ zIndex: Math.round(piece.wide[2] * 10) }}>
                <div className="frag-raw">{piece.raw}</div>
                <Card piece={piece} className="frag-card" />
              </div>
            ))}
          </div>
        )}

        <div ref={end} className="gather-end">
          <div ref={endInner} className="gather-end-inner">
            <div className="gather-caption" onFocus={(e) => { if (e.target.matches(':focus-visible')) reveal(0.88); }}>
              <h2 className="gather-title">Every piece finds <em>its place.</em></h2>
              <p>Svaa suggests where each piece belongs, and every project keeps its next step in view. <Link to="/features" className="text-link">See how it works <Icon name="arrow" size={14} /></Link></p>
            </div>
            <p className="sr-only">
              A messy week sorted into three projects. {lanes.map((lane, l) => `${lane.name}: ${pieces.slice(l * 3, l * 3 + 3).map((p) => p.title).join(', ')}. Next: ${lane.next}.`).join(' ')}
            </p>
            <div className="gather-board" aria-hidden="true">
              {lanes.map((lane, l) => (
                <div key={lane.name} className="lane">
                  <p className="lane-head"><span className="lane-name">{lane.name}</span><span className="lane-kind">{lane.kind}</span></p>
                  {[0, 1, 2].map((k) => {
                    const i = l * 3 + k;
                    return <div key={pieces[i].id} ref={(el) => { slots.current[i] = el; }} className="slot"><Card piece={pieces[i]} /></div>;
                  })}
                  <p className="lane-next"><span className="lane-next-dot" /><span className="lane-next-label">Next</span>{lane.next}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {!still && <p className="gather-hint" aria-hidden="true"><span>Scroll</span><i /></p>}
      </div>
    </section>
  );
}
