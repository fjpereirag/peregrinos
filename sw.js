// Permite guardar la web en el móvil y abrirla sin conexión (los vídeos sí la necesitan).
const CAJA = 'peregrinos-3';
const BASE = ['./', 'estilo.css', 'app.js', 'mapa.js', 'datos.js', 'videos.js', 'piezas.js', 'assets/altura.js', 'assets/terreno-dia.jpg', 'vendor/three.min.js', 'img/cruz.webp', 'img/logo_revista.png', 'img/icono-192.png', 'fuentes/cormorant-garamond.woff2', 'fuentes/source-serif-4.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CAJA).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('peregrinos-') && n !== CAJA).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/video/')) return;
  const clave = r.mode === 'navigate' ? './' : r;
  // siempre lo último si hay conexión; si no, lo guardado
  e.respondWith(fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then((x) => {
    if (x.ok) { const y = x.clone(); e.waitUntil(caches.open(CAJA).then((c) => c.put(clave, y))); } return x;
  }).catch(() => caches.match(clave).then((x) => x || Response.error())));
});
