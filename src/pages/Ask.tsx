import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnswerView } from '../components/Answer';
import { Icon } from '../components/Icon';
import { suggestions } from '../lib/ask';
import { canDictate, useDictation } from '../lib/dictation';
import { QUESTIONS, useStore } from '../lib/store';
import { useAsking, useWorld } from '../lib/useWorld';
import '../styles/answer.css';

/** Ask about every project at once. One answer at a time, joined to the work it came from. */
export function Ask() {
  const world = useWorld();
  const { turns, send } = useAsking();
  const asked = useStore((s) => s.asked);
  const all = turns[''] ?? [];
  const [picked, setPicked] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const turn = all.find((t) => t.id === picked) ?? all.at(-1);
  const voice = useDictation((piece) => setQ((now) => [now.trimEnd(), piece].filter(Boolean).join(' ')));
  useEffect(() => { setPicked(null); window.scrollTo(0, 0); }, [all.length]);
  const ask = (text: string) => { if (!text.trim()) return; voice.stop(); send(text); setQ(''); };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(q); };
  const used = asked.month === new Date().toISOString().slice(0, 7) ? asked.count : 0;
  const earlier = all.filter((t) => t !== turn).reverse();
  return (
    <div className="ask">
      <h1 className={turn ? 'sr-only' : ''}>{turn ? 'Svaa AI' : 'Ask, and it answers from your own work.'}</h1>
      <div aria-live="polite">{turn && <AnswerView key={turn.id} turn={turn} scope="" />}</div>
      {!turn && <ul className="ask-ideas" aria-label="Things to ask">{suggestions(world).slice(0, 6).map((s) => <li key={s}><button type="button" onClick={() => ask(s)}>{s}<Icon name="arrow" size={17} /></button></li>)}</ul>}
      {earlier.length > 0 && <section className="ask-earlier" aria-labelledby="earlier"><h2 id="earlier">Asked before</h2><ul>{earlier.map((t) => <li key={t.id}><button type="button" onClick={() => { setPicked(t.id); window.scrollTo(0, 0); }}>{t.q}</button></li>)}</ul></section>}
      <div className="ask-dock">
        <form className="bar" onSubmit={submit}>
          <div className="bar-row">
            {canDictate && <button type="button" className="bar-mic" data-on={voice.listening || undefined} aria-label={voice.listening ? 'Stop listening' : 'Ask by voice'} onClick={voice.toggle}><Icon name={voice.listening ? 'stop' : 'mic'} size={18} /></button>}
            <textarea ref={box} rows={1} autoFocus aria-label="Your question" placeholder={voice.listening ? voice.interim || 'Listening' : 'Ask about any project, call or file'} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q); } }} />
            <button type="submit" className="bar-go" aria-label="Ask" disabled={!q.trim()}><Icon name="arrowUp" size={18} /></button>
          </div>
        </form>
        <p>{voice.error || `${(QUESTIONS - used).toLocaleString()} of ${QUESTIONS.toLocaleString()} questions left this month`}</p>
      </div>
    </div>
  );
}
