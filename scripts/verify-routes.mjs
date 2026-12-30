// Run against a local Wrangler preview or the production origin after a Git build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8787').origin;
const production = 'https://www.szgsin.com';
const errors = [];
const alternates = new Map();
const check = (ok, message) => { if (!ok) errors.push(message); };

async function get(path, status = 200) {
  const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  check(response.status === status, path + ': ' + response.status + ' expected ' + status);
  return response;
}

const xml = await (await get('/sitemap.xml')).text();
const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert(locations.length > 0 && new Set(locations).size === locations.length, 'Empty or duplicate sitemap');
const expected = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
check(xml === expected, 'Published sitemap differs from build');
const queue = [...locations];

async function verify(url) {
  const { pathname } = new URL(url);
  assert.equal(url, production + pathname);
  const html = await (await get(pathname)).text();
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  check(canonicals.length === 1 && canonicals[0][1] === url, pathname + ': canonical');
  check(/<title>[^<]+<\/title>/.test(html) && !/<meta name="robots" content="[^"]*noindex/i.test(html), pathname + ': title/robots');
  const links = [...html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)].map(m => m[1]);
  alternates.set(url, new Set(links));
  if (links.length) check(links.includes(url), pathname + ': missing self alternate');
  if (/^\/(en\/)?$/.test(pathname)) {
    const products = new Set([...html.matchAll(/href="((?:\/en)?\/products\/[^/"]+\/)"/g)].map(m => m[1]));
    check(products.size === 5 && !html.includes('{{years}}'), pathname + ': home links/age');
  }
  check(!/href="(?:\/en)?\/news(?:\/\d+)?"/.test(html), pathname + ': news pagination');
}

async function run() {
  while (queue.length) {
    const url = queue.shift();
    try { await verify(url); } catch (e) { errors.push(url + ': ' + e.message); }
    if (origin === production) await delay(250);
  }
}
await Promise.all(Array.from({ length: 4 }, run));
for (const [url, links] of alternates) {
  for (const target of links) check(alternates.get(target)?.has(url), url + ': invalid alternate ' + target);
}
for (const prefix of ['', '/en']) {
  for (const [from, to] of [['/products/', '/projects/'], ['/news/2', '/news/2/'],
    ['/article/detail/114', '/article/detail/114.html'], ['/index.html', '/']]) {
    const r = await get(prefix + from + '?ref=qa', 308);
    check(r.headers.get('location') === origin + prefix + to + '?ref=qa', prefix + from + ': wrong redirect');
  }
}
await get('/nonexistent-seo-probe-98123/', 404);
console.log('Checked', locations.length, 'URLs, including', locations.filter(x => x.endsWith('.html')).length, 'archives;', errors.length, 'errors');
if (errors.length) {
  console.error(errors.slice(0, 12).join('\n'));
  process.exitCode = 1;
}
