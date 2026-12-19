import { RadioGroup } from 'radix-ui';
import { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { useAppearance } from '../lib/appearance';
import { useStore, type Motion, type Theme } from '../lib/store';

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="pref-row">
      <div className="min-w-0">
        <h2>{label}</h2>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <RadioGroup.Root className="tabs" aria-label={label} value={value} onValueChange={(next) => onChange(next as T)}>
      {options.map(([key, text]) => <RadioGroup.Item key={key} value={key}>{text}</RadioGroup.Item>)}
    </RadioGroup.Root>
  );
}

export function Preferences() {
  const { theme, motion } = useAppearance();
  const { setTheme, setMotion, resetDemo, notify, setCanvasGrid } = useStore.getState();
  const [confirming, setConfirming] = useState(false);
  const grid = useStore((s) => s.canvasGrid);
  useEffect(() => { document.title = 'Preferences · Svaa'; }, []);

  return (
    <div className="page-narrow mx-auto">
      <header className="page-head">
        <div>
          <h1>Preferences</h1>
          <p className="sub">Saved in this browser.</p>
        </div>
      </header>
      <section className="card px-6">
        <Row label="Theme" hint="Light for daytime, dark for late evenings.">
          <Choice<Theme> label="Theme" value={theme} onChange={setTheme} options={[['light', 'Light'], ['dark', 'Dark']]} />
        </Row>
        <Row label="Motion" hint="Gentle movement, short fades, or none at all.">
          <Choice<Motion> label="Motion" value={motion} onChange={setMotion} options={[['full', 'Gentle'], ['calm', 'Fades'], ['off', 'None']]} />
        </Row>
        <Row label="Canvas dots" hint="A faint dotted guide behind your cards.">
          <Choice<'on' | 'off'> label="Canvas dots" value={grid ? 'on' : 'off'} onChange={(v) => setCanvasGrid(v === 'on')} options={[['on', 'Shown'], ['off', 'Hidden']]} />
        </Row>
        <Row label="Reset the demo" hint="Bring back the sample projects and ideas.">
          <button className="btn" onClick={() => setConfirming(true)}>Reset…</button>
        </Row>
      </section>
      <Modal open={confirming} onClose={() => setConfirming(false)} title="Reset the demo?" description="Your projects, ideas and notes in this browser will be replaced by the samples. This cannot be undone.">
        <div className="mt-2 flex justify-end gap-2">
          <button className="btn" onClick={() => setConfirming(false)}>Keep my work</button>
          <button className="btn btn-primary" onClick={() => { resetDemo(); notify('Sample workspace restored'); setConfirming(false); }}>Reset</button>
        </div>
      </Modal>
    </div>
  );
}
