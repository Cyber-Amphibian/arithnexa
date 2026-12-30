// Keeps the whole site on this device, so it opens and works with no internet.
importScripts("sw-files.js");
const CACHE = `nedra-maths-${self.VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(self.FILES.map((f) => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("nedra-maths-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Newest copy first, saved copy when there is no internet. Only this site's own files.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).catch(async () => (await caches.match(e.request.mode === "navigate" && !url.pathname.includes("/bridge/") ? "./" : e.request, { ignoreSearch: true })) || Response.error()));
});
