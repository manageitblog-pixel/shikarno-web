// Офлайн-кеш гри «Код Байта». Діє лише в межах /blocks/.
// Спершу мережа (щоб оновлення приходили одразу), без мережі віддає збережену копію.
const CACHE = 'blocks-v15';
const CORE = ['./', './version.txt', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('blocks-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scopePath = new URL(self.registration.scope).pathname;
  const own = url.origin === self.location.origin && url.pathname.startsWith(scopePath);
  if (!own && !FONT_HOSTS.includes(url.hostname)) return;
  // Our own files are always asked from the network afresh, so a new release shows up on the next launch.
  e.respondWith(
    (own ? fetch(req.url, { cache: 'no-store' }) : fetch(req))
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))
      )
  );
});
