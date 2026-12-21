const CACHE = 'planner-2027-v8'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll([
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/avatars/lion.webp',
        '/avatars/wolf.webp',
        '/avatars/eagle.webp',
        '/avatars/samurai.webp',
        '/avatars/spartan.webp',
        '/avatars/gentleman.webp',
        '/avatars/panther.webp',
        '/avatars/racer.webp',
        '/avatars/peak.webp',
        '/avatars/doctor.webp',
      ]),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  if (new URL(request.url).pathname.startsWith('/api/')) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && request.url.startsWith(self.location.origin)) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html'))),
  )
})
