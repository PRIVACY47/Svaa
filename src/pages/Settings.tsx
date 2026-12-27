import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Defaults } from '../components/Defaults';
import { Icon } from '../components/Icon';
import { Choice, Toggle } from '../components/Parts';
import { scoresFor, secondStyle } from '../lib/scoring';
import { archetypes, questions, styleIds } from '../lib/seed';
import { QUESTIONS, sampleWork, useStore, type Work } from '../lib/store';
import { workStyles } from '../lib/workStyles';
import '../styles/setup.css';

const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => <section aria-labelledby={id}><h2 id={id}>{title}</h2><div>{children}</div></section>;

export function Settings() {
  const navigate = useNavigate();
  const s = useStore();
  const { set, setQuiz, load, clearDesk, mark, notify } = useStore.getState();
  const file = useRef<HTMLInputElement>(null);
  const [used, setUsed] = useState('');
  useEffect(() => { void navigator.storage?.estimate?.().then(({ usage }) => usage && setUsed(`${Math.max(0.1, usage / 1024 / 1024).toFixed(1)} MB`)); }, []);
  const taken = s.quiz.answers.length === questions.length;
  const scores = taken ? scoresFor(s.quiz.answers) : null;
  const second = taken ? secondStyle(s.quiz.answers, s.style) : null;
  const asked = s.asked.month === new Date().toISOString().slice(0, 7) ? s.asked.count : 0;

  const save = () => {
    const { projects, ideas, calls, people, me, style, own } = s;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ svaa: 2, projects, ideas, calls, people, me, style, own }, null, 1)], { type: 'application/json' }));
    link.download = `svaa-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const bring = async (chosen: File) => {
    try {
      const data = JSON.parse(await chosen.text()) as Work & { svaa?: number } & Pick<typeof s, 'me' | 'style' | 'own'>;
      if (data.svaa !== 2 || !Array.isArray(data.projects) || ![data.ideas, data.calls, data.people].every(Array.isArray) || data.projects.some((p) => !p?.id || !Array.isArray(p.phases) || !p.phases.length)) throw new Error('not ours');
      const undo = mark();
      load({ projects: data.projects, ideas: data.ideas, calls: data.calls, people: data.people }, false);
      set({ ...(data.me && { me: data.me }), ...(data.style in archetypes && { style: data.style }), ...(data.own && { own: data.own }) });
      notify('Your saved copy is open', undo);
    } catch { notify('That file isn’t a copy saved from Svaa'); }
  };
  return (
    <div className="settings">
      <div className="page-title-row"><h1>Settings</h1></div>
      <Part id="you" title="You">
        <div className="form-two">
          <label className="label">Name<input className="field" autoComplete="name" value={s.me.name} onChange={(e) => set({ me: { ...s.me, name: e.target.value } })} /></label>
          <label className="label">What you do<input className="field" value={s.me.role} onChange={(e) => set({ me: { ...s.me, role: e.target.value } })} /></label>
        </div>
      </Part>
      <Part id="work" title="How Svaa works for you">
        <div className="styles" role="radiogroup" aria-label="Your work style">
          {styleIds.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={id === s.style} onClick={() => set({ style: id })}><Icon name={workStyles[id].icon} size={19} /><span><strong>{archetypes[id].name}</strong>{workStyles[id].moves} on Home</span>
              {scores && <small>{scores[id]} {scores[id] === 1 ? 'point' : 'points'}{id === second ? ', your second' : ''}</small>}</button>
          ))}
        </div>
        <p><button type="button" className="btn" onClick={() => { setQuiz({ index: 0, answers: [], result: null }); navigate('/setup'); }}>{taken ? 'Answer the questions again' : 'Answer ten questions instead'}</button></p>
        <Defaults />
        {Object.keys(s.own).length > 0 && <p><button type="button" className="btn btn-ghost" onClick={() => set({ own: {} })}><Icon name="refresh" size={15} /> Back to what suits a {archetypes[s.style].name}</button></p>}
      </Part>
      <Part id="comfort" title="Comfort">
        <div className="toggle"><span>Light or dark</span><Choice label="Light or dark" value={s.theme ?? 'system'} options={[['system', 'Like my device'], ['light', 'Light'], ['dark', 'Dark']]} onChange={(v) => set({ theme: v === 'system' ? null : v })} /></div>
        <div className="toggle"><span>Movement</span><Choice label="Movement" value={s.motion ?? 'system'} options={[['system', 'Like my device'], ['full', 'Full'], ['calm', 'Softer'], ['off', 'None']]} onChange={(v) => set({ motion: v === 'system' ? null : v })} /></div>
        <Toggle label="Larger text" on={s.text === 'large'} onChange={(on) => set({ text: on ? 'large' : 'normal' })} />
        <Toggle label="Stronger contrast" on={s.contrast === 'more'} onChange={(on) => set({ contrast: on ? 'more' : 'normal' })} />
        <Toggle label="Dots behind the canvas" on={s.grid} onChange={(grid) => set({ grid })} />
      </Part>
      <Part id="plan" title="Plan">
        <p>While Svaa is being built, everything in Pro is open to you.</p>
        <div className="usage"><span>Questions to Svaa AI this month</span><strong>{asked} of {QUESTIONS.toLocaleString()}</strong><i aria-hidden="true"><b style={{ width: `${Math.min(100, (asked / QUESTIONS) * 100)}%` }} /></i></div>
      </Part>
      <Part id="data" title="Your work">
        <p>Everything is kept in this browser{used && ` and takes up ${used}`}. Save a copy before you clear your browser or move to another computer. Attached files aren’t part of the copy.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={save}><Icon name="download" size={15} /> Save a copy</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}><Icon name="upload" size={15} /> Open a saved copy</button>
          <input ref={file} type="file" accept="application/json,.json" hidden data-testid="open-copy" onChange={(e) => { const chosen = e.target.files?.[0]; if (chosen) void bring(chosen); e.target.value = ''; }} />
        </div>
        <div className="actions settings-more">
          <button type="button" className="btn btn-ghost" onClick={() => { const undo = mark(); load(sampleWork(), true); notify('The example workspace is open', undo); }}>Open the example workspace</button>
          <button type="button" className="btn btn-ghost menu-danger" onClick={() => { const undo = mark(); clearDesk(s.style); notify('Your desk is empty', undo); }}>Clear everything</button>
        </div>
      </Part>
    </div>
  );
}
