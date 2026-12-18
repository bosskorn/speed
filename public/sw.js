const CACHE_NAME = 'buddytook-pwa-v2'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Cache-first สำหรับไฟล์ฟอนต์ (.woff / .woff2) เพื่อไม่ให้ฟอนต์กระพริบหรือโหลดช้าตอนรีเฟรช
  if (url.origin === self.location.origin && /\.(woff2?|svg)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((c) => c.put(request, copy))
          }
          return res
        })
      })
    )
    return
  }

  // Network-first สำหรับข้อมูลสินค้า (data/*.json) และหน้าเว็บ เพื่อไม่ให้ได้ข้อมูลเก่าค้าง
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  )
})
