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

const katamarosData = {
    pauline: {
        title: "البولس",
        ref: "رسالة بولس الرسول إلى أهل رومية (١٢ : ١ - ٢)",
        text: "<p>فأطلب إليكم أيها الإخوة برأفة الله أن تقدموا أجسادكم ذبيحة حية مقدسة مرضية عند الله، عبادتكم العقلية. ولا تشاكلوا هذا الدهر، بل تغيروا عن شكلكم بتجديد أذهانكم.</p>"
    },
    catholic: {
        title: "الكاثوليكون",
        ref: "رسالة يوحنا الرسول الأولى (٤ : ٧ - ٨)",
        text: "<p>أيها الأحباء، لنحب بعضنا بعضاً، لأن المحبة هي من الله، وكل من يحب فقد ولد من الله ويعرف الله. ومن لا يحب لم يعرف الله، لأن الله محبة.</p>"
    },
    acts: {
        title: "الإبركسيس",
        ref: "سفر أعمال الرسل (٢ : ٤٢)",
        text: "<p>وكانوا يواظبون على تعليم الرسل والشركة، وكسر الخبز والصلوات.</p>"
    },
    gospel: {
        title: "المزمور والإنجيل",
        ref: "إنجيل متى (١١ : ٢٨ - ٢٩)",
        text: "<p>تعالوا إليّ يا جميع المتعبين والثقيلي الأحمال وأنا أريحكم. احملوا نيري عليكم وتعلموا مني، لأني وديع ومتواضع القلب، فتجدوا راحة لنفوسكم.</p>"
    }
};

const tabs = document.querySelectorAll(".reading-tab");
const readingTitle = document.getElementById("reading-title");
const readingRef = document.getElementById("reading-ref");
const readingText = document.getElementById("reading-text");

function loadReading(key) {
    readingTitle.textContent = katamarosData[key].title;
    readingRef.textContent = katamarosData[key].ref;
    readingText.innerHTML = katamarosData[key].text;
}

tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        loadReading(tab.getAttribute("data-reading"));
    });
});

loadReading("pauline");