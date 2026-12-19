import type { ReactNode } from 'react';
import { Icon } from '../components/Icon';

/*
 * One week in the life of someone who runs more than one company, used by every part of Home: an
 * investor round, a client's rebrand and a launch for a second company, with the nine loose pieces that
 * belong to them. The kinds of pieces come from the founder's own list: a message, a decision made in a
 * call, a file saved somewhere, a voice note, open tabs, and the thought that feels urgent at 1:17 AM.
 */

export type Tone = 'note' | 'idea' | 'decision' | 'file' | 'link' | 'plan';
/** Where a piece floats before it is sorted: centre as a share of the stage, depth 0 to 1, tilt. */
type Place = [x: number, y: number, depth: number, turn: number];
export type Piece = { id: string; raw: ReactNode; tone: Tone; label: string; title: string; detail: string; wide: Place; narrow: Place | null };

export const lanes = [
  { name: 'Series A round', kind: 'My company', next: 'Add the churn slide' },
  { name: 'Hotel rebrand', kind: 'Client', next: 'Send Meera the final design' },
  { name: 'Singapore launch', kind: 'Second company', next: 'Call the first ten customers' },
];

const Play = () => <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor" /></svg>;

// Three pieces per project, in the order of the lanes.
export const pieces: Piece[] = [
  {
    id: 'investor', tone: 'note', label: 'Note', title: 'Investors will ask about churn', detail: 'Priya asked first.', wide: [0.15, 0.25, 0.95, -4], narrow: [0.28, 0.122, 0.9, -4],
    raw: <div className="raw raw-message"><span className="raw-avatar">P</span><span className="raw-lines"><span className="raw-meta">Priya, investor · 9:41 AM</span><span className="raw-text">Love the numbers. What’s your churn?</span></span></div>,
  },
  {
    id: 'deck', tone: 'file', label: 'File', title: 'Pitch deck, the latest one', detail: 'Version 9, not version 8.', wide: [0.86, 0.24, 0.6, 5], narrow: [0.78, 0.878, 0.7, 4],
    raw: <div className="raw raw-file"><span className="raw-icon raw-pdf">PDF</span><span className="raw-lines"><span className="raw-strong">deck_v9_FINAL.pdf</span><span className="raw-meta">Lost in an email thread</span></span></div>,
  },
  {
    id: 'night', tone: 'idea', label: 'Idea', title: 'Open with a customer’s story', detail: 'How the pitch should start.', wide: [0.855, 0.82, 1, 5], narrow: [0.5, 0.95, 1, -3],
    raw: <div className="raw raw-sticky"><span className="raw-meta">1:17 AM</span><span className="raw-hand">start the pitch with a customer!</span></div>,
  },
  {
    id: 'call', tone: 'decision', label: 'Decision', title: 'Going with the second design', detail: 'Decided on Thursday’s call.', wide: [0.885, 0.53, 0.85, -3], narrow: null,
    raw: <div className="raw raw-event"><span className="raw-date"><b>Thu</b>11</span><span className="raw-lines"><span className="raw-strong">Call with Meera</span><span className="raw-meta">11:00 · choose a design</span></span></div>,
  },
  {
    id: 'voice', tone: 'idea', label: 'Idea', title: 'Sell the silence, not the rooms', detail: 'Said out loud between two meetings.', wide: [0.11, 0.54, 0.75, 3], narrow: [0.24, 0.882, 0.8, 3],
    raw: <div className="raw raw-voice"><span className="raw-play"><Play /></span><span className="raw-lines"><span className="raw-wave" aria-hidden="true">{[5, 9, 6, 12, 8, 14, 7, 10, 5, 11, 7, 4, 9, 6].map((h, i) => <i key={i} style={{ height: h }} />)}</span><span className="raw-meta">Voice note to self · 0:42</span></span></div>,
  },
  {
    id: 'invoice', tone: 'plan', label: 'Step', title: 'Chase invoice 204', detail: 'Twelve days late.', wide: [0.33, 0.13, 0.5, -3], narrow: null,
    raw: <div className="raw raw-mail"><span className="raw-icon"><Icon name="inbox" size={14} /></span><span className="raw-lines"><span className="raw-meta">Accounts</span><span className="raw-strong">Invoice 204 is 12 days late</span></span></div>,
  },
  {
    id: 'board', tone: 'note', label: 'Note', title: 'Start with ten customers', detail: 'A photo of Tuesday’s whiteboard.', wide: [0.68, 0.12, 0.45, 3], narrow: [0.77, 0.112, 0.55, 4],
    raw: (
      <div className="raw raw-photo">
        <svg viewBox="0 0 56 44" aria-hidden="true"><rect width="56" height="44" rx="7" fill="#aab2c0" /><rect x="4" y="4" width="48" height="33" rx="2.5" fill="#fbfcfe" /><g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9"><path d="M8.5 15.5l2-2v10M30 15.5l2-2v10" stroke="#1f4fd8" /><ellipse cx="15.5" cy="18.5" rx="2.3" ry="5" stroke="#1f4fd8" /><ellipse cx="37" cy="18.5" rx="2.3" ry="5" stroke="#1f4fd8" /><ellipse cx="44" cy="18.5" rx="2.3" ry="5" stroke="#1f4fd8" /><path d="M21 18.5h5.5M24.3 16.2l2.4 2.3-2.4 2.3" stroke="#4a5266" /><path d="M30 29.5c5-1.5 11 1 17-.4" stroke="#d23b3f" /></g><rect x="30" y="38.8" width="12" height="2.4" rx="1.2" fill="#6c7486" /></svg>
        <span className="raw-lines"><span className="raw-strong">Tuesday’s whiteboard</span><span className="raw-meta">IMG_4471.jpg</span></span>
      </div>
    ),
  },
  {
    id: 'tabs', tone: 'link', label: 'Link', title: 'Hiring rules for Singapore', detail: 'One answer from seventeen tabs.', wide: [0.18, 0.85, 0.55, -2], narrow: null,
    raw: <div className="raw raw-tab"><span className="raw-favicon" /><span className="raw-strong">hiring in Singapore</span><span className="raw-count">+16 tabs</span></div>,
  },
  {
    id: 'arjun', tone: 'plan', label: 'Step', title: 'Agree the price with Arjun', detail: 'Snoozed four times.', wide: [0.69, 0.91, 0.7, 2], narrow: null,
    raw: <div className="raw raw-remind"><span className="raw-icon"><Icon name="clock" size={15} /></span><span className="raw-lines"><span className="raw-strong">REPLY TO ARJUN</span><span className="raw-meta">Snoozed 4 times</span></span></div>,
  },
];

export const Card = ({ piece, className = '' }: { piece: Pick<Piece, 'tone' | 'label' | 'title'> & { detail?: string; more?: ReactNode }; className?: string }) => (
  <div className={`g-card tone-${piece.tone} ${className}`}>
    <span className="g-card-type"><i />{piece.label}</span>
    <span className="g-card-title">{piece.title}</span>
    {piece.detail && <span className="g-card-detail">{piece.detail}</span>}
    {piece.more && <div className="g-card-more">{piece.more}</div>}
  </div>
);
