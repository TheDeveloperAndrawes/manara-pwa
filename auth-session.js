const MANARA_AUTH_KEY = "manara_session_v1";
const MANARA_ADMIN_KEY_STORAGE = "manara_admin_key";
const MANARA_DEFAULT_ADMIN_KEY = "manara2026";

function getManaraSession() {
    try {
        const raw = localStorage.getItem(MANARA_AUTH_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function setManaraSession(sessionData) {
    try {
        localStorage.setItem(MANARA_AUTH_KEY, JSON.stringify(sessionData));
        if (sessionData && sessionData.role === "admin" && sessionData.adminKey) {
            localStorage.setItem(MANARA_ADMIN_KEY_STORAGE, sessionData.adminKey);
        } else {
            localStorage.removeItem(MANARA_ADMIN_KEY_STORAGE);
        }
    } catch (err) {
        console.error("تعذر حفظ الجلسة في localStorage:", err);
    }
}

function clearManaraSession() {
    try {
        localStorage.removeItem(MANARA_AUTH_KEY);
        localStorage.removeItem(MANARA_ADMIN_KEY_STORAGE);
    } catch (err) {
        console.error("تعذر مسح الجلسة:", err);
    }
}

function isManaraAdmin() {
    const session = getManaraSession();
    const storedKey = localStorage.getItem(MANARA_ADMIN_KEY_STORAGE);
    return Boolean(
        session &&
        session.role === "admin" &&
        storedKey === MANARA_DEFAULT_ADMIN_KEY
    );
}

function getManaraAdminKey() {
    const session = getManaraSession();
    if (session && session.role === "admin" && session.adminKey) {
        return session.adminKey;
    }
    return localStorage.getItem(MANARA_ADMIN_KEY_STORAGE) || MANARA_DEFAULT_ADMIN_KEY;
}

function applyManaraPermissions() {
    const adminActive = isManaraAdmin();
    document.querySelectorAll(".admin-only, [data-admin-only]").forEach((el) => {
        if (adminActive) {
            el.style.removeProperty("display");
            if (getComputedStyle(el).display === "none") {
                el.style.display = "block";
            }
        } else {
            el.style.display = "none";
        }
        el.setAttribute("aria-hidden", String(!adminActive));
    });
}

document.addEventListener("DOMContentLoaded", () => {
    applyManaraPermissions();
    document.querySelectorAll(".out a").forEach((link) => {
        link.addEventListener("click", () => {
            clearManaraSession();
        });
    });
});