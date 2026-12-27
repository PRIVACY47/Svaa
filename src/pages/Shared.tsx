import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Choice, Ring } from '../components/Parts';
import { LogoMark } from '../components/Thread';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { isLocked, unpack, type Shared as Opened } from '../lib/share';
import { useStore } from '../lib/store';
import { shortDate } from '../lib/time';
import { findCard, phaseOf } from '../lib/work';
import { DocumentView } from '../workspace/DocumentView';
import { MapView } from '../workspace/MapView';
import { Phases } from '../workspace/PhaseEditor';
import { StepsView } from '../workspace/StepsView';
import { WorkspaceContext } from '../workspace/project';
import '../styles/app.css';
import '../styles/workspace.css';

const Canvas = lazy(() => import('../workspace/Canvas').then((m) => ({ default: m.Canvas })));
const views = [['canvas', 'Canvas'], ['map', 'Map'], ['steps', 'Steps'], ['document', 'Document']] as const;

/** What someone sees when they open a link you shared. They can look at all of it and change none of it. */
export function Shared() {
  const { payload = '' } = useParams();
  const navigate = useNavigate();
  const [open, setOpen] = useState<Opened | null>(null);
  const [state, setState] = useState<'opening' | 'locked' | 'wrong' | 'broken'>(isLocked(payload) ? 'locked' : 'opening');
  const [password, setPassword] = useState('');
  const [view, setView] = useState<(typeof views)[number][0]>('canvas');
  const [here, setHere] = useState('');
  const [lit, setLit] = useState<string | null>(null);
  useEffect(() => { if (!isLocked(payload)) unpack(payload).then(setOpen, () => setState('broken')); }, [payload]);
  useEffect(() => { if (open) document.title = `${open.project.name} · Svaa`; }, [open]);
  const project = useMemo(() => open && { ...open.project, here: here || open.project.here }, [open, here]);
  const workspace = useMemo(() => project && open && { project, people: open.people, lit, show: (id: string) => { setHere(findCard(project, id)?.phase.id ?? project.here); setLit(id); setView('canvas'); } }, [project, open, lit]);
  const unlock = (e: FormEvent) => { e.preventDefault(); unpack(payload, password).then(setOpen, () => setState('wrong')); };
  const copy = () => { const id = useStore.getState().addProject(open!.project, open!.people); useStore.getState().set({ onboarded: true }); navigate(`/project/${id}`); };

  if (!project || !workspace || !open) return (
    <main className="gate"><Link to="/" className="brand"><LogoMark /> <span className="brand-name">Svaa</span></Link>
      {state === 'broken' ? <><h1>This link is incomplete.</h1><p>Part of it may be missing. Ask for it again, and open it in one piece.</p></>
        : state === 'opening' ? <p role="status">Opening the project</p>
          : <form onSubmit={unlock}><h1>This project has a password.</h1><p>The person who sent you the link has it.</p><div><input className="field" type="password" autoFocus aria-label="Password" aria-invalid={state === 'wrong'} value={password} onChange={(e) => { setPassword(e.target.value); setState('locked'); }} /><button type="submit" className="btn btn-primary" disabled={!password}>Open</button></div>{state === 'wrong' && <p role="alert" className="form-error">That isn’t the password. Check for a space at the end.</p>}</form>}
    </main>
  );
  return (
    <WorkspaceContext.Provider value={workspace}>
      <main className={`pj pj-shared hue-${project.hue}`} data-view={view}>
        <div className="pj-head">
          <header className="pj-top">
            <div className="pj-name"><Ring project={project} size={20} /><h1>{project.name}</h1><span>from {open.from}, as it was on {shortDate(open.at)}</span></div>
            <Choice label="View" className="pj-views" value={view} options={views} onChange={(v) => { setLit(null); setView(v); }} />
            <div className="pj-do"><ThemeSwitch />{open.copy && <button type="button" className="btn btn-primary btn-sm btn-copy" onClick={copy}>Make my own copy</button>}</div>
          </header>
          <Phases project={project} onPick={(id) => { setHere(id); setLit(null); if (view === 'map') setView('canvas'); }} />
        </div>
        <div className="pj-body"><div className="pj-main" data-canvas={view === 'canvas' || undefined}>
          {view === 'canvas' ? <Suspense fallback={<p className="muted pj-wait" role="status">Opening the canvas</p>}><Canvas phase={phaseOf(project)} /></Suspense> : view === 'map' ? <MapView /> : view === 'steps' ? <StepsView /> : <DocumentView />}
        </div></div>
      </main>
    </WorkspaceContext.Provider>
  );
}
