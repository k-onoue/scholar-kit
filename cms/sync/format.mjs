import { isDeepStrictEqual } from 'node:util';
import { bibliography, requireValue as check } from './catalog.mjs';
import { profileData, profilePath } from './data.mjs';

export function formatProfile(raw) {
  const { doc, value } = profileData(raw);
  // Serialize the document, including comments, in the user's key order.
  const text = doc.toString({ indent: 2, lineWidth: 0 });
  if (raw !== text) {
    const next = profileData(text);
    check(isDeepStrictEqual(next.value, value), profilePath + ' changed during formatting. Check the profile values.');
  }
  return text;
}

// Only replace layout spans identified by the existing BibTeX parser. Copy every
// value verbatim, including nested braces, quoted text, URL escapes and pages.
export function formatBib(raw) {
  if (!raw.trim()) return raw;
  let out = '', cursor = 0, lastEntry = 0;
  function replace(start, end, text) {
    out += raw.slice(cursor, start) + text;
    cursor = end;
  }
  const before = bibliography(raw, {
    entry(start, end, type, opener, key) {
      if (lastEntry && !raw.slice(lastEntry, start).trim()) replace(lastEntry, start, '\n\n');
      replace(start, end, '@' + type + opener + key + ',');
    },
    separator(start, end, closing) {
      const gap = raw.slice(start, end);
      // Keep line comments and their terminating newline.
      const prefix = gap.includes('%') ? gap.trimEnd() : gap.replace(/\s/g, '');
      replace(start, end, prefix + (closing ? '\n' : '\n  '));
    },
    field(start, end, name) {
      replace(start, end, name + ' = ');
    },
    end(offset) {
      lastEntry = offset;
    },
  });
  if (!before.length) return raw;
  const text = (out + raw.slice(cursor)).trimEnd() + '\n';
  check(
    text.replace(/\s/g, '') === raw.replace(/\s/g, '') &&
      isDeepStrictEqual(bibliography(text), before),
    'Formatting changed the contents of publications.bib.',
  );
  return text;
}
