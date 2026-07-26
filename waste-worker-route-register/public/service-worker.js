const CACHE_NAME = 'waste-route-register-v6';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/new-record.html',
  '/record-details.html',
  '/complaints.html',
  '/css/style.css',
  '/css/dashboard.css',
  '/css/forms.css',
  '/css/responsive.css',
  '/js/app.js',
  '/js/api.js',
  '/js/dashboard.js',
  '/js/new-record.js',
  '/js/record-details.js',
  '/js/complaints.js',
  '/js/indexed-db.js',
  '/js/sync.js',
  '/js/validation.js',
  '/manifest.json',
  '/favicon.ico',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

/* Install: cache static assets */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

/* Activate: clean old caches */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* Fetch strategy:
   - Cache-first for static HTML, CSS, JS files
   - Network-first for GET API requests
   - No caching for POST, PUT, DELETE requests
*/
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  /* Do not cache non-GET requests */
  if (request.method !== 'GET') {
    return;
  }

  /* API requests: network-first */
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          /* Cache successful GET API responses */
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(request).then(cachedResponse => {
            if (cachedResponse) return cachedResponse;
            return new Response(
              JSON.stringify({ success: false, message: 'Offline. Fresh API data unavailable.' }),
              { headers: { 'Content-Type': 'application/json' }, status: 503 }
            );
          });
        })
    );
    return;
  }

  /* Static files: cache-first */
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) return cachedResponse;
      return fetch(request).then(response => {
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, responseClone);
          });
        }
        return response;
      });
    })
  );
});
