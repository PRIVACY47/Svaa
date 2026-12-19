import { Switch } from 'radix-ui';
import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { connect, getBoard, nextSpot, removeCard, renameStages, setBoard, setConnections, stageNamesError } from '../lib/board';
import { useStore } from '../lib/store';
import type { Card, Project } from '../lib/types';
import { cardLabels } from './context';

type Close = { onClose: () => void };

/** A new card (no id) or an existing one, including which cards it connects to. */
export function CardForm({ project, stage, card, onClose }: { project: Project; stage: number; card: Partial<Card> } & Close) {
  const { updateProject, notify } = useStore.getState();
  const board = getBoard(project, stage);
  const [type, setType] = useState(card.type ?? 'note');
  const [title, setTitle] = useState(card.title ?? '');
  const [content, setContent] = useState(card.content ?? '');
  const [links, setLinks] = useState(() => board.edges.filter((e) => card.id && e.includes(card.id)).map((e) => (e[0] === card.id ? e[1] : e[0])));
  const others = board.cards.filter((c) => c.id !== card.id);
  const types = ['note', 'idea', 'decision', 'list', 'link', 'file', ...(card.type === 'specimen' || card.type === 'image' ? [card.type] : [])];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    updateProject(project.id, (p) => {
      let next = getBoard(p, stage);
      if (card.id) {
        next = { ...next, cards: next.cards.map((c) => (c.id === card.id ? { ...c, type, title: title.trim(), content: content.trim() } : c)) };
        next = setConnections(next, card.id, links);
        return setBoard(p, stage, next, 'You updated a canvas card');
      }
      const id = crypto.randomUUID();
      next = { ...next, cards: [...next.cards, { id, type, title: title.trim(), content: content.trim(), ...nextSpot(next.cards.length) }] };
      next = links.reduce((b, other) => connect(b, id, other), next);
      return setBoard(p, stage, next, 'You added a canvas card');
    });
    notify('Canvas updated');
    onClose();
  };

  const remove = () => {
    const before = project;
    updateProject(project.id, (p) => setBoard(p, stage, removeCard(getBoard(p, stage), card.id!), 'You removed a canvas card'));
    notify('Card removed', () => updateProject(before.id, () => before));
    onClose();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="label">Type
        <select className="field" value={type} onChange={(e) => setType(e.target.value)}>
          {types.map((t) => <option key={t} value={t}>{cardLabels[t]}</option>)}
        </select>
      </label>
      <label className="label">Title
        <input className="field" required value={title} placeholder="Give it a short name" onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="label">Content
        <textarea className="field" rows={4} value={content} placeholder="A thought, a few list lines, a URL, or file name" onChange={(e) => setContent(e.target.value)} />
        <span className="hint">For a checklist, put each item on a new line.</span>
      </label>
      {others.length > 0 && (
        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="label mb-2">Connected to</legend>
          {others.map((c) => (
            <label key={c.id} className="check text-sm">
              <input type="checkbox" checked={links.includes(c.id)} onChange={() => setLinks(links.includes(c.id) ? links.filter((x) => x !== c.id) : [...links, c.id])} />
              <span>{c.title}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        {card.id ? <button type="button" className="btn btn-ghost text-danger" onClick={remove}><Icon name="trash" size={15} /> Delete card</button> : <span />}
        <button type="submit" className="btn btn-primary">{card.id ? 'Save changes' : 'Add card'}</button>
      </div>
    </form>
  );
}

export function PlanForm({ project, stage, onClose }: { project: Project; stage: number } & Close) {
  const { updateProject, notify } = useStore.getState();
  const name = project.stages[stage].name;
  const [names, setNames] = useState(() => project.steps.flatMap((s, index) => (s.stage === name ? [{ index, name: s.name }] : [])));
  const [extra, setExtra] = useState('');
  const [removed, setRemoved] = useState<number[]>([]);
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (names.some((n) => !n.name.trim())) { setError('Give each step a name'); return; }
    updateProject(project.id, (p) => ({
      ...p,
      steps: [
        ...p.steps.flatMap((s, i) => {
          if (removed.includes(i)) return [];
          const found = names.find((n) => n.index === i);
          return [found ? { ...s, name: found.name.trim() } : s];
        }),
        ...(extra.trim() ? [{ stage: name, name: extra.trim(), done: false }] : []),
      ],
    }));
    notify('Steps saved');
    onClose();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {names.map((n, i) => (
        <div key={n.index} className="flex items-end gap-1">
          <label className="label flex-1">Step {i + 1}
            <input className="field" value={n.name} onChange={(e) => setNames(names.map((x) => (x.index === n.index ? { ...x, name: e.target.value } : x)))} />
          </label>
          <button type="button" className="btn btn-ghost btn-icon" aria-label={`Remove step ${i + 1}`} onClick={() => { setRemoved([...removed, n.index]); setNames(names.filter((x) => x.index !== n.index)); }}><Icon name="x" size={16} /></button>
        </div>
      ))}
      <label className="label">Add a step
        <input className="field" placeholder="A concrete next action" value={extra} onChange={(e) => setExtra(e.target.value)} />
      </label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <button type="submit" className="btn btn-primary justify-self-end">Save steps</button>
    </form>
  );
}

export function StagesForm({ project, onClose }: { project: Project } & Close) {
  const { updateProject, notify } = useStore.getState();
  const [names, setNames] = useState(() => project.stages.map((s) => s.name));
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = stageNamesError(names);
    if (problem) { setError(problem); return; }
    updateProject(project.id, (p) => renameStages(p, names));
    notify('Phases updated');
    onClose();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {names.map((value, i) => (
        <label key={i} className="label">Phase {i + 1}
          <input className="field" value={value} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
        </label>
      ))}
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" className="btn" onClick={() => setNames([...names, ''])}><Icon name="plus" size={15} /> Add phase</button>
        <button type="submit" className="btn btn-primary">Save phases</button>
      </div>
    </form>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3.5">
      <div><p className="font-medium">{label}</p><p className="text-sm text-muted">{hint}</p></div>
      <Switch.Root className="switch" aria-label={label} checked={checked} onCheckedChange={onChange}><Switch.Thumb className="switch-thumb" /></Switch.Root>
    </div>
  );
}

export function ShareDialog({ project, onClose }: { project: Project | null } & Close) {
  const [view, setView] = useState(false);
  const [copy, setCopy] = useState(false);
  const notify = useStore((s) => s.notify);
  const link = `svaa.app/preview/${project?.id}`;
  return (
    <Modal open={!!project} onClose={onClose} title="Share project context" description="Sharing is simulated. Nothing is published.">
      <Toggle label="Enable a view-only link" hint="People with the link could see this project." checked={view} onChange={setView} />
      <Toggle label="Allow a copy of the project" hint="Viewers could start from this structure." checked={copy} onChange={setCopy} />
      <label className="label mt-5">Preview link
        <input className="field" readOnly value={link} />
      </label>
      <button type="button" className="btn btn-primary mt-5 w-full justify-center" onClick={() => {
        navigator.clipboard?.writeText(`https://${link}`).catch(() => {});
        notify('Preview link copied. This demo does not publish a project.');
        onClose();
      }}>Copy preview link</button>
    </Modal>
  );
}
