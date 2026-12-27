import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import { forDay } from '../lib/time';
import type { Card, Person, Phase, Project } from '../lib/types';

export interface Workspace {
  project: Project;
  people: Pick<Person, 'id' | 'name'>[];
  /** Missing when someone is only reading, on a shared link. */
  edit?: (change: (p: Project) => Project, what?: string) => void;
  undo?: () => void;
  redo?: () => void;
  /** The card a link pointed to. */
  lit?: string | null;
  /** Opens a card on its canvas. */
  show: (card: string) => void;
}
export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(WorkspaceContext)!;

/** Undo and redo for everything on a project's canvases, whichever screen the change came from. */
export function useUndo(id: string) {
  const past = useRef<Phase[][]>([]), future = useRef<Phase[][]>([]), moving = useRef(false);
  const [, tell] = useState(0);
  useEffect(() => {
    past.current = []; future.current = []; tell((n) => n + 1);
    return useStore.subscribe((now, before) => {
      const a = before.projects.find((p) => p.id === id)?.phases, b = now.projects.find((p) => p.id === id)?.phases;
      if (!a || !b || a === b || moving.current) return;
      past.current = [...past.current.slice(-60), a];
      future.current = [];
      tell((n) => n + 1);
    });
  }, [id]);
  const go = (from: typeof past, to: typeof past) => {
    const now = useStore.getState().projects.find((p) => p.id === id), next = from.current.at(-1);
    if (!now || !next) return;
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, now.phases];
    moving.current = true;
    useStore.getState().change(id, (p) => ({ ...p, phases: next, here: next.some((x) => x.id === p.here) ? p.here : next[0].id }));
    moving.current = false;
    tell((n) => n + 1);
  };
  return { undo: past.current.length ? () => go(past, future) : undefined, redo: future.current.length ? () => go(future, past) : undefined };
}

/** Who has a step, when it's for, and whether it's small enough for a tired day. */
export function StepFields({ card, onChange }: { card: Card; onChange: (change: Partial<Card>) => void }) {
  const people = useStore((s) => s.people);
  return (
    <div className="step-fields">
      <select className="place" aria-label={`Who has “${card.title}”?`} value={card.who ?? ''} onChange={(e) => onChange({ who: e.target.value || undefined })}>
        <option value="">You</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <label className="day" data-set={!!card.by || undefined}><Icon name="calendar" size={14} />{card.by ? forDay(card.by) : 'Any day'}
        <input type="date" aria-label={`Day for “${card.title}”`} value={card.by ?? ''} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* typing the date still works */ } }} onChange={(e) => onChange({ by: e.target.value || undefined })} /></label>
      <button type="button" className="day" aria-pressed={!!card.quick} data-set={card.quick || undefined} onClick={() => onChange({ quick: !card.quick })}><Icon name="zap" size={14} />Quick win</button>
    </div>
  );
}

/** Text you can change where it stands. Saved when you leave it. */
export function Words({ value, label, className = '', placeholder, onSave, lines = false }: { value: string; label: string; className?: string; placeholder?: string; onSave?: (value: string) => void; lines?: boolean }) {
  const [now, setNow] = useState(value);
  useEffect(() => setNow(value), [value]);
  if (!onSave) return value ? <p className={className}>{value}</p> : null;
  const save = () => { const next = now.trim(); if (next === value) return; if (!next && !placeholder) setNow(value); else onSave(next); };
  return (
    <textarea rows={1} aria-label={label} className={`words ${className}`} value={now} placeholder={placeholder} onChange={(e) => setNow(e.target.value)} onBlur={save}
      ref={(el) => { if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }}
      onKeyDown={(e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !lines)) { e.preventDefault(); e.currentTarget.blur(); } }} />
  );
}
