import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { css } from '../components/Parts';
import { inOrder } from '../lib/text';
import { addCard, cardLabels, makeCard, phaseShare, toneOf, toggleStep } from '../lib/work';
import type { Card, Phase } from '../lib/types';
import { Tick } from './CardView';
import { useWorkspace } from './project';

const ROW = 40, GAP = 34;
type Branch = { phase: Phase; leaves: Card[]; side: 1 | -1; y: number; top: number };

/** The whole project at once: every phase around its name, every card on its phase. */
export function MapView() {
  const { project, edit, show } = useWorkspace();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [folded, setFolded] = useState<string[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const narrow = width < 820;
  const rows = (p: Phase) => (folded.includes(p.id) ? 1 : p.cards.length + (edit ? 1 : 0)) || 1;
  const total = project.phases.reduce((n, p) => n + rows(p) * ROW + GAP, 0);
  const sides: Branch[] = [];
  const at = { 1: 0, [-1]: 0 };
  let used = 0;
  for (const phase of project.phases) {
    const h = rows(phase) * ROW, side = narrow || used + h / 2 <= total / 2 ? 1 : -1;
    used += h + GAP;
    sides.push({ phase, leaves: folded.includes(phase.id) ? [] : inOrder(phase.cards), side, top: at[side], y: at[side] + h / 2 });
    at[side] += h + GAP;
  }
  const height = Math.max(at[1], at[-1], 220) - GAP + (narrow ? 90 : 0);
  // The shorter side is centred against the longer one.
  if (narrow) sides.forEach((b) => { b.top += 90; b.y = b.top + ROW / 2; });
  else sides.forEach((b) => { const shift = (height + GAP - at[b.side]) / 2; b.top += shift; b.y += shift; });
  const leaf = narrow ? width - 56 : Math.max(168, Math.min(290, width / 2 - 300));
  const cx = narrow ? 24 : width / 2, cy = narrow ? 26 : height / 2;
  const phaseX = (b: Branch) => (narrow ? 24 : cx + b.side * 205);
  const leafX = (b: Branch) => (narrow ? 44 : cx + b.side * 292);
  const leafY = (b: Branch, i: number) => b.top + ROW / 2 + (narrow ? (i + 1) * ROW : i * ROW);
  const line = (x1: number, y1: number, x2: number, y2: number) => (narrow ? `M${x1} ${y1}V${y2 - 12}Q${x1} ${y2} ${x1 + 12} ${y2}H${x2}` : `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`);
  const tall = narrow ? sides.reduce((n, b) => Math.max(n, leafY(b, b.leaves.length)), 0) + 40 : height;
  // On a phone each phase sits above its cards, so every branch needs one more row.
  if (narrow) { let y = 90; for (const b of sides) { b.top = y; b.y = y + ROW / 2; y += (b.leaves.length + (edit && !folded.includes(b.phase.id) ? 1 : 0) + 1) * ROW + 14; } }
  const full = narrow ? (sides.at(-1)?.top ?? 0) + ((sides.at(-1)?.leaves.length ?? 0) + 2) * ROW : tall;

  const add = (phase: Phase, title: string) => { if (title.trim()) edit!((p) => addCard(p, phase.id, makeCard({ type: 'idea', title: title.trim() })), `You added “${title.trim().slice(0, 60)}”`); setAdding(null); };
  return (
    <div className={`map hue-${project.hue}`} data-narrow={narrow || undefined}>
      <div ref={box} className="map-box" style={{ height: full }}>
        <svg aria-hidden="true" width={width} height={full}>
          {sides.map((b) => (
            <g key={b.phase.id}>
              <path className="map-trunk" d={line(cx, cy, phaseX(b), b.y)} />
              {b.leaves.map((c, i) => <path key={c.id} className={`tone-${toneOf(c)}`} d={line(phaseX(b), b.y, leafX(b), leafY(b, i))} />)}
              {edit && !folded.includes(b.phase.id) && <path className="map-more" d={line(phaseX(b), b.y, leafX(b), leafY(b, b.leaves.length))} />}
            </g>
          ))}
        </svg>
        <div className="map-root" style={{ left: cx, top: cy }}>{project.name}</div>
        <ul className="map-list">
          {sides.map((b) => {
            const shut = folded.includes(b.phase.id);
            return (
              <li key={b.phase.id} data-side={b.side}>
                <button type="button" className="map-phase" data-here={b.phase.id === project.here || undefined} style={{ left: phaseX(b), top: b.y }} aria-expanded={!shut} onClick={() => setFolded(shut ? folded.filter((x) => x !== b.phase.id) : [...folded, b.phase.id])}>
                  {b.phase.name}{shut ? <span>{b.phase.cards.length}</span> : phaseShare(b.phase) === 1 && <Icon name="check" size={13} />}
                </button>
                <ul>
                  {b.leaves.map((c, i) => (
                    <li key={c.id} className={`map-leaf tone-${toneOf(c)}`} data-done={c.done || undefined} style={css({ left: `${b.side === 1 ? leafX(b) : leafX(b) - leaf}px`, top: `${leafY(b, i)}px`, width: `${leaf}px` })}>
                      {c.type === 'step' && <Tick done={c.done} label={c.title} onClick={edit && (() => edit((p) => toggleStep(p, c.id), c.done ? undefined : `You finished “${c.title}”`))} />}
                      <button type="button" onClick={() => show(c.id)} title={c.title}><span className="sr-only">{cardLabels[c.type]}: </span>{c.title}</button>
                    </li>
                  ))}
                  {edit && !shut && (
                    <li className="map-leaf map-add" style={{ left: b.side === 1 ? leafX(b) : leafX(b) - leaf, top: leafY(b, b.leaves.length), width: leaf }}>
                      {adding === b.phase.id
                        ? <input autoFocus aria-label={`Add to ${b.phase.name}`} placeholder="Another branch" onBlur={(e) => add(b.phase, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setAdding(null); }} />
                        : <button type="button" aria-label={`Add to ${b.phase.name}`} onClick={() => setAdding(b.phase.id)}><Icon name="plus" size={14} /></button>}
                    </li>
                  )}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
