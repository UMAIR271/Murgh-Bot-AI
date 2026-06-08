"use client"

import { useEffect } from "react"

/** Removes stale service workers (e.g. from other apps on localhost:3000). */
export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return

    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister())
    })

    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)))
    }
  }, [])

  return null
}
