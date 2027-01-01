const CACHE = "manara-v5";
const AUDIO = "manara-audio-v3";

// الملفات الأساسية المؤكدة لتسريع التحميل والعمل Offline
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
  "/sermons.html",
  "/sermons.js",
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
  "/sermons.css",
  "/synaxarium.css",
  "/coptic-hymns.css",
  "/about-dev.css",
  "/auth-session.js",
  "/favorites.js",
  "/pwa.js",
  "/manifest.json",
  "/vercel.json",
  "/audio-manifest.json",
  "/12.jpg",
  "/9.jpg",
  "/icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

function isAgpeyaRequest(url) {
  return (
    url.pathname.includes("agpeya") ||
    url.pathname.includes("audio-manifest") ||
    url.pathname.startsWith("/api/agpeya")
  );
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

    await Promise.allSettled(
      [...urls].map(async (u) => {
        try {
          const r = await fetch(u);
          if (r && r.ok) await audioCache.put(u, r);
        } catch (_) {}
      })
    );
  } catch (_) {}
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const staticCache = await caches.open(CACHE);
      const audioCache = await caches.open(AUDIO);

      await Promise.allSettled(
        CORE_ASSETS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res && res.ok) {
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
      if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
        if (networkRes.status === 200) {
          event.waitUntil(audioCache.put(req.url, networkRes.clone()).catch(() => {}));
        }
        return networkRes;
      }
      throw new Error("Audio fetch failed");
    } catch (_) {
      cached = await audioCache.match(req, { ignoreSearch: true });
      if (!cached) {
        return new Response("Audio offline", { status: 503, statusText: "Service Unavailable" });
      }
    }
  }

  const rangeHeader = req.headers.get("range");
  if (!rangeHeader) {
    return cached;
  }

  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) {
    return cached;
  }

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

  // تجنب كاش ملف الـ Service Worker نفسه
  if (url.pathname === "/sw.js") {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  // ملفات الصوت MP3 أو مسارات الأجبية الصوتية
  if (url.pathname.endsWith(".mp3") || url.pathname.includes("/audio/")) {
    event.respondWith(handleAudio(req, event));
    return;
  }

  // طلبات API الخاصة بالأجبية فقط: Network First مع Cache Fallback
  if (url.pathname.startsWith("/api/agpeya")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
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

  // باقي الـ API
  if (url.pathname.startsWith("/api/")) return;

  // Network First مع حفظ نسخة محدثة في الكاش والرجوع للكاش عند انقطاع النت
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && (res.ok || res.type === "opaque") && url.origin === self.location.origin) {
          const copy = res.clone();
          const targetCache = isAgpeyaRequest(url) ? CACHE : CACHE;
          event.waitUntil(
            caches.open(targetCache).then((cache) => cache.put(req, copy).catch(() => {}))
          );
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        const cached =
          (await cache.match(req)) ||
          (await cache.match(req, { ignoreSearch: true })) ||
          (req.mode === "navigate" ? await cache.match("/agpeya.html") : null) ||
          (req.mode === "navigate" ? await cache.match("/home.html") : null) ||
          (req.mode === "navigate" ? await cache.match("/login.html") : null);
        return cached || new Response("Offline", { status: 503, statusText: "Service Unavailable" });
      })
  );
}); 
