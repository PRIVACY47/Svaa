import { currentStage, openSteps, progress } from '../lib/project';
import { useStore } from '../lib/store';
import type { WorkStyle } from '../lib/types';
import { workStyles } from '../lib/workStyles';
import { Icon } from './Icon';

/** A miniature of what Home puts first for a work style. Ported from dashboardModule. */
export function Preview({ style }: { style: WorkStyle }) {
  const projects = useStore((s) => s.projects);
  const thoughts = useStore((s) => s.thoughts);
  const last = useStore((s) => s.lastProject);
  const p = projects.find((x) => x.id === last) ?? projects[0];
  const i = currentStage(p);
  const open = p.steps.find((s) => !s.done);
  const design = workStyles[style];

  let body;
  if (style === 'lightning') {
    body = (
      <div className="flex gap-3">
        <span className="aurora-bg grid size-11 shrink-0 place-items-center rounded"><Icon name="check" size={22} /></span>
        <div><p className="m-0 text-sm text-muted">{p.title} · {open?.stage ?? p.stages[i].name}</p><h3 className="m-0">{open?.name || p.next || 'Open the canvas'}</h3></div>
      </div>
    );
  } else if (style === 'deep') {
    body = <><h3 className="m-0">{p.title}</h3><p className="m-0 text-sm text-muted">{p.stages[i].name} · Session context</p><p className="mb-0">{p.nodes[i]?.[0]?.content ?? p.summary}</p></>;
  } else if (style === 'branching') {
    const threads = [['aster', 'Client work'], ['fieldnotes', 'Writing']].flatMap(([id, tag]) => {
      const target = projects.find((x) => x.id === id);
      const thought = thoughts.find((t) => !t.moved && t.tag === tag);
      return target && thought ? [{ target, thought }] : [];
    });
    body = threads.length
      ? <ul className="m-0 grid list-none gap-3 p-0">{threads.map(({ target, thought }) => (
          <li key={target.id} className="border-l-2 border-accent pl-3"><p className="m-0 text-sm">{thought.text}</p><strong className="text-sm text-muted">↳ {target.title}</strong></li>
        ))}</ul>
      : <p className="m-0">Capture a thought to start a new thread.</p>;
  } else if (style === 'visual') {
    body = (
      <>
        <strong>{p.title}</strong>
        <p className="mt-1 mb-3 text-sm text-muted">{p.stages[i].name} · {progress(p)}% complete</p>
        <progress className="bar w-full" value={progress(p)} max={100} aria-label="Project progress" />
      </>
    );
  } else {
    body = <><p className="m-0 text-sm text-muted">Return here</p><h3 className="m-0">{p.title}</h3><p className="mb-0">{open?.name ?? 'Revisit your notes'}</p></>;
  }

  return (
    <div>
      <p className="eyebrow mt-0 mb-4 flex items-center gap-2"><Icon name={design.icon} /> {design.moves}</p>
      {body}
    </div>
  );
}
