import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  existsSync,
  chmodSync,
  statSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { parse, stringify } from 'yaml';
import { bibliographyPath, bibliography, catalog, publicData } from '../cms/sync/catalog.mjs';
import { cvPath } from '../cms/sync/profile.mjs';
import { pdfPath } from '../cms/sync/pdf.mjs';
import { compile, readSource, json, inside } from '../cms/sync/source.mjs';
import { changes, writeSnapshot, verifySnapshot } from '../cms/sync/snapshot.mjs';
import { sync, plan } from '../cms/sync/pipeline.mjs';
import { createNote, draft } from '../cms/sync/create.mjs';
import { formatBib, formatProfile } from '../cms/sync/format.mjs';
import { generateFavicons } from '../cms/images/favicon.mjs';

function fixture(t) {
  const project = mkdtempSync(join(tmpdir(), 'website-fixture-'));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  const base = join(project, 'WebsiteCMS');
  for (const dir of [
    'cv/templates', 'cv/scripts',
    'WebsiteCMS/Photos',
    'WebsiteCMS/Articles',
  ]) {
    mkdirSync(join(project, dir), { recursive: true });
  }
  const file = (name, data) => writeFileSync(join(project, name), data);
  const layout = 'cv/templates/cv-layout.json';
  file(layout, readFileSync(new URL('../' + layout, import.meta.url)));
  for (const f of ['templates/cv-template.tex.tpl', 'profile.pdf', 'scripts/render_cv.py', 'scripts/prepare-fonts.sh'])
    file('cv/' + f, 'demo');
  file(
    'WebsiteCMS/publications.bib',
    '@article{first,\n  title = {A {Test}},\n  author = "A, B",\n  year = 2024,\n  keywords = {journal},\n  abstract = {private}\n}\n\n@misc{other,\n  title = {Also public}\n}\n',
  );
  file(bibliographyPath, readFileSync(join(base, 'publications.bib')));
  file('WebsiteCMS/Photos/a.webp', 'test');
  file('WebsiteCMS/Photos/b.webp', 'another');
  const write = (name, props, body = '') =>
    file('WebsiteCMS/' + name + '.md', '---\n' + stringify(props) + '---\n' + body);
  const fields = {
    published: true,
    date: '2025-02-01',
    title: 'Title',
    homepage: true,
    pinned: false,
  };
  const data = {
    name: 'Test',
    about: 'Bio',
    news: [{ ...fields, end_date: '2025-03-01' }],
    links: [
      { id: 'github', label: 'GitHub', url: 'https://github.com/example', web: true, cv: false },
      { id: 'lab', label: 'Lab', url: 'https://lab.example.org/', web: false, cv: true },
    ],
    cv: {
      contact: {
        title: ['STUDENT'], address: ['private address'],
        email: 'never-publish@example.org', website: 'https://private.example.org/',
      },
      research_interest: '**Private** topic',
      education: [{
        organization: 'Test & School', period: '2026–Present', degree: 'PhD student',
        description: ['With [A & B](https://example.org/abc) #1'],
      }],
      experience: [{ organization: 'College', period: '2024–2025', position: 'Intern' }],
      languages: [{ name: 'English', level: 'Fluent' }],
    },
    software: [{
      name: 'Package', published: true, date: fields.date, homepage: true,
      url: 'https://example.org', description: 'A tool', version: 'private', language: 'private',
    }],
  };
  const profile = (edit) => {
    const next = structuredClone(data);
    if (edit) edit(next);
    file('WebsiteCMS/Profile.yaml', stringify(next));
  };
  profile();
  write('Articles/item', { ...fields, slug: 'stable', internal: 'private' }, 'Public body');
  write('Articles/draft', { ...fields, slug: 'draft', published: false }, 'Secret body');
  const read = () => readSource(base, project);
  return { read, project, base, write, fields, profile };
}

test('CV selection, date ranges, explicit allowlist and no private fields', (t) => {
  const { read, project } = fixture(t);
  const files = compile(read());
  assert(!JSON.stringify([...files]).includes('Secret'));
  assert(!files.get('site/content/posts/stable.md').includes('private'));
  assert.match(files.get('site/content/news.json'), /2025-02-01--2025-03-01/);
  const published = publicData(JSON.parse(files.get('site/content/home.json')), catalog(project));
  assert.deepEqual(published.photos, ['a.webp', 'b.webp']);
  assert.deepEqual(
    published.links.map((x) => x.url),
    ['https://github.com/example'],
  );
  assert.equal(published.references.length, 2);
  assert.equal(published.references[0].title, 'A {Test}');
  assert(!json(published).includes('private'));
});
test('a vault without settings keeps the fixed homepage order and public profile', (t) => {
  const { read } = fixture(t);
  const files = compile(read());
  const home = JSON.parse(files.get('site/content/home.json'));
  assert.deepEqual(home.sections, [
    'photos',
    'about',
    'news',
    'experience',
    'education',
    'awards',
    'grants',
    'posts',
    'publications',
    'softwares',
    'links',
  ]);
  assert.equal(home.name, 'Test');
  assert.equal(home.about, 'Bio');
  assert.equal(home.links[0].id, 'github');
});
test('only opted-in career rows reach the homepage, with no contact or CV-only details', (t) => {
  const { read, profile } = fixture(t);
  const homepage = files => JSON.parse(files.get('site/content/home.json'));
  assert.deepEqual(homepage(compile(read())).career, {});
  profile(({ cv }) => {
    cv.education[0].web = true;
    cv.experience[0].web = false;
    cv.awards = [
      { title: 'Best Poster', organization: 'Society', period: 2026, web: true },
      { title: 'Internal Award', organization: 'Lab', period: 2025 },
    ];
    cv.grants = [{ title: 'Travel & Training', organization: 'Council', period: '2024–2025',
      description: ['Travel to **Kyoto**'], web: true }];
  });
  const files = compile(read());
  const { career } = homepage(files);
  assert.equal(career.education[0].title, 'PhD student');
  assert.equal(career.education[0].organization, 'Test & School');
  assert.deepEqual(career.awards, [{ title: 'Best Poster', organization: 'Society', period: '2026', description: [] }]);
  assert.deepEqual(career.grants[0].description, ['Travel to **Kyoto**']);
  assert.equal(career.experience, undefined);
  assert.doesNotMatch(json(homepage(files)), /Internal Award|Intern|private|@example|Private/);
  const cv = parse(files.get(cvPath));
  assert.equal(cv.awards.entries.length, 2);
  assert.equal(cv.grants.entries[0].title, 'Travel \\& Training');
  assert.deepEqual(cv.grants.entries[0].description.bullets, ['Travel to \\textbf{Kyoto}']);
});

test('optional career lists can be removed without creating empty web sections', t => {
  const { read, profile } = fixture(t);
  profile(({ cv }) => {
    delete cv.education;
    delete cv.experience;
    cv.awards = [];
    cv.grants = [];
  });
  const files = compile(read());
  assert.deepEqual(JSON.parse(files.get('site/content/home.json')).career, {});
  const cv = parse(files.get(cvPath));
  for (const key of ['education', 'work_experience', 'awards', 'grants']) assert.deepEqual(cv[key].entries, []);
});

test('invalid disclosure flags and private text in public career rows are rejected', t => {
  const { read, profile } = fixture(t);
  for (const edit of [
    cv => { cv.experience[0].web = 'false'; },
    cv => { cv.awards = null; },
    cv => { cv.grants = [{ title: 'Fund', period: '2024' }]; },
    cv => { cv.education[0].web = true; cv.education[0].description = ['private@example.org']; },
    cv => { cv.experience[0].web = true; cv.experience[0].organization = 'file:///private'; },
  ]) {
    profile(p => edit(p.cv));
    assert.throws(() => compile(read()), /Profile\.yaml/);
  }
});

test('email stays in the CV and cannot be published through links, text or BibTeX', (t) => {
  const { read, profile, fields } = fixture(t);
  const state = read();
  const files = compile(state);
  assert.equal(parse(files.get(cvPath)).contact.email, 'never-publish@example.org');
  for (const [path, data] of files) {
    if (path !== cvPath && path !== bibliographyPath) assert.doesNotMatch(data, /mailto:|@example\.org/i);
  }
  const home = JSON.parse(files.get('site/content/home.json'));
  const link = { id: 'email', label: 'Email', url: 'mailto:test@example.org' };
  assert.throws(() => publicData({ ...home, links: [link] }, state.groups), /URL/);
  assert.throws(() => publicData({ ...home, about: 'test@example.org' }, state.groups), /email address/);
  state.groups.publications[0].author = 'A <test@example.org>';
  assert.throws(() => compile(state), /email address/);
  profile((p) => { p.news[0].title = 'test@example.org'; });
  assert.throws(() => compile(read()), /email address/);
  profile((p) => { p.links = [{ ...link, web: true, cv: false }]; });
  assert.throws(() => read(), /URL/);
});
test('unlisting keeps blog URLs, hides other items and leaves draft previews transient', (t) => {
  const { read } = fixture(t);
  const state = read();
  const post = state.records.posts.find((r) => r.meta.slug === 'stable');
  post.meta.homepage = false;
  post.meta.pinned = true;
  state.records.news[0].meta.homepage = false;
  state.records.softwares[0].meta.homepage = false;
  const files = compile(state);
  assert.match(files.get('site/content/posts/stable.md'), /homepage: false/);
  assert.match(files.get('site/content/posts/stable.md'), /pinned: false/);
  assert.deepEqual(JSON.parse(files.get('site/content/news.json')), []);
  assert.deepEqual(JSON.parse(files.get('site/content/software.json')), []);
  assert.match(compile(state, 'draft').get('site/content/posts/draft.md'), /homepage: false/);
  assert(!compile(state).has('site/content/posts/draft.md'));
});
test('only an explicit published checkbox can publish posts, news and software', (t) => {
  const { read } = fixture(t);
  for (const [kind, path] of [
    ['posts', 'site/content/posts/stable.md'],
    ['news', 'site/content/news.json'],
    ['softwares', 'site/content/software.json'],
  ]) {
    const state = read();
    const { meta } = state.records[kind].find((r) => r.meta.published);
    meta.published = false;
    const files = compile(state);
    if (kind === 'posts') assert(!files.has(path));
    else assert.deepEqual(JSON.parse(files.get(path)), []);
    for (const value of ['true', 'false', 1, null]) {
      meta.published = value;
      assert.throws(() => compile(state), /published/);
    }
    delete meta.published;
    assert.throws(() => compile(state), /published/);
    meta.status = 'draft';
    meta.published = true;
    assert.throws(() => compile(state), /published/);
  }
});
test('duplicate or unsafe slugs, broken dates and internal notes fail closed', (t) => {
  const { read, fields, write } = fixture(t);
  for (const extra of [
    { slug: '../bad' },
    { slug: 'stable' },
    { date: '2026-02-31' },
    { pinned: 'yes' },
  ]) {
    write('Articles/invalid', { ...fields, slug: 'other', ...extra }, 'body');
    assert.throws(() => compile(read()));
  }
  for (const body of [
    '[[private]]',
    '%%secret%%',
    '[link](one.md)',
    '[contact](mailto:test@example.org)',
    '<!-- secret -->',
    '> [!inbox]',
    '![](images/invalid/missing.jpg)',
  ]) {
    write('Articles/invalid', { ...fields, slug: 'other' }, body);
    assert.throws(() => compile(read()));
  }
});
test('only linked article assets are copied and symlinks cannot leave the source', (t) => {
  const { read, write, fields, base } = fixture(t);
  const dir = join(base, 'Articles/images/item');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'a.png'), 'demo');
  writeFileSync(join(dir, 'unused.png'), 'ignored');
  write('Articles/item', { ...fields, slug: 'stable' }, '![[images/item/a.png]]');
  const files = compile(read());
  assert.match(files.get('site/content/posts/stable.md'), /\/blog\/stable\/a.png/);
  assert(files.has('site/static/blog/stable/a.png'));
  assert(!files.has('site/static/blog/stable/unused.png'));
  symlinkSync(join(base, 'Profile.yaml'), join(dir, 'x.png'));
  assert.throws(() => inside(base, 'Articles/images/item/x.png'));
});
test('images belong to the note filename, while their public URLs use the slug', (t) => {
  const { read, write, fields, base } = fixture(t);
  for (const [note, slug] of [['item', 'stable'], ['別の 記事', 'second']]) {
    const dir = join(base, 'Articles/images', note);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'figure.png'), note);
    write('Articles/' + note, { ...fields, slug }, '![図](images/' + encodeURIComponent(note) + '/figure.png)');
  }
  const files = compile(read());
  assert.equal(files.get('site/static/blog/stable/figure.png').toString(), 'item');
  assert.equal(files.get('site/static/blog/second/figure.png').toString(), '別の 記事');
  assert(files.get('site/content/posts/second.md').includes('![図](/blog/second/figure.png)'));
  for (const wrong of ['item', '..', '%2e%2e', 'second']) {
    write('Articles/別の 記事', { ...fields, slug: 'second' }, '![](images/' + wrong + '/figure.png)');
    assert.throws(() => compile(read()), /Store images/);
  }
});
test('article images become WebP only on export, with orientation and distinct URLs', async (t) => {
  const { read, write, fields, base, project } = fixture(t);
  const dir = join(base, 'Articles/images/item');
  mkdirSync(dir, { recursive: true });
  const source = sharp({ create: { width: 24, height: 16, channels: 3, background: 'red' } });
  const jpeg = await source.clone().withMetadata({ orientation: 6 }).jpeg().toBuffer();
  writeFileSync(join(dir, 'photo.JPG'), jpeg);
  writeFileSync(join(dir, 'photo.png'), await source.png().toBuffer());
  const body = '![a](images/item/photo.JPG)\n![[images/item/photo.png]]\n![b](images/item/photo.JPG)';
  write('Articles/item', { ...fields, slug: 'stable' }, body);
  const originals = [];
  const files = compile(read(), undefined, originals);
  assert.deepEqual(originals, []);
  const post = files.get('site/content/posts/stable.md');
  assert(post.endsWith('![a](/blog/stable/photo.webp)\n![](/blog/stable/photo-2.webp)\n![b](/blog/stable/photo.webp)'));
  const meta = await sharp(files.get('site/static/blog/stable/photo.webp')).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ['webp', 16, 24, undefined]);
  assert.equal((await sharp(files.get('site/static/blog/stable/photo-2.webp')).metadata()).format, 'webp');
  assert(!files.has('site/static/blog/stable/photo.JPG'));
  writeSnapshot(project, files);
  verifySnapshot(project);
  assert.deepEqual(readFileSync(join(dir, 'photo.JPG')), jpeg);
  assert(readFileSync(join(base, 'Articles/item.md'), 'utf8').endsWith(body));
});
test('a conversion failure publishes the original bytes and link, with a review warning', (t) => {
  const { read, write, fields, base, project } = fixture(t);
  writeSnapshot(project, compile(read()));
  const dir = join(base, 'Articles/images/item');
  mkdirSync(dir, { recursive: true });
  const data = Buffer.from('unsupported camera encoding');
  writeFileSync(join(dir, 'phone.HEIC'), data);
  write('Articles/item', { ...fields, slug: 'stable' }, '![sky](images/item/phone.HEIC)\n![[images/item/phone.HEIC]]');
  const state = read();
  const report = plan(state);
  assert.deepEqual(report.originalImages, ['Articles/images/item/phone.HEIC']);
  const files = compile(state);
  assert(files.get('site/content/posts/stable.md').endsWith('![sky](/blog/stable/phone.HEIC)\n![](/blog/stable/phone.HEIC)'));
  assert(!files.has('site/static/blog/stable/phone.webp'));
  writeSnapshot(project, files, report.diff);
  verifySnapshot(project);
  assert.deepEqual(readFileSync(join(project, 'site/static/blog/stable/phone.HEIC')), data);
});
test('HEIC is converted in a draft preview without exporting the draft', async (t) => {
  const png = await sharp({ create: { width: 48, height: 36, channels: 3, background: 'blue' } }).png().toBuffer();
  const camera = spawnSync('magick', ['png:-', 'heic:-'], { input: png });
  if (camera.status !== 0) return t.skip('ImageMagick HEIC encoder unavailable');
  const { read, write, fields, base } = fixture(t);
  const dir = join(base, 'Articles/images/draft');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '写真.heic'), camera.stdout);
  write('Articles/draft', { ...fields, published: false, slug: 'draft' }, '![[images/draft/写真.heic]]');
  const state = read();
  assert(![...compile(state).keys()].some((path) => path.includes('/draft/')));
  const preview = compile(state, 'draft');
  const path = [...preview.keys()].find((name) => name.startsWith('site/static/blog/draft/'));
  assert.match(path, /\.webp$/);
  assert(preview.get('site/content/posts/draft.md').includes(path.slice('site/static'.length)));
  const meta = await sharp(preview.get(path)).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ['webp', 48, 36]);
});
function iconPNG(background) {
  return sharp({ create: { width: 512, height: 512, channels: 4, background } }).png().toBuffer();
}

test('one PNG produces five square icons and an ICO with 16, 32 and 48px frames', async (t) => {
  const { base, project } = fixture(t);
  const input = join(base, 'favicon.png');
  const output = (name) => readFileSync(join(project, 'site/static', name));
  const original = await iconPNG('rgba(40,60,120,0.5)');
  writeFileSync(input, original);
  await generateFavicons(project);
  for (const [file, size] of [
    ['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['apple-touch-icon.png', 180],
    ['android-chrome-192x192.png', 192], ['android-chrome-512x512.png', 512],
  ]) {
    const m = await sharp(output(file)).metadata();
    assert.deepEqual([m.format, m.width, m.height, m.hasAlpha], ['png', size, size, true]);
  }
  const ico = output('favicon.ico');
  assert.deepEqual([...ico.subarray(0, 6)], [0, 0, 1, 0, 3, 0]);
  for (const [i, size] of [16, 32, 48].entries()) {
    const start = 6 + i * 16;
    assert.equal(ico[start], size);
    assert.equal(ico[start + 1], size);
    const offset = ico.readUInt32LE(start + 12);
    const frame = ico.subarray(offset, offset + ico.readUInt32LE(start + 8));
    const m = await sharp(frame).metadata();
    assert.deepEqual([m.format, m.width, m.height], ['png', size, size]);
  }
  assert.deepEqual(readFileSync(input), original);
  assert(!catalog(project).photos.includes('favicon.png'));
  writeFileSync(input, await iconPNG('red'));
  await generateFavicons(project);
  assert.notDeepEqual(output('favicon.ico'), ico);
  const last = output('favicon.ico');
  writeFileSync(input, 'not a png');
  await assert.rejects(generateFavicons(project), /favicon\.png/);
  assert.deepEqual(output('favicon.ico'), last);
});

test('all image files are discovered directly, even without another export', (t) => {
  const { project, read } = fixture(t);
  const files = compile(read());
  writeSnapshot(project, files);
  const dir = join(project, 'WebsiteCMS/Photos');
  for (const id of ['夏 2026.JPG', 'test.png', '.hidden.webp', 'readme.txt'])
    writeFileSync(join(dir, id), 'demo');
  rmSync(join(dir, 'a.webp'));
  const fresh = read();
  const visible = publicData(JSON.parse(files.get('site/content/home.json')), catalog(project));
  assert.deepEqual(visible.photos, ['b.webp', 'test.png', '夏 2026.JPG']);
  assert.deepEqual(changes(project, compile(fresh)), { write: [], remove: [] });
});
test('the vault BibTeX drives previews, syncs formatted entries and detects manual site edits', (t) => {
  const { project, base, read } = fixture(t);
  writeSnapshot(project, compile(read()));
  const bib = join(project, bibliographyPath);
  const source = readFileSync(bib, 'utf8') +
    '\n@InProceedings(new,\n  title = {Third},\n  year = 2026,\n  author = {X},\n  abstract = {private}\n)\n';
  writeFileSync(join(base, 'publications.bib'), source);
  const state = read();
  const files = compile(state);
  const preview = publicData(JSON.parse(files.get('site/content/home.json')), state.groups);
  assert.equal(preview.references.at(-1).title, 'Third');
  assert(!json(preview).includes('private'));
  assert.equal(catalog(project).publications.length, 2);
  assert.equal(state.bib, source);
  assert.equal(files.get(bibliographyPath), source);
  const diff = changes(project, files);
  assert.deepEqual(diff, { write: [bibliographyPath], remove: [] });
  writeSnapshot(project, files, diff);
  assert.equal(readFileSync(bib, 'utf8'), source);
  assert.equal(catalog(project).publications.length, 3);
  assert.deepEqual(plan(read()).diff, { write: [], remove: [] });
  writeFileSync(bib, 'manual edit');
  assert.throws(() => plan(read()), /publications\.bib/);
  assert.equal(readFileSync(bib, 'utf8'), 'manual edit');
});
test('BibTeX formatting leaves comments, field order, nested values, pages and URLs intact', () => {
  const value = String.raw`{A {Nested} title with a comma, = and \LaTeX{}}`;
  const url = '{https://example.org/a_b?p=%5Btest%5D&other=0#part}';
  const raw = '% Header\n@string{conf="Test"}\n@InProceedings{MyKey,Title=' + value +
    ', % keep this\nurl=' + url + ',pages={A-12},author="One\n  and Two",}\n@misc(item,year=2025)';
  const expected = '% Header\n@string{conf="Test"}\n@InProceedings{MyKey,\n  Title = ' +
    value + ', % keep this\n  url = ' + url +
    ',\n  pages = {A-12},\n  author = "One\n  and Two",\n}\n\n@misc(item,\n  year = 2025\n)\n';
  assert.equal(formatBib(raw), expected);
  assert.equal(formatBib(expected), expected);
  assert.deepEqual(bibliography(expected), bibliography(raw));
  assert.throws(() => formatBib('@misc{oops, title={Bad}'));
});
test('only a confirmed sync applies whitespace-only formatting to the two vault files', async (t) => {
  const { read, project, base } = fixture(t);
  writeFileSync(join(base, 'favicon.png'), await iconPNG('blue'));
  writeSnapshot(project, compile(read()));
  writeFileSync(join(project, pdfPath), 'generated');
  const yaml = join(base, 'Profile.yaml');
  const bib = join(base, 'publications.bib');
  const source = readFileSync(yaml, 'utf8').replace('name: Test', '# keep\nname:     Test');
  const raw = readFileSync(bib, 'utf8').replace('  title = ', '    title=');
  writeFileSync(yaml, source);
  chmodSync(yaml, 0o600);
  writeFileSync(bib, raw);
  const state = read();
  const report = plan(state);
  assert.deepEqual(report.format, ['Profile.yaml', 'publications.bib']);
  assert.deepEqual(report.diff, { write: [], remove: [] });
  assert.equal(report.pdf, false);
  assert(!JSON.stringify(report).includes('private'));
  assert.equal(compile(state).get(bibliographyPath), raw);
  assert.equal(readFileSync(yaml, 'utf8'), source);
  assert.equal(readFileSync(bib, 'utf8'), raw);
  writeFileSync(bib, raw + '% edited\n');
  await assert.rejects(sync(state, report.stamp), /changed/);
  assert.equal(readFileSync(yaml, 'utf8'), source);
  assert.equal(readFileSync(bib, 'utf8'), raw + '% edited\n');
  writeFileSync(bib, raw);
  await sync(read(), report.stamp);
  assert(existsSync(join(project, 'site/static/favicon.ico')));
  assert.equal(statSync(yaml).mode & 0o777, 0o600);
  assert.match(readFileSync(yaml, 'utf8'), /^# keep\nname: Test\n/);
  assert.deepEqual(parse(readFileSync(yaml, 'utf8')), parse(source));
  assert.equal(readFileSync(bib, 'utf8'), readFileSync(join(project, bibliographyPath), 'utf8'));
  assert.deepEqual(plan(read()).format, []);
  assert.deepEqual(plan(read()).diff, { write: [], remove: [] });
  assert.throws(() => formatProfile('name: ['));
});
test('BibTeX comments and malformed or duplicate entries are handled before writing', (t) => {
  const { read, base } = fixture(t);
  const bib = join(base, 'publications.bib');
  assert.deepEqual(bibliography('% @misc{hidden, title={example}}\n@comment{some {text}}'), []);
  for (const raw of [
    '@article{unclosed,title={X}',
    '@misc{x,title={X}}\n@misc{x,title={Y}}',
    '@misc{x,year=2024}',
  ]) {
    writeFileSync(bib, raw);
    assert.throws(() => compile(read()));
  }
});
test('YAML with inline Markdown drives the CV, only explicit public fields reach the site', (t) => {
  const { read, project, profile } = fixture(t);
  const files = compile(read());
  const cv = parse(files.get(cvPath));
  const entry = cv.education.entries[0];
  assert.deepEqual(Object.keys(cv), [
    'contact',
    'identity',
    'profile',
    'education',
    'work_experience',
    'awards',
    'grants',
    'publications',
    'presentations',
    'languages',
  ]);
  assert.deepEqual(Object.keys(entry), ['spacing', 'date', 'title', 'organization', 'description']);
  assert.equal(entry.date, '2026--Present');
  assert.equal(entry.organization, 'Test \\& School');
  assert.equal(entry.description.bullets[0], 'With \\href{https://example.org/abc}{A \\& B} \\#1');
  assert.equal(cv.profile.paragraphs[0], '\\textbf{Private} topic');
  assert.deepEqual(cv.identity.lines, ['STUDENT']);
  assert.deepEqual(cv.contact.address, ['private address']);
  assert.equal(cv.contact.email, 'never-publish@example.org');
  assert.equal(cv.contact.website, 'https://private.example.org/');
  assert.equal(cv.work_experience.entries[0].title, 'Intern');
  assert.equal(cv.work_experience.entries[0].date, '2024--2025');
  assert.deepEqual(
    cv.contact.links.map((l) => [l.id, l.show_in_cv]),
    [
      ['github', false],
      ['lab', true],
    ],
  );
  const web = json([...files].filter(([path]) => path !== cvPath && path !== bibliographyPath));
  assert.doesNotMatch(web, /private|never-publish|lab\.example|STUDENT|PhD/i);
  writeSnapshot(project, files);
  profile((p) => {
    p.cv.languages = [
      { name: '日本語（Japanese）', level: 'Native' },
      { name: 'Deutsch（German）', level: 'Elementary' },
    ];
  });
  const updated = compile(read());
  assert.deepEqual(parse(updated.get(cvPath)).languages.items, [
    { name: '日本語（Japanese）', level: 'Native' },
    { name: 'Deutsch（German）', level: 'Elementary' },
  ]);
  assert.deepEqual(changes(project, updated), { write: [cvPath], remove: [] });
  writeFileSync(join(project, cvPath), 'manual');
  assert.throws(() => verifySnapshot(project), /cv\.yaml/);
});
test('invalid structure and aliases cannot expose private YAML fields', (t) => {
  const { read, base, profile } = fixture(t);
  const file = join(base, 'Profile.yaml');
  const original = readFileSync(file, 'utf8');
  for (const invalid of [
    original + '\nabout: duplicate\n',
    original + '\n---\nname: extra\n',
    original.replace('name: Test', 'name: &private Test').replace('about: Bio', 'about: *private'),
    original.replace('about: Bio', 'about: ['),
  ]) {
    writeFileSync(file, invalid);
    assert.throws(() => read(), /Profile\.yaml/);
  }
  for (const edit of [
    (p) => { delete p.cv.contact; },
    (p) => { p.news = null; },
    (p) => { p.software = null; },
    (p) => { p.software = {}; },
    (p) => { p.contact = p.cv.contact; },
    (p) => { p.about = p.cv.contact; },
    (p) => { p.links[0].web = 'false'; },
    (p) => { p.cv.languages = 'English'; },
  ]) {
    profile(edit);
    assert.throws(() => compile(read()), /Profile\.yaml/);
  }
});
test('multiple degrees at one school stay separate and CV-only edits leave the web unchanged', (t) => {
  const { read, profile, project } = fixture(t);
  writeSnapshot(project, compile(read()));
  profile((p) => {
    p.cv.education = ['PhD', 'MSc'].map((degree) => ({ organization: 'School', period: '2025', degree }));
  });
  const files = compile(read());
  assert.deepEqual(parse(files.get(cvPath)).education.entries.map((item) => item.title), ['PhD', 'MSc']);
  assert.deepEqual(changes(project, files), { write: [cvPath], remove: [] });
});
test('link flags are independent, malformed links and missing dates stop sync', (t) => {
  const { read, profile } = fixture(t);
  const row = { id: 'work', label: 'Work', url: 'https://example.org', web: true, cv: false };
  profile((p) => { p.links = [row]; });
  const files = compile(read());
  assert.equal(parse(files.get(cvPath)).contact.links[0].show_in_cv, false);
  assert.equal(JSON.parse(files.get('site/content/home.json')).links[0].id, 'work');
  for (const links of [
    [row, row], [{ ...row, web: '?' }], [{ ...row, url: 'file:///secret' }], [{ ...row, cv: null }],
  ]) {
    profile((p) => { p.links = links; });
    assert.throws(() => read());
  }
  profile((p) => { delete p.cv.education[0].period; });
  assert.throws(() => read(), /period/);
});
test('YAML lists preserve publication rules, sort by date and reject malformed entries', (t) => {
  const { read, profile, fields, base } = fixture(t);
  const before = JSON.parse(compile(read()).get('site/content/software.json'));
  assert.deepEqual(before, [
    { name: 'Package', date: fields.date, description: 'A tool', url: 'https://example.org' },
  ]);
  profile((p) => {
    p.news = [
      { ...fields, title: 'old' },
      { ...fields, title: 'new', date: '2026-01-01' },
      { ...fields, title: 'hidden', published: false },
    ];
  });
  assert.deepEqual(JSON.parse(compile(read()).get('site/content/news.json')).map((x) => x.content), ['new', 'old']);
  for (const invalid of [
    {}, [null], [fields, { ...fields, homepage: 'false' }],
    [{ ...fields, end_date: '2025-01-01' }], [{ ...fields, pinned: true }, { ...fields, pinned: true }],
  ]) {
    profile((p) => { p.news = invalid; });
    assert.throws(() => compile(read()));
  }
  profile((p) => { delete p.software[0].description; });
  assert.throws(() => compile(read()), /description/);
  const path = join(base, 'Profile.yaml');
  writeFileSync(path, readFileSync(path, 'utf8') + '\nsoftware: []\n');
  assert.throws(() => read(), /Profile\.yaml/);
});
test('news and software edit their own outputs without changing CV or home data', (t) => {
  const { read, base, project, profile } = fixture(t);
  writeSnapshot(project, compile(read()));
  for (const [key, kind] of [['news', 'news'], ['software', 'softwares']]) {
    profile((p) => { p[key] = []; });
    const next = compile(read());
    assert.deepEqual(changes(project, next), { write: ['site/content/' + key + '.json'], remove: [] });
    const result = draft(kind, 'A draft', {}, base);
    assert.equal(parse(result.text)[key][0].published, false);
  }
});
test('a CV-only change invalidates a reviewed plan, including edits outside the web bibliography', async (t) => {
  const { project, base, read, profile } = fixture(t);
  writeSnapshot(project, compile(read()));
  assert.equal(plan(read()).pdf, true);
  writeFileSync(join(project, pdfPath), 'generated');
  const initial = plan(read());
  assert.equal(initial.pdf, false);
  const bib = join(base, 'publications.bib');
  const before = readFileSync(bib, 'utf8');
  writeFileSync(bib, before + '\n% changed\n');
  assert.notEqual(plan(read()).stamp, initial.stamp);
  assert.equal(plan(read()).pdf, true);
  await assert.rejects(sync(read(), initial.stamp), /content has changed/);
  writeFileSync(bib, before);
  profile((p) => { p.cv.languages = [{ name: 'Japanese', level: 'Native' }]; });
  assert.equal(plan(read()).pdf, true);
  await assert.rejects(sync(read(), initial.stamp), /content has changed/);
});
test('preparing a draft is side-effect free and creating one does not clobber notes', (t) => {
  const { read, base } = fixture(t);
  const post = draft('posts', 'テスト', {}, base);
  assert.match(post.path, /^Articles\/\d{8}_post\.md$/);
  assert.match(post.text, /published: false/);
  assert.match(post.text, /^lang: en$/m);
  assert(!existsSync(join(base, post.path)));
  const before = compile(read());
  for (const [kind, key] of [['news', 'title'], ['softwares', 'name']]) {
    const title = 'Test: #1';
    const { path, previous, text } = draft(kind, title, {}, base);
    assert.equal(readFileSync(join(base, path), 'utf8'), previous);
    assert.equal(path, 'Profile.yaml');
    const updated = parse(text);
    const list = kind === 'news' ? 'news' : 'software';
    assert.deepEqual(Object.keys(updated), ['name', 'about', 'news', 'links', 'cv', 'software']);
    const item = updated[list].shift();
    assert.equal(item[key], title);
    assert.equal(item.published, false);
    assert.deepEqual(updated, parse(previous));
    writeFileSync(join(base, path), text);
    assert.deepEqual(compile(read()), before);
  }
  const name = createNote('posts', '日本語の記事', {}, base);
  assert.equal(read().records.posts.find((n) => n.path === name).meta.published, false);
  assert.notEqual(name, createNote('posts', '日本語の記事', {}, base));
});
test('exports are idempotent, flag removals and refuse manual edits', async (t) => {
  const { read, project } = fixture(t);
  const files = compile(read());
  writeSnapshot(project, files);
  verifySnapshot(project);
  assert.deepEqual(changes(project, compile(read())), { write: [], remove: [] });
  const state = read();
  state.records.posts.forEach((n) => (n.meta.published = false));
  const { diff, stamp } = plan(state);
  assert.deepEqual(diff.remove, ['site/content/posts/stable.md']);
  await assert.rejects(sync(state, stamp), /allow-removals/);
  writeFileSync(join(project, 'site/content/news.json'), 'hand edited');
  assert.throws(() => verifySnapshot(project));
  assert.equal(readFileSync(join(project, 'site/content/news.json'), 'utf8'), 'hand edited');
});
