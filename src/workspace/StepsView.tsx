import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Choice, Menu } from '../components/Parts';
import { useStore } from '../lib/store';
import { forDay } from '../lib/time';
import { addCard, addSub, editCard, makeCard, moveToPhase, nextStep, removeCards, removeSub, shiftStep, stepsIn, stepsOf, toggleStep, toggleSub } from '../lib/work';
import type { Card, Phase } from '../lib/types';
import { From, Tick } from './CardView';
import { StepFields, useWorkspace, Words } from './project';

type Show = 'all' | 'mine' | 'others' | 'quick';

function Step({ card, phase, next }: { card: Card; phase: Phase; next: boolean }) {
  const { project, people, edit, show } = useWorkspace();
  const { mark, notify } = useStore.getState();
  const [sub, setSub] = useState<string | null>(null);
  const who = people.find((p) => p.id === card.who)?.name;
  const rows = stepsIn(phase), at = rows.findIndex((c) => c.id === card.id);
  const remove = () => { const back = mark(); edit!((p) => removeCards(p, [card.id]), `You removed “${card.title}”`); notify('Step removed', back); };
  return (
    <li className="step" data-done={card.done || undefined} data-next={next || undefined}>
      <Tick done={card.done} label={card.title} onClick={edit && (() => edit((p) => toggleStep(p, card.id), card.done ? undefined : `You finished “${card.title}”`))} />
      <div className="step-body">
        <Words value={card.title} label="Step" className="step-title" onSave={edit && ((title) => edit((p) => editCard(p, card.id, { title })))} />
        {card.text && <p className="step-text">{card.text}</p>}
        {!!card.subs?.length && (
          <ul className="card-subs">{card.subs.map((s) => (
            <li key={s.id} data-done={s.done || undefined}><Tick done={s.done} label={s.name} onClick={edit && (() => edit((p) => toggleSub(p, card.id, s.id)))} />{s.name}
              {edit && <button type="button" className="sub-x" aria-label={`Remove ${s.name}`} onClick={() => edit((p) => removeSub(p, card.id, s.id))}><Icon name="x" size={12} /></button>}</li>
          ))}</ul>
        )}
        {sub !== null && edit && <input className="card-sub-add" autoFocus aria-label={`Add a smaller step to ${card.title}`} placeholder="A smaller step, then Enter" value={sub} onChange={(e) => setSub(e.target.value)} onBlur={() => { if (sub.trim()) edit((p) => addSub(p, card.id, sub)); setSub(null); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && sub.trim()) { edit((p) => addSub(p, card.id, sub)); setSub(''); } if (e.key === 'Escape') setSub(null); }} />}
        {card.from && <From card={card} />}
      </div>
      {edit ? !card.done && <StepFields card={card} onChange={(change) => edit((p) => editCard(p, card.id, change))} /> : <span className="card-meta">{[who, card.by && forDay(card.by)].filter(Boolean).join(', ')}</span>}
      {edit && (
        <Menu label={`More for “${card.title}”`} rows={[
          { label: 'Break it into smaller steps', icon: 'sub', onSelect: () => setTimeout(() => setSub(''), 60) },
          { label: 'Show on the canvas', icon: 'workflow', onSelect: () => show(card.id) },
          ...(at > 0 ? [{ label: 'Move up', icon: 'arrowUp' as const, onSelect: () => edit((p) => shiftStep(p, card.id, -1)) }] : []),
          ...(at < rows.length - 1 ? [{ label: 'Move down', icon: 'chevronDown' as const, onSelect: () => edit((p) => shiftStep(p, card.id, 1)) }] : []),
          ...(project.phases.length > 1 ? [{ label: 'Move to phase', icon: 'arrow' as const, rows: project.phases.filter((p) => p.id !== phase.id).map((p) => ({ label: p.name, onSelect: () => edit((x) => moveToPhase(x, card.id, p.id)) })) }] : []),
          null, { label: 'Delete step', icon: 'trash', danger: true, onSelect: remove },
        ]} />
      )}
    </li>
  );
}

/** Every step in the project, phase by phase. */
export function StepsView() {
  const { project, edit } = useWorkspace();
  const [filter, setFilter] = useState<Show>('all');
  const here = useRef<HTMLElement>(null);
  // Choosing another phase takes you to it. Arriving starts at the top.
  const last = useRef(project.here);
  useEffect(() => { if (last.current !== project.here) here.current?.scrollIntoView({ block: 'start' }); last.current = project.here; }, [project.here]);
  const next = nextStep(project)?.card.id;
  const keep = (c: Card) => filter === 'all' || (!c.done && (filter === 'mine' ? !c.who : filter === 'others' ? !!c.who : !!c.quick));
  const all = stepsOf(project), done = all.filter(({ card }) => card.done).length;
  const any = all.some(({ card }) => keep(card));
  return (
    <div className={`steps hue-${project.hue}`}>
      <div className="steps-top">
        <p>{all.length ? `${done} of ${all.length} done` : 'No steps yet'}</p>
        {all.length > 0 && <Choice label="Which steps" value={filter} options={[['all', 'All'], ['mine', 'Yours'], ['others', 'With others'], ['quick', 'Quick wins']]} onChange={setFilter} />}
      </div>
      {project.phases.map((phase) => {
        const steps = stepsIn(phase).filter(keep);
        if (filter !== 'all' && !steps.length) return null;
        return (
          <section key={phase.id} ref={phase.id === project.here ? here : undefined} aria-labelledby={`steps-${phase.id}`}>
            <h2 id={`steps-${phase.id}`}>{phase.name}{phase.id === project.here && <span>You’re here</span>}</h2>
            <ul>{steps.map((c) => <Step key={c.id} card={c} phase={phase} next={c.id === next} />)}</ul>
            {edit && filter === 'all' && (
              <form className="step-new" onSubmit={(e) => { e.preventDefault(); const box = e.currentTarget.elements.namedItem('step') as HTMLInputElement; const title = box.value.trim(); if (title) edit((p) => addCard(p, phase.id, makeCard({ type: 'step', title })), `You added “${title.slice(0, 60)}”`); box.value = ''; }}>
                <Icon name="plus" size={16} /><input name="step" aria-label={`Add a step to ${phase.name}`} placeholder="Add a step" autoComplete="off" />
              </form>
            )}
          </section>
        );
      })}
      {!any && all.length > 0 && <p className="muted">{filter === 'quick' ? 'No quick wins yet. Mark a small step with the lightning sign.' : filter === 'others' ? 'Nobody else has a step right now.' : 'Nothing here right now.'}</p>}
    </div>
  );
}
