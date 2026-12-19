// Svaa AI inside a project: a dock that is always there, and a panel beside the work.
// Answers are simulated from the project's own cards, steps and files (lib/assistant.ts).
import { Tabs } from 'radix-ui';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Icon } from '../components/Icon';
import { askSvaa, readNotebook, type Answer } from '../lib/assistant';
import { canDictate, useDictation } from '../lib/dictation';
import type { Project, SourceRef } from '../lib/types';

type Message = Answer | { role: 'user'; text: string; refs: SourceRef[] };
export type AssistantTab = 'ask' | 'catchup';

/** Kept while the app is open, one conversation per project. */
const history = new Map<string, Message[]>();

export function useConversation(project: Project) {
  const [messages, setMessages] = useState<Message[]>(() => history.get(project.id) ?? []);
  const send = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const next: Message[] = [...messages, { role: 'user', text: q, refs: [] }, askSvaa(project, q)];
    history.set(project.id, next);
    setMessages(next);
  };
  return { messages, send };
}
export type Conversation = ReturnType<typeof useConversation>;

/** A text box that also takes dictation. */
function useVoiceText() {
  const [text, setText] = useState('');
  const voice = useDictation((piece) => setText((now) => (now.trim() ? `${now.trimEnd()} ${piece}` : piece)));
  const shown = voice.listening && voice.interim ? `${text}${text ? ' ' : ''}${voice.interim}` : text;
  return { text, setText, voice, shown };
}

function Mic({ voice }: { voice: ReturnType<typeof useDictation> }) {
  return (
    <button type="button" className={`mic mic-sm ${voice.listening ? 'mic-on' : ''}`} onClick={voice.toggle} disabled={!canDictate}
      aria-label={voice.listening ? 'Stop voice typing' : 'Ask by voice'} aria-pressed={voice.listening}
      title={canDictate ? undefined : 'Voice typing is not available in this browser'}>
      <Icon name={voice.listening ? 'stop' : 'mic'} size={15} />
    </button>
  );
}

const quick: [string, string][] = [['What should I do next?', 'What next?'], ['What has been decided?', 'Decisions'], ['Where are the project files?', 'Files']];

/** Always on screen in a project. Typing here opens the panel with the answer. */
export function AiDock({ project, onAsk, onCatchUp }: { project: Project; onAsk: (q: string) => void; onCatchUp: () => void }) {
  const { text, setText, voice, shown } = useVoiceText();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    voice.stop();
    if (!text.trim()) return;
    onAsk(text);
    setText('');
  };
  return (
    <form className="ai-dock" aria-label="Ask Svaa AI" onSubmit={submit}>
      <div className="ai-dock-chips">
        {quick.map(([q, label]) => <button key={q} type="button" className="chip-choice" onClick={() => onAsk(q)}>{label}</button>)}
        <button type="button" className="chip-choice" onClick={onCatchUp}>Catch me up</button>
      </div>
      <span className="ai-dock-badge" aria-hidden="true"><Icon name="sparkles" size={15} /></span>
      <label htmlFor="ai-dock-input" className="sr-only">Ask Svaa about this project</label>
      <input id="ai-dock-input" className="ai-dock-input" autoComplete="off" value={shown} readOnly={voice.listening}
        placeholder={voice.listening ? 'Listening…' : `Ask Svaa about ${project.title}…`} onChange={(e) => setText(e.target.value)} />
      <Mic voice={voice} />
      <button type="submit" className="ai-send" aria-label="Ask" disabled={!text.trim()}><Icon name="arrowUp" size={15} /></button>
    </form>
  );
}

function Sources({ refs, onOpen }: { refs: SourceRef[]; onOpen: (ref: SourceRef) => void }) {
  const unique = [...new Map(refs.map((r) => [JSON.stringify(r), r])).values()];
  if (!unique.length) return null;
  return (
    <div className="sources">
      {unique.map((ref) => (
        <button key={JSON.stringify(ref)} type="button" className="source" onClick={() => onOpen(ref)}>
          <Icon name={ref.tab === 'library' ? 'paperclip' : ref.tab === 'steps' ? 'checklist' : 'note'} size={12} />{ref.label}
        </button>
      ))}
    </div>
  );
}

/** Words fade in one after another; the whole answer is in the page from the start. */
function Streamed({ text }: { text: string }) {
  return <p className="streamed">{text.split(/(\s+)/).map((word, i) => <span key={i} style={{ animationDelay: `${Math.min(i * 16, 1400)}ms` }}>{word}</span>)}</p>;
}

function Ask({ project, conversation, onOpen }: { project: Project; conversation: Conversation; onOpen: (ref: SourceRef) => void }) {
  const { messages, send } = conversation;
  const { text, setText, voice, shown } = useVoiceText();
  const log = useRef<HTMLDivElement>(null);
  const book = readNotebook(project);
  const done = project.steps.filter((s) => s.done).length;
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages]);
  const submit = (e: FormEvent) => { e.preventDefault(); voice.stop(); send(text); setText(''); };
  return (
    <>
      <div ref={log} className="chat" role="log" aria-label="Conversation" tabIndex={0}>
        <div className="ai-guide">
          <p className="eyebrow">Where things stand</p>
          <p>{book.stage.name} phase · {done} of {project.steps.length} steps done.</p>
          {book.action && (
            <p>I would start with <button type="button" className="link" onClick={() => onOpen(book.action!.ref)}>{book.action.text}</button>.</p>
          )}
        </div>
        {messages.map((m, i) => (
          <article key={i} className={`message message-${m.role}`}>
            {m.role === 'ai'
              ? <><span className="sr-only">Svaa AI: </span><Streamed text={m.text} /><Sources refs={m.refs} onOpen={onOpen} /></>
              : <p><span className="sr-only">You: </span>{m.text}</p>}
          </article>
        ))}
      </div>
      <div className="ai-compose">
        {!messages.length && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {quick.map(([q]) => <button key={q} type="button" className="chip-choice" onClick={() => send(q)}>{q}</button>)}
          </div>
        )}
        <form onSubmit={submit} className="ai-input">
          <label htmlFor="ai-question" className="sr-only">Your question</label>
          <input id="ai-question" autoComplete="off" value={shown} readOnly={voice.listening}
            placeholder={voice.listening ? 'Listening…' : 'Ask a follow-up…'} onChange={(e) => setText(e.target.value)} />
          <Mic voice={voice} />
          <button type="submit" className="ai-send" aria-label="Ask" disabled={!text.trim()}><Icon name="arrowUp" size={15} /></button>
        </form>
        {voice.error && <p className="form-error mt-2 text-xs">{voice.error}</p>}
      </div>
    </>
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
    <div className="chat catchup" role="region" tabIndex={0} aria-label="Teammate catch-up">
      <p className="text-sm text-muted">A brief for anyone joining {project.title}, written from what is in it today.</p>
      {sections.map(([title, body, refs]) => (
        <section key={title}>
          <h3>{title}</h3>
          <p className="whitespace-pre-line">{body}</p>
          <Sources refs={refs} onOpen={onOpen} />
        </section>
      ))}
    </div>
  );
}

/** Sits beside the work rather than over it, so the project stays usable while it is open. */
export function AiPanel({ project, tab, conversation, onTab, onClose, onOpen, onDecision }: {
  project: Project;
  tab: AssistantTab;
  conversation: Conversation;
  onTab: (tab: AssistantTab) => void;
  onClose: () => void;
  onOpen: (ref: SourceRef) => void;
  onDecision: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>(tab === 'ask' ? '#ai-question' : '[role="tab"][data-state="active"]')?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
  return (
    <aside ref={panel} className="ai-panel" aria-labelledby="ai-title" onKeyDown={keys}>
      <header className="ai-panel-head">
        <span className="ai-badge" aria-hidden="true"><Icon name="sparkles" size={15} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="ai-title">Svaa AI</h2>
          <p className="truncate text-xs text-muted">Reads everything in {project.title}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Close Svaa AI" onClick={onClose}><Icon name="x" size={16} /></button>
      </header>
      <Tabs.Root value={tab} onValueChange={(v) => onTab(v as AssistantTab)} className="ai-panel-tabs">
        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <Tabs.List className="tabs" aria-label="Svaa AI view">
            <Tabs.Trigger value="ask">Ask</Tabs.Trigger>
            <Tabs.Trigger value="catchup">Catch-up</Tabs.Trigger>
          </Tabs.List>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDecision}><Icon name="flag" size={14} /> Record a decision</button>
        </div>
        <Tabs.Content value="ask" className="ai-panel-body"><Ask project={project} conversation={conversation} onOpen={onOpen} /></Tabs.Content>
        <Tabs.Content value="catchup" className="ai-panel-body"><CatchUp project={project} onOpen={onOpen} /></Tabs.Content>
      </Tabs.Root>
      <p className="ai-note">Answers are simulated from this project’s cards, steps and files.</p>
    </aside>
  );
}
