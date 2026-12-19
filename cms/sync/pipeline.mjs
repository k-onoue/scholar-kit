import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, existsSync, readFileSync, statSync, lstatSync, readdirSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { demoFolder } from './settings.mjs';
import { inspectPublic } from '../publish/check.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import sirv from 'sirv';
import { pdfPlan, pdfPath, renderCV } from './pdf.mjs';
import { cvPath } from './profile.mjs';
import { compile, readSource, hash, json, atomic, inside } from './source.mjs';
import { changes, writeSnapshot, manifest, verifySnapshot } from './snapshot.mjs';
import { bibliographyPath, requireValue as check } from './catalog.mjs';
import { profilePath } from './data.mjs';
import { formatBib, formatProfile } from './format.mjs';
import { generateFavicons } from '../images/favicon.mjs';

const run = promisify(execFile);
const temps = new Set();
function cleanup(path) {
  if (temps.delete(path)) rmSync(path, { recursive: true, force: true });
}
process.on('exit', () => {
  for (const p of temps) cleanup(p);
});
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => process.exit(0));

function prepare(state) {
  const originalImages = [];
  const files = compile(state, undefined, originalImages);
  const bib = formatBib(state.bib);
  const edits = [
    { path: profilePath, original: state.profileText, text: formatProfile(state.profileText) },
    { path: 'publications.bib', original: state.bib, text: bib },
  ].filter(({ original, text }) => original !== text);
  files.set(bibliographyPath, bib);
  const diff = changes(state.project, files);
  const pdf = state.profile.yaml ? pdfPlan(state.project, diff) : { needed: false };
  const report = {
    diff,
    originalImages,
    format: edits.map((edit) => edit.path),
    pdf: pdf.needed,
    stamp: hash(state.revision + json(manifest(files)) + json(diff) + json(pdf) + json(edits) + json(originalImages)),
  };
  return { report, files, edits };
}

export function plan(state) {
  return prepare(state).report;
}

function applyFormatting(base, edits) {
  // Check both originals again after any asynchronous build or PDF rendering.
  const pending = edits.map(({ path, original, text }) => {
    const file = inside(base, path);
    check(readFileSync(file, 'utf8') === original, path + ' has changed. Review the file again.');
    return { file, text, mode: statSync(file).mode & 0o777 };
  });
  for (const { file, text, mode } of pending) atomic(file, text, mode);
}

async function stage(state, files, demo = false) {
  // Build a disposable site. Only the selected snapshot is copied, never the vault.
  const tmp = mkdtempSync(join(tmpdir(), 'website-preview-'));
  temps.add(tmp);
  try {
    const source = state.project;
    symlinkSync(join(source, 'node_modules'), join(tmp, 'node_modules'), 'dir');
    for (const path of [
      'site/src',
      'site/static',
      'package.json',
      'LICENSE',
      'NOTICE',
      'site/svelte.config.js',
      'site/vite.config.js',
      'site/jsconfig.json',
      'config/site.yaml',
      'cms/sync',
      'cms/images',
      'cms/publish/check.mjs',
    ]) {
      cpSync(join(source, path), join(tmp, path), {
        recursive: true,
        filter: (path) => path !== join(source, 'site/static/blog'),
      });
    }
    mkdirSync(join(tmp, 'WebsiteCMS/Photos'), { recursive: true });
    cpSync(inside(state.base, 'favicon.png'), join(tmp, 'WebsiteCMS/favicon.png'));
    for (const id of state.groups.photos) {
      cpSync(join(state.base, 'Photos', id), join(tmp, 'WebsiteCMS/Photos', id));
    }
    const webFiles = new Map(files);
    webFiles.delete(cvPath);
    writeSnapshot(tmp, webFiles);
    const options = {
      cwd: tmp, maxBuffer: 4 * 1024 * 1024, timeout: 120000,
      env: { ...process.env, SCHOLARKIT_DEMO: demo ? '1' : '' },
    };
    await run(process.execPath, ['cms/sync/generate-site.js'], options);
    const build = { ...options, cwd: join(tmp, 'site') };
    await run(process.execPath, ['../node_modules/@sveltejs/kit/svelte-kit.js', 'sync'], build);
    await run(process.execPath, ['../node_modules/vite/bin/vite.js', 'build'], build);
    for (const key of files.keys()) {
      if (!key.startsWith('site/content/posts/')) continue;
      const slug = key.slice('site/content/posts/'.length, -3);
      check(
        existsSync(join(tmp, 'publish/blog', slug, 'index.html')),
        'Could not generate the page for post ' + slug,
      );
    }
    return tmp;
  } catch (error) {
    cleanup(tmp);
    throw Error((error.stderr || error.message).slice(0, 1600));
  }
}

export async function sync(state, stamp, allowRemoval = false) {
  const { report, files, edits } = prepare(state);
  const { diff, stamp: current, pdf } = report;
  check(stamp === current, 'The content has changed. Reload and review it again.');
  check(
    !diff.remove.length || allowRemoval,
    'This will remove URLs or images. Review the changes and run again with --allow-removals.',
  );
  if (!diff.write.length && !diff.remove.length && !pdf) {
    // An icon-only update has no snapshot diff. Validate it before pushing.
    await generateFavicons(state.project, inside(state.base, 'favicon.png'));
    applyFormatting(state.base, edits);
    return diff;
  }
  const tmp = await stage(state, files);
  try {
    const bytes = pdf ? await renderCV({ ...state, bib: files.get(bibliographyPath) }) : null;
    const fresh = readSource(state.base, state.project);
    check(plan(fresh).stamp === current, 'The content changed during the build. Review it again.');
    if (diff.write.length || diff.remove.length) writeSnapshot(state.project, files, diff);
    verifySnapshot(state.project);
    await run(process.execPath, ['cms/sync/generate-site.js'], { cwd: state.project });
    if (bytes) atomic(inside(state.project, pdfPath), bytes);
    applyFormatting(state.base, edits);
    return diff;
  } finally {
    cleanup(tmp);
  }
}

// Export a fresh snapshot. Never publish the preview (it may include a draft).
export async function exportSite(state, { demo = false } = {}) {
  const originalImages = [];
  const files = compile(state, undefined, originalImages);
  const output = demo ? demoFolder : 'publish';
  const dir = inside(state.project, output);
  const tmp = await stage(state, files, demo);
  try {
    const built = join(tmp, 'publish');
    const info = inspectPublic(built, state);
    if (existsSync(dir)) {
      const prior = readdirSync(dir);
      check(lstatSync(dir).isDirectory() && (!prior.length ||
        (prior.includes('_app') && prior.includes('.nojekyll') && prior.includes('index.html') && !prior.includes('.git'))),
        'The ' + output + ' folder contains other files. Back them up before trying again.');
    }
    mkdirSync(dirname(dir), { recursive: true });
    const next = mkdtempSync(join(state.project, '.website-output-'));
    const old = join(state.project, '.website-backup-' + randomUUID());
    try {
      cpSync(built, next, { recursive: true });
      if (existsSync(dir)) renameSync(dir, old);
      try { renameSync(next, dir); }
      catch (err) { if (existsSync(old)) renameSync(old, dir); throw err; }
      rmSync(old, { recursive: true, force: true });
    } finally { rmSync(next, { recursive: true, force: true }); }
    const career = Object.values(state.profile.web.career).flat()
      .map(row => [row.period, row.title, row.organization].join(' · '));
    return { ...info, originalImages, career, photos: state.groups.photos.length, papers: state.groups.publications.length };
  } finally { cleanup(tmp); }
}

let active;
export async function preview(state, slug, embedded = false, originalImages = []) {
  const ticket = embedded ? randomUUID() : null;
  const tmp = await stage(state, compile(state, slug, originalImages));
  const serve = sirv(join(tmp, 'publish'));
  const server = createServer((req, res) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    const entry = ticket && req.url.endsWith('?obsidian=' + ticket);
    if (embedded && !entry && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) {
      res.writeHead(403).end();
      return;
    }
    if (
      req.headers.host !== host ||
      !['GET', 'HEAD'].includes(req.method) ||
      (!entry && req.headers['sec-fetch-site'] === 'cross-site')
    ) {
      res.writeHead(403).end();
      return;
    }
    serve(req, res);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = '127.0.0.1:' + server.address().port;
  active?.();
  active = () => {
    server.close();
    server.closeAllConnections();
    cleanup(tmp);
  };
  return 'http://' + host + (slug ? '/blog/' + slug + '/' : '/') + (ticket ? '?obsidian=' + ticket : '');
}
