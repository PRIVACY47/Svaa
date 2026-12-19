import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Wave } from '../components/Capture';
import { Icon, type IconName } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { draftFromIdea, planError, type PlanRow } from '../lib/build';
import { canDictate, useDictation } from '../lib/dictation';
import { readFiles, sameFile } from '../lib/files';
import { planFor, projectTypes } from '../lib/plan';
import { useStore } from '../lib/store';

const row = (phase = '', task = ''): PlanRow => ({ id: crypto.randomUUID(), phase, task });
type Start = 'blank' | 'own' | 'suggest';
const starts: [Start, IconName, string, string][] = [
  ['blank', 'pen', 'A blank canvas', 'Just start. Everything you added waits on the canvas.'],
  ['own', 'list', 'My own phases', 'Name the stages yourself. Add a first step if you like.'],
  ['suggest', 'sparkles', 'Suggest a structure', 'Svaa AI proposes phases from what you shared. Change anything.'],
];
const steps = ['Begin', 'Bring what you have', 'Choose a shape'];
/** Where the unfinished draft was left, so a quick look elsewhere does not lose your place. */
const left = { step: 0, start: null as Start | null };

function Step({ index, children }: { index: number; children: ReactNode }) {
  const level = useMotionLevel();
  return (
    <motion.section aria-labelledby={`step-${index}`}
      initial={level === 'off' ? false : { opacity: 0, y: level === 'full' ? 10 : 0 }} animate={{ opacity: 1, y: 0 }}
      exit={level === 'off' ? undefined : { opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.section>
  );
}

export function NewProject() {
  const draft = useStore((s) => s.draft);
  const thoughts = useStore((s) => s.thoughts);
  const { setDraft, createProject, notify } = useStore.getState();
  const level = useMotionLevel();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [step, setStepState] = useState(() => (draft.name.trim() ? left.step : 0));
  const [start, setStartState] = useState<Start>(() => (draft.name.trim() && left.start) || (draft.plan.length ? 'own' : 'blank'));
  const setStep = (next: number) => { left.step = next; setStepState(next); };
  const setStart = (next: Start) => { left.start = next; setStartState(next); };
  const [error, setError] = useState<{ message: string; field: 'name' | 'plan' } | null>(null);
  const [removed, setRemoved] = useState<{ row: PlanRow; index: number } | null>(null);
  const [status, setStatus] = useState('');
  const [over, setOver] = useState(false);
  const nameField = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  const voice = useDictation((piece) => {
    const now = useStore.getState().draft.context;
    setDraft({ context: now.trim() ? `${now.trimEnd()} ${piece}` : piece });
  });

  // "?idea=<id>" starts a fresh draft from that idea, once.
  useEffect(() => {
    const id = params.get('idea');
    if (!id) return;
    const idea = useStore.getState().thoughts.find((t) => t.id === id);
    if (idea) {
      setDraft(draftFromIdea(idea));
      left.step = 0;
      left.start = null;
      setStepState(0);
      setStartState('blank');
    }
    setParams({}, { replace: true });
  }, [params, setParams, setDraft]);

  // Keyboard and screen reader users land on each new step's question, once it has appeared.
  const focusHeading = useCallback((el: HTMLHeadingElement | null) => { if (el && moved.current) el.focus({ preventScroll: true }); }, []);
  useEffect(() => { nameField.current?.focus(); }, []);

  const ideas = thoughts.filter((t) => !t.moved || draft.ideas.includes(t.id));
  const plan = draft.plan;
  const setPlan = (next: PlanRow[]) => { setDraft({ plan: next }); setError(null); };

  const addFiles = async (list: Iterable<File>) => {
    const added = await readFiles(list);
    const current = useStore.getState().draft.files;
    setDraft({ files: [...current, ...added.filter((f) => !current.some((c) => sameFile(c, f)))] });
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    addFiles(event.dataTransfer.files);
  };

  const go = (next: number) => {
    if (next > 0 && !draft.name.trim()) {
      setError({ message: 'Give your project a name', field: 'name' });
      nameField.current?.focus();
      return;
    }
    setError(null);
    voice.stop();
    moved.current = true;
    setStep(next);
  };

  const suggest = () => {
    const next = planFor(draft, thoughts).map((s) => row(s.phase, s.task));
    setPlan(next);
    setRemoved(null);
    setStatus(`${next.length} phases suggested. Change anything before you open the canvas.`);
  };
  const choose = (value: Start) => {
    setStart(value);
    if (value === 'blank') { setPlan([]); setStatus('No phases. The project opens as one canvas.'); }
    if (value === 'own' && !plan.length) setPlan([row(), row()]);
    if (value === 'suggest') suggest();
  };

  const move = (index: number, by: number) => {
    const next = [...plan];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setPlan(next);
    setStatus(`${next[index + by].phase || 'Phase'} moved to position ${index + by + 1}`);
  };
  const remove = (index: number) => {
    setRemoved({ row: plan[index], index });
    setPlan(plan.filter((_, i) => i !== index));
    setStatus('Phase removed');
  };
  const undo = () => {
    if (!removed) return;
    const next = [...plan];
    next.splice(removed.index, 0, removed.row);
    setPlan(next);
    setRemoved(null);
    setStatus('Phase restored');
  };

  const create = () => {
    const problem = planError(draft);
    if (problem) {
      setError(problem);
      if (problem.field === 'name') { moved.current = true; setStep(0); }
      return;
    }
    const id = createProject();
    left.step = 0;
    left.start = null;
    notify('Your project is ready');
    navigate(`/project/${id}/canvas`);
  };

  const material = [draft.context.trim() && 'your notes', draft.files.length && `${draft.files.length} ${draft.files.length === 1 ? 'file' : 'files'}`, draft.ideas.length && `${draft.ideas.length} ${draft.ideas.length === 1 ? 'idea' : 'ideas'}`].filter(Boolean);

  return (
    <div className="wizard">
      <header className="wizard-head">
        <p className="eyebrow">New project</p>
        <ol className="wizard-steps" aria-label="Steps">
          {steps.map((name, i) => (
            <li key={name} data-state={i < step ? 'done' : i === step ? 'now' : 'later'} aria-current={i === step ? 'step' : undefined}>
              <button type="button" onClick={() => go(i)} disabled={i > step && !draft.name.trim()}>
                <span className="wizard-num" aria-hidden="true">{i < step ? <Icon name="check" size={12} /> : i + 1}</span>{name}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {step === 0 && <Step key="step-0" index={0}>
          <h1 id="step-0" ref={focusHeading} tabIndex={-1} className="outline-none">What are you starting?</h1>
          <p className="sub">A name is enough. If there is more in your head, pour it out below, as messy as it is.</p>
          <label className="sr-only" htmlFor="project-name">Project name</label>
          <input id="project-name" ref={nameField} className="wizard-name" placeholder="e.g. Founders newsletter" value={draft.name}
            aria-invalid={error?.field === 'name'} aria-describedby={error?.field === 'name' ? 'form-error' : undefined}
            onChange={(e) => { setDraft({ name: e.target.value }); setError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') go(1); }} />
          <div className="mt-6 flex items-end justify-between gap-3">
            <label htmlFor="project-dump" className="label">
              <span>The brain dump <span className="hint">(optional)</span></span>
            </label>
            <button type="button" className={`btn btn-sm ${voice.listening ? 'btn-accent' : 'btn-ghost'}`} onClick={voice.toggle} disabled={!canDictate} aria-pressed={voice.listening}
              title={canDictate ? undefined : 'Voice typing is not available in this browser'}>
              {voice.listening ? <><Wave on /> Stop</> : <><Icon name="mic" size={14} /> Speak it</>}
            </button>
          </div>
          <textarea id="project-dump" className="field dump mt-2" rows={6} placeholder="Notes, links, a brief, loose thoughts. Svaa keeps your words exactly as written, on the first canvas."
            value={voice.listening && voice.interim ? `${draft.context}${draft.context ? ' ' : ''}${voice.interim}` : draft.context}
            readOnly={voice.listening} onChange={(e) => setDraft({ context: e.target.value })} />
          {voice.error && <p className="form-error mt-2 text-sm">{voice.error}</p>}
        </Step>}

        {step === 1 && <Step key="step-1" index={1}>
          <h1 id="step-1" ref={focusHeading} tabIndex={-1} className="outline-none">Bring what you have</h1>
          <p className="sub">Files and saved ideas land on the first canvas. You can skip this and add things later.</p>
          <label className={`drop ${over ? 'drop-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <span className="drop-icon"><Icon name="upload" /></span>
            <strong>Drop files here, or choose them</strong>
            <span className="text-sm text-muted">PDFs, images, documents. Their contents stay on your device.</span>
            <input type="file" multiple className="sr-only" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
          </label>
          {draft.files.length > 0 && (
            <ul className="mt-3 flex list-none flex-wrap gap-2 p-0" aria-label="Attached files">
              {draft.files.map((f) => (
                <li key={f.name + f.size + f.lastModified} className="file-chip">
                  {f.preview ? <img src={f.preview} alt="" className="size-6 rounded object-cover" /> : <Icon name="doc" size={15} />}
                  <span className="min-w-0 truncate">{f.name}</span>
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setDraft({ files: draft.files.filter((x) => x !== f) })}><Icon name="x" size={14} /></button>
                </li>
              ))}
            </ul>
          )}

          <fieldset className="mt-8 grid min-w-0 gap-2 border-0 p-0">
            <legend className="mb-3 font-medium">From your ideas {draft.ideas.length > 0 && <span className="tag tag-accent ml-1">{draft.ideas.length} selected</span>}</legend>
            {ideas.map((t) => {
              const checked = draft.ideas.includes(t.id);
              return (
                <label key={t.id} className="pick">
                  <span className="check"><input type="checkbox" checked={checked}
                    onChange={() => setDraft({ ideas: checked ? draft.ideas.filter((id) => id !== t.id) : [...draft.ideas, t.id] })} /></span>
                  <span className="min-w-0"><span className="block">{t.text}</span><span className="text-xs text-muted">{t.tag} · {t.date}</span></span>
                </label>
              );
            })}
            {!ideas.length && <p className="text-sm text-muted">Your idea inbox is empty.</p>}
          </fieldset>
        </Step>}

        {step === 2 && <Step key="step-2" index={2}>
          <h1 id="step-2" ref={focusHeading} tabIndex={-1} className="outline-none">How should it start?</h1>
          <p className="sub">Nothing here is final. Phases can be renamed, reordered or removed at any time.</p>
          <div className="start-options" role="radiogroup" aria-label="How the project starts">
            {starts.map(([key, icon, title, text]) => (
              <button key={key} type="button" role="radio" aria-checked={start === key} className="start-option" onClick={() => choose(key)}>
                <span className="start-icon"><Icon name={icon} /></span>
                <strong>{title}</strong>
                <span className="text-sm text-muted">{text}</span>
              </button>
            ))}
          </div>
          <p className="sr-only" role="status">{status}</p>

          {start === 'suggest' && (
            <div className="mt-6 flex flex-wrap items-end gap-3">
              <label className="label min-w-48 flex-1">Kind of project
                <select className="field" value={draft.type} onChange={(e) => setDraft({ type: e.target.value })}>
                  {projectTypes.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              {draft.type === 'Custom' && (
                <label className="label min-w-48 flex-1">Custom type
                  <input className="field" placeholder="e.g. Workshop" value={draft.custom} onChange={(e) => setDraft({ custom: e.target.value })} />
                </label>
              )}
              <button type="button" className="btn" onClick={suggest}><Icon name="refresh" size={15} /> Suggest again</button>
            </div>
          )}

          {start !== 'blank' && (
            <div className="mt-6">
              {start === 'suggest' && <p className="mb-3 text-xs text-muted">Svaa AI is simulated in this demo: suggestions come from templates matched to your words.</p>}
              <ol className="grid list-none gap-2 p-0" aria-label="Phases">
                <AnimatePresence initial={false} mode="popLayout">
                  {plan.map((s, i) => (
                    <motion.li key={s.id} layout={level === 'full'} className="plan-row"
                      initial={level === 'off' ? false : { opacity: 0, y: level === 'full' ? 6 : 0 }}
                      animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      transition={{ delay: level === 'full' ? i * 0.05 : 0, duration: 0.25 }}>
                      <span className="plan-num" aria-hidden="true">{i + 1}</span>
                      <div className="grid min-w-0 flex-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                        <input className="field font-medium" aria-label={`Phase ${i + 1} name`} placeholder="Phase name" value={s.phase}
                          onChange={(e) => setPlan(plan.map((x) => (x.id === s.id ? { ...x, phase: e.target.value } : x)))} />
                        <input className="field" aria-label={`Phase ${i + 1} first step`} placeholder="First step (optional)" value={s.task}
                          onChange={(e) => setPlan(plan.map((x) => (x.id === s.id ? { ...x, task: e.target.value } : x)))} />
                      </div>
                      <div className="flex gap-0.5">
                        <button className="btn btn-ghost btn-icon btn-sm" aria-label={`Move phase ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="arrowUp" size={15} /></button>
                        <button className="btn btn-ghost btn-icon btn-sm" aria-label={`Move phase ${i + 1} down`} disabled={i === plan.length - 1} onClick={() => move(i, 1)}><Icon name="arrowUp" size={15} className="rotate-180" /></button>
                        <button className="btn btn-ghost btn-icon btn-sm" aria-label={`Remove phase ${i + 1}`} onClick={() => remove(i)}><Icon name="x" size={15} /></button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-sm" onClick={() => setPlan([...plan, row()])}><Icon name="plus" size={15} /> Add phase</button>
                {removed && <button className="btn btn-ghost btn-sm" onClick={undo}><Icon name="undo" size={15} /> Undo remove</button>}
              </div>
            </div>
          )}
          {start === 'blank' && (
            <div className="empty mt-6 text-left">
              <p className="font-medium text-ink">One open canvas, called “Ideas”.</p>
              <p className="mt-1 text-sm">{material.length ? `${material.join(', ').replace(/, ([^,]*)$/, ' and $1')} will be waiting on it.` : 'Double-click anywhere on it to start writing.'}</p>
            </div>
          )}
        </Step>}
      </AnimatePresence>

      {error && <p id="form-error" role="alert" className="form-error mt-6">{error.message}</p>}

      <footer className="wizard-foot">
        {step > 0 ? <button className="btn btn-ghost" onClick={() => go(step - 1)}><Icon name="arrowLeft" size={16} /> Back</button> : <span />}
        <div className="flex flex-wrap items-center gap-2">
          {step < 2 && <span className="hint hide-small">{step === 0 ? 'Only a name is needed' : material.length ? `Bringing ${material.join(', ')}` : 'Nothing added yet'}</span>}
          {step < 2
            ? <button className="btn btn-primary btn-lg" onClick={() => go(step + 1)}>Continue <Icon name="arrow" size={16} /></button>
            : <button className="btn btn-primary btn-lg" onClick={create}>{plan.some((r) => r.phase.trim() || r.task.trim()) ? 'Create project' : 'Open blank canvas'} <Icon name="arrow" size={16} /></button>}
        </div>
      </footer>
    </div>
  );
}
