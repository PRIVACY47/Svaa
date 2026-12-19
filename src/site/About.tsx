import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Closing, PageHead, Reveal, SectionHead, usePageTitle } from './parts';
import { curve } from '../lib/curve';
import { Tried } from './Tried';

/*
 * About tells one story. "Every system we tried" shows why Svaa stopped rebuilding systems and
 * changed the workspace; then who is behind it, what we believe, what has happened so far and why it
 * is called Svaa. Facts come from Shivangi's own writing: posts from June and July 2026 and the launch plan.
 */

/** A founder's week drawn as one thread through the things it pulls between. */
function WeekLine({ name, strands }: { name: string; strands: string[] }) {
  const pts = strands.map((_, i) => [36 + i * (328 / (strands.length - 1)), i % 2 ? 112 : 66] as [number, number]);
  const id = `week-${name.split(' ')[0].toLowerCase()}`;
  return (
    <div className="week">
      <svg viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--thread-b)' }} />
          </linearGradient>
        </defs>
        <path d={curve([[0, 100], ...pts, [400, 74]])} className="cover-glow" stroke={`url(#${id})`} />
        <path d={curve([[0, 100], ...pts, [400, 74]])} className="cover-line" stroke={`url(#${id})`} />
      </svg>
      <ul aria-label={`What ${name.split(' ')[0]}’s week pulls between`}>
        {strands.map((label, i) => (
          <li key={label} className={i % 2 ? 'low' : 'high'} style={{ left: `${(pts[i][0] / 400) * 100}%`, top: `${(pts[i][1] / 190) * 100}%` }}>
            <i aria-hidden="true" /><span>{label}</span>
          </li>
        ))}
      </ul>
      <p className="week-cap" aria-hidden="true">A week, as one line</p>
    </div>
  );
}

const founder = {
  name: 'Shivangi Shrivastava', role: 'Founder and CEO',
  text: 'A fractional CMO who handles five or six clients at any point, and writes openly about the messy reality of that work. Svaa started as the workspace Shivangi needed and couldn’t find. Today Shivangi leads the product and keeps it close to the people it is for.',
  strands: ['5–6 clients', 'Content', 'Positioning', 'Offers', 'Building Svaa'],
};

const creed: [title: string, text: string][] = [
  ['Start with the mess.', 'You shouldn’t have to sort a thought before you can keep it. Fragments, links and open loops are where good work begins.'],
  ['Context is part of the work.', 'A task without its reasons is easy to forget and hard to restart. The notes, decisions and references stay with it.'],
  ['Coming back should be easy.', 'Stepping away is normal. Returning to a project shouldn’t feel like starting from zero.'],
  ['Different minds, different workspaces.', 'Some people need momentum, some need depth, some need a map. Svaa adapts to the one you need.'],
];

const journey: { when: string; title: string; text: string; link?: [to: string, label: string] }[] = [
  { when: '5 June 2026', title: 'The alpha opens', text: 'Ten questions shape each new workspace around one of five work styles.' },
  { when: 'Seven days later', title: '100+ people sign up', text: 'And they keep coming back, adding projects and asking Svaa about them.' },
  { when: '15 June 2026', title: 'We learn to cap AI credits', text: 'An expensive lesson, written up honestly.', link: ['/blog/we-forgot-to-cap-ai-credits', 'Read the post'] },
  { when: 'Now', title: 'Building it with you', text: 'Every messy project and confusing workflow shapes what Svaa becomes next.' },
];

export function About() {
  usePageTitle('About · Svaa');
  return (
    <>
      <PageHead eyebrow="About" title={<>We stopped trying to fix how we think. <em>We changed the workspace instead.</em></>}
        sub="Svaa began with Shivangi Shrivastava, a fractional CMO who got tired of rebuilding a new system every few months." />

      <Tried />

      <section className="section" aria-labelledby="team-title">
        <SectionHead id="team-title" eyebrow="Who we are" title={<>Built by someone who <em>lived the problem.</em></>} />
        <Reveal className="founder-stage">
          {/* The Svaa mark, its loose start and its clear end showing either side of the card. */}
          <svg className="founder-mark" viewBox="7.2 12 17.4 8.8" aria-hidden="true">
            <defs><linearGradient id="founder-thread"><stop offset="0" style={{ stopColor: 'var(--thread-a)' }} /><stop offset="1" style={{ stopColor: 'var(--thread-b)' }} /></linearGradient></defs>
            <path d="M7.2 20.8c1.3-4 3.2-6.5 5.6-6.5 3 0 4 4.6 7 4.6 2.3 0 3.8-2.6 4.8-6.9" stroke="url(#founder-thread)" />
            <circle cx="7.2" cy="20.8" r=".1" fill="var(--thread-a)" /><circle cx="24.6" cy="12" r=".1" fill="var(--thread-b)" />
          </svg>
          <div className="founder founder-solo glass">
            <img className="founder-photo" src={`${import.meta.env.BASE_URL}site/shivangi-event.webp`} width={480} height={600} loading="lazy" decoding="async" alt="Shivangi Shrivastava speaking at an event" />
            <div className="founder-body">
              <p className="founder-role">{founder.role}</p>
              <h3>{founder.name}</h3>
              <p>{founder.text}</p>
              <WeekLine name={founder.name} strands={founder.strands} />
            </div>
          </div>
        </Reveal>
      </section>

      <section className="section" aria-labelledby="creed-title">
        <SectionHead id="creed-title" eyebrow="What we believe" title={<>Four things we <em>won’t compromise on.</em></>} />
        <ol className="creed">
          {creed.map(([title, text], i) => (
            <Reveal as="li" key={title} delay={0.04 * i}>
              <span className="creed-num" aria-hidden="true">0{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="journey-title">
        <SectionHead id="journey-title" eyebrow="So far" title={<>Built in public, <em>one step at a time.</em></>} />
        <ol className="journey">
          {journey.map((m, i) => (
            <Reveal as="li" key={m.title} delay={0.06 * i}>
              <span className="journey-node" aria-hidden="true" />
              <p className="journey-when">{m.when}</p>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              {m.link && <Link to={m.link[0]} className="text-link">{m.link[1]} <Icon name="arrow" size={14} /></Link>}
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="section name-section" aria-labelledby="name-title">
        <Reveal className="name-card">
          <p className="name-word" aria-hidden="true">sva</p>
          <h2 id="name-title" className="section-title">Why we called it <em>Svaa.</em></h2>
          <p className="s-sub"><em className="display-em">Sva</em> is Sanskrit for “self”. Svaa is a workspace shaped around your own way of thinking, not someone else’s idea of how work should look.</p>
        </Reveal>
      </section>

      <Closing id="about-closing" title={<>Help us build the workspace <em>we wish existed.</em></>}
        sub="Svaa is early, and that is the point. Use it, and tell us where it helps and where it breaks." />
    </>
  );
}
