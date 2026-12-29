self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          ASSETS.map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("bloom-") && name !== CACHE)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const r = event.request,
    url = new URL(r.url);
  if (
    r.method !== "GET" ||
    url.origin !== location.origin ||
    !ASSETS.includes(url.pathname)
  )
    return;
  if (url.pathname === "/" && r.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(url.pathname)) || fetch(r);
    })(),
  );
});
self.addEventListener("push", (event) =>
  event.waitUntil(
    self.registration.showNotification("BloomLife", {
      body: "How are you feeling today? Take a moment to check in.",
      icon: "/192.png",
      tag: "daily-bloom",
    }),
  ),
);
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});
