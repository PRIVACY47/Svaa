import type { CSSProperties } from 'react';
import { Reveal, useSeen } from './parts';
import { lanes, type Tone } from './week';
import '../styles/talk.css';

/*
 * Notetaker. Three recordings from one day, each about one thing, and each finds its own project. A row
 * reads from left to right: one line that was said, its sound settling into a thread, and the project
 * with the note it became. Nothing else is on show, so it can be taken in at a glance. It plays once.
 */

const calls: { from: string; long: string; said: string; to: string; kept: { tone: Tone; label: string; title: string } }[] = [
  { from: 'Investor call', long: '32 min', said: 'Show me churn by customer size.', to: lanes[0].name, kept: { tone: 'plan', label: 'Step', title: 'Add churn by customer size' } },
  { from: 'Call with Meera', long: '24 min', said: 'The second one. It feels quieter.', to: lanes[1].name, kept: { tone: 'decision', label: 'Decision', title: 'Going with the second design' } },
  { from: 'Voice note from a taxi', long: '3 min', said: 'Let’s open with hotels first.', to: lanes[2].name, kept: { tone: 'idea', label: 'Idea', title: 'Launch with hotels first' } },
];
// The sound of each recording, growing quieter until it is only a thread.
const sound = calls.map((_, c) => Array.from({ length: 18 }, (__, i) => Math.max(8, Math.round((1 - i / 18) * (38 + Math.abs(Math.sin(i * 1.9 + c * 1.3)) * 62)))));

export function Talk() {
  const [stage, seen] = useSeen<HTMLUListElement>(0.35);
  return (
    <section className="tk" aria-labelledby="talk-title">
      <Reveal className="tk-head" rise={false}>
        <h2 id="talk-title" className="section-title">You hang up. <em>The notes are already in the right project.</em></h2>
        <p className="s-sub">A day of calls leaves no time to write anything up. Notetaker listens, keeps what matters, and puts each note in the project it belongs to.</p>
      </Reveal>
      <ul ref={stage} className="tk-stage" data-on={seen || undefined}>
        {calls.map(({ from, long, said, to, kept }, i) => (
          <li key={from} className="tk-row" style={{ '--i': i } as CSSProperties}>
            <div className="tk-said">
              <p className="tk-from"><strong>{from}</strong> {long}</p>
              <p className="tk-quote">“{said}”</p>
            </div>
            <span className="tk-flow" aria-hidden="true">{sound[i].map((height, b) => <i key={b} style={{ height: `${height}%` }} />)}<b /></span>
            <div className="tk-to">
              <h3>{to}</h3>
              <p className={`tk-kept tone-${kept.tone}`}><span>{kept.label}</span> {kept.title}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
