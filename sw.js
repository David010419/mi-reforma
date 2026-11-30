'use strict';
const CACHE_NAME = 'mi-reforma-shell-v16';
const DATA_CACHE = 'mi-reforma-data-v16';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css?v=16',
  './js/vendor/three.min.js?v=16',
  './js/core.js?v=16',
  './js/tasks.js?v=16',
  './js/expenses.js?v=16',
  './js/plan3d.js?v=16',
  './js/plan.js?v=16',
  './js/obra.js?v=16',
  './js/dashboard.js?v=16',
  './js/app.js?v=16',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Nunca interceptar APIs en vivo (GitHub REST API / Gemini)
  if (url.hostname === 'api.github.com' || url.hostname === 'generativelanguage.googleapis.com') {
    return;
  }

  // Datos y fotos de obra: Network-first con respaldo offline en caché
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Navegación HTML: Network-first con fallback a index.html cacheado para abrir sin cobertura en obra
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html') || caches.match('./'))
    );
    return;
  }

  // Shell estático + librerías CDN: Cache-first con actualización en segundo plano
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
