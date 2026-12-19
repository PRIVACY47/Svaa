import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { Icon, type IconName } from '../components/Icon';
import { Modal } from '../components/Modal';
import { useMotionLevel } from '../lib/appearance';
import { addStep, addSubStep, getBoard, nextSpot, removeSubStep, setBoard, toggleStep, toggleSubStep } from '../lib/board';
import { IMAGE_TYPE } from '../lib/build';
import { readFiles } from '../lib/files';
import { currentStage, progress } from '../lib/project';
import { useStore } from '../lib/store';
import type { Card, Project, SourceRef } from '../lib/types';
import { AiDock, AiPanel, useConversation, type AssistantTab } from '../workspace/Assistant';
import { Canvas } from '../workspace/Canvas';
import { WorkspaceContext, type Workspace } from '../workspace/context';
import { CardForm, PlanForm, ShareDialog, StagesForm } from '../workspace/Dialogs';
import { Library } from '../workspace/Library';
import { Checklist, DocumentView, MindMap } from '../workspace/Views';

const views: [string, string, IconName][] = [['canvas', 'Canvas', 'pen'], ['map', 'Mind map', 'network'], ['checklist', 'Steps', 'checklist'], ['document', 'Document', 'doc']];
type Dialog = { kind: 'card'; card: Partial<Card> } | { kind: 'plan' } | { kind: 'stages' } | null;
const narrow = () => matchMedia('(max-width: 900px)').matches;

export function ProjectPage() {
  const { id, tab } = useParams();
  const project = useStore((s) => s.projects.find((p) => p.id === id));
  if (!project) {
    return (
      <div className="page">
        <h1>Project not found</h1>
        <p className="sub">It may have been removed, or the link is from an older version.</p>
        <Link to="/projects" className="btn mt-6">All projects</Link>
      </div>
    );
  }
  // Older links: steps are now a view of the canvas.
  if (tab === 'steps') return <Navigate to={`/project/${project.id}/canvas?view=checklist`} replace />;
  if (tab && tab !== 'canvas' && tab !== 'library') return <Navigate to={`/project/${project.id}/canvas`} replace />;
  return <Opened key={project.id} project={project} library={tab === 'library'} />;
}

/** A small ring that fills as a phase's steps are done. */
function Ring({ value }: { value: number }) {
  const r = 6.5, full = 2 * Math.PI * r;
  if (value >= 1) return <span className="phase-ring phase-ring-full" aria-hidden="true"><Icon name="check" size={10} /></span>;
  return (
    <svg className="phase-ring" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r={r} />
      <circle cx="8" cy="8" r={r} className="phase-ring-fill" strokeDasharray={`${full * value} ${full}`} />
    </svg>
  );
}

function Opened({ project, library }: { project: Project; library: boolean }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const level = useMotionLevel();
  const { updateProject, openProject, notify } = useStore.getState();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [assistant, setAssistant] = useState<AssistantTab | null>(null);
  const [sharing, setSharing] = useState(false);
  const conversation = useConversation(project);

  const view = views.find(([key]) => key === params.get('view'))?.[0] ?? 'canvas';
  const wanted = params.get('card');
  const holding = Object.entries(project.nodes).find(([, cards]) => cards.some((c) => c.id === wanted));
  const stage = holding ? Number(holding[0]) : currentStage(project);
  const board = getBoard(project, stage);

  useEffect(() => { document.title = `${project.title} · Svaa`; }, [project.title]);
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
    if (library) { navigate(`/project/${project.id}/canvas${next === 'canvas' ? '' : `?view=${next}`}`); return; }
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
    notify('Added to the canvas and library');
  };

  const openSource = (ref: SourceRef) => {
    // The panel sits beside the work, so it stays open unless it covers the screen.
    if (narrow()) setAssistant(null);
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

  const ask = (question: string) => {
    conversation.send(question);
    setAssistant('ask');
  };
  const closeAssistant = () => {
    setAssistant(null);
    requestAnimationFrame(() => document.getElementById('ai-dock-input')?.focus({ preventScroll: true }));
  };

  const stepName = project.stages[stage].name;
  const workspace: Workspace = {
    project,
    stage,
    highlight: wanted,
    editCard: (card) => setDialog({ kind: 'card', card }),
    editPlan: () => setDialog({ kind: 'plan' }),
    toggleStep: (index) => updateProject(project.id, (p) => toggleStep(p, index)),
    addStep: (name) => { updateProject(project.id, (p) => addStep(p, stepName, name)); notify(`Step added to ${stepName}`); },
    addSub: (index, name) => updateProject(project.id, (p) => addSubStep(p, index, name)),
    toggleSub: (index, sub) => updateProject(project.id, (p) => toggleSubStep(p, index, sub)),
    removeSub: (index, sub) => {
      const before = project;
      updateProject(project.id, (p) => removeSubStep(p, index, sub));
      notify('Sub-step removed', () => updateProject(before.id, () => before));
    },
    toggleTick: (card, line) => updateProject(project.id, (p) => {
      const current = getBoard(p, stage);
      return setBoard(p, stage, { ...current, cards: current.cards.map((c) => (c.id === card.id ? { ...c, ticks: { ...c.ticks, [line]: !c.ticks?.[line] } } : c)) });
    }),
    ask,
    goTo: openSource,
  };
  const add = (type: string) => setDialog({ kind: 'card', card: { type } });
  const close = () => setDialog(null);
  const percent = progress(project);

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div className={`ws ${assistant ? 'ws-ai-open' : ''}`}>
        <header className="ws-head">
          <Link to="/projects" className="btn btn-ghost btn-icon btn-sm" aria-label="All projects"><Icon name="arrowLeft" size={17} /></Link>
          <div className="ws-title">
            <h1>{project.title}</h1>
            <p><span className="ws-dot" style={{ background: project.color }} aria-hidden="true" />{project.category} · {percent}% done</p>
          </div>
          <div className="tabs ws-views" role="group" aria-label="Project view">
            {views.map(([key, label, icon]) => (
              <button key={key} type="button" aria-pressed={!library && view === key} onClick={() => showView(key)}>
                <Icon name={icon} size={15} /><span className="ws-view-name">{label}</span>
              </button>
            ))}
          </div>
          <div className="ws-actions">
            <Link className={`btn btn-ghost btn-sm ${library ? 'is-on' : ''}`} to={`/project/${project.id}/${library ? 'canvas' : 'library'}`} aria-current={library ? 'page' : undefined}>
              <Icon name="paperclip" size={15} /><span className="hide-small">Library</span>
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSharing(true)}><Icon name="share" size={15} /><span className="hide-small">Share</span></button>
            <button type="button" className={`btn btn-sm ${assistant ? 'btn-accent' : ''}`} aria-pressed={!!assistant} onClick={() => (assistant ? closeAssistant() : setAssistant('ask'))}>
              <Icon name="sparkles" size={15} />Svaa AI
            </button>
          </div>
        </header>

        {!library && (
          <nav className="ws-phases" aria-label="Phases">
            <ol>
              {project.stages.map((s, i) => {
                const steps = project.steps.filter((x) => x.stage === s.name);
                const done = steps.filter((x) => x.done).length;
                return (
                  <li key={s.name}>
                    <button type="button" className="phase-pill" aria-current={i === stage ? 'step' : undefined} onClick={() => showStage(i)}>
                      <Ring value={steps.length ? done / steps.length : 0} />
                      <span className="phase-pill-name">{s.name}</span>
                      <span className="phase-pill-count">{done}/{steps.length}<span className="sr-only"> steps done</span></span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog({ kind: 'stages' })}><Icon name="edit" size={14} /><span className="hide-small">Edit phases</span></button>
            {view !== 'canvas' && <button type="button" className="btn btn-sm" onClick={() => add('note')}><Icon name="plus" size={14} />Add card</button>}
          </nav>
        )}

        <div className="ws-body">
          <div className={`ws-main ws-main-${library ? 'library' : view}`}>
            <h2 className="sr-only">{library ? 'Library' : `${project.stages[stage].name} phase`}</h2>
            {library ? <Library project={project} wanted={params.get('file')} /> : (
              <>
                {view === 'canvas' && <Canvas key={stage} board={board} onAttach={attach} />}
                {view === 'map' && <MindMap />}
                {view === 'checklist' && <Checklist board={board} />}
                {view === 'document' && <DocumentView board={board} />}
              </>
            )}
            {!assistant && <AiDock project={project} onAsk={ask} onCatchUp={() => setAssistant('catchup')} />}
          </div>
          {assistant && (
            <AiPanel project={project} tab={assistant} conversation={conversation} onTab={setAssistant} onClose={closeAssistant} onOpen={openSource}
              onDecision={() => { if (narrow()) setAssistant(null); if (library) navigate(`/project/${project.id}/canvas`); add('decision'); }} />
          )}
        </div>
      </div>

      <Modal open={dialog !== null} onClose={close}
        title={dialog?.kind === 'plan' ? 'Edit steps' : dialog?.kind === 'stages' ? 'Project phases' : dialog?.card.id ? 'Edit card' : dialog?.card.type === 'decision' ? 'Record a decision' : 'Add to canvas'}
        description={`${project.title} · ${project.stages[stage].name}`}>
        {dialog?.kind === 'card' && <CardForm project={project} stage={stage} card={dialog.card} onClose={close} />}
        {dialog?.kind === 'plan' && <PlanForm project={project} stage={stage} onClose={close} />}
        {dialog?.kind === 'stages' && <StagesForm project={project} onClose={close} />}
      </Modal>
      <ShareDialog project={sharing ? project : null} onClose={() => setSharing(false)} />
    </WorkspaceContext.Provider>
  );
}
