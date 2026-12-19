// One image on stdin, only encoded WebP bytes on stdout. The source note,
// original filename and camera metadata are never passed on the command line.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

let data = readFileSync(0);
const ext = process.argv[2];
if (['heic', 'heif', 'bmp'].includes(ext)) {
  // The bundled libvips handles AVIF but lacks the HEVC decoder for iPhone HEIC.
  // Use the primary frame, not HEIF depth maps or thumbnails.
  const format = ext === 'bmp' ? 'bmp' : 'heic';
  data = execFileSync('magick', [
    format + ':-[0]', '-auto-orient', '-colorspace', 'sRGB', '-strip', 'png:-',
  ], { input: data, maxBuffer: 256 * 1024 * 1024, timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
}

const animated = ext === 'gif' || ext === 'webp';
const image = sharp(data, { animated, failOn: 'error' });
const meta = await image.metadata();
if (meta.format === 'webp' && !meta.exif && !meta.xmp && !meta.iptc) {
  process.stdout.write(data);
} else {
  if (!animated || !(meta.pages > 1)) image.autoOrient();
  process.stdout.write(await image.webp({ quality: 85 }).toBuffer());
}
