import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const require = createRequire(join(process.env.PORTFOLIO_QA_MODULES || root, 'package.json'));
const { chromium } = require('playwright-core');
const axePath = require.resolve('axe-core/axe.min.js');
const output = process.env.PORTFOLIO_SCREENSHOTS || '/tmp/jashan-indexed';
const stage = process.argv.includes('--capture-only') ? 'review' : 'final';
await mkdir(join(output, stage), { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain',
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = resolve(root, '.' + path);
    assert(file === root || file.startsWith(root + sep));
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(301, { Location: path + '/' }).end();
        return;
      }
      file = resolve(file, 'index.html');
    }
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' }).end(await readFile(file));
  } catch {
    res.writeHead(404, { 'Content-Type': mime['.html'] }).end(await readFile(resolve(root, '404.html')));
  }
});
await new Promise((ready, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', ready);
});
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.PORTFOLIO_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-background-networking'],
});
const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error' && !message.text().includes('404')) errors.push(message.text());
});
page.on('response', response => {
  if (response.status() >= 400 && !response.url().endsWith('/missing-route/')) errors.push(`${response.status()} ${response.url()}`);
});

const captures = new Map([
  ['home', '/'], ['atlas', '/projects/'], ['map', '/projects/map/?topic=hpc'],
  ['timeline', '/projects/timeline/'], ['sqlite', '/projects/sqlite-query-optimization/'],
  ['infiniband', '/projects/infiniband-isolation/'], ['allocator', '/projects/libmemctl/'],
  ['cache', '/projects/lru-k-buffer-cache/'], ['viper64', '/projects/viper64/'],
  ['lendingclub', '/projects/lendingclub-default/'], ['ledger', '/projects/financial-ledger/'],
  ['pipeline', '/projects/pipeline-parallel-training/'], ['extension', '/projects/exam-ct-downloader/'],
  ['about', '/about/'], ['learning', '/learning/'], ['writing', '/blog/'],
  ['article', '/blog/2025-05-20-two-pass-mips-assembler/'], ['contact', '/contact/'],
  ['404', '/missing-route/'],
]);

async function captureScreenshots() {
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme });
      const entries = theme === 'dark' ? [...captures].filter(([label]) => ['home', 'map', 'sqlite', 'article', '404'].includes(label)) : captures;
      for (const [label, path] of entries) {
        await page.goto(base + path);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(output, stage, `${label}-${theme}-${width}.png`), fullPage: true });
      }
    }
  }
  console.log(`Captured desktop and mobile screenshots in ${join(output, stage)}`);
}

async function verifyRoutes() {
  const sitemap = await (await fetch(base + '/sitemap.xml')).text();
  const routes = [...sitemap.matchAll(/<loc>https:\/\/jdsb06\.github\.io([^<]+)<\/loc>/g)].map(([, path]) => path);
  for (const path of routes) {
    assert.equal((await page.goto(base + path)).status(), 200, path);
    assert.equal(await page.locator('h1').count(), 1, path);
    assert(await page.evaluate(() => [...document.images].every(image => image.loading === 'lazy' || image.complete && image.naturalWidth)), path);
  }
  for (const [legacy, expected] of [['/projects/project-1/', '/projects/brainhack/'],['/projects/project-2/', '/projects/viper64/'],
    ['/projects/project-3/', '/projects/bookmyshow-cli/'],['/projects/project-4/', '/projects/'],['/projects/project-5/', '/projects/'],['/404/', '/404.html']]) {
    await page.goto(base + legacy, { waitUntil: 'commit' });
    await page.waitForURL(base + expected);
  }
  const pdf = await context.request.get(base + '/resume.pdf');
  assert.equal(pdf.status(), 200);
  assert((await pdf.body()).subarray(0, 5).toString() === '%PDF-');
  assert.equal((await page.goto(base + '/missing-route/')).status(), 404);
  console.log(`Direct navigation passed for ${routes.length} canonical routes, six redirects, résumé, and custom 404`);
}

async function verifyWidths() {
  const checks = [];
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920, 844]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 940 });
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme });
      for (const [label, path] of captures) {
        await page.goto(base + path);
        await page.evaluate(() => document.fonts.ready);
        const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        if (pageWidth > width) checks.push(`${label}/${theme}/${width}: ${pageWidth}`);
      }
    }
  }
  assert.deepEqual(checks, [], 'Horizontal overflow');
  console.log('Passed 304 responsive page checks across seven widths and mobile landscape, in both themes');
}

async function verifyInteractions() {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(base + '/projects/');
  const search = page.getByRole('searchbox', { name: 'Search projects' });
  const count = page.locator('[data-count]');
  await page.keyboard.press('/');
  assert(await search.evaluate(element => document.activeElement === element));
  await search.fill('financial FASTapi');
  assert.equal(await count.textContent(), '1 project');
  assert(page.url().includes('q=financial+FASTapi'));
  await page.goBack();
  assert.equal(await search.inputValue(), '');
  await page.goForward();
  assert.equal(await search.inputValue(), 'financial FASTapi');
  await page.reload();
  assert.equal(await count.textContent(), '1 project');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByLabel('Topic', { exact: true }).selectOption('ml');
  await page.getByLabel('Year', { exact: true }).selectOption('2026');
  await page.getByLabel('Order', { exact: true }).selectOption('title');
  assert((await page.locator('[data-project]:visible').count()) > 2);
  const rows = await page.locator('[data-group]:visible').evaluateAll(groups => groups.map(group =>
    [...group.querySelectorAll('[data-project]:not([hidden])')].map(row => row.dataset.title)));
  for (const names of rows) assert.deepEqual(names, names.toSorted((a, b) => a.localeCompare(b, 'en')));
  await search.fill('xxxxxxxxxxx');
  assert(await page.getByText('No projects found.').isVisible());
  await page.locator('[data-empty] [data-clear]').click();
  await page.getByRole('link', { name: 'Map', exact: true }).click();
  await page.getByRole('link', { name: 'HPC', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert(await page.getByRole('heading', { name: 'HPC & networking' }).isVisible());
  const project = page.getByRole('link', { name: 'Pipeline-parallel training experiments' });
  await project.click();
  assert(await page.getByRole('link', { name: 'Open project' }).isVisible());
  await page.getByRole('link', { name: 'Timeline', exact: true }).click();
  assert(page.url().includes('topic=hpc'));
  assert.equal(await page.locator('[data-group]:visible').count(), 1);
  await page.goto(base + '/projects/#topic-architecture');
  assert(await page.locator('#topic-architecture').isVisible());

  await page.keyboard.press('Control+k');
  await page.locator('#site-search').fill('SQLite query planner');
  await page.getByRole('dialog').getByRole('link', { name: /Inside SQLite/ }).waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/projects/sqlite-query-optimization/');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();

  await page.locator('[data-next]').click();
  await page.locator('[data-next]').click();
  assert.match(await page.locator('[data-status]').textContent(), /disconnected.*costing/);
  await page.getByLabel('Search behavior').selectOption('pruned');
  assert.match(await page.locator('[data-status]').textContent(), /Skip region/);
  assert((await page.locator('table').textContent()).includes('22.430 µs'));
  await page.goto(base + '/projects/infiniband-isolation/');
  await page.getByRole('combobox', { name: 'Library', exact: true }).selectOption('MPICH');
  await page.getByLabel('Resources').selectOption('dedicated');
  assert(await page.locator('[data-display]').getByText('19.81 µs', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Send a probe' }).click();
  assert.match(await page.locator('[data-status]').textContent(), /dedicated queue/);
  await page.goto(base + '/projects/libmemctl/');
  await page.getByLabel('Request size').selectOption('2');
  await page.getByRole('button', { name: 'Allocate', exact: true }).click();
  await page.getByRole('button', { name: 'Allocate', exact: true }).click();
  await page.getByRole('button', { name: /^Block 1,/ }).click();
  await page.getByRole('button', { name: 'Free selected' }).click();
  await page.getByRole('button', { name: 'Allocate', exact: true }).click();
  assert.match(await page.locator('[data-status]').textContent(), /B3 at slot 1/);
  await page.goto(base + '/projects/lru-k-buffer-cache/');
  await page.getByRole('button', { name: 'Run example' }).click();
  assert.match(await page.locator('[data-status]').textContent(), /Evicted B/);
  await page.getByLabel('History depth').selectOption('1');
  await page.getByRole('button', { name: 'Run example' }).click();
  assert.match(await page.locator('[data-status]').textContent(), /Evicted A/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  const menu = page.locator('.mobile-menu summary');
  assert.equal(await menu.getAttribute('aria-label'), 'Navigation menu');
  await menu.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Contact' }).click();
  await page.waitForURL('**/contact/');
  await page.getByRole('button', { name: 'Copy email' }).click();
  await page.getByText('Email copied.').waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'jashandeepsingh.b@iiitb.ac.in');
  await page.goto(base + '/projects/map/');
  await page.getByRole('button', { name: 'Show filters' }).click();
  assert(await page.getByRole('searchbox', { name: 'Search projects' }).isVisible());
  await page.getByRole('button', { name: 'Hide filters' }).click();
  assert(!(await page.getByRole('searchbox', { name: 'Search projects' }).isVisible()));
  await page.goto(base + '/projects/?q=LendingClub');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await page.waitForURL('**/projects/lendingclub-default/');
  console.log('Passed search, URL history/reload, filtering, sort, map, timeline, keyboard palette, theme persistence, four demos, mobile navigation, email copying, and surprise link');
}

async function verifyAccessibility() {
  const failures = [];
  for (const [width, theme] of [[1440, 'light'], [390, 'dark']]) {
    await page.setViewportSize({ width, height: 920 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(base);
    await page.evaluate(() => localStorage.removeItem('jashan-theme'));
    for (const label of ['home', 'atlas', 'map', 'timeline', 'sqlite', 'infiniband', 'allocator', 'cache', 'about', 'learning', 'writing', 'article', 'contact', '404']) {
      await page.goto(base + captures.get(label));
      await page.addScriptTag({ path: axePath });
      const result = await page.evaluate(async () => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      if (result.violations.length) failures.push([label, theme, result.violations.map(v => [v.id, v.nodes.map(node => node.target)])]);
    }
  }

  const plain = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark', viewport: { width:390, height:844 } });
  const fallback = await plain.newPage();
  await fallback.goto(base + '/projects/');
  assert((await fallback.locator('[data-project]:visible').count()) > 30);
  await fallback.goto(base + '/projects/map/');
  await fallback.getByRole('link', { name: 'HPC', exact: true }).click();
  await fallback.waitForURL('**/#topic-hpc');
  await fallback.goto(base + '/projects/sqlite-query-optimization/');
  assert(await fallback.getByText('31.463 µs').isVisible());
  assert(!(await fallback.locator('[data-demo]').isVisible()));
  await plain.close();
  assert.deepEqual(failures, [], 'axe-core accessibility violations');
  console.log('Passed 28 axe-core scans and JavaScript-disabled index, map fallback, and measurements');
}

try {
  await captureScreenshots();
  if (stage === 'final') {
    await verifyRoutes();
    await verifyWidths();
    await verifyInteractions();
    await verifyAccessibility();
    assert.deepEqual(errors, [], 'Unexpected browser errors');
  }
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
