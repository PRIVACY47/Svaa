import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router';
import { useStore } from '../lib/store';
import { useAppearance } from '../lib/appearance';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { MotionToggle } from './MotionToggle';
import { LogoMark } from './Thread';

const links = [
  { to: '/home', label: 'Home', icon: 'house' },
  { to: '/projects', label: 'Projects', icon: 'folder' },
  { to: '/thoughts', label: 'Ideas', icon: 'inbox' },
  { to: '/people', label: 'People', icon: 'users' },
  { to: '/style', label: 'Modes', icon: 'compass' },
  { to: '/settings', label: 'Preferences', icon: 'sliders' },
] as const;

const titleFor = (path: string) =>
  links.find((l) => path === l.to)?.label ?? (path.startsWith('/project/') ? 'Project' : path === '/new' ? 'New project' : 'Work style setup');

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const indicator = useId();
  return (
    <>
      <Link to="/home" className="brand" onClick={onNavigate}><LogoMark /> Svaa</Link>
      <nav className="nav" aria-label="Workspace">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} onClick={onNavigate}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId={indicator} className="nav-indicator" aria-hidden="true" />}
                <Icon name={link.icon} />
                <span>{link.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <p className="mt-auto mb-0 text-sm text-muted">Samira’s studio<br />Start messy. Keep the thread.</p>
    </>
  );
}

function Search({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const projects = useStore((s) => s.projects);
  const thoughts = useStore((s) => s.thoughts);
  const q = query.trim().toLowerCase();
  const results = [
    ...projects.map((p) => ({ name: p.title, sub: `Project · ${p.category}`, to: `/project/${p.id}/canvas` })),
    ...thoughts.filter((t) => !t.moved).map((t) => ({ name: t.text, sub: `Idea · ${t.tag}`, to: '/thoughts' })),
    { name: 'Modes', sub: 'Your work style', to: '/style' },
    { name: 'People and handoff', sub: 'Workspace', to: '/people' },
  ].filter((r) => !q || `${r.name} ${r.sub}`.toLowerCase().includes(q)).slice(0, 8);

  return (
    <>
      <input className="field" type="search" aria-label="Search projects, ideas and pages" placeholder="Search projects, ideas, pages…"
        value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="sr-only" role="status">{results.length} results</p>
      <ul className="m-0 mt-3 grid list-none gap-1 p-0">
        {results.map((r) => (
          <li key={r.sub + r.name}>
            <Link to={r.to} onClick={onClose} className="block rounded border border-transparent px-3 py-2 text-ink no-underline hover:border-line">
              <span className="block truncate font-semibold">{r.name}</span>
              <span className="block text-sm text-muted">{r.sub}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!results.length && <p className="text-muted">Nothing found. Try a project or an idea.</p>}
    </>
  );
}

function Capture({ onClose }: { onClose: () => void }) {
  const addThought = useStore((s) => s.addThought);
  const notify = useStore((s) => s.notify);
  const [text, setText] = useState('');
  const [tag, setTag] = useState('Loose idea');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    addThought(text.trim(), tag);
    notify('Idea saved to your inbox');
    onClose();
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <label className="grid gap-1 font-semibold">What’s on your mind?
        <textarea className="field" rows={4} required value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="grid gap-1 font-semibold">Label (optional)
        <select className="field" value={tag} onChange={(e) => setTag(e.target.value)}>
          {['Loose idea', 'Product idea', 'Writing', 'Client work', 'Copy'].map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <button className="btn btn-primary justify-self-end" type="submit">Save idea</button>
    </form>
  );
}

export function Toasts() {
  const toast = useStore((s) => s.toast);
  const clear = useStore((s) => s.clearToast);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clear, toast.undo ? 10000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, clear]);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast aurora-bg">
          {toast.text}
          {toast.undo && <button type="button" className="toast-undo" onClick={() => { toast.undo!(); clear(); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}

export function Shell() {
  const { motion: level, theme } = useAppearance();
  const setTheme = useStore((s) => s.setTheme);
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  const [overlay, setOverlay] = useState<'search' | 'capture' | 'menu' | null>(null);
  const close = () => setOverlay(null);
  const projectId = location.pathname.match(/^\/project\/([^/]+)/)?.[1];
  const projectTitle = useStore((s) => s.projects.find((p) => p.id === projectId)?.title);

  useEffect(() => {
    document.title = `${titleFor(location.pathname)} · Svaa`;
    // Move focus to the new page so keyboard and screen reader users follow the navigation.
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      window.scrollTo(0, 0);
      requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== 'k' && key !== 'j') return;
      event.preventDefault();
      setOverlay(key === 'k' ? 'search' : 'capture');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const duration = level === 'off' ? 0 : level === 'calm' ? 0.15 : 0.45;

  return (
    <>
      {/* A button, not an anchor: with hash routing "#main" would change the route. */}
      <button type="button" className="btn btn-primary skip-link" onClick={() => main.current?.focus()}>Skip to content</button>
      <div className="shell">
        <div className="sidebar"><Sidebar /></div>
        <div className="min-w-0">
          <header className="topbar">
            <button className="btn btn-icon mobile-only" aria-label="Open menu" onClick={() => setOverlay('menu')}><Icon name="menu" /></button>
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                <li><Link to="/home">Workspace</Link></li>
                {projectTitle && <li><Link to="/projects">Projects</Link></li>}
                <li aria-current="page">{projectTitle ?? titleFor(location.pathname)}</li>
              </ol>
            </nav>
            <button className="btn" onClick={() => setOverlay('search')} aria-keyshortcuts="Control+K Meta+K">
              <Icon name="search" /><span className="label-small">Search</span><kbd className="hide-small text-xs text-muted" aria-hidden="true">Ctrl K</kbd>
            </button>
            <MotionToggle />
            <button className="btn btn-icon" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
            <button className="btn btn-primary" onClick={() => setOverlay('capture')} aria-keyshortcuts="Control+J Meta+J">
              <Icon name="plus" /><span className="label-small">Capture</span>
            </button>
          </header>
          <main ref={main} id="main" tabIndex={-1} className="outline-none">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={location.pathname} className="page"
                initial={{ opacity: 0, y: level === 'full' ? 18 : 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: level === 'full' ? -10 : 0 }}
                transition={{ duration: duration / 2 }}>
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <Modal open={overlay === 'menu'} onClose={close} title="Menu" description="Go to a workspace page" variant="drawer">
        <Sidebar onNavigate={close} />
      </Modal>
      <Modal open={overlay === 'search'} onClose={close} title="Find your way back" description="Search your workspace">
        <Search onClose={close} />
      </Modal>
      <Modal open={overlay === 'capture'} onClose={close} title="Capture an idea" description="No project or category needed yet">
        <Capture onClose={close} />
      </Modal>
    </>
  );
}
