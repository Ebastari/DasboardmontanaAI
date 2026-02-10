// Service Worker untuk caching tiles peta
const CACHE_NAME = 'montana-tiles-v1';
const TILE_URLS = [
  'https://tile.openstreetmap.org',
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile',
  'https://basemaps.cartocdn.com'
];

// Install event - buat cache
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  self.clients.claim();
});

// Fetch event - cache tiles
self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  
  // Hanya cache tile requests
  const isTileRequest = TILE_URLS.some(tileUrl => url.includes(tileUrl));
  
  if (!isTileRequest || event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((response) => {
        if (response) {
          return response;
        }
        return fetch(event.request).then((response) => {
          // Jangan cache error responses
          if (!response || response.status !== 200 || response.type === 'error') {
            return response;
          }
          cache.put(event.request, response.clone());
          return response;
        }).catch(() => {
          // Fallback jika offline
          return caches.match(event.request);
        });
      });
    })
  );
});

// Periodic background sync untuk cleanup cache lama
self.addEventListener('message', (event) => {
  if (event.data.type === 'CLEAR_CACHE') {
    caches.delete(CACHE_NAME);
  }
});
