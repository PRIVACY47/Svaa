import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useMedia } from '../lib/media';
import { Reveal, useSeen } from './parts';
import { pieces } from './week';
import '../styles/ask.css';

/*
 * Ask. Three questions someone running several projects really asks, and the answer Svaa AI builds from
 * what is already in the project. The answer is one large sentence of three claims. A thread runs from
 * each claim to its source, and the source shows, highlighted, the very words that prove it. Take one
 * away and the answer falls short. Sources only live inside Svaa: calls, notes, messages and added files.
 */

const Source = ({ title, where, children }: { title: string; where: string; children: ReactNode }) => (
  <div className="ak-sheet"><p className="ak-strong">{title}</p><p className="ak-meta">{where}</p>{children}</div>
);
const Rows = ({ rows }: { rows: [string, ReactNode][] }) => <ul className="ak-rows">{rows.map(([a, b]) => <li key={a}><span>{a}</span><span>{b}</span></li>)}</ul>;

/** The things an answer can point to: what each looks like, and the same in words for people who can't see it. */
const things: Record<string, { text: string; look: ReactNode }> = {
  meera: {
    text: 'Thursday’s call with Meera, written down by Notetaker: “The second one. It feels quieter.”',
    look: <Source title="Call with Meera" where="Notetaker, Thursday"><p className="ak-quote">“The second one. <mark>It feels quieter.</mark>”</p></Source>,
  },
  survey: {
    text: 'the guest survey, a file in Hotel rebrand: 64% come back for the quiet, 21% for the location, 15% for the breakfast',
    look: (
      <Source title="Why guests come back" where="Guest survey, file in Hotel rebrand">
        <ul className="ak-bars">{([['The quiet', 64], ['The location', 21], ['The breakfast', 15]] as const).map(([name, share], i) => <li key={name}><span>{i ? name : <mark>{name}</mark>}</span><span>{share}%</span><i style={{ width: `${share}%` }} /></li>)}</ul>
      </Source>
    ),
  },
  dates: {
    text: 'the launch dates, a note in Hotel rebrand: second design ready 12 May, summer season opens 1 June, first design ready 3 July',
    look: <Source title="Launch dates" where="Note in Hotel rebrand"><Rows rows={[['12 May', <mark key="m">Second design ready</mark>], ['1 June', 'Summer season opens'], ['3 July', 'First design ready']]} /></Source>,
  },
  priya: {
    text: 'Thursday’s investor call, written down by Notetaker: “Show me churn by customer size.”',
    look: <Source title="Investor call" where="Notetaker, Thursday"><p className="ak-quote">“Show me <mark>churn by customer size.</mark>”</p></Source>,
  },
  night: { text: 'your note from 1:17 AM: “start the pitch with a customer!”', look: <div className="ak-raw">{pieces.find((p) => p.id === 'night')!.raw}</div> },
  slide: {
    text: 'slide 6 of the pitch deck, a file in Series A round: the revenue chart stops at December',
    look: (
      <Source title="Pitch deck, slide 6" where="File in Series A round">
        <ul className="ak-months">{([['Sep', 34], ['Oct', 48], ['Nov', 66], ['Dec', 88], ['Jan', 0], ['Feb', 0]] as const).map(([month, height]) => <li key={month}><i style={{ height: `${height || 96}%` }} data-none={height ? undefined : ''} />{month}</li>)}</ul>
        <p className="ak-note"><mark>Revenue stops at December</mark></p>
      </Source>
    ),
  },
  arjun: {
    text: 'Arjun’s message in Singapore launch: “I can’t print anything until we agree the price.”',
    look: <Source title="Arjun" where="Message in Singapore launch"><p className="ak-quote">“I can’t print anything until <mark>we agree the price.</mark>”</p></Source>,
  },
  customers: {
    text: 'the list of first customers in Singapore launch: 6 called, 4 left to call',
    look: <Source title="First ten customers" where="List in Singapore launch"><p className="ak-dots">{Array.from({ length: 10 }, (_, i) => <i key={i} data-done={i < 6 || undefined} />)}</p><p className="ak-note">6 called, <mark>4 left to call</mark></p></Source>,
  },
  contract: {
    text: 'the partner contract, a file in Singapore launch: signed by Arjun, not signed by you yet',
    look: <Source title="Partner contract" where="File in Singapore launch"><Rows rows={[['Arjun', 'Signed'], ['You', <mark key="m">Not signed yet</mark>]]} /></Source>,
  },
};

/** One line of an answer: the claim, the words around it, and where its source sits beside it. */
type Line = { before?: string; claim: string; after?: string; from: string; place: 'left' | 'high' | 'low' };
const asks: { q: string; a: Line[] }[] = [
  { q: 'Why did we choose the second design?', a: [
    { claim: 'Meera found it quieter,', from: 'meera', place: 'high' },
    { claim: 'guests come back for the quiet,', from: 'survey', place: 'left' },
    { before: 'and ', claim: 'it’s ready before summer.', from: 'dates', place: 'low' },
  ] },
  { q: 'What is the pitch deck missing?', a: [
    { claim: 'Churn by customer size,', from: 'priya', place: 'high' },
    { claim: 'a customer’s story to open with,', from: 'night', place: 'left' },
    { before: 'and ', claim: 'revenue since December.', from: 'slide', place: 'low' },
  ] },
  { q: 'What’s holding up Singapore?', a: [
    { claim: 'Arjun needs the final price,', from: 'arjun', place: 'high' },
    { claim: 'four customers still need a call,', from: 'customers', place: 'left' },
    { before: 'and ', claim: 'your signature is missing.', from: 'contract', place: 'low' },
  ] },
];

export function Ask() {
  const narrow = useMedia('(max-width: 999px)');
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const [asked, setAsked] = useState(0);
  const [over, setOver] = useState<number | null>(null); // the claim or source under the pointer or the focus
  const [held, setHeld] = useState<number | null>(null); // the one chosen with a click or a tap
  const { a: lines } = asks[asked];
  const lit = over ?? held ?? (narrow ? 0 : null); // on a phone one source is always in front

  const claims = useRef<(HTMLButtonElement | null)[]>([]);
  const sources = useRef<(HTMLDivElement | null)[]>([]);
  const [threads, setThreads] = useState<string[]>([]);
  // Threads are drawn in pixels, from the end of each claim's underline to the near edge of its source.
  useLayoutEffect(() => {
    const stage = ref.current;
    if (!stage || narrow) return;
    const draw = () => {
      const s = stage.getBoundingClientRect();
      setThreads(lines.map((line, i) => {
        const claim = claims.current[i]?.getBoundingClientRect();
        const box = sources.current[i];
        if (!claim || !box) return '';
        const left = line.place === 'left';
        const [x, y] = [(left ? claim.left : claim.right) - s.left, claim.bottom - s.top - 1];
        const [tx, ty] = [box.offsetLeft + (left ? box.offsetWidth - 14 : 14), box.offsetTop + box.offsetHeight / 2];
        const bend = (tx - x) * 0.55;
        return `M${x.toFixed(1)} ${y.toFixed(1)}C${(x + bend).toFixed(1)} ${y.toFixed(1)} ${(tx - bend).toFixed(1)} ${ty.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
      }));
    };
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(stage);
    document.fonts?.ready.then(draw);
    return () => resize.disconnect();
  }, [ref, lines, narrow]);
  useEffect(() => { setOver(null); setHeld(null); }, [asked]);

  return (
    <section className="ak" aria-labelledby="ask-title">
      <Reveal className="ak-head" rise={false}>
        <h2 id="ask-title" className="section-title">You saved it somewhere. <em>Svaa knows where.</em></h2>
        <p className="s-sub">Ask the way you’d ask a colleague. Svaa AI reads every call, note and file in the project, then gives you the answer and shows you the proof.</p>
        <div className="ak-asks" role="group" aria-label="Ask about your projects">
          {asks.map(({ q }, i) => <button key={q} type="button" aria-pressed={i === asked} onClick={() => setAsked(i)}>{q}</button>)}
        </div>
      </Reveal>
      <div ref={ref} className="ak-stage" data-on={seen || undefined} data-one={lit !== null || undefined}>
        <svg key={`threads-${asked}`} className="ak-threads" aria-hidden="true">
          <defs><linearGradient id="ak-thread" gradientUnits="userSpaceOnUse" x1="0" x2="1300" y1="0" y2="0"><stop offset="0.1" style={{ stopColor: 'var(--thread-a)' }} /><stop offset="0.9" style={{ stopColor: 'var(--thread-b)' }} /></linearGradient></defs>
          {!narrow && threads.map((d, i) => <path key={lines[i]?.from ?? i} d={d} pathLength={1} data-lit={lit === i || undefined} style={{ '--i': i } as CSSProperties} />)}
        </svg>
        <div className="ak-answer" aria-live="polite">
          <p key={asked}>
            {lines.map(({ before, claim, after, from, place }, i) => (
              <span key={claim} className="ak-line" data-place={place} style={{ '--i': i } as CSSProperties}>
                {before}
                <button ref={(el) => { claims.current[i] = el; }} type="button" aria-pressed={lit === i} data-lit={lit === i || undefined}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(i); }} onPointerLeave={() => setOver(null)}
                  onFocus={(e) => { if (e.target.matches(':focus-visible')) setOver(i); }} onBlur={() => setOver(null)}
                  onClick={() => setHeld(held === i && !narrow ? null : i)}>
                  {claim}<span className="sr-only"> (from {things[from].text})</span>
                </button>
                {after}{' '}
              </span>
            ))}
          </p>
        </div>
        <div key={`things-${asked}`} className="ak-things" data-count={lines.length} aria-hidden="true">
          {lines.map(({ from, place }, i) => (
            <div key={from} ref={(el) => { sources.current[i] = el; }} className="ak-thing" data-place={place} data-lit={lit === i || undefined}
              data-turn={lit === null ? undefined : (i - lit + lines.length) % lines.length} style={{ '--i': i } as CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !narrow) setOver(i); }} onPointerLeave={() => setOver(null)} onClick={() => setHeld(held === i && !narrow ? null : i)}>
              <div className="ak-look">{things[from].look}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
