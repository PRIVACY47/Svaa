import { AnimatePresence, motion } from 'motion/react';
import { RadioGroup } from 'radix-ui';
import { useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { StyleSketch } from '../components/StyleSketch';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { LogoMark } from '../components/Thread';
import { useMotionLevel } from '../lib/appearance';
import { rankedStyle } from '../lib/scoring';
import { archetypes, questions } from '../lib/seed';
import { useStore } from '../lib/store';
import { workStyles } from '../lib/workStyles';

export function Setup() {
  const level = useMotionLevel();
  const navigate = useNavigate();
  const { index, answers, result } = useStore((s) => s.quiz);
  const { setQuiz, setMode, finishOnboarding, notify } = useStore.getState();
  const direction = useRef(1);
  // Focus the new heading after a step change, but not on first load.
  const moved = useRef(false);
  const heading = useCallback((node: HTMLHeadingElement | null) => {
    if (node && moved.current) node.focus({ preventScroll: true });
  }, []);

  useEffect(() => { document.title = 'Work style · Svaa'; }, []);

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
    notify('Your workspace is ready');
    navigate('/home');
  };

  const shift = level === 'full' ? 24 : 0;
  const duration = level === 'off' ? 0 : 0.22;
  const percent = result ? 100 : Math.round((index / questions.length) * 100);

  return (
    <div className="onboard">
      <div className="onboard-progress" aria-hidden="true"><span style={{ width: `${percent}%` }} /></div>
      <header className="onboard-top">
        <Link to="/" className="brand" aria-label="Svaa, landing page"><LogoMark /> <span className="brand-name">Svaa</span></Link>
        <span className="flex-1" />
        <ThemeSwitch />
        <Link to="/home" className="btn btn-ghost" onClick={() => { setQuiz({ result: null }); finishOnboarding(); }}>Skip for now</Link>
      </header>

      <div className="onboard-grid">
        <main className="onboard-main">
          <AnimatePresence mode="wait" custom={direction.current} initial={false}>
            {result ? (
              <motion.section key="result" aria-labelledby="result-title"
                initial={{ opacity: 0, y: shift / 2 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration * 1.5 }}>
                <p className="eyebrow">Your work style</p>
                <h1 id="result-title" ref={heading} tabIndex={-1} className="onboard-result outline-none">
                  {archetypes[result].name.split(' ')[0]} <em className="display-em">{archetypes[result].name.split(' ').slice(1).join(' ')}</em>
                </h1>
                <p className="mt-4 max-w-lg text-lg text-ink-2">{archetypes[result].line}</p>

                {evidence.length > 0 && (
                  <div className="mt-8">
                    <h2 className="eyebrow mb-3">What you told us</h2>
                    <div className="grid gap-2">
                      {evidence.map((text) => <blockquote key={text} className="quote">“{text}”</blockquote>)}
                    </div>
                  </div>
                )}
                <div className="mt-8">
                  <h2 className="eyebrow mb-3">So your workspace will</h2>
                  <ul className="grid gap-2 p-0">
                    {archetypes[result].defaults.map((d) => (
                      <li key={d} className="flex items-start gap-2.5 list-none"><span className="tick" aria-hidden="true"><Icon name="check" size={13} /></span>{d}</li>
                    ))}
                  </ul>
                  <p className="mt-4 text-sm text-muted">You can change this any time. It changes what comes first, never what you can use.</p>
                </div>
                <div className="mt-10 flex flex-wrap gap-2">
                  <button className="btn btn-primary btn-lg" onClick={finish}>Open my Home <Icon name="arrow" size={16} /></button>
                  <button className="btn btn-ghost btn-lg" onClick={() => { moved.current = true; setQuiz({ result: null, index: 0 }); }}>Review my answers</button>
                </div>
              </motion.section>
            ) : (
              <motion.section key={index} custom={direction.current} aria-labelledby="question-title"
                initial={{ opacity: 0, x: shift * direction.current }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -shift * direction.current }}
                transition={{ duration }}>
                <p className="eyebrow">Question {index + 1} of {questions.length}</p>
                <h1 id="question-title" ref={heading} tabIndex={-1} className="mt-3 mb-8 outline-none">{prompt}</h1>
                <RadioGroup.Root className="grid gap-2.5" aria-labelledby="question-title"
                  value={selected === undefined ? '' : String(selected)} onValueChange={(v) => choose(Number(v))}>
                  {options.map((answer, n) => (
                    <RadioGroup.Item key={answer} value={String(n)} className="answer" data-style={styles[n]}>
                      <span className="answer-key" aria-hidden="true">{'ABCD'[n]}</span>
                      <span>{answer}</span>
                    </RadioGroup.Item>
                  ))}
                </RadioGroup.Root>
                <div className="mt-8 flex items-center justify-between gap-3">
                  <button className="btn btn-ghost" onClick={() => go(index - 1)} disabled={index === 0}><Icon name="arrowLeft" size={16} /> Back</button>
                  <button className="btn btn-primary btn-lg" onClick={advance} disabled={selected === undefined}>
                    {index === questions.length - 1 ? 'See my work style' : 'Continue'} <Icon name="arrow" size={16} />
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        <aside className="onboard-aside" aria-label="Home preview">
          <div className="onboard-preview">
            <p className="eyebrow">{result ? 'Your Home' : 'Your Home is taking shape'}</p>
            <StyleSketch style={tentative} label={tentative ? `Home layout for a ${archetypes[tentative].name}` : 'A standard Home layout'} />
            <div aria-live="polite">
              <p className="mt-5 font-medium">{tentative ? workStyles[tentative].moves : 'A calm, standard Home'}</p>
              <p className="mt-1 text-sm text-muted">{tentative ? workStyles[tentative].detail : 'Answer a question and watch what moves forward for you.'}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
