import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { getBoard, type Board } from '../lib/board';
import { currentStage } from '../lib/project';
import type { Card, Step } from '../lib/types';
import { CardBody, Tasks } from './CardBody';
import { cardLabels, cardTone, morphName, useWorkspace } from './context';

/* ---------------- Mind map ---------------- */

interface MapNode {
  id: string;
  label: string;
  kind: 'root' | 'phase' | 'card' | 'leaf';
  tone?: string;
  done?: boolean;
  current?: boolean;
  /** What picking the topic does: usually asks Svaa about it. */
  pick: () => void;
  hint: string;
  children: MapNode[];
}

/**
 * Like NotebookLM's mind maps: the project branches into phases, phases into
 * what is on their canvas, and those into steps and checklist lines. Picking a
 * topic asks Svaa about it; the round buttons open and close branches.
 */
export function MindMap() {
  const { project, stage, ask, goTo } = useWorkspace();
  const tree: MapNode = {
    id: 'root', label: project.title, kind: 'root', hint: 'Ask Svaa for a recap',
    pick: () => ask('Catch me up on this project'),
    children: project.stages.map((s, i) => {
      const board = getBoard(project, i);
      return {
        id: `p${i}`, label: s.name, kind: 'phase', current: i === currentStage(project), hint: `Ask Svaa about ${s.name}`,
        pick: () => ask(`Tell me about the ${s.name} phase`),
        children: board.cards.map((card) => ({
          id: card.id, label: card.title || 'Untitled', kind: 'card', tone: cardTone(card.type),
          hint: card.type === 'plan' ? 'Ask Svaa what to do next' : `Ask Svaa about ${card.title}`,
          pick: () => (card.type === 'plan' ? ask('What should I do next?') : ask(`Tell me about ${card.title}`)),
          children: card.type === 'plan'
            ? project.steps.filter((x) => x.stage === s.name).map((x) => ({
              id: `${card.id}:${x.name}`, label: x.name, kind: 'leaf' as const, done: x.done, hint: 'Open in Steps',
              pick: () => goTo({ project: project.id, tab: 'steps', label: x.name, name: x.name }), children: [],
            }))
            : card.type === 'list'
              ? card.content.split('\n').flatMap((line, j) => (line.trim() ? [{
                id: `${card.id}:${j}`, label: line.trim(), kind: 'leaf' as const, done: !!card.ticks?.[j], hint: 'Show on the canvas',
                pick: () => goTo({ project: project.id, tab: 'canvas', index: i, id: card.id, label: card.title }), children: [],
              }] : []))
              : [],
        })),
      };
    }),
  };
  const all = (n: MapNode): string[] => (n.children.length ? [n.id, ...n.children.flatMap(all)] : []);
  const [open, setOpen] = useState(() => new Set(['root', `p${stage}`]));
  const toggle = (id: string) => setOpen((now) => { const next = new Set(now); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  return (
    <div className="mm-wrap">
      <div className="mm-bar">
        <p className="text-sm text-muted"><Icon name="sparkles" size={14} className="mr-1 inline align-[-2px] text-accent" />Pick any topic to ask Svaa about it.</p>
        <div className="flex gap-1">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(new Set(all(tree)))}>Expand all</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(new Set(['root']))}>Collapse</button>
        </div>
      </div>
      <div className="mm-scroll">
        <ul className="mm" aria-label={`Mind map of ${project.title}`}>
          <Branch node={tree} open={open} onToggle={toggle} />
        </ul>
      </div>
    </div>
  );
}

function Branch({ node, open, onToggle }: { node: MapNode; open: Set<string>; onToggle: (id: string) => void }) {
  const expanded = open.has(node.id);
  return (
    <li>
      <div className={`mm-node mm-${node.kind} ${node.tone ? `tone-${node.tone}` : ''} ${node.current ? 'mm-current' : ''} ${node.done ? 'mm-done' : ''}`}>
        <button type="button" className="mm-label" onClick={node.pick} title={node.hint}>
          {node.kind === 'leaf' && <span className="mm-tick" aria-hidden="true">{node.done && <Icon name="check" size={10} />}</span>}
          <span>{node.label}</span>
          {node.current && <span className="sr-only"> (current phase)</span>}
          {node.done && <span className="sr-only"> (done)</span>}
        </button>
        {node.children.length > 0 && (
          <button type="button" className="mm-toggle" aria-expanded={expanded} onClick={() => onToggle(node.id)}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.label}, ${node.children.length} ${node.children.length === 1 ? 'topic' : 'topics'}`}>
            <Icon name={expanded ? 'chevronLeft' : 'chevronRight'} size={13} />
          </button>
        )}
      </div>
      {expanded && node.children.length > 0 && (
        <ul className="mm-children">
          {node.children.map((child) => <Branch key={child.id} node={child} open={open} onToggle={onToggle} />)}
        </ul>
      )}
    </li>
  );
}

/* ---------------- Steps ---------------- */

function StepItem({ step, index }: { step: Step; index: number }) {
  const { toggleStep, addSub, toggleSub, removeSub } = useWorkspace();
  const subs = step.subs ?? [];
  const [open, setOpen] = useState(subs.length > 0 && !step.done);
  const [text, setText] = useState('');
  const done = subs.filter((s) => s.done).length;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addSub(index, text);
    setText('');
  };
  return (
    <li className={`step ${step.done ? 'step-done' : ''}`} data-step={step.name}>
      <div className="step-row">
        <label className="check step-check">
          <input type="checkbox" checked={step.done} onChange={() => toggleStep(index)} />
          <span className={step.done ? 'done-text' : ''}>{step.name}</span>
        </label>
        {step.quickWin && <span className="tag">Quick win</span>}
        {subs.length > 0 && (
          <span className="step-progress">
            <span className="bar" aria-hidden="true"><span style={{ width: `${(done / subs.length) * 100}%` }} /></span>
            <span aria-hidden="true">{done}/{subs.length}</span><span className="sr-only">{done} of {subs.length} sub-steps done</span>
          </span>
        )}
        <button type="button" className={`btn btn-ghost btn-sm step-toggle ${subs.length ? '' : 'step-split'}`} aria-expanded={open} aria-controls={`subs-${index}`} onClick={() => setOpen(!open)}>
          {subs.length
            ? <><Icon name={open ? 'chevronDown' : 'chevronRight'} size={15} /><span className="sr-only">{open ? 'Hide' : 'Show'} sub-steps of {step.name}</span></>
            : <><Icon name="sub" size={15} /> Break down<span className="sr-only"> {step.name}</span></>}
        </button>
      </div>
      {open && (
        <div id={`subs-${index}`} className="subs">
          {subs.length > 0 && (
            <ul>
              {subs.map((s, j) => (
                <li key={j}>
                  <label className="check">
                    <input type="checkbox" checked={s.done} onChange={() => toggleSub(index, j)} />
                    <span className={s.done ? 'done-text' : ''}>{s.name}</span>
                  </label>
                  <button type="button" className="btn btn-ghost btn-icon btn-sm sub-remove" aria-label={`Remove sub-step ${s.name}`} onClick={() => removeSub(index, j)}><Icon name="x" size={14} /></button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submit} className="sub-add">
            <Icon name="plus" size={14} />
            <input autoFocus={!subs.length} aria-label={`Add a sub-step to ${step.name}`} placeholder={subs.length ? 'Add another sub-step' : 'Add a smaller first sub-step'} value={text} onChange={(e) => setText(e.target.value)} />
          </form>
        </div>
      )}
    </li>
  );
}

function Material({ card }: { card: Card }) {
  const { editCard, highlight } = useWorkspace();
  const lit = highlight === card.id;
  return (
    <article className={`material tone-${cardTone(card.type)} ${lit ? 'highlight' : ''}`} data-card={card.id} tabIndex={lit ? -1 : undefined} style={{ viewTransitionName: morphName(card.id) }}>
      <header className="paper-head">
        <span className="paper-type"><i aria-hidden="true" />{cardLabels[card.type] ?? 'Note'}</span>
        <button type="button" className="paper-more" aria-label={`Edit ${card.title}`} onClick={() => editCard(card)}><Icon name="edit" size={14} /></button>
      </header>
      <h3>{card.title}</h3>
      <CardBody card={card} />
    </article>
  );
}

export function Checklist({ board }: { board: Board }) {
  const { project, stage, addStep, editPlan } = useWorkspace();
  const name = project.stages[stage].name;
  const steps = project.steps.map((step, index) => ({ step, index })).filter(({ step }) => step.stage === name);
  const done = steps.filter(({ step }) => step.done).length;
  const [text, setText] = useState('');
  const lists = board.cards.filter((c) => c.type === 'list');
  const others = board.cards.filter((c) => c.type !== 'plan' && c.type !== 'list');
  const submit = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; addStep(text); setText(''); };
  return (
    <div className="view-page">
      <header className="view-head">
        <div>
          <p className="eyebrow">{name} phase</p>
          <h2 className="view-title">Steps</h2>
          <p className="sub">{steps.length ? `${done} of ${steps.length} done.` : 'Nothing planned yet.'} When a step feels too big, break it into smaller ones.</p>
        </div>
        {steps.length > 0 && <button type="button" className="btn btn-sm" onClick={editPlan}><Icon name="edit" size={14} /> Rename steps</button>}
      </header>
      <ol className="step-list" aria-label={`${name} steps`}>
        {steps.map(({ step, index }) => <StepItem key={`${index}-${step.name}`} step={step} index={index} />)}
      </ol>
      <form onSubmit={submit} className="step-add">
        <Icon name="plus" size={16} />
        <input aria-label={`Add a step to ${name}`} placeholder="Add a step" value={text} onChange={(e) => setText(e.target.value)} />
        {text.trim() && <button type="submit" className="btn btn-primary btn-sm">Add</button>}
      </form>

      {lists.length > 0 && (
        <section className="mt-10">
          <h3 className="section-label">Checklists from the canvas</h3>
          <div className="grid gap-3">{lists.map((c) => <Material key={c.id} card={c} />)}</div>
        </section>
      )}
      {others.length > 0 && (
        <details className="mt-8 material-group">
          <summary>Supporting material <span className="nav-count">{others.length}</span></summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{others.map((c) => <Material key={c.id} card={c} />)}</div>
        </details>
      )}
    </div>
  );
}

/* ---------------- Document ---------------- */

export function DocumentView({ board }: { board: Board }) {
  const { project, stage, editCard, editPlan, highlight } = useWorkspace();
  const cards = board.cards.filter((c) => c.type !== 'plan');
  return (
    <article className="view-page doc">
      <p className="eyebrow">{project.title} · Phase {stage + 1} of {project.stages.length}</p>
      <h2 className="doc-title">{project.stages[stage].name}</h2>
      {stage === 0 && project.description && <p className="doc-lede">{project.description}</p>}
      {cards.map((c) => (
        <section key={c.id} className={`doc-block tone-${cardTone(c.type)} ${highlight === c.id ? 'highlight' : ''}`} data-card={c.id}
          tabIndex={highlight === c.id ? -1 : undefined} style={{ viewTransitionName: morphName(c.id) }}>
          <div className="doc-meta">
            <span className="paper-type"><i aria-hidden="true" />{cardLabels[c.type] ?? 'Note'}</span>
            <button type="button" className="btn btn-ghost btn-sm doc-edit" onClick={() => editCard(c)}><Icon name="edit" size={13} /> Edit<span className="sr-only"> {c.title}</span></button>
          </div>
          <h3>{c.title}</h3>
          <CardBody card={c} />
        </section>
      ))}
      {!cards.length && <p className="text-muted">Nothing on this phase’s canvas yet.</p>}
      <section className="doc-block">
        <div className="doc-meta">
          <span className="paper-type tone-plan"><i aria-hidden="true" />Next steps</span>
          <button type="button" className="btn btn-ghost btn-sm doc-edit" onClick={editPlan}><Icon name="edit" size={13} /> Edit<span className="sr-only"> steps</span></button>
        </div>
        <Tasks />
      </section>
    </article>
  );
}
