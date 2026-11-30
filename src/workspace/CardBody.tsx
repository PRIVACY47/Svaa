import type { Card } from '../lib/types';
import { useWorkspace } from './context';

export function Tasks() {
  const { project, stage, toggleStep } = useWorkspace();
  const steps = project.steps.map((step, index) => ({ step, index })).filter(({ step }) => step.stage === project.stages[stage].name);
  if (!steps.length) return <p className="m-0 text-sm text-muted">No steps in this phase yet.</p>;
  return (
    <ul className="m-0 grid list-none gap-1 p-0">
      {steps.map(({ step, index }) => (
        <li key={index}>
          <label className="task nodrag" data-step={step.name}>
            <input type="checkbox" checked={step.done} onChange={() => toggleStep(index)} />
            <span className={step.done ? 'line-through text-muted' : ''}>{step.name}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function CardBody({ card }: { card: Card }) {
  const { toggleTick } = useWorkspace();
  if (card.type === 'plan') return <Tasks />;
  if (card.type === 'list') {
    return (
      <ul className="m-0 grid list-none gap-1 p-0">
        {card.content.split('\n').map((line, i) => line.trim() && (
          <li key={i}>
            <label className="task nodrag">
              <input type="checkbox" checked={!!card.ticks?.[i]} onChange={() => toggleTick(card, i)} />
              <span className={card.ticks?.[i] ? 'line-through text-muted' : ''}>{line}</span>
            </label>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <>
      {card.type === 'specimen' && (
        <div className="specimen" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ rotate: `${i * 15}deg` }} />)}
          <em>Aster Studio</em>
        </div>
      )}
      {card.preview && <img src={card.preview} alt={card.title} className="mb-2 max-h-32 rounded" draggable={false} />}
      <p data-edit="content" className="m-0 text-sm break-words whitespace-pre-line text-muted">{card.content}</p>
    </>
  );
}
