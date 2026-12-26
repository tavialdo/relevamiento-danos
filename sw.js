/* Trabajo sin señal: la app completa queda guardada en el celular. Subir VER en cada publicación. */
const VER = 'v1';
const APP = 'app-' + VER, MAPA = 'mapa';
const ARCH = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/arranque.js', 'js/app.js', 'js/nucleo.js', 'js/dibujos.js', 'js/reportar.js', 'js/cuadrilla.js',
  'js/despacho.js', 'js/tablero.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/markercluster.js', 'vendor/markercluster.css', 'vendor/qrcode.js', 'vendor/zxing.js', 'vendor/images/layers.png', 'vendor/images/layers-2x.png',
  'vendor/barlow-500.woff2', 'vendor/barlow-700.woff2', 'vendor/barlowc-700.woff2', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(ARCH.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('app-') && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });
async function podar(c, max) { const k = await c.keys(); for (let i = 0; i < k.length - max; i++) await c.delete(k[i]); }
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(APP);
      const hit = await c.match(r.mode === 'navigate' ? 'index.html' : r, { ignoreSearch: true });
      return hit || fetch(r);
    })());
    return;
  }
  if (/tile\.openstreetmap\.org$|arcgisonline\.com$/.test(u.hostname)) {   // el mapa que ya viste queda para cuando no haya señal
    e.respondWith((async () => {
      const c = await caches.open(MAPA), hit = await c.match(r);
      if (hit) return hit;
      const f = await fetch(r);
      if (f.ok || f.type === 'opaque') { c.put(r, f.clone()).then(() => { if (Math.random() < .03) podar(c, 900); }).catch(() => { }); }
      return f;
    })());
  }
});
