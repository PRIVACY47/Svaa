import { useEffect, useRef } from 'react';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import { listLines, parts, projectText } from '../lib/text';
import { forDay } from '../lib/time';
import { editCard, toggleStep, toggleSub, toggleTick } from '../lib/work';
import type { Card } from '../lib/types';
import { From, Tick } from './CardView';
import { useWorkspace, Words } from './project';

/** The same cards, written out to read from top to bottom. */
export function DocumentView() {
  const { project, people, edit, show } = useWorkspace();
  const here = useRef<HTMLElement>(null);
  // Choosing another phase takes you to it. Arriving starts at the top.
  const last = useRef(project.here);
  useEffect(() => { if (last.current !== project.here) here.current?.scrollIntoView({ block: 'start' }); last.current = project.here; }, [project.here]);
  const save = (card: Card, field: 'title' | 'text') => edit && ((value: string) => edit((p) => editCard(p, card.id, { [field]: value })));
  const who = (c: Card) => [people.find((p) => p.id === c.who)?.name, c.by && !c.done && forDay(c.by)].filter(Boolean).join(', ');
  return (
    <div className={`doc hue-${project.hue}`}>
      <nav aria-label="In this document"><ol>{project.phases.map((p) => <li key={p.id}><button type="button" onClick={() => document.getElementById(`doc-${p.id}`)?.scrollIntoView({ behavior: 'smooth' })}>{p.name}</button></li>)}</ol>
        <div className="doc-tools">
          <button type="button" className="btn btn-sm" onClick={() => void navigator.clipboard.writeText(projectText(project, people)).then(() => useStore.getState().notify('Copied. Paste it anywhere.'))}><Icon name="copy" size={14} /> Copy</button>
          <button type="button" className="btn btn-sm" onClick={() => print()}><Icon name="print" size={14} /> Print</button>
        </div>
      </nav>
      <article>
        <header><h2>{project.name}</h2><Words value={project.about} label="What this project is for" className="doc-lede" placeholder="What is this project for?" lines onSave={edit && ((about) => edit((p) => ({ ...p, about })))} /></header>
        {project.phases.map((phase) => {
          const { decided, written, steps, open } = parts(phase);
          return (
            <section key={phase.id} id={`doc-${phase.id}`} ref={phase.id === project.here ? here : undefined}>
              <h3>{phase.name}</h3>
              {!phase.cards.length && <p className="muted">Nothing written here yet.</p>}
              {decided.map((c) => <div key={c.id} className="doc-decided"><Words value={c.title} label="Decision" onSave={save(c, 'title')} />{(c.text || edit) && c.text && <Words value={c.text} label="Why" className="doc-text" lines onSave={save(c, 'text')} />}{c.from && <From card={c} />}</div>)}
              {written.map((c) => (
                <div key={c.id} className={`doc-block doc-${c.type}`}>
                  <Words value={c.title} label="Heading" className="doc-title" onSave={save(c, 'title')} />
                  {c.preview && <img src={c.preview} alt={c.title} />}
                  {c.type === 'list' ? <ul className="card-subs">{listLines(c).map((l, i) => <li key={i} data-done={c.ticks?.includes(i) || undefined}><Tick done={c.ticks?.includes(i)} label={l} onClick={edit && (() => edit((p) => toggleTick(p, c.id, i)))} />{l}</li>)}</ul>
                    : c.text && <Words value={c.text} label={`Text of ${c.title}`} className="doc-text" lines onSave={save(c, 'text')} />}
                  {c.from && <From card={c} />}
                </div>
              ))}
              {steps.length > 0 && <><h4>Steps</h4><ul className="doc-steps">{steps.map((c) => (
                <li key={c.id} data-done={c.done || undefined}><Tick done={c.done} label={c.title} onClick={edit && (() => edit((p) => toggleStep(p, c.id), c.done ? undefined : `You finished “${c.title}”`))} />
                  <div>{c.title}{who(c) && <span> {who(c)}</span>}{!!c.subs?.length && <ul className="card-subs">{c.subs.map((s) => <li key={s.id} data-done={s.done || undefined}><Tick done={s.done} label={s.name} onClick={edit && (() => edit((p) => toggleSub(p, c.id, s.id)))} />{s.name}</li>)}</ul>}</div></li>
              ))}</ul></>}
              {open.length > 0 && <><h4>Still open</h4><ul className="doc-open">{open.map((c) => <li key={c.id}><button type="button" onClick={() => show(c.id)}>{c.title}</button></li>)}</ul></>}
            </section>
          );
        })}
      </article>
    </div>
  );
}
