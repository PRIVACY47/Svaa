// Recording lives outside the screens, so it carries on while someone works elsewhere in the app.
import { useStore } from '../lib/store';
import { pickOut, suggest } from '../lib/sort';
import type { Speaker } from '../lib/types';
import { cleanText, downsample, loudness, Segmenter, soundBars, takeBatch, type Piece } from './audio';
import { models, type FromWorker, type Quality, type ToWorker } from './messages';
import { idle, useRecorder } from './recording';

export interface Options { other: string; mic: boolean; computer: boolean; language: string; quality: Quality }

/** Collects the small blocks the audio engine produces into larger ones. */
const tap = `registerProcessor('svaa-tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(4096); this.used = 0; }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) for (let i = 0; i < channel.length; i++) {
      this.block[this.used++] = channel[i];
      if (this.used === this.block.length) { this.port.postMessage(this.block.slice()); this.used = 0; }
    }
    return true;
  }
});`;

let worker: Worker | null = null;
let context: AudioContext | null = null;
let streams: MediaStream[] = [];
let segmenters: Segmenter[] = [];
let pending: Piece[] = [];
let current: { id: number; speaker: Speaker; at: number } | null = null;
let nextJob = 0;
/** How loud each quarter of a second was, for drawing the sound afterwards. */
let heard: number[] = [];
let loudest = 0, lastBeat = 0;

const post = (message: ToWorker, transfer: Transferable[] = []) => worker?.postMessage(message, transfer);

function stopCapture() {
  streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  streams = [];
  void context?.close();
  context = null;
}

function end() {
  stopCapture();
  worker?.terminate();
  worker = null;
  pending = [];
  current = null;
  segmenters = [];
}

/** Gives the transcriber its next stretch, once it is free. */
function pump() {
  if (!current && pending.length) {
    const { speaker, at, samples } = takeBatch(pending);
    current = { id: ++nextJob, speaker, at };
    const { language } = useStore.getState().calls.find((m) => m.id === useRecorder.getState().callId)!;
    post({ type: 'transcribe', id: current.id, audio: samples, language }, [samples.buffer]);
  }
  useRecorder.setState({ waiting: pending.length + (current ? 1 : 0) });
}

function finishIfDone() {
  const { status } = useRecorder.getState();
  if (status !== 'finishing' || current || pending.length) return;
  end();
  wrapUp();
}

function beat(level: number) {
  loudest = Math.max(loudest, level);
  if (performance.now() - lastBeat < 240) return;
  lastBeat = performance.now();
  heard.push(loudest);
  loudest = 0;
  const top = Math.max(0.05, ...heard.slice(-120));
  useRecorder.setState({ levels: heard.slice(-48).map((v) => Math.min(1, v / top)) });
}

const dropIfEmpty = (id: string) => {
  const { calls, removeCall } = useStore.getState();
  const call = calls.find((c) => c.id === id);
  if (call && !call.lines.length && !call.notes.trim()) removeCall(id);
};

/** When everything is written down: work out which project it is about, and pick out what to keep. */
function wrapUp() {
  const { callId, since } = useRecorder.getState();
  const { calls, projects, people, editCall } = useStore.getState();
  const call = calls.find((c) => c.id === callId);
  useRecorder.setState({ ...idle, note: 'saved' });
  if (!call) return;
  const seconds = Math.max(1, Math.round(heard.length / 4), call.lines.at(-1)?.at ?? 0, call.seconds || (heard.length ? 0 : Math.round((Date.now() - since) / 1000)));
  const project = suggest(`${call.other} ${call.lines.map((l) => l.text).join(' ')} ${call.notes}`, projects, people)?.project.id ?? null;
  editCall(call.id, { seconds, sound: soundBars(heard), project, kept: pickOut({ ...call, project }, people) });
  dropIfEmpty(call.id);
}

function receive({ data }: MessageEvent<FromWorker>) {
  if (data.type === 'progress') useRecorder.setState({ percent: data.percent });
  else if (data.type === 'ready') useRecorder.setState({ percent: null, ready: true });
  else if (data.type === 'failed' && data.id === undefined) {
    const { callId } = useRecorder.getState();
    end();
    if (callId) dropIfEmpty(callId);
    useRecorder.setState({ ...idle, error: `The speech model could not be loaded. Check your connection and try again. (${data.message})` });
  } else {
    const job = current;
    const { callId } = useRecorder.getState();
    if (!job || job.id !== data.id || !callId) return;
    current = null;
    if (data.type === 'failed') useRecorder.setState({ error: `One part could not be written down. (${data.message})` });
    else {
      const text = cleanText(data.text);
      if (text) useStore.getState().addLine(callId, { id: crypto.randomUUID(), speaker: job.speaker, at: job.at, text });
    }
    pump();
    finishIfDone();
  }
}

function listen(stream: MediaStream, speaker: Speaker) {
  const audio = context!;
  const segmenter = new Segmenter((segment) => {
    pending.push({ speaker, ...segment });
    pump();
  });
  segmenters.push(segmenter);
  const node = new AudioWorkletNode(audio, 'svaa-tap', { numberOfOutputs: 1 });
  node.port.onmessage = (e: MessageEvent<Float32Array>) => {
    if (useRecorder.getState().status !== 'recording') return;
    segmenter.push(downsample(e.data, audio.sampleRate));
    beat(loudness(e.data));
  };
  const silent = new GainNode(audio, { gain: 0 }); // keeps the node running without playing anything back
  audio.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(node).connect(silent).connect(audio.destination);
}

const refused = (e: unknown) => e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'AbortError');

export async function start(options: Options) {
  if (useRecorder.getState().status !== 'idle') return;
  useRecorder.setState({ ...idle, status: 'starting' });
  const sources: [Speaker, MediaStream][] = [];
  try {
    // The screen picker must come first: browsers only allow it straight after a click.
    if (options.computer) {
      const shared = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false } });
      streams.push(shared);
      if (!shared.getAudioTracks().length) {
        throw new Error('No computer audio was shared. Choose the entire screen or the meeting tab, and turn on “Also share audio”.');
      }
      sources.push(['others', shared]);
    }
    if (options.mic) {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streams.push(mic);
      sources.push(['me', mic]);
    }
    context = new AudioContext();
    const url = URL.createObjectURL(new Blob([tap], { type: 'text/javascript' }));
    await context.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    await context.resume();
  } catch (e) {
    end();
    useRecorder.setState({
      ...idle,
      error: refused(e) ? 'Recording was not allowed. Choose your sources and try again.' : e instanceof Error ? e.message : 'Recording could not start.',
    });
    return;
  }

  worker = new Worker(new URL('./whisper.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = receive;
  worker.onerror = () => receive({ data: { type: 'failed', message: 'the transcriber stopped' } } as MessageEvent<FromWorker>);
  post({ type: 'load', model: models[options.quality].id });

  const now = Date.now();
  const time = new Date(now).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const callId = useStore.getState().addCall({ language: options.language, other: options.other, title: options.other ? `Call with ${options.other}` : options.computer ? `Call at ${time}` : `Voice note at ${time}` });
  heard = [];
  useRecorder.setState({ callId, since: now });
  for (const [speaker, stream] of sources) listen(stream, speaker);
  // "Stop sharing" in the browser's own bar ends that source.
  for (const [speaker, stream] of sources) {
    stream.getTracks().forEach((track) => track.addEventListener('ended', () => {
      const left = useRecorder.getState().sources.filter((s) => s !== speaker);
      useRecorder.setState({ sources: left });
      if (!left.length) stop();
    }));
  }
  useRecorder.setState({ status: 'recording', percent: 0, sources: sources.map(([s]) => s) });
}

export function stop() {
  if (useRecorder.getState().status !== 'recording') return;
  segmenters.forEach((s) => s.flush());
  stopCapture();
  useRecorder.setState({ status: 'finishing', sources: [] });
  finishIfDone();
}

/** Gives up on anything still waiting. What is already written stays. */
export function discardRest() {
  end();
  wrapUp();
}
