(() => {
  const els = {
    score: document.getElementById("scoreVal"),
    best: document.getElementById("bestVal"),
    progress: document.getElementById("progressVal"),
    streak: document.getElementById("streakVal"),
    bankBadge: document.getElementById("bankCountBadge"),
    groupBadge: document.getElementById("groupBadge"),
    mode: document.getElementById("modeSelect"),
    group: document.getElementById("groupSelect"),
    startWho: document.getElementById("startBtn"),
    startMcq: document.getElementById("mcqStartBtn"),
    meta: document.getElementById("metaTag"),
    title: document.getElementById("promptTitle"),
    body: document.getElementById("stageBody"),
    feedback: document.getElementById("feedbackBox"),
    hint: document.getElementById("hintBtn"),
    next: document.getElementById("nextBtn"),
    themeToggle: document.getElementById("themeToggleBtn")
  };

  if (els.themeToggle) {
    els.themeToggle.textContent = "الوضع";
    els.themeToggle.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
        localStorage.setItem("agpeya_theme", next);
      } catch (_) {}
    });
  }

  const db = window.CHARACTER_QUESTIONS_DB;
  if (!db || !Array.isArray(db.characters) || !db.characters.length) {
    if (els.bankBadge) els.bankBadge.textContent = "خطأ تحميل";
    if (els.title) els.title.textContent = "تعذر تحميل data/christian-games-characters.js";
    return;
  }

  const totalQuestions = db.characters.reduce((sum, c) => sum + (c.questions?.length || 0), 0);
  if (els.bankBadge) {
    els.bankBadge.textContent = `${db.characters.length} شخصية • ${totalQuestions} سؤال`;
  }

  const GROUP_LABELS = {
    all: "كل الأقسام",
    "old-testament": "العهد القديم",
    "new-testament": "العهد الجديد",
    saints: "القديسون"
  };

  const bestKey = db.meta?.storageBestKey || "manara_games_best_score_v1";
  let bestScore = Number(localStorage.getItem(bestKey) || 0);
  let deck = [];
  let index = 0;
  let score = 0;
  let streak = 0;
  let hintStep = 0;
  let answered = false;

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  function updateHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(bestScore);
    els.streak.textContent = String(streak);
    els.progress.textContent = deck.length ? `${Math.min(index + 1, deck.length)}/${deck.length}` : "0/0";
  }

  function addPoints(pts) {
    score += pts;
    streak += 1;
    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(bestKey, String(bestScore)); } catch (_) {}
    }
    updateHud();
  }

  function buildDeck(mode) {
    const groupVal = els.group.value;
    const pool = db.characters.filter((c) => groupVal === "all" || c.group === groupVal);
    const source = pool.length ? pool : db.characters;

    if (mode === "who") {
      return shuffle(source).slice(0, 10).map((char) => ({ kind: "who", char }));
    }

    const mcq = [];
    source.forEach((char) => {
      (char.questions || []).forEach((q) => mcq.push({ kind: "mcq", char, q }));
    });
    return mcq.length
      ? shuffle(mcq).slice(0, 10)
      : shuffle(source).slice(0, 10).map((char) => ({ kind: "who", char }));
  }

  function renderItem() {
    answered = false;
    hintStep = 0;
    els.feedback.textContent = "";
    els.next.hidden = true;
    els.body.innerHTML = "";

    const item = deck[index];
    if (!item) {
      els.groupBadge.textContent = "انتهت الجولة";
      els.meta.textContent = "";
      els.title.textContent = `أحسنت! مجموع نقاطك: ${score}`;
      els.hint.hidden = true;
      return;
    }

    updateHud();
    els.groupBadge.textContent = GROUP_LABELS[item.char.group] || "شخصية";
    els.meta.textContent = `المرجع: ${item.char.ref || "—"}`;

    if (item.kind === "mcq") {
      els.hint.hidden = true;
      els.title.textContent = item.q.q;
      const grid = document.createElement("div");
      grid.className = "options-grid";

      item.q.options.forEach((opt, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const ok = i === item.q.answer;
          btn.classList.add(ok ? "is-correct" : "is-wrong");
          if (ok) {
            addPoints(100);
            els.feedback.textContent = `إجابة صحيحة! (+100 نقطة) — ${item.q.note || item.char.ref}`;
          } else {
            streak = 0;
            updateHud();
            grid.children[item.q.answer]?.classList.add("is-correct");
            els.feedback.textContent = `الإجابة الصحيحة: ${item.q.options[item.q.answer]} — ${item.q.note || item.char.ref}`;
          }
          els.next.hidden = false;
        });
        grid.appendChild(btn);
      });
      els.body.appendChild(grid);
      return;
    }

    els.title.textContent = "خمن الشخصية من التلميحات:";
    els.hint.hidden = false;

    const list = document.createElement("ul");
    list.className = "clues-list";
    const clues = item.char.clues || [];
    if (clues.length) {
      const li = document.createElement("li");
      li.textContent = clues[0];
      list.appendChild(li);
      hintStep = 1;
    }
    if (hintStep >= clues.length) els.hint.hidden = true;
    els.body.appendChild(list);

    const distractors = shuffle(db.characters.filter((c) => c.id !== item.char.id))
      .slice(0, 3)
      .map((c) => c.name);
    const choices = shuffle([item.char.name, ...distractors]);

    const grid = document.createElement("div");
    grid.className = "options-grid";
    choices.forEach((name) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.textContent = name;
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        els.hint.hidden = true;
        const ok = name === item.char.name;
        btn.classList.add(ok ? "is-correct" : "is-wrong");
        if (ok) {
          const pts = Math.max(50, 130 - (hintStep - 1) * 25);
          addPoints(pts);
          els.feedback.textContent = `ممتاز! الشخصية هي ${item.char.name} (+${pts} نقطة).`;
        } else {
          streak = 0;
          updateHud();
          els.feedback.textContent = `الشخصية هي: ${item.char.name} (${item.char.ref || "—"}).`;
        }
        els.next.hidden = false;
      });
      grid.appendChild(btn);
    });
    els.body.appendChild(grid);
  }

  function startGame(mode) {
    if (els.mode) els.mode.value = mode;
    deck = buildDeck(mode);
    index = 0;
    score = 0;
    streak = 0;
    renderItem();
  }

  els.hint?.addEventListener("click", () => {
    const item = deck[index];
    if (!item || item.kind !== "who" || answered) return;
    const ul = els.body.querySelector("ul");
    const clues = item.char.clues || [];
    if (ul && hintStep < clues.length) {
      const li = document.createElement("li");
      li.textContent = clues[hintStep];
      ul.appendChild(li);
      hintStep++;
    }
    if (hintStep >= clues.length) els.hint.hidden = true;
  });

  els.next?.addEventListener("click", () => {
    index++;
    renderItem();
  });

  els.startWho?.addEventListener("click", () => startGame("who"));
  els.startMcq?.addEventListener("click", () => startGame("mcq"));

  updateHud();
})();
document.getElementById("logoutLink")?.addEventListener("click", () => {
  try {
    localStorage.removeItem("manara_user");
    localStorage.removeItem("currentUser");
  } catch (_) {}
});