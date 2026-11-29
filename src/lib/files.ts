import { IMAGE_TYPE, type DraftFile } from './build';

/** A small data URL, so previews survive a reload without filling browser storage. */
async function thumbnail(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/webp', 0.75);
  } catch {
    return undefined; // Unreadable image: keep the reference without a preview.
  }
}

/** Only the name, size and a thumbnail are kept; file contents stay on the device. */
export async function readFiles(files: Iterable<File>): Promise<DraftFile[]> {
  return Promise.all([...files].map(async (file) => ({
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
    preview: IMAGE_TYPE.test(file.type) ? await thumbnail(file) : undefined,
  })));
}

export const sameFile = (a: DraftFile, b: DraftFile) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
