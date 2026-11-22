  /* ------------------------------------------------------------------ final quiz + Mock Exam mode (built on top) */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function quiz() {
    var sec = h("section", "quiz-sec");
    sec.id = "quiz";
    var box = h("div", "quiz rv");
    add(sec, box);

    var hasMock = Array.isArray(L.mock) && L.mock.length > 0;
    var mode = "standard"; /* "standard" (existing Final Quiz) | "mock" (Comprehensive High-Order Mock Exam) */
    var mockTimer = null;

    var Q = [], idx, score, missed, answered;
    var LAST_Q = "forlab:efc:" + L.code + ":lastquiz";

    function stopMockTimer() {
      if (mockTimer) { clearInterval(mockTimer); mockTimer = null; }
    }

    function modeBar() {
      if (!hasMock) return null;
      var bar = h("div", "qmode-bar");
      var bStd = button("qmode-tab" + (mode === "standard" ? " on" : ""), "Final Quiz <span>" + Math.min(QUIZ_SIZE, L.quiz.length) + "</span>");
      var bMock = button("qmode-tab" + (mode === "mock" ? " on" : ""), "Mock Exam Bank <span>" + L.mock.length + "</span>");
      var allLink = h("a", "qmode-all", "Full-course mock exam ↗");
      allLink.href = "../mock/";
      bStd.addEventListener("click", function () { if (mode === "standard") return; stopMockTimer(); mode = "standard"; start(); });
      bMock.addEventListener("click", function () { if (mode === "mock") return; stopMockTimer(); mode = "mock"; startMock(); });
      add(bar, bStd, bMock, allLink);
      return bar;
    }

    /* ---------------- Existing Final Quiz (preserved intact!) ---------------- */
    function drawQuiz() {
      var before = store.get(LAST_Q, []) || [], count = {}, picked = [];
      var left = shuffle(L.quiz.map(function (q, i) { return i; }));
      function topic(i) { return L.quiz[i].topic || "general"; }
      while (picked.length < QUIZ_SIZE && left.length) {
        var best = 0;
        for (var k = 1; k < left.length; k++) {
          var a = left[k], c = left[best];
          var ka = (before.indexOf(a) !== -1) * 1000 + (count[topic(a)] || 0), kc = (before.indexOf(c) !== -1) * 1000 + (count[topic(c)] || 0);
          if (ka < kc) best = k;
        }
        var i = left.splice(best, 1)[0];
        count[topic(i)] = (count[topic(i)] || 0) + 1;
        picked.push(i);
      }
      store.set(LAST_Q, picked);
      return shuffle(picked).map(function (i) { return L.quiz[i]; });
    }

    function start() {
      stopMockTimer();
      mode = "standard";
      Q = drawQuiz();
      idx = 0; score = 0; missed = []; answered = false;
      box.innerHTML = "";
      var mb = modeBar();
      if (mb) add(box, mb);
      add(box, h("div", "eyebrow", "Final quiz · Lecture " + L.code), h("h2", null, "Check what you learned"),
        h("p", "qintro", Q.length + " questions on the content of this lecture, with the explanation after every answer. Keyboard: <kbd>A</kbd>–<kbd>D</kbd> to answer, <kbd>Enter</kbd> for the next question."));
      var pips = h("div", "pips");
      Q.forEach(function () { add(pips, h("span", "pip")); });
      add(box, pips);
      var slot = h("div"); slot.id = "qslot";
      add(box, slot);
      show();
    }

    function show() {
      var q = Q[idx];
      answered = false;
      var slot = box.querySelector("#qslot");
      var pips = box.querySelectorAll(".pip");
      pips[idx].classList.add("now");
      slot.innerHTML = "";
      var card = h("div", "qcard");
      add(card, h("div", "qcount", "Question " + (idx + 1) + " of " + Q.length), h("p", "qtext", q.q));
      var opts = h("div", "qopts");
      var order = shuffle(q.options.map(function (_, i) { return i; }));
      order.forEach(function (oi, pos) {
        var btn = button("qopt", "<span class='k'>" + "ABCD".charAt(pos) + "</span><span>" + q.options[oi] + "</span>");
        btn.addEventListener("click", function () {
          if (answered) return;
          answered = true;
          var ok = oi === q.answer;
          each(opts.children, function (x, xi) {
            x.disabled = true;
            if (order[xi] === q.answer) x.classList.add("correct"); else if (x !== btn) x.classList.add("dim");
          });
          if (ok) score++; else { btn.classList.add("wrong"); missed.push({ q: q }); }
          if (typeof hitStreak === "function") hitStreak(ok);
          pips[idx].classList.remove("now");
          pips[idx].classList.add(ok ? "ok" : "no");
          var fb = h("div", "qfb" + (ok ? "" : " no"), "<b>" + (ok ? "Correct." : "Not quite.") + "</b> " + q.why);
          fb.setAttribute("role", "status");
          var nav = h("div", "qnav", "<span></span>");
          var next = button("btn", idx === Q.length - 1 ? "See my result" : "Next question");
          next.id = "qnext";
          next.addEventListener("click", function () { idx++; if (idx < Q.length) show(); else finish(); });
          add(nav, next);
          add(card, fb, nav);
          next.focus({ preventScroll: true });
        });
        add(opts, btn);
      });
      add(card, opts);
      add(slot, card);
    }

    function finish() {
      var slot = box.querySelector("#qslot");
      slot.innerHTML = "";
      var pct = score / Q.length;
      var C = 2 * Math.PI * 56;
      var msg = pct === 1 ? ["Full marks.", "Every answer was correct."]
        : pct >= 0.8 ? ["Well done.", "You know this lecture well. Check the points below before you move on."]
        : pct >= 0.5 ? ["A fair start.", "Go over the points below, reread those parts of the lecture, and try again."]
        : ["Not there yet.", "Work through the lecture once more, then retry. The explanations below show what to look for."];
      var res = h("div", "result");
      res.innerHTML = "<svg class='ring' viewBox='0 0 132 132' aria-hidden='true'><circle class='tr' cx='66' cy='66' r='56'/><circle class='fg' cx='66' cy='66' r='56' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/><text x='66' y='66'>" + score + "/" + Q.length + "</text></svg>" +
        "<div><h3>" + msg[0] + "</h3><p>You scored <b>" + score + " out of " + Q.length + "</b>. " + msg[1] + "</p></div>";
      add(slot, res);
      setTimeout(function () { res.querySelector(".fg").style.strokeDashoffset = C * (1 - pct); }, 80);
      if (missed.length) {
        var rev = h("div", "review");
        add(rev, h("h4", null, "Points to review"));
        missed.forEach(function (m) {
          add(rev, h("div", "rev", "<div class='rq'>" + m.q.q + "</div><div class='ra'>✓ " + m.q.options[m.q.answer] + "</div><div class='rw'>" + m.q.why + "</div>"));
        });
        add(slot, rev);
      }
      var end = h("div", "qend");
      var again = button("btn", "Try again");
      again.addEventListener("click", function () { start(); sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
      add(end, again);
      if (hasMock) {
        var goMock = button("btn alt", "Try Mock Exam Bank (" + L.mock.length + " Qs) →");
        goMock.addEventListener("click", function () { startMock(); sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
        add(end, goMock);
      }
      var nx = h("a", "btn alt", L.next ? "Next: " + L.next.label : "Back to all lectures");
      nx.href = L.next ? L.next.href : "../";
      add(end, nx);
      add(slot, end);
      var prev = quizRecord() || { best: 0, attempts: 0 };
      state.items.q = { v: { best: Math.max(prev.best, score), last: score, attempts: prev.attempts + 1, total: Q.length }, at: stamp() };
      save();
      if (window.ForlabXP && pct >= PASS) {
        var gotPass = window.ForlabXP.earn("quiz-pass:" + L.code, 80, "Final quiz passed!");
        if (pct === 1) window.ForlabXP.earn("quiz-perfect:" + L.code, 40, "Perfect 100% score!");
        else if (!gotPass) window.ForlabXP.earn("quiz-replay:" + L.code, 20, "Quiz mastery", { repeat: true });
      }
      if (score / Q.length < PASS) add(slot, h("p", "qhint", "To complete this lecture you need " + Math.ceil(Q.length * PASS) + " or more out of " + Q.length + "."));
    }

    /* ---------------- Mock Exam Bank Mode (Scenario · Comparative · Higher-Order) ---------------- */
    var KIND_LABEL = {
      scenario: "Scenario Case",
      compare: "Comparative Analysis",
      analysis: "Higher-Order Thinking"
    };

    function startMock() {
      stopMockTimer();
      mode = "mock";
      var MQ = shuffle(L.mock.slice());
      var orders = MQ.map(function (q) { return shuffle(q.options.map(function (_, i) { return i; })); });
      var picks = MQ.map(function () { return -1; });
      var flags = MQ.map(function () { return false; });
      var mi = 0, submitted = false, timed = false, secsLeft = MQ.length * 75;

      box.innerHTML = "";
      var mb = modeBar();
      if (mb) add(box, mb);

      var mHead = h("div", "mock-head");
      var mTitle = h("div", null);
      add(mTitle, h("div", "eyebrow", "Mock Exam Bank · Lecture " + L.code),
        h("h2", null, "Exam-style scenarios & higher-order analysis"),
        h("p", "qintro", MQ.length + " applied scenario, comparative, and critical-thinking questions. Answer at your own pace or turn on the exam clock, flag uncertain items, and grade everything together."));
      var timerBox = h("div", "mock-timer-box");
      var timerRead = h("span", "mock-clock", fmtTime(secsLeft));
      var timerBtn = button("vl-btn", "Start exam timer");
      timerBtn.addEventListener("click", function () {
        if (submitted) return;
        if (!timed) {
          timed = true;
          timerBtn.textContent = "Pause clock";
          mockTimer = setInterval(function () {
            secsLeft--;
            timerRead.textContent = fmtTime(Math.max(0, secsLeft));
            if (secsLeft <= 60) timerRead.classList.add("low");
            if (secsLeft <= 0) { stopMockTimer(); gradeMock(); }
          }, 1000);
        } else {
          timed = false;
          stopMockTimer();
          timerBtn.textContent = "Resume clock";
        }
      });
      add(timerBox, timerRead, timerBtn);
      add(mHead, mTitle, timerBox);
      add(box, mHead);

      var navGrid = h("div", "mock-nav");
      add(box, navGrid);
      var slot = h("div"); slot.id = "qslot";
      add(box, slot);

      function fmtTime(s) {
        var m = Math.floor(s / 60), r = s % 60;
        return m + ":" + (r < 10 ? "0" : "") + r;
      }

      function paintNav() {
        navGrid.innerHTML = "";
        MQ.forEach(function (_, k) {
          var cls = "mock-num";
          if (!submitted && k === mi) cls += " now";
          if (picks[k] !== -1) cls += " ans";
          if (flags[k]) cls += " flg";
          if (submitted) cls += (picks[k] === MQ[k].answer ? " ok" : " no");
          var b = button(cls, String(k + 1) + (flags[k] ? "<i aria-hidden='true'></i>" : ""));
          b.setAttribute("aria-label", "Question " + (k + 1));
          b.addEventListener("click", function () { if (!submitted) { mi = k; paintMockQ(); } });
          add(navGrid, b);
        });
      }

      function paintMockQ() {
        paintNav();
        var q = MQ[mi], ord = orders[mi];
        slot.innerHTML = "";
        var card = h("div", "qcard mock-card");
        var meta = h("div", "mock-qmeta");
        add(meta,
          h("span", "qcount", "Question " + (mi + 1) + " of " + MQ.length),
          h("span", "mock-kind " + (q.kind || "scenario"), KIND_LABEL[q.kind] || "Applied Exam"));
        var flagBtn = button("mock-flag" + (flags[mi] ? " on" : ""), flags[mi] ? "⚑ Flagged" : "⚐ Flag for review");
        flagBtn.addEventListener("click", function () { flags[mi] = !flags[mi]; paintMockQ(); });
        add(meta, flagBtn);
        add(card, meta);

        if (q.stem) add(card, h("div", "mock-stem", q.stem));
        add(card, h("p", "qtext", q.q));

        var opts = h("div", "qopts");
        ord.forEach(function (oi, pos) {
          var chosen = picks[mi] === oi;
          var btn = button("qopt" + (chosen ? " picked" : ""), "<span class='k'>" + "ABCD".charAt(pos) + "</span><span>" + q.options[oi] + "</span>");
          btn.addEventListener("click", function () {
            picks[mi] = oi;
            paintMockQ();
          });
          add(opts, btn);
        });
        add(card, opts);

        var nav = h("div", "qnav mock-qnav");
        var prevBtn = button("btn alt", "← Previous");
        prevBtn.disabled = mi === 0;
        prevBtn.addEventListener("click", function () { if (mi > 0) { mi--; paintMockQ(); } });

        var answeredCount = picks.filter(function (x) { return x !== -1; }).length;
        var right = h("div", "mock-qacts");
        if (mi < MQ.length - 1) {
          var nextBtn = button("btn", "Next →");
          nextBtn.addEventListener("click", function () { mi++; paintMockQ(); });
          add(right, nextBtn);
        }
        var subBtn = button("btn" + (answeredCount === MQ.length ? "" : " alt"), "Grade exam (" + answeredCount + "/" + MQ.length + ")");
        subBtn.addEventListener("click", function () { gradeMock(); });
        add(right, subBtn);
        add(nav, prevBtn, right);
        add(card, nav);
        add(slot, card);
      }

      function gradeMock() {
        if (submitted) return;
        submitted = true;
        stopMockTimer();
        timerBtn.disabled = true;
        paintNav();

        var correct = 0;
        var byKind = { scenario: [0, 0], compare: [0, 0], analysis: [0, 0] };
        MQ.forEach(function (q, k) {
          var knd = byKind[q.kind] ? q.kind : "scenario";
          byKind[knd][1]++;
          if (picks[k] === q.answer) { correct++; byKind[knd][0]++; }
        });

        var pct = correct / MQ.length;
        var C = 2 * Math.PI * 56;
        slot.innerHTML = "";
        var gradeTxt = pct >= 0.85 ? ["Exam-ready mastery.", "Strong analytical accuracy across scenarios and comparisons."]
          : pct >= 0.65 ? ["Solid foundation.", "Review the rationales below to lock in the tricky edge cases."]
          : ["Keep sharpening.", "Inspect each scenario rationale below — these patterns show up on real exams."];

        var res = h("div", "result");
        res.innerHTML = "<svg class='ring' viewBox='0 0 132 132' aria-hidden='true'><circle class='tr' cx='66' cy='66' r='56'/><circle class='fg' cx='66' cy='66' r='56' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/><text x='66' y='66'>" + correct + "/" + MQ.length + "</text></svg>" +
          "<div><h3>" + gradeTxt[0] + "</h3><p>Mock Exam Score: <b>" + Math.round(pct * 100) + "%</b> (" + correct + " of " + MQ.length + "). " + gradeTxt[1] + "</p></div>";
        add(slot, res);
        setTimeout(function () { res.querySelector(".fg").style.strokeDashoffset = C * (1 - pct); }, 80);

        /* Cognitive category breakdown */
        var bd = h("div", "mock-breakdown");
        ["scenario", "compare", "analysis"].forEach(function (knd) {
          if (!byKind[knd][1]) return;
          var pK = Math.round((byKind[knd][0] / byKind[knd][1]) * 100);
          add(bd, h("div", "mock-bd-card",
            "<span class='mock-kind " + knd + "'>" + KIND_LABEL[knd] + "</span><strong>" + byKind[knd][0] + " / " + byKind[knd][1] + "</strong><small>" + pK + "% accuracy</small>"));
        });
        add(slot, bd);

        /* Full question-by-question diagnostic review */
        var rev = h("div", "review");
        add(rev, h("h4", null, "Full diagnostic breakdown"));
        MQ.forEach(function (q, k) {
          var ok = picks[k] === q.answer;
          var yours = picks[k] === -1 ? "Not answered" : q.options[picks[k]];
          add(rev, h("div", "rev " + (ok ? "rev-ok" : "rev-no"),
            "<div class='mock-rev-top'><span class='mock-kind " + (q.kind || "scenario") + "'>" + KIND_LABEL[q.kind] + "</span><b>" + (ok ? "✓ Correct" : "✕ Missed") + "</b></div>" +
            (q.stem ? "<div class='mock-rev-stem'>" + q.stem + "</div>" : "") +
            "<div class='rq'>" + q.q + "</div>" +
            (!ok ? "<div class='ry'>Your answer: " + yours + "</div>" : "") +
            "<div class='ra'>✓ " + q.options[q.answer] + "</div>" +
            "<div class='rw'>" + q.why + "</div>"));
        });
        add(slot, rev);

        var end = h("div", "qend");
        var retry = button("btn", "Retake mock exam");
        retry.addEventListener("click", function () { startMock(); sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
        var full = h("a", "btn alt", "Full-course comprehensive mock exam ↗");
        full.href = "../mock/";
        add(end, retry, full);
        add(slot, end);

        if (window.ForlabXP && pct >= 0.6) {
          window.ForlabXP.earn("mock-pass:" + L.code, 85, "Mock exam cleared!");
          if (pct === 1) window.ForlabXP.earn("mock-perfect:" + L.code, 45, "Flawless mock exam!");
        }
      }

      paintMockQ();
    }

    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      var r = box.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) return;
      var k = e.key.toLowerCase();
      var pos = "abcd".indexOf(k);
      if (pos === -1 && /^[1-4]$/.test(k)) pos = +k - 1;
      var optsEl = box.querySelectorAll(".qopt");
      if (pos !== -1 && k.length === 1 && optsEl[pos] && !optsEl[pos].disabled) { e.preventDefault(); optsEl[pos].click(); }
    });

    start();
    return sec;
  }
