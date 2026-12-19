import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { stringify } from 'yaml';
import { inside, postFolder, vault } from './source.mjs';
import { profileData, profilePath, lists } from './data.mjs';
import { requireValue as check } from './catalog.mjs';

export function draft(kind, title, opts = {}, base = vault) {
  check(
    (kind === 'posts' || Object.hasOwn(lists, kind)) &&
      typeof title === 'string' && title.trim() && title.length <= 400,
    'Enter a title of up to 400 characters.',
  );
  const now = new Date();
  const date =
    opts.date || new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  check(
    /^\d{4}-\d\d-\d\d$/.test(date) && new Date(date).toISOString().slice(0, 10) === date,
    'Enter a valid date in YYYY-MM-DD format.',
  );
  const common = { date, published: false, homepage: true };
  if (kind !== 'posts') {
    const previous = readFileSync(inside(base, profilePath), 'utf8');
    const { doc } = profileData(previous);
    const item = kind === 'news'
      ? { title, ...common, end_date: null, pinned: false }
      : { name: title, description: '', ...common, url: '', repository: '' };
    if (!doc.has(lists[kind])) doc.set(lists[kind], doc.createNode([]));
    const list = doc.get(lists[kind]);
    list.flow = false;
    list.items.unshift(doc.createNode(item));
    return { path: profilePath, previous, text: doc.toString({ lineWidth: 0 }) };
  }
  const short =
    (opts.slug || title)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/['"]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 65)
      .replace(/^-+|-+$/g, '') || 'post';
  const stem = date.replaceAll('-', '') + '_' + short;
  let slug = stem,
    i = 1;
  const path = () => postFolder + '/' + slug + '.md';
  while (existsSync(inside(base, path()))) slug = stem + '-' + ++i;
  const meta = {
    title,
    slug,
    ...common,
    summary: opts.summary || '',
    lang: 'en',
    tags: opts.tags || [],
    pinned: !!opts.pinned,
  };
  return { path: path(), text: '---\n' + stringify(meta, { lineWidth: 0 }) + '---\n\n' };
}

export function createNote(kind, title, opts = {}, base = vault) {
  check(kind === 'posts', 'Use New Draft in Obsidian to update a YAML list.');
  const { path, text } = draft(kind, title, opts, base);
  writeFileSync(inside(base, path), text, { flag: 'wx' });
  return path;
}
