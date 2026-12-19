import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { LogoMark } from '../components/Thread';
import { Detour, Moments } from './Moments';
import { Closing, Faq, Reveal, SectionHead, usePageTitle } from './parts';
import { Listen, Shaped } from './Shaped';
import { Hero } from './Sky';
import '../styles/home.css';

/*
 * Home v2, kept at /v2 to compare: one night sky and one thread of light. The thread connects the
 * thoughts that belong together, then runs through the idea, four moments, the work styles, the
 * Notetaker, a note from the founder and the questions.
 */

const faq: [string, string][] = [
  ['Who is Svaa for?', 'People who carry a lot of projects in their heads: founders, consultants, creators, developers, speakers and students. It helps most when your work starts messy, branches often, or is hard to come back to after a break.'],
  ['Is Svaa only for people with ADHD?', 'No. Svaa is designed with non-linear thinkers in mind, and many of them have ADHD, but anyone whose work starts as fragments will feel at home. Nothing in Svaa assumes a diagnosis.'],
  ['How is it different from Notion, Trello or Jira?', 'Those tools ask you to choose a structure first: pages, boards or tickets. Svaa lets you start with loose pieces, suggests a shape when you are ready, and lets every project take a different one.'],
  ['Do I need to be organized to use it?', 'No. That is the point. Put things down as they come. Svaa helps you sort them later, and nothing is lost in the meantime.'],
  ['What does Svaa AI know?', 'Everything in the project you are in: the canvas, notes, files, links, phases, steps and decisions. You don’t have to explain the project again, and every answer shows where it came from.'],
  ['What are work styles?', 'Ten quick questions find how you start, focus and come back to work. Svaa matches you to one of five styles, and Home arranges itself around it. You can change it whenever your season changes.'],
];

const proof: [string, string][] = [
  ['100+', 'people joined the alpha in its first week'],
  ['90 sec', 'to set up a workspace around how you think'],
  ['5', 'work styles, each with its own Home'],
];

function Founder() {
  return (
    <section className="section founder-note" aria-labelledby="founder-title">
      <Reveal className="fn">
        <h2 id="founder-title" className="sr-only">A note from the founder</h2>
        <span className="fn-node" aria-hidden="true" />
        <blockquote>
          <p>We didn’t want to build another tool that asks people to be more disciplined or more linear. We wanted to help people hold the work long enough to <em>move it forward.</em></p>
        </blockquote>
        <p className="fn-by"><span className="fn-mark" aria-hidden="true"><LogoMark size={18} /></span> Shivangi Shrivastava, founder of Svaa</p>
        <Link to="/about" className="text-link">Read our story <Icon name="arrow" size={14} /></Link>
      </Reveal>
      <ul className="proof-row">
        {proof.map(([n, t], i) => <Reveal as="li" key={n} delay={i * 0.06}><b>{n}</b><span>{t}</span></Reveal>)}
      </ul>
    </section>
  );
}

export function HomeSky() {
  usePageTitle('Svaa · A workspace for minds that don’t move in straight lines');
  return (
    <>
      <Hero />
      <Detour />
      <Moments />
      <Shaped />
      <Listen />
      <Founder />
      <section className="section" aria-labelledby="faq-title">
        <SectionHead id="faq-title" eyebrow="Questions" title={<>Good questions, <em>straight answers.</em></>} />
        <Faq items={faq} />
      </section>
      <Closing id="home-closing" title={<>Give your unfinished thoughts <em>a place to land.</em></>}
        sub="Start with one idea, one project or one messy thread. Free for your first three projects, and no card needed." />
    </>
  );
}
