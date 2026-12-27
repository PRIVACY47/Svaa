import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { focusBar } from '../components/Bar';
import { Icon } from '../components/Icon';
import { Menu, PlacePicker, Ring } from '../components/Parts';
import { Modal } from '../components/Modal';
import { cardPath } from '../lib/ask';
import { emptyDraft, draftFromIdea } from '../lib/plan';
import { splitNotes, suggest } from '../lib/sort';
import { useStore } from '../lib/store';
import { DAY, when } from '../lib/time';
import { useWorld } from '../lib/useWorld';
import { ideaTags } from '../lib/workStyles';
import type { Idea, Project } from '../lib/types';
import '../styles/ideas.css';

const papers = ['sun', 'sky', 'leaf', 'plain'] as const;
const paperFor = (tag: string) => papers[Math.max(0, ideaTags.indexOf(tag)) % papers.length];

function Piece({ idea, fit, lit, plain = false }: { idea: Idea; fit: Project | null; lit: boolean; /** The theme above already says where it goes. */ plain?: boolean }) {
  const navigate = useNavigate();
  const projects = useStore((s) => s.projects).filter((p) => !p.parked);
  const { editIdea, removeIdea, placeIdea, notify, mark, set } = useStore.getState();
  const box = useRef<HTMLLIElement>(null);
  useEffect(() => { if (lit) box.current?.scrollIntoView({ block: 'center' }); }, [lit]);
  const words = useRef<HTMLTextAreaElement>(null);
  // The paper is picked up anywhere, words included. A plain click puts the cursor in them.
  const write = (e: MouseEvent) => {
    if (!e.currentTarget.contains(e.target as Node) || (e.target as Element).closest('button, a, textarea')) return;
    words.current?.focus();
    words.current?.setSelectionRange(idea.text.length, idea.text.length);
  };
  const put = (p: Project) => { const undo = mark(); placeIdea(idea.id, p.id); notify(`Added to ${p.name}`, undo); };
  return (
    <li ref={box} className={`piece piece-${paperFor(idea.tag)}`} data-lit={lit || undefined} draggable onClick={write}
      onDragStart={(e: DragEvent) => { e.dataTransfer.setData('text/svaa-idea', idea.id); e.dataTransfer.effectAllowed = 'move'; }}>
      <p className="piece-top">{idea.how === 'spoken' && <Icon name="mic" size={13} />}{when(idea.at)}<span>{idea.tag}</span></p>
      <textarea aria-label="Idea" rows={1} value={idea.text} onChange={(e) => editIdea(idea.id, { text: e.target.value })}
        ref={(el) => { words.current = el; if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }} />
      <div className="piece-end">
        {plain ? <span /> : fit ? <button type="button" className="btn btn-sm" onClick={() => put(fit)}><i className={`dot hue-${fit.hue}`} aria-hidden="true" />Put in {fit.name}</button>
          : <button type="button" className="btn btn-sm" onClick={() => { set({ draft: draftFromIdea(idea) }); navigate('/new'); }}>Start a project</button>}
        <Menu label={`More for “${idea.text}”`} rows={[
          'Put it in', ...projects.map((p) => ({ label: p.name, onSelect: () => put(p) })), null,
          ...(fit ? [{ label: 'Start a project from it', icon: 'plus' as const, onSelect: () => { set({ draft: draftFromIdea(idea) }); navigate('/new'); } }] : []),
          'Label', ...ideaTags.map((t) => ({ label: t, checked: t === idea.tag, onSelect: () => editIdea(idea.id, { tag: t }) })), null,
          { label: 'Let it go', icon: 'trash', danger: true, onSelect: () => { const undo = mark(); removeIdea(idea.id); notify('Idea removed', undo); } },
        ]} />
      </div>
    </li>
  );
}

/** A project that ideas can be dropped into. */
function Tray({ project }: { project: Project }) {
  const [over, setOver] = useState(false);
  const { placeIdea, notify, mark } = useStore.getState();
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const id = e.dataTransfer.getData('text/svaa-idea');
    if (!id) return;
    const undo = mark();
    placeIdea(id, project.id);
    notify(`Added to ${project.name}`, undo);
  };
  return (
    <li className={`hue-${project.hue}`} data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
      <Link to={`/project/${project.id}`}><Ring project={project} />{project.name}</Link>
    </li>
  );
}

/** Pastes notes from somewhere else, and suggests a place for each one before anything is saved. */
function BringIn({ onDone }: { onDone: () => void }) {
  const world = useWorld();
  const { addIdea, placeIdea, notify, mark } = useStore.getState();
  const [text, setText] = useState('');
  const [rows, setRows] = useState<{ text: string; to: string | null; on: boolean }[] | null>(null);
  const open = world.projects.filter((p) => !p.parked);
  if (!rows) {
    const notes = splitNotes(text);
    return (
      <form className="form" onSubmit={(e) => { e.preventDefault(); setRows(notes.map((n) => ({ text: n.charAt(0).toUpperCase() + n.slice(1), to: suggest(n, world.projects, world.people)?.project.id ?? null, on: true }))); }}>
        <textarea className="field" rows={11} autoFocus aria-label="Your old notes" placeholder={'Paste anything: a page from another app, a list, a long message to yourself.\n\nEach line becomes one note.'} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="form-end"><span className="hint">{notes.length > 0 && `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`}</span><button type="submit" className="btn btn-primary" disabled={!notes.length}>Sort them</button></div>
      </form>
    );
  }
  const chosen = rows.filter((r) => r.on);
  const edit = (i: number, change: Partial<(typeof rows)[number]>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...change } : r)));
  const save = () => {
    const undo = mark();
    chosen.forEach((r) => { const id = addIdea(r.text, ideaTags[0], 'pasted'); if (r.to) placeIdea(id, r.to); });
    notify(`${chosen.length} notes put away`, undo);
    onDone();
  };
  return (
    <div className="form">
      <ul className="bring">
        {rows.map((r, i) => (
          <li key={i} data-off={!r.on || undefined}>
            <label className="check"><input type="checkbox" checked={r.on} onChange={() => edit(i, { on: !r.on })} /><span>{r.text}</span></label>
            <PlacePicker label={`Where to put “${r.text}”`} value={r.to} projects={open} onChange={(to) => edit(i, { to })} />
          </li>
        ))}
      </ul>
      <div className="form-end"><button type="button" className="btn btn-ghost" onClick={() => setRows(null)}>Back</button><button type="button" className="btn btn-primary" disabled={!chosen.length} onClick={save}>Put {chosen.length} away</button></div>
    </div>
  );
}

export function Ideas() {
  const world = useWorld();
  const [params] = useSearchParams();
  const lit = params.get('idea');
  const { placeIdea, notify, mark, set } = useStore.getState();
  const [tag, setTag] = useState('');
  const [review, setReview] = useState(false);
  const [bring, setBring] = useState(!!params.get('bring'));
  const loose = world.ideas.filter((i) => !i.home);
  const homed = world.ideas.filter((i) => i.home);
  const fit = useMemo(() => new Map(loose.map((i) => [i.id, suggest(i.text, world.projects, world.people)?.project ?? null])), [world.ideas, world.projects, world.people]); // eslint-disable-line react-hooks/exhaustive-deps
  const tags = [...new Set(loose.map((i) => i.tag))];
  const shown = loose.filter((i) => !tag || i.tag === tag);
  // A theme is the project an idea seems to belong to, or its label when it stands alone.
  const week = shown.filter((i) => i.at > Date.now() - 8 * DAY);
  const themes = [...new Set(week.map((i) => fit.get(i.id)?.id ?? `#${i.tag}`))].map((key) => ({ key, project: world.projects.find((p) => p.id === key), ideas: week.filter((i) => (fit.get(i.id)?.id ?? `#${i.tag}`) === key) })).sort((a, b) => b.ideas.length - a.ideas.length);

  return (
    <div className="ideas">
      <div className="page-title-row">
        <h1>Ideas</h1>
        <div className="actions">
          {tags.length > 1 && <select className="place" aria-label="Show one label" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Every label</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>}
          {loose.length > 1 && <button type="button" className="btn" aria-pressed={review} data-on={review || undefined} onClick={() => setReview(!review)}>Review my week</button>}
          <button type="button" className="btn" onClick={() => setBring(true)}>Bring in old notes</button>
        </div>
      </div>
      {!loose.length ? (
        <div className="ideas-none"><h2>Every idea has a home.</h2><p>The next one can be half a sentence.</p><button type="button" className="btn btn-primary" onClick={focusBar}>Write one down</button></div>
      ) : (
        <div className="ideas-table">
          {review ? (
            <div className="themes">
              {themes.map(({ key, project, ideas }) => (
                <section key={key} aria-labelledby={`theme-${key}`}>
                  <header><h2 id={`theme-${key}`}>{project?.name ?? key.slice(1)}</h2>
                    {project ? <button type="button" className="btn btn-sm" onClick={() => { const undo = mark(); ideas.forEach((i) => placeIdea(i.id, project.id)); notify(`${ideas.length} added to ${project.name}`, undo); }}>Put {ideas.length === 1 ? 'it' : `all ${ideas.length}`} there</button>
                      : <Link to="/new" className="btn btn-sm" onClick={() => set({ draft: { ...emptyDraft(), name: '', ideas: ideas.map((i) => i.id) } })}>Start a project with {ideas.length === 1 ? 'it' : 'these'}</Link>}
                  </header>
                  <ul>{ideas.map((i) => <Piece key={i.id} idea={i} fit={null} lit={lit === i.id} plain />)}</ul>
                </section>
              ))}
            </div>
          ) : <ul className="pieces">{shown.map((i) => <Piece key={i.id} idea={i} fit={fit.get(i.id) ?? null} lit={lit === i.id} />)}</ul>}
          <aside className="trays" aria-labelledby="trays-title">
            <h2 id="trays-title">Drag one into a project</h2>
            <ul>{world.projects.filter((p) => !p.parked).map((p) => <Tray key={p.id} project={p} />)}</ul>
          </aside>
        </div>
      )}
      {homed.length > 0 && (
        <details className="homed" open={!loose.length || homed.some((i) => i.id === lit)}>
          <summary>{homed.length} {homed.length === 1 ? 'idea has' : 'ideas have'} a home</summary>
          <ul>{homed.map((i) => { const p = world.projects.find((x) => x.id === i.home!.project); return <li key={i.id} data-lit={i.id === lit || undefined}>{p ? <Link to={cardPath(p, i.home!.card)}>{i.text}<span><i className={`dot hue-${p.hue}`} aria-hidden="true" /> {p.name}</span></Link> : i.text}</li>; })}</ul>
        </details>
      )}
      <Modal open={bring} onClose={() => setBring(false)} title="Bring in old notes" description="Svaa suggests where each one belongs. Nothing is saved until you say so." wide><BringIn onDone={() => setBring(false)} /></Modal>
    </div>
  );
}
