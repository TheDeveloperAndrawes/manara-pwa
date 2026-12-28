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

// 3. بيانات الأسفار والإصحاحات (قابلة للتوسعة بسهولة)
const bibleData = {
    genesis: {
        name: "سفر التكوين",
        chapters: {
            "1": [
                { num: "١", text: "في البدء خلق الله السماوات والأرض." },
                { num: "٢", text: "وكانت الأرض خربة وخالية، وعلى وجه الغمر ظلمة، وروح الله يرف على وجه المياه." },
                { num: "٣", text: "وقال الله: ليكن نور، فكان نور." },
                { num: "٤", text: "ورأى الله النور أنه حسن. وفصل الله بين النور والظلمة." }
            ],
            "2": [
                { num: "١", text: "فأكملت السماوات والأرض وكل جندها." },
                { num: "٢", text: "وفرغ الله في اليوم السابع من عمله الذي عمل، فاستراح في اليوم السابع من جميع عمله الذي عمل." },
                { num: "٣", text: "وبارك الله اليوم السابع وقدسه، لأنه فيه استراح من جميع عمله الذي كان الله قد عمل خالقاً." }
            ]
        }
    },
    john: {
        name: "إنجيل يوحنا",
        chapters: {
            "1": [
                { num: "١", text: "في البدء كان الكلمة، والكلمة كان عند الله، وكان الكلمة الله." },
                { num: "٢", text: "هذا كان في البدء عند الله." },
                { num: "٣", text: "كل شيء به كان، وبغيره لم يكن شيء مما كان." },
                { num: "٤", text: "فيه كانت الحياة، والحياة كانت نور الناس." }
            ],
            "3": [
                { num: "١٦", text: "لأنه هكذا أحب الله العالم حتى بذل ابنه الوحيد، لكي لا يهلك كل من يؤمن به، بل تكون له الحياة الأبدية." }
            ]
        }
    },
    psalms: {
        name: "سفر المزامير",
        chapters: {
            "23": [
                { num: "١", text: "الرب راعي فلا يعوزني شيء." },
                { num: "٢", text: "في مراع خضر يربضني. إلى مياه الراحة يوردني." },
                { num: "٣", text: "يرد نفسي. يهديني إلى سبل البر من أجل اسمه." },
                { num: "٤", text: "أيضاً إذا سرت في وادي ظل الموت لا أخاف شراً لأنك أنت معي." }
            ]
        }
    }
};

const bookSelect = document.getElementById("book-select");
const chapterSelect = document.getElementById("chapter-select");
const verseSearch = document.getElementById("verse-search");
const chapterHeading = document.getElementById("chapter-heading");
const versesList = document.getElementById("verses-list");
const copyBtn = document.getElementById("copy-chapter-btn");

// تحديث قائمة الإصحاحات حسب السفر المختار
function populateChapters() {
    const bookKey = bookSelect.value;
    const chaptersObj = bibleData[bookKey].chapters;
    chapterSelect.innerHTML = "";

    Object.keys(chaptersObj).forEach(function (chKey) {
        const option = document.createElement("option");
        option.value = chKey;
        option.textContent = "الإصحاح " + chKey;
        chapterSelect.appendChild(option);
    });
}

// عرض الآيات مع دعم البحث الفوري
function renderVerses() {
    const bookKey = bookSelect.value;
    const chKey = chapterSelect.value;
    const query = verseSearch.value.trim();

    const bookName = bibleData[bookKey].name;
    const verses = bibleData[bookKey].chapters[chKey] || [];

    chapterHeading.textContent = bookName + " - الإصحاح " + chKey;
    versesList.innerHTML = "";

    const filtered = query
        ? verses.filter(v => v.text.includes(query))
        : verses;

    if (filtered.length === 0) {
        versesList.innerHTML = "<p>لا توجد آيات مطابقة لبحثك.</p>";
        return;
    }

    filtered.forEach(function (v) {
        const div = document.createElement("div");
        div.className = "verse-row";
        div.innerHTML = `<span class="verse-num">[${v.num}]</span> ${v.text}`;
        versesList.appendChild(div);
    });
}

bookSelect.addEventListener("change", function () {
    populateChapters();
    renderVerses();
});

chapterSelect.addEventListener("change", renderVerses);
verseSearch.addEventListener("input", renderVerses);

copyBtn.addEventListener("click", function () {
    const textToCopy = chapterHeading.textContent + "\n\n" + versesList.innerText;
    navigator.clipboard.writeText(textToCopy).then(function () {
        const oldText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> تم النسخ';
        setTimeout(() => (copyBtn.innerHTML = oldText), 1500);
    });
});

// التشغيل الأولي
populateChapters();
renderVerses();