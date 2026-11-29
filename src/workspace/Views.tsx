import { motion } from 'motion/react';
import { useMotionLevel } from '../lib/appearance';
import type { Board } from '../lib/board';
import type { Card } from '../lib/types';
import { CardBody, Tasks } from './CardBody';
import { cardLabels, morphName, useWorkspace } from './context';

function Row({ card }: { card: Card }) {
  const { editCard, highlight } = useWorkspace();
  const lit = highlight === card.id;
  return (
    <article className={`card sheet ${lit ? 'highlight' : ''}`} data-card={card.id} tabIndex={lit ? -1 : undefined} style={{ viewTransitionName: morphName(card.id) }}>
      <header>
        <span className="eyebrow">{cardLabels[card.type] ?? 'Note'}</span>
        <button type="button" className="btn" aria-label={`Edit ${card.title}`} onClick={() => editCard(card)}>Edit</button>
      </header>
      <h3>{card.title}</h3>
      <CardBody card={card} />
    </article>
  );
}

function Steps() {
  const { editPlan } = useWorkspace();
  return (
    <section className="card card-glow p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="m-0">Next steps</h2>
        <button type="button" className="btn" onClick={editPlan}>Edit steps</button>
      </div>
      <Tasks />
    </section>
  );
}

export function MindMap({ board }: { board: Board }) {
  const { project, stage, editCard } = useWorkspace();
  const level = useMotionLevel();
  const name = (id: string) => board.cards.find((c) => c.id === id)?.title;
  return (
    <div className="mind">
      <div className="mind-root aurora-bg">{project.stages[stage].name}</div>
      <ul className="mind-branches">
        {board.cards.map((card, i) => {
          const peers = board.edges.filter((e) => e.includes(card.id)).map((e) => name(e[0] === card.id ? e[1] : e[0])).filter(Boolean);
          return (
            <motion.li key={card.id} initial={level === 'full' ? { opacity: 0, scale: 0.7 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.07 }}>
              <article className="card p-4" data-card={card.id} style={{ viewTransitionName: morphName(card.id) }}>
                <span className="eyebrow">{cardLabels[card.type] ?? 'Note'}</span>
                <h3 className="my-2">{card.title}</h3>
                {card.type === 'plan' ? <Tasks /> : <button type="button" className="btn" onClick={() => editCard(card)}>Open card<span className="sr-only">: {card.title}</span></button>}
                {peers.length > 0 && <p className="mt-2 mb-0 text-sm text-muted">Connected to {peers.join(', ')}</p>}
              </article>
            </motion.li>
          );
        })}
      </ul>
      {!board.cards.length && <p>Add a card to start this map.</p>}
    </div>
  );
}

export function Checklist({ board }: { board: Board }) {
  const material = board.cards.filter((c) => c.type !== 'plan');
  const others = material.filter((c) => c.type !== 'list');
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <Steps />
      {material.filter((c) => c.type === 'list').map((c) => <Row key={c.id} card={c} />)}
      <details open>
        <summary className="cursor-pointer py-2 font-bold">Supporting material · {others.length}</summary>
        <div className="mt-2 grid gap-4">{others.map((c) => <Row key={c.id} card={c} />)}</div>
      </details>
    </div>
  );
}

export function DocumentView({ board }: { board: Board }) {
  const { project, stage } = useWorkspace();
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <h2 className="m-0 text-4xl">{project.stages[stage].name}</h2>
      {board.cards.filter((c) => c.type !== 'plan').map((c) => <Row key={c.id} card={c} />)}
      <Steps />
    </div>
  );
}
