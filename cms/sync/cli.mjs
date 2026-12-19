import { pdfPath } from './pdf.mjs';
import { plan, sync, preview } from './pipeline.mjs';
import { readSource } from './source.mjs';
const [cmd, ...args] = process.argv.slice(2);
try {
  const state = readSource();
  if (cmd === 'preview') {
    const originalImages = [];
    console.log('Local preview (press Ctrl+C to stop)', await preview(state, args[0], false, originalImages));
    for (const path of originalImages) console.warn('WebP conversion failed. Using the original image for', path);
  } else {
    const { diff, stamp, pdf, format, originalImages } = plan(state);
    console.log('Obsidian → website', state.base);
    for (const path of originalImages) console.warn('Exporting the original image with any embedded metadata from', path);
    for (const key of format) console.log('Format', key, '(Obsidian)');
    for (const key of diff.write) console.log('+', key);
    for (const key of diff.remove) console.log('-', key);
    if (pdf) console.log('+', pdfPath, '(local only)');
    if (!format.length && !diff.write.length && !diff.remove.length && !pdf)
      console.log('The local export is up to date.');
    if (cmd === 'sync') {
      await sync(state, stamp, args.includes('--allow-removals'));
      console.log('Local export complete. Nothing was published.');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
