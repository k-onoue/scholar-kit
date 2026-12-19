// Refresh derived files for Vite. Building the web never invokes TeX or changes the vault.
import { compile, readSource } from './source.mjs';
import { changes, writeSnapshot, verifySnapshot } from './snapshot.mjs';
import { cvPath } from './profile.mjs';

const state = readSource();
const originalImages = [];
const files = compile(state, undefined, originalImages);
files.delete(cvPath);
for (const path of originalImages)
  console.warn('WebP に変換できませんでした。撮影情報を含む原本で公開されます', path);
const diff = changes(state.project, files);
if (diff.write.length || diff.remove.length) writeSnapshot(state.project, files, diff);
verifySnapshot(state.project);
await import('./generate-site.js');
