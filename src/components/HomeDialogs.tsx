import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { projectAnswer } from '../lib/assistant';
import { currentStage } from '../lib/project';
import { useStore } from '../lib/store';
import type { Project } from '../lib/types';
import { Icon } from './Icon';
import { Modal } from './Modal';

export function PlaceIdea({ thoughtId, onClose }: { thoughtId: string | null; onClose: () => void }) {
  return (
    <Modal open={thoughtId !== null} onClose={onClose} title="Add to a canvas" description="Choose where this idea belongs. You can move it later.">
      {thoughtId && <PlaceForm thoughtId={thoughtId} onClose={onClose} />}
    </Modal>
  );
}

function PlaceForm({ thoughtId, onClose }: { thoughtId: string; onClose: () => void }) {
  const projects = useStore((s) => s.projects);
  const thought = useStore((s) => s.thoughts.find((t) => t.id === thoughtId));
  const last = useStore((s) => s.lastProject);
  const { placeIdea, notify } = useStore.getState();
  const navigate = useNavigate();
  const [projectId, setProjectId] = useState(last);
  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  const [stage, setStage] = useState(currentStage(project));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    placeIdea(thoughtId, project.id, stage);
    notify(`Idea added to ${project.stages[stage].name}`);
    onClose();
    const card = useStore.getState().thoughts.find((t) => t.id === thoughtId)?.card;
    navigate(`/project/${project.id}/canvas?card=${card}`);
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <blockquote className="quote">{thought?.text}</blockquote>
      <label className="label">Project
        <select className="field" value={project.id} onChange={(e) => {
          setProjectId(e.target.value);
          setStage(currentStage(projects.find((p) => p.id === e.target.value)!));
        }}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <label className="label">Phase
        <select className="field" value={stage} onChange={(e) => setStage(Number(e.target.value))}>
          {project.stages.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
        </select>
      </label>
      <div className="mt-2 flex flex-wrap justify-between gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => { onClose(); navigate(`/new?idea=${thoughtId}`); }}>Start a new project instead</button>
        <button className="btn btn-primary" type="submit">Add to this canvas</button>
      </div>
    </form>
  );
}

export function Guidance({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const navigate = useNavigate();
  const answer = project && projectAnswer(project, 'What should I do next?');
  return (
    <Modal open={project !== null} onClose={onClose} title="What should I do next?" description={project?.title ?? ''}>
      <div className="ai-answer">
        <span className="ai-badge" aria-hidden="true"><Icon name="sparkles" size={14} /></span>
        <p className="text-base">{answer?.text}</p>
      </div>
      <p className="mt-3 text-xs text-muted">Svaa AI is simulated in this demo. The answer is built from this project’s steps and cards.</p>
      <div className="mt-5 flex justify-end">
        <button className="btn btn-primary" onClick={() => { onClose(); navigate(`/project/${project!.id}/canvas`); }}>Open the project <Icon name="arrow" size={16} /></button>
      </div>
    </Modal>
  );
}
