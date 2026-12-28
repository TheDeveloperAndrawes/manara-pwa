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
    // 1. مخزن الآيات (مصفوفة جواها كائنات)
const verses = [
    {
        text: "«لِأَنَّهُ هَكَذَا أَحَبَّ اللهُ الْعَالَمَ حَتَّى بَذَلَ ابْنَهُ الْوَحِيدَ، لِكَيْ لَا يَهْلِكَ كُلُّ مَنْ يُؤْمِنُ بِهِ، بَلْ تَكُونُ لَهُ الْحَيَاةُ الْأَبَدِيَّةُ»",
        ref: "(إنجيل يوحنا ٣: ١٦)"
    },
    {
        text: "«أَسْتَطِيعُ كُلَّ شَيْءٍ فِي الْمَسِيحِ الَّذِي يُقَوِّينِي»",
        ref: "(فيلبي ٤: ١٣)"
    },
    {
        text: "«اَلرَّبُّ رَاعِيَّ فَلَا يُعْوِزُنِي شَيْءٌ»",
        ref: "(مزمور ٢٣: ١)"
    },
    {
        text: "«تَعَالَوْا إِلَيَّ يَا جَمِيعَ الْمُتْعَبِينَ وَالثَّقِيلِي الْأَحْمَالِ، وَأَنَا أُرِيحُكُمْ»",
        ref: "(إنجيل متى ١١: ٢٨)"
    },
    {
        text: "«لَا تَخَفْ لِأَنِّي مَعَكَ. لَا تَتَلَفَّتْ لِأَنِّي إِلَهُكَ. قَدْ أَيَّدْتُكَ وَأَعَنْتُكَ»",
        ref: "(إشعياء ٤١: ١٠)"
    }
];

// 2. نمسك العناصر من الـ HTML
const verseText = document.getElementById("verse-text");
const verseRef = document.getElementById("verse-ref");
const newVerseBtn = document.getElementById("new-verse-btn");
const copyVerseBtn = document.getElementById("copy-verse-btn");

// 3. دالة (Function) بتختار آية عشوائية وتعرضها
function showRandomVerse() {
    // معادلة بتختار رقم عشوائي من صفر لحد آخر رقم في القائمة
    const randomIndex = Math.floor(Math.random() * verses.length);
    
    // بنجيب الآية اللي عليها الدور ونحطها جوه الصفحة
    verseText.textContent = verses[randomIndex].text;
    verseRef.textContent = verses[randomIndex].ref;
}

// 4. نشغل الدالة أول ما الصفحة تفتح
showRandomVerse();

// 5. لما المستخدم يدوس على زرار "آية أخرى"
newVerseBtn.addEventListener("click", showRandomVerse);

// 6. لما المستخدم يدوس على زرار "نسخ الآية"
copyVerseBtn.addEventListener("click", function() {
    const fullVerse = `${verseText.textContent} ${verseRef.textContent}`;
    navigator.clipboard.writeText(fullVerse);
    alert("تم نسخ الآية بنجاح!");
});

// 7. التحكم في الوضع الفاتح والداكن وحفظه في المتصفح
const darkModeBtn = document.getElementById("dark-mode");
const lightModeBtn = document.getElementById("light-mode");

// دالة لتفعيل الوضع الفاتح
function enableLightMode() {
    document.body.classList.add("light-mode");
    localStorage.setItem("theme", "light"); // نحفظ الاختيار في ذاكرة المتصفح
}

// دالة لتفعيل الوضع الداكن
function enableDarkMode() {
    document.body.classList.remove("light-mode");
    localStorage.setItem("theme", "dark"); // نحفظ الاختيار في ذاكرة المتصفح
}

// أول ما الصفحة تفتح، نشوف المستخدم كان مختار إيه آخر مرة
if (localStorage.getItem("theme") === "light") {
    enableLightMode();
}

// لما يدوس على "الفاتح"
lightModeBtn.addEventListener("click", function(e) {
    e.preventDefault(); // عشان الرابط # ماينطش لأول الصفحة
    enableLightMode();
    dropdownContent.classList.remove("show"); // نقفل القائمة المنسدلة بعد الاختيار
});

// لما يدوس على "الداكن"
darkModeBtn.addEventListener("click", function(e) {
    e.preventDefault();
    enableDarkMode();
    dropdownContent.classList.remove("show");
});
// دالة موحدة لتحديث شكل شريط الصلاة الكاملة في الفاتح والداكن
function syncFullPrayerVisuals(isFullPrayer) {
  const isLight =
    document.body.classList.contains("light-mode") ||
    document.body.classList.contains("light") ||
    document.body.dataset.theme === "light";

  document.body.classList.toggle("full-prayer-mode", Boolean(isFullPrayer));

  // ابحث عن الشريط اللي بيعرض "الصلاة الكاملة" أو "جاري تشغيل"
  const targets = document.querySelectorAll(
    '#now-playing, .now-playing, #audio-status-bar, .audio-status-bar, [id*="now-playing"], [class*="now-playing"], [id*="status"], [class*="status"]'
  );

  targets.forEach((el) => {
    const text = (el.textContent || "").trim();
    const isFullBar =
      Boolean(isFullPrayer) ||
      text.includes("الصلاة الكاملة") ||
      el.dataset.mode === "full";

    if (!isFullBar) {
      el.classList.remove("full-prayer-active");
      el.style.removeProperty("background");
      el.style.removeProperty("background-color");
      el.style.removeProperty("border-color");
      el.style.removeProperty("color");
      return;
    }

    el.classList.add("full-prayer-active");

    if (isLight) {
      el.style.setProperty("background", "#dcfce7", "important");
      el.style.setProperty("border-color", "#15803d", "important");
      el.style.setProperty("color", "#14532d", "important");
    } else {
      el.style.setProperty("background", "rgba(22, 163, 74, 0.24)", "important");
      el.style.setProperty("border-color", "#22c55e", "important");
      el.style.setProperty("color", "#86efac", "important");
    }
  });
}

// اربطها بتغيير النمط (فاتح / داكن) عشان تتحدث فوراً
document.getElementById("light-mode")?.addEventListener("click", () => {
  setTimeout(() => syncFullPrayerVisuals(document.body.classList.contains("full-prayer-mode")), 0);
});

document.getElementById("dark-mode")?.addEventListener("click", () => {
  setTimeout(() => syncFullPrayerVisuals(document.body.classList.contains("full-prayer-mode")), 0);
});

// مزامنة النمط بين الصفحات (زر الرجوع أو تبويب تاني)
function applySavedTheme() {
    document.body.classList.toggle("light-mode", localStorage.getItem("theme") === "light");
}
window.addEventListener("pageshow", applySavedTheme);
window.addEventListener("storage", applySavedTheme);