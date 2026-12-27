import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { Menu, Toggle } from '../components/Parts';
import { LiveSound, Sound } from '../components/Sound';
import { firstName } from '../lib/sort';
import { useStore } from '../lib/store';
import { howLong, when } from '../lib/time';
import type { Call } from '../lib/types';
import { callText, clock, keptNames, speakerName } from '../notes/audio';
import { commonLanguages, otherLanguages } from '../notes/languages';
import { models, type Quality } from '../notes/messages';
import { useRecorder } from '../notes/recording';
import '../styles/notes.css';

export function download(call: Call) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([callText(call)], { type: 'text/plain' }));
  link.download = `${call.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'notes'}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** The last choices, so coming back to this page, or trying again after a problem, doesn't start over. */
const chosen: { mic: boolean; computer: boolean; other: string; language?: string; quality: Quality } = { mic: true, computer: true, other: '', quality: 'fast' };

/** What you're about to record. Three choices, all of them already made. */
function Start() {
  const people = useStore((s) => s.people);
  const error = useRecorder((s) => s.error);
  const starting = useRecorder((s) => s.status === 'starting');
  const spoken = useStore((s) => s.calls[0]?.language ?? 'en');
  const [mic, setMic] = useState(chosen.mic);
  const [computer, setComputer] = useState(chosen.computer);
  const [other, setOther] = useState(error ? chosen.other : '');
  const [language, setLanguage] = useState(chosen.language ?? spoken);
  const [quality, setQuality] = useState<Quality>(chosen.quality);
  useEffect(() => { Object.assign(chosen, { mic, computer, other, language, quality }); }, [mic, computer, other, language, quality]);
  const begin = () => void import('../notes/recorder').then((m) => m.start({ other: other.trim(), mic, computer, language, quality }));
  const what = computer ? 'call' : 'voice note';
  return (
    <section className="n-start" aria-label="Start recording">
      <div className="n-modes" role="group" aria-label="What are you recording?">
        <button type="button" aria-pressed={computer} onClick={() => { setComputer(true); setMic(true); }}><Icon name="users" size={18} /><span>A call<small>You and the people on your screen</small></span></button>
        <button type="button" aria-pressed={!computer} onClick={() => { setComputer(false); setMic(true); }}><Icon name="mic" size={18} /><span>A room, or just me<small>Your microphone only</small></span></button>
      </div>
      <div className="n-go">
        <button type="button" className="n-record" onClick={begin} disabled={starting || (!mic && !computer)}><i aria-hidden="true" />{starting ? 'Starting' : `Record ${what === 'call' ? 'a call' : 'now'}`}</button>
        <div className="n-with">
          <input className="n-who" list="known-people" aria-label="Who is it with?" placeholder="Who is it with?" value={other} onChange={(e) => setOther(e.target.value)} />
          <datalist id="known-people">{people.map((p) => <option key={p.id} value={firstName(p.name)}>{p.name}, {p.role}</option>)}</datalist>
          <select className="place" aria-label="Language being spoken" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <optgroup label="Often used">{commonLanguages.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup>
            <optgroup label="All languages">{otherLanguages.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup>
          </select>
        </div>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {computer && <p className="hint">Your browser will ask what to share. Choose the call’s tab or your whole screen, and turn on “Also share audio”. Let people know you’re taking notes.</p>}
      <details className="n-more">
        <summary>Sound and accuracy</summary>
        <Toggle label="My microphone" on={mic} onChange={setMic} />
        <Toggle label="Sound from this computer" on={computer} onChange={setComputer} />
        <Toggle label="More accurate, a little slower" hint={`The first time, this downloads ${models[quality].size} to turn speech into text on this device.`} on={quality === 'accurate'} onChange={(on) => setQuality(on ? 'accurate' : 'fast')} />
      </details>
    </section>
  );
}

/** While it listens: the words as they arrive, beside your own notes. */
function Live() {
  const { status, callId, levels, percent, ready, waiting, sources, error, since } = useRecorder();
  const call = useStore((s) => s.calls.find((c) => c.id === callId));
  const { editCall } = useStore.getState();
  const [now, setNow] = useState(Date.now());
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [call?.lines.length]);
  if (!call) return null;
  const recording = status === 'recording';
  const rec = () => import('../notes/recorder');
  return (
    <section className="n-live" aria-labelledby="live-title">
      <header>
        <span className="rec-dot" aria-hidden="true" />
        <h2 id="live-title">{recording ? 'Listening' : 'Writing the last words'}</h2>
        <time>{recording ? clock((now - since) / 1000) : ''}</time>
        <LiveSound levels={levels} bars={48} />
        {recording
          ? <button type="button" className="btn btn-primary" onClick={() => void rec().then((m) => m.stop())}><Icon name="stop" size={15} /> Stop and save</button>
          : <button type="button" className="btn" onClick={() => void rec().then((m) => m.discardRest())}>Finish without them</button>}
      </header>
      <p className="hint" role="status">
        {recording ? `Hearing ${sources.includes('others') ? (sources.includes('me') ? 'the call and your microphone' : 'the call') : 'your microphone'}.` : `${waiting} ${waiting === 1 ? 'part' : 'parts'} left.`}
        {percent !== null && percent < 100 && ` Getting the speech model ready, ${Math.round(percent)}%. Nothing you say is lost.`}
        {ready && waiting > 2 && ` ${waiting} parts still to write down.`}
      </p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="n-cols">
        <ol className="n-lines" aria-label="Transcript" tabIndex={0}>
          {call.lines.map((l) => <li key={l.id}><span><strong>{speakerName(call, l.speaker)}</strong> {clock(l.at)}</span>{l.text}</li>)}
          {!call.lines.length && <li className="muted">The first words will appear here.</li>}
          <li ref={end} aria-hidden="true" className="n-end" />
        </ol>
        <label className="n-own"><span>Your own notes</span><textarea value={call.notes} placeholder="Anything you want to remember that nobody said out loud" onChange={(e) => editCall(call.id, { notes: e.target.value })} /></label>
      </div>
    </section>
  );
}

const count = (call: Call) => (['decision', 'step', 'idea', 'question'] as const).flatMap((kind) => { const n = call.kept.filter((k) => k.kind === kind).length; return n ? [`${n} ${(n === 1 ? keptNames[kind] : `${keptNames[kind]}s`).toLowerCase()}`] : []; }).join(', ').replace(/, ([^,]*)$/, ' and $1');

export function Notetaker() {
  const calls = useStore((s) => s.calls);
  const projects = useStore((s) => s.projects);
  const { removeCall, notify, mark } = useStore.getState();
  const { status, callId, note } = useRecorder();
  const [params] = useSearchParams();
  const [last, setLast] = useState<string | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (callId) setLast(callId); }, [callId]);
  useEffect(() => { if (params.get('start')) top.current?.scrollIntoView({ block: 'start' }); }, [params]);
  const busy = status === 'recording' || status === 'finishing';
  const saved = !busy && note === 'saved' ? calls.find((c) => c.id === last) : undefined;
  const list = calls.filter((c) => !busy || c.id !== callId);
  const about = saved && projects.find((p) => p.id === saved.project)?.name;
  return (
    <div className="notes">
      <div className="page-title-row"><h1 ref={top}>Notetaker</h1></div>
      {saved && (
        <p className="n-saved" role="status">
          <Icon name="check" size={16} />
          <span><strong>{saved.title}</strong> is saved.{saved.kept.length > 0 && ` ${count(saved)} picked out${about ? ` for ${about}` : ''}.`}</span>
          <Link to={`/notes/${saved.id}`} className="btn btn-primary btn-sm">{saved.kept.length ? 'See what to keep' : 'Read it'}</Link>
        </p>
      )}
      {busy ? <Live /> : <Start />}
      {list.length > 0 && (
        <section aria-labelledby="saved-title" className="n-library">
          <h2 id="saved-title">Saved</h2>
          <ul>
            {list.map((c) => {
              const project = projects.find((p) => p.id === c.project);
              const left = c.kept.filter((k) => !k.placed).length;
              return (
                <li key={c.id}>
                  <Link to={`/notes/${c.id}`}>
                    <strong>{c.title}<span>{when(c.at)}, {howLong(c.seconds)}</span></strong>
                    <Sound call={c} bars={64} />
                    <span className="n-kept-count">{c.kept.length ? `${c.kept.length} ${c.kept.length === 1 ? 'thing' : 'things'} kept` : 'Nothing picked out'}<span>{left ? <b>{left} to put away</b> : project ? <><i className={`dot hue-${project.hue}`} aria-hidden="true" /> {project.name}</> : ''}</span></span>
                  </Link>
                  <Menu label={`More for ${c.title}`} rows={[
                    { label: 'Download as text', icon: 'download', onSelect: () => download(c) },
                    { label: 'Delete', icon: 'trash', danger: true, onSelect: () => { const undo = mark(); removeCall(c.id); notify('Recording deleted', undo); } },
                  ]} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
