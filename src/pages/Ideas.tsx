import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { PlaceIdea } from '../components/HomeDialogs';
import { Modal } from '../components/Modal';
import { useMotionLevel } from '../lib/appearance';
import { useStore } from '../lib/store';

const VOICE_SAMPLE = 'Voice thought: a new direction for the project, captured while moving between meetings.';

function VoiceNote({ onSave }: { onSave: (tag: string) => void }) {
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [tag, setTag] = useState('Loose idea');
  return (
    <div className="grid gap-4">
      <div className={`wave ${recording ? 'wave-on' : ''}`} aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 8) * 0.09}s` }} />)}
      </div>
      <p className="m-0 text-center" role="status">
        {recording ? 'Recording a demo thought…' : recorded ? 'Sample voice note ready to save.' : 'Voice is simulated. Your microphone is not used.'}
      </p>
      <button type="button" className="btn justify-self-center" onClick={() => { if (recording) setRecorded(true); setRecording(!recording); }}>
        {recording ? 'Stop recording' : 'Start recording'}
      </button>
      <label className="grid gap-1 font-semibold">Label (optional)
        <select className="field" value={tag} onChange={(e) => setTag(e.target.value)}>
          {['Loose idea', 'Product idea', 'Writing', 'Client work', 'Copy'].map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <button type="button" className="btn btn-primary justify-self-end" disabled={!recorded || recording} onClick={() => onSave(tag)}>Save idea</button>
    </div>
  );
}

type Filter = 'Inbox' | 'Linked' | 'All';

export function Ideas() {
  const thoughts = useStore((s) => s.thoughts);
  const projects = useStore((s) => s.projects);
  const { addThought, notify } = useStore.getState();
  const level = useMotionLevel();
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('Inbox');
  const [placing, setPlacing] = useState<string | null>(null);
  const [voice, setVoice] = useState(false);
  const visible = thoughts.filter((t) => filter === 'All' || (filter === 'Linked' ? t.moved : !t.moved));

  const save = (value: string, tag: string) => {
    addThought(value, tag);
    setFilter('Inbox');
    notify('Idea saved');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    save(text.trim(), 'Idea');
    setText('');
  };

  return (
    <>
      <p className="eyebrow m-0">A place for the unfinished</p>
      <h1 className="mt-3 mb-6">Your <span className="aurora-text">ideas</span></h1>

      <form onSubmit={submit} className="card card-glow mb-6 grid gap-3 p-6">
        <label className="grid gap-2 font-semibold">What’s on your mind?
          <textarea className="field" rows={3} required placeholder="A thought, a link, a line you want to keep…" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" className="btn" onClick={() => setVoice(true)}>Voice note</button>
          <button type="submit" className="btn btn-primary">Save idea</button>
        </div>
      </form>

      <div className="segmented mb-4" role="group" aria-label="Show ideas">
        {(['Inbox', 'Linked', 'All'] as const).map((name) => (
          <button key={name} aria-pressed={filter === name} data-state={filter === name ? 'on' : 'off'} onClick={() => setFilter(name)}>{name}</button>
        ))}
      </div>
      <p className="sr-only" role="status">{visible.length} ideas shown</p>

      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2" aria-label="Ideas">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((t) => {
            const project = projects.find((p) => p.id === t.project);
            return (
              <motion.li key={t.id} layout={level === 'full'} className="card flex flex-col gap-3 p-5"
                initial={level === 'off' ? false : { opacity: 0, y: level === 'full' ? -40 : 0, scale: level === 'full' ? 0.94 : 1 }}
                animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: level === 'full' ? 0.9 : 1 }}>
                <p className="eyebrow m-0">{t.date} · {t.tag}</p>
                <p className="m-0 flex-1">{t.text}</p>
                {t.moved && project
                  ? <Link className="btn self-start" to={`/project/${project.id}/canvas?card=${t.card}`}>Open in {project.title} ↗</Link>
                  : (
                    <div className="flex flex-wrap gap-2">
                      <button className="btn" data-idea={t.id} onClick={() => setPlacing(t.id)}>Add to canvas</button>
                      <Link className="btn" to={`/new?idea=${t.id}`}>Shape a project</Link>
                    </div>
                  )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {!visible.length && <p className="text-muted">No ideas here yet.</p>}

      <PlaceIdea thoughtId={placing} onClose={() => setPlacing(null)} />
      <Modal open={voice} onClose={() => setVoice(false)} title="Voice note" description="A simulated recording">
        <VoiceNote onSave={(tag) => { save(VOICE_SAMPLE, tag); setVoice(false); }} />
      </Modal>
    </>
  );
}
