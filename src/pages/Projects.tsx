import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { currentStage, progress } from '../lib/project';
import { useStore } from '../lib/store';

const filters = ['All', 'In motion', 'Exploring', 'Client work', 'Speaking', 'Engineering'];

export function Projects() {
  const projects = useStore((s) => s.projects);
  const level = useMotionLevel();
  const [filter, setFilter] = useState(filters[0]);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  useEffect(() => { document.title = 'Projects · Svaa'; }, []);
  const items = projects
    .filter((p) => filter === filters[0] || p.status === filter || p.category === filter)
    .filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Projects</h1>
          <p className="sub">{projects.length} {projects.length === 1 ? 'project' : 'projects'}, each with its phases, canvas and files.</p>
        </div>
        <Link to="/new" className="btn btn-primary"><Icon name="plus" size={15} /> New project</Link>
      </header>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="tabs" role="group" aria-label="Filter projects">
          {filters.map((f) => <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}
        </div>
        <span className="flex-1" />
        <label className="search-field">
          <Icon name="search" size={15} />
          <input type="search" aria-label="Find a project" placeholder="Find a project" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="tabs" role="group" aria-label="Layout">
          <button type="button" aria-pressed={layout === 'grid'} aria-label="Cards" onClick={() => setLayout('grid')}><Icon name="grid" size={15} /></button>
          <button type="button" aria-pressed={layout === 'list'} aria-label="List" onClick={() => setLayout('list')}><Icon name="list" size={15} /></button>
        </div>
      </div>
      <p className="sr-only" role="status">{items.length} projects shown</p>
      <ul className={`project-${layout}`} aria-label="Projects">
        {items.map((p) => {
          const stage = p.stages[currentStage(p)];
          const percent = progress(p);
          return (
            <motion.li key={p.id} layout={level === 'full'} className="grid">
              <Link to={`/project/${p.id}/canvas`} className="card card-lift project-card">
                <span className="project-swatch" style={{ background: p.color }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tag">{stage?.name}</span>
                    <span className="text-xs text-muted">{p.category} · {p.status}</span>
                  </div>
                  <h2 className="project-title">{p.title}</h2>
                  <p className="project-desc">{p.description}</p>
                </div>
                <div className="project-meter">
                  <span className="bar flex-1" role="progressbar" aria-label={`${p.title} progress`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></span>
                  <span className="text-xs text-muted">{percent}%</span>
                </div>
              </Link>
            </motion.li>
          );
        })}
      </ul>
      {!items.length && <p className="empty">No projects in this view. Try another filter.</p>}
    </>
  );
}
