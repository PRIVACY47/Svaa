import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useMotionLevel } from '../lib/appearance';
import { projectAnswer } from '../lib/assistant';
import { fly } from '../lib/fly';
import { currentStage } from '../lib/project';
import { useStore } from '../lib/store';
import type { Project } from '../lib/types';
import { Modal } from './Modal';

export function PlaceIdea({ thoughtId, onClose }: { thoughtId: string | null; onClose: () => void }) {
  return (
    <Modal open={thoughtId !== null} onClose={onClose} title="Add idea to canvas" description="Choose where this idea belongs">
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
  const level = useMotionLevel();
  const [projectId, setProjectId] = useState(last);
  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  const [stage, setStage] = useState(currentStage(project));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // The idea flies from where it was written to the projects link.
    const form = event.currentTarget as HTMLElement;
    fly(level, form.querySelector('blockquote'), document.querySelector('.sidebar a[href$="/projects"]'));
    placeIdea(thoughtId, project.id, stage);
    notify(`Idea added to ${project.stages[stage].name}`);
    onClose();
    const card = useStore.getState().thoughts.find((t) => t.id === thoughtId)?.card;
    navigate(`/project/${project.id}/canvas?card=${card}`);
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      <blockquote className="m-0 border-l-2 border-accent pl-4">{thought?.text}</blockquote>
      <label className="grid gap-1 font-semibold">Project
        <select className="field" value={project.id} onChange={(e) => {
          setProjectId(e.target.value);
          setStage(currentStage(projects.find((p) => p.id === e.target.value)!));
        }}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <label className="grid gap-1 font-semibold">Phase
        <select className="field" value={stage} onChange={(e) => setStage(Number(e.target.value))}>
          {project.stages.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" className="btn" onClick={() => { onClose(); navigate(`/new?idea=${thoughtId}`); }}>Create a new project</button>
        <button className="btn btn-primary" type="submit">Add to this canvas →</button>
      </div>
    </form>
  );
}

export function Guidance({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const navigate = useNavigate();
  const answer = project && projectAnswer(project, 'What should I do next?');
  return (
    <Modal open={project !== null} onClose={onClose} title="What should I do next?" description={project?.title ?? ''}>
      <p className="text-lg">{answer?.text}</p>
      <p className="text-sm text-muted">Simulated answer, built from this project’s steps and cards.</p>
      <div className="flex justify-end">
        <button className="btn btn-primary" onClick={() => { onClose(); navigate(`/project/${project!.id}/canvas`); }}>Open the project →</button>
      </div>
    </Modal>
  );
}
