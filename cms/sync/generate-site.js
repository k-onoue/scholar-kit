import MarkdownIt from 'markdown-it';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog, publicData } from './catalog.mjs';
import { basePath, demoUrl, siteLink, siteSettings } from './settings.mjs';
import { atomic, inside, note } from './source.mjs';
import { verifySnapshot } from './snapshot.mjs';
import { generateFavicons } from '../images/favicon.mjs';

// Only Photos and the favicon are read directly. Articles use the reviewed snapshot.
const root = fileURLToPath(new URL('../../', import.meta.url));
const snapshot = verifySnapshot(root);
await generateFavicons(root);
for (const name of ['LICENSE', 'NOTICE']) {
  atomic(inside(root, 'site/static/' + name + '.txt'), readFileSync(inside(root, name)));
}
const home = JSON.parse(readFileSync(join(root, 'site/content/home.json'), 'utf8'));
const { links, references, photos } = publicData(home, catalog(root));
const dest = join(root, 'site/content/generated');
mkdirSync(join(dest, 'images'), { recursive: true });
// Keep the local filename out of URLs, including spaces and non-ASCII characters.
const imports = photos.map((id, i) => {
  const name = 'photo-' + i + extname(id).toLowerCase();
  copyFileSync(join(root, 'WebsiteCMS/Photos', id), join(dest, 'images', name));
  return 'import photo' + i + ' from ' + JSON.stringify('./images/' + name + '?url') + ';';
});
imports.push(
  'const photos: string[] = [' + photos.map((_, i) => 'photo' + i).join(',') + '];',
  'export default photos;',
  '',
);
// Disable author-supplied HTML. MarkdownIt escapes text and checks link protocols.
const markdown = new MarkdownIt({ html: false });
const normalize = markdown.normalizeLink;
markdown.normalizeLink = (url) => siteLink(normalize(url));
const about = markdown.render(home.about || '');
const career = Object.fromEntries(Object.entries(home.career ?? {}).map(([section, rows]) => [
  section, rows.map(row => ({ ...row, description: row.description.map(note => markdown.renderInline(note)) })),
]));
const list = (name) => JSON.parse(readFileSync(join(root, 'site/content', name + '.json'), 'utf8'));
const nonempty = {
  photos: photos.length, about, news: list('news').length,
  posts: Object.keys(snapshot).some((path) => path.startsWith('site/content/posts/') &&
    note(path, readFileSync(join(root, path), 'utf8')).meta.homepage),
  publications: references.length, softwares: list('software').length, links: links.length,
};
const sections = home.sections.filter(name => nonempty[name] || career[name]?.length);
const settings = siteSettings(root);
if (basePath) Object.assign(settings, { url: demoUrl, goatcounter: '', searchConsole: false });
const generated = {
  'settings.json': JSON.stringify(settings, null, 2) + '\n',
  'photos.ts': imports.join('\n'),
  'profile.json': JSON.stringify({ about, links, career, sections }, null, 2) + '\n',
  'references.json': JSON.stringify(references, null, 2) + '\n',
};
for (const [name, value] of Object.entries(generated)) writeFileSync(join(dest, name), value);
console.log(
  'WebsiteCMS: ' +
    photos.length +
    ' photos, ' +
    references.length +
    ' publications, ' +
    links.length +
    ' links',
);
