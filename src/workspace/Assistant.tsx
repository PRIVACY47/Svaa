// The simulated assistant panel. Wording follows legacy/project-assistant.js.
import { Tabs } from 'radix-ui';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Modal } from '../components/Modal';
import { projectAnswer, readNotebook, type Answer } from '../lib/assistant';
import type { Project, SourceRef } from '../lib/types';

type Message = Answer | { role: 'user'; text: string; refs: SourceRef[] };
/** Kept while the app is open, one conversation per project. */
const history = new Map<string, Message[]>();
const prompts = ['What has been decided?', 'Where are the project files?', 'What should I do next?'];

function Sources({ refs, onOpen }: { refs: SourceRef[]; onOpen: (ref: SourceRef) => void }) {
  const unique = [...new Map(refs.map((r) => [JSON.stringify(r), r])).values()];
  if (!unique.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {unique.map((ref) => <button key={JSON.stringify(ref)} type="button" className="source" onClick={() => onOpen(ref)}>{ref.label} ↗</button>)}
    </div>
  );
}

/** Words fade in one after another; the whole answer is in the page from the start. */
function Streamed({ text }: { text: string }) {
  return <p className="streamed">{text.split(/(\s+)/).map((word, i) => <span key={i} style={{ animationDelay: `${Math.min(i * 18, 1500)}ms` }}>{word}</span>)}</p>;
}

function Ask({ project, onOpen }: { project: Project; onOpen: (ref: SourceRef) => void }) {
  const [messages, setMessages] = useState(() => history.get(project.id) ?? []);
  const [text, setText] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const send = (question: string) => {
    if (!question.trim()) return;
    const next: Message[] = [...messages, { role: 'user', text: question.trim(), refs: [] }, projectAnswer(project, question.trim())];
    history.set(project.id, next);
    setMessages(next);
    setText('');
  };
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight); }, [messages]);
  const submit = (e: FormEvent) => { e.preventDefault(); send(text); };
  return (
    <div className="grid gap-3">
      <div ref={log} className="chat" role="log" aria-label="Conversation" tabIndex={0}>
        {!messages.length && <p className="m-0 text-muted">Answers use the decisions, references and open steps in {project.title}.</p>}
        {messages.map((m, i) => (
          <article key={i} className={`message message-${m.role}`}>
            <p className="eyebrow m-0">{m.role === 'ai' ? 'Svaa AI' : 'You'}</p>
            {m.role === 'ai' ? <Streamed text={m.text} /> : <p>{m.text}</p>}
            <Sources refs={m.refs} onOpen={onOpen} />
          </article>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {prompts.map((q) => <button key={q} type="button" className="source" onClick={() => send(q)}>{q}</button>)}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input className="field" aria-label="Your question" required placeholder={`Ask about ${project.title}…`} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn-primary">Ask</button>
      </form>
    </div>
  );
}

function CatchUp({ project, onOpen }: { project: Project; onOpen: (ref: SourceRef) => void }) {
  const book = readNotebook(project);
  const done = project.steps.filter((s) => s.done);
  const sections: [string, string, SourceRef[]][] = [
    ['What we’re working on', book.origin?.content || project.description, book.origin ? [book.origin.ref] : []],
    ['Progress so far', `${project.stages.map((s) => s.name).join(' → ')}\nCurrent phase: ${book.stage.name}. ${done.length ? `Completed: ${done.map((s) => s.name).join(', ')}.` : (project.steps.length ? `All ${project.steps.length} steps are still open.` : 'No steps yet.')}`, []],
    ['Recorded decisions', book.decisions.map((d) => d.text).join('\n\n') || 'No decision has been recorded yet.', book.decisions.map((d) => d.ref)],
    ['Where the files live', book.files.map((f) => `${f.name} · ${f.place}`).join('\n') || 'No files attached yet.', book.files.map((f) => f.ref)],
    ['Where to begin', book.action ? `${book.action.text} · ${book.action.place}` : 'Review the canvas and choose a first step.', book.action ? [book.action.ref] : []],
  ];
  return (
    <div className="grid gap-4">
      {sections.map(([title, body, refs]) => (
        <section key={title}>
          <h3>{title}</h3>
          <p className="m-0 whitespace-pre-line">{body}</p>
          <Sources refs={refs} onOpen={onOpen} />
        </section>
      ))}
    </div>
  );
}

export type AssistantTab = 'ask' | 'catchup';

export function Assistant({ project, tab, onTab, onClose, onOpen, onDecision }: {
  project: Project;
  tab: AssistantTab | null;
  onTab: (tab: AssistantTab) => void;
  onClose: () => void;
  onOpen: (ref: SourceRef) => void;
  onDecision: () => void;
}) {
  return (
    <Modal open={tab !== null} onClose={onClose} title="Ask AI" description={`${project.title} · simulated assistant`} variant="side">
      <Tabs.Root value={tab ?? 'ask'} onValueChange={(v) => onTab(v as AssistantTab)}>
        <Tabs.List className="segmented" aria-label="Assistant view">
          <Tabs.Trigger value="ask" asChild><button data-state={tab === 'ask' ? 'on' : 'off'}>Ask Svaa</button></Tabs.Trigger>
          <Tabs.Trigger value="catchup" asChild><button data-state={tab === 'catchup' ? 'on' : 'off'}>Teammate catch-up</button></Tabs.Trigger>
        </Tabs.List>
        <button type="button" className="source my-3" onClick={onDecision}>+ Record a decision</button>
        <Tabs.Content value="ask"><Ask project={project} onOpen={onOpen} /></Tabs.Content>
        <Tabs.Content value="catchup"><CatchUp project={project} onOpen={onOpen} /></Tabs.Content>
      </Tabs.Root>
    </Modal>
  );
}
