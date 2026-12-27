import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Card } from '../lib/types';

export type EditField = 'title' | 'text';

/** Types straight onto a card. Leaving the card, or pressing Escape, keeps the text. */
export function CardEditor({ card, field, onDone }: { card: Card; field: EditField; onDone: (title: string, text: string, refocus: boolean) => void }) {
  const [title, setTitle] = useState(card.title);
  const [text, setText] = useState(card.text);
  const titleBox = useRef<HTMLTextAreaElement>(null);
  const textBox = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({ title, text, onDone });
  latest.current = { title, text, onDone };
  const done = useRef(false);
  const finish = (refocus = false) => {
    if (done.current) return;
    done.current = true;
    latest.current.onDone(latest.current.title, latest.current.text, refocus);
  };

  // A new card stays hidden until the canvas has measured it, so keep trying for a moment.
  useEffect(() => {
    let frame = 0, tries = 0;
    const take = () => {
      const box = field === 'text' ? textBox.current : titleBox.current;
      if (!box) return;
      box.focus({ preventScroll: true });
      if (document.activeElement === box) box.setSelectionRange(box.value.length, box.value.length);
      else if (tries++ < 30) frame = requestAnimationFrame(take);
    };
    take();
    return () => cancelAnimationFrame(frame);
  }, [field]);
  // If the card goes away mid-edit without losing focus first, keep what was typed.
  useEffect(() => () => {
    const now = latest.current;
    if (!done.current && (now.title !== card.title || now.text !== card.text)) now.onDone(now.title, now.text, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); e.stopPropagation(); finish(true); }
    else if (e.key === 'Enter' && e.target === titleBox.current) { e.preventDefault(); textBox.current?.focus(); }
  };
  const fit = (el: HTMLTextAreaElement | null) => { if (el) { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; } };
  return (
    <div className="card-editor nodrag nopan nowheel" onKeyDown={keys} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) finish(); }}>
      <textarea ref={(el) => { titleBox.current = el; fit(el); }} rows={1} className="card-title-input" aria-label="Card title" placeholder={card.type === 'step' ? 'What needs doing?' : card.type === 'question' ? 'What don’t you know yet?' : card.type === 'decision' ? 'What did you decide?' : 'Title'} value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea ref={(el) => { textBox.current = el; fit(el); }} rows={2} aria-label="Card text" placeholder={card.type === 'list' ? 'One item per line' : card.type === 'link' ? 'Paste a link' : card.type === 'step' ? 'Any detail that helps' : 'Write anything'} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}
