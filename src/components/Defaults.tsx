import { shapeById, styleShapes } from '../lib/plan';
import { useDefaults, useStore } from '../lib/store';
import { ideaTags, type Defaults as Values, type View } from '../lib/workStyles';
import { Toggle } from './Parts';

const names: [View, string][] = [['canvas', 'The canvas'], ['map', 'The map'], ['steps', 'The steps'], ['document', 'The document']];

/** Everything a work style sets up. Change any of it, and your choice stays. */
export function Defaults({ short = false }: { short?: boolean }) {
  const now = useDefaults();
  const own = useStore((s) => s.own);
  const set = (change: Partial<Values>) => useStore.getState().set({ own: { ...own, ...change } });
  return (
    <div className="defaults">
      <label className="toggle"><span>Projects open to</span><select className="place" value={now.view} onChange={(e) => set({ view: e.target.value as View })}>{names.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      {!short && <label className="toggle"><span>New projects are shaped like<span className="hint">When your notes don’t suggest something better</span></span><select className="place" value={now.shape} onChange={(e) => set({ shape: e.target.value })}>{Object.values(styleShapes).map((s) => <option key={s.id} value={s.id}>{shapeById(s.id)!.name}</option>)}</select></label>}
      {!short && <label className="toggle"><span>New ideas start as</span><select className="place" value={now.tag} onChange={(e) => set({ tag: e.target.value })}>{ideaTags.map((t) => <option key={t}>{t}</option>)}</select></label>}
      <Toggle label="Hide everything else while a project is open" on={now.focus} onChange={(focus) => set({ focus })} />
      <Toggle label="Mention a project that has gone quiet" on={now.nudge} onChange={(nudge) => set({ nudge })} />
      <Toggle label="Ask for a note to myself when I leave a project" on={now.note} onChange={(note) => set({ note })} />
      <Toggle label="A bigger place to write, on every screen" on={now.bigBar} onChange={(bigBar) => set({ bigBar })} />
    </div>
  );
}
