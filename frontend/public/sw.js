// Service worker de Ama Llulla (solo se registra en producción).
// - HTML (navegación): network first, con la copia en caché si no hay conexión.
// - Archivos estáticos del mismo origen (js, css, imágenes): cache first.
// - NUNCA se guardan en caché peticiones a otros dominios: Overpass, tiles del mapa,
//   fuentes, lexivox ni el servicio opcional de IA.

const CACHE = 'ama-llulla-v1'
const SCOPE = self.registration.scope
const PRECACHE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'].map(
  (path) => new URL(path, SCOPE).toString(),
)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

function isCacheable(request) {
  if (request.method !== 'GET') return false
  const url = new URL(request.url)
  // solo el mismo origen: así quedan fuera overpass, tiles de openstreetmap y la api de ia
  return url.origin === self.location.origin
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return (await cache.match(request)) || (await cache.match(new URL('./', SCOPE).toString())) || Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!isCacheable(request)) return // el navegador la resuelve normalmente, sin caché

  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(networkFirst(request))
  } else {
    event.respondWith(cacheFirst(request))
  }
})
