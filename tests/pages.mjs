// Offline checks for the project Pages artifact. Run before uploading any files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inspectPublic } from '../cms/publish/check.mjs';
import { demoFolder, demoUrl } from '../cms/sync/settings.mjs';
import { readSource, root } from '../cms/sync/source.mjs';

const state = readSource(join(root, 'WebsiteCMS'));
const folder = join(root, demoFolder);
const { files, posts } = inspectPublic(folder, state);
const read = file => readFileSync(join(folder, file), 'utf8');
const home = new URL(demoUrl + '/');
const post = 'blog/20251018_riverside/';
assert.equal(home.href, 'https://k-onoue.github.io/scholar-kit/');
assert.deepEqual(posts, ['20251018_riverside']);
assert.deepEqual(files.filter(f => f.startsWith('blog/')), [
  post + 'heart-stone.webp', post + 'index.html', post + 'river.webp',
]);
assert.equal(files.filter(f => /\/photo-\d+\.[\w-]+\.webp$/.test(f)).length, 3);

function checkLink(value, from) {
  const url = new URL(value, new URL(from, home));
  // The footer intentionally credits the author at a different site on this host.
  if (value === 'https://k-onoue.github.io/' || url.origin !== home.origin) return;
  assert.ok(url.pathname.startsWith(home.pathname), `${from} escapes the demo at ${value}`);
  const path = url.pathname.slice(home.pathname.length);
  const target = url.pathname.endsWith('/') ? path + 'index.html' : path;
  assert.ok(files.includes(target), `${from} links to missing file ${target}`);
  if (url.hash) assert.ok(read(target).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), value);
}

for (const file of files) {
  if (file.endsWith('.html')) {
    for (const [, value] of read(file).matchAll(/\b(?:href|src)="([^"]+)"/g)) checkLink(value, file);
  }
  if (file.endsWith('.css')) {
    for (const [, value] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) checkLink(value, file);
  }
  if (/\.(html|js|json|webmanifest|xml|txt)$/.test(file)) {
    assert.doesNotMatch(read(file), /19990724_template|Spatial reasoning, sketch maps|WebsiteCMS\/\.obsidian/);
  }
}
const manifest = JSON.parse(read('site.webmanifest'));
for (const path of [manifest.start_url, manifest.scope, ...manifest.icons.map(icon => icon.src)]) {
  checkLink(path, 'site.webmanifest');
}
assert.ok(read('index.html').includes('Your Name'));
assert.ok(read('index.html').includes(`href="${home.pathname}${post}"`));
assert.ok(read(post + 'index.html').includes(`href="${home.pathname}#posts"`));
assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]),
  [home.href, home.href + post]);
assert.ok(read('robots.txt').includes('Sitemap: ' + home.href + 'sitemap.xml'));
console.log(`Verified ${files.length} public files, local links, assets and sitemap for ${home.href}`);
