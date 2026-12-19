import { Link } from 'react-router';
import { Ask } from './Ask';
import { Founder } from './Founder';
import { Gather } from './Gather';
import { Minds } from './Minds';
import { Closing, Faq, usePageTitle } from './parts';
import { Talk } from './Talk';

/*
 * Home follows one believable week (week.tsx). Its loose pieces gather into three projects, the only
 * scene tied to the scroll. Then a call writes itself into its project, you ask for something you lost, and the
 * same week takes the shape of your mind. After that: the person behind it, and the questions.
 */

const faq: Parameters<typeof Faq>[0]['items'] = [
  ['How is it different from Notion, Trello or Jira?', 'They ask you to choose a structure first: pages, boards or tickets. Svaa lets you put things down first, and helps you find the structure once you can see what you have.'],
  ['What if I don’t know where an idea belongs?', 'Then don’t decide yet. Type it or say it, and it stays in Ideas until you add it to a project or start a new one with it. It can also just stay a thought.'],
  ['Can two of us see the same project differently?', 'Yes. You can think on the canvas while someone else reads the same project as a mind map, a list of steps or a document. It’s one project, so there’s nothing to copy across.'],
  ['What can Svaa AI see?', 'The project you’re in: its notes, files, links, steps and decisions. It answers from those, and shows you which ones it used.'],
  ['Does Notetaker join my calls?', 'No. Nothing joins the call. Notetaker listens on your own computer and turns the words into text there. Tell everyone before you record.'],
  ['Is it only for people with ADHD?', 'No. We design for minds that jump around, and many of those have ADHD, but you don’t need a diagnosis or a label. Svaa is a workspace, not a treatment.'],
  ['What does it cost?', <>Your first three projects are free, with no card. If you need more, Pro is $9 a month. <Link to="/pricing" className="text-link">Compare plans</Link></>],
];

export function Home() {
  usePageTitle('Svaa · A workspace for minds that don’t move in straight lines');
  return (
    <>
      <Gather />
      <Talk />
      <Ask />
      <Minds />
      <Founder />
      <section className="section fq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="section-title">Good questions, <em>straight answers.</em></h2>
        <Faq items={faq} />
      </section>
      <Closing id="home-closing" title={<>Give your unfinished thoughts <em>a place to land.</em></>}
        sub="Start with one idea, one project or one messy thread." />
    </>
  );
}
