// La página ya no se instala: este archivo solo retira la versión guardada en los móviles que la tuvieran.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('peregrinos-')).map((n) => caches.delete(n)))).then(() => self.registration.unregister())); });
