/* DeepRead offline-first service worker v4.
 * Third-party libraries are mirrored into same-origin Cache Storage keys.
 * This avoids depending on cross-origin worker fetch interception at offline launch.
 */
'use strict';

const VERSION = 'deepread-pwa-v4';
const SHELL_CACHE = VERSION + '-shell';
const LIB_CACHE = VERSION + '-libraries';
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
  { path: 'vendor/dexie.min.js', remote: 'https://cdnjs.cloudflare.com/ajax/libs/dexie/3.2.4/dexie.min.js' },
  { path: 'vendor/jszip.min.js', remote: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js' },
  { path: 'vendor/pdf.min.js', remote: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js' },
  { path: 'vendor/pdf.worker.min.js', remote: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js' },
  { path: 'vendor/epub.min.js', remote: 'https://cdnjs.cloudflare.com/ajax/libs/epub.js/0.3.93/epub.min.js' }
].map(item => ({ ...item, local: new URL(item.path, SCOPE_URL).href }));

async function fetchLibrary(item) {
  const response = await fetch(item.remote, { mode: 'cors', credentials: 'omit', cache: 'reload' });
  if (!response || !response.ok) throw new Error('HTTP ' + (response ? response.status : 'no response'));
  const cache = await caches.open(LIB_CACHE);
  await cache.put(item.local, response.clone());
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    const shellResults = await Promise.all(SHELL_FILES.map(async url => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await shell.put(url, response.clone());
        return true;
      } catch (error) {
        console.warn('[DeepRead] App shell cache miss:', url, error);
        return false;
      }
    }));

    // A temporary CDN failure for one optional reader library must NOT cancel
    // installation of the service worker and its cached app shell.
    const libraryResults = await Promise.all(LIBRARIES.map(async item => {
      try { await fetchLibrary(item); return true; }
      catch (error) {
        console.warn('[DeepRead] Library not cached yet:', item.remote, error);
        return false;
      }
    }));

    if (!shellResults[0] && !shellResults[1]) {
      throw new Error('DeepRead app shell could not be cached.');
    }
    console.info('[DeepRead] Offline preparation:', {
      shell: shellResults.filter(Boolean).length + '/' + shellResults.length,
      libraries: libraryResults.filter(Boolean).length + '/' + libraryResults.length
    });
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

  // Local mirror requests: serve cached same-origin copies first. If missing
  // and online, download from the configured CDN and store under local URL.
  const localLibrary = LIBRARIES.find(item => item.local === url.href);
  if (localLibrary) {
    event.respondWith((async () => {
      const cache = await caches.open(LIB_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(localLibrary.remote, { mode: 'cors', credentials: 'omit' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return new Response('Komponen offline DeepRead belum tersimpan. Sambungkan internet, buka aplikasi, lalu muat ulang untuk menyelesaikan persiapan offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Also catch CDN fallback requests and mirror them under the same-origin URL.
  const remoteLibrary = LIBRARIES.find(item => item.remote === url.href);
  if (remoteLibrary) {
    event.respondWith((async () => {
      const cache = await caches.open(LIB_CACHE);
      const cached = await cache.match(remoteLibrary.local);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(remoteLibrary.local, response.clone());
        return response;
      } catch (_) {
        return new Response('Library DeepRead belum tersedia offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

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
        return (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(HOME_URL.href)) ||
          (await cache.match(INDEX_URL.href)) ||
          new Response('DeepRead belum memiliki salinan offline. Sambungkan internet dan buka ulang aplikasi untuk menyiapkannya.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match(request);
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
