import { useState, type DragEvent } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { Avatar, Choice, Menu, MiniCanvas, PhaseLine } from '../components/Parts';
import { ProjectForm, useProjectRows } from '../components/ProjectForm';
import { nextSteps } from '../lib/ask';
import { useStore } from '../lib/store';
import { when } from '../lib/time';
import { phaseOf, waitingOn } from '../lib/work';
import type { Project } from '../lib/types';
import '../styles/projects.css';

function Row({ project, look }: { project: Project; look: 'list' | 'wall' }) {
  const [editing, setEditing] = useState(false);
  const [over, setOver] = useState(false);
  const people = useStore((s) => s.people);
  const all = useStore((s) => s.projects);
  const { moveProject } = useStore.getState();
  const next = project.parked ? undefined : nextSteps([project])[0];
  const waits = [...new Set(waitingOn(project).map(({ card }) => card.who!))].map((id) => people.find((p) => p.id === id)).filter((p) => !!p);
  const others = all.filter((p) => !!p.parked === !!project.parked);
  const at = others.indexOf(project);
  const rows = useProjectRows(project, () => setEditing(true));
  const menu = (
    <Menu label={`More for ${project.name}`} rows={[
      ...rows.slice(0, -2),
      ...(at > 0 ? [{ label: 'Move up', icon: 'arrowUp' as const, onSelect: () => moveProject(project.id, others[at - 1].id) }] : []),
      ...(at < others.length - 1 ? [{ label: 'Move down', icon: 'chevronDown' as const, onSelect: () => moveProject(others[at + 1].id, project.id) }] : []),
      ...rows.slice(-2),
    ]} />
  );
  const drag = {
    draggable: true,
    onDragStart: (e: DragEvent) => e.dataTransfer.setData('text/svaa-project', project.id),
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes('text/svaa-project')) { e.preventDefault(); setOver(true); } },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => { e.preventDefault(); setOver(false); moveProject(e.dataTransfer.getData('text/svaa-project'), project.id); },
  };
  return (
    <li className={`hue-${project.hue}`} data-over={over || undefined} {...drag}>
      <Link to={`/project/${project.id}`} draggable={false}>
        {look === 'wall' && <span className="p-look"><MiniCanvas phase={phaseOf(project)} readable /></span>}
        <strong>{project.name}<span>{project.company}</span></strong>
        <PhaseLine project={project} />
        <span className="p-next">{next ? <><i className="light" aria-hidden="true" />{next.card.title}</> : project.parked ? project.about : 'No open steps'}
          {waits.length > 0 && <small>Waiting on {waits.map((p) => p.name.split(' ')[0]).join(' and ')}</small>}</span>
        <span className="p-people">{project.people.slice(0, 3).map((m) => { const p = people.find((x) => x.id === m.id); return p && <Avatar key={m.id} name={p.name} size={26} />; })}</span>
        <time>{when(project.opened)}</time>
      </Link>
      {menu}
      <Modal open={editing} onClose={() => setEditing(false)} title={project.name} description="Name, purpose and colour"><ProjectForm project={project} onDone={() => setEditing(false)} /></Modal>
    </li>
  );
}

export function Projects() {
  const projects = useStore((s) => s.projects);
  const style = useStore((s) => s.style);
  const [look, setLook] = useState<'list' | 'wall'>(style === 'visual' ? 'wall' : 'list');
  const [company, setCompany] = useState('');
  const open = projects.filter((p) => !p.parked && (!company || p.company === company));
  const parked = projects.filter((p) => p.parked);
  const companies = [...new Set(projects.filter((p) => !p.parked).map((p) => p.company))];
  return (
    <div className="projects">
      <div className="page-title-row">
        <h1>Projects</h1>
        <div className="actions">
          {companies.length > 1 && <select className="place" aria-label="Show one company" value={company} onChange={(e) => setCompany(e.target.value)}><option value="">Every company</option>{companies.map((c) => <option key={c}>{c}</option>)}</select>}
          <Choice label="Show as" value={look} options={[['list', 'List'], ['wall', 'Canvases']]} onChange={setLook} />
          <Link to="/new" className="btn btn-primary"><Icon name="plus" size={16} /> New project</Link>
        </div>
      </div>
      {open.length ? <ul className={`p-${look}`} aria-label="Open projects">{open.map((p) => <Row key={p.id} project={p} look={look} />)}</ul>
        : <div className="ideas-none"><h2>Nothing open right now.</h2><p>Bring a brief, a call or a loose idea, and Svaa suggests the phases.</p><Link to="/new" className="btn btn-primary">Start a project</Link></div>}
      {parked.length > 0 && !company && (
        <section className="p-parked" aria-labelledby="parked-title">
          <h2 id="parked-title">Parked</h2>
          <ul className="p-list" aria-label="Parked projects">{parked.map((p) => <Row key={p.id} project={p} look="list" />)}</ul>
        </section>
      )}
    </div>
  );
}
