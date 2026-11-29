import { motion } from 'motion/react';
import { RadioGroup } from 'radix-ui';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { Preview } from '../components/Preview';
import { useMotionLevel } from '../lib/appearance';
import { entrance } from '../lib/entrance';
import { archetypes } from '../lib/seed';
import { useStore } from '../lib/store';
import type { WorkStyle } from '../lib/types';
import { workStyles } from '../lib/workStyles';

export function Modes() {
  const mode = useStore((s) => s.mode);
  const { setMode, restartQuiz } = useStore.getState();
  const level = useMotionLevel();
  const navigate = useNavigate();

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0">Your cognitive <span className="aurora-text">blueprint</span></h1>
        <button className="btn" onClick={() => { restartQuiz(); navigate('/setup'); }}>Take the work style setup</button>
      </div>
      <p className="mt-0 mb-8 text-muted">Choose what greets you when you open Home.</p>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_1.4fr]">
        <RadioGroup.Root className="grid gap-3" aria-label="Work style" value={mode} onValueChange={(v) => setMode(v as WorkStyle)}>
          {(Object.keys(workStyles) as WorkStyle[]).map((key, i) => (
            <motion.div key={key} className="grid" {...entrance(level, 'lightning', i)}>
              <RadioGroup.Item value={key} className="answer">
                <span className="answer-key" aria-hidden="true"><Icon name={workStyles[key].icon} /></span>
                <span className="flex-1">{archetypes[key].name}</span>
                {mode === key && <Icon name="check" />}
              </RadioGroup.Item>
            </motion.div>
          ))}
        </RadioGroup.Root>
        <section className="card card-glow p-6 md:p-8" aria-live="polite">
          <motion.div key={mode} {...entrance(level, mode)}>
            <p className="eyebrow m-0">Active mode</p>
            <h2 className="mt-3 mb-2 text-3xl">{archetypes[mode].name}</h2>
            <p className="text-muted">{workStyles[mode].detail}</p>
            <div className="my-6 border-y border-line py-6"><Preview style={mode} /></div>
          </motion.div>
          <Link to="/home" className="btn btn-primary" onClick={() => useStore.getState().finishOnboarding()}>See my Home →</Link>
        </section>
      </div>
    </>
  );
}
