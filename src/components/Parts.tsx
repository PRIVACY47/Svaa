import { ContextMenu, DropdownMenu, Switch as RadixSwitch } from 'radix-ui';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { percent, phaseShare, tall, toneOf, WIDE } from '../lib/work';
import type { Phase, Project } from '../lib/types';
import { Icon, type IconName } from './Icon';

export const css = (vars: Record<string, string | number>) => vars as CSSProperties;
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export const Avatar = ({ name, size = 28 }: { name: string; size?: number }) => (
  <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</span>
);

/** How far a project is, as a small ring in its own colour. */
export function Ring({ project, size = 16 }: { project: Project; size?: number }) {
  const r = size / 2 - 1.6, c = 2 * Math.PI * r;
  return (
    <svg className={`prog hue-${project.hue}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} />
      <circle cx={size / 2} cy={size / 2} r={r} pathLength={c} strokeDasharray={`${(percent(project) / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** The phases of a project on one line. Each stretch fills as its steps are done, and a light marks where you are. */
export function PhaseLine({ project, names = true }: { project: Project; names?: boolean }) {
  const done = project.phases.filter((p) => phaseShare(p) === 1).length;
  return (
    <ol className={`phase-line hue-${project.hue}`} aria-label={`Phases of ${project.name}, ${done} of ${project.phases.length} done`}>
      {project.phases.map((p) => (
        <li key={p.id} data-here={p.id === project.here || undefined} aria-current={p.id === project.here ? 'step' : undefined} title={names ? undefined : p.name}>
          <i aria-hidden="true"><b style={{ width: `${phaseShare(p) * 100}%` }} /></i>
          <span className={names ? '' : 'sr-only'}>{p.name}</span>
        </li>
      ))}
    </ol>
  );
}

/** A phase's real canvas, drawn small: the same cards, colours and lines, where you left them. */
export function MiniCanvas({ phase, readable = false }: { phase: Phase; readable?: boolean }) {
  const cards = phase.cards;
  if (!cards.length) return <div className="mini mini-empty"><Icon name="feather" size={18} /></div>;
  const x0 = Math.min(...cards.map((c) => c.x)), y0 = Math.min(...cards.map((c) => c.y));
  const w = Math.max(...cards.map((c) => c.x + WIDE)) - x0, h = Math.max(...cards.map((c) => c.y + tall(c))) - y0;
  const mid = (id: string) => { const c = cards.find((x) => x.id === id); return c && [c.x - x0 + WIDE / 2, c.y - y0 + tall(c) / 2]; };
  return (
    <svg className="mini" viewBox={`-20 -20 ${w + 40} ${h + 40}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {phase.lines.map(([a, b]) => { const p = mid(a), q = mid(b); return p && q && <path key={a + b} d={`M${p[0]} ${p[1]}C${(p[0] + q[0]) / 2} ${p[1]} ${(p[0] + q[0]) / 2} ${q[1]} ${q[0]} ${q[1]}`} />; })}
      {phase.ink.map((s, i) => <polyline key={i} points={s.map(([x, y]) => `${x - x0},${y - y0}`).join(' ')} />)}
      {cards.map((c) => (
        <foreignObject key={c.id} x={c.x - x0} y={c.y - y0} width={WIDE} height={tall(c)}>
          <div className={`mini-card tone-${toneOf(c)}`} data-done={c.done || undefined}>
            {c.preview && <img src={c.preview} alt="" />}
            {readable || c.preview ? <span>{c.title}</span> : <><i /><i /></>}
          </div>
        </foreignObject>
      ))}
    </svg>
  );
}

export interface MenuRow { label: string; icon?: IconName; onSelect?: () => void; to?: string; danger?: boolean; checked?: boolean; rows?: MenuRow[] }
export type MenuList = (MenuRow | string | null)[];
/** The rows of a dropdown or a right-click menu. `null` draws a line between groups, and a string is a heading. */
export function MenuRows({ kit: M, rows }: { kit: typeof DropdownMenu | typeof ContextMenu; rows: MenuList }) {
  return rows.map((row, i) => {
    if (row === null) return <M.Separator key={i} className="menu-line" />;
    if (typeof row === 'string') return <M.Label key={i} className="menu-label">{row}</M.Label>;
    const name = `menu-item ${row.danger ? 'menu-danger' : ''}`;
    if (row.rows) return (
      <M.Sub key={i}>
        <M.SubTrigger className={name}><RowBody row={row} /><Icon name="chevronRight" size={14} /></M.SubTrigger>
        <M.Portal><M.SubContent className="menu" sideOffset={4} collisionPadding={8}><MenuRows kit={M} rows={row.rows} /></M.SubContent></M.Portal>
      </M.Sub>
    );
    if (row.checked !== undefined) return <M.CheckboxItem key={i} checked={row.checked} className={name} onSelect={row.onSelect}><RowBody row={row} />{row.checked && <Icon name="check" size={14} />}</M.CheckboxItem>;
    return <M.Item key={i} asChild={!!row.to} className={name} onSelect={row.onSelect}>{row.to ? <Link to={row.to}><RowBody row={row} /></Link> : <RowBody row={row} />}</M.Item>;
  });
}
const RowBody = ({ row }: { row: MenuRow }) => <span className="flex items-center gap-2.5">{row.icon && <Icon name={row.icon} size={15} />}{row.label}</span>;

export function Menu({ label, rows, children, align = 'end', className = 'btn btn-ghost btn-icon btn-sm' }: { label: string; rows: MenuList; children?: ReactNode; align?: 'start' | 'end'; className?: string }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={className} aria-label={label}>{children ?? <Icon name="more" size={17} />}</DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Content className="menu" align={align} sideOffset={6} collisionPadding={8}><MenuRows kit={DropdownMenu} rows={rows} /></DropdownMenu.Content></DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}{hint && <span className="hint">{hint}</span>}</span>
      <RadixSwitch.Root className="switch" checked={on} onCheckedChange={onChange}><RadixSwitch.Thumb className="switch-thumb" /></RadixSwitch.Root>
    </label>
  );
}

/** One of a few choices, side by side. */
export function Choice<T extends string>({ label, value, options, onChange, className = '' }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; className?: string }) {
  return (
    <div className={`tabs ${className}`} role="group" aria-label={label}>
      {options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>)}
    </div>
  );
}

/** Where something should go: Ideas, or any project. */
export function PlacePicker({ value, projects, onChange, label, ideas = 'Ideas' }: { value: string | null; projects: Project[]; onChange: (id: string | null) => void; label: string; ideas?: string | null }) {
  return (
    <select className="place" aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      {ideas && <option value="">{ideas}</option>}
      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}
