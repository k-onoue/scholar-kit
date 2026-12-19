// Local child process protocol. One command on stdin, one result on stdout.
// Preview only serves the disposable build and exits with its Obsidian pane.
import { createInterface } from 'node:readline';
import { lstatSync, readFileSync } from 'node:fs';
import { parse, parseDocument } from 'yaml';
import { join, extname } from 'node:path';
import { pdfPath, renderCV } from '../sync/pdf.mjs';
import { siteSettings } from '../sync/settings.mjs';
import { atomic, inside, postFolder, readSource, root, vault } from '../sync/source.mjs';
import { webp } from '../images/article-images.mjs';
import { requireValue as check } from '../sync/catalog.mjs';
import { draft } from '../sync/create.mjs';
import { exportSite, plan, preview, sync } from '../sync/pipeline.mjs';
import { destination, publishPages } from '../publish/git.mjs';
import { formatBib, formatProfile } from '../sync/format.mjs';
import { readProfile } from '../sync/profile.mjs';
import { profileData } from '../sync/data.mjs';
import { editProfile, profileSummary } from './profile-form.mjs';
import { analytics } from './analytics.mjs';

async function handle(request) {
  const { action, path, kind, title, slug, stamp, allowRemoval } = request;
  if (action === 'settings') {
    const profile = parse(readFileSync(inside(vault, 'Profile.yaml'), 'utf8'));
    return { ...siteSettings(root), cv: !!profile?.cv };
  }
  if (action === 'validate') {
    if (path === 'publications.bib') return { text: formatBib(request.text) };
    check(path === 'Profile.yaml', 'This action only supports Profile.yaml.');
    readProfile(root, profileData(request.text).value);
    return { text: formatProfile(request.text) };
  }
  if (action === 'profile') return profileSummary(vault);
  if (action === 'edit-profile') return editProfile(vault, request);
  if (action === 'set-url') {
    const url = String(request.url).trim().replace(/\/$/, '').toLowerCase();
    destination(url);
    const file = inside(root, 'config/site.yaml');
    const doc = parseDocument(readFileSync(file, 'utf8'));
    check(!doc.errors.length && !doc.warnings.length && !doc.get('url'), 'Check the url field in config/site.yaml.');
    doc.set('url', url);
    atomic(file, doc.toString());
    return { url };
  }
  if (action === 'analytics') return analytics(request);
  if (action === 'draft') return draft(kind, title, { slug });
  if (action === 'image') {
    check(typeof path === 'string' && path.startsWith(postFolder + '/') &&
      !path.split('/').some((part) => !part || part === '.' || part === '..') &&
      /\/images\/[^/]+\/[^/]+\.(?:heic|heif|tiff?|jfif)$/i.test(path), 'Check the article image path.');
    const file = inside(vault, path);
    check(lstatSync(file).isFile(), 'Check the image file.');
    const bytes = webp(readFileSync(file), extname(file).slice(1).toLowerCase());
    check(bytes, 'Image preview unavailable.');
    return { data: bytes.toString('base64') };
  }
  const state = readSource();
  if (action === 'cv') return { pages: await renderCV(state, true) };
  if (action === 'save-cv') {
    atomic(inside(root, pdfPath), await renderCV(state));
    return pdfPath;
  }
  if (action === 'export') return { ...await exportSite(state), url: siteSettings(root).url };
  if (action === 'plan') return plan(state);
  if (action === 'sync') return sync(state, stamp, allowRemoval === true);
  if (action === 'push') {
    check(state.profile.web.name !== 'Your Name', 'Change your name in Profile before publishing.');
    const { url } = siteSettings(root);
    check(url && request.url === url && request.digest, 'Review the destination and files before publishing.');
    return publishPages(join(root, 'publish'), state, destination(url), request.digest);
  }
  check(action === 'preview', 'Unknown action.');
  let article;
  if (path) {
    article = state.records.posts.find((n) => n.path === path);
    check(article?.meta.slug, 'Specify a slug for the post.');
    check(
      state.records.posts.filter((n) => n.meta.slug === article.meta.slug).length === 1,
      'Two posts have the same slug.',
    );
  }
  const originalImages = [];
  return {
    url: await preview(state, article?.meta.slug, true, originalImages),
    originalImages,
    draft: !!article && !article.meta.published,
  };
}

const input = createInterface({ input: process.stdin });
input.once('line', async (line) => {
  try {
    const request = JSON.parse(line);
    if (request.action === 'preview') input.once('close', () => process.exit(0));
    const result = await handle(request);
    console.log(JSON.stringify({ result }));
    if (request.action !== 'preview') input.close();
  } catch (error) {
    console.log(JSON.stringify({ error: error.message }));
    process.exitCode = 1;
    input.close();
    process.stdin.unref?.();
  }
});
