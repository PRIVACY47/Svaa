import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { MotionToggle } from '../components/MotionToggle';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { LogoMark, Thread } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { usePointerEffects } from '../lib/pointerFx';
import { useStore } from '../lib/store';

gsap.registerPlugin(ScrollTrigger);

/** Shown when the 3D scene is not: motion off or calm, or no WebGL. */
function StillNetwork() {
  const points = Array.from({ length: 36 }, (_, i) => [(i * 137) % 1000, (i * 263) % 560]);
  return (
    <svg className="still-network" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {points.map(([x, y], i) => {
        const [nx, ny] = points[(i + 7) % points.length];
        return <line key={`l${i}`} x1={x} y1={y} x2={nx} y2={ny} stroke="var(--a2)" strokeWidth=".6" opacity=".35" />;
      })}
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill={`var(--a${(i % 4) + 1})`} />)}
    </svg>
  );
}

function Chapter({ kicker, title, children, level }: { kicker: string; title: string; children: ReactNode; level: string }) {
  return (
    <section className="chapter">
      <motion.div className="chapter-copy"
        initial={level === 'full' ? { opacity: 0, y: 60, rotateX: 14 } : false}
        whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.2, 0.75, 0.2, 1] }} style={{ transformPerspective: 900 }}>
        <p className="eyebrow m-0">{kicker}</p>
        <h2>{title}</h2>
        {children}
      </motion.div>
    </section>
  );
}

export function Landing() {
  const level = useMotionLevel();
  const onboarded = useStore((s) => s.onboarded);
  const story = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const threeD = level === 'full' && !failed;
  usePointerEffects(level);

  useEffect(() => { document.title = 'Svaa · Start messy. Keep the thread.'; }, []);

  useEffect(() => {
    if (!threeD) return;
    let scene: { setProgress(v: number): void; dispose(): void } | undefined;
    let trigger: ScrollTrigger | undefined;
    let cancelled = false;
    // Three.js is only downloaded when the scene is really shown, and only once
    // the page is readable and the browser has a quiet moment.
    const whenIdle = () => new Promise<void>((resolve) => {
      const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => resolve(), { timeout: 2000 }) : setTimeout(resolve, 300));
      if (document.readyState === 'complete') idle();
      else addEventListener('load', idle, { once: true });
    });
    whenIdle()
      .then(() => import('../three/network'))
      .then(({ createNetwork }) => {
        if (cancelled || !host.current) return;
        scene = createNetwork(host.current, { animate: true, onError: () => setFailed(true) });
        trigger = ScrollTrigger.create({
          trigger: story.current, start: 'top top', end: 'bottom bottom',
          onUpdate: (self) => scene!.setProgress(self.progress * 4),
        });
        scene.setProgress(trigger.progress * 4);
      })
      .catch(() => setFailed(true));
    return () => { cancelled = true; trigger?.kill(); scene?.dispose(); };
  }, [threeD]);

  const start = onboarded
    ? <Link to="/home" className="btn btn-primary">Continue where you left off →</Link>
    : <Link to="/setup" className="btn btn-primary">Find your work style →</Link>;

  const word = (text: string, i: number, className = '') => (
    <motion.span key={text} className={`word ${className}`}
      initial={level === 'full' ? { opacity: 0, y: '0.6em', rotateX: -70, filter: 'blur(10px)' } : false}
      animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
      transition={{ delay: 0.2 + i * 0.14, duration: 0.8, ease: [0.2, 0.75, 0.2, 1] }}>{text}</motion.span>
  );

  return (
    <div className="landing">
      <button type="button" className="btn btn-primary skip-link" onClick={() => document.getElementById('story')?.focus()}>Skip to content</button>
      {threeD ? <div ref={host} className="stage-3d" aria-hidden="true" /> : <StillNetwork />}

      <header className="landing-bar">
        <span className="brand mr-auto"><LogoMark /> Svaa</span>
        <MotionToggle />
        <ThemeSwitch />
        <Link to={onboarded ? '/home' : '/setup'} className="btn" onClick={() => useStore.getState().finishOnboarding()}>
          {onboarded ? 'Open workspace' : 'Get started'}
        </Link>
      </header>

      <main id="story" ref={story} tabIndex={-1} className="outline-none">
        <section className="chapter hero">
          <div className="hero-copy">
            <p className="eyebrow m-0">A workspace for non-linear work</p>
            <h1>{word('Start', 0)} {word('messy.', 1)} {word('Keep', 2, 'aurora-text')} {word('the', 3, 'aurora-text')} {word('thread.', 4, 'aurora-text')}</h1>
            <p className="mt-0 mb-6 max-w-xl text-lg">Capture the scattered thoughts. Watch them become a project you can return to.</p>
            <div className="flex flex-wrap justify-center gap-3">
              {start}
              <Link to="/home" className="btn" onClick={() => useStore.getState().finishOnboarding()}>Skip to workspace</Link>
            </div>
            <p className="mt-6 mb-0 text-sm text-muted">Scroll to watch an idea grow ↓</p>
          </div>
        </section>

        <Chapter level={level} kicker="01 · Connect" title="Scattered thoughts find each other">
          <p className="m-0 text-lg">A voice note, a link, half a sentence. Nothing needs a folder first. Related pieces begin to connect.</p>
        </Chapter>
        <Chapter level={level} kicker="02 · Shape" title="A project takes shape">
          <p className="mt-0 text-lg">The network settles into phases you can edit, reorder and rename, each with one clear next step.</p>
          <Thread stages={['Collect', 'Choose angle', 'Draft', 'Publish']} current={1} />
        </Chapter>
        <Chapter level={level} kicker="03 · Notice" title="A copilot points to the connection">
          <p className="mt-0 text-lg">Ask what was decided, where a file lives, or what to do next.</p>
          <blockquote className="mx-0 my-3 border-l-2 border-accent pl-4">“Your thought about returning to work may frame the case study story.”</blockquote>
          <p className="mb-0 text-sm text-muted">The assistant in this demo is simulated.</p>
        </Chapter>

        <section className="chapter finale">
          <div className="chapter-copy text-center">
            <p className="eyebrow m-0">04 · Return</p>
            <h2>Your work is <span className="aurora-text">still here</span></h2>
            <p className="mt-0 mb-5 text-lg">Home adapts to how you think, and puts your place first.</p>
            {start}
          </div>
          <ul className="workspace-mock list-none p-0" aria-label="Examples of what a workspace holds">
            {[['Next step', 'Choose the lead case study', 'Aster Studio · Shape'], ['Idea thread', 'The return gap', 'Linked to Fieldnotes'], ['Progress', 'Storyboard the walkthrough', 'Svaa beta · 40%']].map(([kind, title, meta]) => (
              <li key={kind} className="card card-glow float-card" data-tilt="">
                <p className="eyebrow m-0">{kind}</p>
                <h3 className="my-2">{title}</h3>
                <p className="m-0 text-sm text-muted">{meta}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
