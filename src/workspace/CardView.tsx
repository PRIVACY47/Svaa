import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { linePath } from '../lib/ask';
import { listLines } from '../lib/text';
import { useStore } from '../lib/store';
import { forDay } from '../lib/time';
import { addSub, toggleStep, toggleSub, toggleTick } from '../lib/work';
import { clock } from '../notes/audio';
import type { Card } from '../lib/types';
import { useWorkspace } from './project';

const address = /https?:\/\/[^\s]+/g;
/** Links in someone's own words open in a new tab. */
function Text({ text }: { text: string }) {
  const parts = text.split(address), found = text.match(address) ?? [];
  return <>{parts.map((part, i) => <span key={i}>{part}{found[i] && <a href={found[i]} target="_blank" rel="noreferrer noopener" className="nodrag">{found[i].replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>}</span>)}</>;
}

export function Tick({ done, label, onClick }: { done?: boolean; label: string; onClick?: () => void }) {
  if (!onClick) return <span className="tick" data-done={done || undefined}><Icon name="check" size={12} /><span className="sr-only">{done ? 'Done:' : 'To do:'}</span></span>;
  return <button type="button" className="tick nodrag" aria-pressed={!!done} aria-label={`${label}: done`} onClick={(e) => { e.stopPropagation(); onClick(); }}><Icon name="check" size={12} /></button>;
}

/** Where a card came from, when it was said on a call. */
export function From({ card }: { card: Card }) {
  const call = useStore((s) => s.calls.find((c) => c.id === card.from?.call));
  const line = call?.lines.find((l) => l.id === card.from!.line);
  return call ? <Link className="card-from nodrag" to={linePath(call, card.from!.line)}><Icon name="wave" size={13} />{call.title}{line && `, ${clock(line.at)}`}</Link> : null;
}

/** What's on a card, for every kind of card. */
export function CardBody({ card, busy }: { card: Card; /** Picked, so smaller steps can be added. */ busy?: boolean }) {
  const { people, edit } = useWorkspace();
  const [sub, setSub] = useState('');
  const title = <h3 data-edit="title">{card.title || 'Untitled'}</h3>;
  const text = card.text && <p className="card-text" data-edit="text"><Text text={card.text} /></p>;
  const add = (e: KeyboardEvent) => { if (e.key === 'Enter' && sub.trim()) { e.preventDefault(); edit!((p) => addSub(p, card.id, sub)); setSub(''); } if (e.key !== 'Escape') e.stopPropagation(); };
  if (card.type === 'step') {
    const meta = [card.who && people.find((p) => p.id === card.who)?.name.split(' ')[0], card.by && !card.done && forDay(card.by), card.quick && 'Quick win'].filter(Boolean);
    return (
      <>
        <div className="card-step" data-done={card.done || undefined}><Tick done={card.done} label={card.title} onClick={edit && (() => edit((p) => toggleStep(p, card.id), card.done ? undefined : `You finished “${card.title}”`))} />{title}</div>
        {text}
        {meta.length > 0 && <p className="card-meta">{meta.join(', ')}</p>}
        {!!card.subs?.length && <ul className="card-subs">{card.subs.map((s) => <li key={s.id} data-done={s.done || undefined}><Tick done={s.done} label={s.name} onClick={edit && (() => edit((p) => toggleSub(p, card.id, s.id)))} />{s.name}</li>)}</ul>}
        {busy && edit && <input className="card-sub-add nodrag" aria-label={`Add a smaller step to ${card.title}`} placeholder="Add a smaller step" value={sub} onChange={(e) => setSub(e.target.value)} onKeyDown={add} />}
      </>
    );
  }
  if (card.type === 'list') return (
    <>{title}<ul className="card-subs">{listLines(card).map((line, i) => <li key={i} data-done={card.ticks?.includes(i) || undefined}><Tick done={card.ticks?.includes(i)} label={line} onClick={edit && (() => edit((p) => toggleTick(p, card.id, i)))} /><span data-edit="text">{line}</span></li>)}</ul></>
  );
  if (card.type === 'image' || card.type === 'file') return (
    <>{card.preview ? <img className="card-image" src={card.preview} alt={card.title} draggable={false} /> : <span className="card-file" aria-hidden="true"><Icon name={card.type === 'image' ? 'image' : 'doc'} size={17} />{/\.(\w+)$/.exec(card.title)?.[1] ?? 'file'}</span>}{title}{text}</>
  );
  return <>{title}{text}</>;
}
