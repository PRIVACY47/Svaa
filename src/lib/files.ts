import { uid } from './work';
import type { FileRow } from './types';

export const IMAGE_TYPE = /^image\/(png|jpeg|gif|webp|svg\+xml)$/;
export interface AddedFile { name: string; size: number; sizeText: string; type: string; lastModified: number; preview?: string; source?: File }
/** The largest file Svaa keeps. */
export const MAX_FILE = 50 * 1024 * 1024;

export const sizeText = (size: number) => (size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`);

/** A small copy of a picture, so previews survive a reload without filling the browser's storage. */
async function thumbnail(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/webp', 0.75);
  } catch {
    return undefined; // Unreadable picture: keep its name without a preview.
  }
}

/** Reads what was chosen. The file itself goes along when it is small enough to keep. */
export async function readFiles(files: Iterable<File>): Promise<AddedFile[]> {
  return Promise.all([...files].map(async (file) => ({
    name: file.name, size: file.size, sizeText: sizeText(file.size), type: file.type, lastModified: file.lastModified,
    preview: IMAGE_TYPE.test(file.type) ? await thumbnail(file) : undefined,
    ...(file.size <= MAX_FILE && { source: file }),
  })));
}
export const sameFile = (a: AddedFile, b: AddedFile) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/* ---------- The files themselves, kept in this browser beside the workspace ---------- */
const open = () => new Promise<IDBDatabase>((done, fail) => {
  const request = indexedDB.open('svaa.files', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('files');
  request.onsuccess = () => done(request.result);
  request.onerror = () => fail(request.error);
});
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  try {
    return await new Promise<T>((done, fail) => {
      const request = work(db.transaction('files', mode).objectStore('files'));
      request.onsuccess = () => done(request.result);
      request.onerror = () => fail(request.error);
    });
  } finally { db.close(); }
}
export const keepFile = (id: string, file: File) => run('readwrite', (s) => s.put(file, id)).then(() => true, () => false);
export const keptFiles = () => run('readonly', (s) => s.getAllKeys()).then((keys) => keys.map(String), () => [] as string[]);
/** Lets go of files no project mentions any more. */
export async function tidyFiles(used: string[]) {
  for (const id of await keptFiles()) if (!used.includes(id)) await run('readwrite', (s) => s.delete(id)).catch(() => {});
}
/** Saves a kept file to the person's downloads, under its own name. */
export async function saveFile(row: Pick<FileRow, 'id' | 'name'>) {
  const file = await run<File | undefined>('readonly', (s) => s.get(row.id)).catch(() => undefined);
  if (!file) return false;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = row.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}
/** The row for a new file. Its contents are saved alongside. */
export function fileRow(f: AddedFile, by = 'You', at = Date.now()): FileRow {
  const id = uid();
  if (f.source) void keepFile(id, f.source);
  return { id, name: f.name, size: f.sizeText, by, at, ...(f.preview && { preview: f.preview }) };
}
