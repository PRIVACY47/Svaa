import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { Modal } from '../components/Modal';
import { useMotionLevel } from '../lib/appearance';
import { getBoard, nextSpot, setBoard, toggleStep } from '../lib/board';
import { IMAGE_TYPE } from '../lib/build';
import { readFiles } from '../lib/files';
import { currentStage, progress } from '../lib/project';
import { useStore } from '../lib/store';
import type { Card, Project, SourceRef } from '../lib/types';
import { Assistant, type AssistantTab } from '../workspace/Assistant';
import { Canvas } from '../workspace/Canvas';
import { WorkspaceContext, type Workspace } from '../workspace/context';
import { CardForm, PlanForm, ShareDialog, StagesForm } from '../workspace/Dialogs';
import { Library } from '../workspace/Library';
import { Checklist, DocumentView, MindMap } from '../workspace/Views';

const views = [['canvas', 'Canvas'], ['map', 'Mind map'], ['checklist', 'Checklist'], ['document', 'Document']] as const;
type Dialog = { kind: 'card'; card: Partial<Card> } | { kind: 'plan' } | { kind: 'stages' } | null;

export function ProjectPage() {
  const { id, tab } = useParams();
  const project = useStore((s) => s.projects.find((p) => p.id === id));
  if (!project) return <><h1>Project not found</h1><Link to="/projects" className="btn">All projects</Link></>;
  // Older links: steps are now the checklist view.
  if (tab === 'steps') return <Navigate to={`/project/${project.id}/canvas?view=checklist`} replace />;
  if (tab && tab !== 'canvas' && tab !== 'library') return <Navigate to={`/project/${project.id}/canvas`} replace />;
  return <Opened key={project.id} project={project} library={tab === 'library'} />;
}

function Opened({ project, library }: { project: Project; library: boolean }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const level = useMotionLevel();
  const { updateProject, openProject, notify } = useStore.getState();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [assistant, setAssistant] = useState<AssistantTab | null>(null);
  const [sharing, setSharing] = useState(false);

  const view = views.find(([key]) => key === params.get('view'))?.[0] ?? 'canvas';
  const wanted = params.get('card');
  const holding = Object.entries(project.nodes).find(([, cards]) => cards.some((c) => c.id === wanted));
  const stage = holding ? Number(holding[0]) : currentStage(project);
  const board = getBoard(project, stage);

  useEffect(() => { openProject(project.id, stage); }, [project.id, stage, openProject]);
  useEffect(() => {
    if (params.get('assistant') !== 'catchup') return;
    setAssistant('catchup');
    setParams({}, { replace: true });
  }, [params, setParams]);

  // Highlights the step or card a source link pointed to, outside the canvas.
  useEffect(() => {
    const step = params.get('step');
    if (!step && !(wanted && view !== 'canvas')) return;
    const timer = setTimeout(() => {
      const element = document.querySelector<HTMLElement>(step ? `[data-step="${CSS.escape(step)}"] input` : `[data-card="${CSS.escape(wanted!)}"]`);
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: 'center' });
    }, 450);
    return () => clearTimeout(timer);
  }, [params, view, wanted]);

  const showView = (next: string) => {
    const apply = () => setParams(next === 'canvas' ? {} : { view: next }, { replace: true });
    // Cards morph into their new places where the browser supports it.
    if (level === 'full' && document.startViewTransition) document.startViewTransition(() => flushSync(apply));
    else apply();
  };
  const showStage = (next: number) => {
    openProject(project.id, next);
    setParams(view === 'canvas' ? {} : { view }, { replace: true });
  };

  const attach = async (list: Iterable<File>) => {
    const files = await readFiles(list);
    if (!files.length) return;
    updateProject(project.id, (p) => {
      const current = getBoard(p, stage);
      const cards = [...current.cards];
      for (const f of files) {
        const size = `${Math.max(1, Math.round(f.size / 1024))} KB`;
        cards.push({ id: crypto.randomUUID(), type: IMAGE_TYPE.test(f.type) ? 'image' : 'file', title: f.name, content: `${size} · Local reference`, preview: f.preview, ...nextSpot(cards.length) });
      }
      const withFiles = { ...p, files: [...files.map((f) => [f.name, `${Math.max(1, Math.round(f.size / 1024))} KB`, 'You · Just now']), ...p.files] };
      return setBoard(withFiles, stage, { ...current, cards }, `You attached ${files.length === 1 ? files[0].name : `${files.length} files`}`);
    });
    notify('Added to canvas and library');
  };

  const openSource = (ref: SourceRef) => {
    setAssistant(null);
    if (ref.tab === 'library') { navigate(`/project/${project.id}/library?file=${ref.index}`); return; }
    if (ref.tab === 'steps') {
      const step = project.steps.find((s) => s.name === ref.name);
      if (step) openProject(project.id, project.stages.findIndex((s) => s.name === step.stage));
      navigate(`/project/${project.id}/canvas?view=checklist${ref.name ? `&step=${encodeURIComponent(ref.name)}` : ''}`);
      return;
    }
    const found = Object.entries(project.nodes).find(([, cards]) => cards.some((c) => c.id === ref.id));
    if (!found) { notify('That canvas card was removed'); return; }
    openProject(project.id, Number(found[0]));
    navigate(`/project/${project.id}/canvas?card=${ref.id}`);
  };

  const workspace: Workspace = {
    project,
    stage,
    highlight: wanted,
    editCard: (card) => setDialog({ kind: 'card', card }),
    editPlan: () => setDialog({ kind: 'plan' }),
    toggleStep: (index) => updateProject(project.id, (p) => toggleStep(p, index)),
    toggleTick: (card, line) => updateProject(project.id, (p) => {
      const current = getBoard(p, stage);
      return setBoard(p, stage, { ...current, cards: current.cards.map((c) => (c.id === card.id ? { ...c, ticks: { ...c.ticks, [line]: !c.ticks?.[line] } } : c)) });
    }),
  };
  const add = (type: string) => setDialog({ kind: 'card', card: { type } });
  const close = () => setDialog(null);

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div className="workspace">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow m-0">{project.category} · {progress(project)}% complete</p>
            <h1 className="mt-2 mb-0 break-words">{project.title}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {library
              ? <Link className="btn" to={`/project/${project.id}/canvas`}>Back to canvas</Link>
              : <Link className="btn" to={`/project/${project.id}/library`}>Library</Link>}
            <button type="button" className="btn" onClick={() => setSharing(true)}>Share</button>
            <button type="button" className="btn btn-primary" onClick={() => setAssistant('ask')}>✦ Ask AI</button>
          </div>
        </header>

        {library ? <Library project={project} wanted={params.get('file')} /> : (
          <>
            <nav className="phases" aria-label="Phases">
              <ol>
                {project.stages.map((s, i) => {
                  const steps = project.steps.filter((x) => x.stage === s.name);
                  const done = steps.filter((x) => x.done).length;
                  return (
                    <li key={s.name}>
                      <button type="button" aria-current={i === stage ? 'step' : undefined} onClick={() => showStage(i)}>
                        {i === stage && <motion.span layoutId="phase-glow" className="phase-glow" aria-hidden="true" />}
                        <span className="phase-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                        <span className="phase-name">{s.name}</span>
                        <span className="phase-count">{done}/{steps.length}<span className="sr-only"> steps done</span></span>
                        <span className="phase-meter" aria-hidden="true"><span style={{ width: `${steps.length ? (done / steps.length) * 100 : 0}%` }} /></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className="btn" onClick={() => setDialog({ kind: 'stages' })}>Edit phases</button>
            </nav>

            <div className="my-4 flex flex-wrap items-center justify-between gap-3">
              <div className="segmented" role="group" aria-label="Project view">
                {views.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={view === key} data-state={view === key ? 'on' : 'off'} onClick={() => showView(key)}>{label}</button>
                ))}
              </div>
              {view !== 'canvas' && <button type="button" className="btn" onClick={() => add('note')}>+ Add card</button>}
            </div>

            <h2 className="sr-only">{project.stages[stage].name} phase</h2>
            {view === 'canvas' && <Canvas key={stage} board={board} onAttach={attach} />}
            {view === 'map' && <MindMap board={board} />}
            {view === 'checklist' && <Checklist board={board} />}
            {view === 'document' && <DocumentView board={board} />}
          </>
        )}
      </div>

      <Modal open={dialog !== null} onClose={close}
        title={dialog?.kind === 'plan' ? 'Edit next steps' : dialog?.kind === 'stages' ? 'Project phases' : dialog?.card.id ? 'Edit card' : 'Add to canvas'}
        description={`${project.title} · ${project.stages[stage].name}`}>
        {dialog?.kind === 'card' && <CardForm project={project} stage={stage} card={dialog.card} onClose={close} />}
        {dialog?.kind === 'plan' && <PlanForm project={project} stage={stage} onClose={close} />}
        {dialog?.kind === 'stages' && <StagesForm project={project} onClose={close} />}
      </Modal>
      <ShareDialog project={sharing ? project : null} onClose={() => setSharing(false)} />
      <Assistant project={project} tab={assistant} onTab={setAssistant} onClose={() => setAssistant(null)} onOpen={openSource}
        onDecision={() => { setAssistant(null); if (library) navigate(`/project/${project.id}/canvas`); add('decision'); }} />
    </WorkspaceContext.Provider>
  );
}
