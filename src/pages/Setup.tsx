import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Defaults } from '../components/Defaults';
import { Icon } from '../components/Icon';
import { Menu } from '../components/Parts';
import { LogoMark } from '../components/Thread';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { rankedStyle, secondStyle } from '../lib/scoring';
import { archetypes, questions, styleIds } from '../lib/seed';
import { sampleWork, useStore } from '../lib/store';
import { workStyles } from '../lib/workStyles';
import type { WorkStyle } from '../lib/types';
import '../styles/app.css';
import '../styles/setup.css';

/** Ten quick questions, and a desk that suits the answers. */
export function Setup() {
  const navigate = useNavigate();
  const { quiz, me, style, onboarded, example, projects } = useStore();
  const { set, setQuiz, clearDesk, load } = useStore.getState();
  const [at, setAt] = useState<'hello' | 'quiz' | 'result'>(quiz.answers.length && !quiz.result ? 'quiz' : 'hello');
  const again = onboarded && projects.length > 0;
  useEffect(() => { document.title = 'Set up · Svaa'; }, []);

  const answer = (choice: number) => {
    const answers = [...quiz.answers];
    answers[quiz.index] = choice;
    if (quiz.index < questions.length - 1) { setQuiz({ answers, index: quiz.index + 1 }); return; }
    const result = rankedStyle(answers);
    setQuiz({ answers, result });
    set({ style: result });
    setAt('result');
  };
  useEffect(() => {
    if (at !== 'quiz') return;
    const keys = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= 4 && !e.ctrlKey && !e.metaKey) answer(n - 1); };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  });
  const skip = () => { set({ style: onboarded ? style : 'organizer' }); setAt('result'); };
  const leave = (how: 'empty' | 'example' | 'keep') => {
    if (how === 'empty') clearDesk(style);
    if (how === 'example') { load(sampleWork(), true); if (!me.name) set({ me: { name: 'Samira Khan', role: 'Founder, Openslot and Mossgate' } }); }
    else if (me.name === 'Samira Khan' && how === 'empty' && example) set({ me: { name: '', role: '' } });
    set({ onboarded: true });
    setQuiz({ index: 0 });
    navigate('/home');
  };
  const [question, choices] = questions[quiz.index];
  const second = quiz.answers.length === questions.length ? secondStyle(quiz.answers, style) : null;

  return (
    <div className="setup" data-at={at}>
      <header><Link to="/" className="brand" aria-label="Svaa, landing page"><LogoMark /> <span className="brand-name">Svaa</span></Link>
        {at === 'quiz' && <div className="setup-line" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={quiz.index + 1}><i style={{ width: `${((quiz.index + 1) / questions.length) * 100}%` }} /></div>}
        <ThemeSwitch /></header>
      <main>
        {at === 'hello' && (
          <form className="setup-hello" onSubmit={(e) => { e.preventDefault(); setQuiz({ index: 0, answers: [], result: null }); setAt('quiz'); }}>
            <h1>{again ? 'Let’s look at how you work.' : 'What should Svaa call you?'}</h1>
            {!again && <input autoFocus aria-label="Your name" placeholder="Your name" autoComplete="name" value={example ? '' : me.name} onChange={(e) => { if (example) useStore.setState({ example: false }); set({ me: { ...me, name: e.target.value } }); }} />}
            <p>Ten quick questions set up your workspace. There are no wrong answers, and you can change everything later.</p>
            <div className="setup-do"><button type="submit" className="btn btn-primary btn-lg">Start <Icon name="arrow" size={16} /></button><button type="button" className="btn btn-ghost btn-lg" onClick={again ? () => navigate('/settings') : skip}>{again ? 'Not now' : 'Skip the questions'}</button></div>
          </form>
        )}
        {at === 'quiz' && (
          <section className="setup-ask" key={quiz.index} aria-labelledby="question">
            <p>{quiz.index + 1} of {questions.length}</p>
            <h1 id="question">{question}</h1>
            <ol>{choices.map((c, i) => <li key={c}><button type="button" aria-pressed={quiz.answers[quiz.index] === i} onClick={() => answer(i)}>{c}<kbd aria-hidden="true">{i + 1}</kbd></button></li>)}</ol>
            <button type="button" className="btn btn-ghost" onClick={() => (quiz.index ? setQuiz({ index: quiz.index - 1 }) : setAt('hello'))}><Icon name="arrowLeft" size={15} /> Back</button>
          </section>
        )}
        {at === 'result' && (
          <section className="setup-result" aria-labelledby="result">
            <div>
              <p>{quiz.result ? 'You sound like a' : 'We’ll start you as a'}</p>
              <h1 id="result">{archetypes[style].name}</h1>
              <p className="setup-pitch">{archetypes[style].line}{second && ` There’s some ${archetypes[second].name} in you too.`}</p>
              <Menu label="That’s not me, choose another style" className="btn" align="start" rows={styleIds.map((id: WorkStyle) => ({ label: archetypes[id].name, icon: workStyles[id].icon, checked: id === style, onSelect: () => set({ style: id }) }))}>That’s not me <Icon name="chevronDown" size={14} /></Menu>
            </div>
            <div className="setup-made">
              <h2>What’s ready for you</h2>
              <div className="setup-home"><Icon name={workStyles[style].icon} size={20} /><p><strong>{workStyles[style].moves}</strong>{workStyles[style].detail}</p></div>
              <Defaults short />
            </div>
            <div className="setup-do">
              {again ? <button type="button" className="btn btn-primary btn-lg" onClick={() => leave('keep')}>Go to my workspace <Icon name="arrow" size={16} /></button>
                : <><button type="button" className="btn btn-primary btn-lg" onClick={() => leave('empty')}>Start with an empty desk <Icon name="arrow" size={16} /></button><button type="button" className="btn btn-lg" onClick={() => leave('example')}>Look around an example first</button></>}
              {!again && <p>Your work is saved in this browser only. You can save a copy of it in Settings.</p>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
