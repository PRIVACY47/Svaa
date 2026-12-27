import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { useMedia } from '../lib/media';
import { archetypes } from '../lib/seed';
import { Closing, PageHead, Reveal, scrollToSection, usePageTitle, useSeen } from './parts';
import { lanes, pieces, type Tone } from './week';
import '../styles/gather.css';
import '../styles/features.css';

/*
 * Features: what Svaa does, one job at a time, with Notetaker first. Every part follows the same three
 * projects as Home. Each has its own picture, made of the thing itself, and a few plain lines for what
 * the picture can't show. The page ends with every feature in one list, so nothing has to be hunted for.
 */

const parts = [['notetaker', 'Notetaker'], ['ideas', 'Ideas'], ['planning', 'Planning'], ['views', 'Canvas and views'], ['svaa-ai', 'Svaa AI'], ['home', 'Home and sharing'], ['full-list', 'Full list']] as const;
const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Where you are on the page, and a way to jump. It stays under the header while you read. */
function Index() {
  const level = useMotionLevel();
  const [here, setHere] = useState<string>();
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const look = () => {
      const line = innerHeight * 0.4;
      setHere(parts.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line).at(-1)?.[0]);
    };
    look();
    addEventListener('scroll', look, { passive: true });
    addEventListener('resize', look);
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look); };
  }, []);
  // On a phone the row is wider than the screen, so the current name is kept in the middle of it.
  useEffect(() => {
    const now = row.current?.querySelector<HTMLElement>('[aria-current]');
    row.current?.scrollTo({ left: now ? now.offsetLeft - (row.current.clientWidth - now.offsetWidth) / 2 : 0, behavior: level === 'off' ? 'auto' : 'smooth' });
  }, [here, level]);
  return (
    <nav className="ft-index" aria-label="On this page" data-on={here ? true : undefined}>
      <div ref={row}>
        {parts.map(([id, name]) => (
          <button key={id} type="button" aria-current={here === id ? 'true' : undefined}
            onClick={() => { scrollToSection(id, level); document.getElementById(id)?.focus({ preventScroll: true }); }}>{name}</button>
        ))}
      </div>
    </nav>
  );
}

const Part = ({ id, className = '', title, sub, side, children }: { id: string; className?: string; title: ReactNode; sub: string; side?: ReactNode; children: ReactNode }) => (
  <section id={id} className={`ft-part ${className}`} tabIndex={-1} aria-labelledby={`${id}-title`}>
    <Reveal className="ft-head" rise={false}>
      <h2 id={`${id}-title`} className="section-title">{title}</h2>
      <p className="s-sub">{sub}</p>
      {side}
    </Reveal>
    {children}
  </section>
);
/** What the picture can't show, in plain lines. */
const Also = ({ items }: { items: (string | [string, string])[] }) => (
  <ul className="ft-also">{items.map((item) => (typeof item === 'string' ? <li key={item}>{item}</li> : <li key={item[0]}><strong>{item[0]}</strong>{item[1]}</li>))}</ul>
);

/* ------------------------------------------------------------------ Notetaker */

type Kept = { tone: Tone; label: string; title: string };
const minutes = 24;
const call: { at: string; who: string; said: ReactNode; kept?: Kept }[] = [
  { at: '2:08', who: 'You', said: 'So, which of the two designs feels right to you?' },
  { at: '2:16', who: 'Meera', said: <><mark>The second one.</mark> It feels quieter.</>, kept: { tone: 'decision', label: 'Decision', title: 'Going with the second design' } },
  { at: '9:41', who: 'You', said: <>Great. <mark>I’ll send you the final design on Monday.</mark></>, kept: { tone: 'plan', label: 'Next step', title: 'Send Meera the final design' } },
  { at: '14:05', who: 'Meera', said: <>Could the <mark>menus and door signs match it</mark> too?</>, kept: { tone: 'idea', label: 'Idea', title: 'Match the menus and door signs' } },
  { at: '21:30', who: 'Meera', said: <>One thing: <mark>when does the printer need it?</mark></>, kept: { tone: 'link', label: 'Open question', title: 'Ask the printer for the deadline' } },
];
const share = (at: string) => { const [m, s] = at.split(':').map(Number); return (m + s / 60) / minutes; };
// The whole call as sound. The moments worth keeping stand out in the colour of the note they became.
const bars = Array.from({ length: 104 }, (_, i) => {
  const x = (i + 0.5) / 104;
  const found = call.find((c) => c.kept && Math.abs(share(c.at) - x) < 0.0135);
  return { height: found ? 78 + ((i * 7) % 5) * 5 : 16 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43)) * 50), tone: found?.kept?.tone };
});

function Notetaker() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.2);
  return (
    <Part id="notetaker" className="ft-notes" title={<>Notetaker listens, <em>so you can be in the conversation.</em></>}
      sub="It writes down every word, then picks out what you would have noted yourself: decisions, next steps, ideas and open questions.">
      <div ref={ref} className="ft-sheet ft-call" data-on={seen || undefined}>
        <div className="ft-call-top">
          <p><strong>Call with Meera</strong> Thursday, {minutes} minutes</p>
          <p className="ft-call-to"><Icon name="folder" size={15} />{lanes[1].name}</p>
        </div>
        <div className="ft-wave" aria-hidden="true">{bars.map((b, i) => <i key={i} className={b.tone && `tone-${b.tone}`} style={css({ height: `${b.height}%`, '--x': i / bars.length })} />)}</div>
        <div className="ft-cols" aria-hidden="true"><span>What was said</span><span>What you keep</span></div>
        <ol>
          {call.map(({ at, who, said, kept }) => (
            <li key={at} style={css({ '--x': share(at) })} className={kept && `tone-${kept.tone}`}>
              <p className="ft-said"><span><strong>{who}</strong> {at}</span>{said}</p>
              {kept && <p className="ft-kept"><span>{kept.label}</span>{kept.title}</p>}
            </li>
          ))}
        </ol>
      </div>
      <Also items={[
        ['No bot joins the call', 'It listens from your own computer. You only need to tell people you’re taking notes.'],
        ['Not just for calls', 'It works across a meeting table, or on your own with a voice note in a taxi.'],
        ['In around 100 languages', 'English, Hindi, Telugu, Tamil, Spanish, Arabic and many more.'],
        ['It knows who said what', 'Your words and theirs are kept apart, with the time beside every line.'],
        ['Your own notes fit in', 'Add your points while it listens. They’re saved with the call.'],
        ['It goes where you need it', 'Into a project, into Ideas for later, or out as a text file.'],
      ]} />
    </Part>
  );
}

/* ------------------------------------------------------------------ Ideas */

const Wave = ({ bars: heights }: { bars: number[] }) => <span className="ft-voice" aria-hidden="true">{heights.map((h, i) => <i key={i} style={{ height: h }} />)}</span>;

const Ideas = () => (
  <Part id="ideas" className="ft-split" title={<>Say it now. <em>Decide where it goes later.</em></>}
    sub="Press Ctrl J on any screen, then type or speak. Svaa keeps your exact words in Ideas, and never asks for a folder, a project or a deadline first."
    side={<Also items={['Put an idea on a project’s canvas, or start a new project from it', 'Label it as client work, a talk, a post or a product idea', 'Review my week groups what you saved by theme, and shows what still needs a home']} />}>
    <Reveal className="ft-ideas" delay={0.08}>
      <div className="ft-sheet ft-capture">
        <p className="ft-capture-top"><Icon name="mic" size={15} />Listening<kbd>Ctrl J</kbd></p>
        <p className="ft-capture-text">Sell the silence, not the rooms</p>
        <Wave bars={[7, 13, 9, 19, 12, 24, 16, 28, 18, 11, 22, 14, 26, 17, 9, 20, 12, 7, 15, 10, 6, 12, 8, 5]} />
        <p className="ft-labels"><span>Loose idea</span><span data-on="">Client work</span><span>Talk</span><span>Product idea</span></p>
      </div>
      <ul className="ft-waiting" aria-label="Ideas waiting for a home">
        <li><span>Today, 1:17 AM</span>Start the pitch with a customer</li>
        <li><span>Tuesday</span>Write about running two companies at once</li>
      </ul>
    </Reveal>
  </Part>
);

/* ------------------------------------------------------------------ Planning */

const raw = (id: string) => pieces.find((p) => p.id === id)!.raw;
const plan: { from: ReactNode; was: string; phase: string; first: string }[] = [
  { from: raw('arjun'), was: 'a reminder to reply to Arjun, snoozed four times', phase: 'Price', first: 'Agree the price with Arjun' },
  { from: <div className="raw raw-file"><span className="raw-icon raw-pdf">PDF</span><span className="raw-lines"><span className="raw-strong">partner_contract.pdf</span><span className="raw-meta">Waiting for your signature</span></span></div>, was: 'an unsigned partner contract', phase: 'Partners', first: 'Sign the partner contract' },
  { from: raw('board'), was: 'a photo of Tuesday’s whiteboard', phase: 'First customers', first: 'Call the first ten customers' },
  { from: <div className="raw raw-sticky"><span className="raw-meta">Said in a taxi</span><span className="raw-hand">let’s open with hotels first</span></div>, was: 'a voice note from a taxi', phase: 'Launch', first: 'Invite the first three hotels' },
];

const Planning = () => {
  const [ref, seen] = useSeen<HTMLDivElement>(0.25);
  return (
    <Part id="planning" title={<>Drop in the mess. <em>Get a plan you can change.</em></>}
      sub="Paste the brief, add the files and pick from your saved ideas. Svaa suggests the phases and one first step for each, in the words you used.">
      <div ref={ref} className="ft-plan" data-on={seen || undefined}>
        <div className="ft-pile" aria-hidden="true">{plan.map((p, i) => <div key={p.phase} style={css({ '--i': i })}>{p.from}</div>)}</div>
        <span className="ft-turn" aria-hidden="true"><Icon name="arrow" size={18} /></span>
        <div className="ft-sheet ft-phases">
          <p className="ft-phases-top"><strong>{lanes[2].name}</strong> Suggested phases</p>
          <ol>
            {plan.map((p, i) => (
              <li key={p.phase} style={css({ '--i': i })}>
                <span className="ft-num" aria-hidden="true">{i + 1}</span>
                <strong data-edit={i === 1 || undefined}>{p.phase}</strong>
                <span>{p.first}<span className="sr-only"> (from {p.was})</span></span>
              </li>
            ))}
          </ol>
          <p className="ft-add"><Icon name="plus" size={14} />Add a phase</p>
        </div>
      </div>
      <Also items={['Rename, add or remove phases whenever the work changes', 'Your original words and files land on the first canvas, untouched', 'Bring your own phases, or skip them and start on a blank canvas']} />
    </Part>
  );
};

/* ------------------------------------------------------------------ One project, four views */

type Spot = [x: number, y: number, w: number]; // left, top and width, in percent of the stage; on the map the middle, not the top
const work: { title: string; detail: string; tone: Tone; label: string; done?: boolean; wide: [canvas: Spot, map: Spot]; narrow: [canvas: Spot, map: Spot] }[] = [
  { title: 'Read the guest survey', detail: '64% come back for the quiet.', tone: 'file', label: 'File', done: true, wide: [[3, 19, 25], [1, 16, 29]], narrow: [[0, 10, 48], [35, 7, 65]] },
  { title: 'Choose the design', detail: 'The second one. It feels quieter.', tone: 'decision', label: 'Decision', done: true, wide: [[37, 8, 26], [1, 50, 29]], narrow: [[52, 14, 48], [35, 24, 65]] },
  { title: 'Send Meera the final design', detail: 'Promised for Monday.', tone: 'plan', label: 'Step', wide: [[71, 24, 27], [1, 84, 29]], narrow: [[0, 39, 48], [35, 41, 65]] },
  { title: 'Ask the printer for the deadline', detail: 'Meera asked on Thursday’s call.', tone: 'link', label: 'Question', wide: [[36, 60, 28], [70, 16, 29]], narrow: [[52, 43, 48], [35, 58, 65]] },
  { title: 'Match the menus and door signs', detail: 'The same pattern, only smaller.', tone: 'idea', label: 'Idea', wide: [[71, 62, 27], [70, 50, 29]], narrow: [[0, 69, 48], [35, 75, 65]] },
  { title: 'Open before summer', detail: 'Ready 12 May. The season starts 1 June.', tone: 'note', label: 'Note', wide: [[5, 66, 25], [70, 84, 29]], narrow: [[52, 73, 48], [35, 92, 65]] },
];
const joined = { wide: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5]], narrow: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5]] };
const views = [['canvas', 'Canvas', 'as an open canvas'], ['map', 'Mind map', 'as a mind map'], ['steps', 'Steps', 'as steps to tick off'], ['doc', 'Document', 'as one document']] as const;

function Views() {
  const [on, setOn] = useState(0);
  const narrow = useMedia('(max-width: 719px)');
  const size = narrow ? 'narrow' : 'wide';
  const view = views[on][0];
  const spot = (i: number): Spot => (view === 'canvas' ? work[i][size][0] : view === 'map' ? work[i][size][1] : narrow ? [0, 13 + i * 14.4, 100] : [view === 'doc' ? 30 : 14, 17 + i * 13.3, view === 'doc' ? 44 : 72]);
  const middle = (i: number, down: number) => { const [x, y, w] = spot(i); return [x + w / 2, y + down]; };
  // The lines between cards, or the branches of the map, from the same places as the cards themselves.
  const lines = view === 'canvas' ? joined[size].map(([a, b]) => {
    const [[x, y], [tx, ty]] = [middle(a, 10), middle(b, 10)];
    return `M${x} ${y}C${(x + tx) / 2} ${y} ${(x + tx) / 2} ${ty} ${tx} ${ty}`;
  }) : view === 'map' ? work.map((_, i) => {
    const [x, y, w] = spot(i);
    const [from, to] = narrow ? [24, x] : i < 3 ? [42, x + w] : [58, x];
    return `M${from} 50C${(from + to) / 2} 50 ${(from + to) / 2} ${y} ${to} ${y}`;
  }) : [];
  return (
    <Part id="views" title={<>One project, <em>four ways to see it.</em></>}
      sub="Spread it out, follow the branches, work through the steps or read it from top to bottom. It’s the same work every time, so there is nothing to copy across."
      side={(
        <div className="ft-switch" role="group" aria-label="Show Hotel rebrand as">
          {views.map(([key, name], i) => <button key={key} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{name}</button>)}
        </div>
      )}>
      <Reveal className="ft-sheet ft-stage" rise={false}>
        <div data-view={view}>
          <svg key={view + size} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{lines.map((d) => <path key={d} d={d} />)}</svg>
          <p className="ft-root">{lanes[1].name}</p>
          <ul aria-label={`${lanes[1].name} ${views[on][2]}`}>
            {work.map((w, i) => {
              const [x, y, width] = spot(i);
              return (
                <li key={w.title} className={`tone-${w.tone}`} style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, rotate: view === 'canvas' ? `${[-1.5, 1, 1.5, -1, 1.2, -1.2][i]}deg` : '0deg' }}>
                  <span className="ft-tick" data-done={w.done || undefined}>{w.done && <Icon name="check" size={12} />}</span>
                  <span className="ft-kind">{w.label}</span>
                  <strong>{w.title}{view === 'steps' && w.done && <span className="sr-only"> (done)</span>}</strong>
                  <span className="ft-detail">{w.detail}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </Reveal>
      <Also items={['Put notes, ideas, lists, links, files, pictures and decisions on one canvas', 'Join cards with a line, or draw around them with the pen', 'Split a step into smaller ones, and mark the quick wins for a low-energy day']} />
    </Part>
  );
}

/* ------------------------------------------------------------------ Svaa AI */

const asks: { q: string; a: ReactNode; from: string[] }[] = [
  {
    q: 'Catch me up on the Series A round.',
    a: (
      <dl>
        <div><dt>Where it stands</dt><dd>Priya likes the numbers and wants to see churn by customer size.</dd></div>
        <div><dt>Decided</dt><dd>The pitch opens with a customer’s story.</dd></div>
        <div><dt>Still open</dt><dd>The revenue chart on slide 6 stops at December.</dd></div>
        <div><dt>Start with</dt><dd><strong>Add the churn slide.</strong></dd></div>
      </dl>
    ),
    from: ['Investor call, Thursday', 'Your note, 1:17 AM', 'Pitch deck, slide 6'],
  },
  {
    q: 'What did we decide with Meera?',
    a: <><p>You’re going with <strong>the second design</strong>. Meera chose it on Thursday’s call because it feels quieter.</p><p>You also agreed to open <strong>before the summer season</strong>, which starts on 1 June.</p></>,
    from: ['Call with Meera, 2:16', 'Launch dates'],
  },
  {
    q: 'Where is the partner contract?',
    a: <><p>It’s in <strong>Singapore launch</strong>, on the Partners canvas.</p><p>Arjun has signed it. <strong>You haven’t yet.</strong></p></>,
    from: ['partner_contract.pdf'],
  },
  {
    q: 'What should I do next?',
    a: <><p><strong>Send Meera the final design.</strong></p><p>You promised it for Monday, and nothing can go to the printer before that.</p></>,
    from: ['Call with Meera, 9:41', 'Steps in Hotel rebrand'],
  },
];

function SvaaAI() {
  const [on, setOn] = useState(0);
  const { q, a, from } = asks[on];
  return (
    <Part id="svaa-ai" className="ft-split ft-ai" title={<>Ask Svaa AI <em>instead of searching.</em></>}
      sub="It has read the calls, the notes, the files and the decisions in your project. You never have to explain the background first."
      side={(
        <div className="ft-asks" role="group" aria-label="Ask Svaa AI">
          {asks.map((ask, i) => <button key={ask.q} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{ask.q}</button>)}
        </div>
      )}>
      <Reveal className="ft-sheet ft-answer" delay={0.08}>
        <div aria-live="polite">
          <div key={q} className="ft-reply">
            <p className="ft-asked">{q}</p>
            <div className="ft-said-back">{a}</div>
            <p className="ft-from"><span>From</span>{from.map((f) => <b key={f}>{f}</b>)}</p>
          </div>
        </div>
      </Reveal>
      <Also items={['Ask out loud, or type it the way you’d say it', 'Open any source with one click, right where it lives', 'Record a decision, so it can always be found again', 'On Pro, one question can cover every project you run']} />
    </Part>
  );
}

/* ------------------------------------------------------------------ Home and sharing */

const Home = () => (
  <Part id="home" title={<>Home opens <em>where you left off.</em></>}
    sub="Ten quick questions find how you start, focus and return. Home arranges itself to fit, and you can change it whenever your season changes.">
    <Reveal className="ft-sheet ft-home">
      <p className="ft-home-top">Good morning. You stopped here on Friday.</p>
      <h3>{lanes[1].name}</h3>
      <ol className="ft-track" aria-label="Phases">{[['Research', 'done'], ['Design', 'now'], ['Print', 'later'], ['Opening', 'later']].map(([name, state]) => <li key={name} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>{name}</li>)}</ol>
      <p className="ft-home-next"><Icon name="arrow" size={16} />{lanes[1].next}</p>
      <ul aria-label="Your other projects">{[lanes[0], lanes[2]].map((l) => <li key={l.name}><strong>{l.name}</strong>{l.next}</li>)}</ul>
    </Reveal>
    <Also items={[`Five ways to arrange it: ${Object.values(archetypes).map((a) => a.name).join(', ')}`, 'Ctrl K finds any project, idea or page']} />
  </Part>
);

const Sharing = () => (
  <Part id="sharing" title={<>Bring people in <em>without the long story.</em></>}
    sub="Send a client a link they can only view, and keep track of who is in which project. Catch-up tells the whole story on one page.">
    <Reveal className="ft-sheet ft-share" delay={0.08}>
      <p className="ft-home-top">Share a project</p>
      <ul>
        <li><span className="ft-avatar">M</span><span><strong>Meera</strong>Hotel rebrand</span><b>Can view</b></li>
        <li><span className="ft-avatar">A</span><span><strong>Arjun</strong>Singapore launch</span><b>Can edit</b></li>
        <li><span className="ft-avatar"><Icon name="link2" size={15} /></span><span><strong>View-only link</strong>For anyone you send it to</span><i className="ft-on" aria-hidden="true" /><span className="sr-only">On</span></li>
      </ul>
      <p className="ft-brief"><Icon name="book" size={16} /><span><strong>Catch-up for Arjun</strong>What it’s about, what’s decided, where the files are and where to begin.</span></p>
    </Reveal>
    <Also items={['Let people copy a project and start from your structure', 'See who is in which project, all on one page']} />
  </Part>
);

/* ------------------------------------------------------------------ Everything, in one list */

const everything: [string, string[]][] = [
  ['Notetaker', ['Calls, meetings and voice notes', 'Your microphone and the call’s sound', 'Around 100 languages', 'Who said what, and when', 'Your own notes beside the words', 'Send to a project or to Ideas', 'Download as text']],
  ['Ideas', ['Quick capture from any screen', 'Voice to text', 'Labels, if you want them', 'An inbox for ideas with no home yet', 'Add an idea to a canvas', 'Start a project from an idea', 'A weekly review by theme']],
  ['Planning', ['Start from notes, files or ideas', 'Suggested phases', 'A first step for each phase', 'Rename, add or remove phases', 'Or start on a blank canvas', 'Progress by phase', 'A file library for every project']],
  ['Canvas and views', ['Notes, ideas, lists and links', 'Files, pictures and decisions', 'Lines between cards, and a pen', 'Mind map', 'Steps, and smaller steps inside them', 'Quick wins', 'Document view']],
  ['Svaa AI', ['Answers from your own work', 'Sources with every answer', 'Catch me up', 'What to do next', 'What was decided, and a way to record it', 'Where a file is', 'Ask by voice', 'Questions across every project, on Pro']],
  ['Home', ['Pick up where you left off', 'Five work styles', 'Every project’s next step', 'Ideas waiting to be placed', 'Change your style at any time']],
  ['Sharing', ['View-only links', 'Copies of a project', 'Viewers and editors', 'A catch-up brief for new people']],
  ['Comfort', ['Light and dark', 'Full, softer or no animation', 'Search everything with Ctrl K', 'Works in the browser, on a computer or a phone']],
];

function FullList() {
  const narrow = useMedia('(max-width: 719px)');
  return (
    <section id="full-list" className="ft-part ft-full" tabIndex={-1} aria-labelledby="full-list-title">
      <Reveal className="ft-head" rise={false}><h2 id="full-list-title" className="section-title">And the <em>full list.</em></h2></Reveal>
      {narrow
        ? <div className="ft-folds">{everything.map(([name, items]) => <details key={name}><summary>{name}<Icon name="plus" size={16} /></summary><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></details>)}</div>
        : <div className="ft-lists">{everything.map(([name, items]) => <div key={name}><h3>{name}</h3><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></div>)}</div>}
    </section>
  );
}

export function Features() {
  usePageTitle('Features · Svaa');
  return (
    <>
      <PageHead eyebrow="Features" title={<>Everything you need to run <em>several projects at once.</em></>}
        sub="Notetaker writes up your calls. Svaa AI answers from your own work. And every project keeps its notes, files and next step in one place." />
      <Index />
      <Notetaker />
      <Ideas />
      <Planning />
      <Views />
      <SvaaAI />
      <div className="ft-pair"><Home /><Sharing /></div>
      <FullList />
      <Closing id="features-closing" title={<>See it with <em>your own work.</em></>} sub="Your first three projects are free." />
    </>
  );
}
