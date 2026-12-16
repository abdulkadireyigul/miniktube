const CACHE = 'miniktube-v3'
const PRECACHE = [
  './',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/icon.svg',
]
const SCOPE_URL = new URL('./', self.location.href).href

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  if (!req.url.startsWith(SCOPE_URL)) return // isolate to app subpath; never touch YouTube / oEmbed / thumbnails

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone()
          const cacheKey = req.mode === 'navigate' ? SCOPE_URL : req
          caches.open(CACHE).then((c) => c.put(cacheKey, copy))
        }
        return res
      })
      .catch(() =>
        caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match(SCOPE_URL) : undefined)),
      ),
  )
})
