// REP Master service worker: makes the page installable and opens the app shell offline.
// Shell files: cache first (bump VERSION when they change). Everything else (manifests, renders, GitHub API): network only.
const VERSION = 'rep-master-v2';
const SHELL = ['./', './index.html', './app.js', './stats.js', './style.css', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png',
  '../fonts/anton-400.woff2', '../fonts/inter-400.woff2', '../fonts/inter-600.woff2', '../fonts/inter-700.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const shell = SHELL.some((p) => new URL(p, self.registration.scope).pathname === u.pathname);
  if (!shell) return;
  // network first for the shell too, so a new deploy shows up at once; the cache is the offline fallback
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
