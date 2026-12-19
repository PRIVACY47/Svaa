import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router';
import { useAppearance } from '../lib/appearance';
import { archetypes } from '../lib/seed';
import { useStore } from '../lib/store';
import { workStyles } from '../lib/workStyles';
import { useRecorder } from '../notes/recording';
import { CaptureBox } from './Capture';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';
import { ThemeSwitch } from './ThemeSwitch';
import { LogoMark } from './Thread';

const links: { to: string; label: string; icon: IconName }[] = [
  { to: '/home', label: 'Home', icon: 'house' },
  { to: '/thoughts', label: 'Ideas', icon: 'bulb' },
  { to: '/projects', label: 'Projects', icon: 'folder' },
  { to: '/notes', label: 'Notetaker', icon: 'wave' },
  { to: '/people', label: 'People', icon: 'users' },
];

const titleFor = (path: string) =>
  [...links, { to: '/style', label: 'Work style' }, { to: '/settings', label: 'Preferences' }].find((l) => path === l.to)?.label
  ?? (path.startsWith('/project/') ? 'Project' : path === '/new' ? 'New project' : 'Svaa');

const dots = ['#c9b37a', '#8fae96', '#93a6cf', '#b79ac4', '#c79f8d'];

function Sidebar({ onNavigate, onSearch, onCapture }: { onNavigate?: () => void; onSearch: () => void; onCapture: () => void }) {
  const projects = useStore((s) => s.projects);
  const inbox = useStore((s) => s.thoughts.filter((t) => !t.moved).length);
  const mode = useStore((s) => s.mode);
  const recording = useRecorder((s) => s.status === 'recording');
  const { pathname } = useLocation();

  return (
    <>
      <Link to="/" className="brand" aria-label="Svaa, landing page" onClick={onNavigate}>
        <LogoMark /> <span className="brand-name">Svaa</span>
      </Link>
      <div className="grid gap-1.5 px-0.5 pb-2">
        <button type="button" className="search-trigger" onClick={onSearch} aria-keyshortcuts="Control+K Meta+K">
          <Icon name="search" size={16} /> Search <kbd aria-hidden="true">Ctrl K</kbd>
        </button>
        <button type="button" className="capture-trigger" onClick={onCapture} aria-keyshortcuts="Control+J Meta+J">
          <Icon name="mic" size={16} /> Capture a thought
        </button>
        {/* Recording carries on across screens, so it stays in sight everywhere. */}
        {recording && (
          <Link to="/notes" className="rec-pill" aria-label="Recording. Open the Notetaker" onClick={onNavigate}>
            <span className="rec-dot" aria-hidden="true" /> Recording
            <Icon name="arrow" size={14} className="ml-auto" />
          </Link>
        )}
      </div>

      <nav className="nav" aria-label="Workspace">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} className="nav-item" onClick={onNavigate}>
            <Icon name={link.icon} /> <span>{link.label}</span>
            {link.to === '/thoughts' && inbox > 0 && <span className="nav-count"><span aria-hidden="true">{inbox}</span><span className="sr-only">, {inbox} in inbox</span></span>}
          </NavLink>
        ))}
      </nav>

      <div className="nav-label">
        <span className="eyebrow">Projects</span>
        <Link to="/new" className="btn btn-ghost btn-icon btn-sm" aria-label="New project" onClick={onNavigate}><Icon name="plus" size={15} /></Link>
      </div>
      <nav className="nav" aria-label="Your projects">
        {projects.slice(0, 7).map((p, i) => (
          <Link key={p.id} to={`/project/${p.id}/canvas`} className="nav-item" onClick={onNavigate}
            aria-current={pathname.startsWith(`/project/${p.id}`) ? 'page' : undefined}>
            <span className="nav-dot" style={{ background: dots[i % dots.length] }} aria-hidden="true" />
            <span className="truncate">{p.title}</span>
          </Link>
        ))}
      </nav>

      <div className="side-foot">
        <NavLink to="/style" className="nav-item" onClick={onNavigate}>
          <Icon name={workStyles[mode].icon} />
          <span className="min-w-0"><span className="block truncate">{archetypes[mode].name}</span></span>
        </NavLink>
        <NavLink to="/settings" className="nav-item" onClick={onNavigate}><Icon name="sliders" /> <span>Preferences</span></NavLink>
        <ThemeSwitch withLabel />
        <div className="me">
          <span className="avatar" aria-hidden="true">SK</span>
          <span className="min-w-0 text-sm"><strong className="block truncate font-medium">Samira Khan</strong><span className="block truncate text-xs text-muted">Fractional CMO</span></span>
        </div>
      </div>
    </>
  );
}

function Search({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const projects = useStore((s) => s.projects);
  const thoughts = useStore((s) => s.thoughts);
  const q = query.trim().toLowerCase();
  type Result = { name: string; sub: string; to: string; icon: IconName };
  const all: Result[] = [
    ...projects.map((p) => ({ name: p.title, sub: `Project · ${p.category}`, to: `/project/${p.id}/canvas`, icon: 'folder' as const })),
    ...thoughts.filter((t) => !t.moved).map((t) => ({ name: t.text, sub: `Idea · ${t.tag}`, to: '/thoughts', icon: 'bulb' as const })),
    { name: 'New project', sub: 'Start from a name, a dump or an idea', to: '/new', icon: 'plus' },
    { name: 'Work style', sub: 'Change what Home puts first', to: '/style', icon: 'compass' },
    { name: 'People and handoff', sub: 'Workspace', to: '/people', icon: 'users' },
    { name: 'Notetaker', sub: 'Write down a meeting', to: '/notes', icon: 'wave' },
  ];
  const results = all.filter((r) => !q || `${r.name} ${r.sub}`.toLowerCase().includes(q)).slice(0, 8);

  return (
    <div className="palette">
      <div className="palette-input">
        <Icon name="search" />
        <input type="search" autoFocus aria-label="Search projects, ideas and pages" placeholder="Search or jump to…"
          value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <p className="sr-only" role="status">{results.length} results</p>
      <ul className="palette-list">
        {results.map((r) => (
          <li key={r.sub + r.name}>
            <Link to={r.to} onClick={onClose} className="palette-item">
              <span className="palette-icon"><Icon name={r.icon} size={16} /></span>
              <span className="min-w-0"><span className="block truncate font-medium">{r.name}</span><span className="block truncate text-xs text-muted">{r.sub}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!results.length && <p className="px-4 pb-4 text-sm text-muted">Nothing found. Try a project or an idea.</p>}
    </div>
  );
}

export function Shell() {
  const { motion: level } = useAppearance();
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  const [overlay, setOverlay] = useState<'search' | 'capture' | 'menu' | null>(null);
  const recording = useRecorder((s) => s.status === 'recording');
  const close = () => setOverlay(null);
  const inProject = location.pathname.startsWith('/project/');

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

  const sidebar = (onNavigate?: () => void) => (
    <Sidebar onNavigate={onNavigate} onSearch={() => setOverlay('search')} onCapture={() => setOverlay('capture')} />
  );

  return (
    <>
      {/* A button, not an anchor: with hash routing "#main" would change the route. */}
      <button type="button" className="btn btn-primary skip-link" onClick={() => main.current?.focus()}>Skip to content</button>
      <div className="app">
        <aside className="side" aria-label="Sidebar">{sidebar()}</aside>
        <div className="min-w-0">
          <header className="mobile-bar">
            <button className="btn btn-ghost btn-icon" aria-label="Open menu" onClick={() => setOverlay('menu')}><Icon name="menu" /></button>
            <Link to="/home" className="brand" aria-label="Svaa home"><LogoMark size={24} /> <span className="brand-name">Svaa</span></Link>
            <span className="flex-1" />
            {recording && <Link to="/notes" className="rec-pill rec-pill-sm" aria-label="Recording. Open the Notetaker"><span className="rec-dot" aria-hidden="true" /> Recording</Link>}
            <button className="btn btn-ghost btn-icon" aria-label="Search" onClick={() => setOverlay('search')}><Icon name="search" /></button>
            <button className="btn btn-primary btn-icon" aria-label="Capture a thought" onClick={() => setOverlay('capture')}><Icon name="mic" /></button>
          </header>
          <main ref={main} id="main" tabIndex={-1} className={`sheet outline-none ${inProject ? 'sheet-project' : ''}`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={location.pathname} className={inProject ? 'h-full' : 'page'}
                initial={{ opacity: 0, y: level === 'full' ? 6 : 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: level === 'off' ? 0 : 0.16, ease: [0.2, 0.7, 0.2, 1] }}>
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <Modal open={overlay === 'menu'} onClose={close} title="Menu" description="Go to a workspace page" variant="drawer" hideHeader>
        {sidebar(close)}
      </Modal>
      <Modal open={overlay === 'search'} onClose={close} title="Search" description="Search your workspace" hideHeader wide>
        <Search onClose={close} />
      </Modal>
      <Modal open={overlay === 'capture'} onClose={close} title="Capture a thought" description="Type or speak. No project or category needed yet." wide>
        <CaptureBox autoFocus onSaved={close} />
      </Modal>
    </>
  );
}
