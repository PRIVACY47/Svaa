import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { focusBar } from '../components/Bar';
import { Icon } from '../components/Icon';
import { css, Menu, MiniCanvas, PhaseLine, Ring } from '../components/Parts';
import { useMotionLevel } from '../lib/appearance';
import { asAction, bridges, cardPath, nextSteps } from '../lib/ask';
import { entrance } from '../lib/entrance';
import { useMedia } from '../lib/media';
import { archetypes, styleIds } from '../lib/seed';
import { firstName, fits, suggest } from '../lib/sort';
import { personName, useDefaults, useStore } from '../lib/store';
import { daysBetween, forDay, onDay, when } from '../lib/time';
import { useWorld } from '../lib/useWorld';
import { greeting, workStyles } from '../lib/workStyles';
import { log, openSteps, phaseOf, toggleStep, toggleSub, waitingOn } from '../lib/work';
import type { Card, Phase, Project, WorkStyle } from '../lib/types';
import '../styles/home-app.css';

type Step = { project: Project; card: Card; phase: Phase };
const ProjectLink = ({ project, children }: { project: Project; children: ReactNode }) => <Link to={`/project/${project.id}`} className={`into hue-${project.hue}`}>{children}</Link>;

/** Ticks a step off, and lets you take it back. */
function useFinish() {
  const { change, notify, mark } = useStore.getState();
  return ({ project, card }: Step) => {
    const undo = mark();
    change(project.id, (p) => toggleStep(p, card.id), `You finished “${card.title}”`);
    notify('Done. That’s one more behind you.', undo);
  };
}
/** What was said on the call a step came from. */
function useSaid(card?: Card) {
  return useStore((s) => { const call = card?.from && s.calls.find((c) => c.id === card.from!.call); const line = call?.lines.find((l) => l.id === card!.from!.line); return line && call ? `${line.speaker === 'me' ? 'You' : call.other || 'They'}|${line.text}|/notes/${call.id}?line=${line.id}` : ''; }).split('|');
}

/* ------------------------------------------------------------------ Lightning Starter: one step you can finish */

function Lightning({ steps }: { steps: Step[] }) {
  const finish = useFinish();
  const level = useMotionLevel();
  const projects = useStore((s) => s.projects);
  const { change } = useStore.getState();
  const [skip, setSkip] = useState(0);
  const now = steps[skip % Math.max(1, steps.length)];
  const [who, said, to] = useSaid(now?.card);
  const wins = projects.filter((p) => !p.parked).flatMap((project) => openSteps(project).filter(({ card }) => card.quick && !card.who && card.id !== now?.card.id).map((x) => ({ project, ...x }))).slice(0, 4);
  if (!now) return <Nothing />;
  return (
    <>
      <div className="h-start-row">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={now.card.id} className={`h-start hue-${now.project.hue}`} aria-labelledby="start-title" {...(level !== 'off' && { initial: { opacity: 0, y: level === 'full' ? 10 : 0 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22 } })}>
            <p className="h-from"><i className="light" aria-hidden="true" />Start here<span>{now.project.name}{now.card.by && `, by ${forDay(now.card.by).toLowerCase().replace(/^\w/, (c) => (/today|tomorrow/i.test(forDay(now.card.by!)) ? c : c.toUpperCase()))}`}</span></p>
            <h2 id="start-title">{now.card.title}</h2>
            {said && <p className="h-said"><Link to={to}>{who}</Link> “{said}”</p>}
            {!!now.card.subs?.length && (
              <ul className="h-subs">
                {now.card.subs.map((s) => (
                  <li key={s.id}><label className="check"><input type="checkbox" checked={s.done} onChange={() => change(now.project.id, (p) => toggleSub(p, now.card.id, s.id))} /><span className={s.done ? 'done-text' : ''}>{s.name}</span></label></li>
                ))}
              </ul>
            )}
            <div className="h-go">
              <Link to={cardPath(now.project, now.card.id)} className="btn btn-primary btn-lg">Open it <Icon name="arrow" size={16} /></Link>
              <button type="button" className="btn btn-lg" onClick={() => { finish(now); setSkip(0); }}><Icon name="check" size={16} /> Done</button>
              {steps.length > 1 && <button type="button" className="btn btn-ghost btn-lg" onClick={() => setSkip(skip + 1)}>Something else</button>}
            </div>
          </motion.section>
        </AnimatePresence>
        {wins.length > 0 && (
          <section className="h-wins" aria-labelledby="wins-title">
            <h2 id="wins-title">Quick wins</h2>
            <ul>
              {wins.map((w) => (
                <li key={w.card.id}>
                  <button type="button" className={`tick hue-${w.project.hue}`} aria-label={`Mark “${w.card.title}” as done`} onClick={() => finish(w)}><Icon name="check" size={13} /></button>
                  <Link to={cardPath(w.project, w.card.id)}>{w.card.title}<span>{w.project.name}</span></Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <InMotion />
    </>
  );
}

/** Every open project on one line: where it is, and what comes next. */
function InMotion() {
  const projects = useStore((s) => s.projects);
  const rows = projects.filter((p) => !p.parked).map((project) => ({ project, next: nextSteps([project])[0] }));
  return (
    <section className="h-motion" aria-labelledby="motion-title">
      <h2 id="motion-title">In motion</h2>
      <ul>
        {rows.map(({ project, next }) => (
          <li key={project.id}>
            <Link to={`/project/${project.id}`}>
              <strong>{project.name}<span>{project.company}</span></strong>
              <PhaseLine project={project} names={false} />
              <span className="h-next">{next ? next.card.title : 'No open steps'}</span>
              <time>{when(project.opened)}</time>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ Deep Diver: the page you left open */

function Deep({ project }: { project: Project }) {
  const phase = phaseOf(project);
  const calls = useStore((s) => s.calls);
  const others = useStore((s) => s.projects).filter((p) => p.id !== project.id && !p.parked);
  const next = nextSteps([project])[0];
  const call = calls.find((c) => c.project === project.id);
  const heart = phase.cards.find((c) => c.type === 'decision') ?? phase.cards.find((c) => c.type === 'note');
  const linked = heart && call ? call.kept.find((k) => k.placed?.card === heart.id) : undefined;
  const line = linked && call!.lines.find((l) => l.id === linked.line);
  return (
    <>
      <div className="h-deep">
        <section className={`h-page hue-${project.hue}`} aria-label={`Where you were in ${project.name}`}>
          <p className="h-place">{phase.name}<time>{when(project.note?.at ?? project.opened)}</time></p>
          {project.note
            ? <p className="h-note">{project.note.text}</p>
            : heart && <p className="h-note">{heart.title}. {heart.text}</p>}
          {project.note && heart && <p className="h-heart"><Link to={cardPath(project, heart.id)}><mark>{heart.title}.</mark></Link> {line ? <>{line.speaker === 'me' ? 'You' : call!.other} said “{line.text}”</> : heart.text}</p>}
          <Link to={`/project/${project.id}`} className="btn btn-primary btn-lg">Carry on <Icon name="arrow" size={16} /></Link>
        </section>
        <aside className="h-margin" aria-label="Close at hand">
          {next && <Link to={cardPath(project, next.card.id)}><span>Next</span>{next.card.title}</Link>}
          {call && <Link to={`/notes/${call.id}`}><span>{when(call.at)}</span>{call.title}</Link>}
          {project.files.slice(0, 2).map((f) => <Link key={f.id} to={`/project/${project.id}/files`}><span>File</span>{f.name}</Link>)}
          {phase.cards.filter((c) => c.type === 'question').slice(0, 1).map((c) => <Link key={c.id} to={cardPath(project, c.id)}><span>Still open</span>{c.title}</Link>)}
        </aside>
      </div>
      {others.length > 0 && <p className="h-later">Out of the way for now {others.map((p) => <Link key={p.id} to={`/project/${p.id}`}>{p.name}</Link>)}</p>}
    </>
  );
}

/* ------------------------------------------------------------------ Branching Thinker: what connects */

interface Node { id: string; title: string; to: string; kind: 'root' | 'card' | 'step' | 'loose'; hue: string; x: number; y: number }
function useWeb() {
  const world = useWorld();
  return useMemo(() => {
    const open = world.projects.filter((p) => !p.parked);
    const pairs = bridges(open, 3);
    // A loose idea that talks about two projects joins them, too.
    const loose = world.ideas.filter((i) => !i.home).flatMap((idea) => {
      const [a, b] = fits(idea.text, open, world.people);
      return a && b && b.score > 2 && b.score > a.score * 0.72 ? [{ idea, a: a.project, b: b.project }] : [];
    }).slice(0, 1);
    // Projects that meet are drawn next to each other.
    const order: Project[] = [];
    const add = (p: Project, near?: Project) => { if (order.includes(p)) return; const at = near ? order.indexOf(near) : -1; if (at < 0 || at === order.length - 1) order.push(p); else order.splice(at === 0 ? 0 : at + 1, 0, p); };
    pairs.forEach(({ a, b }) => { add(a.project); add(b.project, a.project); });
    loose.forEach(({ a, b }) => { add(a); add(b, a); });
    [...open].sort((a, b) => b.opened - a.opened).forEach((p) => add(p));
    const rows = order.slice(0, 5);
    return { pairs, loose, rows };
  }, [world]);
}

function Branching() {
  const { pairs, loose, rows } = useWeb();
  const wide = useMedia('(min-width: 1000px)');
  const meets = pairs.length + loose.length;
  if (!wide) {
    return (
      <div className="h-meet">
        {pairs.map(({ a, b, shared }) => (
          <div key={a.card.id + b.card.id} className="h-pair">
            <Link to={cardPath(a.project, a.card.id)} className={`h-node hue-${a.project.hue}`}><span>{a.project.name}</span>{a.card.title}</Link>
            <p aria-hidden="true">{shared.slice(0, 2).join(', ')}</p>
            <Link to={cardPath(b.project, b.card.id)} className={`h-node hue-${b.project.hue}`}><span>{b.project.name}</span>{b.card.title}</Link>
          </div>
        ))}
        {loose.map(({ idea, a, b }) => <Link key={idea.id} to={`/thoughts?idea=${idea.id}`} className="h-node h-node-loose"><span>{a.name} and {b.name}</span>{idea.text}</Link>)}
        <InMotion />
      </div>
    );
  }
  const nodes: Node[] = [];
  const lines: { d: string; across?: boolean }[] = [];
  const gap = 100 / rows.length;
  rows.forEach((p, r) => {
    const y = gap * (r + 0.5), root: Node = { id: p.id, title: p.name, to: `/project/${p.id}`, kind: 'root', hue: p.hue, x: 9, y };
    const met = pairs.flatMap(({ a, b }) => [a, b]).filter((x) => x.project.id === p.id).map((x) => x.card);
    const step = nextSteps([p])[0]?.card;
    const extra = phaseOf(p).cards.filter((c) => (c.type === 'idea' || c.type === 'question') && !met.includes(c));
    const picks = [...new Set([...met, ...(step ? [step] : []), ...extra])].slice(0, 2).sort((a, b) => Number(met.includes(b)) - Number(met.includes(a)));
    nodes.push(root);
    // The card that meets another project sits nearest to it, at the end of the branch.
    picks.reverse().forEach((c, i) => {
      const node: Node = { id: c.id, title: c.title, to: cardPath(p, c.id), kind: c.type === 'step' ? 'step' : 'card', hue: p.hue, x: i === 0 ? 37 : 67, y: y + (i ? 0 : gap * 0.06) };
      const from = nodes[nodes.length - 1];
      lines.push({ d: `M${from.x} ${from.y}C${(from.x + node.x) / 2} ${from.y} ${(from.x + node.x) / 2} ${node.y} ${node.x} ${node.y}` });
      nodes.push(node);
    });
  });
  pairs.forEach(({ a, b }) => {
    const p = nodes.find((n) => n.id === a.card.id), q = nodes.find((n) => n.id === b.card.id);
    if (p && q) lines.push({ d: `M${p.x} ${p.y}C${p.x} ${(p.y + q.y) / 2} ${q.x} ${(p.y + q.y) / 2} ${q.x} ${q.y}`, across: true });
  });
  loose.forEach(({ idea, a, b }) => {
    const ends = [a, b].map((p) => nodes.filter((n) => rows[Math.round((n.y / gap) - 0.5)]?.id === p.id).at(-1));
    if (!ends[0] || !ends[1]) return;
    const node: Node = { id: idea.id, title: idea.text, to: `/thoughts?idea=${idea.id}`, kind: 'loose', hue: 'none', x: 90, y: (ends[0].y + ends[1].y) / 2 };
    ends.forEach((e) => lines.push({ d: `M${e!.x} ${e!.y}C${(e!.x + node.x) / 2 + 8} ${e!.y} ${node.x} ${e!.y} ${node.x} ${node.y}`, across: true }));
    nodes.push(node);
  });
  return (
    <div className="h-web" style={{ height: `${rows.length * 7.2}rem` }} aria-label={meets ? `${meets} places where your projects meet` : 'Your projects'} role="group">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{lines.map((l, i) => <path key={i} d={l.d} className={l.across ? 'across' : ''} />)}</svg>
      {nodes.map((n, i) => <Link key={n.id} to={n.to} className={`h-node h-node-${n.kind} hue-${n.hue}`} style={css({ left: `${n.x}%`, top: `${n.y}%`, '--i': i })}>{n.kind === 'step' && <i className="light" aria-hidden="true" />}{n.title}</Link>)}
    </div>
  );
}

/* ------------------------------------------------------------------ Visual Mapper: every canvas on one wall */

function Visual() {
  const projects = useStore((s) => s.projects);
  const wall = [...projects].filter((p) => !p.parked).sort((a, b) => b.opened - a.opened).slice(0, 6);
  return (
    <ul className="h-wall">
      {wall.map((p, i) => {
        const next = nextSteps([p])[0];
        return (
          <li key={p.id} className={`hue-${p.hue}`}>
            <Link to={`/project/${p.id}/canvas`}>
              <MiniCanvas phase={phaseOf(p)} readable={i === 0} />
              <span className="h-wall-name"><strong>{p.name}</strong><span>{phaseOf(p).name}</span>{i === 0 && next && <em><i className="light" aria-hidden="true" />{next.card.title}</em>}</span>
              <Ring project={p} size={22} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ Gentle Organizer: one small step */

function Organizer({ steps }: { steps: Step[] }) {
  const finish = useFinish();
  const one = steps.find((s) => s.card.quick) ?? steps[0];
  const rest = useStore((s) => s.projects).filter((p) => !p.parked && p.id !== one?.project.id);
  if (!one) return <Nothing />;
  return (
    <div className="h-one-wrap">
      <section className={`h-one hue-${one.project.hue}`} aria-labelledby="one-title">
        <p className="h-from"><i className="light" aria-hidden="true" />One small step</p>
        <h2 id="one-title">{one.card.title}</h2>
        <p className="muted">for <ProjectLink project={one.project}>{one.project.name}</ProjectLink>. The rest can wait.</p>
        <div className="h-go"><Link to={cardPath(one.project, one.card.id)} className="btn btn-primary btn-lg">Continue gently <Icon name="arrow" size={16} /></Link><button type="button" className="btn btn-ghost btn-lg" onClick={() => finish(one)}>It’s done</button></div>
      </section>
      <p className="h-soft">Waiting softly {rest.map((p) => <Link key={p.id} to={`/project/${p.id}`}>{p.name}</Link>)}</p>
    </div>
  );
}

const Nothing = () => (
  <section className="h-nothing">
    <h2>Put one thing in the box below.</h2>
    <p>A worry, a task, half an idea. It doesn’t need a place yet.</p>
    <div className="actions"><button type="button" className="btn btn-primary" onClick={focusBar}>Write it down</button><Link to="/thoughts?bring=1" className="btn">Bring in old notes</Link></div>
  </section>
);

/* ------------------------------------------------------------------ Below every arrangement */

function Quiet() {
  const { nudge } = useDefaults();
  const projects = useStore((s) => s.projects);
  const hushed = useStore((s) => s.hushed);
  const { change, notify, mark, set } = useStore.getState();
  const quiet = nudge ? projects.filter((p) => !p.parked && !hushed.includes(p.id) && daysBetween(p.opened, Date.now()) >= 5).sort((a, b) => a.opened - b.opened)[0] : undefined;
  if (!quiet) return null;
  return (
    <aside className={`h-quiet hue-${quiet.hue}`} aria-label="A quiet project">
      <p><strong>{quiet.name}</strong> has been quiet since {onDay(quiet.opened).replace(/^on /, '')}. Give it ten minutes, or park it for now?</p>
      <Link to={`/project/${quiet.id}`} className="btn btn-sm">Open it</Link>
      <button type="button" className="btn btn-sm" onClick={() => { const undo = mark(); change(quiet.id, (p) => log({ ...p, parked: true }, 'You parked this project')); notify(`${quiet.name} is parked. You’ll find it at the end of Projects.`, undo); }}>Park it</button>
      <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Not now" title="Not now" onClick={() => set({ hushed: [...hushed, quiet.id] })}><Icon name="x" size={15} /></button>
    </aside>
  );
}

function Aside() {
  const world = useWorld();
  const { placeIdea, notify, mark } = useStore.getState();
  const loose = world.ideas.filter((i) => !i.home);
  const waits = world.projects.filter((p) => !p.parked).flatMap((project) => waitingOn(project).map((w) => ({ project, ...w }))).slice(0, 4);
  const call = world.calls.find((c) => c.kept.some((k) => !k.placed));
  const left = call?.kept.filter((k) => !k.placed).length ?? 0;
  if (!loose.length && !waits.length && !call) return null;
  return (
    <div className="h-aside">
      {waits.length > 0 && (
        <section aria-labelledby="waits-title">
          <h2 id="waits-title">Waiting on others</h2>
          <ul>{waits.map(({ project, card }) => <li key={card.id}><Link to={cardPath(project, card.id)}><strong>{personName(world.people, card.who)}</strong> to {asAction(card.title)}{card.by && <span>{forDay(card.by)}</span>}</Link></li>)}</ul>
        </section>
      )}
      {(loose.length > 0 || call) && (
        <section aria-labelledby="loose-title">
          <h2 id="loose-title"><Link to="/thoughts">Looking for a home</Link></h2>
          <ul>
            {call && <li><Link to={`/notes/${call.id}`}><strong>{left} {left === 1 ? 'note' : 'notes'}</strong> from “{call.title}”</Link></li>}
            {loose.slice(0, call ? 2 : 3).map((idea) => {
              const fit = suggest(idea.text, world.projects, world.people);
              return (
                <li key={idea.id} className="h-loose">
                  <Link to={`/thoughts?idea=${idea.id}`}>{idea.text}</Link>
                  {fit && <button type="button" className="chip-choice" onClick={() => { const undo = mark(); placeIdea(idea.id, fit.project.id); notify(`Added to ${fit.project.name}`, undo); }}><i className={`dot hue-${fit.project.hue}`} aria-hidden="true" />{fit.project.name}</button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function First() {
  const name = useStore((s) => s.me.name);
  return (
    <section className="h-first">
      <h1>A clear desk{name && `, ${firstName(name)}`}.</h1>
      <p>Bring something real: a brief, a call, or the idea that kept you up.</p>
      <div className="h-go">
        <Link to="/new" className="btn btn-primary btn-lg">Start a project</Link>
        <Link to="/notes?start=1" className="btn btn-lg"><Icon name="mic" size={16} /> Record a call</Link>
        <button type="button" className="btn btn-lg" onClick={focusBar}><Icon name="bulb" size={16} /> Write down a thought</button>
      </div>
    </section>
  );
}

export function Home() {
  const { projects, style, me } = useStore();
  const { set } = useStore.getState();
  const navigate = useNavigate();
  const level = useMotionLevel();
  const onboarded = useStore((s) => s.onboarded);
  useEffect(() => { if (!onboarded) navigate('/setup', { replace: true }); }, [onboarded, navigate]);
  const steps = nextSteps(projects);
  const open = projects.filter((p) => !p.parked);
  const recent = [...open].sort((a, b) => b.opened - a.opened)[0];
  const { pairs, loose } = useWeb();
  if (!recent) return <First />;

  const meets = pairs.length + loose.length;
  const titles: Record<WorkStyle, ReactNode> = {
    lightning: steps.length ? <>Today you could {steps.slice(0, 3).map(({ project, card }, i, all) => <span key={card.id}>{i > 0 && (i === all.length - 1 ? ' or ' : ', ')}<Link to={cardPath(project, card.id)} className={`into hue-${project.hue}`}>{asAction(card.title)}</Link></span>)}.</> : 'Everything is done for today.',
    deep: <>You were in the middle of <ProjectLink project={recent}>{recent.name}</ProjectLink>.</>,
    branching: meets ? <>{['', 'One place', 'Two places', 'Three places', 'Four places'][meets]} where your projects <em>meet.</em></> : <>What your projects <em>have in common</em> will show here.</>,
    visual: <>Everything you’re holding, <em>on one wall.</em></>,
    organizer: <>Just one thing, <em>for now.</em></>,
  };
  return (
    <div className={`home home-${style}`}>
      <header className="h-top">
        <div>
          <p>{greeting()}{me.name && `, ${firstName(me.name)}`}<time>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</time></p>
          <h1>{titles[style]}</h1>
        </div>
        <Menu label={`Arrangement: ${archetypes[style].name}. Change it`} className="btn btn-ghost btn-sm h-style"
          rows={['Arrange Home for', ...styleIds.map((id) => ({ label: archetypes[id].name, icon: workStyles[id].icon, checked: id === style, onSelect: () => set({ style: id }) })), null, { label: 'What each one changes', icon: 'sliders', to: '/settings' }]}>
          <Icon name={workStyles[style].icon} size={15} /> <span>{archetypes[style].name}</span> <Icon name="chevronDown" size={14} />
        </Menu>
      </header>
      <Quiet />
      <motion.div key={style} {...entrance(level)}>
        {style === 'lightning' && <Lightning steps={steps} />}
        {style === 'deep' && <Deep project={recent} />}
        {style === 'branching' && <Branching />}
        {style === 'visual' && <Visual />}
        {style === 'organizer' && <Organizer steps={steps} />}
      </motion.div>
      {style !== 'organizer' && <Aside />}
    </div>
  );
}
