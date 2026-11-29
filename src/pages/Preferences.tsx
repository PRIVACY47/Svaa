import { RadioGroup } from 'radix-ui';
import { useState } from 'react';
import { Modal } from '../components/Modal';
import { useAppearance } from '../lib/appearance';
import { useStore, type Motion, type Theme } from '../lib/store';

function Choice<T extends string>({ label, hint, value, options, onChange }: {
  label: string; hint: string; value: T; options: [T, string][]; onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
      <div>
        <h2 className="m-0 text-xl">{label}</h2>
        <p className="m-0 text-sm text-muted">{hint}</p>
      </div>
      <RadioGroup.Root className="segmented" aria-label={label} value={value} onValueChange={(next) => onChange(next as T)}>
        {options.map(([key, text]) => (
          <RadioGroup.Item key={key} value={key} data-state={value === key ? 'on' : 'off'}>{text}</RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}

export function Preferences() {
  const { theme, motion } = useAppearance();
  const { setTheme, setMotion, resetDemo, notify } = useStore.getState();
  const [confirming, setConfirming] = useState(false);
  const grid = useStore((s) => s.canvasGrid);
  const { setCanvasGrid } = useStore.getState();

  return (
    <>
      <h1 className="mt-0 mb-6">Preferences</h1>
      <section className="card px-6">
        <Choice<Theme> label="Colour theme" hint="Saved in this browser." value={theme} onChange={setTheme}
          options={[['light', 'Light'], ['dark', 'Dark']]} />
        <Choice<Motion> label="Motion" hint="Full choreography, short fades, or none." value={motion} onChange={setMotion}
          options={[['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']]} />
        <Choice<'on' | 'off'> label="Canvas grid" hint="A spatial guide behind your cards." value={grid ? 'on' : 'off'}
          onChange={(v) => setCanvasGrid(v === 'on')} options={[['on', 'Shown'], ['off', 'Hidden']]} />
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <h2 className="m-0 text-xl">Reset demo</h2>
            <p className="m-0 text-sm text-muted">Restore the sample projects and ideas.</p>
          </div>
          <button className="btn" onClick={() => setConfirming(true)}>Reset demo</button>
        </div>
      </section>
      <Modal open={confirming} onClose={() => setConfirming(false)} title="Reset the demo?" description="Your saved projects and ideas will be replaced by the samples.">
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn" onClick={() => setConfirming(false)}>Keep my work</button>
          <button className="btn btn-primary" onClick={() => { resetDemo(); notify('Sample workspace restored'); setConfirming(false); }}>Reset</button>
        </div>
      </Modal>
    </>
  );
}
