const CACHE = "manara-v5";
const AUDIO = "manara-audio-v3";

const CORE_ASSETS = [
  "/login.html",
  "/home.html",
  "/dashboard.html",
  "/agpeya.html",
  "/agpeya.js",
  "/bible.html",
  "/calendar.html",
  "/favorites.html",
  "/hymns-songs.html",
  "/katamaros.html",
  "/kholagy.html",
  "/liturgies.html",
  "/games.html",
  "/synaxarium.html",
  "/coptic-hymns.html",
  "/about-dev.html",
  "/soon.html",
  "/style.css",
  "/home.css",
  "/agpeya.css",
  "/bible.css",
  "/calendar.css",
  "/favorites.css",
  "/hymns-songs.css",
  "/katamaros.css",
  "/liturgies.css",
  "/synaxarium.css",
  "/coptic-hymns.css",
  "/about-dev.css",
  "/auth-session.js",
  "/favorites.js",
  "/pwa.js",
  "/manifest.json",
  "/audio-manifest.json",
  "/12.jpg",
  "/9.jpg",
  "/icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

function isOnlineOnlyPage(url) {
  return url.origin !== self.location.origin || url.pathname === "/sermons.html";
}

async function notifyClients(payload) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage(payload);
  }
}

async function precacheAudioManifest(audioCache) {
  try {
    const res = await fetch("/audio-manifest.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const urls = new Set();

    const collect = (val) => {
      if (!val) return;
      if (typeof val === "string" && (val.endsWith(".mp3") || val.includes("/audio/"))) {
        urls.add(val.startsWith("http") ? val : val.startsWith("/") ? val : `/${val}`);
      } else if (Array.isArray(val)) {
        val.forEach(collect);
      } else if (typeof val === "object") {
        Object.values(val).forEach(collect);
      }
    };

    collect(data);
    const list = [...urls];
    let done = 0;
    let failed = 0;

    for (let i = 0; i < list.length; i += 3) {
      const batch = list.slice(i, i + 3);
      await Promise.allSettled(
        batch.map(async (u) => {
          try {
            const existing = await audioCache.match(u, { ignoreSearch: true });
            if (existing) {
              done++;
              return;
            }
            const r = await fetch(u);
            if (r && r.ok && r.status === 200) {
              await audioCache.put(u, r);
              done++;
            } else {
              failed++;
            }
          } catch (_) {
            failed++;
          }
        })
      );

      const percent = list.length ? Math.round(((done + failed) / list.length) * 100) : 100;
      await notifyClients({ type: "AUDIO_SYNC_PROGRESS", percent, cached: done, failed, total: list.length });
    }

    if (list.length > 0 && failed === 0) {
      await notifyClients({ type: "AUDIO_SYNC_READY", cached: done, total: list.length });
    } else if (failed > 0) {
      await notifyClients({ type: "AUDIO_SYNC_ERROR", cached: done, failedCount: failed, total: list.length });
    }
  } catch (_) {}
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "SYNC_AUDIO") {
    event.waitUntil(
      caches.open(AUDIO).then((audioCache) => precacheAudioManifest(audioCache))
    );
  }
});

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const staticCache = await caches.open(CACHE);
      const audioCache = await caches.open(AUDIO);

      await Promise.allSettled(
        CORE_ASSETS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res && res.ok && res.status === 200) {
              await staticCache.put(url, res);
            }
          } catch (_) {}
        })
      );

      await precacheAudioManifest(audioCache);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE && key !== AUDIO)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function handleAudio(req, event) {
  const audioCache = await caches.open(AUDIO);
  let cached = await audioCache.match(req.url, { ignoreSearch: true });

  if (!cached) {
    try {
      const networkRes = await fetch(req);
      if (networkRes && networkRes.ok && networkRes.status === 200) {
        event.waitUntil(audioCache.put(req.url, networkRes.clone()).catch(() => {}));
        cached = networkRes;
      } else if (networkRes && networkRes.status === 206) {
        return networkRes;
      } else {
        throw new Error("Audio fetch failed");
      }
    } catch (_) {
      cached = await audioCache.match(req, { ignoreSearch: true });
      if (!cached) {
        return new Response("الرجاء الاتصال بالإنترنت", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    }
  }

  const rangeHeader = req.headers.get("range");
  if (!rangeHeader) return cached;

  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) return cached;

  const blob = await cached.blob();
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;

  if (start > end || start >= blob.size) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${blob.size}` }
    });
  }

  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${blob.size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes"
    }
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET" || !url.protocol.startsWith("http")) return;

  if (url.pathname === "/sw.js") {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  // العظات والروابط الخارجية: تتطلب اتصال بالإنترنت
  if (isOnlineOnlyPage(url)) {
    event.respondWith(
      fetch(req).catch(
        () =>
          new Response(
            `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>العظات</title></head><body style="background:#14110a;color:#ffe28a;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:16px;"><div><h2>الرجاء الاتصال بالإنترنت</h2><p style="color:#cbb472;">قسم العظات يتطلب اتصالاً مباشراً بالإنترنت.</p></div></body></html>`,
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          )
      )
    );
    return;
  }

  if (url.pathname.endsWith(".mp3") || url.pathname.includes("/audio/")) {
    event.respondWith(handleAudio(req, event));
    return;
  }

  if (url.pathname.startsWith("/api/agpeya")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok && res.status === 200) {
            cache.put(req, res.clone()).catch(() => {});
            cache.put(new Request(url.pathname), res.clone()).catch(() => {});
          }
          return res;
        } catch (_) {
          return (
            (await cache.match(req)) ||
            (await cache.match(req, { ignoreSearch: true })) ||
            (await cache.match(new Request(url.pathname))) ||
            new Response(JSON.stringify({ offline: true, hours: [] }), {
              status: 200,
              headers: { "Content-Type": "application/json; charset=utf-8" }
            })
          );
        }
      })
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  // باقي الصفحات والألعاب: Cache First ثم تحديث في الخلفية
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached =
        (await cache.match(req)) ||
        (await cache.match(req, { ignoreSearch: true }));

      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.ok && res.status === 200 && url.origin === self.location.origin) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }

      const fresh = await networkPromise;
      if (fresh) return fresh;

      if (req.mode === "navigate") {
        return (
          (await cache.match("/home.html")) ||
          (await cache.match("/login.html")) ||
          new Response("الرجاء الاتصال بالإنترنت", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          })
        );
      }
      return new Response("الرجاء الاتصال بالإنترنت", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    })
  );
});
