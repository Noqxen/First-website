// Service worker for the portfolio and Bikram Sambat calendar PWA.
const CACHE = 'first-website-pwa-v22';

const PRECACHE = [
  './', './index.html', './style.css', './script.js', './magnetic.js', './ui-components.js', './og-preview.jpg',
  './projects/wedding-invitation/', './projects/wedding-invitation/index.html',
  './projects/wedding-invitation/style.css', './projects/wedding-invitation/script.js',
  './projects/slides/', './projects/slides/index.html', './projects/slides/style.css', './projects/slides/app.js',
  './projects/slides/chapter-1/', './projects/slides/chapter-1/index.html',
  './projects/slides/chapter-1/slides.css', './projects/slides/chapter-1/slides.js',
  './spotify/spotify.css', './spotify/spotify.js',
  './icons/icon-192.png', './icons/apple-touch-icon.png',
  './privacy.html', './visits.js',
  './projects/bikramsambat/', './projects/bikramsambat/index.html',
  './projects/bikramsambat/manifest.webmanifest', './projects/bikramsambat/styles.css',
  './projects/bikramsambat/app.js', './projects/bikramsambat/bs-data.js',
  './projects/bikramsambat/calendar-engine.js', './projects/bikramsambat/holidays.js',
  './projects/bikramsambat/logo.svg',
  './projects/bikramsambat/icons/icon-192.png',
  './projects/bikramsambat/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(PRECACHE.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(req);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          cache.put(req, response.clone());
        }
        return response;
      } catch (err) {
        const cache = await caches.open(CACHE);
        return (await cache.match(req)) || (await cache.match('./index.html'));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    if (cached) return cached;
    const response = await fetch(req);
    if (response.ok) cache.put(req, response.clone());
    return response;
  })());
});
