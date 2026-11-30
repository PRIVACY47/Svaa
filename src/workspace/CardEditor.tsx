import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Card } from '../lib/types';

export type EditField = 'title' | 'content';

/** Types straight onto a card. Leaving the card, or pressing Escape, keeps the text. */
export function CardEditor({ card, field, onDone }: {
  card: Card;
  field: EditField;
  onDone: (title: string, content: string, refocus: boolean) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [content, setContent] = useState(card.content);
  const titleBox = useRef<HTMLInputElement>(null);
  const contentBox = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({ title, content, onDone });
  latest.current = { title, content, onDone };
  const done = useRef(false);

  const finish = (refocus = false) => {
    if (done.current) return;
    done.current = true;
    latest.current.onDone(latest.current.title, latest.current.content, refocus);
  };

  // A new card stays hidden until the canvas has measured it, so keep trying for a moment.
  useEffect(() => {
    let frame = 0, tries = 0;
    const take = () => {
      const box = field === 'content' ? contentBox.current : titleBox.current;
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
    if (!done.current && (now.title !== card.title || now.content !== card.content)) now.onDone(now.title, now.content, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      e.stopPropagation();
      finish(true);
    } else if (e.key === 'Enter' && e.target === titleBox.current) {
      e.preventDefault();
      contentBox.current?.focus();
    }
  };

  return (
    <div className="card-editor nodrag nopan nowheel" onKeyDown={keys}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) finish(); }}>
      <input ref={titleBox} className="card-input card-input-title" aria-label="Card title" placeholder="Title"
        value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea ref={contentBox} className="card-input" aria-label="Card text" rows={Math.min(8, Math.max(3, content.split('\n').length))}
        placeholder={card.type === 'list' ? 'One item per line' : card.type === 'link' ? 'Paste a link' : 'Write anything…'}
        value={content} onChange={(e) => setContent(e.target.value)} />
    </div>
  );
}
