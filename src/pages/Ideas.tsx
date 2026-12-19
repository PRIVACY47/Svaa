import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { CaptureBox } from '../components/Capture';
import { PlaceIdea } from '../components/HomeDialogs';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { useMotionLevel } from '../lib/appearance';
import { useStore } from '../lib/store';
import type { Thought } from '../lib/types';

type Filter = 'Inbox' | 'Linked' | 'All';

/** A simulated weekly look back: the ideas, grouped by label, with the ones still waiting first. */
function Review({ thoughts, onPlace }: { thoughts: Thought[]; onPlace: (id: string) => void }) {
  const projects = useStore((s) => s.projects);
  const groups = [...new Set(thoughts.map((t) => t.tag))].map((tag) => ({ tag, items: thoughts.filter((t) => t.tag === tag) }));
  const waiting = thoughts.filter((t) => !t.moved).length;
  return (
    <div className="grid gap-5">
      <div className="ai-answer">
        <span className="ai-badge" aria-hidden="true"><Icon name="sparkles" size={14} /></span>
        <p>You saved <strong>{thoughts.length} ideas</strong> across {groups.length} themes. <strong>{waiting}</strong> are still waiting for a home.
          {groups.length > 0 && <> Most of your thinking went to <strong>{[...groups].sort((a, b) => b.items.length - a.items.length)[0].tag.toLowerCase()}</strong>.</>}</p>
      </div>
      {groups.map(({ tag, items }) => (
        <section key={tag}>
          <h3 className="eyebrow mb-2">{tag} · {items.length}</h3>
          <ul className="grid gap-2 p-0">
            {items.map((t) => {
              const project = projects.find((p) => p.id === t.project);
              return (
                <li key={t.id} className="list-none rounded-xl border border-line p-3">
                  <p className="text-sm">{t.text}</p>
                  <p className="mt-2 text-xs text-muted">
                    {t.moved && project ? <>In {project.title}</> : <button type="button" className="link" onClick={() => onPlace(t.id)}>Give it a home</button>}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="text-xs text-muted">Svaa AI is simulated in this demo. The review is built from your saved ideas.</p>
    </div>
  );
}

export function Ideas() {
  const thoughts = useStore((s) => s.thoughts);
  const projects = useStore((s) => s.projects);
  const level = useMotionLevel();
  const [filter, setFilter] = useState<Filter>('Inbox');
  const [placing, setPlacing] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const visible = thoughts.filter((t) => filter === 'All' || (filter === 'Linked' ? t.moved : !t.moved));
  const counts = { Inbox: thoughts.filter((t) => !t.moved).length, Linked: thoughts.filter((t) => t.moved).length, All: thoughts.length };

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">A place for the unfinished</p>
          <h1 className="mt-2">Ideas</h1>
          <p className="sub">Say it or type it. Nothing here needs a project, a folder or a category yet.</p>
        </div>
        <button type="button" className="btn" onClick={() => setReviewing(true)}><Icon name="sparkles" size={16} /> Review my week</button>
      </header>

      <CaptureBox size="lg" onSaved={() => setFilter('Inbox')} />

      <div className="section-head mt-10">
        <div className="tabs" role="group" aria-label="Show ideas">
          {(['Inbox', 'Linked', 'All'] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name} <span className="text-xs text-muted">{counts[name]}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">{visible.length} ideas shown</p>

      <ul className="idea-grid" aria-label="Ideas">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((t) => {
            const project = projects.find((p) => p.id === t.project);
            return (
              <motion.li key={t.id} layout={level === 'full'} className="idea"
                initial={level === 'off' ? false : { opacity: 0, y: level === 'full' ? -8 : 0 }}
                animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="tag">{t.tag}</span>
                  <span className="text-xs text-muted">{t.date}</span>
                </div>
                <p className="idea-text">{t.text}</p>
                {t.moved && project
                  ? <Link className="link text-sm" to={`/project/${project.id}/canvas?card=${t.card}`}>Open in {project.title} →</Link>
                  : (
                    <div className="idea-actions">
                      <button type="button" className="btn btn-sm" onClick={() => setPlacing(t.id)}>Add to a canvas</button>
                      <Link className="btn btn-ghost btn-sm" to={`/new?idea=${t.id}`}>Start a project</Link>
                    </div>
                  )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {!visible.length && <p className="empty mt-2">{filter === 'Inbox' ? 'Your inbox is clear. A good feeling.' : 'No ideas here yet.'}</p>}

      <PlaceIdea thoughtId={placing} onClose={() => setPlacing(null)} />
      <Modal open={reviewing} onClose={() => setReviewing(false)} title="Your week in ideas" description="A gentle look back, grouped by theme" variant="side">
        <Review thoughts={thoughts} onPlace={(id) => { setReviewing(false); setPlacing(id); }} />
      </Modal>
    </>
  );
}
