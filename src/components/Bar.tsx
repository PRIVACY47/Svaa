import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { isQuestion } from '../lib/ask';
import { canDictate, useDictation } from '../lib/dictation';
import { useMedia } from '../lib/media';
import { suggest } from '../lib/sort';
import { useDefaults, useStore } from '../lib/store';
import { useAsking, useWorld } from '../lib/useWorld';
import { ideaTags } from '../lib/workStyles';
import { clock } from '../notes/audio';
import { useRecorder } from '../notes/recording';
import { Icon } from './Icon';
import { PlacePicker } from './Parts';
import { LiveSound } from './Sound';

/** Puts the cursor in the bar, from anywhere. */
export const focusBar = () => document.getElementById('bar-text')?.focus();

/** While recording, the bar is the recorder, so it stays in reach on every screen. */
function Recording() {
  const { status, since, levels, waiting } = useRecorder();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const stop = () => void import('../notes/recorder').then((m) => m.stop());
  return (
    <div className="bar bar-rec" role="group" aria-label="Recording">
      <span className="rec-dot" aria-hidden="true" />
      <span className="bar-time">{status === 'recording' ? clock((now - since) / 1000) : status === 'finishing' ? `Writing the last words${waiting > 1 ? `, ${waiting} parts left` : ''}` : 'Starting'}</span>
      {status === 'recording' && <LiveSound levels={levels} />}
      <Link to="/notes" className="btn btn-ghost btn-sm" aria-label="Recording. Open the Notetaker">Open</Link>
      {status === 'recording' && <button type="button" className="btn btn-primary btn-sm" onClick={stop}><Icon name="stop" size={14} /> Stop and save</button>}
    </div>
  );
}

/**
 * One place to put anything. A question goes to Svaa AI; anything else is kept, in Ideas or in the
 * project it seems to belong to. It decides as you type, and you can always choose the other.
 */
export function Bar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const world = useWorld();
  const { tag: usual, bigBar } = useDefaults();
  const small = useMedia('(max-width: 620px)');
  const recording = useRecorder((s) => s.status !== 'idle');
  const { addIdea, placeIdea, notify, mark } = useStore.getState();
  const send = useAsking((s) => s.send);
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<'ask' | 'keep' | null>(null);
  const [place, setPlace] = useState<string | null | undefined>(undefined);
  const [tag, setTag] = useState(usual);
  const [spoken, setSpoken] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const voice = useDictation((piece) => { setSpoken(true); setText((now) => (now.trim() ? `${now.trimEnd()} ${piece}` : piece)); });
  const here = world.projects.find((p) => pathname.startsWith(`/project/${p.id}`));

  useEffect(() => setTag(usual), [usual]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = '0';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  if (recording) return <Recording />;
  const value = [text.trim(), voice.interim].filter(Boolean).join(' ');
  const mode = chosen ?? (isQuestion(value) ? 'ask' : 'keep');
  const fit = value && mode === 'keep' ? (here ? { project: here, why: [] as string[] } : suggest(value, world.projects, world.people)) : null;
  const target = place === undefined ? (here ? here.id : null) : place;
  const clear = () => { voice.stop(); setText(''); setChosen(null); setPlace(undefined); setSpoken(false); setTag(usual); };

  const keep = (to: string | null) => {
    const undo = mark();
    const id = addIdea(value, tag, spoken ? 'spoken' : 'typed');
    if (to) placeIdea(id, to);
    notify(to ? `Added to ${world.projects.find((p) => p.id === to)!.name}` : 'Saved in Ideas', undo);
    clear();
  };
  const question = () => {
    send(value, here?.id);
    if (!here) navigate('/ask');
    clear();
  };
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!value) { box.current?.focus(); return; }
    if (mode === 'ask') question(); else keep(target);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') { if (text) clear(); else box.current?.blur(); }
  };

  return (
    <form className="bar" data-open={!!value || voice.listening || undefined} data-big={bigBar || undefined} onSubmit={submit} aria-label="Keep a thought or ask Svaa">
      {value && (
        <div className="bar-top">
          <div className="tabs" role="group" aria-label="What to do with this">
            <button type="button" aria-pressed={mode === 'keep'} onClick={() => setChosen('keep')}>Keep it</button>
            <button type="button" aria-pressed={mode === 'ask'} onClick={() => setChosen('ask')}>Ask Svaa</button>
          </div>
          {mode === 'keep' ? (
            <div className="bar-where">
              <PlacePicker label="Where to keep it" value={target} projects={world.projects.filter((p) => !p.parked)} onChange={setPlace} />
              {!here && fit && target !== fit.project.id && (
                <button type="button" className="chip-choice bar-fit" title={`You mentioned ${fit.why.join(' and ')}`} onClick={() => setPlace(fit.project.id)}>
                  <i className={`dot hue-${fit.project.hue}`} aria-hidden="true" />Looks like {fit.project.name}
                </button>
              )}
              {!target && (
                <select className="place" aria-label="Label" value={tag} onChange={(e) => setTag(e.target.value)}>
                  {[...new Set([...ideaTags, tag])].map((t) => <option key={t}>{t}</option>)}
                </select>
              )}
            </div>
          ) : <p className="bar-scope">{here ? `In ${here.name}` : 'Across all your projects'}</p>}
        </div>
      )}
      {voice.error && <p role="alert" className="form-error">{voice.error}</p>}
      <div className="bar-row">
        <button type="button" className="bar-mic" data-on={voice.listening || undefined} onClick={voice.toggle} disabled={!canDictate} aria-pressed={voice.listening}
          aria-label={voice.listening ? 'Stop voice typing' : 'Speak instead of typing'} title={canDictate ? 'Speak instead of typing' : 'Voice typing isn’t available in this browser. Try Chrome or Edge.'}>
          <Icon name={voice.listening ? 'stop' : 'mic'} size={18} />
        </button>
        <label className="sr-only" htmlFor="bar-text">What’s on your mind?</label>
        <textarea id="bar-text" ref={box} rows={1} aria-keyshortcuts="Control+J Meta+J"
          placeholder={voice.listening ? voice.interim || 'Listening' : bigBar ? 'Put anything here. Sorting can wait.' : small ? 'Add a thought, or ask' : here ? `Add to ${here.name}, or ask about it` : 'Keep a thought, or ask about your work'}
          value={text} onChange={(e) => setText(e.target.value)} onKeyDown={keys} />
        {value
          ? <button type="submit" className="bar-go" aria-label={mode === 'ask' ? 'Ask Svaa' : 'Keep it'}><Icon name={mode === 'ask' ? 'arrowUp' : 'check'} size={18} /></button>
          : <><kbd className="hide-small" aria-hidden="true">Ctrl J</kbd><Link to="/notes?start=1" className="bar-record"><i aria-hidden="true" /><span>Record</span></Link></>}
      </div>
    </form>
  );
}
