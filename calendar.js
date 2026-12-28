const calendarContainer =
    document.getElementById("calendar-grid") ||
    document.getElementById("events-grid") ||
    document.querySelector(".events-grid");
const monthFilter =
    document.getElementById("month-filter") ||
    document.getElementById("coptic-month-select");
const searchInput = document.getElementById("calendar-search");

let allEvents = [];
let currentMonth = "all";
let currentSearch = "";

async function loadCalendarEvents(month = "all") {
    if (!calendarContainer) return;

    currentMonth = month || "all";
    calendarContainer.innerHTML = "<p>جاري تحميل المناسبات الكنسية...</p>";

    try {
        const query = currentMonth !== "all"
            ? `?month=${encodeURIComponent(currentMonth)}`
            : "";
        const res = await fetch(`/api/calendar${query}`);

        if (!res.ok) {
            throw new Error("فشل في جلب البيانات من السيرفر");
        }

        allEvents = await res.json();
        applyFiltersAndRender();
    } catch (err) {
        calendarContainer.innerHTML = "<p>تعذر تحميل التقويم الكنسي من السيرفر حالياً.</p>";
    }
}

function applyFiltersAndRender() {
    const term = currentSearch.trim().toLowerCase();

    const filtered = allEvents.filter(function (ev) {
        if (!term) return true;
        const title = (ev.title || "").toLowerCase();
        const desc = (ev.desc || "").toLowerCase();
        const date = (ev.date || "").toLowerCase();
        return title.includes(term) || desc.includes(term) || date.includes(term);
    });

    renderCalendarEvents(filtered);
}

function renderCalendarEvents(events) {
    calendarContainer.innerHTML = "";

    if (!events || events.length === 0) {
        calendarContainer.innerHTML = "<p>لا توجد مناسبات مطابقة للبحث أو الشهر المختار.</p>";
        return;
    }

    events.forEach(function (ev) {
        const card = document.createElement("div");
        card.className = "event-card";
        card.innerHTML = `
            <span class="event-date"><i class="fa-solid fa-calendar-day"></i> ${ev.date}</span>
            <h3>${ev.title}</h3>
            <p>${ev.desc}</p>
            <div class="event-actions">
                <button type="button" class="fav-add-btn" data-title="${ev.title}" data-type="التقويم الكنسي" data-link="calendar.html">
                    <i class="fa-regular fa-bookmark"></i> حفظ في المفضلة
                </button>
            </div>
        `;
        calendarContainer.appendChild(card);
    });

    if (typeof initFavoriteButtons === "function") {
        initFavoriteButtons(calendarContainer);
    } else {
        bindFavoriteButtons();
    }
}

function bindFavoriteButtons() {
    document.querySelectorAll(".fav-add-btn").forEach(function (btn) {
        btn.addEventListener("click", async function () {
            if (btn.disabled) return;
            btn.disabled = true;

            const title = btn.getAttribute("data-title");
            const type = btn.getAttribute("data-type");
            const link = btn.getAttribute("data-link") || "calendar.html";

            try {
                const res = await fetch("/api/favorites", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type, title, link })
                });

                if (res.ok) {
                    const data = await res.json();
                    btn.innerHTML = data.alreadyExists
                        ? `<i class="fa-solid fa-bookmark"></i> محفوظ مسبقاً`
                        : `<i class="fa-solid fa-bookmark"></i> تمت الإضافة`;
                } else {
                    btn.disabled = false;
                }
            } catch (err) {
                btn.disabled = false;
                console.error("خطأ أثناء الإضافة للمفضلة:", err);
            }
        }, { once: true });
    });
}

function setActiveMonthButton(month) {
    document.querySelectorAll("[data-month]").forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-month") === month);
    });
}

if (monthFilter) {
    monthFilter.addEventListener("change", function () {
        setActiveMonthButton(monthFilter.value);
        loadCalendarEvents(monthFilter.value);
    });
}

document.querySelectorAll("[data-month]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
        e.preventDefault();
        const selectedMonth = btn.getAttribute("data-month");
        if (monthFilter) monthFilter.value = selectedMonth;
        setActiveMonthButton(selectedMonth);
        loadCalendarEvents(selectedMonth);
    });
});

if (searchInput) {
    searchInput.addEventListener("input", function () {
        currentSearch = searchInput.value;
        applyFiltersAndRender();
    });
}

setActiveMonthButton("all");
loadCalendarEvents("all");