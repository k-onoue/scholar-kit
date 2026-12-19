import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { atomic, inside } from '../sync/source.mjs';

const icons = [
  [16, 'favicon-16x16.png'],
  [32, 'favicon-32x32.png'],
  [180, 'apple-touch-icon.png'],
  [192, 'android-chrome-192x192.png'],
  [512, 'android-chrome-512x512.png'],
];

// ICO stores a directory of frames followed by their image data. Reuse
// the PNGs for the two small sizes and include a 48px frame for desktops.
function ico(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  for (const [i, [size, bytes]] of frames.entries()) {
    const entry = 6 + 16 * i;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4); // planes
    header.writeUInt16LE(32, entry + 6); // RGBA
    header.writeUInt32LE(bytes.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += bytes.length;
  }
  return Buffer.concat([header, ...frames.map(([, bytes]) => bytes)]);
}

export async function generateFavicons(project, source = inside(project, 'WebsiteCMS/favicon.png')) {
  let png;
  try {
    const image = sharp(readFileSync(source)).autoOrient().ensureAlpha();
    if ((await image.metadata()).format !== 'png') throw Error('Expected PNG');
    const sizes = [...icons.map(([size]) => size), 48];
    png = new Map(await Promise.all(sizes.map(async (size) => [
      size, await image.clone().resize(size, size, { fit: 'cover' }).png().toBuffer(),
    ])));
  } catch (cause) {
    throw Error('Use a readable PNG file for WebsiteCMS/favicon.png.', { cause });
  }

  const output = (name, bytes) => atomic(inside(project, 'site/static/' + name), bytes);
  for (const [size, name] of icons) output(name, png.get(size));
  output('favicon.ico', ico([16, 32, 48].map((size) => [size, png.get(size)])));
}
