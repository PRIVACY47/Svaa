import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useStore } from '../lib/store';
import { addCard, makeCard } from '../lib/work';
import { useAsking, type Turn } from '../lib/useWorld';
import { Icon } from './Icon';
import type { Proof } from '../lib/ask';

/** The exact words an answer rests on. */
function Quote({ proof }: { proof: Proof }) {
  const at = proof.mark ? proof.quote.indexOf(proof.mark) : -1;
  return <>{at < 0 ? proof.quote : <>{proof.quote.slice(0, at)}<mark>{proof.mark}</mark>{proof.quote.slice(at + proof.mark.length)}</>}</>;
}

/** An answer, and the pieces of your own work it came from. In the page, threads join each claim to its proof. */
export function AnswerView({ turn, scope, small = false }: { turn: Turn; scope: string; small?: boolean }) {
  const { claims, proofs, more, record, open, empty } = turn.answer;
  const box = useRef<HTMLDivElement>(null);
  const [threads, setThreads] = useState<{ d: string; tone: string }[]>([]);
  const projects = useStore((s) => s.projects);
  const { change, notify, mark } = useStore.getState();
  const { send, settle } = useAsking.getState();
  const navigate = useNavigate();
  const place = projects.find((p) => p.id === record?.project);

  useLayoutEffect(() => {
    const root = box.current;
    if (small || !root) return;
    const draw = () => {
      const base = root.getBoundingClientRect();
      if (base.width < 720) { setThreads([]); return; }
      const seen = new Set<string>();
      setThreads(claims.flatMap((c) => {
        const proof = proofs.find((p) => p.id === c.proof);
        if (!proof || seen.has(proof.id)) return [];
        seen.add(proof.id);
        const words = root.querySelector(`[data-claim="${CSS.escape(proof.id)}"]`)?.getClientRects(), card = root.querySelector(`[data-proof="${CSS.escape(proof.id)}"]`)?.getBoundingClientRect();
        if (!words?.length || !card) return [];
        const last = words[words.length - 1];
        const x1 = last.right - base.left, y1 = last.bottom - base.top - 3, x2 = card.left - base.left, y2 = card.top - base.top + 26;
        const mid = Math.max(x1 + 30, x2 - 90);
        return [{ tone: proof.tone, d: `M${x1} ${y1}C${mid} ${y1} ${x2 - 70} ${y2} ${x2} ${y2}` }];
      }));
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(root);
    void document.fonts?.ready.then(draw);
    return () => watch.disconnect();
  }, [turn, small, claims, proofs]);

  const write = () => {
    if (!record || !place) return;
    const undo = mark();
    const card = makeCard({ type: 'decision', title: record.title });
    change(place.id, (p) => addCard(p, p.here, card), `You decided: ${record.title}`);
    settle(scope, turn.id);
    notify(`Written down in ${place.name}`, undo);
  };
  return (
    <div className={`answer ${small ? 'answer-small' : ''}`} data-empty={empty || undefined}>
      <h2>{turn.q}</h2>
      <div ref={box} className="answer-body">
        {threads.length > 0 && <svg className="answer-threads" aria-hidden="true">{threads.map((t, i) => <path key={i} className={`tone-${t.tone}`} d={t.d} />)}</svg>}
        <div className="answer-says">
          <p>{claims.map((c, i) => {
            const proof = proofs.find((p) => p.id === c.proof);
            // On the page every claim has its own line, so a comma belongs to the end of the line before.
            const lead = small ? c.lead : c.lead?.replace(/^[.,;]\s*/, '').trimStart(), tail = small ? '' : /^[.,;]/.exec(claims[i + 1]?.lead ?? '')?.[0];
            return <span key={i} className="line">{lead}{proof ? <span className={`claim tone-${proof.tone}`} data-claim={proof.id}>{c.text}</span> : c.text}{tail}</span>;
          })}</p>
          <div className="answer-do">
            {record && place && !turn.done && <button type="button" className="btn btn-primary" onClick={write}><Icon name="flag" size={15} /> Write it down in {place.name}</button>}
            {turn.done && <span className="done-text"><Icon name="check" size={15} /> Written down</span>}
            {open && !(small && open.to === `/project/${scope}`) && <button type="button" className="btn" onClick={() => navigate(open.to)}>{open.label} <Icon name="arrow" size={15} /></button>}
          </div>
        </div>
        {proofs.length > 0 && (
          <ul className="proofs" aria-label="Where this comes from">
            {proofs.map((p) => (
              <li key={p.id} data-proof={p.id} className={`tone-${p.tone}`}>
                <Link to={p.to}><span className="proof-kind">{p.label}<span>{p.meta}</span></span><strong>{p.title}</strong>{p.quote && p.quote !== p.title && <q><Quote proof={p} /></q>}</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {more.length > 0 && <div className="answer-more">{more.map((q) => <button key={q} type="button" className="chip-choice" onClick={() => send(q, scope)}>{q}</button>)}</div>}
    </div>
  );
}
