  /* ------------------------------------------------------------------ final quiz */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function quiz() {
    var sec = h("section", "quiz-sec");
    sec.id = "quiz";
    var box = h("div", "quiz rv");
    add(sec, box);
    var Q = [], idx, score, missed, answered;
    /* Each attempt: QUIZ_SIZE questions from the bank. The questions not asked in the reader's last attempt come
       first, and every pick goes to the topic with the fewest questions so far, so each attempt covers the topics
       evenly; the order is new every time. */
    var LAST_Q = "forlab:efc:" + L.code + ":lastquiz";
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
      Q = drawQuiz();
      idx = 0; score = 0; missed = []; answered = false;
      box.innerHTML = "";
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
      if (pct >= PASS && typeof burstConfetti === "function") burstConfetti();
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

