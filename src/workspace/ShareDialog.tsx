import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Avatar, Toggle } from '../components/Parts';
import { pack } from '../lib/share';
import { useStore } from '../lib/store';
import { log } from '../lib/work';
import type { Member, Project } from '../lib/types';

/** A link for reading, and the people who belong to this project. */
export function ShareDialog({ project }: { project: Project }) {
  const people = useStore((s) => s.people);
  const me = useStore((s) => s.me);
  const { change, addPerson, notify } = useStore.getState();
  const [copy, setCopy] = useState(true);
  const [lock, setLock] = useState(false);
  const [password, setPassword] = useState('');
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const setPeople = (next: Member[], what?: string) => change(project.id, (p) => (what ? log({ ...p, people: next }, what) : { ...p, people: next }));
  const others = people.filter((p) => !project.people.some((m) => m.id === p.id));
  const make = async () => {
    const payload = await pack(project, people, { from: me.name || 'Someone', copy, ...(lock && password && { password }) });
    const url = `${location.origin}${location.pathname}#/shared/${payload}`;
    setLink(url);
    try { await navigator.clipboard.writeText(url); notify('Link copied'); } catch { /* the link is on screen to copy by hand */ }
    change(project.id, (p) => log(p, 'You made a link to share'));
  };
  const invite = () => {
    const clean = name.trim();
    if (!clean) return;
    const known = people.find((p) => p.name.toLowerCase() === clean.toLowerCase());
    const id = known?.id ?? addPerson({ name: clean, role: project.company });
    if (!project.people.some((m) => m.id === id)) setPeople([...project.people, { id, can: 'view' }], `You added ${clean}`);
    setName('');
  };
  return (
    <div className="share">
      <section aria-labelledby="share-link">
        <h3 id="share-link">A link for reading</h3>
        <p className="hint">Anyone with the link sees the canvas, steps and document as they are now. They can’t change yours, and your later changes don’t show.</p>
        <Toggle label="They can make their own copy" on={copy} onChange={(on) => { setCopy(on); setLink(''); }} />
        <Toggle label="Ask for a password" on={lock} onChange={(on) => { setLock(on); setLink(''); }} />
        {lock && <input className="field" aria-label="Password for this link" placeholder="Choose a password, and send it separately" value={password} autoComplete="off" onChange={(e) => { setPassword(e.target.value); setLink(''); }} />}
        {link ? <div className="share-made"><input className="field" readOnly aria-label="Your link" value={link} onFocus={(e) => e.target.select()} /><a className="btn" href={link} target="_blank" rel="noreferrer">Open it</a></div>
          : <button type="button" className="btn btn-primary" disabled={lock && !password.trim()} onClick={() => void make()}><Icon name="link2" size={16} /> Copy link</button>}
      </section>
      <section aria-labelledby="share-people">
        <h3 id="share-people">People on this project</h3>
        <ul>
          <li><Avatar name={me.name || 'You'} /><span><strong>{me.name || 'You'}</strong></span><span className="muted">Owner</span></li>
          {project.people.map((m) => {
            const p = people.find((x) => x.id === m.id);
            return p && (
              <li key={m.id}><Avatar name={p.name} /><span><strong>{p.name}</strong><small>{p.role}</small></span>
                <select className="place" aria-label={`What ${p.name} can do`} value={m.can} onChange={(e) => setPeople(project.people.map((x) => (x.id === m.id ? { ...x, can: e.target.value as Member['can'] } : x)))}><option value="view">Can view</option><option value="edit">Can edit</option></select>
                <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={`Remove ${p.name}`} onClick={() => setPeople(project.people.filter((x) => x.id !== m.id), `You removed ${p.name}`)}><Icon name="x" size={14} /></button></li>
            );
          })}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); invite(); }}><input className="field" list="share-names" aria-label="Add someone by name" placeholder="Add someone by name" value={name} onChange={(e) => setName(e.target.value)} /><datalist id="share-names">{others.map((p) => <option key={p.id} value={p.name} />)}</datalist><button type="submit" className="btn" disabled={!name.trim()}>Add</button></form>
        <p className="hint">Svaa can’t send emails yet, so send them the link yourself.</p>
      </section>
    </div>
  );
}
