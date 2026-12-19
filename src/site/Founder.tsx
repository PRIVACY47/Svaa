import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Reveal } from './parts';
import '../styles/founder.css';

/** The person behind Svaa, in their own words. */
export function Founder() {
  return (
    <section className="section fo" aria-label="From the founder">
      <Reveal className="fo-photo">
        <svg viewBox="0 0 600 420" aria-hidden="true">
          <defs><linearGradient id="fo-thread"><stop offset="0" style={{ stopColor: 'var(--thread-a)' }} /><stop offset="1" style={{ stopColor: 'var(--thread-b)' }} /></linearGradient></defs>
          <path d="M-40 300C60 330 60 120 170 130C300 142 190 400 340 372C450 350 420 120 640 150" fill="none" stroke="url(#fo-thread)" strokeWidth="2.5" />
        </svg>
        <figure>
          <img src={`${import.meta.env.BASE_URL}site/shivangi-podcast.webp`} width={720} height={810} loading="lazy" decoding="async" alt="Shivangi Shrivastava talking into a podcast microphone" />
          <figcaption>Shivangi, on the messy middle</figcaption>
        </figure>
      </Reveal>
      <Reveal className="fo-words" delay={0.08}>
        <blockquote>“I don’t struggle with starting. <em>I struggle with returning.</em>”</blockquote>
        <p className="fo-who">Shivangi Shrivastava <span>Founder and CEO</span></p>
        <p className="s-sub">Five or six clients, a talk to write, a product to build, and every few months another system that was meant to fix it. Svaa is the workspace Shivangi needed and couldn’t find.</p>
        <Link to="/about" className="text-link">Every system that didn’t last <Icon name="arrow" size={14} /></Link>
      </Reveal>
    </section>
  );
}
