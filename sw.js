// OKUDESU service worker: lets the game start and play without a network connection.
// Network first (so a new version is picked up as soon as you are online), falling back to the saved copy.
// Only this site's files are handled; the online ranking (another domain) is left to the network.
const CACHE = 'okudesu-v2';
const CORE = [
  './',
  'index.html',
  'okudesu.js',
  'okudesu_audio.js',
  'favicon-16.png',
  'apple-touch-icon.png',
  'manifest.webmanifest',
  'vendor/three.min.js',
  'vendor/LineSegmentsGeometry.js',
  'vendor/LineMaterial.js',
  'vendor/LineSegments2.js',
  'vendor/vt323-latin.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          // store without the ?v= query so the offline copy is found whatever version the page asks for
          const url = new URL(req.url); url.search = '';
          caches.open(CACHE).then(c => c.put(url.href, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))
        .then(hit => hit || Response.error()))
  );
});
