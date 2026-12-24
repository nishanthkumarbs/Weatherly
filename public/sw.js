// Weatherly Service Worker - PWA Offline Caching & Web Push Notifications
const STATIC_CACHE = 'weatherly-static-v2';
const API_CACHE = 'weatherly-api-v2';
const API_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_API_ENTRIES = 30;

const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/favicon.ico',
  '/icon-192.png',
  '/icon-512.png',
];

const CACHEABLE_API_PATHS = [
  '/api/weather',
  '/api/historical-normal',
  '/api/multi-model',
  '/api/geocoding',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([STATIC_CACHE, API_CACHE]);
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => !validCaches.has(name))
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

async function putWithEviction(cacheName, request, response) {
  const cache = await caches.open(cacheName);
  const headers = new Headers(response.headers);
  headers.set('x-sw-cached-at', Date.now().toString());
  const body = await response.clone().arrayBuffer();
  const stampedResponse = new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });

  await cache.put(request, stampedResponse);

  const keys = await cache.keys();
  if (keys.length > MAX_API_ENTRIES) {
    const overflow = keys.length - MAX_API_ENTRIES;
    await Promise.all(keys.slice(0, overflow).map((k) => cache.delete(k)));
  }
}

async function matchValidApiCache(request) {
  const cache = await caches.open(API_CACHE);
  const cached = await cache.match(request);
  if (!cached) return null;

  const cachedAt = parseInt(cached.headers.get('x-sw-cached-at') || '0', 10);
  if (cachedAt && Date.now() - cachedAt > API_CACHE_TTL_MS) {
    await cache.delete(request);
    return null;
  }
  return cached;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never cache map tiles, external tile CDNs, or push endpoints
  if (
    url.pathname.startsWith('/api/map-tiles') ||
    url.pathname.startsWith('/api/push') ||
    url.hostname.includes('rainviewer.com') ||
    url.hostname.includes('openstreetmap.org')
  ) {
    return;
  }

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // Weather JSON APIs: network-first with TTL-bounded offline cache fallback
  if (CACHEABLE_API_PATHS.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(
      fetch(event.request)
        .then(async (response) => {
          if (response.ok) {
            await putWithEviction(API_CACHE, event.request, response);
          }
          return response;
        })
        .catch(async () => {
          const cached = await matchValidApiCache(event.request);
          return cached || new Response(JSON.stringify({ error: 'Offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        })
    );
    return;
  }

  // Static shell & Next.js assets: network-first with static cache fallback
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
          return new Response('Offline', { status: 503 });
        })
      )
  );
});

// Web Push Notification Handler for Severe Weather Alerts
self.addEventListener('push', (event) => {
  let data = {
    title: 'Severe Weather Warning',
    body: 'A severe weather alert has been issued for your active location.',
    icon: '/icon-192.png',
    tag: 'weather-alert',
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || 'weatherly-alert',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Notification Click Handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
