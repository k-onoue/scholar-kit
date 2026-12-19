import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash, json, readSource } from '../sync/source.mjs';
import { imageName } from '../images/article-images.mjs';
import { requireValue as check } from '../sync/catalog.mjs';

const rootFiles = new Set([
  '.nojekyll', 'index.html', '404.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest',
  'LICENSE.txt', 'NOTICE.txt', 'THIRD-PARTY-NOTICES.txt',
  'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png',
  'android-chrome-192x192.png', 'android-chrome-512x512.png',
]);

// The public repository can contain only build output. Fail before sending any
// file if a symlink, unexpected path or unpublished post is present.
export function inspectPublic(dir, state) {
  const posts = state.records.posts.filter(n => n.meta.published === true).map(n => n.meta.slug);
  const addresses = [state.profileText.match(/^\s*email:\s*['"]?([^\s'"]+@[^\s'"]+)/m)?.[1]].filter(Boolean);
  const items = [];
  function walk(path = '') {
    const folder = join(dir, path);
    check(lstatSync(folder).isDirectory(), 'The export folder cannot be a symbolic link.');
    for (const f of readdirSync(folder, { withFileTypes: true })) {
      const name = path + f.name;
      if (f.name === '.DS_Store') continue;
      if (f.isDirectory() && !f.name.startsWith('.')) { walk(name + '/'); continue; }
      const [, slug, asset] = /^blog\/([\w-]+)\/([^/]+)$/.exec(name) || [];
      const page = posts.includes(slug) && (asset === 'index.html' || imageName.test(asset));
      const bundle = /^_app\/[\w./~-]+\.(?:js|json|css|woff2?|ttf|eot|svg|png|jpg|jpeg|webp|avif|gif)$/i.test(name);
      check(f.isFile() && !name.split('/').some(x => x === '.git') && (rootFiles.has(name) || page || bundle),
        'Unexpected file in the public export at ' + name);
      const bytes = readFileSync(join(dir, name));
      if (/\.(?:html|js|json|css|xml|txt)$/.test(name)) {
        const text = bytes.toString('utf8');
        check(!addresses.some(a => text.includes(a)) && !text.includes(state.base) && !text.includes(state.project),
          'Private information found in ' + name);
      }
      items.push([name, hash(bytes)]);
    }
  }
  walk();
  const names = items.map(([path]) => path);
  for (const file of ['index.html', '.nojekyll', ...posts.map(slug => 'blog/' + slug + '/index.html')])
    check(names.includes(file), 'Missing required output file at ' + file);
  return { files: names.sort(), posts, digest: hash(json(items.sort())) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const state = readSource();
  const result = inspectPublic(join(state.project, 'publish'), state);
  console.log(`Public files (${result.files.length}) · Posts (${result.posts.length})`);
}
