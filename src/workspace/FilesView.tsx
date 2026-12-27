import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Icon } from '../components/Icon';
import { Menu } from '../components/Parts';
import { fileRow, IMAGE_TYPE, keptFiles, readFiles, saveFile } from '../lib/files';
import { useStore } from '../lib/store';
import { when } from '../lib/time';
import { addCard, cardsOf, makeCard } from '../lib/work';
import type { FileRow } from '../lib/types';
import { useWorkspace, Words } from './project';

/** Every file in the project, and what has happened lately. */
export function FilesView() {
  const { project, edit, show } = useWorkspace();
  const { mark, notify } = useStore.getState();
  const [kept, setKept] = useState<string[]>([]);
  const [find, setFind] = useState('');
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => void keptFiles().then(setKept), 150); return () => clearTimeout(t); }, [project.files]);
  const add = async (files: Iterable<File>) => {
    const added = await readFiles(files);
    if (!added.length) return;
    edit!((p) => ({ ...p, files: [...added.map((f) => fileRow(f)), ...p.files] }), added.length === 1 ? `You added ${added[0].name}` : `You added ${added.length} files`);
    if (added.some((f) => !f.source)) notify('Files over 50 MB are listed, but not kept in Svaa');
  };
  const cardOf = (f: FileRow) => cardsOf(project).find(({ card }) => (card.type === 'file' || card.type === 'image') && card.title === f.name)?.card;
  const pin = (f: FileRow) => { const card = makeCard({ type: IMAGE_TYPE.test(`image/${f.name.split('.').pop()?.replace('jpg', 'jpeg')}`) && f.preview ? 'image' : 'file', title: f.name, text: f.about ?? '', ...(f.preview && { preview: f.preview }) }); edit!((p) => addCard(p, p.here, card), `You put ${f.name} on the canvas`); show(card.id); };
  const remove = (f: FileRow) => { const back = mark(); edit!((p) => ({ ...p, files: p.files.filter((x) => x.id !== f.id) }), `You removed ${f.name}`); notify('File removed', back); };
  const files = project.files.filter((f) => `${f.name} ${f.about ?? ''} ${f.by}`.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <div className="files" data-over={over || undefined} onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(!!edit); }} onDragLeave={() => setOver(false)} onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); if (edit) void add(e.dataTransfer.files); }}>
      <section aria-labelledby="files-title">
        <header><h2 id="files-title">Files</h2>
          {project.files.length > 5 && <input type="search" className="field" aria-label="Find a file" placeholder="Find a file" value={find} onChange={(e) => setFind(e.target.value)} />}
          {edit && <button type="button" className="btn" onClick={() => picker.current?.click()}><Icon name="upload" size={15} /> Add files</button>}</header>
        <input ref={picker} type="file" multiple hidden data-testid="project-files" onChange={(e) => { if (e.target.files) void add([...e.target.files]); e.target.value = ''; }} />
        {!project.files.length && <p className="muted">Drop the first file anywhere on this page.</p>}
        <ul>
          {files.map((f) => {
            const card = cardOf(f), here = kept.includes(f.id);
            return (
              <li key={f.id}>
                {f.preview ? <img src={f.preview} alt="" /> : <span className="file-kind" aria-hidden="true">{/\.(\w+)$/.exec(f.name)?.[1] ?? 'file'}</span>}
                <div className="min-w-0">
                  {here ? <button type="button" className="file-name" onClick={() => void saveFile(f)}>{f.name}</button> : <strong className="file-name">{f.name}</strong>}
                  <Words value={f.about ?? ''} label={`What ${f.name} is`} className="file-about" placeholder="Say what this is, so you can find it later" onSave={edit && ((about) => edit((p) => ({ ...p, files: p.files.map((x) => (x.id === f.id ? { ...x, about } : x)) })))} />
                </div>
                <span className="file-meta">{f.by === 'You' ? 'You' : f.by}, {when(f.at)}<span>{f.size}</span></span>
                {edit && <Menu label={`More for ${f.name}`} rows={[
                  ...(here ? [{ label: 'Download', icon: 'download' as const, onSelect: () => void saveFile(f) }] : []),
                  card ? { label: 'Show on the canvas', icon: 'workflow' as const, onSelect: () => show(card.id) } : { label: 'Put on the canvas', icon: 'workflow' as const, onSelect: () => pin(f) },
                  null, { label: 'Remove', icon: 'trash', danger: true, onSelect: () => remove(f) },
                ]} />}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="lately" aria-labelledby="lately-title">
        <h2 id="lately-title">What’s happened</h2>
        <ol>{project.history.map((m, i) => <li key={i}>{m.what}<time>{when(m.at)}</time></li>)}</ol>
      </section>
    </div>
  );
}
