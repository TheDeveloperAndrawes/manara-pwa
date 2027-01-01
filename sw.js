const CACHE = "manara-v5";
const AUDIO = "manara-audio-v3";

// الملفات الأساسية المؤكدة لتسريع التحميل والعمل Offline
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/login.html",
  "/home.html",
  "/dashboard.html",
  "/agpeya.html",
  "/bible.html",
  "/calendar.html",
  "/favorites.html",
  "/hymns-songs.html",
  "/katamaros.html",
  "/kholagy.html",
  "/liturgies.html",
  "/sermons.html",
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
  "/pwa.js",
  "/home.js",
  "/sermons.js",
  "/agpeya.js",
  "/bible.js",
  "/manifest.json",
  "/vercel.json",
  "/audio-manifest.json",
  "/12.jpg",
  "/9.jpg",
  "/icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(
        CORE_ASSETS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res.ok) {
              await cache.put(url, res);
            }
          } catch (_) {
            // تجاهل أي ملف يفشل وقت التثبيت حتى لا يعطل الـ SW
          }
        })
      );
    })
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
            .filter((key) => key !== CACHE && key !== AUDIO)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// دعم أوامر من pwa.js (تفعيل فوري أو كاش صوت محدد عند التشغيل)
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (data.type === "CACHE_AUDIO" && typeof data.url === "string") {
    event.waitUntil(
      caches.open(AUDIO).then(async (cache) => {
        const exists = await cache.match(data.url, { ignoreSearch: true });
        if (exists) return;
        const res = await fetch(data.url);
        if (res.ok) await cache.put(data.url, res);
      }).catch(() => {})
    );
  }
});

async function handleAudio(req, event) {
  const audioCache = await caches.open(AUDIO);
  let cached = await audioCache.match(req.url, { ignoreSearch: true });

  if (!cached) {
    const networkRes = await fetch(req);
    // حفظ الملف الكامل فقط (200) لتفادي تخزين أجزاء ناقصة (206)
    if (networkRes && networkRes.ok && networkRes.status === 200) {
      event.waitUntil(audioCache.put(req.url, networkRes.clone()));
    }
    return networkRes;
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
  if (url.pathname.startsWith("/api/")) return;

  // ملفات الصوت MP3
  if (url.pathname.endsWith(".mp3")) {
    event.respondWith(handleAudio(req, event));
    return;
  }

  // تجنب كاش ملف الـ Service Worker نفسه
  if (url.pathname === "/sw.js") {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  // Network First مع حفظ نسخة محدثة في الكاش والرجوع للكاش عند انقطاع النت
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && (res.ok || res.type === "opaque") && url.origin === self.location.origin) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(req, copy)));
        }
        return res;
      })
      .catch(async () => {
        const cached =
          (await caches.match(req, { ignoreSearch: url.origin === self.location.origin })) ||
          (req.mode === "navigate"
            ? (await caches.match("/home.html")) || (await caches.match("/login.html"))
            : null);
        return cached || new Response("Offline", { status: 503, statusText: "Service Unavailable" });
      })
  );
});