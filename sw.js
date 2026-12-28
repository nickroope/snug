// offline support: the newest version whenever there is signal, the last one seen when there isn't
const CACHE = 'snug-1', CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
const FILES = ['./', 'settings.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'print-racing-car.png',
  CDN + 'build/three.module.js', CDN + 'examples/jsm/controls/OrbitControls.js', CDN + 'examples/jsm/geometries/RoundedBoxGeometry.js', CDN + 'examples/jsm/environments/RoomEnvironment.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('snug-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), here = u.origin === location.origin;
  if (q.method !== 'GET' || u.pathname.endsWith('/version.json')) return;
  if (!here && !/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) return;
  const key = q.mode === 'navigate' ? './' : q;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(key);
    if (!here && old) return old;                                    // library files and fonts never change at the same address
    const net = (q.mode === 'navigate' ? fetch(q.url, { cache: 'no-cache' }) : here ? fetch(q, { cache: 'no-cache' }) : fetch(q)).then(r => { if (r.ok || r.type === 'opaque') { c.put(key, r.clone()); return r; } if (old) throw 0; return r; });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(k => setTimeout(() => k(old), 3000))]);
  })());
});
