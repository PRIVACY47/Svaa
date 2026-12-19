import { motion } from 'motion/react';
import { RadioGroup } from 'radix-ui';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { StyleSketch } from '../components/StyleSketch';
import { useMotionLevel } from '../lib/appearance';
import { entrance } from '../lib/entrance';
import { archetypes } from '../lib/seed';
import { useStore } from '../lib/store';
import type { WorkStyle } from '../lib/types';
import { workStyles } from '../lib/workStyles';

export function Modes() {
  const mode = useStore((s) => s.mode);
  const { setMode, restartQuiz, finishOnboarding } = useStore.getState();
  const level = useMotionLevel();
  const navigate = useNavigate();
  useEffect(() => { document.title = 'Work style · Svaa'; }, []);

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Work style</p>
          <h1>How Home greets you</h1>
          <p className="sub">Each style rearranges Home around the way you return to work. Switch whenever your season changes.</p>
        </div>
        <button className="btn" onClick={() => { restartQuiz(); navigate('/setup'); }}><Icon name="refresh" size={15} /> Retake the ten questions</button>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <RadioGroup.Root className="grid gap-2" aria-label="Work style" value={mode} onValueChange={(v) => setMode(v as WorkStyle)}>
          {(Object.keys(workStyles) as WorkStyle[]).map((key, i) => (
            <motion.div key={key} className="grid" {...entrance(level, i)}>
              <RadioGroup.Item value={key} className="answer style-option">
                <span className="answer-key" aria-hidden="true"><Icon name={workStyles[key].icon} size={16} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{archetypes[key].name}</span>
                  <span className="block text-sm font-normal text-muted">{workStyles[key].moves}</span>
                </span>
                {mode === key && <Icon name="check" size={16} />}
              </RadioGroup.Item>
            </motion.div>
          ))}
        </RadioGroup.Root>
        <section className="card p-6 lg:sticky lg:top-6" aria-live="polite">
          <StyleSketch style={mode} label={`A sketch of Home for ${archetypes[mode].name}`} />
          <motion.div key={mode} {...entrance(level)}>
            <h2 className="display mt-6 text-3xl font-normal">{archetypes[mode].name}</h2>
            <p className="mt-2 text-muted">{workStyles[mode].detail}</p>
          </motion.div>
          <Link to="/home" className="btn btn-primary mt-6" onClick={finishOnboarding}>See my Home <Icon name="arrow" size={15} /></Link>
        </section>
      </div>
    </>
  );
}
