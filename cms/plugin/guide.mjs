import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const digest = (text) => createHash('sha256').update(text).digest('hex');

// docs/guide.md is the only tracked copy. Translate repository links for
// Obsidian without moving the other project files into its vault.
export function installGuide(vault) {
  const source = new URL('../../docs/guide.md', import.meta.url);
  const target = join(vault, 'Guide.md');
  const markdown = readFileSync(source, 'utf8');
  const headings = new Map([...markdown.matchAll(/^#+ (.+)$/gm)].map(([, text]) =>
    ['#' + text.toLowerCase().replaceAll(' ', '-'), text]));
  const body = markdown.replace(/\]\((\.\.\/[^)\n]+|#[^)#\n]+)\)/g, (_, ref) => {
    if (ref.startsWith('#')) {
      if (!headings.has(ref)) throw Error('Check the heading in docs/guide.md: ' + ref);
      return '](#' + encodeURIComponent(headings.get(ref)) + ')';
    }
    if (ref.startsWith('../Website/') && !ref.endsWith('/'))
      return '](' + ref.slice('../Website/'.length) + ')';
    return '](' + new URL(ref, source).href + ')';
  });
  const next = body + '\n%% Generated from docs/guide.md · ' + digest(body) + ' %%\n';
  const file = lstatSync(target, { throwIfNoEntry: false });
  if (file) {
    if (!file.isFile()) throw Error('Check Website/Guide.md before installation.');
    const current = readFileSync(target, 'utf8');
    if (current === next) return;
    const mark = /\n%% Generated from docs\/guide\.md · ([a-f0-9]{64}) %%\n$/.exec(current);
    if (!mark || mark[1] !== digest(current.slice(0, mark.index)))
      throw Error('Website/Guide.md has local edits. Save them in docs/guide.md before regenerating it.');
  }
  writeFileSync(target, next);
}
