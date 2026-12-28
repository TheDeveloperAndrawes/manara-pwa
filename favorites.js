const dropBtn = document.querySelector(".dropbtn");
const dropdownContent = document.querySelector(".dropdown-content");

if (dropBtn && dropdownContent) {
    dropBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        dropdownContent.classList.toggle("show");
    });

    window.addEventListener("click", function () {
        if (dropdownContent.classList.contains("show")) {
            dropdownContent.classList.remove("show");
        }
    });
}

const darkModeBtn = document.getElementById("dark-mode");
const lightModeBtn = document.getElementById("light-mode");

function enableLightMode() {
    document.body.classList.add("light-mode");
    localStorage.setItem("theme", "light");
}

function enableDarkMode() {
    document.body.classList.remove("light-mode");
    localStorage.setItem("theme", "dark");
}

if (localStorage.getItem("theme") === "light") {
    enableLightMode();
}

if (lightModeBtn) {
    lightModeBtn.addEventListener("click", function (e) {
        e.preventDefault();
        enableLightMode();
        if (dropdownContent) dropdownContent.classList.remove("show");
    });
}

if (darkModeBtn) {
    darkModeBtn.addEventListener("click", function (e) {
        e.preventDefault();
        enableDarkMode();
        if (dropdownContent) dropdownContent.classList.remove("show");
    });
}

let favoritesItems = [];
const favoritesGrid = document.getElementById("favorites-grid");

async function fetchFavoritesList() {
    const res = await fetch("/api/favorites");
    if (!res.ok) throw new Error("فشل تحميل المفضلة");
    return await res.json();
}

async function loadFavorites() {
    if (!favoritesGrid) return;
    try {
        favoritesItems = await fetchFavoritesList();
        renderFavorites();
    } catch (err) {
        favoritesGrid.innerHTML = "<p>تعذر تحميل المفضلة من السيرفر.</p>";
    }
}

function renderFavorites() {
    if (!favoritesGrid) return;
    favoritesGrid.innerHTML = "";

    if (!Array.isArray(favoritesItems) || favoritesItems.length === 0) {
        favoritesGrid.innerHTML = "<p>لا توجد عناصر في المفضلة حالياً.</p>";
        return;
    }

    favoritesItems.forEach(function (item) {
        const card = document.createElement("div");
        card.className = "fav-card";
        card.innerHTML = `
            <span class="fav-type"><i class="fa-solid fa-bookmark"></i> ${item.type}</span>
            <h3>${item.title}</h3>
            <div class="fav-actions">
                <a href="${item.link || "home.html"}" class="fav-open-btn"><i class="fa-solid fa-arrow-up-left-from-square"></i> فتح</a>
                <button type="button" class="fav-remove-btn" data-id="${item.id}"><i class="fa-solid fa-trash"></i> إزالة</button>
            </div>
        `;
        favoritesGrid.appendChild(card);
    });

    favoritesGrid.querySelectorAll(".fav-remove-btn").forEach(function (btn) {
        btn.addEventListener("click", async function () {
            const id = btn.getAttribute("data-id");
            const res = await fetch(`/api/favorites/${encodeURIComponent(id)}`, { method: "DELETE" });
            if (res.ok) {
                loadFavorites();
            }
        });
    });
}

async function getSavedFavoritesSet() {
    try {
        const list = await fetchFavoritesList();
        return new Set(list.map(item => `${item.type}::${item.title}`));
    } catch {
        return new Set();
    }
}

function markButtonAsSaved(btn, alreadyExists = false) {
    btn.classList.add("is-saved");
    btn.disabled = true;
    btn.innerHTML = alreadyExists
        ? `<i class="fa-solid fa-bookmark"></i> محفوظ مسبقاً`
        : `<i class="fa-solid fa-bookmark"></i> تم الحفظ`;
}

function injectAutoFavoriteButtons(container = document) {
    const targets = container.querySelectorAll("[data-auto-fav='true']");
    targets.forEach((box) => {
        if (box.querySelector(".fav-add-btn")) return;
        const title = (box.getAttribute("data-fav-title") || box.querySelector("h1, h2, h3, h4")?.textContent || "").trim();
        const type = (box.getAttribute("data-fav-type") || "عنصر").trim();
        const link = (box.getAttribute("data-fav-link") || window.location.pathname.split("/").pop() || "home.html").trim();
        if (!title) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fav-add-btn";
        btn.setAttribute("data-type", type);
        btn.setAttribute("data-title", title);
        btn.setAttribute("data-link", link);
        btn.innerHTML = `<i class="fa-regular fa-bookmark"></i> حفظ في المفضلة`;
        box.appendChild(btn);
    });
}

async function initFavoriteButtons(container = document) {
    injectAutoFavoriteButtons(container);
    const buttons = container.querySelectorAll(".fav-add-btn");
    if (buttons.length === 0) return;

    const savedSet = await getSavedFavoritesSet();

    buttons.forEach((btn) => {
        const title = (btn.getAttribute("data-title") || "").trim();
        const type = (btn.getAttribute("data-type") || "").trim();
        const link = (btn.getAttribute("data-link") || window.location.pathname.split("/").pop() || "home.html").trim();
        const key = `${type}::${title}`;

        if (savedSet.has(key)) {
            markButtonAsSaved(btn, true);
            return;
        }

        const cleanBtn = btn.cloneNode(true);
        btn.replaceWith(cleanBtn);

        cleanBtn.addEventListener("click", async () => {
            if (cleanBtn.disabled || cleanBtn.dataset.saving === "1") return;
            cleanBtn.dataset.saving = "1";
            cleanBtn.disabled = true;

            try {
                const res = await fetch("/api/favorites", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type, title, link })
                });

                if (res.ok) {
                    const data = await res.json();
                    savedSet.add(key);
                    markButtonAsSaved(cleanBtn, Boolean(data.alreadyExists));
                    if (favoritesGrid) {
                        loadFavorites();
                    }
                } else {
                    cleanBtn.disabled = false;
                }
            } catch (err) {
                cleanBtn.disabled = false;
                console.error("خطأ أثناء حفظ العنصر في المفضلة:", err);
            } finally {
                cleanBtn.dataset.saving = "0";
            }
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
    if (favoritesGrid) {
        loadFavorites();
    }
    initFavoriteButtons(document);
});