import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Guidance, PlaceIdea } from '../components/HomeDialogs';
import { Icon } from '../components/Icon';
import { Thread } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { entrance } from '../lib/entrance';
import { currentStage, openSteps, progress } from '../lib/project';
import { archetypes } from '../lib/seed';
import { useStore } from '../lib/store';
import type { Project, Step, WorkStyle } from '../lib/types';
import { workStyles } from '../lib/workStyles';

type View = 'canvas' | 'checklist' | 'document';
type Open = (p: Project, view?: View, stage?: number) => void;

const phaseFor = (p: Project, step?: Step) => {
  const index = p.stages.findIndex((s) => s.name === step?.stage);
  return index < 0 ? currentStage(p) : index;
};

/** Items appear with the current work style's choreography. */
function useRise(style: WorkStyle) {
  const level = useMotionLevel();
  return (index: number) => entrance(level, style, index);
}

function Tile({ p, open, compact = false }: { p: Project; open: Open; compact?: boolean }) {
  const steps = openSteps(p).slice(0, compact ? 1 : 2);
  return (
    <button className="card tile" onClick={() => open(p)}>
      <span className="eyebrow">{p.stages[currentStage(p)].name}</span>
      <strong className="font-serif text-xl">{p.title}</strong>
      <span className="flex items-center gap-3 text-sm text-muted">
        <progress className="bar flex-1" value={progress(p)} max={100} aria-label={`${p.title} progress`} />
        {progress(p)}%
      </span>
      {steps.map((s) => <span key={s.name} className="text-sm text-muted">→ {s.name}</span>)}
      {!steps.length && <span className="text-sm text-muted">No open steps</span>}
    </button>
  );
}

function ProjectList({ items, open }: { items: Project[]; open: Open }) {
  if (!items.length) return <p className="text-muted">Your other projects will appear here.</p>;
  return (
    <ul className="m-0 list-none p-0">
      {items.map((p) => (
        <li key={p.id} className="border-t border-line">
          <button className="row-button" onClick={() => open(p)}>
            <span><strong className="block">{p.title}</strong><span className="text-sm text-muted">{p.stages[currentStage(p)].name}</span></span>
            <Icon name="arrow" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const Columns = ({ children }: { children: ReactNode }) => (
  <div className="grid items-start gap-6 lg:grid-cols-[1.85fr_1fr]">{children}</div>
);

function Lightning({ last, projects, open }: { last: Project; projects: Project[]; open: Open }) {
  const rise = useRise('lightning');
  const moving = [last, ...projects.filter((p) => p.id !== last.id)].filter((p) => openSteps(p).length);
  const p = moving[0] ?? last;
  const next = openSteps(p)[0];
  const phase = phaseFor(p, next);
  const wins = moving.flatMap((item) => openSteps(item).filter((s) => s.quickWin && s !== next).map((step) => ({ item, step })));
  const counts: [number, string][] = [[moving.length, 'Projects moving'], [wins.length, 'Quick wins'], [next ? 1 : 0, 'Next step ready']];

  return (
    <>
      <motion.dl {...rise(0)} className="card m-0 mb-6 flex flex-wrap gap-x-10 gap-y-3 px-6 py-4">
        {counts.map(([n, label]) => (
          <div key={label} className="flex flex-row-reverse items-baseline gap-2">
            <dt className="text-sm text-muted">{label}</dt><dd className="m-0 font-serif text-2xl">{n}</dd>
          </div>
        ))}
      </motion.dl>
      <Columns>
        <div className="min-w-0">
          <motion.section {...rise(1)} className="card card-glow p-6 md:p-8">
            <p className="eyebrow m-0">Start here · {p.stages[phase].name}</p>
            <h2 className="mt-3 mb-2 text-4xl">{next?.name ?? 'All caught up'}</h2>
            <p className="mt-1 mb-5 text-muted">{p.title}</p>
            <button className="btn btn-primary" onClick={() => open(p, next ? 'checklist' : 'canvas', phase)}>
              {next ? 'Start this step' : 'Open canvas'} <Icon name="arrow" />
            </button>
          </motion.section>
          <h2 className="mt-8 mb-4">Projects in motion</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {moving.map((item, i) => <motion.div key={item.id} {...rise(i + 2)} className="grid"><Tile p={item} open={open} compact /></motion.div>)}
            {!moving.length && <p>No projects have open steps.</p>}
          </div>
        </div>
        <motion.aside {...rise(3)} className="card p-6">
          <h2 className="mt-0">Quick wins</h2>
          {wins.map(({ item, step }) => (
            <button key={item.id + step.name} className="row-button border-t border-line" onClick={() => open(item, 'checklist', phaseFor(item, step))}>
              <span><span className="block text-sm text-muted">{item.title}</span><strong className="block">{step.name}</strong><span className="text-sm text-muted">{step.stage}</span></span>
              <Icon name="arrow" />
            </button>
          ))}
          {!wins.length && <p className="text-muted">No quick wins left. Your next project step is ready when you are.</p>}
        </motion.aside>
      </Columns>
    </>
  );
}

function Deep({ p, projects, open }: { p: Project; projects: Project[]; open: Open }) {
  const rise = useRise('deep');
  const i = currentStage(p);
  const stage = p.stages[i];
  const cards = p.nodes[i] ?? [];
  const note = cards.find((n) => n.type === 'note' && n.content.trim()) ?? cards.find((n) => n.type === 'idea' && n.content.trim());
  const steps = p.steps.filter((s) => s.stage === stage.name);
  return (
    <Columns>
      <motion.section {...rise(0)} className="card card-glow p-6 md:p-12">
        <p className="eyebrow m-0">Resume session · {stage.name}</p>
        <h2 className="mt-3 mb-5 text-4xl">{p.title}</h2>
        <hr className="border-line" />
        <h3 className="mt-5">{note?.title ?? 'Project brief'}</h3>
        <p className="max-w-prose text-lg leading-relaxed">{note?.content ?? p.description}</p>
        <button className="btn btn-primary mt-4" onClick={() => open(p, 'document')}>Resume document <Icon name="arrow" /></button>
      </motion.section>
      <motion.aside {...rise(2)} className="card p-6">
        <h2 className="mt-0">Session details</h2>
        <p className="text-muted">{stage.name} · {steps.filter((s) => s.done).length} of {steps.length} steps done</p>
        <h3 className="mt-6">Other projects</h3>
        <ProjectList items={projects.filter((x) => x.id !== p.id)} open={open} />
      </motion.aside>
    </Columns>
  );
}

function Branching({ projects, open, onPlace }: { projects: Project[]; open: Open; onPlace: (id: string) => void }) {
  const rise = useRise('branching');
  const level = useMotionLevel();
  const navigate = useNavigate();
  const loose = useStore((s) => s.thoughts).filter((t) => !t.moved);
  return (
    <Columns>
      <section className="min-w-0">
        <h2 className="mt-0">Ideas on your canvases</h2>
        {projects.map((p, i) => {
          const ideas = Object.entries(p.nodes).flatMap(([stage, cards]) => cards.filter((c) => c.type === 'idea').map((card) => ({ card, stage: Number(stage) })));
          return (
            <motion.div key={p.id} {...rise(i)} className="mb-6">
              <button className="btn" onClick={() => open(p)}><Icon name="branch" /> {p.title}</button>
              <div className="relative ml-5 pt-3 pl-6">
                <motion.span aria-hidden="true" className="thread-line"
                  initial={level === 'full' ? { scaleY: 0 } : false} animate={{ scaleY: 1 }}
                  transition={{ duration: 0.7, delay: 0.2 + i * 0.15 }} />
                {ideas.map(({ card, stage }) => (
                  <button key={card.id} className="leaf" onClick={() => { open(p, 'canvas', stage); navigate(`/project/${p.id}/canvas?card=${card.id}`); }}>
                    {card.title} ↗
                  </button>
                ))}
                {!ideas.length && <p className="m-0 text-sm text-muted">No ideas linked yet</p>}
              </div>
            </motion.div>
          );
        })}
      </section>
      <motion.aside {...rise(2)} className="card p-6">
        <h2 className="mt-0">Ideas to place</h2>
        {loose.slice(0, 3).map((t) => (
          <article key={t.id} className="border-t border-line py-4">
            <p className="mt-0">{t.text}</p>
            <button className="btn" onClick={() => onPlace(t.id)}>Add to canvas →</button>
          </article>
        ))}
        {!loose.length && <p className="text-muted">Your idea inbox is clear.</p>}
        <Link to="/thoughts" className="text-accent">Open Ideas →</Link>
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
  const rise = useRise('visual');
  const level = useMotionLevel();
  const [filter, setFilter] = useState('Active');
  const items = projects.filter(filters[filter]);
  const steps = openSteps(p);
  return (
    <Columns>
      <section className="min-w-0" aria-label="Projects">
        <div className="segmented mb-4" role="group" aria-label="Project status">
          {Object.keys(filters).map((name) => (
            <button key={name} aria-pressed={name === filter} data-state={name === filter ? 'on' : 'off'} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
        <p className="sr-only" role="status">{items.length} projects shown</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item, i) => (
            <motion.div key={item.id} layout={level === 'full'} {...rise(i)} className="grid"><Tile p={item} open={open} /></motion.div>
          ))}
        </div>
        {!items.length && (
          <div className="card p-6"><p className="mt-0">No projects in this group.</p><button className="btn" onClick={() => setFilter('All')}>Show all projects →</button></div>
        )}
      </section>
      <motion.aside {...rise(2)} className="card card-glow p-6">
        <p className="eyebrow m-0">Continue here</p>
        <h2 className="mt-3 mb-1">{p.title}</h2>
        <p className="mt-0 text-muted">{p.stages[currentStage(p)].name} phase</p>
        <p className="my-5 flex gap-8">
          <span><strong className="block font-serif text-3xl">{steps.length}</strong> Open steps</span>
          <span><strong className="block font-serif text-3xl">{progress(p)}%</strong> Complete</span>
        </p>
        <button className="btn btn-primary" onClick={() => open(p)}>Open canvas <Icon name="arrow" /></button>
        <h3 className="mt-8">Upcoming actions</h3>
        {steps.slice(0, 2).map((s) => <p key={s.name} className="my-2 text-muted">→ {s.name}</p>)}
        {!steps.length && <p>All steps complete.</p>}
      </motion.aside>
    </Columns>
  );
}

function Organizer({ p, projects, open, onGuide }: { p: Project; projects: Project[]; open: Open; onGuide: () => void }) {
  const rise = useRise('organizer');
  const step = openSteps(p)[0];
  return (
    <>
      <Columns>
        <motion.section {...rise(0)} className="card card-glow p-6 md:p-10">
          <p className="eyebrow m-0">Return here · {p.stages[currentStage(p)].name}</p>
          <h2 className="mt-3 mb-3 text-4xl">{p.title}</h2>
          <p className="max-w-prose text-muted">{p.description}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={() => open(p)}>Continue gently <Icon name="arrow" /></button>
            <button className="btn" onClick={onGuide}>View guidance</button>
          </div>
        </motion.section>
        <motion.aside {...rise(1)} className="card p-8">
          <Icon name="compass" size={28} />
          <p className="eyebrow mt-4 mb-2">One small step</p>
          <h2 className="mt-0">{step?.name ?? 'Take a look back'}</h2>
          <p className="mb-0 text-muted">{step ? 'You can leave the rest for later.' : 'Your steps are complete. Revisit the canvas whenever you like.'}</p>
        </motion.aside>
      </Columns>
      <motion.section {...rise(3)}>
        <h2 className="mt-10 mb-3">Waiting softly</h2>
        <ProjectList items={projects.filter((x) => x.id !== p.id)} open={open} />
      </motion.section>
    </>
  );
}

export function Home() {
  const mode = useStore((s) => s.mode);
  const projects = useStore((s) => s.projects);
  const lastId = useStore((s) => s.lastProject);
  const navigate = useNavigate();
  const rise = useRise(mode);
  const [placing, setPlacing] = useState<string | null>(null);
  const [guiding, setGuiding] = useState(false);
  const last = projects.find((p) => p.id === lastId) ?? projects[0];
  const design = workStyles[mode];

  const open: Open = (p, view = 'canvas', stage = currentStage(p)) => {
    useStore.getState().openProject(p.id, stage);
    navigate(`/project/${p.id}/${view === 'canvas' ? 'canvas' : `canvas?view=${view}`}`);
  };

  return (
    <>
      <motion.header {...rise(0)} className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow m-0 flex items-center gap-2"><Icon name={design.icon} /> {archetypes[mode].name}</p>
          <h1 className="mt-3 mb-2">{design.heading[0]} <span className="aurora-text">{design.heading[1]}</span></h1>
          <p className="m-0 text-lg text-muted">{design.sub}</p>
        </div>
        <Link to="/new" className="btn btn-primary"><Icon name="plus" /> New project</Link>
      </motion.header>

      {mode === 'lightning' && <Lightning last={last} projects={projects} open={open} />}
      {mode === 'deep' && <Deep p={last} projects={projects} open={open} />}
      {mode === 'branching' && <Branching projects={projects} open={open} onPlace={setPlacing} />}
      {mode === 'visual' && <Visual p={last} projects={projects} open={open} />}
      {mode === 'organizer' && <Organizer p={last} projects={projects} open={open} onGuide={() => setGuiding(true)} />}

      <section className="card mt-10 p-6" aria-label={`Where you left off in ${last.title}`}>
        <p className="eyebrow m-0">The thread · {last.title}</p>
        <Thread className="mt-3" stages={last.stages.map((s) => s.name)} current={currentStage(last)} />
      </section>

      <PlaceIdea thoughtId={placing} onClose={() => setPlacing(null)} />
      <Guidance project={guiding ? last : null} onClose={() => setGuiding(false)} />
    </>
  );
}
