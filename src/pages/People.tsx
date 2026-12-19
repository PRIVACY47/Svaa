import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { useStore } from '../lib/store';
import { ShareDialog } from '../workspace/Dialogs';

const members = [['SK', 'Samira Khan', 'Owner · all projects'], ['RM', 'Rohan Mehta', 'Viewer · Ledgerly launch'], ['AR', 'Arjun Rao', 'Editor · AI credit limits']];

function Invite({ onClose }: { onClose: () => void }) {
  const notify = useStore((s) => s.notify);
  const [email, setEmail] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    notify(`Invitation preview ready. No email was sent to ${email}.`);
    onClose();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="label">Email address
        <input className="field" type="email" required placeholder="teammate@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="label">Role
        <select className="field"><option>Editor</option><option>Viewer</option></select>
      </label>
      <p className="text-sm text-muted">A teammate would see the project summary, phases and library before asking Svaa a follow-up.</p>
      <button type="submit" className="btn btn-primary justify-self-end">Preview invitation</button>
    </form>
  );
}

export function People() {
  useEffect(() => { document.title = 'People · Svaa'; }, []);
  const project = useStore((s) => s.projects.find((p) => p.id === s.lastProject) ?? s.projects[0]);
  const navigate = useNavigate();
  const [inviting, setInviting] = useState(false);
  const [sharing, setSharing] = useState(false);
  return (
    <>
      <header className="page-head">
        <div>
          <h1>People</h1>
          <p className="sub">Bring someone into a project without explaining it from the beginning.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setInviting(true)}><Icon name="plus" size={15} /> Invite someone</button>
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card p-6">
          <h2>In this workspace</h2>
          <ul className="mt-3 list-none p-0">
            {members.map(([initials, name, role], i) => (
              <li key={name} className="flex items-center gap-3 border-t border-line py-3 first:border-0">
                <span className="avatar avatar-lg" style={{ background: ['#e6e1f5', '#e2efe6', '#f5ebd9'][i], color: '#2a2833' }} aria-hidden="true">{initials}</span>
                <span className="min-w-0"><strong className="block font-medium">{name}</strong><span className="text-sm text-muted">{role}</span></span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-4" onClick={() => setSharing(true)}><Icon name="share" size={15} /> Review sharing</button>
        </section>
        <aside className="focus-card">
          <p className="eyebrow">Handoff</p>
          <h2 className="focus-title text-2xl!">{project.title}</h2>
          <p className="mt-3 text-muted">Svaa AI writes a catch-up for a new teammate: what the project is, what was decided, where files live and where to begin.</p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => navigate(`/project/${project.id}/canvas?assistant=catchup`)}><Icon name="sparkles" size={15} /> Open the catch-up</button>
        </aside>
      </div>
      <Modal open={inviting} onClose={() => setInviting(false)} title="Invite someone" description="Demo invitation only">
        <Invite onClose={() => setInviting(false)} />
      </Modal>
      <ShareDialog project={sharing ? project : null} onClose={() => setSharing(false)} />
    </>
  );
}
