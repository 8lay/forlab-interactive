  /* ------------------------------------------------------------------ viral study studio (all lectures)
     Engine-wide interactive layer built 100% from each lecture's official content (zero invented facts):
       1. Active Recall ("Blur & Tap") mode  blur bold key terms across the lecture; tap any pill to snap-reveal
       2. Speed Flashcards 3D Flip Studio    spaced-repetition 3D deck extracted from this lecture's tables, reveals, cards & quiz
       3. Live Practice Streak & Celebration combo badge on consecutive right answers + lightweight confetti burst */

  var streakCount = 0;
  function hitStreak(ok) {
    if (!ok) { streakCount = 0; return; }
    streakCount++;
    if ((streakCount === 3 || streakCount === 5 || streakCount === 8) && window.ForlabXP) {
      var d = new Date();
      var dk = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      window.ForlabXP.earn("streak:" + XC + ":" + dk + ":" + streakCount, 5 * Math.ceil(streakCount / 2), streakCount + "-answer streak");
    }
  }

  function burstConfetti() { /* intentionally quiet: no distracting confetti burst */ }
  window.ForlabCelebrate = burstConfetti;

  /* ---- 1. Active Recall ("Blur & Tap") Mode */
  function toggleRecall(on) {
    document.body.classList.toggle("recall-mode", on);
    var rb = document.getElementById("recallBtn");
    if (rb) { rb.setAttribute("aria-pressed", String(on)); rb.classList.toggle("on", on); }
    var sw = document.getElementById("recallSw");
    if (sw) sw.checked = on;
    if (!on) {
      each(document.querySelectorAll(".rc-open"), function (x) { x.classList.remove("rc-open"); });
    }
  }
  function wireRecall() {
    var mainEl = document.getElementById("main");
    if (!mainEl) return;
    mainEl.addEventListener("click", function (e) {
      if (!document.body.classList.contains("recall-mode")) return;
      var term = e.target.closest && e.target.closest(".scene b, .scene .mono, .scene code");
      if (!term || term.closest("button, a, .sec-end, .fc-sym, .fc-sim, .ps-lab, .tea-lab, .pick-item, .tt-term, .surgery, .sorter")) return;
      e.preventDefault();
      e.stopPropagation();
      term.classList.toggle("rc-open");
    }, true);
  }

  /* ---- 2. Speed Flashcards 3D Flip Deck Studio (built strictly from official lecture content) */
  function stripHtml(s) {
    var d = document.createElement("div");
    d.innerHTML = String(s || "");
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  }
  function buildDeckCards() {
    var cards = [], seen = {};
    function pushCard(front, back, tag) {
      var fk = stripHtml(front).toLowerCase(), bk = stripHtml(back).toLowerCase();
      if (!fk || !bk || fk.length > 180 || bk.length > 360 || seen[fk]) return;
      seen[fk] = true;
      cards.push({ front: front, back: back, tag: tag || "Concept" });
    }
    (L.scenes || []).forEach(function (sc) {
      (sc.blocks || []).forEach(function (b) {
        if (b.t === "glossary" && Array.isArray(b.items)) {
          b.items.forEach(function (it) { if (it.term && it.def) pushCard(esc(it.term), it.def, "Term"); });
        } else if (b.t === "symbols" && Array.isArray(b.items)) {
          b.items.forEach(function (it) {
            if (it.name && it.def) pushCard(esc(it.name) + (it.shape ? "<small>" + esc(it.shape) + "</small>" : ""), it.def + (it.ex ? "<br><small>" + it.ex + "</small>" : ""), "Symbol");
          });
        } else if (b.t === "table" && Array.isArray(b.rows) && b.head && b.head.length >= 2 && b.head.length <= 3) {
          b.rows.forEach(function (r) {
            if (r[0] && r[1] && stripHtml(r[0]).length <= 55) pushCard(r[0], r[1] + (r[2] ? "<br><small>" + r[2] + "</small>" : ""), sc.nav || "Table");
          });
        } else if (b.t === "cards" && Array.isArray(b.items)) {
          /* class tasks (the exit question, after-class work, anything with blanks to fill) are not facts to recall */
          b.items.forEach(function (it) {
            if (!it.title || !it.html || stripHtml(it.html).length < 16) return;
            if (/^(exit question|after class)$/i.test(stripHtml(it.title)) || /_{3,}/.test(it.html)) return;
            pushCard(it.title, it.html, sc.nav || "Key idea");
          });
        } else if (b.t === "reveal" && Array.isArray(b.items)) {
          b.items.forEach(function (it) { if (it.q && it.a) pushCard(it.q, it.a, "Check"); });
        }
      });
    });
    if (cards.length < 8 && Array.isArray(L.quiz)) {
      L.quiz.forEach(function (q) {
        if (q.q && Array.isArray(q.options) && q.options[q.answer]) {
          pushCard(q.q, "<b>" + q.options[q.answer] + "</b>" + (q.why ? "<br><small>" + q.why + "</small>" : ""), "Quiz prep");
        }
      });
    }
    return cards.slice(0, 18);
  }

  function openFlashcards() {
    var all = buildDeckCards();
    if (!all.length) return;
    var old = document.getElementById("flDeckPop");
    if (old) old.remove();

    var queue = shuffle(all.slice()), mastered = 0, flipped = false, dealt = false;
    var pop = h("div", "fc-deck-pop");
    pop.id = "flDeckPop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "true");
    pop.setAttribute("aria-label", "Speed Flashcards for Lecture " + L.code);

    var modal = h("div", "fc-deck-card");
    modal.innerHTML =
      "<div class='fc-dk-head'>" +
        "<div><span class='fc-dk-k'>Speed Flashcards · Lecture " + esc(L.code) + "</span><h3>" + esc(L.short) + "</h3></div>" +
        "<button type='button' class='fc-dk-x' aria-label='Close flashcards'>×</button>" +
      "</div>" +
      "<div class='fc-dk-prog'><div class='fc-dk-bar'><i id='dkBar'></i></div><span id='dkStat'>0 / " + all.length + " mastered</span></div>" +
      "<div class='fc-dk-stage' id='dkStage'></div>" +
      "<div class='fc-dk-foot' id='dkFoot'>" +
        "<button type='button' class='btn sm ghost' id='dkAgain'>← Review again</button>" +
        "<button type='button' class='btn sm ghost' id='dkFlip'>Flip card <kbd>Space</kbd></button>" +
        "<button type='button' class='btn sm' id='dkGot'>Got it →</button>" +
      "</div>";
    add(pop, modal);
    document.body.appendChild(pop);
    requestAnimationFrame(function () { pop.classList.add("on"); });

    var stage = modal.querySelector("#dkStage"), bar = modal.querySelector("#dkBar"), stat = modal.querySelector("#dkStat");
    var bAgain = modal.querySelector("#dkAgain"), bFlip = modal.querySelector("#dkFlip"), bGot = modal.querySelector("#dkGot"), bClose = modal.querySelector(".fc-dk-x");

    function close() {
      document.removeEventListener("keydown", onKey);
      pop.classList.remove("on");
      setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, reduce ? 0 : 180);
    }

    function renderCard() {
      flipped = false;
      var pct = Math.round((mastered / all.length) * 100);
      bar.style.width = pct + "%";
      stat.textContent = mastered + " / " + all.length + " mastered";
      if (!queue.length) {
        stage.innerHTML =
          "<div class='fc-dk-done'>" +
            "<span class='fc-dk-trophy'>★</span>" +
            "<h4>All " + all.length + " cards mastered!</h4>" +
            "<p>You locked in every key idea from Lecture " + esc(L.code) + ".</p>" +
            "<button type='button' class='btn sm' id='dkRestart'>Practice again</button>" +
          "</div>";
        modal.querySelector("#dkFoot").hidden = true;
        burstConfetti();
        if (window.ForlabXP) {
          var td = new Date();
          var dstr = td.getFullYear() + "-" + (td.getMonth() + 1) + "-" + td.getDate();
          window.ForlabXP.earn("deck:" + XC + ":" + dstr, 40, "Flashcards mastered");
        }
        var rs = stage.querySelector("#dkRestart");
        if (rs) rs.addEventListener("click", function () {
          queue = shuffle(all.slice()); mastered = 0;
          modal.querySelector("#dkFoot").hidden = false;
          renderCard();
        });
        return;
      }
      var c = queue[0];
      stage.innerHTML =
        "<button type='button' class='fc-3d' id='dk3d' aria-label='Flip flashcard'>" +
          "<span class='fc-3d-in'>" +
            "<span class='fc-3d-face fc-3d-front'><em class='fc-dk-tag'>" + esc(c.tag) + "</em><div class='fc-dk-txt'>" + notes(c.front) + "</div><span class='fc-dk-hint'>Tap or press Space to flip</span></span>" +
            "<span class='fc-3d-face fc-3d-back'><em class='fc-dk-tag'>Answer</em><div class='fc-dk-txt'>" + notes(c.back) + "</div><span class='fc-dk-hint'>Did you remember it?</span></span>" +
          "</span>" +
        "</button>";
      var cardBtn = stage.querySelector("#dk3d");
      cardBtn.addEventListener("click", flipCard);
      /* the next card comes in face up (a new element: it never turns back in front of the reader) */
      if (!reduce && dealt) cardBtn.classList.add("fc-enter");
      dealt = true;
      bAgain.disabled = false; bGot.disabled = false; bFlip.disabled = false;
    }

    function flipCard() {
      var cardBtn = stage.querySelector("#dk3d");
      if (!cardBtn) return;
      flipped = !flipped;
      cardBtn.classList.toggle("flipped", flipped);
    }

    function act(known) {
      if (!queue.length) return;
      var cur = queue.shift();
      if (known) { mastered++; hitStreak(true); }
      else { queue.splice(Math.min(2, queue.length), 0, cur); hitStreak(false); }
      renderCard();
    }

    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === " " || e.key === "Enter") { if (queue.length && e.target !== bClose && e.target !== bAgain && e.target !== bGot) { e.preventDefault(); flipCard(); } }
      /* the arrow keys follow the buttons: "Got it" points forward, which is left on a right-to-left page */
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var fwd = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
        act(e.key === fwd);
      }
    }

    bClose.addEventListener("click", close);
    pop.addEventListener("click", function (e) { if (e.target === pop) close(); });
    bFlip.addEventListener("click", flipCard);
    bAgain.addEventListener("click", function () { act(false); });
    bGot.addEventListener("click", function () { act(true); });
    document.addEventListener("keydown", onKey);
    renderCard();
    bClose.focus();
  }
