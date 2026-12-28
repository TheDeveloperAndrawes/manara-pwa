document.addEventListener("DOMContentLoaded", () => {
  const sectionsMenu = document.getElementById("sectionsMenu");
  const readerView = document.getElementById("readerView");
  const currentSectionTitle = document.getElementById("currentSectionTitle");
  const prayerBannerTitle = document.getElementById("prayerBannerTitle");

  const partDropdown = document.getElementById("partDropdown");
  const partTrigger = document.getElementById("partTrigger");
  const partTriggerLabel = document.getElementById("partTriggerLabel");
  const partMenu = document.getElementById("partMenu");

  const toggleFullPrayerBtn = document.getElementById("toggleFullPrayerBtn");
  const singlePartPager = document.getElementById("singlePartPager");
  const prevPartBtn = document.getElementById("prevPartBtn");
  const nextPartBtn = document.getElementById("nextPartBtn");

  const contentContainer = document.getElementById("kholagyContent");
  const searchInput = document.getElementById("searchInput");
  const backToMenuBtn = document.getElementById("backToMenuBtn");
  const prevSectionBtn = document.getElementById("prevSectionBtn");
  const nextSectionBtn = document.getElementById("nextSectionBtn");

  const sectionKeys = Object.keys(KHOLAGY_DATA);
  let currentKey = null;
  let activePartId = null;
  let showFullPrayer = false; // الافتراضي: عرض جزء واحد فقط
  let searchQuery = "";
  let fontSize = 1.2;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightRolesAndMards(text) {
    if (!text) return "";

    const mardPattern =
      /(مرد الإنجيل|مرد الإبركسيس|مرد المزمور|مرد[^\n:：]*[:：]?|قانون الإيمان|الختام|أوشية[^\n:：]*[:：]?|قسمة[^\n:：]*[:：]?)/g;
    let formatted = text.replace(mardPattern, `<span class="mard-tag">$1</span>`);

    const speakerPattern =
      /(^|[\n])(يقول الكاهن(?:\s+وهو يفتح ستر الهيكل)?|يقول الشماس|يقول الشعب|يكمل الشماس[^\n:：]*|وفي حضور[^\n:：]*|يرشم الكاهن[^\n:：]*|ثم يلتفت الكاهن[^\n:：]*|ثم يرشُم[^\n:：]*|ثم يكمل الكاهن[^\n:：]*)/g;
    formatted = formatted.replace(
      speakerPattern,
      (_, prefix, tag) => `${prefix}<span class="speaker-tag">${tag}</span>`
    );

    return formatted;
  }

  function formatLine(text, query) {
    if (!text) return "";
    let html = highlightRolesAndMards(text);
    html = html.replace(/\n/g, "<br>");
    if (query) {
      const escaped = escapeRegex(query);
      html = html.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
    }
    return html;
  }

  partTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    partDropdown.classList.toggle("open");
  });

  document.addEventListener("click", () => {
    partDropdown.classList.remove("open");
  });

  function syncPartDropdown(items) {
    if (!items.length) {
      partTriggerLabel.textContent = "لا توجد أجزاء متاحة";
      partMenu.innerHTML = `<div class="dropdown-option" style="opacity:0.6;cursor:default">لا توجد أجزاء</div>`;
      return;
    }

    if (!activePartId || !items.some((s) => s.id === activePartId)) {
      activePartId = items[0].id;
    }

    const currentItem = items.find((s) => s.id === activePartId) || items[0];
    partTriggerLabel.textContent = currentItem.title;

    partMenu.innerHTML = items
      .map(
        (sec) => `
          <button type="button" class="dropdown-option ${sec.id === activePartId ? "selected" : ""}" data-id="${sec.id}">
            ${sec.title}
          </button>
        `
      )
      .join("");

    partMenu.querySelectorAll(".dropdown-option").forEach((opt) => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        partDropdown.classList.remove("open");
        selectPart(opt.dataset.id);
      });
    });
  }

  function selectPart(partId) {
    activePartId = partId;
    renderReader();

    if (showFullPrayer) {
      const el = document.getElementById(`prayer-${partId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function updateFullModeButton() {
    toggleFullPrayerBtn.classList.toggle("active-mode", showFullPrayer);
    toggleFullPrayerBtn.textContent = showFullPrayer ? "عرض جزء واحد" : "عرض الصلاة كاملة";
    singlePartPager.style.display = showFullPrayer ? "none" : "flex";
  }

  function updatePartPager(items) {
    if (showFullPrayer || items.length <= 1) {
      prevPartBtn.disabled = true;
      nextPartBtn.disabled = true;
      prevPartBtn.style.opacity = "0.4";
      nextPartBtn.style.opacity = "0.4";
      return;
    }

    const idx = items.findIndex((s) => s.id === activePartId);
    prevPartBtn.disabled = idx <= 0;
    nextPartBtn.disabled = idx === -1 || idx >= items.length - 1;
    prevPartBtn.style.opacity = prevPartBtn.disabled ? "0.4" : "1";
    nextPartBtn.style.opacity = nextPartBtn.disabled ? "0.4" : "1";
  }

  function renderMenu() {
    sectionsMenu.innerHTML = sectionKeys
      .map((key) => {
        const item = KHOLAGY_DATA[key];
        return `
          <div class="menu-card" data-key="${key}">
            <div class="menu-card-title">${item.title}</div>
            <div class="menu-card-sub">${item.subtitle}</div>
          </div>
        `;
      })
      .join("");

    sectionsMenu.querySelectorAll(".menu-card").forEach((card) => {
      card.addEventListener("click", () => openSection(card.dataset.key));
    });
  }

  function openSection(key) {
    if (!KHOLAGY_DATA[key]) return;
    currentKey = key;
    searchQuery = "";
    searchInput.value = "";
    showFullPrayer = false;
    updateFullModeButton();

    const sectionTitle = KHOLAGY_DATA[key].title;
    currentSectionTitle.textContent = sectionTitle;
    prayerBannerTitle.textContent = sectionTitle;
    activePartId = KHOLAGY_DATA[key].sections[0]?.id || null;

    sectionsMenu.style.display = "none";
    readerView.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    updateSectionPagerButtons();
    renderReader();
  }

  function closeSection() {
    currentKey = null;
    activePartId = null;
    showFullPrayer = false;
    partDropdown.classList.remove("open");
    readerView.classList.remove("active");
    sectionsMenu.style.display = "";
  }

  function updateSectionPagerButtons() {
    const idx = sectionKeys.indexOf(currentKey);
    prevSectionBtn.disabled = idx <= 0;
    nextSectionBtn.disabled = idx === -1 || idx >= sectionKeys.length - 1;
    prevSectionBtn.style.opacity = prevSectionBtn.disabled ? "0.4" : "1";
    nextSectionBtn.style.opacity = nextSectionBtn.disabled ? "0.4" : "1";
  }

  function renderBlockLines(sec, query) {
    const arLines = (sec.ar || "").split(/\n+/);
    const copticLines = (sec.copticAr || "").split(/\n+/);
    const hasCoptic = Boolean(sec.copticAr && sec.copticAr.trim());

    if (!hasCoptic) {
      return arLines
        .filter((l) => l.trim())
        .map(
          (line) => `
            <div class="line-pair single-col">
              <div class="side-ar">${formatLine(line, query)}</div>
            </div>
          `
        )
        .join("");
    }

    const total = Math.max(arLines.length, copticLines.length);
    let rows = "";
    for (let i = 0; i < total; i++) {
      const arLine = arLines[i] || "";
      const copLine = copticLines[i] || "";
      if (!arLine.trim() && !copLine.trim()) continue;

      rows += `
        <div class="line-pair">
          <div class="side-ar">${formatLine(arLine, query)}</div>
          <div class="side-coptic-ar">${formatLine(copLine, query)}</div>
        </div>
      `;
    }
    return rows;
  }

  function renderReader() {
    const data = KHOLAGY_DATA[currentKey];
    if (!data) return;

    const query = searchQuery.trim();
    const filtered = data.sections.filter((sec) => {
      if (!query) return true;
      return (
        (sec.title || "").includes(query) ||
        (sec.ar || "").includes(query) ||
        (sec.copticAr || "").includes(query)
      );
    });

    syncPartDropdown(filtered);
    updatePartPager(filtered);

    if (filtered.length === 0) {
      contentContainer.innerHTML = `<div class="prayer-block" style="text-align:center;color:var(--text-muted)">لا توجد نتائج مطابقة للبحث.</div>`;
      return;
    }

    const itemsToRender = showFullPrayer
      ? filtered
      : filtered.filter((sec) => sec.id === activePartId);

    const visibleList = itemsToRender.length ? itemsToRender : [filtered[0]];

    contentContainer.innerHTML = visibleList
      .map((sec) => {
        const indexInFiltered = filtered.findIndex((s) => s.id === sec.id) + 1;
        return `
          <article class="prayer-block" id="prayer-${sec.id}">
            <div class="prayer-header">
              <div>
                <h2 class="prayer-title">${formatLine(sec.title, query)}</h2>
                <span class="part-counter">${indexInFiltered} / ${filtered.length}</span>
              </div>
              ${sec.role ? `<span class="prayer-role">${sec.role}</span>` : ""}
            </div>
            ${renderBlockLines(sec, query)}
          </article>
        `;
      })
      .join("");
  }

  toggleFullPrayerBtn.addEventListener("click", () => {
    showFullPrayer = !showFullPrayer;
    updateFullModeButton();
    renderReader();
  });

  prevPartBtn.addEventListener("click", () => {
    const data = KHOLAGY_DATA[currentKey];
    if (!data) return;
    const idx = data.sections.findIndex((s) => s.id === activePartId);
    if (idx > 0) selectPart(data.sections[idx - 1].id);
  });

  nextPartBtn.addEventListener("click", () => {
    const data = KHOLAGY_DATA[currentKey];
    if (!data) return;
    const idx = data.sections.findIndex((s) => s.id === activePartId);
    if (idx >= 0 && idx < data.sections.length - 1) selectPart(data.sections[idx + 1].id);
  });

  backToMenuBtn.addEventListener("click", closeSection);

  prevSectionBtn.addEventListener("click", () => {
    const idx = sectionKeys.indexOf(currentKey);
    if (idx > 0) openSection(sectionKeys[idx - 1]);
  });

  nextSectionBtn.addEventListener("click", () => {
    const idx = sectionKeys.indexOf(currentKey);
    if (idx >= 0 && idx < sectionKeys.length - 1) openSection(sectionKeys[idx + 1]);
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (searchQuery.trim()) {
      showFullPrayer = true;
      updateFullModeButton();
    }
    renderReader();
  });

  document.getElementById("fontInc").addEventListener("click", () => {
    fontSize = Math.min(2.0, +(fontSize + 0.1).toFixed(2));
    document.documentElement.style.setProperty("--reader-font-size", `${fontSize}rem`);
  });

  document.getElementById("fontDec").addEventListener("click", () => {
    fontSize = Math.max(0.9, +(fontSize - 0.1).toFixed(2));
    document.documentElement.style.setProperty("--reader-font-size", `${fontSize}rem`);
  });

  renderMenu();
});