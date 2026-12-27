import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import { appDoor, Closing, Faq, PageHead, Reveal, SectionHead, soon, usePageTitle, useSeen } from './parts';
import '../styles/pricing.css';

/*
 * Plans and limits follow Svaa's launch plan (Starter free, Pro at $9 a month or $79 a
 * year, and a founding membership at $79 once for the first hundred people). Each plan draws its
 * limit as a thread, and the list below the plans says only what changes when someone pays.
 */

const plans = [
  {
    id: 'starter', name: 'Starter', limit: 'Up to three projects at a time', for: 'See how Svaa holds your work before you pay anything.',
    price: ['$0', 'for as long as you like'], note: 'No card needed', cta: 'Start free', lead: 'What you get',
    items: ['Canvas, mind map, steps and document', 'Notetaker for calls and voice notes', 'Quick capture for loose ideas', 'A Home arranged around how you work', '50 Svaa AI questions a month', 'View-only links to share a project'],
  },
  {
    id: 'pro', name: 'Pro', limit: 'As many projects as you run', for: 'For people with several clients or companies on the go at once.',
    price: ['$9', 'a month'], note: 'or $79 a year, saving you $29', cta: 'Start with Pro', lead: 'Everything in Starter, plus',
    items: ['1,000 Svaa AI questions a month', 'One question across all your projects', 'Files and images on the canvas, up to 50 MB each', 'A gentle nudge when a project goes quiet', 'Email support within a day'],
  },
  {
    id: 'founding', name: 'Founding member', limit: 'Pro for good, paid for once', for: 'For people who want a say in what Svaa becomes.',
    price: ['$79', 'once'], note: 'The same as one year of Pro', cta: 'Claim a founding spot', lead: 'Everything in Pro, plus', badge: 'First 100 people',
    items: ['No renewals and no price rises', 'A direct line to the founder', 'A vote on what we build next', 'A founding member badge'],
  },
] as const;

/** Each plan's limit, drawn as a thread: three projects, no limit, or once and for good. */
function Meter({ plan }: { plan: string }) {
  return (
    <svg className={`pr-meter pr-meter-${plan}`} viewBox="0 0 200 44" aria-hidden="true">
      <defs>
        <linearGradient id={`meter-${plan}`} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
          <stop offset={plan === 'pro' ? 0.8 : 1} style={{ stopColor: 'var(--thread-b)' }} />
          {plan === 'pro' && <stop offset="1" style={{ stopColor: 'var(--thread-b)', stopOpacity: 0 }} />}
        </linearGradient>
      </defs>
      {plan === 'starter' && <>
        <path className="pr-rest" d="M120 22 C140 10 160 34 196 22" />
        <path className="pr-line" pathLength={1} stroke={`url(#meter-${plan})`} d="M6 22 C26 8 44 36 64 22 S100 10 120 22" />
        {[6, 64, 120].map((x) => <circle key={x} className="pr-node" cx={x} cy="22" r="4.5" />)}
      </>}
      {plan === 'pro' && <>
        <path className="pr-line" pathLength={1} stroke={`url(#meter-${plan})`} d="M6 22 C20 8 34 36 48 22 S76 8 90 22 S118 36 132 22 S160 8 174 22 S194 30 200 26" />
        {[6, 48, 90, 132, 174].map((x) => <circle key={x} className="pr-node" cx={x} cy="22" r="4.5" />)}
      </>}
      {plan === 'founding' && <>
        <path className="pr-line" pathLength={1} stroke={`url(#meter-${plan})`} d="M56 22 C38 2 2 2 2 22 S38 42 56 22 S110 2 110 22 S74 42 56 22" />
        <circle className="pr-node" cx="56" cy="22" r="4.5" />
      </>}
    </svg>
  );
}

/** Only what is different on Pro, each with the reason it would matter. */
const changes: { name: string; why: string; starter: string; pro: string }[] = [
  { name: 'Projects at a time', why: 'Finished and archived projects don’t count.', starter: '3', pro: 'Unlimited' },
  { name: 'Phases in a project', why: 'The stages it moves through, from first idea to done.', starter: 'Up to 5', pro: 'Unlimited' },
  { name: 'Svaa AI questions', why: 'Ask what was decided, what’s missing or what to do next.', starter: '50 a month', pro: '1,000 a month' },
  { name: 'What one question can cover', why: '“What did I promise clients this week?” needs every project.', starter: 'One project', pro: 'All your projects' },
  { name: 'On the canvas', why: 'Keep the deck and the contract beside your notes about them.', starter: 'Notes and links', pro: 'Files up to 50 MB' },
  { name: 'Email support', why: 'For questions, problems and ideas.', starter: 'Included', pro: 'Within a day' },
];

function Changes() {
  const [ref, seen] = useSeen<HTMLUListElement>(0.2);
  return (
    <>
      <p className="pr-cols" aria-hidden="true"><span>Starter</span><span>Pro and Founding</span></p>
      <ul ref={ref} className="pr-changes" data-on={seen || undefined}>
        {changes.map((c, i) => (
          <li key={c.name} style={{ '--i': i } as React.CSSProperties}>
            <div className="pr-what"><h3>{c.name}</h3><p>{c.why}</p></div>
            <p className="pr-from"><span className="sr-only">Starter: </span>{c.starter}</p>
            <span className="pr-thread" aria-hidden="true" />
            <p className="pr-to"><span className="sr-only">Pro and Founding: </span>{c.pro}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

const faq: [string, string][] = [
  ['What happens when I reach three projects on Starter?', 'Nothing is lost. Finish or archive a project to make room, or move to Pro for as many as you need.'],
  ['What if I run out of Svaa AI questions?', 'They start again each month, and you can always see how many you have left. Everything else in Svaa keeps working without them.'],
  ['Can I cancel Pro at any time?', 'Yes. Pro stays on until the end of the period you have paid for, then your workspace moves to Starter. Nothing is deleted.'],
  ['Why is the founding membership $79 once?', 'We want a first group small enough to talk to while we build. They keep everything in Pro for as long as Svaa exists, and they tell us where it helps and where it breaks. After the first hundred people, it closes.'],
  ['Can I use Svaa with a team?', 'You can send anyone a link to read a project, and let them take a copy of it. Working in the same project together is on the way.'],
];

export function Pricing() {
  usePageTitle('Pricing · Svaa');
  const onboarded = useStore((s) => s.onboarded);
  const [plansRef, drawn] = useSeen<HTMLDivElement>(0.15);
  return (
    <>
      <PageHead eyebrow="Pricing" title={<>Start free. Upgrade when Svaa <em>holds real work.</em></>} />

      <section className="section pr-plans" aria-label="Plans">
        <div ref={plansRef} className="pr-cards" data-on={drawn || undefined}>
          {plans.map((plan, i) => (
            <Reveal key={plan.id} className={`pr-card glass ${plan.id === 'pro' ? 'pr-card-on' : ''}`} delay={i * 0.06}>
              <article aria-labelledby={`plan-${plan.id}`}>
                <div className="pr-top">
                  <h2 id={`plan-${plan.id}`}>{plan.name}</h2>
                  {'badge' in plan && <span className="pr-badge">{plan.badge}</span>}
                </div>
                <Meter plan={plan.id} />
                <p className="pr-for"><strong>{plan.limit}</strong>{plan.for}</p>
                <p className="pr-price"><b>{plan.price[0]}</b> {plan.price[1]}<span>{plan.note}</span></p>
                <Link to={plan.id === 'starter' ? appDoor(onboarded) : soon} className={`btn btn-lg ${plan.id === 'pro' ? 'btn-primary' : 'btn-glass'}`}
                  aria-describedby={`plan-${plan.id}`}>{onboarded && plan.id === 'starter' ? 'Open workspace' : plan.cta}</Link>
                <div className="pr-list">
                  <p>{plan.lead}</p>
                  <ul>{plan.items.map((item) => <li key={item}><Icon name="check" size={15} />{item}</li>)}</ul>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section-tight" aria-labelledby="changes-title">
        <SectionHead id="changes-title" title={<>What changes <em>when you move to Pro.</em></>} sub="Everything you’ve made comes with you, exactly as it is. These are the limits that open up." />
        <Changes />
      </section>

      <section className="section section-tight" aria-labelledby="pricing-faq-title">
        <SectionHead id="pricing-faq-title" title={<>Before you <em>decide.</em></>} />
        <Faq items={faq} />
      </section>

      <Closing id="pricing-closing" title={<>Start with one project. <em>Let Svaa hold the rest.</em></>} sub="Set up your workspace in about 90 seconds." secondary="none" />
    </>
  );
}
