import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { requireValue as check } from '../sync/catalog.mjs';
import { inspectPublic } from './check.mjs';

const exec = promisify(execFile);
const marker = '.website-pages';
const main = 'refs/heads/main';

export function destination(url) {
  const owner = /^https:\/\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\.github\.io$/i.exec(url)?.[1];
  check(owner && !owner.includes('--'), 'For GitHub Pages, use https://username.github.io with your GitHub username.');
  return { owner, remote: 'https://github.com/' + owner + '/' + owner + '.github.io.git' };
}

// No commands operate in the user's working tree. Even the initial commit
// is created in a disposable directory containing only verified output.
export async function publishPages(dir, state, target, digest) {
  const work = mkdtempSync(join(tmpdir(), 'website-pages-'));
  const { owner, remote } = target;
  const label = 'scholar-kit/' + owner;
  // A launcher running inside another Git process may pass its repository
  // through the environment. Only the temporary work tree belongs here.
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE',
    'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE']) delete env[key];
  async function git(...args) {
    try {
      const { stdout } = await exec('git', ['-c', 'user.name=' + owner, '-c',
        'user.email=' + owner + '@users.noreply.github.com', ...args],
      { cwd: work, env, timeout: 90000 });
      return stdout.trim();
    } catch (e) {
      if (e.code === 'ENOENT') throw Error('Install Git to publish your site.');
      throw Error('Unable to publish. Check the repository name, GitHub sign-in and write permissions.');
    }
  }
  try {
    const files = inspectPublic(dir, state);
    check(files.digest === digest, 'The reviewed files have changed. Run Export again.');
    for (const path of files.files) {
      const dest = join(work, path);
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(join(dir, path), dest);
    }
    check(inspectPublic(work, state).digest === digest, 'The files changed while being copied. Review them again.');
    await git('init', '-q', '-b', 'main');
    const heads = await git('ls-remote', '--heads', remote);
    if (heads) {
      check(heads.split('\n').length === 1 && heads.endsWith('\t' + main), 'Use an empty repository dedicated to this site.');
      await git('fetch', '--quiet', '--depth=1', remote, main);
      const list = (await git('ls-tree', '--name-only', 'FETCH_HEAD')).split('\n');
      // Upgrade the original template's marker only for the same Pages owner.
      const previous = list.includes(marker) && await git('show', 'FETCH_HEAD:' + marker);
      check(previous === label || previous === 'obsidian-website-template/' + owner,
        'Stopped to protect an existing site. Choose an empty repository dedicated to this site.');
      await git('update-ref', main, 'FETCH_HEAD');
    }
    writeFileSync(join(work, marker), label + '\n');
    await git('add', '-f', '--all', '--', '.');
    if (heads && !(await git('diff', '--cached', '--name-only', 'HEAD'))) return 'The published site is up to date.';
    await git('commit', '-qm', 'save');
    await git('push', '--no-follow-tags', remote, 'HEAD:' + main);
    return 'Files sent. Check GitHub Pages for the deployment.';
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
