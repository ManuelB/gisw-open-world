/**
 * Photos stay on the device and are not kept. Only a fingerprint of 64 bits remains, from which nobody can restore the picture.
 * It makes sure that the same photo does not count twice.
 */
export const FRESH_MINUTES = 10;
/** Compares neighbouring pixels of a 9 × 8 picture ("dHash") */
export function fingerprint(grey: ArrayLike<number>): string {
  let out = '';
  for (let y = 0; y < 8; y++) {
    let row = 0;
    for (let x = 0; x < 8; x++) row = row * 2 + (grey[y * 9 + x]! > grey[y * 9 + x + 1]! ? 1 : 0);
    out += row.toString(16).padStart(2, '0');
  }
  return out;
}
export type Photo = { print: string } | 'old' | 'empty' | 'broken';
export async function inspect(file: File, now = Date.now()): Promise<Photo> {
  if (Math.abs(now - file.lastModified) > FRESH_MINUTES * 60_000) return 'old';
  try {
    const image = await createImageBitmap(file), canvas = Object.assign(document.createElement('canvas'), { width: 9, height: 8 }), c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, 0, 0, 9, 8);
    image.close();
    const { data } = c.getImageData(0, 0, 9, 8), grey = Array.from({ length: 72 }, (_, i) => data[i * 4]! * 0.3 + data[i * 4 + 1]! * 0.59 + data[i * 4 + 2]! * 0.11);
    if (Math.max(...grey) - Math.min(...grey) < 12) return 'empty'; // a finger in front of the lens
    return { print: fingerprint(grey) };
  } catch { return 'broken'; }
}
