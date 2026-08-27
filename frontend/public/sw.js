const CACHE_NAME = "dineai-staff-shell-v4";
const SHELL_URLS = [
  "/login",
  "/staff-manifest.webmanifest",
  "/icons/staff-192.png",
  "/icons/staff-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // Parse URL safely
  try {
    const url = new URL(request.url);

    // NEVER intercept API calls, Socket.io requests, or cross-origin requests
    if (
      url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/socket.io") ||
      url.search.includes("EIO=") ||
      url.search.includes("transport=") ||
      url.origin !== self.location.origin
    ) {
      return;
    }
  } catch {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/login")),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      });
    }),
  );
});

// Handle clicking on background push / system notifications
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || "/waiter";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(urlToOpen) && "focus" in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      }),
  );
});
