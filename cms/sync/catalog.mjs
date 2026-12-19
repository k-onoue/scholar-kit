import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

export const sections = [
  'photos', 'about', 'news', 'experience', 'education', 'awards', 'grants',
  'posts', 'publications', 'softwares', 'links',
];
export const requireValue = (ok, message) => {
  if (!ok) throw Error(message);
};

export function requireNoEmail(text, source) {
  requireValue(
    !/mailto:|[\w.+-]@[\w.-]+\.[a-z]{2,}\b/i.test(text),
    source + ' contains an email address or mail link that cannot be published.',
  );
}

export function validUrl(value) {
  requireValue(
    typeof value === 'string' && /^https?:\/\//i.test(value) && URL.canParse(value),
    'Check the URL.',
  );
  return value;
}

// Read only the fields displayed by PublicationSection. Nested groups in titles
// and quoted, multiline authors are both common in the CV.
export function bibliography(raw, layout) {
  const entries = [];
  let pos = 0;
  const heads = /^[ \t]*@(\w+)[ \t]*([({])/gm;
  for (let match; (match = heads.exec(raw)); ) {
    const [, type, opener] = match;
    const closer = opener === '{' ? '}' : ')';
    if (/^(?:comment|string|preamble)$/i.test(type)) {
      let depth = 1;
      while (heads.lastIndex < raw.length && depth) {
        const ch = raw[heads.lastIndex++];
        if (ch === '\\') heads.lastIndex++;
        else if (ch === opener) depth++;
        else if (ch === closer) depth--;
      }
      requireValue(!depth, 'Check the BibTeX comment or definition.');
      continue;
    }
    const keyMatch = /\s*([^,\s{}()]+)\s*,/y;
    keyMatch.lastIndex = heads.lastIndex;
    const key = keyMatch.exec(raw)?.[1];
    requireValue(key, 'Check the BibTeX citation key.');
    heads.lastIndex = keyMatch.lastIndex;
    layout?.entry(match.index, heads.lastIndex, type, opener, key);
    const entry = { type, key };
    pos = heads.lastIndex;
    while (pos < raw.length) {
      const spaces = /(?:[\s,]|%[^\n]*)*/y;
      spaces.lastIndex = pos;
      spaces.exec(raw);
      layout?.separator(pos, spaces.lastIndex, raw[spaces.lastIndex] === closer);
      pos = spaces.lastIndex;
      if (raw[pos] === closer) break;
      const field = /([\w-]+)\s*=\s*/y;
      field.lastIndex = pos;
      const spelling = field.exec(raw)?.[1];
      const name = spelling?.toLowerCase();
      requireValue(name, 'Check the BibTeX fields for ' + key);
      layout?.field(pos, field.lastIndex, spelling);
      pos = field.lastIndex;
      const delim = raw[pos];
      const grouped = delim === '{' || delim === '"';
      if (grouped) pos++;
      const start = pos;
      let depth = 0;
      for (; pos < raw.length; pos++) {
        const c = raw[pos];
        if (c === '\\') {
          pos++;
          continue;
        }
        if (!depth && (grouped ? c === (delim === '{' ? '}' : '"') : c === closer || /[,\s]/.test(c)))
          break;
        if (c === '{') depth++;
        if (c === '}') depth--;
      }
      if (
        [
          'title',
          'year',
          'author',
          'journal',
          'booktitle',
          'howpublished',
          'url',
          'doi',
          'pdf',
          'keywords',
        ].includes(name)
      )
        entry[name] = raw.slice(start, pos).trim();
      if (grouped) pos++;
    }
    requireValue(raw[pos] === closer, 'Check the closing delimiter for BibTeX entry ' + key);
    heads.lastIndex = pos + 1;
    layout?.end(heads.lastIndex);
    entries.push(entry);
  }
  return entries;
}

export const bibliographyPath = 'cv/publications.bib';

export function catalog(root, bib = readFileSync(join(root, bibliographyPath), 'utf8'), base = join(root, 'WebsiteCMS')) {
  const entries = bibliography(bib);
  const photoDir = join(base, 'Photos');
  const folder = lstatSync(photoDir, { throwIfNoEntry: false });
  requireValue(!folder || folder.isDirectory(), 'Use a real Photos folder.');
  const photos = (folder ? readdirSync(photoDir, { withFileTypes: true }) : [])
    .filter(
      (f) => f.isFile() && !f.name.startsWith('.') && /\.(?:webp|png|jpe?g|gif|avif)$/i.test(f.name),
    )
    .map((f) => f.name)
    .sort();
  requireValue(
    new Set(entries.map((entry) => entry.key)).size === entries.length,
    'BibTeX citation keys must be unique.',
  );
  return { photos, publications: entries };
}

export function publicData(home, groups) {
  const links = home.links.map(({ id, label, url }) => ({ id, label, url: validUrl(url) }));
  const references = (home.sections.includes('publications') ? groups.publications : []).map((entry) => {
    const { key, title, author, year, keywords } = entry;
    requireValue(title, 'Check the publication title for ' + key);
    // Send only the link and venue actually used on the public page.
    const { type, journal, booktitle, howpublished, url, doi, pdf } = entry;
    const target = url || (doi && 'https://doi.org/' + doi) || pdf;
    return {
      type,
      key,
      title,
      author,
      year,
      keywords,
      journal: journal || booktitle || howpublished,
      url: target ? validUrl(target) : undefined,
    };
  });
  const photos = home.sections.includes('photos') ? groups.photos : [];
  requireNoEmail(JSON.stringify(home), 'Home');
  requireNoEmail(JSON.stringify(references), 'Publications');
  return { links, references, photos };
}
