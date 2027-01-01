const API_BASE_URL = (
    window.MANARA_API_URL ||
    "https://manara-elkenisa-api.vercel.app"
).replace(/\/+$/, "");

function apiUrl(path) {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
}

const FALLBACK_SERMONS = [
    {
        id: "fallback-_0FYZNCAhfc",
        speaker: "أبونا داود لمعي",
        title: "أزاي أعيش رايق - في الهدوء والطمأنينة تكون قوتكم",
        summary: "عظة عن السلام الداخلي والتسليم لله وسط ضغوط الحياة اليومية.",
        date: "٢٠٢٦",
        duration: "٣٣ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=_0FYZNCAhfc"
    },
    {
        id: "fallback-De4rqxM_dbk",
        speaker: "أبونا بولس جورج",
        title: "عظة نهاية السنة متدخلش سنة جديدة من غيرها",
        summary: "رسالة روحية مع الشباب حول التوبة وبداية سنة جديدة مع المسيح.",
        date: "٢٠٢٦",
        duration: "٥٩ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=De4rqxM_dbk"
    },
    {
        id: "fallback-4yqrewBx85M",
        speaker: "البابا شنودة الثالث",
        title: "مش لازم تعرف كل الإجابات… اتعلّم تسلّم لربنا",
        summary: "تأمل في الثقة بتدبير الله وحياة التسليم عندما لا تتضح كل التفاصيل.",
        date: "٢٠٢٦",
        duration: "٤٤ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=4yqrewBx85M"
    },
    {
        id: "fallback-Jc9EJA1oKqQ",
        speaker: "أبونا إسحاق صبري",
        title: "الجروح المخفية",
        summary: "قراءة نفسية وروحية في التعامل مع الآلام والخبرات الداخلية غير الظاهرة.",
        date: "٢٠٢٢",
        duration: "١١ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=Jc9EJA1oKqQ"
    }
];

const speakerSelect = document.getElementById("speaker-select");
const sermonSelect = document.getElementById("sermon-select");
const sermonDetailsBox =
    document.getElementById("sermon-viewer") ||
    document.querySelector(".sermon-viewer") ||
    document.getElementById("sermon-details") ||
    document.querySelector(".sermon-details");
const sermonsListBox =
    document.getElementById("sermons-grid") ||
    document.getElementById("sermons-list") ||
    document.querySelector(".sermons-grid");
const addSermonForm = document.getElementById("add-sermon-form");
const toggleSavedBtn = document.getElementById("toggle-saved-sermons-btn");
const toggleAllBtn = document.getElementById("toggle-all-sermons-btn");

const ADMIN_SECRET_KEY = typeof getManaraAdminKey === "function"
    ? getManaraAdminKey()
    : "manara2026";

let allSermons = [];
let showSavedOnly = false;
let showGridCards = false;

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/`/g, "&#96;");
}

function extractYoutubeId(url) {
    const match = String(url || "").match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );
    return match ? match[1].toLowerCase() : "";
}

function checkAdminMode() {
    try {
        const params = new URLSearchParams(window.location.search);
        const queryKey = params.get("admin");
        if (queryKey === "manara2026") {
            localStorage.setItem("manara_admin_key", queryKey);
            return true;
        }
        if (params.get("admin") === "off") {
            localStorage.removeItem("manara_admin_key");
            return false;
        }
        if (typeof isManaraAdmin === "function") {
            return isManaraAdmin();
        }
        return localStorage.getItem("manara_admin_key") === "manara2026";
    } catch (_) {
        return false;
    }
}

let isAdminMode = checkAdminMode();

function getActiveAdminKey() {
    if (typeof getManaraAdminKey === "function") {
        return getManaraAdminKey();
    }
    return localStorage.getItem("manara_admin_key") || ADMIN_SECRET_KEY;
}

function stripHtml(text) {
    return (text || "").toString().replace(/<[^>]*>/g, "").trim();
}

function normalizeSermon(item, idx = 0) {
    const src = item && typeof item === "object" ? item : {};
    const speaker = (
        src.speaker ||
        src.preacher ||
        src.lecturer ||
        src.author ||
        src.speakerName ||
        src.name ||
        "واعظ منارة الكنيسة"
    ).toString().trim();

    const rawTitle =
        src.title ||
        src.sermonTitle ||
        src.sermon_name ||
        src.subject ||
        (src.name && src.name.toString().trim() !== speaker ? src.name : "") ||
        `عظة روحية (${idx + 1})`;

    const title = rawTitle.toString().trim();

    const rawSummary =
        src.summary ||
        src.description ||
        src.desc ||
        src.content ||
        src.notes ||
        "";
    const cleanSummary = stripHtml(rawSummary) || "عظة روحية مسجلة في منارة الكنيسة.";

    const date = (src.date || src.year || "٢٠٢٦").toString().trim();
    const duration = (src.duration || src.time || "٤٠ دقيقة").toString().trim();

    const videoUrl = (
        src.videoUrl ||
        src.video_url ||
        src.videoSrc ||
        src.video ||
        src.youtubeUrl ||
        src.youtubeEmbed ||
        ""
    ).toString().trim();

    const rawId = src.id || `sermon-${idx + 1}`;
    const isFallback = Boolean(src.isFallback || String(rawId).startsWith("fallback-"));

    return {
        id: String(rawId),
        speaker,
        title,
        summary: cleanSummary,
        date,
        duration,
        videoUrl,
        isFallback
    };
}

function mergeWithFallback(serverSermons) {
    const merged = [...serverSermons];
    const seenKeys = new Set(
        serverSermons.map(s => {
            const ytId = extractYoutubeId(s.videoUrl);
            return ytId ? `yt:${ytId}` : `title:${s.title.toLowerCase()}|${s.speaker.toLowerCase()}`;
        })
    );

    FALLBACK_SERMONS.forEach((fb, idx) => {
        const normalizedFb = normalizeSermon({ ...fb, isFallback: true }, serverSermons.length + idx);
        const ytId = extractYoutubeId(normalizedFb.videoUrl);
        const key = ytId
            ? `yt:${ytId}`
            : `title:${normalizedFb.title.toLowerCase()}|${normalizedFb.speaker.toLowerCase()}`;

        if (!seenKeys.has(key)) {
            seenKeys.add(key);
            merged.push(normalizedFb);
        }
    });

    return merged;
}

function getSavedSermonTitles() {
    const keys = ["manara_favorites", "favorites", "manaraFavorites"];
    const saved = new Set();

    keys.forEach((key) => {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || "[]");
            if (!Array.isArray(parsed)) return;
            parsed.forEach((entry) => {
                if (!entry || typeof entry !== "object") return;
                if (entry.type && entry.type !== "عظة") return;
                if (entry.title) saved.add(String(entry.title).trim());
            });
        } catch (_) {}
    });

    return saved;
}

function isSermonSaved(sermon) {
    const savedSet = getSavedSermonTitles();
    const favTitle = `${sermon.title} — ${sermon.speaker}`;
    return savedSet.has(favTitle) || savedSet.has(sermon.title);
}

function applyAdminVisibility() {
    isAdminMode = checkAdminMode();
    if (typeof applyManaraPermissions === "function") {
        applyManaraPermissions();
    }
    const adminPanels = document.querySelectorAll(
        "#add-sermon-form, #upload-sermon-video-form, .admin-only, [data-admin-only]"
    );
    adminPanels.forEach(el => {
        el.style.display = isAdminMode ? "" : "none";
    });
}

function getPoolByMode() {
    return showSavedOnly ? allSermons.filter(isSermonSaved) : allSermons;
}

function populateSpeakers(preferredSpeaker = null) {
    if (!speakerSelect) return;

    const pool = getPoolByMode();
    const currentVal = preferredSpeaker || speakerSelect.value || "all";
    const speakers = [...new Set(pool.map(s => s.speaker))];

    const API_BASE_URL = (
    window.MANARA_API_URL ||
    "https://manara-elkenisa-api.vercel.app"
).replace(/\/+$/, "");

function apiUrl(path) {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
}

const FALLBACK_SERMONS = [
    {
        id: "fallback-_0FYZNCAhfc",
        speaker: "أبونا داود لمعي",
        title: "أزاي أعيش رايق - في الهدوء والطمأنينة تكون قوتكم",
        summary: "عظة عن السلام الداخلي والتسليم لله وسط ضغوط الحياة اليومية.",
        date: "٢٠٢٦",
        duration: "٣٣ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=_0FYZNCAhfc"
    },
    {
        id: "fallback-De4rqxM_dbk",
        speaker: "أبونا بولس جورج",
        title: "عظة نهاية السنة متدخلش سنة جديدة من غيرها",
        summary: "رسالة روحية مع الشباب حول التوبة وبداية سنة جديدة مع المسيح.",
        date: "٢٠٢٦",
        duration: "٥٩ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=De4rqxM_dbk"
    },
    {
        id: "fallback-4yqrewBx85M",
        speaker: "البابا شنودة الثالث",
        title: "مش لازم تعرف كل الإجابات… اتعلّم تسلّم لربنا",
        summary: "تأمل في الثقة بتدبير الله وحياة التسليم عندما لا تتضح كل التفاصيل.",
        date: "٢٠٢٦",
        duration: "٤٤ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=4yqrewBx85M"
    },
    {
        id: "fallback-Jc9EJA1oKqQ",
        speaker: "أبونا إسحاق صبري",
        title: "الجروح المخفية",
        summary: "قراءة نفسية وروحية في التعامل مع الآلام والخبرات الداخلية غير الظاهرة.",
        date: "٢٠٢٢",
        duration: "١١ دقيقة",
        videoUrl: "https://www.youtube.com/watch?v=Jc9EJA1oKqQ"
    }
];

const speakerSelect = document.getElementById("speaker-select");
const sermonSelect = document.getElementById("sermon-select");
const sermonDetailsBox =
    document.getElementById("sermon-viewer") ||
    document.querySelector(".sermon-viewer") ||
    document.getElementById("sermon-details") ||
    document.querySelector(".sermon-details");
const sermonsListBox =
    document.getElementById("sermons-grid") ||
    document.getElementById("sermons-list") ||
    document.querySelector(".sermons-grid");
const addSermonForm = document.getElementById("add-sermon-form");
const toggleSavedBtn = document.getElementById("toggle-saved-sermons-btn");
const toggleAllBtn = document.getElementById("toggle-all-sermons-btn");

const ADMIN_SECRET_KEY = typeof getManaraAdminKey === "function"
    ? getManaraAdminKey()
    : "manara2026";

let allSermons = [];
let showSavedOnly = false;
let showGridCards = false;

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/`/g, "&#96;");
}

function extractYoutubeId(url) {
    const match = String(url || "").match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );
    return match ? match[1].toLowerCase() : "";
}

function checkAdminMode() {
    try {
        const params = new URLSearchParams(window.location.search);
        const queryKey = params.get("admin");
        if (queryKey === "manara2026") {
            localStorage.setItem("manara_admin_key", queryKey);
            return true;
        }
        if (params.get("admin") === "off") {
            localStorage.removeItem("manara_admin_key");
            return false;
        }
        if (typeof isManaraAdmin === "function") {
            return isManaraAdmin();
        }
        return localStorage.getItem("manara_admin_key") === "manara2026";
    } catch (_) {
        return false;
    }
}

let isAdminMode = checkAdminMode();

function getActiveAdminKey() {
    if (typeof getManaraAdminKey === "function") {
        return getManaraAdminKey();
    }
    return localStorage.getItem("manara_admin_key") || ADMIN_SECRET_KEY;
}

function stripHtml(text) {
    return (text || "").toString().replace(/<[^>]*>/g, "").trim();
}

function normalizeSermon(item, idx = 0) {
    const src = item && typeof item === "object" ? item : {};
    const speaker = (
        src.speaker ||
        src.preacher ||
        src.lecturer ||
        src.author ||
        src.speakerName ||
        src.name ||
        "واعظ منارة الكنيسة"
    ).toString().trim();

    const rawTitle =
        src.title ||
        src.sermonTitle ||
        src.sermon_name ||
        src.subject ||
        (src.name && src.name.toString().trim() !== speaker ? src.name : "") ||
        `عظة روحية (${idx + 1})`;

    const title = rawTitle.toString().trim();

    const rawSummary =
        src.summary ||
        src.description ||
        src.desc ||
        src.content ||
        src.notes ||
        "";
    const cleanSummary = stripHtml(rawSummary) || "عظة روحية مسجلة في منارة الكنيسة.";

    const date = (src.date || src.year || "٢٠٢٦").toString().trim();
    const duration = (src.duration || src.time || "٤٠ دقيقة").toString().trim();

    const videoUrl = (
        src.videoUrl ||
        src.video_url ||
        src.videoSrc ||
        src.video ||
        src.youtubeUrl ||
        src.youtubeEmbed ||
        ""
    ).toString().trim();

    const rawId = src.id || `sermon-${idx + 1}`;
    const isFallback = Boolean(src.isFallback || String(rawId).startsWith("fallback-"));

    return {
        id: String(rawId),
        speaker,
        title,
        summary: cleanSummary,
        date,
        duration,
        videoUrl,
        isFallback
    };
}

function mergeWithFallback(serverSermons) {
    const merged = [...serverSermons];
    const seenKeys = new Set(
        serverSermons.map(s => {
            const ytId = extractYoutubeId(s.videoUrl);
            return ytId ? `yt:${ytId}` : `title:${s.title.toLowerCase()}|${s.speaker.toLowerCase()}`;
        })
    );

    FALLBACK_SERMONS.forEach((fb, idx) => {
        const normalizedFb = normalizeSermon({ ...fb, isFallback: true }, serverSermons.length + idx);
        const ytId = extractYoutubeId(normalizedFb.videoUrl);
        const key = ytId
            ? `yt:${ytId}`
            : `title:${normalizedFb.title.toLowerCase()}|${normalizedFb.speaker.toLowerCase()}`;

        if (!seenKeys.has(key)) {
            seenKeys.add(key);
            merged.push(normalizedFb);
        }
    });

    return merged;
}

function getSavedSermonTitles() {
    const keys = ["manara_favorites", "favorites", "manaraFavorites"];
    const saved = new Set();

    keys.forEach((key) => {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || "[]");
            if (!Array.isArray(parsed)) return;
            parsed.forEach((entry) => {
                if (!entry || typeof entry !== "object") return;
                if (entry.type && entry.type !== "عظة") return;
                if (entry.title) saved.add(String(entry.title).trim());
            });
        } catch (_) {}
    });

    return saved;
}

function isSermonSaved(sermon) {
    const savedSet = getSavedSermonTitles();
    const favTitle = `${sermon.title} — ${sermon.speaker}`;
    return savedSet.has(favTitle) || savedSet.has(sermon.title);
}

function applyAdminVisibility() {
    isAdminMode = checkAdminMode();
    if (typeof applyManaraPermissions === "function") {
        applyManaraPermissions();
    }
    const adminPanels = document.querySelectorAll(
        "#add-sermon-form, #upload-sermon-video-form, .admin-only, [data-admin-only]"
    );
    adminPanels.forEach(el => {
        el.style.display = isAdminMode ? "" : "none";
    });
}

function getPoolByMode() {
    return showSavedOnly ? allSermons.filter(isSermonSaved) : allSermons;
}

function populateSpeakers(preferredSpeaker = null) {
    if (!speakerSelect) return;

    const pool = getPoolByMode();
    const currentVal = preferredSpeaker || speakerSelect.value || "all";
    const speakers = [...new Set(pool.map(s => s.speaker))];

    speakerSelect.innerHTML = `<option value="all">كل الوعاظ</option>`;
    speakers.forEach(speaker => {
        const opt = document.createElement("option");
        opt.value = speaker;
        opt.textContent = speaker;
        speakerSelect.appendChild(opt);
    });

    if (currentVal !== "all" && speakers.includes(currentVal)) {
        speakerSelect.value = currentVal;
    } else {
        speakerSelect.value = "all";
    }
}

function syncSermonsView(preferredSermonId = null) {
    const pool = getPoolByMode();
    const selectedSpeaker = speakerSelect ? speakerSelect.value : "all";

    const matching = selectedSpeaker && selectedSpeaker !== "all"
        ? pool.filter(s => s.speaker === selectedSpeaker)
        : pool;

    if (sermonSelect) {
        const prevId = preferredSermonId || sermonSelect.value;
        sermonSelect.innerHTML = `<option value="">اختر العظة...</option>`;

        matching.forEach(sermon => {
            const opt = document.createElement("option");
            opt.value = sermon.id;
            opt.textContent = sermon.title;
            sermonSelect.appendChild(opt);
        });

        const chosen = matching.find(s => s.id === prevId) || matching[0] || null;
        if (chosen) {
            sermonSelect.value = chosen.id;
            renderSermonDetails(chosen);
        } else if (sermonDetailsBox) {
            sermonDetailsBox.innerHTML = showSavedOnly
                ? "<p>لا توجد عظات محفوظة بعد. اضغط «حفظ العظة» على أي عظة لتظهر هنا.</p>"
                : "<p>لا توجد عظات متاحة لهذا الاختيار.</p>";
        }
    }

    if (sermonsListBox) {
        const shouldShow = showGridCards || showSavedOnly;
        sermonsListBox.classList.toggle("is-hidden", !shouldShow);
        if (shouldShow) {
            renderSermonsList(matching);
        } else {
            sermonsListBox.innerHTML = "";
        }
    }

    if (toggleSavedBtn) {
        toggleSavedBtn.classList.toggle("is-active", showSavedOnly);
        toggleSavedBtn.classList.toggle("is-outline", !showSavedOnly);
    }
    if (toggleAllBtn) {
        toggleAllBtn.classList.toggle("is-active", showGridCards && !showSavedOnly);
        toggleAllBtn.classList.toggle("is-outline", !(showGridCards && !showSavedOnly));
    }
}

async function loadSermons() {
    applyAdminVisibility();

    if (sermonsListBox && (showGridCards || showSavedOnly)) {
        sermonsListBox.innerHTML = "<p>جاري تحميل العظات من السيرفر...</p>";
    }

    try {
        const res = await fetch(apiUrl("/api/sermons"));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const rawData = await res.json();
        const rawList = Array.isArray(rawData)
            ? rawData
            : (rawData.sermons || rawData.speakers || rawData.data || []);

        const flatList = [];
        rawList.forEach((entry, idx) => {
            if (entry && Array.isArray(entry.sermons)) {
                const speakerName = (entry.name || entry.speaker || "واعظ منارة الكنيسة").toString().trim();
                entry.sermons.forEach((s, sIdx) => {
                    flatList.push({
                        ...s,
                        speaker: s.speaker || speakerName,
                        id: s.id || `${entry.id || idx}-sermon-${sIdx + 1}`
                    });
                });
            } else {
                flatList.push(entry);
            }
        });

        const normalizedServer = flatList.map((item, idx) => normalizeSermon(item, idx));
        allSermons = mergeWithFallback(normalizedServer);

        populateSpeakers();
        syncSermonsView();
    } catch (err) {
        console.error("خطأ في تحميل العظات (تفعيل الوضع الاحتياطي):", err);
        allSermons = FALLBACK_SERMONS.map((item, idx) => normalizeSermon({ ...item, isFallback: true }, idx));
        populateSpeakers();
        syncSermonsView();
        if (sermonDetailsBox && !sermonDetailsBox.querySelector(".offline-fallback-note")) {
            sermonDetailsBox.insertAdjacentHTML(
                "afterbegin",
                "<p class=\"offline-fallback-note\">تعذر الاتصال بالسيرفر حالياً؛ يتم عرض عظات احتياطية.</p>"
            );
        }
    }
}

async function deleteSermonById(sermonId) {
    if (!isAdminMode) {
        alert("هذه الميزة متاحة للأدمن (المبرمج) فقط.");
        return;
    }

    const sermon = allSermons.find(s => s.id === sermonId);
    if (!sermon) return;

    if (sermon.isFallback) {
        alert("هذه عظة احتياطية مدمجة في الكود ولا يمكن حذفها من السيرفر.");
        return;
    }

    const confirmed = window.confirm(`هل أنت متأكد من حذف "${sermon.title}" نهائياً؟`);
    if (!confirmed) return;

    try {
        const res = await fetch(apiUrl(`/api/sermons/${encodeURIComponent(sermonId)}`), {
            method: "DELETE",
            headers: {
                "x-admin-key": getActiveAdminKey()
            }
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || "فشل حذف العظة من السيرفر");
        }

        await loadSermons();
    } catch (err) {
        console.error("خطأ في حذف العظة:", err);
        alert(err.message || "حدث خطأ أثناء حذف العظة.");
    }
}

function renderSermonDetails(sermon) {
    if (!sermonDetailsBox || !sermon) return;

    const favTitle = `${sermon.title} — ${sermon.speaker}`;
    const videoHtml = typeof getVideoEmbedHtml === "function"
        ? getVideoEmbedHtml(sermon.videoUrl)
        : "";

    const adminDeleteBtn = isAdminMode && !sermon.isFallback
        ? `<button type="button" class="delete-sermon-btn" data-delete-id="${escapeAttr(sermon.id)}" style="background:#8b1e1e;color:#fff;border:1px solid #d9534f;padding:8px 14px;border-radius:8px;cursor:pointer;">
               <i class="fa-solid fa-trash"></i> حذف العظة
           </button>`
        : "";

    sermonDetailsBox.innerHTML = `
        <div class="sermon-featured-card">
            <span class="sermon-speaker"><i class="fa-solid fa-user-tie"></i> ${escapeHtml(sermon.speaker)}</span>
            <h2>${escapeHtml(sermon.title)}</h2>
            <p class="sermon-meta"><i class="fa-regular fa-clock"></i> ${escapeHtml(sermon.duration)} • <i class="fa-regular fa-calendar"></i> ${escapeHtml(sermon.date)}</p>
            ${videoHtml}
            <p class="sermon-summary">${escapeHtml(sermon.summary)}</p>
            <div class="sermon-actions">
                <button type="button" class="fav-add-btn save-sermon-btn" data-type="عظة" data-title="${escapeAttr(favTitle)}" data-link="sermons.html">
                    <i class="fa-regular fa-bookmark"></i> حفظ العظة
                </button>
                ${adminDeleteBtn}
            </div>
        </div>
    `;

    const detailDelBtn = sermonDetailsBox.querySelector("[data-delete-id]");
    if (detailDelBtn) {
        detailDelBtn.addEventListener("click", () => {
            deleteSermonById(detailDelBtn.getAttribute("data-delete-id"));
        });
    }

    if (typeof initFavoriteButtons === "function") {
        initFavoriteButtons(sermonDetailsBox);
    }
}

function renderSermonsList(list) {
    if (!sermonsListBox) return;

    sermonsListBox.innerHTML = "";
    if (!list || list.length === 0) {
        sermonsListBox.innerHTML = "<p>لا توجد عظات مطابقة.</p>";
        return;
    }

    list.forEach(sermon => {
        const favTitle = `${sermon.title} — ${sermon.speaker}`;
        const adminDeleteBtn = isAdminMode && !sermon.isFallback
            ? `<button type="button" class="delete-sermon-btn" data-delete-id="${escapeAttr(sermon.id)}" style="background:#8b1e1e;color:#fff;border:1px solid #d9534f;padding:6px 12px;border-radius:8px;cursor:pointer;">
                   <i class="fa-solid fa-trash"></i> حذف
               </button>`
            : "";

        const card = document.createElement("div");
        card.className = "sermon-card";
        card.innerHTML = `
            <span class="sermon-speaker">${escapeHtml(sermon.speaker)}</span>
            <h3>${escapeHtml(sermon.title)}</h3>
            <p>${escapeHtml(sermon.summary)}</p>
            <div class="sermon-card-actions">
                <button type="button" class="select-sermon-btn" data-id="${escapeAttr(sermon.id)}">
                    <i class="fa-solid fa-book-open"></i> عرض العظة
                </button>
                <button type="button" class="fav-add-btn save-sermon-btn" data-type="عظة" data-title="${escapeAttr(favTitle)}" data-link="sermons.html">
                    <i class="fa-regular fa-bookmark"></i> حفظ العظة
                </button>
                ${adminDeleteBtn}
            </div>
        `;
        sermonsListBox.appendChild(card);
    });

    sermonsListBox.querySelectorAll(".select-sermon-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const chosen = allSermons.find(s => s.id === btn.getAttribute("data-id"));
            if (!chosen) return;
            populateSpeakers(chosen.speaker);
            syncSermonsView(chosen.id);
            if (sermonDetailsBox) {
                sermonDetailsBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        });
    });

    sermonsListBox.querySelectorAll("[data-delete-id]").forEach(btn => {
        btn.addEventListener("click", () => {
            deleteSermonById(btn.getAttribute("data-delete-id"));
        });
    });

    if (typeof initFavoriteButtons === "function") {
        initFavoriteButtons(sermonsListBox);
    }
}

if (speakerSelect) {
    speakerSelect.addEventListener("change", () => {
        syncSermonsView();
    });
}

if (sermonSelect) {
    sermonSelect.addEventListener("change", () => {
        const chosen = allSermons.find(s => s.id === sermonSelect.value);
        if (chosen) renderSermonDetails(chosen);
    });
}

toggleSavedBtn?.addEventListener("click", () => {
    showSavedOnly = !showSavedOnly;
    if (showSavedOnly) showGridCards = true;
    populateSpeakers();
    syncSermonsView();
});

toggleAllBtn?.addEventListener("click", () => {
    showSavedOnly = false;
    showGridCards = !showGridCards;
    populateSpeakers();
    syncSermonsView();
});

document.addEventListener("click", (e) => {
    if (e.target.closest(".fav-add-btn, .save-sermon-btn")) {
        setTimeout(() => {
            if (showSavedOnly) {
                populateSpeakers();
                syncSermonsView();
            }
        }, 200);
    }
});

if (addSermonForm) {
    addSermonForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!isAdminMode) {
            alert("إضافة العظات متاحة للأدمن فقط.");
            return;
        }

        const speakerInput = document.getElementById("new-speaker");
        const titleInput = document.getElementById("new-title");
        const summaryInput = document.getElementById("new-summary");
        const youtubeInput =
            document.getElementById("new-youtube") ||
            document.getElementById("youtube-url") ||
            document.getElementById("video-url");

        const payload = {
            speaker: speakerInput ? speakerInput.value : "",
            title: titleInput ? titleInput.value : "",
            summary: summaryInput ? summaryInput.value : "",
            youtubeUrl: youtubeInput ? youtubeInput.value.trim() : ""
        };

        const res = await fetch(apiUrl("/api/sermons"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-admin-key": getActiveAdminKey()
            },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            addSermonForm.reset();
            await loadSermons();
        } else {
            const errData = await res.json().catch(() => ({}));
            alert(errData.error || "تعذر إضافة العظة.");
        }
    });
}

function getVideoEmbedHtml(videoUrl) {
    if (!videoUrl) {
        return `<p class="no-video-note"><i class="fa-solid fa-film"></i> لا يوجد فيديو مرفق بهذه العظة حالياً.</p>`;
    }

    const ytMatch = String(videoUrl).match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );

    if (ytMatch && ytMatch[1]) {
        const embedId = escapeAttr(ytMatch[1]);
        return `
            <div class="sermon-video-wrapper">
                <iframe
                    src="https://www.youtube.com/embed/${embedId}"
                    title="مشغل العظة"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen>
                </iframe>
            </div>
        `;
    }

    const safeVideoUrl = escapeAttr(videoUrl);
    return `
        <div class="sermon-video-wrapper">
            <video controls preload="metadata" playsinline src="${safeVideoUrl}">
                متصفحك لا يدعم تشغيل الفيديو المباشر.
            </video>
        </div>
    `;
}

const uploadVideoForm = document.getElementById("upload-sermon-video-form");
const uploadStatusEl = document.getElementById("upload-video-status");

if (uploadVideoForm) {
    uploadVideoForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!isAdminMode) {
            if (uploadStatusEl) uploadStatusEl.textContent = "رفع العظات متاح للأدمن فقط.";
            return;
        }

        const fileInput = document.getElementById("video-file");
        const speakerInput = document.getElementById("video-speaker");
        const titleInput = document.getElementById("video-title");
        const summaryInput = document.getElementById("video-summary");
        const youtubeInput =
            document.getElementById("video-youtube") ||
            document.getElementById("youtube-url") ||
            document.getElementById("video-url");

        const hasFile = fileInput && fileInput.files && fileInput.files[0];
        const ytVal = youtubeInput ? youtubeInput.value.trim() : "";

        if (!hasFile && !ytVal) {
            if (uploadStatusEl) uploadStatusEl.textContent = "اختر ملف فيديو أو ضع رابط يوتيوب.";
            return;
        }

        const formData = new FormData();
        if (hasFile) {
            formData.append("video", fileInput.files[0]);
        }
        if (ytVal) {
            formData.append("youtubeUrl", ytVal);
        }
        formData.append("speaker", speakerInput ? speakerInput.value.trim() : "");
        formData.append("title", titleInput ? titleInput.value.trim() : "");
        formData.append("summary", summaryInput ? summaryInput.value.trim() : "");

        if (uploadStatusEl) uploadStatusEl.textContent = "جاري الحفظ إلى السيرفر...";

        try {
            const res = await fetch(apiUrl("/api/sermons/upload"), {
                method: "POST",
                headers: {
                    "x-admin-key": getActiveAdminKey()
                },
                body: formData
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "فشل حفظ العظة");

            if (uploadStatusEl) uploadStatusEl.textContent = data.message || "تم حفظ العظة بنجاح!";
            uploadVideoForm.reset();
            const fileLabelEl = document.getElementById("video-file-label");
            if (fileLabelEl) fileLabelEl.textContent = "لم يتم اختيار ملف فيديو";
            if (typeof loadSermons === "function") {
                await loadSermons();
            }
        } catch (err) {
            console.error("خطأ في حفظ العظة:", err);
            if (uploadStatusEl) uploadStatusEl.textContent = err.message || "حدث خطأ أثناء الحفظ.";
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadSermons);
} else {
    loadSermons();
}
