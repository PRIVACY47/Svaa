import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import { appDoor, usePageTitle } from './parts';
import '../styles/soon.css';

// The Svaa mark, drawn most of the way. The last stretch is still dotted.
const mark = 'M7.2 20.8c1.3-4 3.2-6.5 5.6-6.5 3 0 4 4.6 7 4.6 2.3 0 3.8-2.6 4.8-6.9';

/** Where Log in and the paid plans lead until accounts and payments open. The free workspace is one click away. */
export function Soon() {
  usePageTitle('Coming soon · Svaa');
  const onboarded = useStore((s) => s.onboarded);
  return (
    <section className="soon" aria-labelledby="soon-title">
      <svg className="soon-mark" viewBox="7.2 12 17.4 8.8" aria-hidden="true">
        <defs><linearGradient id="soon-thread"><stop offset="0" style={{ stopColor: 'var(--thread-a)' }} /><stop offset="1" style={{ stopColor: 'var(--thread-b)' }} /></linearGradient></defs>
        <path className="soon-rest" d={mark} />
        <path className="soon-drawn" d={mark} pathLength={100} stroke="url(#soon-thread)" />
        <circle cx="7.2" cy="20.8" r=".14" fill="var(--thread-a)" />
        <circle className="soon-end" cx="24.6" cy="12" r=".2" />
      </svg>
      <div className="soon-words">
        <h1 id="soon-title" className="page-title">Coming <em>soon.</em></h1>
        <p className="page-sub">Accounts and paid plans aren’t open yet, and you don’t need either to start. Svaa is free to use today, and your work is saved in this browser.</p>
        <div className="hero-actions">
          <Link to={appDoor(onboarded)} className="btn btn-primary btn-lg">{onboarded ? 'Open Svaa' : 'Get started free'} <Icon name="arrow" size={16} /></Link>
          <Link to="/" className="btn btn-glass btn-lg">Back to Home</Link>
        </div>
      </div>
    </section>
  );
}
