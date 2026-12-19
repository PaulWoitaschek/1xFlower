// The service worker keeps the game on the device, so that it starts without
// internet. The build fills in the files and the version, see `scripts/pwa.ts`.
//
// - The files of the page lie in a cache per version. A new version loads
//   them all, and then deletes the caches of the old versions.
// - The recordings lie in their own cache. Their names come from their texts,
//   so a new version loads only the new recordings and removes the old ones.
// - The fonts come from Google. The worker keeps each font it sees.

const VERSION = self.__VERSION__;
const SHELL = self.__SHELL__;
const VOICE = self.__VOICE__;

const SHELL_CACHE = "shell-" + VERSION;
const VOICE_CACHE = "voice";
const FONT_CACHE = "fonts";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

const url = (path) => new URL(path, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await shell.addAll(SHELL.map(url));
      const voice = await caches.open(VOICE_CACHE);
      const have = new Set((await voice.keys()).map((r) => r.url));
      const missing = VOICE.map(url).filter((href) => !have.has(href));
      // a few at a time, so that a slow network still gets them all
      for (let i = 0; i < missing.length; i += 20) {
        await voice.addAll(missing.slice(i, i + 20));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("shell-") && name !== SHELL_CACHE) {
          await caches.delete(name);
        }
      }
      const voice = await caches.open(VOICE_CACHE);
      const need = new Set(VOICE.map(url));
      for (const request of await voice.keys()) {
        if (!need.has(request.url)) await voice.delete(request);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const { origin, hostname } = new URL(request.url);
  if (request.mode === "navigate") {
    // Serve the same page even when the address has a query string.
    event.respondWith(
      caches
        .match(url("index.html"), { cacheName: SHELL_CACHE })
        .then((hit) => hit ?? fetch(request)),
    );
  } else if (origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request)),
    );
  } else if (FONT_HOSTS.includes(hostname)) {
    event.respondWith(font(request));
  }
});

// The font from the cache, else from the network. The network refreshes the
// list of the fonts each time, so that it follows a change at Google.
async function font(request) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  if (hit) return hit;
  return (await fresh) ?? Response.error();
}
