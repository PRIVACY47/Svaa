// Speech to text on this device. Audio never leaves the browser; only the model is downloaded.
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';
import engineScript from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import engine from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import type { FromWorker, ToWorker } from './messages';

// Use the engine shipped with the app, not a copy from a third-party CDN.
env.backends.onnx.wasm!.wasmPaths = {
  mjs: new URL(engineScript, location.href).href,
  wasm: new URL(engine, location.href).href,
};

const send = (message: FromWorker) => postMessage(message);
let model: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function load(id: string) {
  const files = new Map<string, { loaded: number; total: number }>();
  let shown = -1;
  model = pipeline('automatic-speech-recognition', id, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status !== 'progress' || !p.file || !p.total) return;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
      // Only the large files count, or the bar would jump to 100% on the first small one.
      const big = [...files.values()].filter((f) => f.total > 1e6);
      if (!big.length) return;
      const percent = Math.floor((big.reduce((n, f) => n + f.loaded, 0) / big.reduce((n, f) => n + f.total, 0)) * 100);
      if (percent > shown) { shown = percent; send({ type: 'progress', percent }); }
    },
  }) as Promise<AutomaticSpeechRecognitionPipeline>;
  model.then(() => send({ type: 'ready' }), (e) => send({ type: 'failed', message: String(e?.message ?? e) }));
}

addEventListener('message', ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'load') { load(data.model); return; }
  // One piece at a time, in the order they were spoken.
  queue = queue.then(async () => {
    try {
      const transcriber = await model!;
      const output = await transcriber(data.audio, { language: data.language, task: 'transcribe' });
      send({ type: 'result', id: data.id, text: Array.isArray(output) ? output[0].text : output.text });
    } catch (e) {
      send({ type: 'failed', id: data.id, message: e instanceof Error ? e.message : String(e) });
    }
  });
});
