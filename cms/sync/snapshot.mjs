import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { inside, hash, json, atomic, note } from './source.mjs';
import { bibliographyPath, requireValue as check } from './catalog.mjs';
import { cvPath } from './profile.mjs';
import { imageName } from '../images/article-images.mjs';

const lock = 'site/content/website.lock.json';
function managed(name) {
  return (
    name === cvPath ||
    name === bibliographyPath ||
    /^site\/content\/(?:home|news|software)\.json$|^site\/content\/posts\/[\w-]+\.md$/i.test(name) ||
    (/^site\/static\/blog\/[\w-]+\/[\w.~-]+$/.test(name) && imageName.test(name.split('/').pop()))
  );
}

export function manifest(files) {
  return Object.fromEntries([...files.keys()].sort().map((key) => [key, hash(files.get(key))]));
}

export function verifySnapshot(root) {
  const prior = JSON.parse(readFileSync(inside(root, lock), 'utf8'));
  check(Object.hasOwn(prior, bibliographyPath), 'The export record is missing ' + bibliographyPath);
  for (const name of ['home', 'news', 'software']) {
    check(Object.hasOwn(prior, 'site/content/' + name + '.json'), 'The export record is missing ' + name);
  }
  for (const [path, digest] of Object.entries(prior)) {
    check(
      managed(path) && hash(readFileSync(inside(root, path))) === digest,
      'Review the changes to the generated file at ' + path,
    );
    if (path.endsWith('.md')) {
      const n = note(path, readFileSync(inside(root, path), 'utf8'));
      check(n.meta.published === true, 'Found a draft in the export at ' + path);
    }
  }
  for (const dir of ['site/content/posts', 'site/static/blog']) {
    const full = inside(root, dir);
    if (!existsSync(full)) continue;
    for (const f of readdirSync(full, { recursive: true, withFileTypes: true })) {
      if (f.name === '.DS_Store' || f.isDirectory()) continue;
      const path = join(f.parentPath ?? f.path, f.name).slice(join(root, '/').length);
      check(Object.hasOwn(prior, path), 'Found an unmanaged file at ' + path);
    }
  }
  return prior;
}
export function changes(root, files) {
  // A fresh download has no generated snapshot. Never adopt unknown files.
  if (!existsSync(inside(root, lock))) {
    for (const path of files.keys()) {
      check(!existsSync(inside(root, path)), 'Existing data at the export destination prevents writing ' + path);
    }
    return { write: [...files.keys()], remove: [] };
  }
  const prior = verifySnapshot(root);
  const next = manifest(files);
  return {
    write: Object.keys(next).filter((path) => prior[path] !== next[path]),
    remove: Object.keys(prior).filter((path) => !Object.hasOwn(next, path)),
  };
}
export function writeSnapshot(root, files, plan = { write: [...files.keys()], remove: [] }) {
  for (const path of plan.write) {
    check(managed(path), 'Cannot export to an unmanaged path at ' + path);
    atomic(inside(root, path), files.get(path));
  }
  for (const path of plan.remove) {
    check(managed(path), 'Cannot remove an unmanaged file at ' + path);
    rmSync(inside(root, path));
  }
  atomic(inside(root, lock), json(manifest(files)));
}
