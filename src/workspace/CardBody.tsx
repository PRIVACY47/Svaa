import type { Card } from '../lib/types';
import { useWorkspace } from './context';

/** The current phase's steps, with any sub-steps tucked under them. */
export function Tasks({ compact = false }: { compact?: boolean }) {
  const { project, stage, toggleStep, toggleSub } = useWorkspace();
  const steps = project.steps.map((step, index) => ({ step, index })).filter(({ step }) => step.stage === project.stages[stage].name);
  if (!steps.length) return <p className="m-0 text-sm text-muted">No steps in this phase yet.</p>;
  return (
    <ul className="tasks">
      {steps.map(({ step, index }) => {
        const subs = step.subs ?? [];
        return (
          <li key={index}>
            <label className="check task nodrag" data-step={step.name}>
              <input type="checkbox" checked={step.done} onChange={() => toggleStep(index)} />
              <span className={step.done ? 'done-text' : ''}>{step.name}
                {subs.length > 0 && <span className="task-count"> {subs.filter((s) => s.done).length}/{subs.length}</span>}
              </span>
            </label>
            {subs.length > 0 && !compact && !step.done && (
              <ul className="tasks tasks-sub">
                {subs.map((s, j) => (
                  <li key={j}>
                    <label className="check task nodrag">
                      <input type="checkbox" checked={s.done} onChange={() => toggleSub(index, j)} />
                      <span className={s.done ? 'done-text' : ''}>{s.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CardBody({ card }: { card: Card }) {
  const { toggleTick } = useWorkspace();
  if (card.type === 'plan') return <Tasks />;
  if (card.type === 'list') {
    return (
      <ul className="tasks">
        {card.content.split('\n').map((line, i) => line.trim() && (
          <li key={i}>
            <label className="check task nodrag">
              <input type="checkbox" checked={!!card.ticks?.[i]} onChange={() => toggleTick(card, i)} />
              <span className={card.ticks?.[i] ? 'done-text' : ''}>{line}</span>
            </label>
          </li>
        ))}
      </ul>
    );
  }
  const url = card.type === 'link' ? card.content.match(/https?:\/\/\S+/)?.[0] : undefined;
  return (
    <>
      {card.type === 'specimen' && (
        <div className="specimen" aria-hidden="true"><span>Aa</span><em>Ledgerly</em></div>
      )}
      {card.preview && <img src={card.preview} alt={card.title} className="card-image" draggable={false} />}
      {card.content && (
        <p data-edit="content" className="card-text">
          {url ? <>{card.content.replace(url, '').trim()} <a className="link nodrag" href={url} target="_blank" rel="noreferrer">{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></> : card.content}
        </p>
      )}
    </>
  );
}
