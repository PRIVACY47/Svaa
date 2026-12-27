import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useDefaults, useStore } from '../lib/store';
import { log } from '../lib/work';
import { Icon } from './Icon';

/** For people who want it: as you leave a project, a place to say where you were. */
export function Leaving() {
  const { pathname } = useLocation();
  const { note: wanted } = useDefaults();
  const before = useRef<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const project = useStore((s) => s.projects.find((p) => p.id === id));
  const now = /^\/project\/([^/]+)/.exec(pathname)?.[1] ?? null;
  useEffect(() => { if (before.current && before.current !== now) setId(wanted ? before.current : null); if (now) setId((x) => (x === now ? null : x)); before.current = now; }, [now, wanted]);
  if (!project || project.parked) return null;
  return (
    <form className="leaving" onSubmit={(e) => { e.preventDefault(); const text = (e.currentTarget.elements.namedItem('note') as HTMLInputElement).value.trim(); if (text) useStore.getState().change(project.id, (p) => log({ ...p, note: { text, at: Date.now() } }, 'You left a note for next time')); setId(null); }}>
      <label htmlFor="leaving-note">Where did you stop in {project.name}?</label>
      <div><input id="leaving-note" name="note" className="field" autoComplete="off" placeholder="So you can start there next time" /><button type="submit" className="btn btn-primary">Save</button><button type="button" className="btn btn-ghost btn-icon" aria-label="No note this time" onClick={() => setId(null)}><Icon name="x" size={16} /></button></div>
    </form>
  );
}
