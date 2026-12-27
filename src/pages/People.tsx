import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { Avatar, Menu } from '../components/Parts';
import { cardPath } from '../lib/ask';
import { firstName, words } from '../lib/sort';
import { useStore } from '../lib/store';
import { forDay, when } from '../lib/time';
import { openSteps } from '../lib/work';
import type { Card, Person, Project } from '../lib/types';
import '../styles/people.css';

type Owed = { card: Card; project: Project };
const Row = ({ card, project }: Owed) => <li><Link to={cardPath(project, card.id)}><i className={`dot hue-${project.hue}`} aria-hidden="true" /><span>{card.title}<small>{project.name}{card.by && `, ${forDay(card.by)}`}</small></span></Link></li>;

function PersonForm({ person, onDone }: { person?: Person; onDone: () => void }) {
  const [now, setNow] = useState({ name: person?.name ?? '', role: person?.role ?? '', email: person?.email ?? '' });
  const save = (e: FormEvent) => {
    e.preventDefault();
    const clean = { name: now.name.trim(), role: now.role.trim(), email: now.email.trim() || undefined };
    if (!clean.name) return;
    if (person) useStore.setState((s) => ({ people: s.people.map((p) => (p.id === person.id ? { ...p, ...clean } : p)) }));
    else useStore.getState().addPerson(clean);
    onDone();
  };
  const field = (key: keyof typeof now, label: string, type = 'text') => <label className="label">{label}<input className="field" type={type} required={key === 'name'} value={now[key]} onChange={(e) => setNow({ ...now, [key]: e.target.value })} /></label>;
  return <form className="form" onSubmit={save}>{field('name', 'Name')}{field('role', 'Who they are to you')}{field('email', 'Email, if you want it here', 'email')}<div className="form-end"><button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button><button type="submit" className="btn btn-primary">Save</button></div></form>;
}

/** Everyone you work with, and what is between you. */
export function People() {
  const { people, projects, calls } = useStore();
  const { mark, notify } = useStore.getState();
  const [editing, setEditing] = useState<Person | 'new' | null>(null);
  const open = projects.filter((p) => !p.parked).flatMap((project) => openSteps(project).map(({ card }) => ({ card, project })));
  const rows = people.map((person) => {
    const name = firstName(person.name).toLowerCase();
    return {
      person,
      theirs: open.filter(({ card }) => card.who === person.id),
      yours: open.filter(({ card }) => !card.who && words(card.title).includes(name)),
      call: calls.find((c) => firstName(c.other).toLowerCase() === name),
      on: projects.filter((p) => p.people.some((m) => m.id === person.id)),
    };
  }).sort((a, b) => b.theirs.length + b.yours.length - a.theirs.length - a.yours.length);
  const remove = (person: Person) => {
    const undo = mark();
    useStore.setState((s) => ({ people: s.people.filter((p) => p.id !== person.id), projects: s.projects.map((p) => ({ ...p, people: p.people.filter((m) => m.id !== person.id), phases: p.phases.map((f) => ({ ...f, cards: f.cards.map((c) => (c.who === person.id ? { ...c, who: undefined } : c)) })) })) }));
    notify(`${person.name} is removed. Their steps are yours now.`, undo);
  };
  return (
    <div className="people">
      <div className="page-title-row"><h1>People</h1><button type="button" className="btn" onClick={() => setEditing('new')}><Icon name="plus" size={16} /> Add someone</button></div>
      {!people.length && <div className="ideas-none"><h2>Nobody here yet.</h2><p>Add the people you work with, and give them steps of their own.</p></div>}
      <ul className="people-list">
        {rows.map(({ person, theirs, yours, call, on }) => (
          <li key={person.id}>
            <div className="person"><Avatar name={person.name} size={42} /><div><h2>{person.name}</h2><p>{person.role}</p>
              <p className="person-on">{on.map((p) => <Link key={p.id} to={`/project/${p.id}`}><i className={`dot hue-${p.hue}`} aria-hidden="true" />{p.name}</Link>)}</p></div></div>
            <div>{theirs.length > 0 && <><h3>{firstName(person.name)} has</h3><ul>{theirs.map((o) => <Row key={o.card.id} {...o} />)}</ul></>}</div>
            <div>{yours.length > 0 && <><h3>{firstName(person.name)} is waiting for</h3><ul>{yours.map((o) => <Row key={o.card.id} {...o} />)}</ul></>}</div>
            <p className="person-call">{call && <Link to={`/notes/${call.id}`}><Icon name="wave" size={14} />{when(call.at)}</Link>}</p>
            <Menu label={`More for ${person.name}`} rows={[{ label: 'Change details', icon: 'edit', onSelect: () => setEditing(person) }, ...(person.email ? [{ label: 'Copy email address', icon: 'copy' as const, onSelect: () => void navigator.clipboard.writeText(person.email!).then(() => notify('Copied')) }] : []), null, { label: 'Remove', icon: 'trash', danger: true, onSelect: () => remove(person) }]} />
          </li>
        ))}
      </ul>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add someone' : editing?.name ?? ''} description="Only you see these details."><PersonForm key={editing === 'new' ? 'new' : editing?.id} person={editing === 'new' ? undefined : editing ?? undefined} onDone={() => setEditing(null)} /></Modal>
    </div>
  );
}
