import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { Choice, Menu, Ring } from '../components/Parts';
import { ProjectForm, useProjectRows } from '../components/ProjectForm';
import { useDefaults, useProject, useStore } from '../lib/store';
import { HOUR, when } from '../lib/time';
import { findCard, nextStep, phaseOf, toggleStep } from '../lib/work';
import { useAsking } from '../lib/useWorld';
import { AskPanel } from '../workspace/AskPanel';
import { Tick } from '../workspace/CardView';
import { DocumentView } from '../workspace/DocumentView';
import { FilesView } from '../workspace/FilesView';
import { MapView } from '../workspace/MapView';
import { PhaseEditor, Phases } from '../workspace/PhaseEditor';
import { ShareDialog } from '../workspace/ShareDialog';
import { StepsView } from '../workspace/StepsView';
import { useUndo, WorkspaceContext } from '../workspace/project';
import type { Project } from '../lib/types';
import '../styles/workspace.css';

const Canvas = lazy(() => import('../workspace/Canvas').then((m) => ({ default: m.Canvas })));
export const views = [['canvas', 'Canvas'], ['map', 'Map'], ['steps', 'Steps'], ['document', 'Document'], ['files', 'Files']] as const;
export type ViewName = (typeof views)[number][0];

function Open({ project, view }: { project: Project; view: ViewName }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const people = useStore((s) => s.people);
  const focus = useStore((s) => s.focus);
  const defaults = useDefaults();
  const { change, set } = useStore.getState();
  const { panel, setPanel, send } = useAsking();
  const [dialog, setDialog] = useState<'edit' | 'phases' | 'share' | 'note' | null>(null);
  const [note, setNote] = useState('');
  const { undo, redo } = useUndo(project.id);
  const lit = params.get('card');
  const go = (to: ViewName) => navigate(`/project/${project.id}/${to}`, { replace: true });

  // Arriving counts as opening it. Focus starts the way this person likes to work.
  useEffect(() => { change(project.id, (p) => ({ ...p, opened: Date.now(), before: Date.now() - p.opened > HOUR ? p.opened : p.before ?? p.opened })); set({ focus: defaults.focus }); setPanel(false); }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // A link to a card opens the phase it's in.
  useEffect(() => { const found = lit && findCard(project, lit); if (found && found.phase.id !== project.here) change(project.id, (p) => ({ ...p, here: found.phase.id })); }, [lit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as Element).closest?.('input, textarea, [contenteditable]')) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo?.(); }
      if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo?.(); }
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  });
  const rows = useProjectRows(project, () => setDialog('edit'), true);
  const workspace = useMemo(() => ({
    project, people, undo, redo, lit,
    edit: (fn: (p: Project) => Project, what?: string) => change(project.id, fn, what),
    show: (card: string) => navigate(`/project/${project.id}/canvas?card=${card}`),
  }), [project, people, undo, redo, lit, change, navigate]);
  const next = nextStep(project);
  const phase = phaseOf(project);

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div className={`pj hue-${project.hue}`} data-view={view}>
        <div className="pj-head">
        <header className="pj-top">
          <div className="pj-name"><Ring project={project} size={20} /><h1>{project.name}</h1><span>{project.company}</span></div>
          <Choice label="View" className="pj-views" value={view} options={views} onChange={go} />
          <div className="pj-do">
            <button type="button" className="btn btn-ghost btn-sm" aria-pressed={panel} data-on={panel || undefined} onClick={() => setPanel(!panel)}><Icon name="sparkles" size={16} /><span>Ask</span></button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog('share')}><Icon name="share" size={16} /><span>Share</span></button>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-pressed={focus} aria-label={focus ? 'Leave focus' : 'Focus'} title={focus ? 'Leave focus' : 'Focus'} onClick={() => set({ focus: !focus })}><Icon name={focus ? 'shrink' : 'expand'} size={16} /></button>
            <Menu label="More for this project" rows={[
              { label: 'Catch me up', icon: 'clock', onSelect: () => send('Catch me up', project.id) },
              { label: 'Leave a note for next time', icon: 'feather', onSelect: () => { setNote(project.note?.text ?? ''); setDialog('note'); } },
              { label: 'Change the phases', icon: 'branch', onSelect: () => setDialog('phases') }, null, ...rows,
            ]} />
          </div>
        </header>
        <Phases project={project} onEdit={() => setDialog('phases')} onPick={(id) => { change(project.id, (x) => ({ ...x, here: id })); if (view === 'map' || view === 'files') go('canvas'); else if (lit) go(view); }} />
        </div>
        {project.note && !focus && <div className="pj-note"><p><span>You left this {when(project.note.at).toLowerCase()}:</span> {project.note.text}</p><button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Done with this note" onClick={() => change(project.id, (p) => ({ ...p, note: undefined }))}><Icon name="x" size={15} /></button></div>}
        {focus && next && <div className="pj-focus"><Tick label={next.card.title} onClick={() => change(project.id, (p) => toggleStep(p, next.card.id), `You finished “${next.card.title}”`)} /><p><span>Right now</span>{next.card.title}</p></div>}
        <div className="pj-body">
          <div className="pj-main" data-canvas={view === 'canvas' || undefined}>
            {view === 'canvas' ? <Suspense fallback={<p className="muted pj-wait" role="status">Opening the canvas</p>}><Canvas phase={phase} /></Suspense>
              : view === 'map' ? <MapView /> : view === 'steps' ? <StepsView /> : view === 'document' ? <DocumentView /> : <FilesView />}
          </div>
          {panel && <AskPanel project={project} />}
        </div>
      </div>
      <Modal open={dialog === 'edit'} onClose={() => setDialog(null)} title={project.name} description="Name, purpose and colour"><ProjectForm project={project} onDone={() => setDialog(null)} /></Modal>
      <Modal open={dialog === 'phases'} onClose={() => setDialog(null)} title="Phases" description="Rename them, move them, add your own."><PhaseEditor project={project} onSave={(fn) => change(project.id, fn, 'You changed the phases')} onDone={() => setDialog(null)} /></Modal>
      <Modal open={dialog === 'share'} onClose={() => setDialog(null)} title={`Share ${project.name}`} description="Show it to someone, or let them make their own copy."><ShareDialog project={project} /></Modal>
      <Modal open={dialog === 'note'} onClose={() => setDialog(null)} title="For next time" description="Where were you, and what comes next? You’ll see it when you come back.">
        <form className="form" onSubmit={(e) => { e.preventDefault(); change(project.id, (p) => ({ ...p, note: note.trim() ? { text: note.trim(), at: Date.now() } : undefined }), note.trim() ? 'You left a note for next time' : undefined); setDialog(null); }}>
          <textarea className="field" rows={4} autoFocus aria-label="Note for next time" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="form-end"><button type="submit" className="btn btn-primary">Save note</button></div>
        </form>
      </Modal>
    </WorkspaceContext.Provider>
  );
}

export function ProjectPage() {
  const { id, view } = useParams();
  const [params] = useSearchParams();
  const project = useProject(id);
  const { view: usual } = useDefaults();
  if (!project) return <div className="page"><div className="page-title-row"><h1>This project isn’t here any more.</h1><Link to="/projects" className="btn">Back to Projects</Link></div></div>;
  if (!views.some(([v]) => v === view)) return <Navigate replace to={`/project/${project.id}/${params.get('card') ? 'canvas' : usual}${params.size ? `?${params}` : ''}`} />;
  return <Open key={project.id} project={project} view={view as ViewName} />;
}
