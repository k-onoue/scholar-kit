import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';

const encoder = fileURLToPath(new URL('./encode-image.mjs', import.meta.url));
export const imageName = /^[^/\\\x00-\x1f]+\.(?:avif|bmp|gif|heic|heif|jfif|jpe?g|png|svg|tiff?|webp)$/i;
const digest = (input) => createHash('sha256').update(input).digest('hex');

// Plan and sync recheck the same images several times in one short-lived process.
// Never cache by pathname: edits between review and publish must be detected.
const converted = new Map();
export function webp(data, ext) {
  const key = ext + ':' + digest(data);
  if (converted.has(key)) return converted.get(key);
  try {
    const output = execFileSync(process.execPath, [encoder, ext], {
      input: data, maxBuffer: 128 * 1024 * 1024, timeout: 45000, stdio: ['pipe', 'pipe', 'pipe'],
    });
    if (output.toString('ascii', 8, 12) !== 'WEBP') return null;
    converted.set(key, output);
    return output;
  } catch {
    return null;
  }
}

export function exportImage(name, data) {
  const suffix = extname(name);
  const ext = suffix.slice(1).toLowerCase();
  const encoded = webp(data, ext);
  const base = name.slice(0, -suffix.length);
  // Keep URLs portable even if a manually added image has spaces or a Japanese name.
  const stem = /^[\w.~-]{1,150}$/.test(base) ? base : 'image-' + digest(name).slice(0, 16);
  return { stem, suffix: encoded ? '.webp' : suffix, bytes: encoded || data, original: !encoded };
}
