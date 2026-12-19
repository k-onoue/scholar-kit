// Local browser smoke test for the generated template. Never contact third parties.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import sirv from 'sirv';
import { readSource } from '../cms/sync/source.mjs';
import { demoFolder, demoUrl, siteSettings } from '../cms/sync/settings.mjs';
const state = readSource();
const { copyrightYear } = siteSettings(state.project);
const demo = process.argv[2] === '--pages';
const output = process.argv[demo ? 3 : 2];
const folder = demo ? demoFolder : 'publish';
const base = demo ? new URL(demoUrl).pathname : '';
const serve = sirv(folder);
const server = createServer((req, res) => {
  // Mount only the intended directory. Never mask a missing prefix with a root site.
  if (!req.url.startsWith(base + '/')) return res.writeHead(404).end();
  req.url = req.url.slice(base.length);
  serve(req, res);
}).listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const root = origin + base;
if (output) await mkdir(output, { recursive: true });

async function checkFooter(page) {
  const footer = page.getByRole('contentinfo');
  const project = footer.getByRole('link', { name: 'ScholarKit', exact: true });
  assert.equal(await project.getAttribute('href'), 'https://github.com/k-onoue/scholar-kit');
  assert.ok(await project.isVisible());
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
    assert.deepEqual(await readFile(folder + '/' + name + '.txt'), await readFile(name));
  }
  assert.match(await readFile(folder + '/THIRD-PARTY-NOTICES.txt', 'utf8'), /svelte/i);
  browser = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  for (const width of [390, 1200]) {
    const page = await browser.newPage({ viewport: { width, height: 780 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', res => {
      if (res.url().startsWith(origin + '/') && res.status() >= 400) errors.push(res.url());
    });
    if (demo) await page.addInitScript(() => {
      if (!sessionStorage.seeded) {
        localStorage.setItem('theme', 'dark');
        localStorage.setItem('fontSize', '150');
        sessionStorage.seeded = 'yes';
      }
    });
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.includes('goatcounter.com')) errors.push('analytics active on localhost');
      if (url.startsWith(origin + '/') && !url.startsWith(root + '/')) errors.push(url);
      return url.startsWith(root + '/') ? route.continue() : route.abort();
    });
    const result = await page.goto(root + '/');
    assert.equal(result.status(), 200);
    await page.waitForLoadState('networkidle');
    assert.equal(await page.title(), state.profile.web.name);
    assert.equal(await page.locator('header .logo').getAttribute('href'), base + '/');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    if (demo) assert.equal(await page.evaluate(() => document.documentElement.style.fontSize), '');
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
    if (first) {
      assert.equal(await jump.getAttribute('href'), base + '/#' + first);
      if (width === 390) await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await jump.click({ timeout: 5000 });
      await page.waitForURL(root + '/#' + first, { timeout: 5000 });
      await page.locator('header .logo').click();
      await page.waitForURL(root + '/', { timeout: 5000 });
    }
    const carousel = page.locator('.image-carousel img');
    assert.equal(await carousel.count(), Number(state.groups.photos.length > 0));
    if (state.groups.photos.length) await carousel.evaluate(img => img.decode());
    assert(!/No (posts|software|news|publications) found\./i.test(await page.locator('body').innerText()));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const hasPosts = state.records.posts.some(n => n.meta.published && n.meta.homepage);
    assert.equal(await page.locator('#posts').count(), Number(hasPosts));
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
    if (demo) assert.equal(await page.evaluate(() => localStorage.fontSize), '150');
    await page.getByRole('button', { name: 'Reset font size to 110%' }).click();
    await page.keyboard.press('Escape');
    for (const post of state.records.posts.filter(n => n.meta.published)) {
      const article = root + '/blog/' + post.meta.slug + '/';
      if (post.meta.homepage) {
        const link = page.locator('#posts a[href="' + base + '/blog/' + post.meta.slug + '/"]');
        await link.click({ timeout: 5000 });
        await page.waitForURL(article, { timeout: 5000 });
        assert.equal(await page.locator('article h1').innerText(), post.meta.title);
      }
      // A direct visit must work without the home page or an SPA fallback.
      const response = await page.goto(article, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('article').count(), 1);
      await checkFooter(page);
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
      if (hasPosts) assert.equal(await page.locator('header a[aria-current="location"]').innerText(), 'Posts');
      const images = page.locator('article img[src^="' + base + '/blog/"][src$=".webp"]');
      if (demo) assert.equal(await images.count(), 2);
      await images.evaluateAll(items => Promise.all(items.map(img => img.decode())));
      if (output) await page.screenshot({ path: join(output, width + '-' + post.meta.slug + '.png'), fullPage: true, animations: 'disabled' });
      await page.locator('article a.back-link').click();
      await page.waitForURL(root + (hasPosts ? '/#posts' : '/'), { timeout: 5000 });
      if (hasPosts) await page.locator('#posts').waitFor({ timeout: 5000 });
      await page.locator('header .logo').click();
      await page.waitForURL(root + '/', { timeout: 5000 });
    }
    if (demo) {
      assert.deepEqual(await page.evaluate(() => [localStorage.theme, localStorage.fontSize]), ['dark', '150']);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Desktop + mobile, light + dark, article links and local analytics checks passed.');
} finally {
  await browser?.close();
  server.close();
}
