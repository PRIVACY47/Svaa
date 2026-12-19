import { AnimatePresence, motion, useInView } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { archetypes } from '../lib/seed';
import type { WorkStyle } from '../lib/types';
import { greeting, workStyles } from '../lib/workStyles';
import { Eyebrow } from './parts';

/* ---------------------------------------------------------------- A Home shaped like you */

const order: WorkStyle[] = ['lightning', 'deep', 'branching', 'visual', 'organizer'];

const Go = ({ children }: { children: ReactNode }) => <span className="mh-btn">{children} <Icon name="arrow" size={12} /></span>;

const bodies: Record<WorkStyle, ReactNode> = {
  lightning: (
    <div className="mh-two">
      <div className="mh-focus">
        <p className="mh-k">Start here · Ledgerly launch</p>
        <p className="mh-t">Pick the launch headline</p>
        <p className="mh-m">Position phase · about 20 minutes</p>
        <Go>Start this step</Go>
      </div>
      <div className="mh-list">
        <p className="mh-k"><Icon name="zap" size={12} /> Quick wins</p>
        <p>Prepare the launch-day checklist<span>Ledgerly launch</span></p>
        <p>Send the outline to the organizers<span>TEDx talk</span></p>
        <p>Add a usage alert at 80%<span>AI credit limits</span></p>
      </div>
    </div>
  ),
  deep: (
    <div className="mh-two mh-lean">
      <div className="mh-focus">
        <p className="mh-k">Resume your session · Position</p>
        <p className="mh-t">Ledgerly launch</p>
        <p className="mh-note"><b>Founder call, Tuesday</b>Rohan wants the launch to feel calm, not salesy. Lead with reminders, not the whole product.</p>
        <Go>Resume reading</Go>
      </div>
      <div className="mh-list">
        <p className="mh-k">Session</p>
        <p>Position<span>0 of 2 steps done</span></p>
        <div className="mh-bar"><i style={{ width: '20%' }} /></div>
        <p className="mh-k mh-gap">Other projects</p>
        <p>TEDx talk<span>Outline · 40%</span></p>
        <p>AI credit limits<span>Build · 40%</span></p>
      </div>
    </div>
  ),
  branching: (
    <div className="mh-map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M33 50 C39 50 38 17 44 17" /><path d="M33 50 L44 50" /><path d="M33 50 C39 50 38 83 44 83" />
      </svg>
      <span className="mh-node mh-root" style={{ left: '2%', top: '50%' }}>Ledgerly launch</span>
      <span className="mh-node" style={{ left: '44%', top: '17%' }}>Which headline leads?</span>
      <span className="mh-node" style={{ left: '44%', top: '50%' }}>Two more customer quotes</span>
      <span className="mh-node" style={{ left: '44%', top: '83%' }}>Open the video with it</span>
      <span className="mh-node mh-unplaced" style={{ left: '80%', top: '50%' }}>Not placed yet<b>A bug, in passing</b></span>
    </div>
  ),
  visual: (
    <div className="mh-tiles">
      <p className="mh-filters"><span className="on">All 3</span><span>In progress</span><span>Waiting</span></p>
      {([['Ledgerly launch', 'Position', 20, 'Pick the launch headline'], ['TEDx talk', 'Outline', 40, 'Write the opening two minutes'], ['AI credit limits', 'Build', 40, 'Show credits left in the AI bar']] as const).map(([name, phase, pct, next]) => (
        <div key={name} className="mh-tile">
          <p className="mh-chip">{phase}</p>
          <p className="mh-t">{name}</p>
          <p className="mh-m">Next · {next}</p>
          <div className="mh-bar"><i style={{ width: `${pct}%` }} /></div>
        </div>
      ))}
    </div>
  ),
  organizer: (
    <div className="mh-calm">
      <div className="mh-focus">
        <p className="mh-k">Return here · Position</p>
        <p className="mh-t">Ledgerly launch</p>
        <p className="mh-small"><span>One small step</span>Pick the launch headline<em>You can leave the rest for later.</em></p>
        <Go>Continue gently</Go>
      </div>
      <p className="mh-wait">Waiting softly · TEDx talk · AI credit limits</p>
    </div>
  ),
};

export function Shaped() {
  const level = useMotionLevel();
  const [style, setStyle] = useState<WorkStyle>('lightning');
  const [chosen, setChosen] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const seen = useInView(view, { amount: 0.5 });
  const date = useMemo(() => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), []);
  const auto = seen && !chosen && level !== 'off';

  // Until someone picks a style, Home shows each one in turn.
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setStyle((s) => order[(order.indexOf(s) + 1) % order.length]), 4200);
    return () => clearInterval(id);
  }, [auto, style]);

  const pick = (s: WorkStyle) => { setStyle(s); setChosen(true); };

  return (
    <section className="section shaped-section" aria-labelledby="shaped-title">
      <div className="shaped">
        <div className="shaped-copy">
          <Eyebrow>Work styles</Eyebrow>
          <h2 id="shaped-title" className="section-title">A Home that’s <em>shaped like you.</em></h2>
          <p className="s-sub">Ten quick questions, about 90 seconds. Svaa learns how you start, focus and come back to work, then arranges Home around it. Change it whenever your season changes.</p>
          <div className="style-list" role="group" aria-label="See Home for a work style">
            {order.map((s) => (
              <button key={s} type="button" className={`style-pick ${auto && s === style ? 'auto' : ''}`} aria-pressed={s === style} onClick={() => pick(s)}>
                <span className="style-icon" aria-hidden="true"><Icon name={workStyles[s].icon} size={15} /></span>
                <span className="style-name">{archetypes[s].name}</span>
                <span className="style-line">{archetypes[s].line}</span>
                <i className="style-timer" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div ref={view} className="shaped-view">
          <div className="mini-home" role="img" aria-label={`Home for a ${archetypes[style].name}. ${workStyles[style].detail}`}>
            <div className="mh-head" aria-hidden="true">
              <div>
                <p className="mh-date">{date}</p>
                <p className="mh-hello">{greeting()}, Samira</p>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p key={style} className="mh-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{workStyles[style].sub}</motion.p>
                </AnimatePresence>
              </div>
              <span className="mh-style"><Icon name={workStyles[style].icon} size={12} /> {archetypes[style].name}</span>
            </div>
            <div className="mh-stage" aria-hidden="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={style} className={`mh-body mh-${style}`}
                  initial={level === 'off' ? false : { opacity: 0, y: 14, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={level === 'off' ? undefined : { opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: 0.38, ease: [0.2, 0.7, 0.2, 1] }}>
                  {bodies[style]}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- The Notetaker */

const said: [who: 'You' | 'Others', at: string, text: string][] = [
  ['Others', '0:00', 'Most of our customers don’t hate invoicing. They hate chasing people to get paid.'],
  ['You', '0:09', 'That’s the line. What if the launch video opens with exactly that?'],
  ['Others', '0:17', 'I like it. It feels calm, not salesy.'],
  ['You', '0:24', 'Then the page leads with reminders, and the rest can wait below.'],
];

/** A voice as one thread of light: two repeats of the same wave, so it can slide forever without a seam. */
function wave(amp: number, seed: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 1600; x += 6) {
    const a = amp * (0.35 + 0.65 * Math.abs(Math.sin((x / 800) * Math.PI * 3 + seed)) * (0.6 + 0.4 * Math.sin((x / 800) * Math.PI * 2 + seed * 2)));
    const y = 60 + a * Math.sin((x / 800) * Math.PI * 24 + seed);
    pts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const points: [icon: 'globe' | 'users' | 'bulb', title: string, text: string][] = [
  ['globe', 'Runs on your computer.', 'The speech model downloads once, then turns speech into text on your own device. Nothing is uploaded.'],
  ['users', 'You and the call, told apart.', 'Your microphone and the call’s audio are written down separately, so you can see who said what.'],
  ['bulb', 'Straight into your work.', 'Save the notes to Ideas or to a project, and Svaa AI can use them from there.'],
];

export function Listen() {
  const level = useMotionLevel();
  const panel = useRef<HTMLDivElement>(null);
  const seen = useInView(panel, { once: true, amount: 0.35 });
  const [shown, setShown] = useState(level === 'off' ? said.length : 0);
  const you = useMemo(() => wave(34, 0.4), []);
  const them = useMemo(() => wave(20, 2.1), []);

  useEffect(() => {
    if (!seen) return;
    if (level === 'off') { setShown(said.length); return; }
    let k = 0;
    const id = setInterval(() => { k += 1; setShown(k); if (k >= said.length) clearInterval(id); }, 1400);
    return () => clearInterval(id);
  }, [seen, level]);

  return (
    <section id="private" className="section listen-section" aria-labelledby="listen-title">
      <div className="listen">
        <div className="listen-copy">
          <Eyebrow>Notetaker</Eyebrow>
          <h2 id="listen-title" className="section-title">Your calls, written down. <em>Never uploaded.</em></h2>
          <p className="s-sub">Svaa’s Notetaker turns what is said on a call into notes, right on your laptop, and keeps them beside the work they belong to.</p>
          <ul className="listen-points">
            {points.map(([icon, title, text]) => (
              <li key={title}><span className="listen-icon" aria-hidden="true"><Icon name={icon} size={16} /></span><p><b>{title}</b> {text}</p></li>
            ))}
          </ul>
        </div>
        <div ref={panel} className={`listen-panel ${level === 'full' ? 'moving' : ''}`} aria-hidden="true">
          <div className="lp-top">
            <span className="lp-rec"><i /> Listening</span>
            <span className="lp-title">Ledgerly launch call</span>
            <span className="lp-local"><Icon name="globe" size={12} /> On this laptop</span>
          </div>
          <div className="lp-wave">
            <svg viewBox="0 0 800 120" preserveAspectRatio="none">
              <defs>
                <linearGradient id="wave-ink" x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--thread-a)' }} /><stop offset="1" style={{ stopColor: 'var(--thread-b)' }} /></linearGradient>
              </defs>
              <g className="wave-move slow"><path className="wave-them" d={them} /></g>
              <g className="wave-move"><path className="wave-you-glow" d={you} stroke="url(#wave-ink)" /><path className="wave-you" d={you} stroke="url(#wave-ink)" /></g>
            </svg>
            <p className="lp-legend"><span className="you">You</span><span className="them">The call</span></p>
          </div>
          <ol className="lp-lines">
            {said.map(([who, at, text], i) => (
              <li key={at} className={`${who === 'You' ? 'you' : 'them'} ${i < shown ? 'shown' : ''}`}>
                <span className="lp-who">{who}<em>{at}</em></span><p>{text}</p>
              </li>
            ))}
          </ol>
          <div className="lp-foot"><span className="lp-save">Save to Ledgerly launch</span><span>Nothing leaves this computer.</span></div>
        </div>
      </div>
    </section>
  );
}
