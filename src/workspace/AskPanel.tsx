import { useEffect, useRef } from 'react';
import { AnswerView } from '../components/Answer';
import { Icon } from '../components/Icon';
import { suggestions } from '../lib/ask';
import { useAsking, useWorld } from '../lib/useWorld';
import type { Project } from '../lib/types';

/** Svaa AI beside one project. It answers from this project only. */
export function AskPanel({ project }: { project: Project }) {
  const world = useWorld();
  const { turns, setPanel, send, clear } = useAsking();
  const asked = turns[project.id] ?? [];
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { const last = end.current?.lastElementChild?.previousElementSibling; (last ?? end.current)?.scrollIntoView({ block: 'start' }); }, [asked.length]);
  return (
    <aside className="ask-panel" aria-label="Svaa AI">
      <header><h2>Svaa AI</h2>{asked.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => clear(project.id)}>Clear</button>}
        <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Close Svaa AI" onClick={() => setPanel(false)}><Icon name="x" size={16} /></button></header>
      <div ref={end} className="ask-turns" aria-live="polite">
        {asked.map((t) => <AnswerView key={t.id} turn={t} scope={project.id} small />)}
        {!asked.length ? <div className="ask-start"><p>What do you want to know about {project.name}?</p>{suggestions(world, project.id).slice(0, 5).map((q) => <button key={q} type="button" onClick={() => send(q, project.id)}>{q}<Icon name="arrow" size={15} /></button>)}</div> : <span />}
      </div>
      <form className="ask-line" onSubmit={(e) => { e.preventDefault(); const box = e.currentTarget.elements.namedItem('q') as HTMLInputElement; if (box.value.trim()) send(box.value, project.id); box.value = ''; }}>
        <input name="q" className="field" aria-label={`Ask about ${project.name}`} placeholder="Ask about this project" autoComplete="off" /><button type="submit" className="btn btn-primary btn-icon" aria-label="Ask"><Icon name="arrowUp" size={16} /></button>
      </form>
    </aside>
  );
}
