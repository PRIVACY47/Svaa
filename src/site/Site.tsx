import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Icon } from '../components/Icon';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { LogoMark } from '../components/Thread';
import { useStore } from '../lib/store';
import { appDoor, soon } from './parts';
import '../styles/story.css';
import '../styles/site.css';

const pages = [
  { to: '/features', name: 'Features' },
  { to: '/pricing', name: 'Pricing' },
  { to: '/about', name: 'About' },
  { to: '/blog', name: 'Blog' },
];

/** The public site: one header, one footer, and the page in between. */
export function Site() {
  const { pathname } = useLocation();
  const onboarded = useStore((s) => s.onboarded);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);

  // A new page starts at its top, with the menu closed.
  useEffect(() => { scrollTo(0, 0); setMenu(false); }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenu(false);
      menuButton.current?.focus();
    };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [menu]);

  const start = <Link to={appDoor(onboarded)} className="btn btn-primary">{onboarded ? 'Open Svaa' : 'Get started'}</Link>;
  const login = !onboarded && <Link to={soon} className="btn btn-ghost site-login">Log in</Link>;
  const links = (className: string) => pages.map((p) => <NavLink key={p.to} to={p.to} className={className}>{p.name}</NavLink>);

  return (
    <div className="site">
      <div className="sky" aria-hidden="true" />
      <button type="button" className="btn btn-primary skip-link" onClick={() => main.current?.focus()}>Skip to content</button>
      <header className={`site-bar ${menu ? 'site-bar-open' : ''}`}>
        <div className="site-bar-row">
          <Link to="/" className="brand" aria-label="Svaa, landing page"><LogoMark /> <span className="brand-name">Svaa</span></Link>
          <nav className="site-nav" aria-label="Site">{links('site-link')}</nav>
          <div className="site-tools">
            <ThemeSwitch />
            {login}
            <span className="site-start">{start}</span>
            <button ref={menuButton} type="button" className="btn btn-ghost btn-icon site-menu-button" aria-expanded={menu} aria-controls="site-menu"
              aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((m) => !m)}>
              <Icon name={menu ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
        {menu && (
          <nav id="site-menu" className="site-menu" aria-label="Site menu">
            {links('site-menu-link')}
            <div className="site-menu-actions">
              <Link to={appDoor(onboarded)} className="btn btn-primary btn-lg">{onboarded ? 'Open Svaa' : 'Get started free'}</Link>
              {!onboarded && <Link to={soon} className="btn btn-glass btn-lg">Log in</Link>}
            </div>
          </nav>
        )}
      </header>

      <main ref={main} id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>

      <footer className="site-foot">
        <div className="foot-grid">
          <div className="foot-brand">
            <Link to="/" className="brand" aria-label="Svaa, landing page"><LogoMark size={24} /> <span className="brand-name">Svaa</span></Link>
            <p>Built for the way your mind actually works.</p>
          </div>
          <nav className="foot-col" aria-label="Product">
            <p className="foot-h">Product</p>
            <Link to="/features">Features</Link>
            <Link to="/pricing">Pricing</Link>
            <Link to={appDoor(onboarded)}>{onboarded ? 'Open Svaa' : 'Get started free'}</Link>
          </nav>
          <nav className="foot-col" aria-label="Company">
            <p className="foot-h">Company</p>
            <Link to="/about">About</Link>
            <Link to="/blog">Blog</Link>
          </nav>
        </div>
        <div className="foot-base">
          <span>© 2026 Svaa</span>
          <span>Made for minds that don’t move in straight lines.</span>
        </div>
      </footer>
    </div>
  );
}
