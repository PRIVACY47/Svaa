// A view-only link without a server: the project itself is packed into the link. With a password,
// it is locked first, so the link alone is not enough to read it.
import type { Person, Project } from './types';

export interface Shared { project: Project; people: { id: string; name: string; role: string }[]; from: string; copy: boolean; at: number }

const bytes = async (stream: ReadableStream) => new Uint8Array(await new Response(stream).arrayBuffer());
const through = (data: Uint8Array, by: CompressionStream | DecompressionStream) => bytes(new Blob([data as BlobPart]).stream().pipeThrough(by as unknown as TransformStream));
function toText(data: Uint8Array) {
  let raw = '';
  for (let i = 0; i < data.length; i += 8192) raw += String.fromCharCode(...data.subarray(i, i + 8192));
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const fromText = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function lock(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: 210_000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** What a reader gets: the work itself. Your note to yourself, history, e-mail addresses and calls stay out of it. */
export function forReaders(p: Project): Project {
  const { note: _note, ...rest } = p;
  return {
    ...rest, history: [], opened: 0, before: undefined,
    files: p.files.map(({ preview: _preview, ...f }) => f),
    phases: p.phases.map((phase) => ({ ...phase, cards: phase.cards.map(({ from: _from, preview, ...c }) => ({ ...c, ...(preview && preview.length < 4000 && { preview }) })) })),
  };
}

export async function pack(p: Project, people: Person[], options: { from: string; copy: boolean; password?: string }) {
  const named = people.filter((x) => p.people.some((m) => m.id === x.id) || p.phases.some((f) => f.cards.some((c) => c.who === x.id))).map(({ id, name, role }) => ({ id, name, role }));
  const shared: Shared = { project: forReaders(p), people: named, from: options.from, copy: options.copy, at: Date.now() };
  const small = await through(new TextEncoder().encode(JSON.stringify(shared)), new CompressionStream('deflate-raw'));
  if (!options.password) return `0${toText(small)}`;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(options.password, salt), small as BufferSource));
  const all = new Uint8Array(28 + shut.length);
  all.set(salt); all.set(iv, 16); all.set(shut, 28);
  return `1${toText(all)}`;
}
export const isLocked = (payload: string) => payload.startsWith('1');

/** Opens a packed project. Throws when the link is broken or the password is wrong. */
export async function unpack(payload: string, password = ''): Promise<Shared> {
  let data = fromText(payload.slice(1));
  if (isLocked(payload)) {
    data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(16, 28) }, await lock(password, data.slice(0, 16)), data.slice(28)));
  }
  const shared = JSON.parse(new TextDecoder().decode(await through(data, new DecompressionStream('deflate-raw')))) as Shared;
  if (!shared?.project?.phases?.length) throw new Error('Not a Svaa project');
  return shared;
}
