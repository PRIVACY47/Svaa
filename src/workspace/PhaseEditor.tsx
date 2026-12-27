import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { phaseError, phaseOf, phaseShare, setPhases, stepsIn, uid } from '../lib/work';
import type { Project } from '../lib/types';

/** Rename, add, remove and reorder phases. Nothing on them is ever lost. */
export function PhaseEditor({ project, onSave, onDone }: { project: Project; onSave: (change: (p: Project) => Project) => void; onDone: () => void }) {
  const [rows, setRows] = useState(project.phases.map((p) => ({ id: p.id, name: p.name })));
  const [error, setError] = useState<string | null>(null);
  const swap = (i: number, by: number) => { const next = [...rows]; [next[i], next[i + by]] = [next[i + by], next[i]]; setRows(next); };
  const gone = project.phases.filter((p) => !rows.some((r) => r.id === p.id) && p.cards.length);
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); const wrong = phaseError(rows.map((r) => r.name)); if (wrong) { setError(wrong); return; } onSave((p) => setPhases(p, rows)); onDone(); }}>
      <ol className="phase-edit">
        {rows.map((r, i) => (
          <li key={r.id}>
            <span className="new-num" aria-hidden="true">{i + 1}</span>
            <input className="field" aria-label={`Phase ${i + 1}`} value={r.name} autoFocus={!r.name} onChange={(e) => { setError(null); setRows(rows.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x))); }} />
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Move ${r.name} earlier`} disabled={!i} onClick={() => swap(i, -1)}><Icon name="arrowUp" size={15} /></button>
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Move ${r.name} later`} disabled={i === rows.length - 1} onClick={() => swap(i, 1)}><Icon name="chevronDown" size={15} /></button>
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Remove ${r.name}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Icon name="x" size={15} /></button>
          </li>
        ))}
      </ol>
      <button type="button" className="new-add" onClick={() => setRows([...rows, { id: uid(), name: '' }])}><Icon name="plus" size={15} /> Add a phase</button>
      {gone.length > 0 && <p className="hint">Everything in {gone.map((p) => p.name).join(' and ')} moves to the phase before it.</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="form-end"><button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button><button type="submit" className="btn btn-primary">Save phases</button></div>
    </form>
  );
}

/** The phases of a project, how far each one is, and the one you're in. */
export function Phases({ project, onPick, onEdit }: { project: Project; onPick: (id: string) => void; onEdit?: () => void }) {
  const row = useRef<HTMLOListElement>(null);
  const here = phaseOf(project).id;
  useEffect(() => { const li = row.current?.querySelector<HTMLElement>('[aria-current]')?.parentElement; if (li && row.current) row.current.scrollLeft = li.offsetLeft - row.current.offsetLeft - 16; }, [here]);
  return (
    <ol className="pj-phases" ref={row} aria-label="Phases">
      {project.phases.map((p) => {
        const steps = stepsIn(p), done = steps.filter((s) => s.done).length;
        return (
          <li key={p.id}>
            <button type="button" aria-current={p.id === here ? 'step' : undefined} onClick={() => onPick(p.id)}>
              <i aria-hidden="true"><b style={{ width: `${phaseShare(p) * 100}%` }} /></i><span>{p.name}</span>
              {steps.length > 0 && <small>{done === steps.length ? <><Icon name="check" size={12} /><span className="sr-only">done</span></> : <>{done}<span aria-hidden="true">/</span><span className="sr-only"> of </span>{steps.length}</>}</small>}
            </button>
          </li>
        );
      })}
      {onEdit && <li className="pj-phase-edit"><button type="button" aria-label="Change the phases" title="Change the phases" onClick={onEdit}><Icon name="edit" size={14} /></button></li>}
    </ol>
  );
}
