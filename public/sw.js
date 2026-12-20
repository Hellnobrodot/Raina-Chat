// Only cache static install assets. Conversations and API requests stay outside the cache.
const assets = ["/raina192.png?v=3", "/raina512.png?v=3"];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open("raina-icons-v3").then((c) => c.addAll(assets))),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    url.origin === self.location.origin &&
    assets.includes(url.pathname + url.search)
  )
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request)),
    );
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    Promise.all([
      caches.delete("raina-icons-v1"),
      caches.delete("raina-icons-v2"),
      self.clients.claim(),
    ]),
  ),
);
