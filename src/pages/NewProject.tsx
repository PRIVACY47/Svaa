import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { Menu } from '../components/Parts';
import { readFiles, sameFile } from '../lib/files';
import { emptyDraft, kinds, planFrom, shapeById, styleShapes, topicFor, wordCount, type Draft, type Row } from '../lib/plan';
import { canDictate, useDictation } from '../lib/dictation';
import { useDefaults, useStore } from '../lib/store';
import { phaseError, uid } from '../lib/work';
import '../styles/projects.css';

const shapes = ['raise', 'market', 'brand', 'hire', 'talk', 'product', 'campaign', 'general'];

/** Put in what you have on the left, and watch it become phases on the right. */
export function NewProject() {
  const navigate = useNavigate();
  const draft = useStore((s) => s.draft);
  const ideas = useStore((s) => s.ideas).filter((i) => !i.home);
  const companies = useStore((s) => s.projects).map((p) => p.company).filter((c, i, all) => c && all.indexOf(c) === i);
  const style = useStore((s) => s.style);
  const { shape: usual } = useDefaults();
  const { set, createProject, notify } = useStore.getState();
  const update = (change: Partial<Draft>) => set({ draft: { ...useStore.getState().draft, ...change } });
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const voice = useDictation((piece) => update({ text: [useStore.getState().draft.text.trimEnd(), piece].filter(Boolean).join(' ') }));

  const picked = ideas.filter((i) => draft.ideas.includes(i.id)).map((i) => i.text).join('\n');
  const enough = wordCount(`${draft.name} ${draft.text} ${picked}`) > 0;
  const said = `${draft.name}\n${draft.text}\n${picked}`;
  const topic = topicFor(said);
  // When the notes don't point to a kind of work, start with the shape that suits the person.
  const auto = draft.shape === 'suggest' && topic.id === 'general' ? usual : draft.shape === 'suggest' ? topic.id : draft.shape;
  useEffect(() => {
    if (draft.edited || draft.shape === 'blank') return;
    const rows = enough ? planFrom({ ...draft, shape: auto }, picked) : [];
    update({ rows });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [said, auto, draft.edited, draft.shape, enough]);

  const setRow = (id: string, change: Partial<Row>) => update({ edited: true, rows: draft.rows.map((r) => (r.id === id ? { ...r, ...change } : r)) });
  const shape = shapeById(auto);
  const addFiles = async (files: Iterable<File>) => {
    const added = await readFiles(files);
    const now = useStore.getState().draft;
    const next = [...now.files, ...added.filter((a) => !now.files.some((f) => sameFile(f, a)))];
    update({ files: next, ...(!now.name && !now.text && { name: added[0]?.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') }) });
  };
  const create = () => {
    if (!draft.name.trim()) { setError('Give it a name first. You can change it later.'); document.getElementById('new-name')?.focus(); return; }
    const wrong = draft.rows.length ? phaseError(draft.rows.map((r) => r.name)) : null;
    if (wrong) { setError(wrong); return; }
    voice.stop();
    const id = createProject();
    notify('Your project is ready');
    navigate(`/project/${id}`);
  };
  const drop = (e: DragEvent) => { e.preventDefault(); void addFiles(e.dataTransfer.files); };

  return (
    <div className="new" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      <div className="new-in">
        <Link to="/projects" className="back"><Icon name="arrowLeft" size={15} /> Projects</Link>
        <h1><label htmlFor="new-name" className="sr-only">New project</label>
          <input id="new-name" autoFocus placeholder="What are you starting?" value={draft.name} aria-invalid={!!error && !draft.name.trim()} onChange={(e) => { setError(''); update({ name: e.target.value }); }} /></h1>
        <div className="new-for">
          <span>for</span><input list="new-companies" aria-label="Company or client" placeholder="a company or client" value={draft.company} onChange={(e) => update({ company: e.target.value })} />
          <datalist id="new-companies">{companies.map((c) => <option key={c} value={c} />)}</datalist>
          <select className="place" aria-label="Kind of project" value={draft.kind} onChange={(e) => update({ kind: e.target.value })}>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
        </div>
        <div className="new-paper">
          <textarea aria-label="Everything you have so far" rows={10} placeholder={'Tip everything in here: the brief, the messages, what you said in the taxi.\n\nLines like “call the printer” become your first steps.'} value={voice.interim ? `${draft.text} ${voice.interim}` : draft.text} onChange={(e) => update({ text: e.target.value })} />
          {draft.files.length > 0 && <ul className="new-files">{draft.files.map((f) => <li key={f.name + f.lastModified}>{f.preview ? <img src={f.preview} alt="" /> : <Icon name="doc" size={16} />}<span>{f.name}<small>{f.sizeText}</small></span><button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Remove ${f.name}`} onClick={() => update({ files: draft.files.filter((x) => x !== f) })}><Icon name="x" size={14} /></button></li>)}</ul>}
          <div className="new-tools">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => picker.current?.click()}><Icon name="paperclip" size={15} /> Add files</button>
            {canDictate && <button type="button" className="btn btn-ghost btn-sm" aria-pressed={voice.listening} onClick={voice.toggle}><Icon name={voice.listening ? 'stop' : 'mic'} size={15} /> {voice.listening ? 'Stop' : 'Speak'}</button>}
            <input ref={picker} type="file" multiple hidden data-testid="new-files" onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }} />
          </div>
        </div>
        {voice.error && <p role="alert" className="form-error">{voice.error}</p>}
        {ideas.length > 0 && (
          <fieldset className="new-ideas">
            <legend>Bring some of your ideas</legend>
            {ideas.map((i) => <label key={i.id} className="check"><input type="checkbox" checked={draft.ideas.includes(i.id)} onChange={() => update({ ideas: draft.ideas.includes(i.id) ? draft.ideas.filter((x) => x !== i.id) : [...draft.ideas, i.id] })} /><span>{i.text}</span></label>)}
          </fieldset>
        )}
      </div>

      <section className="new-plan" aria-labelledby="plan-title">
        <header>
          <div><h2 id="plan-title">{draft.name.trim() || 'Your plan'}</h2><p>{draft.shape === 'blank' ? 'A blank canvas' : !enough ? 'Phases appear here as you write' : draft.edited ? 'Your own phases' : `Suggested phases: ${shape?.name.toLowerCase()}`}</p></div>
          <Menu label="Choose another shape" className="btn btn-sm" rows={[
            { label: 'Suggest from my notes', icon: 'sparkles', checked: draft.shape === 'suggest' && !draft.edited, onSelect: () => update({ shape: 'suggest', edited: false }) },
            null, ...[styleShapes[style].id, ...shapes].map((id) => ({ label: shapeById(id)!.name, checked: draft.shape === id && !draft.edited, onSelect: () => update({ shape: id, edited: false }) })),
            null, { label: 'Blank canvas, no phases', checked: draft.shape === 'blank', onSelect: () => update({ shape: 'blank', edited: false, rows: [] }) },
          ]}>Shape <Icon name="chevronDown" size={14} /></Menu>
        </header>
        {draft.rows.length > 0 ? (
          <ol>
            {draft.rows.map((r, i) => (
              <li key={r.id}>
                <span className="new-num" aria-hidden="true">{i + 1}</span>
                <input aria-label={`Phase ${i + 1}`} className="new-phase" value={r.name} onChange={(e) => { setError(''); setRow(r.id, { name: e.target.value }); }} />
                <input aria-label={`First step of ${r.name || `phase ${i + 1}`}`} className="new-first" value={r.first} placeholder="First step" onChange={(e) => setRow(r.id, { first: e.target.value })} />
                <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Remove ${r.name || `phase ${i + 1}`}`} onClick={() => update({ edited: true, rows: draft.rows.filter((x) => x.id !== r.id) })}><Icon name="x" size={14} /></button>
              </li>
            ))}
          </ol>
        ) : <div className="new-ghost" aria-hidden="true">{[62, 48, 70, 40].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>}
        {draft.shape !== 'blank' && enough && <button type="button" className="new-add" onClick={() => update({ edited: true, rows: [...draft.rows, { id: uid(), name: '', first: '' }] })}><Icon name="plus" size={15} /> Add a phase</button>}
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="new-end">
          <button type="button" className="btn btn-primary btn-lg" onClick={create}>Create project <Icon name="arrow" size={16} /></button>
          {(enough || draft.files.length > 0) && <button type="button" className="btn btn-ghost btn-lg" onClick={() => { setError(''); set({ draft: emptyDraft() }); }}>Clear</button>}
        </div>
      </section>
    </div>
  );
}
