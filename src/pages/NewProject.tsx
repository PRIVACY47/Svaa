import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { Thread } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { draftFromIdea, planError, type PlanRow } from '../lib/build';
import { readFiles, sameFile } from '../lib/files';
import { fly } from '../lib/fly';
import { planFor, projectTypes } from '../lib/plan';
import { useStore } from '../lib/store';

const row = (phase = '', task = ''): PlanRow => ({ id: crypto.randomUUID(), phase, task });

export function NewProject() {
  const draft = useStore((s) => s.draft);
  const thoughts = useStore((s) => s.thoughts);
  const { setDraft, createProject, notify } = useStore.getState();
  const level = useMotionLevel();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState<{ message: string; field: 'name' | 'plan' } | null>(null);
  const [removed, setRemoved] = useState<{ row: PlanRow; index: number } | null>(null);
  const [status, setStatus] = useState('');
  const [over, setOver] = useState(false);
  const form = useRef<HTMLDivElement>(null);
  const planBox = useRef<HTMLDivElement>(null);
  const nameField = useRef<HTMLInputElement>(null);

  // "?idea=<id>" starts a fresh draft from that idea, once.
  useEffect(() => {
    const id = params.get('idea');
    if (!id) return;
    const idea = useStore.getState().thoughts.find((t) => t.id === id);
    if (idea) setDraft(draftFromIdea(idea));
    setParams({}, { replace: true });
  }, [params, setParams, setDraft]);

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

  const generate = () => {
    if (!draft.name.trim()) {
      setError({ message: 'Give your project a name', field: 'name' });
      nameField.current?.focus();
      return;
    }
    const next = planFor(draft, thoughts).map((s) => row(s.phase, s.task));
    setPlan(next);
    setRemoved(null);
    setStatus(`${next.length} phases suggested. Edit anything before you open the canvas.`);
    // The material visibly flows into the new stages.
    requestAnimationFrame(() => {
      form.current?.querySelectorAll('[data-material]').forEach((el, i) => fly(level, el, planBox.current, i * 110));
      planBox.current?.scrollIntoView({ block: 'start', behavior: level === 'full' ? 'smooth' : 'auto' });
    });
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
      if (problem.field === 'name') nameField.current?.focus();
      return;
    }
    const id = createProject();
    notify('Your canvas is ready');
    navigate(`/project/${id}/canvas`);
  };

  const material = draft.context.trim() || draft.files.length || draft.ideas.length;

  return (
    <>
      <p className="eyebrow m-0">Start with what you have</p>
      <h1 className="mt-3 mb-2">New <span className="aurora-text">project</span></h1>
      <p className="mt-0 mb-8 text-muted">A name is enough. Add phases yourself, ask AI for a starting point, or just open a blank canvas.</p>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <div ref={form} className="card grid grid-cols-[minmax(0,1fr)] gap-5 p-6">
          <label className="grid gap-1 font-semibold">Project name
            <input ref={nameField} className="field" placeholder="e.g. Studio founders newsletter" value={draft.name}
              aria-invalid={error?.field === 'name'} aria-describedby={error?.field === 'name' ? 'form-error' : undefined}
              onChange={(e) => { setDraft({ name: e.target.value }); setError(null); }} />
          </label>
          <label className="grid gap-1 font-semibold" data-material={draft.context.trim() ? '' : undefined}>
            <span>Notes and links <span className="font-normal text-muted">(optional)</span></span>
            <textarea className="field" rows={5} placeholder="Paste a brief, loose thoughts, or a few links…" value={draft.context}
              onChange={(e) => setDraft({ context: e.target.value })} />
          </label>
          <label className="grid gap-1 font-semibold">Project type
            <select className="field" value={draft.type} onChange={(e) => setDraft({ type: e.target.value })}>
              {projectTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          {draft.type === 'Custom' && (
            <label className="grid gap-1 font-semibold">Custom type
              <input className="field" placeholder="e.g. Workshop" value={draft.custom} onChange={(e) => setDraft({ custom: e.target.value })} />
            </label>
          )}

          <label className={`drop ${over ? 'drop-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <strong>Attach files</strong>
            <span className="text-sm text-muted">Choose or drop files here. Their contents stay on your device.</span>
            <input type="file" multiple className="sr-only" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
          </label>
          {draft.files.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Attached files">
              <AnimatePresence initial={false}>
                {draft.files.map((f) => (
                  <motion.li key={f.name + f.size + f.lastModified} data-material="" className="chip"
                    initial={level === 'full' ? { scale: 0.6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                    {f.preview && <img src={f.preview} alt="" className="size-6 rounded object-cover" />}
                    <span className="min-w-0 truncate">{f.name}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setDraft({ files: draft.files.filter((x) => x !== f) })}>×</button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}

          <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
            <legend className="mb-2 font-semibold">Saved ideas {draft.ideas.length > 0 && <span className="text-accent">({draft.ideas.length} selected)</span>}</legend>
            {ideas.map((t) => {
              const checked = draft.ideas.includes(t.id);
              return (
                <label key={t.id} className="pick" data-material={checked ? '' : undefined}>
                  <input type="checkbox" checked={checked}
                    onChange={() => setDraft({ ideas: checked ? draft.ideas.filter((id) => id !== t.id) : [...draft.ideas, t.id] })} />
                  <span>{t.text}</span>
                </label>
              );
            })}
            {!ideas.length && <p className="m-0 text-muted">Your idea inbox is empty.</p>}
          </fieldset>
        </div>

        <section ref={planBox} className="card card-glow min-w-0 scroll-mt-24 p-6" aria-labelledby="steps-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="steps-title" className="m-0">Project steps <span className="font-sans text-base font-normal text-muted">(optional)</span></h2>
            <button className="btn" onClick={generate}>{plan.length ? 'Regenerate with AI' : 'Generate with AI'}</button>
          </div>
          <p className="text-sm text-muted">AI is simulated: its plan comes from templates matched to your words.</p>
          <p className="sr-only" role="status">{status}</p>

          {plan.length > 1 && <Thread className="mb-4" stages={plan.map((s, i) => s.phase.trim() || `Phase ${i + 1}`)} current={0} />}
          {!plan.length && <p className="plan-empty">{material ? 'Your material will be waiting on the canvas.' : 'No phases yet, and none needed.'} Add your own, or ask AI to suggest some.</p>}

          <ol className="m-0 grid list-none gap-3 p-0">
            <AnimatePresence initial={false} mode="popLayout">
              {plan.map((s, i) => (
                <motion.li key={s.id} layout={level === 'full'} className="plan-row"
                  initial={level === 'off' ? false : { opacity: 0, x: level === 'full' ? -40 : 0 }}
                  animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  transition={{ delay: level === 'full' ? i * 0.09 : 0, duration: 0.35 }}>
                  <span className="aurora-text font-serif text-xl" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div className="grid min-w-0 gap-2">
                    <input className="field font-semibold" aria-label={`Phase ${i + 1} name`} placeholder="Phase name" value={s.phase}
                      onChange={(e) => setPlan(plan.map((x) => (x.id === s.id ? { ...x, phase: e.target.value } : x)))} />
                    <input className="field" aria-label={`Phase ${i + 1} next step`} placeholder="Next step (optional)" value={s.task}
                      onChange={(e) => setPlan(plan.map((x) => (x.id === s.id ? { ...x, task: e.target.value } : x)))} />
                    <div className="flex gap-2">
                      <button className="btn btn-icon" aria-label={`Move phase ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                      <button className="btn btn-icon" aria-label={`Move phase ${i + 1} down`} disabled={i === plan.length - 1} onClick={() => move(i, 1)}>↓</button>
                      <button className="btn btn-icon ml-auto" aria-label={`Remove phase ${i + 1}`} onClick={() => remove(i)}>×</button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>

          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn" onClick={() => setPlan([...plan, row()])}><Icon name="plus" /> Add phase</button>
            {removed && <button className="btn" onClick={undo}>Undo remove</button>}
          </div>
          {error && <p id="form-error" role="alert" className="form-error">{error.message}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-sm text-muted">{plan.length ? `${plan.length} ${plan.length === 1 ? 'phase' : 'phases'}` : 'You can add phases later'}</span>
            <button className="btn btn-primary" onClick={create}>{plan.length ? 'Open project canvas →' : 'Open blank canvas →'}</button>
          </div>
        </section>
      </div>
    </>
  );
}
