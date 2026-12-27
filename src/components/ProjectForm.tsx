import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { kinds } from '../lib/plan';
import { useStore } from '../lib/store';
import { log } from '../lib/work';
import { hues, type Hue, type Project } from '../lib/types';
import type { MenuRow } from './Parts';

export const HuePicker = ({ value, onChange }: { value: Hue; onChange: (hue: Hue) => void }) => (
  <div className="hues" role="radiogroup" aria-label="Colour">
    {hues.map((h) => <button key={h} type="button" role="radio" aria-checked={h === value} aria-label={h} className={`hue-${h}`} onClick={() => onChange(h)} />)}
  </div>
);

/** The few facts about a project that aren't on its canvas. */
export function ProjectForm({ project, onDone }: { project: Project; onDone: () => void }) {
  const [name, setName] = useState(project.name);
  const [about, setAbout] = useState(project.about);
  const [company, setCompany] = useState(project.company);
  const [kind, setKind] = useState(project.kind);
  const [hue, setHue] = useState(project.hue);
  const companies = useStore((s) => s.projects).map((p) => p.company).filter((c, i, all) => c && all.indexOf(c) === i);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    useStore.getState().change(project.id, (p) => ({ ...p, name: name.trim(), about: about.trim(), company: company.trim() || kind, kind, hue }));
    onDone();
  };
  return (
    <form className="form" onSubmit={save}>
      <label className="label">Name<input className="field" required value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="label">What it’s for<textarea className="field" rows={3} value={about} onChange={(e) => setAbout(e.target.value)} /></label>
      <div className="form-two">
        <label className="label">Company or client<input className="field" list="companies" value={company} onChange={(e) => setCompany(e.target.value)} /><datalist id="companies">{companies.map((c) => <option key={c} value={c} />)}</datalist></label>
        <label className="label">Kind<select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>{[...new Set([...kinds, kind])].map((k) => <option key={k}>{k}</option>)}</select></label>
      </div>
      <div className="label">Colour<HuePicker value={hue} onChange={setHue} /></div>
      <div className="form-end"><button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button><button type="submit" className="btn btn-primary">Save</button></div>
    </form>
  );
}

/** What you can do with a whole project, wherever its menu appears. */
export function useProjectRows(project: Project | undefined, onEdit: () => void, leave = false): (MenuRow | null)[] {
  const navigate = useNavigate();
  const { change, copyProject, removeProject, notify, mark } = useStore.getState();
  if (!project) return [];
  return [
    { label: 'Name, company and colour', icon: 'edit', onSelect: onEdit },
    { label: 'Make a copy', icon: 'copy', onSelect: () => { const undo = mark(); const id = copyProject(project.id); notify(`${project.name} is copied`, undo); navigate(`/project/${id}`); } },
    project.parked
      ? { label: 'Bring it back', icon: 'refresh', onSelect: () => { change(project.id, (p) => log({ ...p, parked: false, opened: Date.now() }, 'You brought this project back')); notify(`${project.name} is open again`); } }
      : { label: 'Park it for now', icon: 'archive', onSelect: () => { const undo = mark(); change(project.id, (p) => log({ ...p, parked: true }, 'You parked this project')); notify(`${project.name} is parked. It keeps everything.`, undo); if (leave) navigate('/projects'); } },
    null,
    { label: 'Delete', icon: 'trash', danger: true, onSelect: () => { const undo = mark(); removeProject(project.id); if (leave) navigate('/projects'); notify(`${project.name} is deleted`, undo); } },
  ];
}
