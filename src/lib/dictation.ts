import { useCallback, useEffect, useRef, useState } from 'react';

/* The browser's own speech recognition (Chrome, Edge, Safari). Not in every TypeScript lib yet. */
interface Alternative { transcript: string }
interface Result { isFinal: boolean; 0: Alternative }
interface ResultEvent { resultIndex: number; results: ArrayLike<Result> }
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: ResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type Constructor = new () => Recognition;

const Speech = (globalThis as unknown as { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor }).SpeechRecognition
  ?? (globalThis as unknown as { webkitSpeechRecognition?: Constructor }).webkitSpeechRecognition;

export const canDictate = !!Speech;

const messages: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it from the address bar, or type instead.',
  'service-not-allowed': 'Voice typing is turned off in this browser. You can type instead.',
  'no-speech': 'Nothing heard. Tap the microphone and try again.',
  'audio-capture': 'No microphone was found.',
  network: 'Voice typing needs a connection. You can type instead.',
};

/**
 * Speak and the words land in the box, like a dictation app. Finished phrases
 * go to onText; the phrase still being heard is returned as `interim`.
 * Speech is handled by the browser's own service, which may send audio to its maker.
 */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recognition = useRef<Recognition | null>(null);
  const latest = useRef(onText);
  latest.current = onText;

  const stop = useCallback(() => recognition.current?.stop(), []);
  const start = useCallback(() => {
    if (!Speech || recognition.current) return;
    const r = new Speech();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language || 'en-GB';
    r.onresult = (event) => {
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) latest.current(result[0].transcript.trim());
        else pending += result[0].transcript;
      }
      setInterim(pending.trim());
    };
    r.onerror = (event) => { if (event.error !== 'aborted') setError(messages[event.error] ?? 'Voice typing stopped. You can type instead.'); };
    r.onend = () => { recognition.current = null; setListening(false); setInterim(''); };
    recognition.current = r;
    setError('');
    try {
      r.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setError('Voice typing could not start. You can type instead.');
    }
  }, []);

  useEffect(() => () => recognition.current?.abort(), []);

  return { listening, interim, error, start, stop, toggle: () => (recognition.current ? stop() : start()) };
}
