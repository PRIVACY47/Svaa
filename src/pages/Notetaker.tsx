import { useState } from 'react';
import { Icon } from '../components/Icon';
import { getBoard, nextSpot, setBoard } from '../lib/board';
import { currentStage, shorten } from '../lib/project';
import { useStore } from '../lib/store';
import type { Meeting } from '../lib/types';
import { clock, speakerName, transcriptText } from '../notes/audio';
import { commonLanguages, otherLanguages } from '../notes/languages';
import { models, type Quality } from '../notes/messages';
import { discardRest, start, stop } from '../notes/recorder';
import { useRecorder } from '../notes/recording';

const canRecord = !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode === 'function' && typeof Worker === 'function';
// Phones cannot share their system audio with a web page.
const canShare = !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad/i.test(navigator.userAgent);

function Setup() {
  const { status, error, note } = useRecorder();
  const [mic, setMic] = useState(true);
  const [computer, setComputer] = useState(false);
  const [language, setLanguage] = useState('en');
  const [quality, setQuality] = useState<Quality>('fast');

  return (
    <form className="card card-glow grid gap-4 p-6" onSubmit={(e) => { e.preventDefault(); void start({ mic, computer: computer && canShare, language, quality }); }}>
      <h2 className="m-0">Take notes</h2>
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 font-semibold">Listen to</legend>
        <label className="pick">
          <input type="checkbox" checked={mic} onChange={() => setMic(!mic)} />
          <span><strong className="block">My microphone</strong><span className="text-sm text-muted">Your voice, and anyone in the room.</span></span>
        </label>
        <label className="pick">
          <input type="checkbox" checked={computer && canShare} disabled={!canShare} onChange={() => setComputer(!computer)} />
          <span>
            <strong className="block">Computer audio</strong>
            <span className="text-sm text-muted">
              {canShare
                ? 'The other people in a call. In Chrome or Edge, choose the entire screen or the meeting tab and turn on “Also share audio”. Headphones stop your microphone hearing them twice.'
                : 'Not available on this device. Use Chrome or Edge on a computer.'}
            </span>
          </span>
        </label>
      </fieldset>
      <label className="grid gap-1 font-semibold">Language being spoken
        <select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <optgroup label="Common">{commonLanguages.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup>
          <optgroup label="All languages">{otherLanguages.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup>
        </select>
      </label>
      <label className="grid gap-1 font-semibold">Quality
        <select className="field" value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
          {Object.entries(models).map(([key, m]) => <option key={key} value={key}>{m.label} ({m.size})</option>)}
        </select>
        <span className="text-sm font-normal text-muted">The speech model is downloaded from Hugging Face the first time. Words can take ten seconds or more to appear. Languages other than English are usually less accurate, especially with “Faster”.</span>
      </label>
      <p className="m-0 text-sm"><strong>Tell everyone before you record.</strong> Speech is turned into text on this device. Audio is not saved or uploaded.</p>
      {!canRecord && <p role="alert" className="form-error">This browser cannot record. Try a current Chrome or Edge.</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      <p role="status" className="m-0 text-sm text-muted">{note}</p>
      <button type="submit" className="btn btn-primary" disabled={!canRecord || status !== 'idle' || (!mic && !(computer && canShare))}>
        <Icon name="mic" /> {status === 'starting' ? 'Starting…' : 'Start notes'}
      </button>
    </form>
  );
}

function Live() {
  const { status, percent, ready, waiting, sources, error } = useRecorder();
  const state = status === 'finishing' ? 'Writing down the last parts' : 'Listening';
  return (
    <section className="card card-glow grid gap-3 p-6" aria-labelledby="live-title">
      <h2 id="live-title" className="m-0 flex items-center gap-3">
        {status === 'recording' && <span className="rec-dot" aria-hidden="true" />}{state}
      </h2>
      {sources.length > 0 && <p className="m-0">Hearing: {sources.map((s) => (s === 'me' ? 'your microphone' : 'computer audio')).join(' and ')}.</p>}
      {!ready && (
        <label className="grid gap-1 text-sm font-semibold">Getting the speech model ready{percent ? `: ${percent}%` : '…'}
          <progress className="load" max={100} value={percent ?? undefined} />
        </label>
      )}
      <p role="status" className="m-0 text-sm text-muted">
        {waiting ? `${waiting} ${waiting === 1 ? 'part' : 'parts'} waiting to be written down.` : 'Words appear after each pause.'}
      </p>
      {error && <p role="alert" className="form-error">{error}</p>}
      {status === 'recording'
        ? <button type="button" className="btn btn-primary" onClick={stop}>Stop and save</button>
        : <button type="button" className="btn" onClick={discardRest}>Save what is written so far</button>}
    </section>
  );
}

function Saved({ meeting, live }: { meeting: Meeting; live: boolean }) {
  const projects = useStore((s) => s.projects);
  const { updateMeeting, removeMeeting, addThought, updateProject, notify } = useStore.getState();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const empty = !meeting.lines.length && !meeting.notes.trim();
  const everything = () => [meeting.notes.trim(), ...meeting.lines.map((l) => `${speakerName[l.speaker]}: ${l.text}`)].filter(Boolean).join('\n');

  const toProject = () => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return;
    const stage = currentStage(project);
    updateProject(project.id, (p) => {
      const board = getBoard(p, stage);
      const card = { id: crypto.randomUUID(), type: 'note', title: meeting.title, content: shorten(everything(), 600), ...nextSpot(board.cards.length) };
      return setBoard(p, stage, { ...board, cards: [...board.cards, card] }, 'You added meeting notes to the canvas');
    });
    notify(`Added to ${project.title} · ${project.stages[stage].name}`);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([transcriptText(meeting)], { type: 'text/plain;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `${meeting.title.replace(/[^\p{L}\p{N}]+/gu, '-') || 'notes'}.txt` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const remove = () => {
    removeMeeting(meeting.id);
    notify('Notes deleted', () => useStore.getState().restoreMeeting(meeting));
  };

  return (
    <article className="card grid gap-3 p-5" aria-label={meeting.title}>
      <label className="grid gap-1 text-sm font-semibold">Title
        <input className="field" value={meeting.title} onChange={(e) => updateMeeting(meeting.id, { title: e.target.value })} />
      </label>
      <p className="m-0 text-sm text-muted">{meeting.date}</p>
      {meeting.lines.length ? (
        <ol className="transcript" aria-label="Transcript" tabIndex={0}>
          {[...meeting.lines].sort((a, b) => a.at - b.at).map((l) => (
            <li key={l.id}>
              <span className="text-sm text-muted">{clock(l.at)}</span>
              <p className="m-0" lang={meeting.language} dir="auto"><strong>{speakerName[l.speaker]}:</strong> {l.text}</p>
            </li>
          ))}
        </ol>
      ) : <p className="m-0 text-muted">{live ? 'Nothing written down yet.' : 'No speech was picked up.'}</p>}
      <label className="grid gap-1 text-sm font-semibold">My notes
        <textarea className="field" rows={3} value={meeting.notes} placeholder="Add your own points…" onChange={(e) => updateMeeting(meeting.id, { notes: e.target.value })} />
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <button type="button" className="btn" disabled={empty} onClick={download}>Download text</button>
        <button type="button" className="btn" disabled={empty} onClick={() => { addThought(shorten(`${meeting.title}\n${everything()}`, 600), 'Loose idea'); notify('Saved to your ideas'); }}>Save to Ideas</button>
        {!live && <button type="button" className="btn" onClick={remove}>Delete</button>}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold">Project
          <select className="field" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
        <button type="button" className="btn" disabled={empty || !projectId} onClick={toProject}>Add to canvas</button>
      </div>
    </article>
  );
}

export function Notetaker() {
  const meetings = useStore((s) => s.meetings);
  const status = useRecorder((s) => s.status);
  const current = useRecorder((s) => s.meetingId);
  const busy = status === 'recording' || status === 'finishing';
  return (
    <>
      <p className="eyebrow m-0">Meetings and loose talk</p>
      <h1 className="mt-3 mb-2">Note<span className="aurora-text">taker</span></h1>
      <p className="mt-0 mb-8 text-muted">Writes down what is said, by you and by the others in a call, and keeps it as notes.</p>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {busy ? <Live /> : <Setup />}
        <section className="grid min-w-0 gap-4" aria-labelledby="saved-title">
          <h2 id="saved-title" className="m-0">Saved notes</h2>
          {meetings.map((m) => <Saved key={m.id} meeting={m} live={busy && m.id === current} />)}
          {!meetings.length && <p className="m-0 text-muted">Your notes will appear here.</p>}
        </section>
      </div>
    </>
  );
}
