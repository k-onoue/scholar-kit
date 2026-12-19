import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { analytics, report } from '../cms/plugin/analytics.mjs';

const token = 'example-test-token';
const site = 'test-site';
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'website-analytics-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'config'), { recursive: true });
  const file = join(root, 'config/site.yaml');
  writeFileSync(file, 'goatcounter: ""\n');
  const keys = new Map();
  const store = (code, value) => value ? keys.set(code, value) : keys.get(code);
  return { run: (data, request) => analytics(data, root, store, request), keys,
    config: () => ({ site: parse(readFileSync(file, 'utf8')).goatcounter }) };
}

test('initial setup verifies the key, stores only the public code, and works with no hits', async (t) => {
  const { run, keys, config } = fixture(t);
  const empty = async () => Response.json({ hits: null, more: false });
  assert.deepEqual(await run({}), { site: '' });
  await assert.rejects(run({ site, token }, async () => new Response(null, { status: 403 })), /Read statistics/);
  assert.deepEqual(config(), { site: '' });
  assert.equal(keys.size, 0);
  const connected = await run({ site, token }, empty);
  assert(connected.configured);
  assert.deepEqual(config(), { site });
  assert.equal(keys.get(site), token);
  assert(!JSON.stringify(connected).includes(token));
  assert.deepEqual((await run({}, empty)).data.totals, [0, 0, 0, 0]);
  await assert.rejects(run({ site: 'another-site', token }, empty), /site code/);
  await assert.rejects(run({ token: 'other-example-test-token' }, async () => new Response(null, { status: 401 })));
  assert.equal(keys.get(site), token);
});

test('paginated visits, referral and country counts exclude click events', async () => {
  const hit = (path_id, path, count, title) => ({ path_id, path, count, title, event: !path.startsWith('/') });
  const result = await report(site, token, 30, async (url, init) => {
    const { origin, pathname, searchParams: q } = new URL(url);
    assert.equal(origin, 'https://test-site.goatcounter.com');
    assert(!url.includes(token));
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.Authorization, 'Bearer ' + token);
    const duration = Date.parse(q.get('end')) - Date.parse(q.get('start'));
    assert(Math.abs(duration / 86400000 - 30) < 0.05);
    if (pathname === '/api/v0/stats/hits') {
      if (!q.has('exclude_paths')) return Response.json({ more: true, hits: [
        hit(1, '/', 14), hit(2, '/blog/post/', 9, 'Article'), hit(3, 'paper:abc', 8, 'Publication'),
      ] });
      assert.equal(q.get('exclude_paths'), '1,2,3');
      return Response.json({ more: false, hits: [
        hit(4, 'link:github', 5, 'GitHub'), hit(5, 'package:Package', 4), hit(6, 'repository:Package', 3),
      ] });
    }
    assert.equal(q.get('include_paths'), '1,2');
    const name = pathname.endsWith('/toprefs') ? 'Google' : 'Japan';
    return Response.json({ stats: [{ name, count: 10 }] });
  });
  assert.deepEqual(result.totals, [23, 8, 7, 5]);
  assert.deepEqual(result.posts, [['Article', 9]]);
  assert.deepEqual(result.papers, [['Publication', 8]]);
  assert.deepEqual(result.software, [['Package · Package', 4], ['Package · Repository', 3]]);
  assert.deepEqual(result.sources, [['Google', 10]]);
  assert.deepEqual(result.countries, [['Japan', 10]]);
});

test('invalid account names, API failures and malformed data never disclose the key', async () => {
  for (const code of ['invalid.example', 'https://example.org/', 'x@y', '-test', 'x\n']) {
    await assert.rejects(report(code, token, 7, () => assert.fail()), /site code/);
  }
  await assert.rejects(report(site, token, 30, async () => { throw Error(token); }), /Could not reach/);
  await assert.rejects(report(site, token, 30, async () => new Response(token, { status: 429 })), /rate limit/);
  await assert.rejects(report(site, token, 30, async () => Response.json({ hits: [{}] })), /Unexpected/);
});
