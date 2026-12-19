import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, readFileSync, lstatSync, mkdirSync, copyFileSync } from 'node:fs';
import { installGuide } from './guide.mjs';

const vault = fileURLToPath(new URL('../../Website/', import.meta.url));
const folder = join(vault, '.obsidian', 'plugins', 'website-tools');
for (const dir of [join(vault, '.obsidian'), join(vault, '.obsidian/plugins')]) {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw Error('Obsidian の設定フォルダを確認してください。');
}
if (
  !lstatSync(vault).isDirectory() ||
  !lstatSync(join(vault, 'Admin.md')).isFile() ||
  !lstatSync(join(vault, 'Articles')).isDirectory()
)
  throw Error('サイトの Website フォルダを確認してください');
const existing = lstatSync(folder, { throwIfNoEntry: false });
if (
  existing &&
  (!existing.isDirectory() ||
    JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8')).id !== 'website-tools')
)
  throw Error('インストール先を確認してください');
mkdirSync(folder, { recursive: true });
for (const name of ['manifest.json', 'main.js', 'styles.css']) {
  const path = join(folder, name);
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error('リンク先への書き込みを中止しました');
  copyFileSync(fileURLToPath(new URL(name, import.meta.url)), path);
}
const runtime = join(folder, 'runtime.json');
if (lstatSync(runtime, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error('runtime.json を確認してください。');
writeFileSync(runtime, JSON.stringify({ node: process.execPath }) + '\n');
installGuide(vault);
console.log(folder);
