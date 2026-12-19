import { readFileSync } from 'node:fs';
import { inside, hash, root } from '../sync/source.mjs';
import { profileData } from '../sync/data.mjs';
import { readProfile } from '../sync/profile.mjs';
import { requireValue as check, requireNoEmail } from '../sync/catalog.mjs';

export function profileSummary(base) {
  const source = readFileSync(inside(base, 'Profile.yaml'), 'utf8');
  const { value } = profileData(source);
  return { name: value.name, about: value.about, revision: hash(source) };
}

export function editProfile(base, { name, about, revision }) {
  const previous = readFileSync(inside(base, 'Profile.yaml'), 'utf8');
  check(revision === hash(previous), 'Profile.yaml has changed. Reopen the profile before editing.');
  const { doc } = profileData(previous);
  check(typeof name === 'string' && typeof about === 'string', 'Enter your name and bio.');
  doc.set('name', name.trim());
  doc.set('about', about.trim());
  const text = doc.toString({ lineWidth: 0 });
  const { web } = readProfile(root, profileData(text).value);
  requireNoEmail(JSON.stringify(web), 'Profile.yaml');
  return { previous, text };
}
