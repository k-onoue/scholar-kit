// Local browser smoke test for the generated template. Never contact third parties.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import sirv from 'sirv';
import { readSource } from '../cms/sync/source.mjs';
const state = readSource();
const server = createServer(sirv('publish')).listen(0, '127.0.0.1');
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port;
const output = process.argv[2];
if (output) await mkdir(output, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  for (const width of [390, 1200]) {
    const page = await browser.newPage({ viewport: { width, height: 780 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.includes('goatcounter.com')) errors.push('analytics active on localhost');
      return url.startsWith(root + '/') ? route.continue() : route.abort();
    });
    const result = await page.goto(root);
    assert.equal(result.status(), 200);
    await page.waitForLoadState('networkidle');
    assert.equal(await page.title(), state.profile.web.name);
    assert.equal(await page.locator('#about').count(), 1);
    assert(!/No (posts|software|news|publications) found\./i.test(await page.locator('body').innerText()));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('#posts').count(),
      Number(state.records.posts.some(n => n.meta.published && n.meta.homepage)));
    for (const { label, url } of state.profile.web.links) {
      const link = page.locator('#links-content').getByRole('link', { name: label, exact: true }).first();
      assert.equal((await link.innerText({ timeout: 3000 })).trim(), label);
      assert.equal(await link.getAttribute('href', { timeout: 3000 }), url);
    }
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.getByRole('button', { name: 'Toggle dark mode' }).click();
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
      if (output) await page.screenshot({ path: join(output, width + '-' + theme + '.png'), fullPage: true, animations: 'disabled' });
    }
    for (const post of state.records.posts.filter(n => n.meta.published)) {
      const response = await page.goto(root + '/blog/' + post.meta.slug + '/');
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('article').count(), 1);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Desktop + mobile, light + dark, article links and local analytics checks passed.');
} finally {
  await browser?.close();
  server.close();
}
