import { AnimatePresence, motion } from 'motion/react';
import { RadioGroup } from 'radix-ui';
import { useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { MotionToggle } from '../components/MotionToggle';
import { Preview } from '../components/Preview';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { LogoMark, Thread } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { rankedStyle } from '../lib/scoring';
import { archetypes, questions } from '../lib/seed';
import { useStore } from '../lib/store';
import { workStyles } from '../lib/workStyles';

export function Setup() {
  const level = useMotionLevel();
  const navigate = useNavigate();
  const { index, answers, result } = useStore((s) => s.quiz);
  const projects = useStore((s) => s.projects);
  const { setQuiz, setMode, finishOnboarding, notify } = useStore.getState();
  const direction = useRef(1);
  // Focus the new heading after a step change, but not on first load.
  const moved = useRef(false);
  const heading = useCallback((node: HTMLHeadingElement | null) => {
    if (node && moved.current) node.focus({ preventScroll: true });
  }, []);

  useEffect(() => { document.title = 'Work style setup · Svaa'; }, []);

  const [prompt, options, styles] = questions[index];
  const selected = answers[index];
  const answered = answers.some((a) => a !== undefined);
  const tentative = result ?? (answered ? rankedStyle(answers) : null);
  const evidence = result
    ? answers.flatMap((choice, n) => (choice !== undefined && questions[n][2][choice] === result ? [questions[n][1][choice]] : [])).slice(0, 2)
    : [];

  const go = (next: number) => {
    direction.current = next > index ? 1 : -1;
    moved.current = true;
    setQuiz({ index: next });
  };
  const advance = () => {
    if (selected === undefined) return;
    moved.current = true;
    if (index < questions.length - 1) go(index + 1);
    else setQuiz({ result: rankedStyle(answers) });
  };
  const choose = (choice: number) => {
    const next = [...answers];
    next[index] = choice;
    setQuiz({ answers: next });
  };
  const finish = () => {
    if (!result) return;
    setMode(result);
    finishOnboarding();
    notify('Your workspace is ready. Start with one thought or one project.');
    navigate('/home');
  };

  const slide = level === 'full' ? 70 : 0;
  const duration = level === 'off' ? 0 : level === 'calm' ? 0.12 : 0.24;

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 pb-16 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <Link to="/" className="brand" aria-label="Svaa, landing page"><LogoMark /> Svaa</Link>
        <span className="ml-auto flex items-center gap-2"><MotionToggle /><ThemeSwitch /></span>
        <Link to="/home" className="btn" onClick={() => { setQuiz({ result: null }); finishOnboarding(); }}>Skip to workspace →</Link>
      </header>

      <main className="grid items-start gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0">
          <AnimatePresence mode="wait" custom={direction.current} initial={false}>
            {result ? (
              <motion.section key="result" aria-labelledby="result-title"
                initial={level === 'off' ? false : { opacity: 0, scale: level === 'full' ? 0.9 : 1 }}
                animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration * 2 }}
                className="card card-glow relative overflow-hidden p-6 md:p-10">
                {level === 'full' && <><span className="burst" aria-hidden="true" /><span className="burst burst-late" aria-hidden="true" /></>}
                <p className="eyebrow m-0">Your work style</p>
                <h1 id="result-title" ref={heading} tabIndex={-1} className="aurora-text mt-3 mb-3 outline-none">{archetypes[result].name}</h1>
                <p className="text-lg">{workStyles[result].detail}</p>
                {evidence.length ? (
                  <>
                    <h2 className="mt-8 mb-3">What you told us</h2>
                    {evidence.map((text, i) => (
                      <motion.blockquote key={text} className="m-0 mb-2 border-l-2 border-accent pl-4"
                        initial={level === 'full' ? { opacity: 0, x: -30 } : false} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.35 + i * 0.18 }}>“{text}”</motion.blockquote>
                    ))}
                  </>
                ) : <p className="text-muted">Your answers span several styles. We suggest starting with a simple capture space.</p>}
                <Thread className="mt-6" stages={['Answers', 'Work style', 'Your Home']} current={1} />
                <div className="mt-8 flex flex-wrap gap-3">
                  <button className="btn btn-primary" onClick={finish}>Open my dashboard →</button>
                  <button className="btn" onClick={() => { moved.current = true; setQuiz({ result: null, index: 0 }); }}>Review my answers</button>
                </div>
              </motion.section>
            ) : (
              <motion.section key={index} custom={direction.current} aria-labelledby="question-title"
                initial={level === 'off' ? false : { opacity: 0, x: slide * direction.current }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -slide * direction.current }}
                transition={{ duration }}>
                <p className="eyebrow m-0 flex justify-between gap-3"><span>Work style setup</span><span>Question {index + 1} of {questions.length}</span></p>
                <progress className="bar mt-3 w-full" max={questions.length} value={index + 1} aria-label="Question progress" />
                <h1 id="question-title" ref={heading} tabIndex={-1} className="mt-6 mb-6 outline-none">{prompt}</h1>
                <RadioGroup.Root className="grid gap-3" aria-labelledby="question-title"
                  value={selected === undefined ? '' : String(selected)} onValueChange={(v) => choose(Number(v))}>
                  {options.map((answer, n) => (
                    <motion.div key={answer} className="grid"
                      initial={level === 'full' ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06 * n }}>
                      <RadioGroup.Item value={String(n)} className="answer" data-style={styles[n]}>
                        <span className="answer-key" aria-hidden="true">{'ABCD'[n]}</span>
                        <span>{answer}</span>
                      </RadioGroup.Item>
                    </motion.div>
                  ))}
                </RadioGroup.Root>
                <div className="mt-6 flex justify-between gap-3">
                  <button className="btn" onClick={() => go(index - 1)} disabled={index === 0}>← Back</button>
                  <button className="btn btn-primary" onClick={advance} disabled={selected === undefined}>
                    {index === questions.length - 1 ? 'See my result →' : 'Continue →'}
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        <aside className="card p-6 lg:sticky lg:top-6" aria-label="Dashboard preview">
          <p className="mt-0 mb-5 text-sm font-bold text-muted">{result ? 'Your dashboard preview' : 'Live dashboard preview'}</p>
          <motion.div key={tentative ?? 'standard'} layout={level === 'full'}
            initial={level === 'off' ? false : { opacity: 0, rotateX: level === 'full' ? -35 : 0, y: level === 'full' ? 18 : 0 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: duration * 1.5 }}>
            {tentative ? <Preview style={tentative} /> : (
              <>
                <p className="eyebrow mt-0">Standard home</p>
                <h2 className="mt-0">Project notebooks</h2>
                <ul className="m-0 grid list-none gap-2 p-0">{projects.slice(0, 3).map((p) => <li key={p.id} className="border-b border-line pb-2">{p.title}</li>)}</ul>
              </>
            )}
          </motion.div>
          <p className="mb-0 text-sm text-muted" aria-live="polite">
            {tentative ? workStyles[tentative].detail : 'Choose an answer to see which part of your workspace moves forward.'}
          </p>
        </aside>
      </main>
    </div>
  );
}
