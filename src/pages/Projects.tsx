import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useMotionLevel } from '../lib/appearance';
import { progress } from '../lib/project';
import { useStore } from '../lib/store';

const filters = ['All projects', 'In motion', 'Exploring', 'Client work', 'Product', 'Writing'];

export function Projects() {
  const projects = useStore((s) => s.projects);
  const level = useMotionLevel();
  const [filter, setFilter] = useState(filters[0]);
  const [layout, setLayout] = useState<'Cards' | 'List'>('Cards');
  const [query, setQuery] = useState('');
  const items = projects
    .filter((p) => filter === filters[0] || p.status === filter || p.category === filter)
    .filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(query.toLowerCase()));

  const toggle = <T extends string>(name: T, value: T, set: (v: T) => void) => (
    <button key={name} type="button" aria-pressed={name === value} data-state={name === value ? 'on' : 'off'} onClick={() => set(name)}>{name}</button>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0">Your <span className="aurora-text">projects</span></h1>
        <Link to="/new" className="btn btn-primary">+ New project</Link>
      </div>
      <div className="segmented mb-3" role="group" aria-label="Filter projects">{filters.map((f) => toggle(f, filter, setFilter))}</div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" className="field max-w-xs" aria-label="Find a project" placeholder="Find a project…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="segmented" role="group" aria-label="Layout">{(['Cards', 'List'] as const).map((l) => toggle(l, layout, setLayout))}</div>
      </div>
      <p className="sr-only" role="status">{items.length} projects shown</p>
      <ul className={`m-0 grid list-none gap-4 p-0 ${layout === 'Cards' ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`} aria-label="Projects">
        {items.map((p) => (
          <motion.li key={p.id} layout={level === 'full'} className="grid">
            <Link to={`/project/${p.id}/canvas`} className={`card p-5 ${layout === 'List' ? 'sm:flex! items-center gap-5' : ''}`}>
              <span className="eyebrow">{p.category} · {p.status}</span>
              <h2 className="my-2 text-xl">{p.title}</h2>
              <p className="mt-0 mb-3 flex-1 text-sm text-muted">{p.description}</p>
              <span className="flex min-w-40 items-center gap-3 text-sm text-muted">
                <progress className="bar flex-1" value={progress(p)} max={100} aria-label={`${p.title} progress`} />{progress(p)}%
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
      {!items.length && <p className="text-muted">No projects in this view. Try another filter.</p>}
    </>
  );
}
