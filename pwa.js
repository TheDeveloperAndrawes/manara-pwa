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

// توحيد أسماء الكاش مع sw.js
const CORE_CACHE_NAME = "manara-v5";
const AUDIO_CACHE_NAME = "manara-audio-v3";
const AUDIO_MANIFEST_URL = "/audio-manifest.json";
const DOWNLOAD_CONCURRENCY = 2;

const FALLBACK_AUDIO_FILES = [
  "/audio/star-shining.mp3",
  "/audio/prime/prime-full.mp3",
  "/audio/terce/terce-full.mp3",
  "/audio/sexte/sexte-full.mp3",
  "/audio/none/none-full.mp3",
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

async function getAudioList() {
  try {
    const res = await fetch(AUDIO_MANIFEST_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`Manifest HTTP ${res.status}`);

    const data = await res.json();
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.files)
        ? data.files
        : [];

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

function ensureInstallFab() {
  let fab = document.getElementById("install-pwa-fab");
  if (!fab) {
    fab = document.createElement("button");
    fab.id = "install-pwa-fab";
    fab.type = "button";
    fab.hidden = true;
    fab.textContent = "تثبيت التطبيق أوفلاين";
    document.body.appendChild(fab);
  }
  return fab;
}

function removeLegacyOfflineControls() {
  document
    .querySelectorAll(
      "#download-audio-fab, .fab-download, .offline-download-btn, [data-offline-download], [data-action='offline-download']"
    )
    .forEach((el) => el.remove());
}

async function syncInstallFabState(fab) {
  if (!fab || !("caches" in window)) return;

  try {
    const files = await getAudioList();
    const { cachedCount, totalCount } = await getCacheStats(files);
    const allAudioCached = totalCount > 0 && cachedCount === totalCount;

    fab.classList.toggle("is-cached", allAudioCached);
    fab.dataset.cachedCount = String(cachedCount);
    fab.dataset.totalCount = String(totalCount);

    if (allAudioCached) {
      fab.title = `التطبيق والصوتيات جاهزة بدون نت (${cachedCount}/${totalCount}) ✓`;
    } else if (lastFailedFiles.length > 0) {
      fab.title = `إكمال الصوتيات الناقصة (${cachedCount}/${totalCount})`;
    } else {
      fab.title = "تثبيت التطبيق وتجهيزه للعمل بدون نت";
    }
    fab.setAttribute("aria-label", fab.title);
  } catch (_) {}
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
    ["/", "/home.html", "/sermons.html", "/style.css", "/home.css", "/manifest.json"].map(
      async (url) => {
        const res = await fetch(url, { cache: "no-cache" });
        if (res.ok) await cache.put(url, res);
      }
    )
  );
}

async function downloadAudioPack(fab, options = {}) {
  const retryFailedOnly = Boolean(options.retryFailedOnly);
  const silent = Boolean(options.silent);

  if (!("caches" in window)) {
    if (!silent) emitAudioEvent("pwa:audio-error", { reason: "no-cache-api" });
    return;
  }

  if (isDownloadingLock) return;
  isDownloadingLock = true;

  if (fab) {
    fab.disabled = true;
    fab.classList.add("is-downloading");
  }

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
      await syncInstallFabState(fab);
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
      if (fab) {
        fab.textContent = `جاري تجهيز الأوفلاين ${percent}%`;
        fab.title = `جاري التحميل ${completed} من ${queue.length} (${percent}%)`;
      }

      emitAudioEvent("pwa:audio-progress", {
        completed,
        total: queue.length,
        percent
      });
    }

    lastFailedFiles = failedFiles;
    await navigator.storage?.persist?.();
    await syncInstallFabState(fab);

    const statsAfter = await getCacheStats(allFiles);

    if (failedFiles.length === 0 && statsAfter.cachedCount === statsAfter.totalCount) {
      localStorage.setItem("usageMode", "offline");
      emitAudioEvent("pwa:audio-ready", {
        ok: true,
        year: 2027,
        total: statsAfter.totalCount,
        cached: statsAfter.cachedCount
      });
      if (fab) {
        fab.hidden = true;
      }
    } else {
      emitAudioEvent("pwa:audio-error", {
        failedCount: failedFiles.length,
        failedFiles,
        cached: statsAfter.cachedCount,
        total: statsAfter.totalCount
      });
      if (fab) {
        fab.textContent = "إكمال التحميل أوفلاين";
      }
    }
  } catch (_) {
    emitAudioEvent("pwa:audio-error", { failedCount: -1, failedFiles: [] });
    if (fab) {
      fab.textContent = "إعادة محاولة التثبيت";
    }
  } finally {
    isDownloadingLock = false;
    if (fab) {
      fab.disabled = false;
      fab.classList.remove("is-downloading");
    }
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const fab = ensureInstallFab();
  fab.hidden = false;
  syncInstallFabState(fab);
});

window.addEventListener("appinstalled", () => {
  const fab = ensureInstallFab();
  fab.textContent = "جاري تجهيز الأوفلاين...";
  deferredInstallPrompt = null;
  downloadAudioPack(fab, { silent: true });
});

document.addEventListener("DOMContentLoaded", () => {
  removeLegacyOfflineControls();
  const fab = ensureInstallFab();
  syncInstallFabState(fab);

  fab.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();

    if (deferredInstallPrompt) {
      fab.disabled = true;
      fab.textContent = "جاري التثبيت...";
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;

      if (outcome !== "accepted") {
        fab.disabled = false;
        fab.textContent = "تثبيت التطبيق أوفلاين";
        return;
      }
    }

    await downloadAudioPack(fab, {
      retryFailedOnly: lastFailedFiles.length > 0,
      silent: true
    });
  });

  window.addEventListener("pwa:download-audio", (e) => {
    const retryFailedOnly = Boolean(e?.detail?.retryFailedOnly);
    downloadAudioPack(fab, { retryFailedOnly, silent: true });
  });
});