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

// 3. بيانات سير القديسين (قابلة للزيادة بسهولة)
const saintsData = [
    {
        id: "mina",
        month: "hatour",
        dateLabel: "١٥ هاتور",
        title: "استشهاد القديس العظيم مارمينا العجايبي",
        summary: "شفيع الإسكندرية ومريوط، عُرف بإيمانه الثابت ومعجزاته الكثيرة.",
        fullStory: `
            <p>وُلد القديس مارمينا في مدينة نقيوس بمصر من أبوين مسيحيين تقيين، وتربى على مخافة الله والفضيلة. التحق بالجندية الرومانية نظراً لشجاعته وأمانته، ولكنه عندما اشتد اضطهاد الوثنيين للمسيحيين ترك رتبته العسكرية وتفرغ للعبادة في البرية.</p>
            <p>أعلن إيمانه بالمسيح علانية أمام الولاة، فاحتمل عذابات شديدة بصبر وفرح حتى نال إكليل الشهادة في منتصف شهر هاتور، وأصبح من أشهر القديسين والشفعاء في الكنيسة القبطية.</p>
        `
    },
    {
        id: "anba-antonios",
        month: "toba",
        dateLabel: "٢٢ طوبة",
        title: "نياحة القديس الأنبا أنطونيوس أب الرهبان",
        summary: "مؤسس حياة الرهبنة الشركة والخلوة، ونجم البرية الشرقية.",
        fullStory: `
            <p>نشأ القديس أنطونيوس في صعيد مصر، وبعد أن سمع في الكنيسة قول الرب: "إن أردت أن تكون كاملاً فاذهب وبِع أملاكك وأعطِ الفقراء"، وزع ميراثه وانطلق إلى البرية ليجاهد جهاداً روحياً عميقاً.</p>
            <p>تتلمذ على يديه كثيرون من طالبي حياة الشركة مع الله، فوضع أسس الحياة الرهبانية المنظمة في الكنيسة، وظل منارة روحية تضيء للأجيال حتى تنيح بسلام في الثاني والعشرين من شهر طوبة.</p>
        `
    },
    {
        id: "bishoy",
        month: "amshir",
        dateLabel: "٨ أمشير",
        title: "القديس الأنبا بيشوي الرجل الكامل",
        summary: "حبيب مخلصنا الصالح، عُرف بمحبته الفائقة واحتماله العجيب.",
        fullStory: `
            <p>ترهب القديس الأنبا بيشوي في برية شيهيت (وادي النطرون) وتتلمذ على يد القديس بموا، وتميز بعمق اتضاعه ومحبته لكل نفس مجروحة أو متعبة.</p>
            <p>تروي سيرته مواقف مؤثرة في حمله لشيخ ضعيف لم يعرفه، فظهر له السيد المسيح ومجد احتماله ومحبته، ولا يزال جسده الطاهر محفوظاً بديره العامر في وادي النطرون.</p>
        `
    },
    {
        id: "john-baptist",
        month: "tout",
        dateLabel: "٢ توت",
        title: "استشهاد القديس يوحنا المعمدان",
        summary: "السابق والصابغ والشهيد، صوت صارخ في البرية يهيئ طريق الرب.",
        fullStory: `
            <p>عاش القديس يوحنا المعمدان حياة نسك وزهد في البرية، ودعا الناس إلى التوبة الحقيقية والاستعداد لمجيء المسيح، وكان له شرف تعميد الرب في نهر الأردن.</p>
            <p>وقف بكل شجاعة ينادي بالحق دون مجاملة أو خوف، فاحتمل السجن ثم الاستشهاد من أجل كلمة الحق والبر.</p>
        `
    }
];

const monthFilter = document.getElementById("month-filter");
const saintSearch = document.getElementById("saint-search");
const saintsGrid = document.getElementById("saints-grid");
const storyDate = document.getElementById("story-date");
const storyTitle = document.getElementById("story-title");
const storyBody = document.getElementById("story-body");
const closeStoryBtn = document.getElementById("close-story-btn");

let activeSaintId = saintsData[0].id;

function showStory(saint) {
    activeSaintId = saint.id;
    storyDate.textContent = saint.dateLabel;
    storyTitle.textContent = saint.title;
    storyBody.innerHTML = saint.fullStory;
    renderCards();
}

function renderCards() {
    const selectedMonth = monthFilter.value;
    const query = saintSearch.value.trim().toLowerCase();

    const filtered = saintsData.filter(function (s) {
        const matchMonth = selectedMonth === "all" || s.month === selectedMonth;
        const matchText =
            !query ||
            s.title.toLowerCase().includes(query) ||
            s.summary.toLowerCase().includes(query) ||
            s.dateLabel.includes(query);
        return matchMonth && matchText;
    });

    saintsGrid.innerHTML = "";

    if (filtered.length === 0) {
        saintsGrid.innerHTML = "<p>لا توجد سير مطابقة للبحث أو الشهر المختار.</p>";
        return;
    }

    filtered.forEach(function (saint) {
        const card = document.createElement("div");
        card.className = "saint-card" + (saint.id === activeSaintId ? " active" : "");
        card.innerHTML = `
            <span class="saint-date-tag">${saint.dateLabel}</span>
            <h3>${saint.title}</h3>
            <p>${saint.summary}</p>
            <span class="read-more-hint">اقرأ السيرة كاملة <i class="fa-solid fa-arrow-left"></i></span>
        `;

        card.addEventListener("click", function () {
            showStory(saint);
        });

        saintsGrid.appendChild(card);
    });
}

monthFilter.addEventListener("change", renderCards);
saintSearch.addEventListener("input", renderCards);

closeStoryBtn.addEventListener("click", function () {
    storyDate.textContent = "";
    storyTitle.textContent = "اختر سيرة لقراءتها";
    storyBody.innerHTML = "دوس على أي كارت قديس في الأعلى لعرض سيرته العطرة كاملة.";
    activeSaintId = null;
    renderCards();
});

// التشغيل الأولي
showStory(saintsData[0]);
renderCards();