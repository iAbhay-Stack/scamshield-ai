import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function files(directory, prefix) {
  const contents = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(contents.map(entry => entry.isDirectory()
    ? files(join(directory, entry.name), prefix + '/' + entry.name)
    : [prefix + '/' + entry.name]));
  return nested.flat();
}

const id = (await readFile('.next/BUILD_ID', 'utf8')).trim();
const assets = [
  '/',
  '/manifest.webmanifest',
  ...await files('.next/static', '/_next/static'),
  ...await files('public/ocr', '/ocr'),
  ...await files('public/icons', '/icons'),
  ...await files('public/examples', '/examples'),
].filter(path => !path.endsWith('.map') && !path.endsWith('.txt')).sort();
await writeFile('public/sw.js', `const cacheName = ${JSON.stringify('scamshield-' + id)};
const assets = ${JSON.stringify(assets)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('scamshield-') && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const rootNavigation = request.mode === 'navigate' && url.pathname === '/';
  if (!rootNavigation && (url.search || !assets.includes(url.pathname))) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (rootNavigation) {
      try { return await fetch(request); }
      catch { return (await cache.match('/')) || Response.error(); }
    }
    return (await cache.match(url.pathname)) || fetch(request);
  }));
});
`);
