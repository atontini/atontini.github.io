import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const port = 4173;
const base = `http://127.0.0.1:${port}`;
const server = spawn('python', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', '_site'], { stdio: 'ignore' });
let browser;
let serverError;
server.on('error', error => { serverError = error; });
const pages = [];
const redirects = new Map([
  ['/archive/', '/blog-posts/'],
  ['/tokensave-7-19-0/', '/tokensave-scoped-graphs-and-safer-upgrades/'],
]);
const themeSwitch = page => page.getByRole('switch', { name: 'Dark mode' });
async function assertTheme(page, theme) {
  const toggle = themeSwitch(page);
  const dark = theme === 'dark';
  await toggle.waitFor({ state: 'visible' });
  assert.equal(await toggle.getAttribute('aria-checked'), String(dark));
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), theme);
  await page.waitForFunction(dark => {
    const toggle = document.querySelector('.theme-toggle');
    const indicator = toggle.querySelector('.theme-indicator').getBoundingClientRect();
    const [sun, moon] = Array.from(toggle.querySelectorAll('svg'), icon => icon.getBoundingClientRect());
    const active = dark ? moon : sun;
    return sun.right < moon.left &&
      Math.abs(indicator.left + indicator.width / 2 - active.left - active.width / 2) < 1;
  }, dark);
}
async function findPages(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const name = path.join(dir, entry.name);
    if (entry.isDirectory()) await findPages(name);
    else if (name.endsWith('.html')) pages.push('/' + path.relative('_site', name).split(path.sep).join('/'));
  }
}
try {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (serverError) throw serverError;
    try { if ((await fetch(base)).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
    if (attempt === 49) throw new Error('Preview server did not start');
  }
  browser = await chromium.launch();
  await findPages('_site');
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const url of pages) {
        if (redirects.has(url.replace(/index\.html$/, ''))) continue;
        await page.goto(base + url);
        await assertTheme(page, colorScheme);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow: ${url}, ${width}`);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        assert.deepEqual(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], `Accessibility: ${url}, ${width}, ${colorScheme}`);
      }
    }
  }
  for (const [source, destination] of redirects) {
    await page.goto(base + source);
    await page.waitForURL(base + destination);
  }
  await page.goto(base);
  const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
  for (const [name, destination] of [['Blog Posts', '/blog-posts/'], ['About', '/about/'], ['Home', '/']]) {
    await mainNav.getByRole('link', { name, exact: true }).click();
    assert.equal(new URL(page.url()).pathname, destination);
    assert.equal(await mainNav.getByRole('link', { name, exact: true }).getAttribute('aria-current'), 'page');
  }
  const homePosts = await page.locator('.post-item-title a').evaluateAll(links => links.map(link => link.href));
  await mainNav.getByRole('link', { name: 'Blog Posts', exact: true }).click();
  const archivePosts = await page.locator('.post-item-title a').evaluateAll(links => links.map(link => link.href));
  assert.deepEqual(homePosts, archivePosts.slice(0, 10));
  if (homePosts.length) {
    await page.goto(homePosts[0]);
    assert.equal(await page.locator('article.post-content h1').count(), 1);
  }
  await page.goto(base);
  await assertTheme(page, 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.querySelector('.theme-toggle').getAttribute('aria-checked') === 'false');
  await assertTheme(page, 'light');
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), null);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.querySelector('.theme-toggle').getAttribute('aria-checked') === 'true');
  await assertTheme(page, 'dark');

  const toggle = themeSwitch(page);
  const indicator = toggle.locator('.theme-indicator');
  assert.equal(await indicator.evaluate(el => getComputedStyle(el).transitionProperty), 'transform');
  assert.ok(await indicator.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration) > 0));
  await toggle.click();
  await assertTheme(page, 'light');
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'light');
  await page.reload();
  await assertTheme(page, 'light');
  await mainNav.getByRole('link', { name: 'About', exact: true }).click();
  await assertTheme(page, 'light');
  await toggle.click();
  await assertTheme(page, 'dark');
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await assertTheme(page, 'dark');

  // The head must apply the saved theme before the deferred switch script runs.
  const themeScript = '**/public/js/script.js';
  await page.route(themeScript, route => route.abort());
  await page.goto(base);
  assert.equal(await page.locator('.theme-toggle').isVisible(), false);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'dark');
  await page.unroute(themeScript);

  const skipPage = await context.newPage();
  await skipPage.goto(base);
  await skipPage.keyboard.press('Tab');
  assert.equal(await skipPage.evaluate(() => document.activeElement.textContent), 'Skip to content');
  await skipPage.keyboard.press('Enter');
  assert.equal(await skipPage.evaluate(() => document.activeElement.id), 'main');
  await skipPage.close();

  await page.reload();
  await assertTheme(page, 'dark');
  const navLinks = await mainNav.getByRole('link').count();
  for (let tab = 0; tab < navLinks + 2; tab++) await page.keyboard.press('Tab');
  assert.equal(await toggle.evaluate(el => el === document.activeElement && el.matches(':focus-visible')), true);
  assert.equal(await toggle.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
  await page.keyboard.press('Enter');
  await assertTheme(page, 'light');
  await page.keyboard.press('Space');
  await assertTheme(page, 'dark');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await indicator.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await page.keyboard.press('Space');
  await assertTheme(page, 'light');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  assert.equal(await page.locator('.author-avatar').evaluate(el => getComputedStyle(el).animationName), 'none');

  // Isolate synthetic overflow from any published article and its markup.
  await page.goto(base + '/about/');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.locator('.prose').evaluate(el => {
    el.insertAdjacentHTML('beforeend', `<pre id="fixture-code" tabindex="0"><code>${'long_identifier_'.repeat(80)}</code></pre><table id="fixture-table" tabindex="0"><caption>Overflow check</caption><thead><tr><th scope="col">${'wide_column_'.repeat(30)}</th></tr></thead><tbody><tr><td>Value</td></tr></tbody></table>`);
  });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  for (const selector of ['#fixture-code', '#fixture-table']) {
    const scroller = page.locator(selector);
    assert.equal(await scroller.evaluate(el => el.scrollWidth > el.clientWidth), true);
    await scroller.focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(id => document.querySelector(id).scrollLeft > 0, selector);
  }
  const noJS = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark', viewport: { width: 390, height: 844 } });
  const plain = await noJS.newPage();
  await plain.goto(base);
  assert.equal(await plain.locator('h1').count(), 1);
  assert.equal(await plain.locator('.theme-toggle').isVisible(), false);
  assert.equal(await plain.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'dark');
  await plain.emulateMedia({ colorScheme: 'light' });
  assert.equal(await plain.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'light');
  await noJS.close();
  const noStorage = await browser.newContext({ colorScheme: 'light' });
  await noStorage.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked'); } }));
  const blocked = await noStorage.newPage();
  blocked.on('pageerror', error => failures.push(error.message));
  await blocked.goto(base);
  await assertTheme(blocked, 'light');
  await themeSwitch(blocked).click();
  await assertTheme(blocked, 'dark');
  await blocked.reload();
  await assertTheme(blocked, 'light');
  await noStorage.close();
  assert.deepEqual(failures, []);
  console.log(`Passed axe accessibility and responsive checks for ${pages.length} pages at four widths in both themes; theme persistence, keyboard, reduced motion, overflow, no-JS and blocked storage checks pass.`);
} finally {
  await browser?.close();
  server.kill();
}
