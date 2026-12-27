import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { useStore } from '../lib/store';

/** Where every link into the app goes: setup for someone new, their workspace for everyone else. */
export const appDoor = (onboarded: boolean) => (onboarded ? '/home' : '/setup');

/** Accounts and paid plans aren't open yet, so Log in and the paid plans lead here. */
export const soon = '/coming-soon';

export const ease = [0.2, 0.7, 0.2, 1] as const;

export function usePageTitle(title: string) {
  useEffect(() => { document.title = title; }, [title]);
}

/**
 * Fades a block in as it reaches the screen. Anything already scrolled past is shown too, so a
 * jump to the end, a search or a link never leaves content hidden above.
 */
export function Reveal({ children, className = '', delay = 0, rise = true, as = 'div' }: { children: ReactNode; className?: string; delay?: number; rise?: boolean; as?: 'div' | 'li' | 'article' }) {
  const level = useMotionLevel();
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (shown) return;
    const check = () => { if (ref.current && ref.current.getBoundingClientRect().top < innerHeight * 0.92) setShown(true); };
    check();
    addEventListener('scroll', check, { passive: true, capture: true });
    addEventListener('resize', check);
    return () => { removeEventListener('scroll', check, { capture: true }); removeEventListener('resize', check); };
  }, [shown]);
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag ref={ref} className={className}
      initial={level === 'off' ? false : { opacity: 0, y: rise && level === 'full' ? 18 : 0 }}
      animate={shown || level === 'off' ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: level === 'full' ? 0.8 : 0.25, delay, ease }}>
      {children}
    </Tag>
  );
}

/** True from the moment enough of the element has been on screen, for scenes that play once. */
export function useSeen<T extends Element>(share = 0.35) {
  const level = useMotionLevel();
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const look = new IntersectionObserver(([e]) => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) setSeen(true); }, { threshold: share });
    look.observe(ref.current);
    return () => look.disconnect();
  }, [seen, share]);
  return [ref, seen || level === 'off'] as const;
}

/** A small label above a title. The dot is the thread's colour. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="s-eyebrow"><span className="mark" aria-hidden="true" />{children}</p>;
}

/** Title and one line of context, centred over a section, with a small label above if it needs one. */
export function SectionHead({ id, eyebrow, title, sub, align = 'center' }: { id: string; eyebrow?: string; title: ReactNode; sub?: ReactNode; align?: 'center' | 'start' }) {
  return (
    <Reveal className={`s-head s-head-${align}`} rise={false}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="section-title">{title}</h2>
      {sub && <p className="s-sub">{sub}</p>}
    </Reveal>
  );
}

/** The top of every page except Home: what this page is, in one title and, where it helps, one sentence. */
export function PageHead({ eyebrow, title, sub, children }: { eyebrow: string; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <Reveal rise={false}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
        {children}
      </Reveal>
    </header>
  );
}

/** Scrolls to a section of the page, instantly when motion is off. */
export function scrollToSection(id: string, level: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: level === 'off' ? 'auto' : 'smooth', block: 'start' });
}

/**
 * The way in: start free, or go back to your workspace once you have one. The second button
 * shows how it works on Home, compares plans elsewhere, or is left out.
 */
export function StartActions({ secondary = 'pricing' }: { secondary?: 'pricing' | 'tour' | 'none' }) {
  const onboarded = useStore((s) => s.onboarded);
  const level = useMotionLevel();
  return (
    <div className="hero-actions">
      <Link to={appDoor(onboarded)} className="btn btn-primary btn-lg">{onboarded ? 'Open Svaa' : 'Get started free'} <Icon name="arrow" size={16} /></Link>
      {secondary === 'tour' && <button type="button" className="btn btn-glass btn-lg" onClick={() => scrollToSection('tour', level)}>See how it works</button>}
      {secondary === 'pricing' && <Link to="/pricing" className="btn btn-glass btn-lg">Compare plans</Link>}
    </div>
  );
}

/** The last word on a page: one sentence, and the way in. */
export function Closing({ id, title, sub, secondary = 'pricing' }: { id: string; title: ReactNode; sub: ReactNode; secondary?: 'pricing' | 'tour' | 'none' }) {
  return (
    <section className="closing" aria-labelledby={id}>
      <Reveal className="closing-card glass">
        <h2 id={id} className="closing-title">{title}</h2>
        <p className="closing-sub">{sub}</p>
        <StartActions secondary={secondary} />
      </Reveal>
    </section>
  );
}

/** Questions that open in place. Native details elements, so they work without script. */
export function Faq({ items }: { items: [q: string, a: ReactNode][] }) {
  return (
    <div className="faq">
      {items.map(([q, a]) => (
        <details key={q} className="faq-item">
          <summary>{q}<Icon name="plus" size={16} /></summary>
          <div className="faq-a">{a}</div>
        </details>
      ))}
    </div>
  );
}
