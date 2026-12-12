// Garde l'appli utilisable sans réseau. Changer VERSION à chaque mise en ligne.
const VERSION = 'v1';
const FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'horaires.js', 'regles.js', 'stockage.js', 'config.js', 'icone.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS))));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  if (new URL(e.request.url).origin !== location.origin) return;
  // Réseau d'abord, cache en secours : les mises à jour arrivent tout de suite.
  e.respondWith(fetch(e.request).then((r) => {
    const copie = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copie)); return r;
  }).catch(() => caches.match(e.request)));
});
