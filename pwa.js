if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => reg.update())
      .catch(() => {});
  });
}

// توحيد اسم كاش الصوت مع sw.js
const AUDIO_CACHE_NAME = "manara-audio-v2";
const AUDIO_MANIFEST_URL = "/audio-manifest.json";
const DOWNLOAD_CONCURRENCY = 2;

const FALLBACK_AUDIO_FILES = [
  "/audio/star-shining.mp3",
  "/audio/prime/prime-full.mp3",
  "/audio/terce/terce-full.mp3",
  "/audio/sext/sext-full.mp3",
  "/basilian.mp3",
  "/gregorian.mp3",
  "/cyril.mp3"
];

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

async function syncAudioFabState(fab) {
  if (!fab || !("caches" in window)) return;

  try {
    const files = await getAudioList();
    const { cachedCount, totalCount } = await getCacheStats(files);
    const allCached = totalCount > 0 && cachedCount === totalCount;

    fab.classList.toggle("is-cached", allCached);
    fab.dataset.cachedCount = String(cachedCount);
    fab.dataset.totalCount = String(totalCount);

    if (allCached) {
      fab.title = `كل صوتيات 2027 جاهزة بدون نت (${cachedCount}/${totalCount}) ✓`;
    } else if (lastFailedFiles.length > 0) {
      fab.title = `إعادة تحميل ${lastFailedFiles.length} ملف ناقص (${cachedCount}/${totalCount})`;
    } else if (cachedCount > 0) {
      fab.title = `إكمال تحميل الصوتيات (${cachedCount}/${totalCount} محفوظ)`;
    } else {
      fab.title = "تحميل كل الصوتيات للاستخدام بدون نت";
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

async function downloadAudioPack(fab, options = {}) {
  const retryFailedOnly = Boolean(options.retryFailedOnly);

  if (!("caches" in window)) {
    alert("المتصفح لا يدعم التخزين المؤقت للأوفلاين.");
    return;
  }

  if (isDownloadingLock) return;
  isDownloadingLock = true;

  if (fab) {
    fab.disabled = true;
    fab.classList.add("is-downloading");
  }

  try {
    const allFiles = await getAudioList();
    const { missingFiles } = await getCacheStats(allFiles);

    const queue =
      retryFailedOnly && lastFailedFiles.length > 0
        ? [...new Set(lastFailedFiles)]
        : missingFiles;

    if (queue.length === 0) {
      lastFailedFiles = [];
      localStorage.setItem("usageMode", "offline");
      await syncAudioFabState(fab);
      emitAudioEvent("pwa:audio-ready", {
        ok: true,
        year: 2027,
        total: allFiles.length,
        cached: allFiles.length
      });
      alert(`كل الصوتيات (${allFiles.length} ملف) محفوظة وجاهزة بدون نت ✓`);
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
        fab.title = `جاري التحميل ${completed} من ${queue.length} (${percent}%)`;
        fab.setAttribute("aria-label", fab.title);
      }

      emitAudioEvent("pwa:audio-progress", {
        completed,
        total: queue.length,
        percent
      });
    }

    lastFailedFiles = failedFiles;
    await navigator.storage?.persist?.();
    await syncAudioFabState(fab);

    const statsAfter = await getCacheStats(allFiles);

    if (failedFiles.length === 0 && statsAfter.cachedCount === statsAfter.totalCount) {
      localStorage.setItem("usageMode", "offline");
      emitAudioEvent("pwa:audio-ready", {
        ok: true,
        year: 2027,
        total: statsAfter.totalCount,
        cached: statsAfter.cachedCount
      });
      alert(`تم تحميل كل الصوتيات (${statsAfter.totalCount} ملف) وهي جاهزة بدون نت ✓`);
    } else {
      console.warn("ملفات صوتية لم تُحفظ:", failedFiles);
      emitAudioEvent("pwa:audio-error", {
        failedCount: failedFiles.length,
        failedFiles,
        cached: statsAfter.cachedCount,
        total: statsAfter.totalCount
      });
      alert(
        `تم حفظ ${statsAfter.cachedCount} من ${statsAfter.totalCount} ملف، وفشل ${failedFiles.length}. اضغط على الزرار الأحمر تاني لإعادة محاولة الناقص.`
      );
    }
  } catch (_) {
    if (fab) fab.title = "التحميل فشل، اضغط للمحاولة تاني";
    emitAudioEvent("pwa:audio-error", { failedCount: -1, failedFiles: [] });
    alert("تعذر إتمام التحميل، حاول مرة أخرى.");
  } finally {
    isDownloadingLock = false;
    if (fab) {
      fab.disabled = false;
      fab.classList.remove("is-downloading");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const fab = document.getElementById("download-audio-fab");
  syncAudioFabState(fab);

  fab?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    downloadAudioPack(fab, { retryFailedOnly: lastFailedFiles.length > 0 });
  });

  window.addEventListener("pwa:download-audio", (e) => {
    const retryFailedOnly = Boolean(e?.detail?.retryFailedOnly);
    downloadAudioPack(fab, { retryFailedOnly });
  });
});