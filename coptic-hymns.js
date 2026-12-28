// 1. القائمة المنسدلة
const dropBtn = document.querySelector(".dropbtn");
const dropdownContent = document.querySelector(".dropdown-content");

dropBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    dropdownContent.classList.toggle("show");
});

window.addEventListener("click", function () {
    if (dropdownContent.classList.contains("show")) {
        dropdownContent.classList.remove("show");
    }
});

// 2. الوضع الفاتح والداكن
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

lightModeBtn.addEventListener("click", function (e) {
    e.preventDefault();
    enableLightMode();
    dropdownContent.classList.remove("show");
});

darkModeBtn.addEventListener("click", function (e) {
    e.preventDefault();
    enableDarkMode();
    dropdownContent.classList.remove("show");
});

// 3. بيانات الألحان القبطية (يمكنك وضع رابط أو ملف صوتي في حقل audio)
const copticHymnsData = [
    {
        id: "agios",
        rite: "سنوي / قداس",
        title: "أجيوس أوثيئوس (قدوس الله)",
        audio: "",
        lines: [
            {
                coptic: "Agioc `Otheoc: Agioc `icxyroc: Agioc `athanatoc.",
                meaning: "قدوس الله، قدوس القوي، قدوس الذي لا يموت."
            },
            {
                coptic: "`O `etaf`oci `emof `e`p`ctavro`c: nai nan.",
                meaning: "الذي صُلب عنا، ارحمنا."
            }
        ]
    },
    {
        id: "evlogimenos",
        rite: "فرايحي / أعياد",
        title: "إفلوجمينوس (مبارك الآتي باسم الرب)",
        audio: "",
        lines: [
            {
                coptic: "`Evlogimenoc `et`nhov `en ``fran `m`P`oo`c.",
                meaning: "مبارك الآتي باسم الرب."
            },
            {
                coptic: "`Smari`ovt `e`rok `en `p`hi `m`P`oo`c.",
                meaning: "نباركك في اسم الرب."
            }
        ]
    }
];

const copticGrid = document.getElementById("coptic-grid");
const copticRite = document.getElementById("coptic-rite");
const copticTitle = document.getElementById("coptic-title");
const copticAudio = document.getElementById("coptic-audio");
const copticTexts = document.getElementById("coptic-texts");

let selectedCopticId = copticHymnsData[0].id;

function loadCopticHymn(hymn) {
    selectedCopticId = hymn.id;
    copticRite.textContent = hymn.rite;
    copticTitle.textContent = hymn.title;

    if (hymn.audio) {
        copticAudio.src = hymn.audio;
    } else {
        copticAudio.removeAttribute("src");
        copticAudio.load();
    }

    copticTexts.innerHTML = hymn.lines
        .map(function (line) {
            return `
                <div class="coptic-line">
                    <div class="coptic-pronunciation">${line.coptic}</div>
                    <div class="coptic-meaning">${line.meaning}</div>
                </div>
            `;
        })
        .join("");

    renderCopticGrid();
}

function renderCopticGrid() {
    copticGrid.innerHTML = "";
    copticHymnsData.forEach(function (hymn) {
        const card = document.createElement("div");
        card.className = "coptic-card" + (hymn.id === selectedCopticId ? " active" : "");
        card.innerHTML = `<small>${hymn.rite}</small><h3>${hymn.title}</h3>`;
        card.addEventListener("click", function () {
            loadCopticHymn(hymn);
        });
        copticGrid.appendChild(card);
    });
}

loadCopticHymn(copticHymnsData[0]);