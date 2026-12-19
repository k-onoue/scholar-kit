import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, readFileSync, lstatSync, mkdirSync, copyFileSync } from 'node:fs';

const vault = fileURLToPath(new URL('../../WebsiteCMS/', import.meta.url));
const folder = join(vault, '.obsidian', 'plugins', 'website-tools');
for (const dir of [join(vault, '.obsidian'), join(vault, '.obsidian/plugins')]) {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw Error('Check the Obsidian settings folder.');
}
if (
  !lstatSync(vault).isDirectory() ||
  !lstatSync(join(vault, 'Admin.md')).isFile() ||
  !lstatSync(join(vault, 'Articles')).isDirectory()
)
  throw Error('Check that WebsiteCMS contains Admin.md and the Articles folder.');
const existing = lstatSync(folder, { throwIfNoEntry: false });
if (
  existing &&
  (!existing.isDirectory() ||
    JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8')).id !== 'website-tools')
)
  throw Error('Check the WebsiteCMS plugin installation folder.');
mkdirSync(folder, { recursive: true });
for (const name of ['manifest.json', 'main.js', 'styles.css']) {
  const path = join(folder, name);
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error('Cannot install the plugin through a symbolic link.');
  copyFileSync(fileURLToPath(new URL(name, import.meta.url)), path);
}
const runtime = join(folder, 'runtime.json');
if (lstatSync(runtime, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error('Replace the runtime.json symbolic link with a regular file.');
writeFileSync(runtime, JSON.stringify({ node: process.execPath }) + '\n');
console.log(folder);
