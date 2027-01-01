(() => {
  const CORE_CACHE_NAME = "manara-v5";
  const AUDIO_CACHE_NAME = "manara-audio-v3";
  const AUDIO_MANIFEST_URL = "/audio-manifest.json";
  const AUDIO_READY_FLAG = "manara_audio_ready_v3";
  const INSTALLED_FLAG = "manara_installed_v1";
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

  function isLoginPage() {
    const path = window.location.pathname.toLowerCase();
    return path === "/" || path.endsWith("/login.html") || path === "login.html";
  }

  function isStandaloneApp() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ||
      localStorage.getItem(INSTALLED_FLAG) === "1"
    );
  }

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

  function ensureFabStyles() {
    if (document.getElementById("manara-pwa-fab-style")) return;
    const style = document.createElement("style");
    style.id = "manara-pwa-fab-style";
    style.textContent = `
      .manara-install-fab {
        position: fixed;
        left: 20px;
        bottom: 20px;
        z-index: 9998;
        width: 62px;
        height: 62px;
        border-radius: 50%;
        border: 2px solid rgba(255, 226, 138, 0.85);
        background: radial-gradient(circle at 30% 25%, #f0cf65, #a97e18 78%);
        color: #161209;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 0 4px rgba(212, 175, 55, 0.16);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        cursor: pointer;
        font-family: inherit;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .manara-install-fab:hover {
        transform: translateY(-3px) scale(1.04);
      }
      .manara-install-fab i {
        font-size: 1.2rem;
        line-height: 1;
      }
      .manara-install-fab span {
        font-size: 0.62rem;
        font-weight: 800;
        line-height: 1;
      }
      .manara-install-fab.is-ready {
        background: radial-gradient(circle at 30% 25%, #40c057, #1b5e2e 82%);
        border-color: #b2f2bb;
        color: #ffffff;
      }
      .manara-install-fab.is-hidden {
        display: none !important;
      }
      .manara-net-toast {
        position: fixed;
        top: 18px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10000;
        background: #5c1616;
        color: #ffe3e3;
        border: 1px solid #ff6b6b;
        padding: 12px 18px;
        border-radius: 12px;
        font-weight: 800;
        font-size: 0.95rem;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.65);
        direction: rtl;
      }
    `;
    document.head.appendChild(style);
  }

  function showNetToast(msg = "الرجاء الاتصال بالإنترنت") {
    const old = document.querySelector(".manara-net-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "manara-net-toast";
    el.setAttribute("role", "alert");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function updateInstallFab() {
    const fab = document.getElementById("manara-install-fab");
    if (!fab) return;
    const ready = localStorage.getItem(AUDIO_READY_FLAG) === "1";

    if (isLoginPage() || (isStandaloneApp() && ready)) {
      fab.classList.add("is-hidden");
      return;
    }

    fab.classList.remove("is-hidden");
    if (isDownloadingLock) {
      fab.classList.remove("is-ready");
      fab.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>جاري</span>`;
      return;
    }

    if (ready) {
      fab.classList.add("is-ready");
      fab.innerHTML = `<i class="fa-solid fa-check"></i><span>أوفلاين</span>`;
      fab.title = "التطبيق والأجبية والقداسات جاهزة للعمل بدون إنترنت";
    } else {
      fab.classList.remove("is-ready");
      fab.innerHTML = `<i class="fa-solid fa-download"></i><span>تثبيت</span>`;
      fab.title = "تثبيت التطبيق وتجهيز الأوفلاين";
    }
  }

  function createInstallFab() {
    if (isLoginPage()) return null;
    ensureFabStyles();

    let fab = document.getElementById("manara-install-fab");
    if (!fab) {
      fab = document.createElement("button");
      fab.type = "button";
      fab.id = "manara-install-fab";
      fab.className = "manara-install-fab";
      fab.setAttribute("aria-label", "تثبيت التطبيق وتجهيز الأوفلاين");
      document.body.appendChild(fab);

      fab.addEventListener("click", async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice.catch(() => null);
          deferredInstallPrompt = null;
          if (choice?.outcome === "accepted") {
            localStorage.setItem(INSTALLED_FLAG, "1");
          }
        }
        await downloadAudioPack({ retryFailedOnly: false, silent: false });
        updateInstallFab();
      });
    }

    updateInstallFab();
    return fab;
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
      if (!res.ok || res.status !== 200) throw new Error(`HTTP ${res.status}`);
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
          if (res.ok && res.status === 200) await cache.put(url, res);
        } catch (_) {}
      })
    );
  }

  async function downloadAudioPack(options = {}) {
    const retryFailedOnly = Boolean(options.retryFailedOnly);
    const silent = Boolean(options.silent);

    if (!("caches" in window) || !navigator.onLine) {
      if (!silent) {
        showNetToast("الرجاء الاتصال بالإنترنت");
        emitAudioEvent("pwa:audio-error", { reason: "offline-or-no-cache" });
      }
      return;
    }

    if (isDownloadingLock) return;
    isDownloadingLock = true;
    updateInstallFab();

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
      updateInstallFab();
    }
  }

  window.manaraRequireOnline = function manaraRequireOnline(containerSelector = "#online-only-notice") {
    const notice = document.querySelector(containerSelector);
    const update = () => {
      const offline = !navigator.onLine;
      if (notice) {
        notice.textContent = "الرجاء الاتصال بالإنترنت";
        notice.style.display = offline ? "block" : "none";
      }
      if (offline) showNetToast("الرجاء الاتصال بالإنترنت");
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    createInstallFab();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    localStorage.setItem(INSTALLED_FLAG, "1");
    downloadAudioPack({ silent: true });
    updateInstallFab();
  });

  window.addEventListener("pwa:download-audio", (e) => {
    const retryFailedOnly = Boolean(e?.detail?.retryFailedOnly);
    downloadAudioPack({ retryFailedOnly, silent: false });
  });

  window.addEventListener("pwa:trigger-install", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      if (choice?.outcome === "accepted") {
        localStorage.setItem(INSTALLED_FLAG, "1");
      }
    }
    downloadAudioPack({ retryFailedOnly: false, silent: false });
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", (event) => {
      const msg = event.data;
      if (!msg || !msg.type) return;
      if (msg.type === "AUDIO_SYNC_PROGRESS") {
        emitAudioEvent("pwa:audio-progress", msg);
      } else if (msg.type === "AUDIO_SYNC_READY") {
        localStorage.setItem(AUDIO_READY_FLAG, "1");
        localStorage.setItem("usageMode", "offline");
        emitAudioEvent("pwa:audio-ready", msg);
        updateInstallFab();
      } else if (msg.type === "AUDIO_SYNC_ERROR") {
        emitAudioEvent("pwa:audio-error", msg);
      }
    });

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

  document.addEventListener("DOMContentLoaded", () => {
    createInstallFab();

    if (isStandaloneApp() && localStorage.getItem(AUDIO_READY_FLAG) !== "1") {
      setTimeout(() => downloadAudioPack({ silent: true }), 1200);
    }
  });
})();
