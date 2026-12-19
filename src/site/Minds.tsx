import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { useMedia } from '../lib/media';
import { archetypes } from '../lib/seed';
import type { WorkStyle } from '../lib/types';
import { Reveal, useSeen } from './parts';
import { lanes, pieces } from './week';
import '../styles/minds.css';

/*
 * The same work, shaped for your mind. Five panels in the colours of the thread, each saying what that
 * mind asks for. One is open, showing the same week laid out for it, and they open one after another by
 * themselves, so a visitor sees all five without a click. Choosing a panel, or Pause, stops that.
 * On a phone nothing opens: the five stand in a row to swipe through. What each shows follows the app.
 */

const raw = (id: string) => pieces.find((p) => p.id === id)!.raw;
const step = lanes[1].next;
const Next = ({ children }: { children: ReactNode }) => <p className="mi-next"><i />{children}</p>;

function Lightning() {
  return (
    <div className="mi-lightning">
      <div className="mi-card mi-start">
        <Next>Start here</Next>
        <p className="mi-title">{step}</p>
        <ul><li>Export the design <span>5 min</span></li><li>Write Meera a note <span>5 min</span></li></ul>
        <p className="mi-go">Start this step <Icon name="arrow" size={15} /></p>
      </div>
      <div className="mi-wins">
        <p className="mi-label">Quick wins</p>
        {['Reply to Arjun', 'Chase invoice 204', 'Find the churn number'].map((t) => <p key={t} className="mi-win"><i />{t}</p>)}
      </div>
    </div>
  );
}

function Deep() {
  return (
    <div className="mi-deep">
      <div className="mi-card mi-page">
        <p className="mi-label">Thursday’s call with Meera</p>
        <p className="mi-read">The second design won, and it has to be live before summer. <mark>Sell the silence, not the rooms.</mark></p>
        <p className="mi-text">You stopped here, writing the first line of the homepage.</p>
        <p className="mi-go">Keep going <Icon name="arrow" size={15} /></p>
      </div>
      <div className="mi-margin">{raw('call')}{raw('voice')}<div className="mi-card mi-small"><Next>{step}</Next></div></div>
    </div>
  );
}

type Spot = [x: number, y: number];
const nodes: { id: string; text: string; kind: 'root' | 'idea' | 'next'; wide: Spot; narrow: Spot }[] = [
  { id: 'a', text: 'The raise', kind: 'root', wide: [10, 16], narrow: [12, 15.5] },
  { id: 'a1', text: 'Open with a customer’s story', kind: 'idea', wide: [44, 14], narrow: [67, 7] },
  { id: 'a2', text: 'Tell the hotel’s story?', kind: 'idea', wide: [82, 18], narrow: [67, 24] },
  { id: 'b', text: 'The rebrand', kind: 'root', wide: [10, 50], narrow: [12, 49] },
  { id: 'b1', text: 'Sell the silence, not the rooms', kind: 'idea', wide: [44, 48], narrow: [67, 58] },
  { id: 'b2', text: step, kind: 'next', wide: [82, 53], narrow: [67, 41] },
  { id: 'c', text: 'The launch', kind: 'root', wide: [10, 84], narrow: [12, 83] },
  { id: 'c1', text: 'Start with ten customers', kind: 'idea', wide: [44, 84], narrow: [67, 92] },
  { id: 'c2', text: 'Could they all be hotels?', kind: 'idea', wide: [82, 86], narrow: [67, 75] },
];
// A dotted line joins ideas across projects: here, one client gives the pitch its story and the launch its first customers.
const branches = { wide: ['a-a1', 'a1-a2', 'b-b1', 'b1-b2', 'c-c1', 'c1-c2', 'a2-b2*', 'b2-c2*'], narrow: ['a-a1', 'a-a2', 'b-b1', 'b-b2', 'c-c1', 'c-c2', 'a2-b2*'] };

function Branching({ narrow }: { narrow: boolean }) {
  const at = (id: string) => nodes.find((n) => n.id === id)![narrow ? 'narrow' : 'wide'];
  return (
    <div className="mi-branching">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {branches[narrow ? 'narrow' : 'wide'].map((link) => {
          const [[x, y], [tx, ty]] = link.replace('*', '').split('-').map(at);
          const across = link.endsWith('*');
          return <path key={link} className={across ? 'across' : ''} d={across ? `M${x} ${y}L${tx} ${ty}` : `M${x} ${y}C${(x + tx) / 2} ${y} ${(x + tx) / 2} ${ty} ${tx} ${ty}`} />;
        })}
      </svg>
      {nodes.map((n) => <p key={n.id} className={`mi-node mi-${n.kind}`} style={{ left: `${at(n.id)[0]}%`, top: `${at(n.id)[1]}%` }}>{n.kind === 'next' && <i />}{n.text}</p>)}
    </div>
  );
}

// A moon, a sun and a leaf, for the hotel's mood board.
const mood = ['M32 25a12 12 0 1 1-12-16 9.5 9.5 0 0 0 12 16z', 'M23 14.5a6.5 6.5 0 1 0 .1 0M23 5.5v4M23 32.5v4M8 21h4M34 21h4M12.5 10.5l2.8 2.8M30.7 28.7l2.8 2.8M33.5 10.5l-2.8 2.8M15.3 28.7l-2.8 2.8', 'M12 32C11 16 22 9 36 9c1 15-8 24-24 23zM12 32l13-13'];

function Visual() {
  return (
    <div className="mi-visual">
      <div className="v-page"><p>Sleep in silence.</p><span /><i>Find a room</i></div>
      <div className="v-story">{mood.map((d) => <svg key={d} viewBox="0 0 46 42"><path d={d} /></svg>)}<p>mood-board.jpg</p></div>
      <div className="v-look"><i /><i /><i /><p>Second design</p></div>
      {['night', 'investor', 'call', 'board', 'voice', 'invoice', 'arjun'].map((id) => <div key={id} className={`v-${id}`}>{raw(id)}</div>)}
    </div>
  );
}

function Organizer() {
  return (
    <div className="mi-organizer">
      <div className="mi-card mi-one">
        <Next>One small step</Next>
        <p className="mi-title">{step}</p>
        <p className="mi-text">The rest can wait.</p>
        <p className="mi-go">Continue gently <Icon name="arrow" size={15} /></p>
      </div>
      <p className="mi-soft">Waiting softly <span>The raise</span><span>The launch</span></p>
    </div>
  );
}

/** What each mind asks for, and the Home it gets. */
const minds: { id: WorkStyle; said: string; scene: (p: { narrow: boolean }) => ReactNode }[] = [
  { id: 'lightning', said: 'Give me something I can finish.', scene: Lightning },
  { id: 'deep', said: 'Let me get back into it.', scene: Deep },
  { id: 'branching', said: 'Show me what connects.', scene: Branching },
  { id: 'visual', said: 'I need to see all of it.', scene: Visual },
  { id: 'organizer', said: 'Just one thing, please.', scene: Organizer },
];

export function Minds() {
  const narrow = useMedia('(max-width: 899px)');
  const level = useMotionLevel();
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const [open, setOpen] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const plays = !narrow && level === 'full'; // panels only open by themselves in full motion
  useEffect(() => {
    if (!ref.current) return;
    const look = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 });
    look.observe(ref.current);
    return () => look.disconnect();
  }, [ref]);
  return (
    <section className="mi" aria-labelledby="mind-title">
      <Reveal className="mi-top" rise={false}>
        <h2 id="mind-title" className="section-title">The same work, <em>shaped for your mind.</em></h2>
        <p className="s-sub">Some of us need one small step. Some need to see everything at once. Answer ten quick questions, and Home takes the shape that suits you.</p>
      </Reveal>
      <div ref={ref} className="mi-row" data-on={seen || undefined} {...(narrow && { tabIndex: 0, role: 'group', 'aria-label': 'Five work styles' })}>
        {minds.map(({ id, said, scene: Scene }, i) => {
          const on = narrow || i === open;
          const { name } = archetypes[id];
          return (
            <div key={id} className="mi-mind" data-open={on || undefined} style={{ '--i': i, '--p': `${i * 25}%` } as CSSProperties}>
              {!narrow && (
                <button type="button" className="mi-strip" aria-label={`${name} “${said}”`} aria-expanded={on} aria-controls={`mind-${id}`} onClick={() => { setOpen(i); setPlaying(false); }}>
                  <span><b>{name}</b> <em>“{said}”</em></span>
                </button>
              )}
              <div id={`mind-${id}`} className="mi-body" inert={!on}>
                <div className="mi-say"><h3>{name}</h3><p className="mi-quote">“{said}”</p></div>
                <div className="mi-scene" aria-hidden="true"><Scene narrow={narrow} /></div>
              </div>
              {plays && playing && i === open && <i className="mi-time" data-run={inView || undefined} onAnimationEnd={() => setOpen((open + 1) % minds.length)} />}
            </div>
          );
        })}
      </div>
      {plays && (
        <button type="button" className="mi-play" onClick={() => setPlaying(!playing)}>
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d={playing ? 'M2.5 1.5h2.4v9H2.5zM7.1 1.5h2.4v9H7.1z' : 'M3 1.5v9L10.5 6z'} fill="currentColor" /></svg>
          {playing ? 'Pause' : 'Play all five'}
        </button>
      )}
    </section>
  );
}
