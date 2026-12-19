import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import { profilePath } from './data.mjs';
import { stringify } from 'yaml';
import { requireValue as check, validUrl } from './catalog.mjs';

export const cvPath = 'cv/cv.yaml';
const md = new MarkdownIt({ html: false });
const symbols = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  $: '\\$',
  '&': '\\&',
  '#': '\\#',
  '%': '\\%',
  _: '\\_',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
};
const escape = (value) => value.replace(/[\\{}$&#%_~^]/g, (c) => symbols[c]);
function safeURL(value) {
  check(!/[\\{}^\s]/.test(value), 'URLs cannot contain spaces or invalid characters.');
  return validUrl(value);
}

// Only explicit formatting and ordinary web links become LaTeX commands.
function tex(value) {
  const inline = md.parseInline(value, {})[0].children;
  return inline
    .map((t) => {
      if (t.type === 'text') return escape(t.content);
      if (t.type === 'softbreak' || t.type === 'hardbreak') return ' ';
      if (t.type === 'code_inline') return '\\texttt{' + escape(t.content) + '}';
      if (t.type === 'link_open')
        return '\\href{' + safeURL(t.attrGet('href')).replace(/[&%#]/g, (c) => '\\' + c) + '}{';
      if (t.type === 'strong_open') return '\\textbf{';
      if (t.type === 'em_open') return '\\textit{';
      if (['strong_close', 'em_close', 'link_close'].includes(t.type)) return '}';
      throw Error('Use plain text, lists, emphasis and links in CV entries.');
    })
    .join('');
}

function fields(value, key, required, optional = []) {
  const keys = required.split(' ');
  check(
    value && typeof value === 'object' && !Array.isArray(value) &&
      keys.every((k) => Object.hasOwn(value, k)) &&
      Object.keys(value).every((k) => keys.includes(k) || optional.includes(k)),
    profilePath + ' — check ' + key + ' (' + keys.join(', ') + ').',
  );
  return value;
}

function text(value, key, allowEmpty = false) {
  check(
    typeof value === 'string' && (allowEmpty || value.trim()) &&
      !/%%|<!--|\[\[|^>\s*\[!/m.test(value),
    profilePath + ' — check the text in ' + key + '.',
  );
  return value.trim();
}

function list(value, key) {
  check(Array.isArray(value), profilePath + ' — ' + key + ' must be a list.');
  return value;
}

function entries(value, role, style) {
  const rows = list(value, role);
  return rows.map((row, index) => {
    const key = role + '[' + index + ']';
    fields(row, key, 'organization period ' + role, ['description']);
    const items = list(row.description ?? [], key + '.description').map((s) => tex(text(s, key)));
    return {
      spacing: index === rows.length - 1 ? '0pt' : style.spacing,
      date: escape(text(row.period, key + '.period').replace(/[–—]/g, '--')),
      title: escape(text(row[role], key + '.' + role)),
      organization: escape(text(row.organization, key + '.organization')),
      description: items.length ? { bullets: items } : '',
    };
  });
}

function channels(rows) {
  const seen = new Set();
  const web = [], cv = [];
  for (const [i, row] of list(rows, 'links').entries()) {
    const key = 'links[' + i + ']';
    fields(row, key, 'id label url web cv');
    const id = text(row.id, key + '.id');
    check(/^[a-z][a-z0-9_-]*$/.test(id) && !seen.has(id), profilePath + ' — check ' + key + '.id.');
    seen.add(id);
    check(
      typeof row.web === 'boolean' && typeof row.cv === 'boolean',
      profilePath + ' — use true or false for web and cv in ' + key + '.',
    );
    const label = text(row.label, key + '.label');
    const url = safeURL(text(row.url, key + '.url'));
    cv.push({ id, label: escape(label), url, show_in_cv: row.cv });
    if (row.web) web.push({ id, label, url });
  }
  return { web, cv };
}

export function readProfile(project, value) {
  fields(value, 'profile', 'name about', ['news', 'links', 'cv', 'software']);
  const name = text(value.name, 'name');
  check(!/[<>{}\n]/.test(name), profilePath + ' — check your public name.');
  const about = text(value.about, 'about');
  const links = channels(value.links === undefined ? [] : value.links);
  if (value.cv === undefined) return { web: { name, about, links: links.web } };
  const layout = JSON.parse(readFileSync(join(project, 'cv/templates/cv-layout.json'), 'utf8'));
  const data = fields(value.cv, 'cv', 'contact research_interest education experience languages');
  const contact = fields(data.contact, 'cv.contact', 'title address email website');
  const mail = text(contact.email, 'cv.contact.email', true);
  check(
    !mail || /^[^\s@{}%#&\\^~$]+@[^\s@{}%#&\\^~$]+$/.test(mail),
    profilePath + ' — check cv.contact.email.',
  );
  const website = text(contact.website, 'cv.contact.website', true);
  const lines = (key) =>
    list(contact[key], 'cv.contact.' + key).map((line) => escape(text(line, 'cv.contact.' + key)));
  const languages = list(data.languages, 'cv.languages').map((row, i) => {
    const key = 'cv.languages[' + i + ']';
    fields(row, key, 'name level');
    return { name: escape(text(row.name, key)), level: escape(text(row.level, key)) };
  });

  const cv = {
    contact: {
      heading: layout.contact,
      address: lines('address'),
      email: mail,
      website: website ? safeURL(website) : '',
      links: links.cv,
    },
    identity: {
      photo: layout.photo,
      name: escape(name.toUpperCase()),
      lines: lines('title'),
    },
    profile: {
      heading: layout.profile,
      paragraphs: text(data.research_interest, 'cv.research_interest').split(/\n\s*\n/).map(tex),
    },
    education: {
      heading: layout.education.heading,
      entries: entries(data.education, 'degree', layout.education),
    },
    work_experience: {
      heading: layout.work_experience.heading,
      entries: entries(data.experience, 'position', layout.work_experience),
    },
    publications: {
      heading: layout.publications.heading,
      highlight_author: name,
      groups: layout.publications.groups,
    },
    presentations: layout.presentations,
    languages: { heading: layout.languages, items: languages },
  };
  // Keep the web projection deliberately small. Never spread a CV object into home.json.
  return {
    web: { name, about, links: links.web },
    yaml:
      '# Generated from Obsidian Profile.yaml. Edit the source in Obsidian.\n' +
      stringify(cv, { lineWidth: 0, compat: 'yaml-1.1' }),
  };
}
