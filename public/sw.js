// Only cache static install assets. Conversations and API requests stay outside the cache.
const assets = ["/raina192.png", "/raina512.png"];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open("raina-icons-v2").then((c) => c.addAll(assets))),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    url.origin === self.location.origin &&
    assets.includes(url.pathname)
  )
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request)),
    );
});
self.addEventListener("activate", e => e.waitUntil(caches.delete("raina-icons-v1")));
