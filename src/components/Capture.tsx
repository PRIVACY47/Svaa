import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { canDictate, useDictation } from '../lib/dictation';
import { useStore } from '../lib/store';
import { Icon } from './Icon';

export const ideaTags = ['Loose idea', 'Client work', 'LinkedIn post', 'Talk', 'Product idea'];

/** Bars that sway while the microphone is open. Decorative. */
export function Wave({ on }: { on: boolean }) {
  return (
    <span className={`wave ${on ? 'wave-on' : ''}`} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}
    </span>
  );
}

/**
 * Type or speak a thought, give it a label if you like, and save it.
 * Nothing here asks where the thought belongs.
 */
export function CaptureBox({ onSaved, autoFocus = false, listenOnOpen = false, size = 'md' }: {
  onSaved?: () => void;
  autoFocus?: boolean;
  listenOnOpen?: boolean;
  size?: 'md' | 'lg';
}) {
  const addThought = useStore((s) => s.addThought);
  const notify = useStore((s) => s.notify);
  const [text, setText] = useState('');
  const [tag, setTag] = useState(ideaTags[0]);
  const box = useRef<HTMLTextAreaElement>(null);
  const voice = useDictation((piece) => setText((now) => (now.trim() ? `${now.trimEnd()} ${piece}` : piece)));

  useEffect(() => {
    if (autoFocus) box.current?.focus();
    if (listenOnOpen && canDictate) voice.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = (event?: FormEvent) => {
    event?.preventDefault();
    const value = [text.trim(), voice.interim].filter(Boolean).join(' ');
    if (!value) { box.current?.focus(); return; }
    voice.stop();
    addThought(value, tag);
    notify('Saved to your ideas');
    setText('');
    onSaved?.();
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) save();
  };

  return (
    <form className={`capture capture-${size}`} onSubmit={save} onKeyDown={keys}>
      <label className="sr-only" htmlFor="capture-text">What’s on your mind?</label>
      <textarea id="capture-text" ref={box} className="capture-input" rows={size === 'lg' ? 3 : 4}
        placeholder={voice.listening ? 'Listening… speak naturally' : 'What’s on your mind? A thought, a link, half a sentence…'}
        value={text} onChange={(e) => setText(e.target.value)} />
      {voice.listening && (
        <p className="capture-live" aria-live="polite"><Wave on /> <span>{voice.interim || 'Listening…'}</span></p>
      )}
      {voice.error && <p role="alert" className="form-error mx-3 mb-2">{voice.error}</p>}
      <div className="capture-bar">
        <button type="button" className={`mic ${voice.listening ? 'mic-on' : ''}`} onClick={voice.toggle} disabled={!canDictate}
          aria-pressed={voice.listening} aria-label={voice.listening ? 'Stop voice typing' : 'Speak instead of typing'}
          title={canDictate ? undefined : 'Voice typing is not available in this browser. Try Chrome or Edge.'}>
          <Icon name={voice.listening ? 'stop' : 'mic'} size={17} />
        </button>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5" role="radiogroup" aria-label="Label (optional)">
          {ideaTags.slice(0, size === 'lg' ? 5 : 4).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={tag === t} data-state={tag === t ? 'checked' : 'unchecked'}
              className="chip-choice" onClick={() => setTag(t)}>{t}</button>
          ))}
        </div>
        <span className="hint hide-small">Ctrl Enter</span>
        <button type="submit" className="btn btn-primary btn-sm">Save idea</button>
      </div>
    </form>
  );
}
