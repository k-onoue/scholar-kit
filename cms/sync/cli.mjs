import { pdfPath } from './pdf.mjs';
import { plan, sync, preview } from './pipeline.mjs';
import { readSource } from './source.mjs';
const [cmd, ...args] = process.argv.slice(2);
try {
  const state = readSource();
  if (cmd === 'preview') {
    const originalImages = [];
    console.log('ローカルプレビュー（Ctrl+C で終了）', await preview(state, args[0], false, originalImages));
    for (const path of originalImages) console.warn('WebP に変換できないため元の形式で使用します', path);
  } else {
    const { diff, stamp, pdf, format, originalImages } = plan(state);
    console.log('Obsidian → サイト', state.base);
    for (const path of originalImages) console.warn('元の画像を撮影情報も含めて書き出します', path);
    for (const key of format) console.log('整形', key, '（Obsidian）');
    for (const key of diff.write) console.log('+', key);
    for (const key of diff.remove) console.log('-', key);
    if (pdf) console.log('+', pdfPath, '（ローカルのみ）');
    if (!format.length && !diff.write.length && !diff.remove.length && !pdf)
      console.log('書き出し済みです');
    if (cmd === 'sync') {
      await sync(state, stamp, args.includes('--allow-removals'));
      console.log('ローカルへの書き出し完了。公開操作はしていません。');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
