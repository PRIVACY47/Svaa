import { motion, useInView } from 'motion/react';
import { useId, useRef, useState } from 'react';
import { useMotionLevel } from '../lib/appearance';

const Gradient = ({ id, width }: { id: string; width: number }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2={width} y1="0" y2="0">
    <stop offset="0" stopColor="var(--a1)" />
    <stop offset=".4" stopColor="var(--a2)" />
    <stop offset=".72" stopColor="var(--a3)" />
    <stop offset="1" stopColor="var(--a4)" />
  </linearGradient>
);

/** The Svaa mark: the logo's own curve, redrawn so it stays visible in both themes. */
export function LogoMark({ size = 38 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size * 0.62} viewBox="70 145 375 220" aria-hidden="true">
      <defs><Gradient id={id} width={512} /></defs>
      <path d="M97 337C120 250 155 216 195 216s60 28 80 50 32 26 50 26c40 0 72-45 89-118" fill="none" stroke={`url(#${id})`} strokeWidth="17" strokeLinecap="round" />
      <circle cx="97" cy="337" r="22" fill="var(--a1)" />
      <circle cx="414" cy="174" r="22" fill="var(--a4)" />
    </svg>
  );
}

/**
 * The thread motif: one line from scattered thoughts to ordered stages. It draws
 * itself when scrolled into view, carries a travelling light, and its nodes
 * answer the pointer. With onSelect, the stage names become buttons.
 */
export function Thread({ stages, current, className, onSelect }: {
  stages: string[];
  current: number;
  className?: string;
  onSelect?: (index: number) => void;
}) {
  const id = useId();
  const level = useMotionLevel();
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.4 });
  const [hover, setHover] = useState<number | null>(null);
  const animate = level !== 'off';
  const width = 800;
  const step = (width - 80) / Math.max(1, stages.length - 1);
  const points = stages.map((_, i) => ({ x: 40 + i * step, y: i % 2 ? 34 : 62 }));
  const path = points.reduce((d, p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const prev = points[i - 1];
    const mid = (prev.x + p.x) / 2;
    return `${d} C${mid} ${prev.y} ${mid} ${p.y} ${p.x} ${p.y}`;
  }, '');
  const drawn = !animate || seen ? 1 : 0;

  return (
    <figure ref={figure} className={`thread m-0 ${className ?? ''}`}>
      <svg viewBox={`0 0 ${width} 96`} className="block w-full overflow-visible" aria-hidden="true">
        <defs><Gradient id={id} width={width} /></defs>
        <path d={path} fill="none" stroke="var(--line)" strokeWidth="2" />
        <motion.path
          className="thread-glow" d={path} fill="none" stroke={`url(#${id})`} strokeWidth="3.5" strokeLinecap="round"
          initial={animate ? { pathLength: 0 } : false}
          animate={{ pathLength: drawn }}
          transition={{ duration: level === 'calm' ? 0.2 : 1.6, ease: [0.2, 0.75, 0.2, 1] }}
        />
        {level === 'full' && seen && <path className="thread-light" d={path} pathLength={100} fill="none" />}
        {points.map((p, i) => (
          <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}
            onClick={onSelect && (() => onSelect(i))} style={{ cursor: onSelect ? 'pointer' : undefined }}>
            <circle cx={p.x} cy={p.y} r="20" fill="transparent" />
            {(i === current || i === hover) && <circle className="thread-halo" cx={p.x} cy={p.y} r="16" fill={`url(#${id})`} />}
            <circle cx={p.x} cy={p.y} r={i === hover ? 10 : 7} fill={i <= current ? `url(#${id})` : 'var(--surface)'} stroke={`url(#${id})`} strokeWidth="2.5" />
          </g>
        ))}
      </svg>
      <ol className="m-0 flex list-none justify-between gap-2 p-0 text-sm text-muted">
        {stages.map((name, i) => {
          const tone = i === current ? 'font-bold text-ink' : i === hover ? 'text-ink' : '';
          return (
            <li key={name} aria-current={i === current ? 'step' : undefined} className={`min-w-0 break-words ${tone}`}
              onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              {onSelect
                ? <button type="button" className="thread-stage" onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => onSelect(i)}>{name}</button>
                : name}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
