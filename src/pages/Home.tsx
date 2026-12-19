import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Guidance, PlaceIdea } from '../components/HomeDialogs';
import { Icon } from '../components/Icon';
import { PhaseTrack } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { entrance } from '../lib/entrance';
import { currentStage, openSteps, progress } from '../lib/project';
import { archetypes } from '../lib/seed';
import { useStore } from '../lib/store';
import type { Project, Step } from '../lib/types';
import { greeting, workStyles } from '../lib/workStyles';

type View = 'canvas' | 'checklist' | 'document';
type Open = (p: Project, view?: View, stage?: number) => void;

const phaseFor = (p: Project, step?: Step) => {
  const index = p.stages.findIndex((s) => s.name === step?.stage);
  return index < 0 ? currentStage(p) : index;
};

/** Items arrive one after another, briefly. */
function useRise() {
  const level = useMotionLevel();
  return (index: number) => entrance(level, index);
}

function Meter({ p }: { p: Project }) {
  return (
    <span className="flex items-center gap-2.5 text-xs text-muted">
      <span className="bar flex-1" role="progressbar" aria-valuenow={progress(p)} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.title} progress`}>
        <span style={{ width: `${progress(p)}%` }} />
      </span>
      {progress(p)}%
    </span>
  );
}

function Tile({ p, open, steps = 1 }: { p: Project; open: Open; steps?: number }) {
  const next = openSteps(p).slice(0, steps);
  return (
    <button type="button" className="card tile" onClick={() => open(p)}>
      <span className="flex items-center justify-between gap-2">
        <span className="tag">{p.stages[currentStage(p)].name}</span>
        <Icon name="arrow" size={15} className="tile-go" />
      </span>
      <strong className="tile-title">{p.title}</strong>
      {next.map((s) => <span key={s.name} className="text-sm text-muted">Next · {s.name}</span>)}
      {!next.length && <span className="text-sm text-muted">No open steps</span>}
      <Meter p={p} />
    </button>
  );
}

function ProjectRows({ items, open }: { items: Project[]; open: Open }) {
  if (!items.length) return <p className="text-sm text-muted">Your other projects will appear here.</p>;
  return (
    <ul className="divide m-0 list-none p-0">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" className="row-link" onClick={() => open(p)}>
            <span className="min-w-0"><span className="row-title block truncate font-medium">{p.title}</span><span className="text-sm text-muted">{p.stages[currentStage(p)].name} · {progress(p)}%</span></span>
            <Icon name="chevronRight" size={16} className="row-go" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const Columns = ({ children }: { children: ReactNode }) => (
  <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">{children}</div>
);

function Lightning({ last, projects, open }: { last: Project; projects: Project[]; open: Open }) {
  const rise = useRise();
  const moving = [last, ...projects.filter((p) => p.id !== last.id)].filter((p) => openSteps(p).length);
  const p = moving[0] ?? last;
  const next = openSteps(p)[0];
  const phase = phaseFor(p, next);
  const wins = moving.flatMap((item) => openSteps(item).filter((s) => s.quickWin && s !== next).map((step) => ({ item, step })));

  return (
    <>
      <Columns>
        <motion.section {...rise(0)} className="focus-card" aria-labelledby="focus-title">
          <p className="eyebrow">Start here · {p.title}</p>
          <h2 id="focus-title" className="focus-title">{next?.name ?? 'All caught up'}</h2>
          <p className="mt-2 text-muted">{p.stages[phase].name} phase · about 20 minutes</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => open(p, next ? 'checklist' : 'canvas', phase)}>
              {next ? 'Start this step' : 'Open canvas'} <Icon name="arrow" size={16} />
            </button>
            <button className="btn btn-ghost" onClick={() => open(p, 'canvas', phase)}>Open the canvas</button>
          </div>
        </motion.section>
        <motion.aside {...rise(1)} className="card p-5" aria-labelledby="wins-title">
          <h2 id="wins-title" className="mb-1 flex items-center gap-2"><Icon name="zap" size={16} /> Quick wins</h2>
          <p className="mb-2 text-sm text-muted">Small steps that keep things moving.</p>
          <ul className="divide m-0 list-none p-0">
            {wins.map(({ item, step }) => (
              <li key={item.id + step.name}>
                <button type="button" className="row-link" onClick={() => open(item, 'checklist', phaseFor(item, step))}>
                  <span className="min-w-0"><span className="row-title block font-medium">{step.name}</span><span className="text-sm text-muted">{item.title}</span></span>
                  <Icon name="chevronRight" size={16} className="row-go" />
                </button>
              </li>
            ))}
          </ul>
          {!wins.length && <p className="text-sm text-muted">No quick wins left. Your next step is ready when you are.</p>}
        </motion.aside>
      </Columns>
      <motion.section {...rise(2)} className="mt-10" aria-labelledby="motion-title">
        <div className="section-head"><h2 id="motion-title">Projects in motion</h2><Link to="/projects" className="link text-sm">All projects</Link></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {moving.map((item) => <Tile key={item.id} p={item} open={open} />)}
        </div>
        {!moving.length && <p className="text-muted">No projects have open steps.</p>}
      </motion.section>
    </>
  );
}

function Deep({ p, projects, open }: { p: Project; projects: Project[]; open: Open }) {
  const rise = useRise();
  const i = currentStage(p);
  const stage = p.stages[i];
  const cards = p.nodes[i] ?? [];
  const note = cards.find((n) => n.type === 'note' && n.content.trim()) ?? cards.find((n) => n.type === 'idea' && n.content.trim());
  const steps = p.steps.filter((s) => s.stage === stage.name);
  return (
    <Columns>
      <motion.section {...rise(0)} className="card card-lift reading" aria-labelledby="resume-title">
        <p className="eyebrow">Resume your session · {stage.name}</p>
        <h2 id="resume-title" className="reading-title">{p.title}</h2>
        <hr className="my-6 border-line" />
        <h3 className="mb-2">{note?.title ?? 'Project brief'}</h3>
        <p className="reading-body">{note?.content ?? p.description}</p>
        <button className="btn btn-primary mt-7" onClick={() => open(p, 'document')}>Resume reading <Icon name="arrow" size={16} /></button>
      </motion.section>
      <motion.aside {...rise(1)} className="grid gap-5">
        <div className="card p-5">
          <h2 className="mb-1">Session</h2>
          <p className="text-sm text-muted">{stage.name} · {steps.filter((s) => s.done).length} of {steps.length} steps done</p>
          <div className="mt-4"><Meter p={p} /></div>
        </div>
        <div className="card px-5 py-3">
          <h2 className="pt-2">Other projects</h2>
          <ProjectRows items={projects.filter((x) => x.id !== p.id)} open={open} />
        </div>
      </motion.aside>
    </Columns>
  );
}

function Branching({ projects, open, onPlace }: { projects: Project[]; open: Open; onPlace: (id: string) => void }) {
  const rise = useRise();
  const navigate = useNavigate();
  const loose = useStore((s) => s.thoughts).filter((t) => !t.moved);
  return (
    <Columns>
      <section className="min-w-0" aria-labelledby="threads-title">
        <h2 id="threads-title" className="mb-4">Ideas on your canvases</h2>
        <div className="grid gap-4">
          {projects.map((p, i) => {
            const ideas = Object.entries(p.nodes).flatMap(([stage, cards]) => cards.filter((c) => c.type === 'idea').map((card) => ({ card, stage: Number(stage) })));
            return (
              <motion.div key={p.id} {...rise(i)} className="card p-5">
                <button type="button" className="row-link py-0!" onClick={() => open(p)}>
                  <Icon name="branch" size={16} /><span className="row-title font-medium">{p.title}</span><Icon name="chevronRight" size={16} className="row-go" />
                </button>
                <ul className="branch-list">
                  {ideas.map(({ card, stage }) => (
                    <li key={card.id}>
                      <button type="button" className="branch-leaf" onClick={() => { open(p, 'canvas', stage); navigate(`/project/${p.id}/canvas?card=${card.id}`); }}>
                        {card.title} <span className="text-xs text-muted">· {p.stages[stage]?.name}</span>
                      </button>
                    </li>
                  ))}
                  {!ideas.length && <li className="text-sm text-muted">No ideas linked yet</li>}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </section>
      <motion.aside {...rise(1)} className="card p-5" aria-labelledby="place-title">
        <h2 id="place-title" className="mb-1">Ideas to place</h2>
        <p className="mb-2 text-sm text-muted">Waiting for a home, when you are ready.</p>
        {loose.slice(0, 3).map((t) => (
          <article key={t.id} className="border-t border-line py-4">
            <p className="text-sm">{t.text}</p>
            <button className="btn btn-sm mt-3" onClick={() => onPlace(t.id)}>Add to a canvas</button>
          </article>
        ))}
        {!loose.length && <p className="text-sm text-muted">Your idea inbox is clear.</p>}
        <Link to="/thoughts" className="link text-sm">Open Ideas</Link>
      </motion.aside>
    </Columns>
  );
}

const filters: Record<string, (p: Project) => boolean> = {
  Active: (p) => progress(p) < 100,
  'In progress': (p) => progress(p) < 100 && p.status === 'In motion',
  'Gathering context': (p) => progress(p) < 100 && p.status === 'Exploring',
  Waiting: (p) => p.status === 'Waiting',
  All: () => true,
};

function Visual({ p, projects, open }: { p: Project; projects: Project[]; open: Open }) {
  const rise = useRise();
  const [filter, setFilter] = useState('Active');
  const items = projects.filter(filters[filter]);
  const steps = openSteps(p);
  return (
    <>
      <motion.section {...rise(0)} className="card card-lift mb-8 grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center" aria-labelledby="continue-title">
        <div className="min-w-0">
          <p className="eyebrow">Continue here · {p.stages[currentStage(p)].name}</p>
          <h2 id="continue-title" className="focus-title">{p.title}</h2>
          <PhaseTrack className="mt-5" stages={p.stages.map((s) => s.name)} current={currentStage(p)} />
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 md:flex-col md:items-end md:gap-3 md:text-right">
          <span><strong className="stat">{steps.length}</strong> <span className="text-sm text-muted">open steps</span></span>
          <span><strong className="stat">{progress(p)}%</strong> <span className="text-sm text-muted">complete</span></span>
          <button className="btn btn-primary" onClick={() => open(p)}>Open canvas <Icon name="arrow" size={16} /></button>
        </div>
      </motion.section>
      <section aria-label="Projects">
        <div className="section-head flex-wrap">
          <h2>All projects</h2>
          <div className="tabs" role="group" aria-label="Project status">
            {Object.keys(filters).map((name) => (
              <button key={name} type="button" aria-pressed={name === filter} onClick={() => setFilter(name)}>{name}</button>
            ))}
          </div>
        </div>
        <p className="sr-only" role="status">{items.length} projects shown</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => <motion.div key={item.id} {...rise(i + 1)} className="grid"><Tile p={item} open={open} steps={2} /></motion.div>)}
        </div>
        {!items.length && (
          <div className="empty"><p>No projects in this group.</p><button className="btn btn-sm mt-3" onClick={() => setFilter('All')}>Show all projects</button></div>
        )}
      </section>
    </>
  );
}

function Organizer({ p, projects, open, onGuide }: { p: Project; projects: Project[]; open: Open; onGuide: () => void }) {
  const rise = useRise();
  const step = openSteps(p)[0];
  return (
    <div className="mx-auto max-w-2xl">
      <motion.section {...rise(0)} className="focus-card text-center" aria-labelledby="return-title">
        <p className="eyebrow">Return here · {p.stages[currentStage(p)].name}</p>
        <h2 id="return-title" className="focus-title">{p.title}</h2>
        <p className="mx-auto mt-3 max-w-md text-muted">{p.description}</p>
        <div className="mx-auto mt-7 max-w-sm rounded-xl bg-surface p-4 text-left shadow-sm">
          <p className="eyebrow mb-1">One small step</p>
          <p className="font-medium">{step?.name ?? 'Take a look back'}</p>
          <p className="mt-1 text-sm text-muted">{step ? 'You can leave the rest for later.' : 'Your steps are done. Revisit the canvas whenever you like.'}</p>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button className="btn btn-primary" onClick={() => open(p)}>Continue gently <Icon name="arrow" size={16} /></button>
          <button className="btn btn-ghost" onClick={onGuide}><Icon name="sparkles" size={16} /> What should I do next?</button>
        </div>
      </motion.section>
      <motion.section {...rise(1)} className="mt-10" aria-labelledby="waiting-title">
        <h2 id="waiting-title" className="mb-1">Waiting softly</h2>
        <p className="mb-2 text-sm text-muted">Still here when you want them.</p>
        <ProjectRows items={projects.filter((x) => x.id !== p.id)} open={open} />
      </motion.section>
    </div>
  );
}

export function Home() {
  const mode = useStore((s) => s.mode);
  const projects = useStore((s) => s.projects);
  const lastId = useStore((s) => s.lastProject);
  const thoughts = useStore((s) => s.thoughts);
  const navigate = useNavigate();
  const rise = useRise();
  const [placing, setPlacing] = useState<string | null>(null);
  const [guiding, setGuiding] = useState(false);
  const last = projects.find((p) => p.id === lastId) ?? projects[0];
  const design = workStyles[mode];
  const inbox = thoughts.filter((t) => !t.moved);
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  const open: Open = (p, view = 'canvas', stage = currentStage(p)) => {
    useStore.getState().openProject(p.id, stage);
    navigate(`/project/${p.id}/${view === 'canvas' ? 'canvas' : `canvas?view=${view}`}`);
  };

  if (!last) {
    return (
      <div className="empty mx-auto max-w-lg">
        <h1 className="mb-3">A clear desk</h1>
        <p>Start with one thought or one project.</p>
        <Link to="/new" className="btn btn-primary mt-5">New project</Link>
      </div>
    );
  }

  return (
    <>
      <motion.header {...rise(0)} className="page-head">
        <div>
          <p className="eyebrow">{today}</p>
          <h1 className="mt-2">{greeting()}, Samira</h1>
          <p className="sub">{design.sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/style" className="tag" title="Change your work style"><Icon name={design.icon} size={13} /> {archetypes[mode].name}</Link>
          <Link to="/new" className="btn btn-primary"><Icon name="plus" size={16} /> New project</Link>
        </div>
      </motion.header>

      {mode === 'lightning' && <Lightning last={last} projects={projects} open={open} />}
      {mode === 'deep' && <Deep p={last} projects={projects} open={open} />}
      {mode === 'branching' && <Branching projects={projects} open={open} onPlace={setPlacing} />}
      {mode === 'visual' && <Visual p={last} projects={projects} open={open} />}
      {mode === 'organizer' && <Organizer p={last} projects={projects} open={open} onGuide={() => setGuiding(true)} />}

      {mode !== 'visual' && mode !== 'organizer' && (
        <motion.section {...rise(4)} className="card mt-10 p-6" aria-label={`Where you left off in ${last.title}`}>
          <div className="section-head mb-5"><h2>Where you left off · <span className="font-normal text-muted">{last.title}</span></h2></div>
          <PhaseTrack stages={last.stages.map((s) => s.name)} current={currentStage(last)}
            onSelect={(i) => open(last, 'canvas', i)} />
        </motion.section>
      )}

      {mode !== 'branching' && inbox.length > 0 && (
        <motion.section {...rise(5)} className="mt-10" aria-labelledby="recent-ideas">
          <div className="section-head"><h2 id="recent-ideas">Recent ideas</h2><Link to="/thoughts" className="link text-sm">Open Ideas</Link></div>
          <div className="grid gap-3 md:grid-cols-3">
            {inbox.slice(0, 3).map((t) => (
              <article key={t.id} className="idea-mini">
                <p className="text-sm">{t.text}</p>
                <button type="button" className="btn btn-ghost btn-sm mt-3 -ml-2" onClick={() => setPlacing(t.id)}>Add to a canvas</button>
              </article>
            ))}
          </div>
        </motion.section>
      )}

      <PlaceIdea thoughtId={placing} onClose={() => setPlacing(null)} />
      <Guidance project={guiding ? last : null} onClose={() => setGuiding(false)} />
    </>
  );
}
