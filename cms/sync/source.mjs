import { createHash, randomUUID } from 'node:crypto';
import { join, dirname, relative, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync, readFileSync, readdirSync, renameSync, writeFileSync, mkdirSync } from 'node:fs';
import { readProfile, cvPath } from './profile.mjs';
import { profileData, profilePath, lists } from './data.mjs';
import { exportImage, imageName } from '../images/article-images.mjs';
import { parseDocument, stringify } from 'yaml';
import {
  sections,
  catalog,
  bibliographyPath,
  publicData,
  validUrl,
  requireNoEmail,
  requireValue as check,
} from './catalog.mjs';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const vault = resolve(process.env.WEBSITE_SOURCE || join(root, 'WebsiteCMS'));
export const hash = (data) => createHash('sha256').update(data).digest('hex');
export const json = (value) => JSON.stringify(value, null, 2) + '\n';
export const postFolder = 'Articles';

export function inside(base, path) {
  const full = resolve(base, path);
  const rel = relative(base, full);
  check(rel && !rel.startsWith('..') && !rel.startsWith('/'), 'Path outside the allowed folder or invalid path at ' + path);
  let current = base;
  for (const part of rel.split('/')) {
    current = join(current, part);
    check(
      !lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink(),
      'Cannot read or write through a symbolic link at ' + path,
    );
  }
  return full;
}

export function atomic(file, data, mode) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = join(dirname(file), '.website-' + randomUUID());
  writeFileSync(tmp, data, { flag: 'wx', mode });
  renameSync(tmp, file);
}

export function note(path, source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  check(match, path + ' must start with a properties block.');
  const doc = parseDocument(match[1]);
  check(!doc.errors.length && !doc.warnings.length, path + ' contains invalid YAML.');
  const meta = doc.toJS({ maxAliasCount: 0 });
  check(meta && typeof meta === 'object' && !Array.isArray(meta), path + ' has invalid properties.');
  return { path, meta, body: match[2] };
}

export function readSource(base = vault, project = root) {
  check(!lstatSync(base).isSymbolicLink(), 'Choose the actual WebsiteCMS folder. Symbolic links are unsupported.');
  const revisions = [];
  function readText(path) {
    const source = readFileSync(inside(base, path), 'utf8');
    revisions.push([path, hash(source)]);
    return source;
  }
  const read = (path) => note(path, readText(path));
  const profileText = readText(profilePath);
  const data = profileData(profileText);
  const profile = readProfile(project, data.value);
  const bib = lstatSync(inside(base, 'publications.bib'), { throwIfNoEntry: false })
    ? readText('publications.bib') : '';
  const groups = catalog(project, bib, base);
  const posts = readdirSync(inside(base, postFolder), { recursive: true, withFileTypes: true })
    .filter((f) => f.name.endsWith('.md') && !relative(base, f.parentPath ?? f.path).split('/').includes('images'))
    .map((f) => {
      check(f.isFile(), 'Expected a regular file for ' + f.name);
      return read(relative(base, join(f.parentPath ?? f.path, f.name)));
    })
    .sort(
      (a, b) => String(b.meta.date).localeCompare(String(a.meta.date)) || a.path.localeCompare(b.path),
    );
  const records = { posts, ...data.records };
  const revision = hash(json(revisions) + json(groups));
  return { base, project, profile, profileText, bib, groups, records, revision };
}

function publicText(text, path) {
  check(typeof text === 'string' && text.trim(), path + ' has an empty body or required field.');
  requireNoEmail(text, path);
  check(
    !/%%|\[\[|<!--|(?:obsidian|file|javascript):|\/Users\/|>\s*\[!(?:inbox|resolved)\]/i.test(text),
    path + ' contains an internal link, a comment or a local path.',
  );
  return text.trim();
}
function date(value, path) {
  check(
    typeof value === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      !isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    path + ' contains an invalid date.',
  );
  return value;
}
function articleBody(state, n, files, originals) {
  const { slug } = n.meta;
  const owner = basename(n.path, '.md');
  const imageHint = 'Store images for ' + n.path + ' in images/' + owner + '/';
  const links = new Map();
  const used = new Set();
  const body = n.body
    .replace(/!\[\[(images\/[^\]\n]+)\]\]/gi, '![]($1)')
    .replace(
      /!\[([^\]\n]*)\]\((?:\.\/)?images\/([^/)\n]+)\/([^/)\n]+)\)/gi,
      (_, alt, folder, filename) => {
        check(owner && owner !== '.' && owner !== '..' &&
          (folder === owner || decodeURIComponent(folder) === owner), imageHint);
        const name = decodeURIComponent(filename);
        check(imageName.test(name), imageHint);
        if (!links.has(name)) {
          const relativePath = join(dirname(n.path), 'images', owner, name);
          const source = inside(state.base, relativePath);
          check(lstatSync(source).isFile(), imageHint);
          const { stem, suffix, bytes, original } = exportImage(name, readFileSync(source));
          let output = stem + suffix;
          for (let i = 2; used.has(output.toLowerCase()); i++) output = stem + '-' + i + suffix;
          used.add(output.toLowerCase());
          const target = '/blog/' + slug + '/' + output;
          files.set('site/static' + target, bytes);
          links.set(name, target);
          if (original) originals.push(relativePath);
        }
        return '![' + alt + '](' + links.get(name) + ')';
      },
    );
  publicText(body, n.path);
  check(
    !/!\[[^\]\n]*\]\((?!https?:\/\/|\/blog\/)/i.test(body),
    imageHint,
  );
  check(
    !/\]\((?!https?:\/\/|#|\/(?!\/))|\]\([^)]*\.md(?:[)#?])|<\/?(?:script|svelte:|iframe|style)\b|\{@(?:html|render)/i.test(
      body,
    ),
    n.path + ' contains an invalid link or embed.',
  );
  return body;
}

export function compile(state, previewSlug, originals = []) {
  const { records, groups, profile } = state;
  const home = {
    sections,
    name: publicText(profile.web.name, profilePath + ' name'),
    about: publicText(profile.web.about, profilePath + ' about'),
    links: profile.web.links,
    career: profile.web.career,
  };
  check(!/\]\((?!https?:\/\/|#|\/(?!\/))/.test(home.about), 'Check the links in About.');
  for (const link of home.links) publicText(link.label, profilePath + ' links');
  for (const [section, entries] of Object.entries(home.career)) {
    for (const { period, title, organization, description } of entries) {
      for (const field of [period, title, organization, ...description]) publicText(field, profilePath + ' cv.' + section);
    }
  }
  publicData(home, groups);
  const files = new Map(),
    news = [],
    software = [],
    slugs = new Set();
  let foundPreview = false;
  for (const [kind, rows] of Object.entries(records)) {
    let pinned = 0;
    for (const n of rows) {
      const m = n.meta;
      const preview = kind === 'posts' && previewSlug && previewSlug === m.slug;
      check(
        typeof m.published === 'boolean' && !Object.hasOwn(m, 'status'),
        n.path + ' must specify published: true or published: false.',
      );
      if (!m.published && !preview) continue;
      if (preview) foundPreview = true;
      check(
        typeof m.homepage === 'boolean' && (m.pinned == null || typeof m.pinned === 'boolean'),
        n.path + ' requires true or false for the homepage and pinned checkboxes.',
      );
      if (kind !== 'posts' && !m.homepage) continue;
      if (!preview && m.homepage && m.pinned) pinned++;
      const start = date(m.date, n.path);
      if (kind === 'news') {
        const end = m.end_date ? date(m.end_date, n.path) : null;
        check(!end || start <= end, n.path + ' has an end date before its start date.');
        news.push({
          date: end ? start + '--' + end : start,
          content: publicText(m.title, n.path),
          pinned: !!m.pinned,
        });
      } else if (kind === 'softwares') {
        const item = {
          name: publicText(m.name, n.path),
          date: start,
          description: publicText(m.description, n.path + ' description'),
          url: validUrl(m.url),
        };
        if (m.urlLabel) item.urlLabel = publicText(m.urlLabel, n.path);
        if (m.repository) item.repository = validUrl(m.repository);
        software.push(item);
      } else {
        const { slug } = m;
        check(
          typeof slug === 'string' && /^[a-z0-9][a-z0-9_-]*$/.test(slug) && !slugs.has(slug),
          n.path + ' has an invalid or duplicate slug.',
        );
        slugs.add(slug);
        const meta = {
          title: publicText(m.title, n.path),
          date: start,
          summary: m.summary ? publicText(m.summary, n.path) : '',
          tags: m.tags ?? [],
          pinned: !!m.pinned && m.homepage,
          published: true,
          homepage: m.published && m.homepage,
        };
        if (m.lang) meta.lang = publicText(m.lang, n.path);
        check(
          Array.isArray(meta.tags) && meta.tags.every((t) => publicText(t, n.path)),
          n.path + ' contains invalid tags.',
        );
        files.set(
          'site/content/posts/' + slug + '.md',
          '---\n' + stringify(meta, { lineWidth: 0 }) + '---\n' + articleBody(state, n, files, originals),
        );
      }
    }
    check(pinned <= 1, (lists[kind] ?? postFolder) + ' allows only one pinned entry.');
  }
  check(!previewSlug || foundPreview, 'Could not find the post to preview.');
  if (profile.yaml) files.set(cvPath, profile.yaml);
  files.set(bibliographyPath, state.bib);
  files.set('site/content/home.json', json(home));
  files.set('site/content/news.json', json(news));
  files.set('site/content/software.json', json(software));
  return files;
}
