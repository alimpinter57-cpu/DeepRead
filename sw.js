/* DeepRead PWA — offline-first service worker.
 * Supports GitHub Pages project paths as well as domain-root deployments.
 */
'use strict';

const VERSION = 'deepread-pwa-v3';
const SHELL_CACHE = `${VERSION}-shell`;
const LIB_CACHE = `${VERSION}-libraries`;
const SCOPE_URL = new URL(self.registration.scope);
const HOME_URL = new URL('./', SCOPE_URL);
const INDEX_URL = new URL('index.html', SCOPE_URL);
const SHELL_FILES = [
  HOME_URL.href,
  INDEX_URL.href,
  new URL('manifest.webmanifest', SCOPE_URL).href,
  new URL('icon/icon-192.png', SCOPE_URL).href,
  new URL('icon/icon-512.png', SCOPE_URL).href
];
const LIBRARIES = [
  'https://cdnjs.cloudflare.com/ajax/libs/dexie/3.2.4/dexie.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/epub.js/0.3.93/epub.min.js'
];

async function fetchAndCache(cache, url, options) {
  const response = await fetch(new Request(url, options || { cache: 'reload' }));
  if (!response || !response.ok) {
    throw new Error(`HTTP ${response ? response.status : 'no response'}: ${url}`);
  }
  await cache.put(url, response.clone());
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    // Cache each shell file independently; optional icons must not block the app.
    const shellResults = await Promise.all(SHELL_FILES.map(async url => {
      try { await fetchAndCache(shell, url, { cache: 'reload' }); return true; }
      catch (error) { console.warn('[DeepRead] Shell file not cached:', url, error); return false; }
    }));

    // All five libraries are required for DB + PDF/EPUB use. Do not mark this
    // worker installed until every library has been saved for offline startup.
    const libraryCache = await caches.open(LIB_CACHE);
    const libraryResults = await Promise.all(LIBRARIES.map(async url => {
      try {
        await fetchAndCache(libraryCache, url, { mode: 'cors', credentials: 'omit', cache: 'default' });
        return true;
      } catch (error) {
        console.error('[DeepRead] Required offline library missing:', url, error);
        return false;
      }
    }));

    if (!shellResults[0] && !shellResults[1]) {
      throw new Error('App shell could not be cached; offline launch is not ready.');
    }
    if (libraryResults.some(ok => !ok)) {
      throw new Error('One or more reader libraries could not be cached. Reconnect and reload DeepRead to retry offline preparation.');
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, LIB_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('deepread-pwa-') && !keep.has(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // CDN assets are cache-first. This is what lets script tags and PDF.js worker
  // load while the device has no data connection.
  if (LIBRARIES.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(LIB_CACHE);
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return new Response('Library DeepRead belum tersimpan untuk offline. Sambungkan internet, buka DeepRead, lalu muat ulang untuk menyelesaikan persiapan offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Only handle this app's own URL scope; leave unrelated origins untouched.
  if (url.origin !== SCOPE_URL.origin || !url.href.startsWith(SCOPE_URL.href)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(HOME_URL.href, response.clone());
          await cache.put(INDEX_URL.href, response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(SHELL_CACHE);
        // Ignore query strings so deep links / launch URLs still open offline.
        return (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(HOME_URL.href)) ||
          (await cache.match(INDEX_URL.href)) ||
          new Response('DeepRead belum siap dibuka offline. Sambungkan internet sekali, buka aplikasi sampai persiapan selesai, lalu muat ulang.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  // Same-origin files: cache-first, then network and save successful responses.
  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match(request, { ignoreSearch: false });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline resource unavailable' });
    }
  })());
});
