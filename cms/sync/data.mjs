import { parseDocument, isSeq } from 'yaml';
import { requireValue as check } from './catalog.mjs';

export const profilePath = 'Profile.yaml';
export const lists = { news: 'news', softwares: 'software' };

export function profileData(source) {
  const doc = parseDocument(source, { prettyErrors: false });
  const issue = doc.errors[0] ?? doc.warnings[0];
  if (issue) {
    const line = source.slice(0, issue.pos[0]).split('\n').length;
    throw Error(profilePath + ' line ' + line + ' — check the YAML (' + issue.code + ').');
  }
  let value;
  try {
    value = doc.toJS({ maxAliasCount: 0 });
  } catch {
    throw Error(profilePath + ' — use plain YAML without aliases.');
  }
  check(value && typeof value === 'object' && !Array.isArray(value), 'Enter a name and bio in the name and about fields of Profile.yaml.');
  const records = {};
  for (const [kind, key] of Object.entries(lists)) {
    const path = profilePath + ' ' + key;
    if (!Object.hasOwn(value, key)) {
      records[kind] = [];
      continue;
    }
    check(isSeq(doc.get(key)), path + ' must be a list. Use [] for an empty list.');
    records[kind] = value[key]
      .map((meta, i) => {
        const item = path + '[' + i + ']';
        check(meta && typeof meta === 'object' && !Array.isArray(meta), item + ' must be an object.');
        return { path: item, meta };
      })
      .sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date)));
  }
  return { doc, value, records };
}
