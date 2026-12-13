import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { firstFit, accessCache } from '../assets/demos.js';

const root = new URL('../', import.meta.url);
const origin = 'https://jdsb06.github.io';
const sitemap = await readFile(new URL('sitemap.xml', root), 'utf8');
const publicPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const legacyPaths = ['/404/', '/404.html', ...Array.from({ length: 5 }, (_, i) => `/projects/project-${i + 1}/`)];
const checked = new Map();
const localFile = pathname => new URL('.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''), root);
const page = pathname => readFile(localFile(pathname), 'utf8');
assert.equal(new Set(publicPaths).size, publicPaths.length, 'Canonical paths must be unique');

for (const path of [...publicPaths, ...legacyPaths]) {
  const html = await page(path);
  assert.equal([...html.matchAll(/<h1[\s>]/g)].length, 1, `${path} should have one page heading`);
  if (publicPaths.includes(path)) {
    assert(html.includes(`rel="canonical" href="${origin}${path}"`), `${path} has an incorrect canonical URL`);
  }
  const base = new URL(path, origin);
  const links = [...html.matchAll(/\b(?:href|src|og:image" content)="([^"]+)"/g)].map(([, value]) => value.replaceAll('&amp;', '&'));
  for (const link of links) {
    if (!/^(?:\/(?!\/)|#|https:\/\/jdsb06\.github\.io\/)/.test(link)) continue;
    const target = new URL(link, base);
    const { pathname, hash } = target;
    if (!checked.has(pathname)) {
      const info = await stat(localFile(pathname)).catch(() => null);
      assert(info?.isFile(), `${path} links to missing file ${pathname}`);
      checked.set(pathname, pathname.endsWith('/') || pathname.endsWith('.html') ? await page(pathname) : null);
    }
    if (hash && checked.get(pathname)) {
      assert(checked.get(pathname).includes(`id="${decodeURIComponent(hash.slice(1))}"`), `${path} links to missing fragment ${target.pathname}${hash}`);
    }
  }
}

const serialized = await readFile(new URL('content/projects.json', root), 'utf8');
const projects = JSON.parse(serialized);
for (const path of ['/projects/', '/projects/timeline/']) {
  const html = await page(path);
  const entries = [...html.matchAll(/data-project="([^"]+)"/g)].map(([, slug]) => slug).sort();
  assert.deepEqual(entries, projects.map(p => p.slug).sort(), `${path} must contain each project once`);
}
assert(!/\b(?:IMT|BT)20\d{5}\b/i.test(serialized), 'Project records should not contain student identifiers');
assert.equal(firstFit([{start: 1, size: 2}, {start: 5, size: 1}], 8, 2), 3);
assert.equal(firstFit([{start: 2, size: 3}], 7, 3), -1);
for (const [k, expected] of [[1, 'A'], [2, 'B'], [3, 'A']]) {
  const start = { tick: 0, history: new Map(), residents: [] };
  const end = ['A','A','B','C','D'].reduce((state, name) => accessCache(state, name, k), start);
  assert.equal(end.evicted, expected, `LRU-${k} should evict ${expected}`);
}
console.log(`Checked ${publicPaths.length} canonical routes, ${legacyPaths.length} legacy/error routes, ${checked.size} internal destinations, and allocator/cache invariants.`);
