import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { inspectPublic } from '../cms/publish/check.mjs';
import { destination, publishPages } from '../cms/publish/git.mjs';
import { compile, readSource } from '../cms/sync/source.mjs';
import { plan } from '../cms/sync/pipeline.mjs';
import { draft } from '../cms/sync/create.mjs';
import { profileSummary, editProfile } from '../cms/plugin/profile-form.mjs';

function minimal(t) {
  const project = mkdtempSync(join(tmpdir(), 'website test '));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  const base = join(project, 'WebsiteCMS');
  mkdirSync(join(base, 'Articles'), { recursive: true });
  const profile = join(base, 'Profile.yaml');
  writeFileSync(profile, '# public\nname: Example\nabout: A short introduction.\n');
  const dir = join(project, 'publish');
  mkdirSync(dir);
  writeFileSync(join(dir, '.nojekyll'), '');
  writeFileSync(join(dir, 'index.html'), '<html>public</html>');
  const state = readSource(base, project);
  return { base, profile, state, dir, project };
}

test('only name and about are needed, even with no CV, images, posts or bibliography', t => {
  const { state, base, profile } = minimal(t);
  assert(!compile(state).has('cv/cv.yaml'));
  assert.equal(plan(state).pdf, false);
  assert.equal(state.records.posts.length, 0);
  const p = profileSummary(base);
  const edited = editProfile(base, { ...p, name: '日本語', about: 'One\nTwo' });
  assert.equal(edited.previous, readFileSync(profile, 'utf8'));
  assert.equal(parse(edited.text).name, '日本語');
  assert(edited.text.includes('# public'));
  for (const [kind, key] of [['news', 'news'], ['softwares', 'software']]) {
    assert.equal(parse(draft(kind, 'New', {}, base).text)[key][0].published, false);
  }
  writeFileSync(profile, edited.text);
  assert.throws(() => editProfile(base, p), /has changed/);
});

test('public output refuses unexpected files, unknown article URLs and symlinks', t => {
  const { state, dir, profile } = minimal(t);
  const check = () => inspectPublic(dir, state);
  assert.equal(check().files.length, 2);
  for (const path of ['Profile.yaml', 'resume.pdf', '.env', '.git', 'draft.md']) {
    writeFileSync(join(dir, path), 'private');
    assert.throws(check);
    rmSync(join(dir, path));
  }
  mkdirSync(join(dir, 'blog/secret'), { recursive: true });
  writeFileSync(join(dir, 'blog/secret/index.html'), 'private');
  assert.throws(check);
  rmSync(join(dir, 'blog'), { recursive: true });
  symlinkSync(profile, join(dir, 'favicon.ico'));
  assert.throws(check);
});

test('only user Pages addresses are accepted for one-click publishing', () => {
  assert.equal(destination('https://sample.github.io').remote, 'https://github.com/sample/sample.github.io.git');
  for (const url of ['', 'https://example.org', 'https://sample.github.io/demo', 'https://name@site.github.io'])
    assert.throws(() => destination(url));
});

test('an empty Pages repository receives only reviewed output and supports updates', async t => {
  const { dir, state, project, profile } = minimal(t);
  const remote = join(project, 'remote.git');
  const target = { owner: 'sample', remote };
  const git = (...args) => execFileSync('git', args, { cwd: project, encoding: 'utf8' }).trim();
  git('init', '--bare', '-q', '-b', 'main', remote);
  const send = digest => publishPages(dir, state, target, digest);
  const first = inspectPublic(dir, state);
  await send(first.digest);
  const tree = git('--git-dir=' + remote, 'ls-tree', '-r', '--name-only', 'main');
  assert.equal(tree, '.nojekyll\n.website-pages\nindex.html');
  assert.equal(git('--git-dir=' + remote, 'show', 'main:.website-pages'), 'scholar-kit/sample');
  assert(existsSync(profile));
  await send(first.digest);
  assert.equal(git('--git-dir=' + remote, 'rev-list', '--count', 'main'), '1');
  writeFileSync(join(dir, 'index.html'), 'second');
  await assert.rejects(send(first.digest), /files have changed/);
  await send(inspectPublic(dir, state).digest);
  assert.equal(git('--git-dir=' + remote, 'show', 'main:index.html'), 'second');
  assert.equal(git('--git-dir=' + remote, 'rev-list', '--count', 'main'), '2');
  await assert.rejects(publishPages(dir, state, { owner: 'another', remote }, inspectPublic(dir, state).digest), /protect an existing site/);
});

test('ScholarKit updates older Pages markers only for the same owner', async t => {
  const { dir, state, project } = minimal(t);
  const remote = join(project, 'pages.git');
  const git = (...args) => execFileSync('git', args, { cwd: project, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  writeFileSync(join(project, '.website-pages'), 'obsidian-website-template/sample\n');
  git('add', '.website-pages');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'legacy');
  git('clone', '-q', '--bare', '.', remote);
  const { digest } = inspectPublic(dir, state);
  await assert.rejects(publishPages(dir, state, { owner: 'other', remote }, digest), /protect an existing site/);
  await publishPages(dir, state, { owner: 'sample', remote }, digest);
  assert.equal(git('--git-dir=' + remote, 'show', 'main:.website-pages'), 'scholar-kit/sample');
});

test('never replace an existing unrelated site', async t => {
  const { dir, state, project } = minimal(t);
  const remote = join(project, 'existing');
  const git = (...args) => execFileSync('git', args, { cwd: project, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main', remote);
  writeFileSync(join(remote, 'README.md'), 'keep');
  git('-C', remote, 'add', '.');
  git('-C', remote, '-c', 'user.name=test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'existing');
  const head = git('-C', remote, 'rev-parse', 'HEAD');
  await assert.rejects(publishPages(dir, state, { owner: 'test', remote }, inspectPublic(dir, state).digest), /protect an existing site/);
  assert.equal(git('-C', remote, 'rev-parse', 'HEAD'), head);
});
