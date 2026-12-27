import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { css, Menu, PlacePicker } from '../components/Parts';
import { keptTone, Sound } from '../components/Sound';
import { cardPath } from '../lib/ask';
import { firstName, keep } from '../lib/sort';
import { personName, useStore } from '../lib/store';
import { forDay, howLong, when } from '../lib/time';
import { findCard } from '../lib/work';
import type { Call, Kept, KeptKind, SpokenLine } from '../lib/types';
import { clock, keptNames, speakerName } from '../notes/audio';
import { download } from './Notetaker';
import '../styles/notes.css';

const kinds = Object.keys(keptNames) as KeptKind[];

/** Marks the words that became a note. */
function Said({ text, title }: { text: string; title?: string }): ReactNode {
  if (!title) return text;
  // The note is a shorter version of what was said, so the mark covers the sentence it came from.
  const wanted = title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const parts = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const score = (s: string) => { const own = s.toLowerCase(); return wanted.filter((w) => w.length > 3 && own.includes(w.slice(0, 5))).length; };
  const best = parts.reduce((a, b) => (score(b) > score(a) ? b : a), parts[0]);
  const at = text.indexOf(best);
  return <>{text.slice(0, at)}<mark>{best.trimEnd()}</mark>{text.slice(at + best.trimEnd().length)}</>;
}

/** One thing worth keeping: what it is, its words, and where it goes. */
function Keep({ call, kept }: { call: Call; kept: Kept }) {
  const projects = useStore((s) => s.projects);
  const people = useStore((s) => s.people);
  const { editCall, placeKept, notify, mark } = useStore.getState();
  const edit = (change: Partial<Kept>) => editCall(call.id, { kept: call.kept.map((k) => (k.id === kept.id ? { ...k, ...change } : k)) });
  const project = projects.find((p) => p.id === kept.placed?.project);
  const alive = kept.placed && (project ? !!findCard(project, kept.placed.card) : true);
  const place = () => { const undo = mark(); placeKept(call.id, [kept.id]); notify(kept.project ? `Added to ${projects.find((p) => p.id === kept.project)?.name}` : 'Saved in Ideas', undo); };
  return (
    <div className={`n-keep tone-${keptTone[kept.kind]}`}>
      <div className="n-keep-top">
        {kept.placed ? <span className="n-kind">{keptNames[kept.kind]}</span> : (
          <Menu label={`This is ${/^[aeio]/i.test(keptNames[kept.kind]) ? 'an' : 'a'} ${keptNames[kept.kind].toLowerCase()}. Change it`} className="n-kind" align="start" rows={kinds.map((k) => ({ label: keptNames[k], checked: k === kept.kind, onSelect: () => edit({ kind: k }) }))}>{keptNames[kept.kind]} <Icon name="chevronDown" size={12} /></Menu>
        )}
        {(kept.who || kept.by) && <span className="muted">{[kept.who && personName(people, kept.who), kept.by && forDay(kept.by)].filter(Boolean).join(', ')}</span>}
      </div>
      {kept.placed ? <p className="n-title">{kept.title}</p>
        : <textarea className="n-title" rows={1} aria-label={`${keptNames[kept.kind]}: edit the words`} value={kept.title} onChange={(e) => edit({ title: e.target.value })} ref={(el) => { if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } }} />}
      {kept.placed ? (
        <p className="n-placed"><Icon name="check" size={14} />{alive ? <Link to={project ? cardPath(project, kept.placed.card) : `/thoughts?idea=${kept.placed.card}`}>In {project?.name ?? 'Ideas'}</Link> : 'Put away, then removed'}</p>
      ) : (
        <div className="n-place">
          <PlacePicker label={`Where to put “${kept.title}”`} value={kept.project} projects={projects.filter((p) => !p.parked)} onChange={(p) => edit({ project: p })} />
          <button type="button" className="btn btn-sm" onClick={place}>Put it there</button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Leave out “${kept.title}”`} title="Leave it out" onClick={() => { const undo = mark(); editCall(call.id, { kept: call.kept.filter((k) => k.id !== kept.id) }); notify('Left out', undo); }}><Icon name="x" size={14} /></button>
        </div>
      )}
    </div>
  );
}

export function CallPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const call = useStore((s) => s.calls.find((c) => c.id === id));
  const { projects, people } = useStore();
  const { editCall, placeKept, removeCall, notify, mark } = useStore.getState();
  const [only, setOnly] = useState(false);
  const lit = params.get('line');
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => { row.current?.scrollIntoView({ block: 'center' }); }, [lit, id]);
  if (!call) return <div className="page-title-row"><h1>This recording isn’t here any more.</h1><Link to="/notes" className="btn">Back to Notetaker</Link></div>;

  const left = call.kept.filter((k) => !k.placed);
  const wanted = [...new Set(left.map((k) => k.project))];
  const target = wanted.length === 1 ? projects.find((p) => p.id === wanted[0])?.name ?? 'Ideas' : null;
  const all = () => { const undo = mark(); placeKept(call.id, left.map((k) => k.id)); notify(target ? `${left.length} notes added to ${target}` : `${left.length} notes put away`, undo); };
  const move = (project: string | null) => editCall(call.id, { project, kept: call.kept.map((k) => (k.placed ? k : { ...k, project })) });
  const add = (line: SpokenLine, kind: KeptKind) => editCall(call.id, { kept: [...call.kept, { ...keep(line, kind, call, people), id: `k-${line.id}-${Date.now()}` }] });
  const lines = only ? call.lines.filter((l) => call.kept.some((k) => k.line === l.id)) : call.lines;

  return (
    <div className="call">
      <Link to="/notes" className="back"><Icon name="arrowLeft" size={15} /> Notetaker</Link>
      <header className="call-top">
        <div className="min-w-0">
          <h1><input className="call-title" aria-label="Title" value={call.title} onChange={(e) => editCall(call.id, { title: e.target.value })} /></h1>
          <p>{when(call.at)}, {howLong(call.seconds)}{call.lines.some((l) => l.speaker === 'others') && <label> with <input list="known-people" aria-label="Who was it with?" placeholder="who?" size={Math.max(4, call.other.length)} value={call.other} onChange={(e) => editCall(call.id, { other: e.target.value })} /></label>}
            <datalist id="known-people">{people.map((p) => <option key={p.id} value={firstName(p.name)} />)}</datalist></p>
        </div>
        <div className="actions">
          <label className="call-about">About <PlacePicker label="Which project is this about?" ideas="No project" value={call.project} projects={projects} onChange={move} /></label>
          <Menu label="More for this recording" className="btn btn-icon" rows={[
            { label: 'Download as text', icon: 'download', onSelect: () => download(call) },
            { label: 'Copy the words', icon: 'copy', onSelect: () => void navigator.clipboard.writeText(call.lines.map((l) => `${speakerName(call, l.speaker)}: ${l.text}`).join('\n')).then(() => notify('Copied')) },
            null,
            { label: 'Delete', icon: 'trash', danger: true, onSelect: () => { const undo = mark(); removeCall(call.id); navigate('/notes'); notify('Recording deleted', undo); } },
          ]} />
        </div>
      </header>
      <Sound call={call} className="call-sound" />
      {left.length > 0 && (
        <div className="call-put">
          <p><strong>{left.length} {left.length === 1 ? 'thing' : 'things'} worth keeping.</strong> Change anything that isn’t right first.</p>
          <button type="button" className="btn btn-primary" onClick={all}>{target ? `Put ${left.length === 1 ? 'it' : 'all of them'} in ${target}` : 'Put them all where they belong'}</button>
        </div>
      )}
      <div className="call-cols">
        <h2>What was said</h2>
        <h2>What you keep</h2>
      </div>
      {call.lines.length > 0 ? (
        <ol className="call-lines" aria-label="Transcript">
          {lines.map((line) => {
            const kept = call.kept.filter((k) => k.line === line.id);
            return (
              <li key={line.id} ref={lit === line.id ? row : undefined} data-lit={lit === line.id || undefined} data-kept={kept.length > 0 || undefined} className={kept[0] && `tone-${keptTone[kept[0].kind]}`} style={css({ '--x': line.at / call.seconds })}>
                <p className="call-said"><span><strong>{speakerName(call, line.speaker)}</strong> {clock(line.at)}</span><Said text={line.text} title={kept[0]?.title} /></p>
                <div>
                  {kept.map((k) => <Keep key={k.id} call={call} kept={k} />)}
                  {!kept.length && <Menu label={`Keep this: “${line.text}”`} align="start" className="call-add" rows={['Keep this as', ...kinds.map((k) => ({ label: keptNames[k], onSelect: () => add(line, k) }))]}><Icon name="plus" size={14} /> Keep this</Menu>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : <p className="muted">Nothing was written down for this one.</p>}
      {call.kept.length > 0 && call.lines.length > call.kept.length && <button type="button" className="btn btn-ghost" onClick={() => setOnly(!only)}>{only ? 'Show every line' : 'Show only what you keep'}</button>}
      <label className="call-notes"><span>Your own notes</span><textarea rows={3} aria-label="My notes" placeholder="Add anything nobody said out loud" value={call.notes} onChange={(e) => editCall(call.id, { notes: e.target.value })} /></label>
    </div>
  );
}
