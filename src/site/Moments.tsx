import { useInView } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { curve } from '../lib/curve';
import { useMedia } from '../lib/media';
import { useStore } from '../lib/store';
import { SectionHead } from './parts';
import { reach, ThreadInk, useThread } from './thread';

/* ---------------------------------------------------------------- A straight line, then a thread */

type Bit = { t: string; x: number; y: number };
const lines = {
  wide: { w: 1000, h: 270, mid: 135, bits: [
    { t: 'a client call', x: 85, y: 56 }, { t: 'an idea at 1 AM', x: 210, y: 214 }, { t: 'the brief', x: 340, y: 74 },
    { t: 'a bug, in passing', x: 478, y: 204 }, { t: 'half a sentence', x: 612, y: 50 }, { t: 'a link for later', x: 745, y: 218 },
    { t: 'the real next step', x: 885, y: 66 },
  ] as Bit[] },
  narrow: { w: 360, h: 330, mid: 165, bits: [
    { t: 'a call', x: 42, y: 74 }, { t: '1 AM idea', x: 108, y: 262 }, { t: 'the brief', x: 180, y: 90 },
    { t: 'a bug', x: 250, y: 250 }, { t: 'next step', x: 316, y: 80 },
  ] as Bit[] },
};

/**
 * Most tools draw a straight line and ask every thought to fit on it. Here the line is drawn first,
 * and misses almost everything. Then the thread is drawn through all of it.
 */
export function Detour() {
  const wide = useMedia('(min-width: 760px)');
  const level = useMotionLevel();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.45 });
  const { w, h, mid, bits } = lines[wide ? 'wide' : 'narrow'];
  const d = curve([[0, mid + 14], ...bits.map((b): [number, number] => [b.x, b.y]), [w, mid - 12]]);
  const ticks = [0.2, 0.4, 0.6, 0.8].map((f) => 20 + f * (w - 40));
  const on = seen || level === 'off';

  return (
    <section className="section detour-section" aria-labelledby="detour-title">
      <h2 id="detour-title" className="detour-text">
        <span className="detour-dim">Most tools ask you to decide where a thought belongs before you’ve finished thinking it.</span>{' '}
        Svaa lets you keep it first, <em>and decide later.</em>
      </h2>
      <div ref={box} className={`detour ${on ? 'go' : ''} ${level === 'off' ? 'still' : ''}`}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="A straight line passes by most of a week’s thoughts. A curving thread passes through every one of them.">
          <defs><ThreadInk id="detour-ink" w={w} /></defs>
          <g className="ruler">
            <line x1="20" y1={mid} x2={w - 20} y2={mid} pathLength={1} />
            {ticks.map((x) => <line key={x} className="tick" x1={x} y1={mid - 7} x2={x} y2={mid + 7} />)}
            <text x="22" y={mid + 30} className="ruler-label">A straight line</text>
          </g>
          <path className="detour-glow" d={d} stroke="url(#detour-ink)" pathLength={1} />
          <path className="detour-line" d={d} stroke="url(#detour-ink)" pathLength={1} />
          {bits.map((b, i) => {
            const above = b.y < mid;
            return (
              <g key={b.t} className="bit" style={{ '--i': i, '--lit': `${(1.9 + reach(b.x / w) * 2.6).toFixed(2)}s` } as CSSProperties}>
                <circle cx={b.x} cy={b.y} r="5" className="bit-dot" />
                <text x={b.x} y={above ? b.y - 16 : b.y + 28} textAnchor="middle" className="bit-text">{b.t}</text>
              </g>
            );
          })}
          <text x={w - 22} y={mid + 30} textAnchor="end" className="thread-label">Your thread</text>
        </svg>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Four moments */

/** Capture is real: what you type is saved to Ideas in this browser. Until then it shows a thought being typed. */
function CaptureUI({ go, at }: { go: boolean; at: number }) {
  const add = useStore((s) => s.addThought);
  const level = useMotionLevel();
  const sample = 'they hate chasing, not invoicing';
  const [typed, setTyped] = useState(level === 'off' ? sample : '');
  const [value, setValue] = useState('');
  const [tag, setTag] = useState('Client work');
  const [saved, setSaved] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!go) return;
    if (level === 'off') { setTyped(sample); return; }
    let i = 0, id = 0;
    const start = window.setTimeout(() => {
      id = window.setInterval(() => { i += 1; setTyped(sample.slice(0, i)); if (i >= sample.length) clearInterval(id); }, 42);
    }, at * 1000 + 300);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [go, at, level]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) { input.current?.focus(); return; }
    add(text, tag);
    setValue('');
    setSaved(true);
  };

  return (
    <form className="ui ui-capture" onSubmit={submit}>
      <div className="ui-head"><span>Capture a thought</span><span className="keys" aria-hidden="true"><kbd>Ctrl</kbd><kbd>J</kbd></span></div>
      <label htmlFor="try-capture" className="sr-only">Try it: put a thought down. It is saved to Ideas in this browser.</label>
      <textarea ref={input} id="try-capture" className="ui-input" rows={2} value={value} maxLength={140}
        onChange={(e) => { setValue(e.target.value); setSaved(false); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
        placeholder={typed || 'What’s on your mind?'} />
      <div className="ui-foot">
        <span className="ui-mic" aria-hidden="true"><Icon name="mic" size={13} /></span>
        <span className="ui-tags" role="group" aria-label="Tag">
          {['Client work', 'Talk', 'Loose idea'].map((t) => (
            <button key={t} type="button" aria-pressed={t === tag} onClick={() => setTag(t)}>{t}</button>
          ))}
        </span>
      </div>
      <div className="ui-end">
        <p className="ui-saved" aria-live="polite">
          {saved ? <><Icon name="check" size={13} /> Saved to your Ideas. <Link to="/thoughts">Open</Link></> : 'Try it: type, then Enter.'}
        </p>
        <button type="submit" className="ui-save">Save idea</button>
      </div>
    </form>
  );
}

function ShapeUI() {
  return (
    <div className="ui ui-shape" aria-hidden="true">
      <ol className="ui-phases"><li className="done">Research</li><li className="now">Position</li><li>Create</li><li>Launch</li></ol>
      <div className="ui-board">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="ui-links">
          <path d="M47 24 L53 24" /><path d="M24 45 L24 55" /><path d="M76 45 L76 55" />
        </svg>
        <p className="ui-card k0 of-note"><span>Note</span>Founder call, Tuesday</p>
        <p className="ui-card k1 of-idea"><span>Idea</span>Which headline leads?</p>
        <p className="ui-card k2 of-list"><span>Checklist</span>Launch page</p>
        <p className="ui-card k3 of-file"><span>File</span>competitor-pages.pdf</p>
      </div>
    </div>
  );
}

function AskUI() {
  return (
    <div className="ui ui-ask" aria-hidden="true">
      <p className="ui-q">What did we decide about the headline?</p>
      <p className="ui-dots"><i /><i /><i /></p>
      <div className="ui-a">
        <p className="ui-a-who"><Icon name="sparkles" size={12} /> Svaa AI</p>
        <p>You chose “Get paid on time”. Four of six customers picked it on Tuesday’s call.</p>
        <p className="ui-src"><span>Decision · Launch headline</span><span>Note · Founder call</span></p>
      </div>
    </div>
  );
}

function ReturnUI() {
  return (
    <div className="ui ui-return" aria-hidden="true">
      <p className="ui-hello">Welcome back, Samira.</p>
      <p className="ui-where">You were in <b>Position</b>, on Ledgerly launch.</p>
      <div className="ui-track"><i className="ui-track-line" /><span className="done">Research</span><span className="now">Position</span><span>Create</span><span>Launch</span></div>
      <p className="ui-step"><span>One small step</span>Pick the launch headline</p>
      <p className="ui-go">Continue gently <Icon name="arrow" size={12} /></p>
    </div>
  );
}

type Moment = { name: string; title: string; text: string; ui: (go: boolean, at: number) => ReactNode };
const moments: Moment[] = [
  { name: 'Capture', title: 'Catch it before it’s gone.', text: 'Press Ctrl J anywhere, or tap the mic and talk. It’s kept in your own words, with no project, folder or tag to choose first.', ui: (go, at) => <CaptureUI go={go} at={at} /> },
  { name: 'Shape', title: 'Give it a shape when you’re ready.', text: 'Pour in the call notes, files and links. Svaa suggests phases, an open canvas holds the rest, and you can see it all as a map, steps or a document.', ui: () => <ShapeUI /> },
  { name: 'Ask', title: 'Ask your project, not a blank chat.', text: 'Svaa AI has read the cards, files and decisions. Ask what was decided or what comes next, and see where every answer came from.', ui: () => <AskUI /> },
  { name: 'Come back', title: 'Pick up where you left off.', text: 'After a day or a month away, Home opens on the stage you were in and the step that gets you moving again.', ui: () => <ReturnUI /> },
];

const drawFor = 2.6;

/** Four moments on one thread. As the line reaches each one, it lights and its piece of the app plays. */
export function Moments() {
  const wide = useMedia('(min-width: 1180px)');
  const level = useMotionLevel();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.3 });
  const thread = useThread(
    box,
    (pts) => (wide ? [0, pts[0][1] + 22] : [pts[0][0], 0]),
    (pts, w, h) => (wide ? [w, pts[pts.length - 1][1] - 6] : [pts[pts.length - 1][0], h]),
    wide,
  );
  const go = seen || level === 'off';
  const at = (i: number) => 0.2 + reach(thread?.marks[i] ?? i / 4) * drawFor;

  return (
    <section id="tour" className="section moments-section" aria-labelledby="moments-title">
      <SectionHead id="moments-title" eyebrow="How it works" title={<>From a passing thought <em>to work that moves.</em></>}
        sub="Four moments, in the order you’ll need them." />
      <div ref={box} className={`moments ${wide ? 'is-row' : 'is-column'} ${go ? 'go' : ''} ${level === 'off' ? 'still' : ''}`}>
        {thread && (
          <svg className="moments-thread" viewBox={`0 0 ${thread.w} ${thread.h}`} aria-hidden="true" style={{ '--len': thread.len, '--draw-for': `${drawFor}s` } as CSSProperties}>
            <defs><ThreadInk id="moments-ink" w={thread.w} /></defs>
            <path className="thread-glow" d={thread.d} stroke="url(#moments-ink)" />
            <path className="thread-line" d={thread.d} stroke="url(#moments-ink)" />
          </svg>
        )}
        <ol className="moment-list">
          {moments.map((m, i) => (
            <li key={m.name} className="moment" style={{ '--at': `${at(i).toFixed(2)}s` } as CSSProperties}>
              <span className={`moment-node n${i % 2}`} data-thread={i + 1} aria-hidden="true" />
              <div className="moment-card">
                <div className="moment-ui">{m.ui(go, at(i))}</div>
                <p className="moment-num"><span>0{i + 1}</span>{m.name}</p>
                <h3>{m.title}</h3>
                <p className="moment-text">{m.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
