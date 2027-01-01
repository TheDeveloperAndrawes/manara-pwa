if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.update();
        if (reg.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      })
      .catch(() => {});
  });
}

const CORE_CACHE_NAME = "manara-v5";
const AUDIO_CACHE_NAME = "manara-audio-v3";
const AUDIO_MANIFEST_URL = "/audio-manifest.json";
const AUDIO_READY_FLAG = "manara_audio_ready_v3";
const DOWNLOAD_CONCURRENCY = 2;

const FALLBACK_AUDIO_FILES = [
  "/audio/star-shining.mp3",
  "/audio/prime/prime-full.mp3",
  "/audio/terce/terce-full.mp3",
  "/audio/sexte/sexte-full.mp3",
  "/basilian.mp3",
  "/gregorian.mp3",
  "/cyril.mp3"
];

let deferredInstallPrompt = null;
let isDownloadingLock = false;
let lastFailedFiles = [];

function normalizeAudioUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed, window.location.origin).pathname;
  } catch (_) {
    return trimmed;
  }
}

function extractAudioUrlsFromManifest(data) {
  const urls = new Set();
  const walk = (val) => {
    if (!val) return;
    if (typeof val === "string") {
      const normalized = normalizeAudioUrl(val);
      if (
        normalized &&
        !normalized.includes("..") &&
        (normalized.endsWith(".mp3") || normalized.includes("/audio/"))
      ) {
        urls.add(normalized);
      }
      return;
    }
    if (Array.isArray(val)) {
      val.forEach(walk);
      return;
    }
    if (typeof val === "object") {
      Object.values(val).forEach(walk);
    }
  };

  walk(data);
  return [...urls];
}

async function getAudioList() {
  try {
    const res = await fetch(AUDIO_MANIFEST_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`Manifest HTTP ${res.status}`);

    const data = await res.json();
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.files)
        ? data.files
        : extractAudioUrlsFromManifest(data);

    const normalized = rawList
      .map(normalizeAudioUrl)
      .filter((u) => u && !u.includes(".."));

    if (normalized.length > 0) {
      return [...new Set(normalized)];
    }
  } catch (_) {}

  return [...new Set(FALLBACK_AUDIO_FILES.map(normalizeAudioUrl))];
}

function emitAudioEvent(name, detail) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

async function getCacheStats(files) {
  if (!("caches" in window)) {
    return { cachedCount: 0, totalCount: files.length, missingFiles: files };
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  const results = await Promise.all(
    files.map(async (url) => ({
      url,
      cached: Boolean(await cache.match(url, { ignoreSearch: true }))
    }))
  );

  const missingFiles = results.filter((r) => !r.cached).map((r) => r.url);
  return {
    cachedCount: files.length - missingFiles.length,
    totalCount: files.length,
    missingFiles
  };
}

function removeInstallFabAndLegacyControls() {
  const selectors = [
    "#install-pwa-fab",
    "#install-offline-btn",
    "#install-app-btn",
    ".install-offline-btn",
    "[data-install-offline]",
    "#download-audio-fab",
    ".fab-download",
    ".offline-btn",
    ".offline-download-btn",
    "[data-offline-download]",
    "[data-action='offline-download']",
    "#drawer-mode-toggle",
    'button[aria-label*="أوفلاين"]',
    'a[href*="offline"]'
  ];

  document.querySelectorAll(selectors.join(",")).forEach((el) => el.remove());

  document.querySelectorAll("button, a").forEach((el) => {
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (text.includes("تثبيت التطبيق أوفلاين")) {
      el.remove();
    }
  });
}

async function cacheSingleAudio(cache, url) {
  const existing = await cache.match(url, { ignoreSearch: true });
  if (existing && existing.ok) return true;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  try {
    const res = await fetch(url, {
      cache: "no-cache",
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await cache.put(url, res.clone());
    return true;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function cacheCoreShell() {
  if (!("caches" in window)) return;
  const cache = await caches.open(CORE_CACHE_NAME);
  await Promise.allSettled(
    [
      "/",
      "/home.html",
      "/games.html",
      "/agpeya.html",
      "/agpeya.js",
      "/agpeya.css",
      "/liturgies.html",
      "/coptic-hymns.html",
      "/hymns-songs.html",
      "/style.css",
      "/home.css",
      "/manifest.json",
      "/audio-manifest.json"
    ].map(async (url) => {
      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (res.ok) await cache.put(url, res);
      } catch (_) {}
    })
  );
}

async function downloadAudioPack(options = {}) {
  const retryFailedOnly = Boolean(options.retryFailedOnly);
  const silent = Boolean(options.silent);

  if (!("caches" in window) || !navigator.onLine) {
    if (!silent) emitAudioEvent("pwa:audio-error", { reason: "offline-or-no-cache" });
    return;
  }

  if (isDownloadingLock) return;
  isDownloadingLock = true;

  try {
    await cacheCoreShell();

    const allFiles = await getAudioList();
    const { missingFiles } = await getCacheStats(allFiles);

    const queue =
      retryFailedOnly && lastFailedFiles.length > 0
        ? [...new Set(lastFailedFiles)]
        : missingFiles;

    if (queue.length === 0) {
      lastFailedFiles = [];
      localStorage.setItem("usageMode", "offline");
      localStorage.setItem(AUDIO_READY_FLAG, "1");
      emitAudioEvent("pwa:audio-ready", {
        ok: true,
        year: 2027,
        total: allFiles.length,
        cached: allFiles.length
      });
      return;
    }

    const cache = await caches.open(AUDIO_CACHE_NAME);
    const failedFiles = [];
    let completed = 0;

    emitAudioEvent("pwa:audio-progress", {
      completed: 0,
      total: queue.length,
      percent: 0
    });

    for (let i = 0; i < queue.length; i += DOWNLOAD_CONCURRENCY) {
      const batch = queue.slice(i, i + DOWNLOAD_CONCURRENCY);

      const batchResults = await Promise.all(
        batch.map(async (url) => {
          try {
            const ok = await cacheSingleAudio(cache, url);
            return { url, ok };
          } catch (_) {
            return { url, ok: false };
          }
        })
      );

      for (const item of batchResults) {
        completed++;
        if (!item.ok) failedFiles.push(item.url);
      }

      const percent = Math.round((completed / queue.length) * 100);
      emitAudioEvent("pwa:audio-progress", {
        completed,
        total: queue.length,
        percent
      });
    }

    lastFailedFiles = failedFiles;
    await navigator.storage?.persist?.();

    const statsAfter = await getCacheStats(allFiles);

    if (failedFiles.length === 0 && statsAfter.cachedCount === statsAfter.totalCount) {
      localStorage.setItem("usageMode", "offline");
      localStorage.setItem(AUDIO_READY_FLAG, "1");
      emitAudioEvent("pwa:audio-ready", {
        ok: true,
        year: 2027,
        total: statsAfter.totalCount,
        cached: statsAfter.cachedCount
      });
    } else {
      emitAudioEvent("pwa:audio-error", {
        failedCount: failedFiles.length,
        failedFiles,
        cached: statsAfter.cachedCount,
        total: statsAfter.totalCount
      });
    }
  } catch (_) {
    emitAudioEvent("pwa:audio-error", { failedCount: -1, failedFiles: [] });
  } finally {
    isDownloadingLock = false;
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  removeInstallFabAndLegacyControls();
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  removeInstallFabAndLegacyControls();
  downloadAudioPack({ silent: true });
});

document.addEventListener("DOMContentLoaded", () => {
  removeInstallFabAndLegacyControls();

  const observer = new MutationObserver(() => {
    removeInstallFabAndLegacyControls();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener("pwa:download-audio", (e) => {
    const retryFailedOnly = Boolean(e?.detail?.retryFailedOnly);
    downloadAudioPack({ retryFailedOnly, silent: true });
  });

  window.addEventListener("pwa:trigger-install", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
    }
  });

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  if (isStandalone && localStorage.getItem(AUDIO_READY_FLAG) !== "1") {
    setTimeout(() => downloadAudioPack({ silent: true }), 1200);
  }
});
