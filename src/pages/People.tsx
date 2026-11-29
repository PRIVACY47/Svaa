import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Modal } from '../components/Modal';
import { useStore } from '../lib/store';
import { ShareDialog } from '../workspace/Dialogs';

const members = [['SK', 'Samira Khan', 'Owner · all projects'], ['MD', 'Maya Desai', 'Editor · Aster Studio'], ['AR', 'Arjun Rao', 'Editor · Svaa beta']];

function Invite({ onClose }: { onClose: () => void }) {
  const notify = useStore((s) => s.notify);
  const [email, setEmail] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    notify(`Invitation preview ready. No email was sent to ${email}.`);
    onClose();
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <label className="grid gap-1 font-semibold">Email address
        <input className="field" type="email" required placeholder="teammate@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="grid gap-1 font-semibold">Role
        <select className="field"><option>Editor</option><option>Viewer</option></select>
      </label>
      <p className="m-0 text-sm text-muted">A teammate would see the project summary, phases and library before asking Svaa a follow-up.</p>
      <button type="submit" className="btn btn-primary justify-self-end">Preview invitation</button>
    </form>
  );
}

export function People() {
  const project = useStore((s) => s.projects.find((p) => p.id === s.lastProject) ?? s.projects[0]);
  const navigate = useNavigate();
  const [inviting, setInviting] = useState(false);
  const [sharing, setSharing] = useState(false);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0">People and <span className="aurora-text">handoff</span></h1>
        <button type="button" className="btn btn-primary" onClick={() => setInviting(true)}>+ Invite someone</button>
      </div>
      <p className="mt-0 mb-6 text-muted">Bring someone into the story without starting the explanation from zero.</p>
      <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <h2 className="mt-0">The people in the room</h2>
          <ul className="m-0 list-none p-0">
            {members.map(([initials, name, role]) => (
              <li key={name} className="flex items-center gap-4 border-t border-line py-3">
                <span className="aurora-bg grid size-11 shrink-0 place-items-center rounded-full font-bold" aria-hidden="true">{initials}</span>
                <span><strong className="block">{name}</strong><span className="text-sm text-muted">{role}</span></span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-4" onClick={() => setSharing(true)}>Review sharing</button>
        </section>
        <aside className="card card-glow p-6">
          <p className="eyebrow m-0">New teammate view</p>
          <h2 className="mt-3">{project.title}</h2>
          <p className="text-muted">A briefing on its decisions, references and next open step.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate(`/project/${project.id}/canvas?assistant=catchup`)}>Open teammate catch-up →</button>
        </aside>
      </div>
      <Modal open={inviting} onClose={() => setInviting(false)} title="Invite someone" description="Demo invitation only">
        <Invite onClose={() => setInviting(false)} />
      </Modal>
      <ShareDialog project={sharing ? project : null} onClose={() => setSharing(false)} />
    </>
  );
}
