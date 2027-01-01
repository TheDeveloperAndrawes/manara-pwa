const dropBtn = document.querySelector(".dropbtn");
const dropdownContent = document.querySelector(".dropdown-content");

dropBtn?.addEventListener("click", function (e) {
    e.stopPropagation();
    const isOpen = dropdownContent?.classList.toggle("show");
    dropBtn.setAttribute("aria-expanded", String(Boolean(isOpen)));
});

window.addEventListener("click", function () {
    if (dropdownContent?.classList.contains("show")) {
        dropdownContent.classList.remove("show");
        dropBtn?.setAttribute("aria-expanded", "false");
    }
});

// 0. إزالة أي شريط تحميل سفلي قديم لو ظهر من سكربت خارجي
(() => {
    const isLegacyOfflineBar = (el) => {
        if (!el || el.closest(".floating-actions, #mobile-drawer")) return false;
        const text = (el.textContent || "").trim();
        return text.includes("تحميل الصوتيات للاستخدام بدون نت");
    };

    const purgeLegacyBars = (root = document) => {
        root.querySelectorAll("div, section, aside, footer, button").forEach((el) => {
            if (isLegacyOfflineBar(el)) el.remove();
        });
    };

    purgeLegacyBars();

    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
            m.addedNodes.forEach((node) => {
                if (!(node instanceof HTMLElement)) return;
                if (isLegacyOfflineBar(node)) node.remove();
                else purgeLegacyBars(node);
            });
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
})();

// 1. الوضع الفاتح والداكن
const darkModeBtn = document.getElementById("dark-mode");
const lightModeBtn = document.getElementById("light-mode");

function enableLightMode() {
    document.documentElement.classList.add("light-mode");
    document.body.classList.add("light-mode");
    localStorage.setItem("theme", "light");
}

function enableDarkMode() {
    document.documentElement.classList.remove("light-mode");
    document.body.classList.remove("light-mode");
    localStorage.setItem("theme", "dark");
}

if (localStorage.getItem("theme") === "light") {
    enableLightMode();
}

lightModeBtn?.addEventListener("click", function (e) {
    e.preventDefault();
    enableLightMode();
    dropdownContent?.classList.remove("show");
    dropBtn?.setAttribute("aria-expanded", "false");
});

darkModeBtn?.addEventListener("click", function (e) {
    e.preventDefault();
    enableDarkMode();
    dropdownContent?.classList.remove("show");
    dropBtn?.setAttribute("aria-expanded", "false");
});

function applySavedTheme() {
    const isLight = localStorage.getItem("theme") === "light";
    document.documentElement.classList.toggle("light-mode", isLight);
    document.body.classList.toggle("light-mode", isLight);
}
window.addEventListener("pageshow", applySavedTheme);
localStorage.removeItem("agpeyaLastPlace");
window.addEventListener("storage", applySavedTheme);

// 2. بانر عيد الميلاد المجيد 2027 الإجباري + مشغّل اللحن مع رفع الصوت تدريجياً
(() => {
    localStorage.removeItem("nativityBannerClosed");
    sessionStorage.removeItem("nativityBannerClosed");

    const banner = document.getElementById("nativity-season-banner");
    const badge = document.getElementById("nativity-badge");
    const greeting = document.getElementById("nativity-greeting");
    const countdown = document.getElementById("nativity-countdown");
    const audio = document.getElementById("starHymnAudio");
    const toggleBtn = document.getElementById("starHymnToggle");
    const fullCheckbox = document.getElementById("starHymnFull");
    const statusEl = document.getElementById("starHymnStatus");

    if (banner && badge && greeting && countdown) {
        banner.style.display = "flex";

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();

        const targetYear = (month === 1 && day <= 7) ? year : year + 1;
        const christmasTarget = new Date(targetYear, 0, 7, 0, 0, 0);

        if (month === 1 && day === 7) {
            badge.textContent = `عيد الميلاد المجيد ${year}`;
            greeting.textContent = `كل عام وأنتم بخير بمناسبة عيد الميلاد المجيد وسنة ${year} مليئة بالسلام والفرح.`;
        } else {
            badge.textContent = `عيد ميلاد مجيد ${targetYear}`;
            greeting.textContent = `أهلاً بكم في منارة الكنيسة — عيد ميلاد مجيد وسنة ${targetYear} مليئة بالسلام والبركة.`;
        }

        function updateCountdown() {
            const diff = christmasTarget - new Date();
            if (diff <= 0) {
                countdown.textContent = "الآن نحتفل بعيد الميلاد";
                return;
            }
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            countdown.textContent = `باقي على عيد الميلاد ${targetYear}: ${days} يوم و${hours} ساعة`;
        }

        updateCountdown();
        const timerId = setInterval(updateCountdown, 60000);
        window.addEventListener("pagehide", () => clearInterval(timerId), { once: true });
    }

    if (!audio || !toggleBtn || !fullCheckbox) return;

    const startTime = 0;
    const stopTime = 120;
    const targetVolume = 1.0;
    const playLabel = '<i class="fa-solid fa-play"></i> تشغيل: نجم أشرق في المشارق';
    const pauseLabel = '<i class="fa-solid fa-pause"></i> إيقاف اللحن';
    let userPausedManually = false;
    let fadeTimer = null;

    const clearFade = () => {
        if (fadeTimer) {
            clearInterval(fadeTimer);
            fadeTimer = null;
        }
    };

    const rampVolumeUp = (durationMs = 1200) => {
        clearFade();
        audio.muted = false;
        audio.volume = 0.15;
        const steps = 12;
        const stepTime = durationMs / steps;
        const stepDelta = (targetVolume - 0.15) / steps;

        fadeTimer = setInterval(() => {
            if (audio.paused) {
                clearFade();
                return;
            }
            const nextVol = Math.min(targetVolume, audio.volume + stepDelta);
            audio.volume = nextVol;
            if (nextVol >= targetVolume) {
                clearFade();
            }
        }, stepTime);
    };

    const syncButtonState = () => {
        const isPlaying = !audio.paused && !audio.muted;
        toggleBtn.innerHTML = isPlaying ? pauseLabel : playLabel;
    };

    const startHymnWithSound = async () => {
        if (userPausedManually) return;
        try {
            if (audio.readyState < 1) {
                await new Promise((r) => {
                    audio.addEventListener("loadedmetadata", r, { once: true });
                    audio.addEventListener("error", r, { once: true });
                });
            }
            if (audio.currentTime < startTime || audio.ended) {
                audio.currentTime = startTime;
            }
            audio.muted = false;
            audio.volume = 0.15;
            await audio.play();
            rampVolumeUp(1200);
            syncButtonState();
            if (statusEl) statusEl.textContent = "";
        } catch (_) {
            try {
                audio.muted = true;
                await audio.play();
            } catch (_) {}
            syncButtonState();
            if (statusEl) statusEl.textContent = "سيُرفع الصوت تلقائياً مع أول لمسة أو اضغط تشغيل";
        }
    };

    const unlockOnFirstGesture = async () => {
        if (userPausedManually) return;
        await startHymnWithSound();
        if (!audio.paused && !audio.muted) {
            ["pointerdown", "keydown", "touchstart", "wheel"].forEach((evt) => {
                document.removeEventListener(evt, unlockOnFirstGesture);
            });
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startHymnWithSound, { once: true });
    } else {
        startHymnWithSound();
    }

    ["pointerdown", "keydown", "touchstart", "wheel"].forEach((evt) => {
        document.addEventListener(evt, unlockOnFirstGesture, { passive: true });
    });

    toggleBtn.addEventListener("click", async () => {
        if (!audio.paused && !audio.muted) {
            userPausedManually = true;
            clearFade();
            audio.pause();
            syncButtonState();
            if (statusEl) statusEl.textContent = "تم إيقاف اللحن";
        } else {
            userPausedManually = false;
            await startHymnWithSound();
        }
    });

    audio.addEventListener("play", syncButtonState);
    audio.addEventListener("pause", () => {
        clearFade();
        syncButtonState();
    });

    audio.addEventListener("timeupdate", () => {
        if (!fullCheckbox.checked && typeof stopTime === "number" && audio.currentTime >= stopTime) {
            clearFade();
            audio.pause();
            audio.currentTime = startTime;
            syncButtonState();
        }
    });

    audio.addEventListener("ended", () => {
        clearFade();
        audio.currentTime = startTime;
        syncButtonState();
    });
})();

// 3. ثلج متساقط
(() => {
    const canvas = document.getElementById("snow-canvas");
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = Math.min(90, Math.max(35, Math.floor(width / 18)));
    const flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.8 + 1,
        speedY: Math.random() * 0.9 + 0.45,
        drift: Math.random() * 0.6 - 0.3,
        alpha: Math.random() * 0.55 + 0.25,
    }));

    window.addEventListener("resize", () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    let rafId = 0;

    function draw() {
        ctx.clearRect(0, 0, width, height);
        const isLight = document.body.classList.contains("light-mode");

        for (const f of flakes) {
            f.y += f.speedY;
            f.x += f.drift + Math.sin(f.y * 0.01) * 0.25;

            if (f.y > height) {
                f.y = -8;
                f.x = Math.random() * width;
            }
            if (f.x > width) f.x = 0;
            if (f.x < 0) f.x = width;

            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = isLight
                ? `rgba(180, 145, 55, ${f.alpha * 0.65})`
                : `rgba(255, 248, 225, ${f.alpha})`;
            ctx.fill();
        }

        rafId = requestAnimationFrame(draw);
    }

    draw();
    window.addEventListener("pagehide", () => cancelAnimationFrame(rafId), { once: true });
})();

// 4. منيو الموبايل + نمط الاستخدام (أونلاين/أوفلاين) + زرارا التحميل والتثبيت الدائريين
(() => {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("mobile-drawer-backdrop");
    const closeBtn = document.getElementById("mobile-drawer-close");
    const linksBox = document.getElementById("mobile-drawer-links");
    const themeToggle = document.getElementById("drawer-theme-toggle");
    const modeToggle = document.getElementById("drawer-mode-toggle");
    const modeLabel = document.getElementById("drawer-mode-label");

    if (menuBtn && drawer && backdrop && closeBtn && linksBox) {
        const navLinks = Array.from(document.querySelectorAll("nav > a"));
        const serviceLinks = Array.from(document.querySelectorAll(".services-grid > a"));

        const makeSectionTitle = (text) => {
            const el = document.createElement("div");
            el.textContent = text;
            el.style.cssText = "font-size:12px;opacity:.72;padding:6px 4px 2px;color:#d4af37;font-weight:700;";
            return el;
        };

        linksBox.appendChild(makeSectionTitle("التنقل"));
        navLinks.forEach((a) => {
            const clone = a.cloneNode(true);
            clone.classList.remove("admin-only");
            if (a.classList.contains("admin-only") && getComputedStyle(a).display === "none") {
                clone.style.display = "none";
            }
            linksBox.appendChild(clone);
        });

        linksBox.appendChild(makeSectionTitle("الخدمات"));
        serviceLinks.forEach((card) => {
            const title = card.querySelector("h3")?.textContent?.trim() || "خدمة";
            const item = document.createElement("a");
            item.href = card.getAttribute("href") || "#";
            item.textContent = title;
            linksBox.appendChild(item);
        });

        const setDrawerState = (open) => {
            drawer.classList.toggle("open", open);
            backdrop.hidden = !open;
            drawer.setAttribute("aria-hidden", String(!open));
            menuBtn.setAttribute("aria-expanded", String(open));
        };

        menuBtn.addEventListener("click", () => setDrawerState(true));
        closeBtn.addEventListener("click", () => setDrawerState(false));
        backdrop.addEventListener("click", () => setDrawerState(false));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") setDrawerState(false);
        });
    }

    themeToggle?.addEventListener("click", () => {
        const nextLight = !document.body.classList.contains("light-mode");
        document.documentElement.classList.toggle("light-mode", nextLight);
        document.body.classList.toggle("light-mode", nextLight);
        localStorage.setItem("theme", nextLight ? "light" : "dark");
    });

    const syncUsageMode = () => {
        const mode = localStorage.getItem("usageMode") || "online";
        if (modeLabel) {
            modeLabel.textContent = mode === "offline" ? "الوضع: أوفلاين (حزم محفوظة)" : "الوضع: أونلاين";
        }
    };
    syncUsageMode();

    window.addEventListener("pwa:audio-ready", () => {
        localStorage.setItem("usageMode", "offline");
        syncUsageMode();
    });

    modeToggle?.addEventListener("click", () => {
        const current = localStorage.getItem("usageMode") || "online";
        const next = current === "online" ? "offline" : "online";
        localStorage.setItem("usageMode", next);
        syncUsageMode();
    });

    const downloadAudioFab = document.getElementById("download-audio-fab");
    downloadAudioFab?.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("pwa:download-audio"));
    });

    const installFab = document.getElementById("install-app-fab");
    let deferredPrompt = null;

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
    });

    installFab?.addEventListener("click", async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            deferredPrompt = null;
            return;
        }
        alert("لتثبيت التطبيق: افتح قائمة المتصفح واختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».");
    });
})();