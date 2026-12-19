import { useLayoutEffect, useState, type RefObject } from 'react';
import { curve } from '../lib/curve';

type Pt = [number, number];
export type Thread = { d: string; len: number; marks: number[]; w: number; h: number };
type End = (pts: Pt[], w: number, h: number) => Pt;

const svgNS = 'http://www.w3.org/2000/svg';

/**
 * The Svaa thread for a box: finds every [data-thread="n"] inside it, in number order, and draws
 * one curve through their centres, with an optional way in and way out. marks[i] is how far along
 * the curve (0 to 1) the i-th point sits, so each one can light as the line reaches it.
 * Points must not move with transforms, or the line will miss them.
 */
export function useThread(box: RefObject<HTMLElement | null>, lead?: End, tail?: End, key: unknown = 0) {
  const [thread, setThread] = useState<Thread | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let off = false;
    const measure = () => {
      if (off) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nodes = [...el.querySelectorAll<HTMLElement>('[data-thread]')].sort((a, b) => Number(a.dataset.thread) - Number(b.dataset.thread));
      const pts = nodes.map((n): Pt => {
        const q = n.getBoundingClientRect();
        return [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top];
      });
      if (!pts.length) return;
      const all = [...(lead ? [lead(pts, r.width, r.height)] : []), ...pts, ...(tail ? [tail(pts, r.width, r.height)] : [])];
      const d = curve(all);
      // Measure the curve on a hidden path: its length, and where each point falls along it.
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden');
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
      document.body.appendChild(svg);
      const len = path.getTotalLength();
      const samples = Array.from({ length: 321 }, (_, k) => {
        const p = path.getPointAtLength((k / 320) * len);
        return [p.x, p.y, k / 320];
      });
      svg.remove();
      const marks = pts.map(([x, y]) => samples.reduce((best, s) => (Math.hypot(s[0] - x, s[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? s : best))[2]);
      setThread({ d, len, marks, w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => { off = true; ro.disconnect(); };
    // lead and tail are read on each measure; key re-measures when the layout changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, key]);

  return thread;
}

/**
 * When a line drawn with an ease-in-out curve reaches a point m of the way along it, as a share of
 * its run time. Undoes smoothstep, which is close to CSS ease-in-out.
 */
export const reach = (m: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, m))) / 3);

/** The thread's ink: one gradient across the whole box, so every line in it shares the light. */
export function ThreadInk({ id, w }: { id: string; w: number }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
      <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
      <stop offset="1" style={{ stopColor: 'var(--thread-b)' }} />
    </linearGradient>
  );
}
