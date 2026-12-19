// Local browser smoke test for the generated template. Never contact third parties.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import sirv from 'sirv';
import { readSource } from '../cms/sync/source.mjs';
import { siteSettings } from '../cms/sync/settings.mjs';
const state = readSource();
const { copyrightYear } = siteSettings(state.project);
const server = createServer(sirv('publish')).listen(0, '127.0.0.1');
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port;
const output = process.argv[2];
if (output) await mkdir(output, { recursive: true });

async function checkFooter(page) {
  const footer = page.getByRole('contentinfo');
  const author = footer.getByRole('link', { name: 'Keisuke Onoue', exact: true });
  assert.equal(await author.getAttribute('href'), 'https://k-onoue.github.io/');
  assert.ok(await author.isVisible());
  const line = await footer.locator('p').innerText();
  assert.equal(line.replace(/\s+/g, ' ').trim(),
    `© ${copyrightYear} ${state.profile.web.name}, Powered by ScholarKit, a template by Keisuke Onoue.`);
  assert.ok(await footer.evaluate(el => el.scrollWidth <= el.clientWidth));
}

let browser;
try {
  for (const name of ['LICENSE', 'NOTICE']) {
    assert.deepEqual(await readFile('publish/' + name + '.txt'), await readFile(name));
  }
  assert.match(await readFile('publish/THIRD-PARTY-NOTICES.txt', 'utf8'), /svelte/i);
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
    const career = state.profile.web.career;
    const groups = ['experience', 'education', 'awards', 'grants'];
    for (const key of groups) {
      const rows = career[key] ?? [];
      const section = page.locator('#' + key);
      assert.equal(await section.count(), Number(rows.length > 0));
      assert.deepEqual(await section.locator('.item-title').allTextContents(), rows.map(r => r.title));
      if (rows.length) assert.equal(await section.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    }
    const first = groups.find(key => career[key]?.length);
    const jump = page.locator('header a').filter({ hasText: 'Background' });
    assert.equal(await jump.count(), Number(!!first));
    if (first) assert.equal(await jump.getAttribute('href'), '/#' + first);
    const carousel = page.locator('.image-carousel img');
    assert.equal(await carousel.count(), Number(state.groups.photos.length > 0));
    if (state.groups.photos.length) await carousel.evaluate(img => img.decode());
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
      await checkFooter(page);
      if (output) await page.screenshot({ path: join(output, width + '-' + theme + '.png'), fullPage: true, animations: 'disabled' });
    }
    const fixedSizes = () => page.locator('header .logo, header .header-clock, header .nav-links a, header button, footer p')
      .evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fontSize));
    const readingSize = () => page.locator('main').evaluate(node => parseFloat(getComputedStyle(node).fontSize));
    const initialFixedSizes = await fixedSizes();
    const initialReadingSize = await readingSize();
    await page.getByRole('button', { name: 'Adjust font size' }).click();
    await page.getByRole('button', { name: 'Increase font size' }).click();
    assert.ok(await readingSize() > initialReadingSize);
    assert.deepEqual(await fixedSizes(), initialFixedSizes);
    await page.getByRole('button', { name: 'Decrease font size' }).click({ clickCount: 2 });
    assert.ok(await readingSize() < initialReadingSize);
    assert.deepEqual(await fixedSizes(), initialFixedSizes);
    await page.getByRole('button', { name: 'Reset font size to 110%' }).click();
    await page.keyboard.press('Escape');
    for (const post of state.records.posts.filter(n => n.meta.published)) {
      const response = await page.goto(root + '/blog/' + post.meta.slug + '/');
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('article').count(), 1);
      await checkFooter(page);
      const images = page.locator('article img[src^="/blog/"][src$=".webp"]');
      await images.evaluateAll(items => Promise.all(items.map(img => img.decode())));
      if (output) await page.screenshot({ path: join(output, width + '-' + post.meta.slug + '.png'), fullPage: true, animations: 'disabled' });
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Desktop + mobile, light + dark, article links and local analytics checks passed.');
} finally {
  await browser?.close();
  server.close();
}
