import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router';
import { useAppearance } from '../lib/appearance';
import { find } from '../lib/ask';
import { tidyFiles } from '../lib/files';
import { useStore } from '../lib/store';
import { useAsking, useWorld } from '../lib/useWorld';
import { useRecorder } from '../notes/recording';
import { Bar, focusBar } from './Bar';
import { Icon, type IconName } from './Icon';
import { Leaving } from './Leaving';
import { Modal } from './Modal';
import { Avatar, Ring } from './Parts';
import { ThemeSwitch } from './ThemeSwitch';
import { LogoMark } from './Thread';
import '../styles/app.css';

const links: { to: string; label: string; icon: IconName }[] = [
  { to: '/home', label: 'Home', icon: 'house' },
  { to: '/notes', label: 'Notetaker', icon: 'wave' },
  { to: '/thoughts', label: 'Ideas', icon: 'bulb' },
  { to: '/projects', label: 'Projects', icon: 'folder' },
  { to: '/ask', label: 'Svaa AI', icon: 'sparkles' },
  { to: '/people', label: 'People', icon: 'users' },
];
const titles: Record<string, string> = { '/settings': 'Settings', '/new': 'New project' };

function Sidebar({ onNavigate, onSearch }: { onNavigate?: () => void; onSearch: () => void }) {
  const projects = useStore((s) => s.projects);
  const me = useStore((s) => s.me);
  const loose = useStore((s) => s.ideas.filter((i) => !i.home).length);
  const toFile = useStore((s) => s.calls.reduce((n, c) => n + c.kept.filter((k) => !k.placed).length, 0));
  const recording = useRecorder((s) => s.status !== 'idle');
  const { pathname } = useLocation();
  const count: Record<string, [number, string]> = { '/thoughts': [loose, 'waiting for a home'], '/notes': [toFile, 'notes to put away'] };
  return (
    <>
      <div className="side-top">
        <Link to="/home" className="brand" aria-label="Svaa, go to Home" onClick={onNavigate}><LogoMark /> <span className="brand-name">Svaa</span></Link>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Search" title="Search (Ctrl K)" onClick={onSearch} aria-keyshortcuts="Control+K Meta+K"><Icon name="search" /></button>
      </div>
      <nav className="nav" aria-label="Workspace">
        {links.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} className="nav-item" onClick={onNavigate}>
            <Icon name={icon} /><span>{label}</span>
            {to === '/notes' && recording ? <><span className="rec-dot" aria-hidden="true" /><span className="sr-only">, recording now</span></> : count[to]?.[0] > 0 && <span className="nav-count"><span aria-hidden="true">{count[to][0]}</span><span className="sr-only">, {count[to][0]} {count[to][1]}</span></span>}
          </NavLink>
        ))}
      </nav>
      <div className="nav-label">
        <span>Your projects</span>
        <Link to="/new" className="btn btn-ghost btn-icon btn-sm" aria-label="New project" title="New project" onClick={onNavigate}><Icon name="plus" size={16} /></Link>
      </div>
      <nav className="nav side-projects" aria-label="Your projects">
        {projects.filter((p) => !p.parked).slice(0, 9).map((p) => (
          <Link key={p.id} to={`/project/${p.id}`} className="nav-item" onClick={onNavigate} aria-current={pathname.startsWith(`/project/${p.id}`) ? 'page' : undefined}>
            <Ring project={p} /><span className="truncate">{p.name}</span>
          </Link>
        ))}
      </nav>
      <div className="side-foot">
        <NavLink to="/settings" className="nav-item me" onClick={onNavigate}>
          <Avatar name={me.name || 'You'} /><span className="min-w-0"><strong>{me.name || 'You'}</strong><span>Settings</span></span>
        </NavLink>
        <ThemeSwitch />
      </div>
    </>
  );
}

/** Jump anywhere, or hand the words to Svaa AI. */
function Search({ onClose }: { onClose: () => void }) {
  const world = useWorld();
  const navigate = useNavigate();
  const send = useAsking((s) => s.send);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const q = query.trim();
  type Row = { title: string; meta: string; to: string; icon: IconName; run?: () => void };
  const pages: Row[] = [...links, { to: '/settings', label: 'Settings', icon: 'sliders' as const }].map((l) => ({ title: l.label, meta: 'Go to', to: l.to, icon: l.icon }));
  const actions: Row[] = [{ title: 'New project', meta: 'Start from notes, files or an idea', to: '/new', icon: 'plus' }, { title: 'Record', meta: 'A call, a meeting or a voice note', to: '/notes?start=1', icon: 'mic' }];
  const projects: Row[] = world.projects.map((p) => ({ title: p.name, meta: p.company, to: `/project/${p.id}`, icon: 'folder' }));
  const has = (r: Row) => `${r.title} ${r.meta}`.toLowerCase().includes(q.toLowerCase());
  const icons: Record<string, IconName> = { File: 'paperclip', Idea: 'bulb', Step: 'checklist', Decision: 'flag', 'Open question': 'help', Picture: 'image', Link: 'globe', List: 'list', Note: 'note' };
  const rows: Row[] = !q
    ? [...actions, ...[...projects].slice(0, 5)]
    : [...projects.filter(has), ...find(q, world, 7).map((p) => ({ title: p.quote.length < 90 && p.tone === 'call' ? `“${p.quote}”` : p.title, meta: `${p.label}, ${p.meta}`, to: p.to, icon: icons[p.label] ?? ('wave' as const) })), ...[...actions, ...pages].filter(has),
      { title: `Ask Svaa: “${q}”`, meta: 'Answers from your own work', to: '/ask', icon: 'sparkles', run: () => send(q) }];
  const go = (r?: Row) => { if (!r) return; r.run?.(); navigate(r.to); onClose(); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((at + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length); }
    if (e.key === 'Enter') { e.preventDefault(); go(rows[at]); }
  };
  return (
    <div className="palette">
      <div className="palette-input">
        <Icon name="search" />
        <input type="search" autoFocus role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={`found-${at}`} aria-label="Search everything" placeholder="Search projects, notes, calls and files"
          value={query} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={keys} />
      </div>
      <p className="sr-only" role="status">{rows.length} results</p>
      <ul id="found" role="listbox" aria-label="Results">
        {rows.map((r, i) => (
          <li key={r.to + r.title + i} id={`found-${i}`} role="option" aria-selected={i === at} onMouseMove={() => setAt(i)} onClick={() => go(r)}>
            <Icon name={r.icon} size={17} /><span className="min-w-0"><strong>{r.title}</strong><span>{r.meta}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Shell() {
  const { motion: level } = useAppearance();
  const location = useLocation();
  const outlet = useOutlet();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  const [overlay, setOverlay] = useState<'search' | 'menu' | null>(null);
  const focus = useStore((s) => s.focus);
  const { text, contrast } = useStore();
  const close = () => setOverlay(null);
  const projectId = /^\/project\/([^/]+)/.exec(location.pathname)?.[1];
  const project = useStore((s) => s.projects.find((p) => p.id === projectId)?.name);
  // Views of one project share a frame, so moving between them doesn't start the page again.
  const frame = projectId ? `project-${projectId}` : location.pathname;

  useEffect(() => {
    const name = project ?? titles[location.pathname] ?? links.find((l) => location.pathname.startsWith(l.to))?.label ?? 'Svaa';
    document.title = `${name} · Svaa`;
    // Move focus to the new page so keyboard and screen reader users follow the navigation.
    if (previousPath.current !== location.pathname) {
      const same = projectId && previousPath.current.startsWith(`/project/${projectId}`);
      previousPath.current = location.pathname;
      if (same) return;
      window.scrollTo(0, 0);
      requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    }
  }, [location.pathname, project, projectId]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 'k') { event.preventDefault(); setOverlay('search'); }
      if (key === 'j') { event.preventDefault(); setOverlay(null); requestAnimationFrame(focusBar); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // Once a visit, let go of files that no project mentions any more.
  useEffect(() => { void tidyFiles(useStore.getState().projects.flatMap((p) => p.files.map((f) => f.id))); }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.text = text;
    root.dataset.contrast = contrast;
    return () => { delete root.dataset.text; delete root.dataset.contrast; };
  }, [text, contrast]);

  // The Notetaker has its own Stop button while it listens.
  const recording = useRecorder((s) => s.status !== 'idle');
  const noBar = location.pathname === '/ask' || location.pathname === '/new' || (recording && location.pathname === '/notes');
  return (
    <>
      {/* A button, not an anchor: with hash routing "#main" would change the route. */}
      <button type="button" className="btn btn-primary skip-link" onClick={() => main.current?.focus()}>Skip to content</button>
      <div className="app" data-focus={(focus && !!projectId) || undefined} data-project={!!projectId || undefined}>
        <aside className="side" aria-label="Sidebar"><Sidebar onSearch={() => setOverlay('search')} /></aside>
        <div className="stage">
          <header className="mobile-bar">
            <button className="btn btn-ghost btn-icon" aria-label="Open menu" onClick={() => setOverlay('menu')}><Icon name="menu" /></button>
            <Link to="/home" className="brand" aria-label="Svaa home"><LogoMark size={24} /> <span className="brand-name">Svaa</span></Link>
            <span className="flex-1" />
            {recording && noBar && location.pathname !== '/notes' && <Link to="/notes" className="btn btn-sm"><span className="rec-dot" aria-hidden="true" /> Recording</Link>}
            <button className="btn btn-ghost btn-icon" aria-label="Search" onClick={() => setOverlay('search')}><Icon name="search" /></button>
          </header>
          <main ref={main} id="main" tabIndex={-1}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={frame} className={projectId ? 'project' : 'page'}
                initial={{ opacity: 0, y: level === 'full' ? 6 : 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ duration: level === 'off' ? 0 : 0.16, ease: [0.2, 0.7, 0.2, 1] }}>
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
          <Leaving />
          {!noBar && <div className="bar-dock"><Bar /></div>}
        </div>
      </div>
      <Modal open={overlay === 'menu'} onClose={close} title="Menu" description="Go to a workspace page" variant="drawer" hideHeader><Sidebar onNavigate={close} onSearch={() => setOverlay('search')} /></Modal>
      <Modal open={overlay === 'search'} onClose={close} title="Search" description="Search your workspace" hideHeader wide><Search onClose={close} /></Modal>
    </>
  );
}
