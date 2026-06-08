// Murgh Bot: immediately remove any legacy service worker and caches.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))),
      self.registration.unregister(),
    ]),
  )
})

self.addEventListener("fetch", (event) => {
  // Never intercept network requests — always go to network.
  event.respondWith(fetch(event.request))
})
