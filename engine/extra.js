/* Forlab extra quiz: a lecture's practice game.
   The page carries only window.EXTRA_META (code, short title). The questions (window.EXTRA) come from the Forlab
   API, for signed-in readers only. Rounds can be visited in any order; nothing is marked until the reader hands
   the paper in, and only then are the mark, the right answers and the explanations shown.

   Round types: choice (multiple choice), spot (tap the wrong word in a sentence), crossword (an intersecting
   grid built from the words), sort (put each item in its group). */
(function () {
  "use strict";
  var META = window.EXTRA_META || {};
  /* the page's subject (written into the page by tools/build-course.mjs; see engine/lecture/00-gate.js) */
  var S = window.FORLAB_SUBJECT || { id: "1904102", name: "English for Computing", store: "efc", lang: "en", codes: [] };
  /* the letters of the options, as in the lecture's final quiz: أ ب ج د in an Arabic subject (the keys stay A to E) */
  var OPT_LETTERS = S.lang === "ar" ? ["أ", "ب", "ج", "د", "هـ"] : ["A", "B", "C", "D", "E"];
  var XC = S.store === "efc" ? META.code : S.id + "/" + META.code;
  /* an Arabic subject reads right to left: "next" points left, "back" points right */
  var NEXT_ARROW = S.lang === "ar" ? "←" : "→", BACK_ARROW = S.lang === "ar" ? "→" : "←";
  var app = document.getElementById("app");
  var ACC = window.ForlabAccount;
  var API = (window.FORLAB_API || "https://forlab-api-8lay-ecb3cmfpd7gxbmba.italynorth-01.azurewebsites.net").replace(/\/$/, "");
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var OPEN = LOCAL && window.FORLAB_GATE === false;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BEST = "forlab:" + S.store + ":extra:" + META.code;
  /* phone-sized screens (the crossword lays itself out for them) */
  var narrow = (window.innerWidth || 1024) < 760;

  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function shuffle(a, seed) {
    var r = seed || Math.random() * 1e9, out = a.slice();
    for (var i = out.length - 1; i > 0; i--) { r = (r * 9301 + 49297) % 233280; var j = Math.floor(r / 233280 * (i + 1)); var t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }

  function shell(inner) {
    document.title = "Extra quiz · Lecture " + META.code + " — Forlab";
    app.innerHTML = "<header class='bar'><div class='bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<nav class='crumb' aria-label='Breadcrumb'><a class='hide-s' href='../../'>" + S.name + "</a><span class='sep hide-s'>/</span><a href='../'>Lecture " + META.code + "</a><span class='sep'>/</span><b>Extra quiz</b></nav>" +
      "</div></header><main class='xq' id='xq'>" + inner + "</main>";
  }

  /* ---------------------------------------------------------------- who may play */
  var reader = ACC && ACC.user ? ACC.user() : null;
  if (!OPEN && !reader) {
    shell("<section class='xq-gate'><div class='xq-gate-card'><p class='xq-kicker'>Lecture " + META.code + " · Extra quiz</p><h1>" + esc(META.short || "") + "</h1>" +
      "<p>The extra quiz is open to Forlab accounts. Sign in, or create a free account in a few seconds.</p>" +
      "<button class='btn' type='button' id='xqIn'>Sign in or create an account</button></div></section>");
    document.getElementById("xqIn").addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to play the extra quiz."); });
    window.addEventListener("forlab:account", function () { if (ACC.user()) location.reload(); });
    return;
  }
  if (!OPEN) window.addEventListener("forlab:account", function () { if (ACC.user() !== reader) location.reload(); });

  /* while the quiz loads: the intro's shape in grey shimmering bars (.fl-sk in theme.js) */
  (function () {
    function bar(w, h, cls) { return "<span class='fl-sk" + (cls ? " " + cls : "") + "' style='width:" + w + (h ? ";height:" + h : "") + "'></span>"; }
    shell("<p class='fl-sk-sr' role='status'>Setting up the board…</p><section class='xq-intro xq-sk' aria-hidden='true'>" +
      "<div class='xq-intro-copy'>" + bar("170px", ".7em") + "<div class='xq-sk-title'>" + bar("88%") + bar("54%") + "</div>" +
      "<div class='xq-sk-lede'>" + bar("100%") + bar("94%") + bar("62%") + "</div>" +
      "<div class='xq-sk-facts'>" + bar("82px", "", "pill") + bar("104px", "", "pill") + bar("78px", "", "pill") + "</div>" + bar("150px", "52px", "xq-sk-go") + "</div>" +
      "<ol class='xq-map'>" + [52, 64, 46, 58, 70].map(function (w) { return "<li>" + bar("41px", "41px", "round") + bar(w + "%", "1rem") + "</li>"; }).join("") + "</ol>" +
      "</section>");
  })();
  var source;
  if (LOCAL && window.FORLAB_LECTURES_FROM) source = fetch(window.FORLAB_LECTURES_FROM + (S.id === "1904102" ? "" : S.id + "/") + META.code + "/extra").then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
  else source = ACC.call("GET", "/api/lectures/" + encodeURIComponent(S.id) + "/" + encodeURIComponent(META.code) + "/extra").then(function (r) { if (!r.ok || !r.json.source) { var e = new Error((r.json && r.json.error) || "load"); e.status = r.status; e.paymentRequired = !!(r.json && r.json.paymentRequired); e.subjectId = r.json && r.json.subjectId; throw e; } return r.json.source; });
  source.then(function (src) {
    new Function("window", src)(window);
    if (!window.EXTRA || !window.EXTRA.rounds) throw new Error("bad file");
    start(window.EXTRA);
  }).catch(function (err) {
    if (err && err.status === 403 && err.paymentRequired && window.ForlabCliQ) {
      shell("<section class='xq-gate'><div class='xq-gate-card'><p class='xq-kicker'>Lecture " + esc(META.code) + " · Extra quiz</p><h1>" + esc(META.short || "") + "</h1><div id='xqPaywall'></div></div></section>");
      window.ForlabCliQ.renderPaywall(document.getElementById("xqPaywall"), {
        subjectId: err.subjectId || S.id,
        subjectName: S.name,
        lectureCode: META.code,
        backHref: "../../",
        onUnlocked: function () { location.reload(); }
      });
      return;
    }
    shell("<section class='xq-gate'><div class='xq-gate-card'><h1>The quiz could not be loaded</h1><p>" +
      (err && err.status === 401 ? "Please sign in again." : "Check your connection and try again.") + "</p><button class='btn' type='button' onclick='location.reload()'>Try again</button></div></section>");
  });

  /* ================================================================ the game */
  function start(X) {
    var seed = Date.now() % 233280;
    /* every round gets its own state; nothing here says whether an answer is right until marking */
    /* A round with "draw": that many of its questions per game, the ones not in the last game first, in a new order */
    var LAST = "forlab:" + S.store + ":extra:" + META.code + ":last", lastPicks = lsGet(LAST) || {}, nowPicks = {};
    function drawRound(r, ri) {
      if (!r.draw || !r.items || r.draw >= r.items.length) return r;
      var before = lastPicks[ri] || [], idx = shuffle(r.items.map(function (_, i) { return i; }), seed + ri * 977);
      idx.sort(function (a, b) { return (before.indexOf(a) !== -1) - (before.indexOf(b) !== -1); });
      var keep = idx.slice(0, r.draw);
      nowPicks[ri] = keep;
      var copy = {};
      Object.keys(r).forEach(function (k) { copy[k] = r[k]; });
      copy.items = keep.map(function (i) { return r.items[i]; });
      return copy;
    }
    var rounds = X.rounds.map(function (r0, ri) {
      var r = drawRound(r0, ri);
      var R = { def: r, index: ri, answers: {} };
      if (r.type === "choice") R.order = r.items.map(function (it, i) { return shuffle(it.options.map(function (_, k) { return k; }), seed + ri * 31 + i); });
      if (r.type === "sort") R.items = shuffle(r.items.map(function (it, i) { return i; }), seed + ri);
      if (r.type === "crossword") R.grid = buildGrid(r.words);
      return R;
    });
    var cur = 0, startedAt = Date.now(), tick = null, done = false;
    lsSet(LAST, nowPicks);

    function total(R) { var d = R.def; return d.type === "crossword" ? R.grid.placed.length : d.items.length; }
    function answered(R) {
      if (R.def.type === "crossword") return R.grid.placed.filter(function (w) { return wordGuess(R, w).indexOf(" ") === -1; }).length;
      return Object.keys(R.answers).filter(function (k) { return R.answers[k] != null; }).length;
    }
    /* Every paper is out of 40, and the result also shows the percentage. Every question is worth 1 or 2 marks: each
       starts at 1, and the marks left over (40 minus the number of questions) make the hardest questions worth 2,
       the Extreme round first, then the Hard rounds (shared by their size), then Medium, then Easy. */
    var QUESTIONS = rounds.reduce(function (s, R) { return s + total(R); }, 0);
    var GRAND = 40;
    function share(sum, weights) {
      var all = weights.reduce(function (a, w) { return a + w; }, 0);
      if (!all) return weights.map(function () { return 0; });
      var exact = weights.map(function (w) { return sum * w / all; }), out = exact.map(Math.floor);
      var left = sum - out.reduce(function (a, v) { return a + v; }, 0);
      exact.map(function (x, i) { return { i: i, r: x - out[i] }; }).sort(function (a, b) { return b.r - a.r || a.i - b.i; })
        .slice(0, left).forEach(function (x) { out[x.i]++; });
      return out;
    }
    var RANK = { extreme: 4, hard: 3, medium: 2, easy: 1 };
    var twos = rounds.map(function () { return 0; }), spare = Math.max(0, GRAND - QUESTIONS);
    [4, 3, 2, 1, 0].forEach(function (rank) {
      if (!spare) return;
      var idx = rounds.map(function (R, i) { return i; }).filter(function (i) { return (RANK[String(rounds[i].def.level).toLowerCase()] || 0) === rank; });
      var room = idx.reduce(function (a, i) { return a + total(rounds[i]); }, 0), give = Math.min(spare, room);
      share(give, idx.map(function (i) { return total(rounds[i]); })).forEach(function (g, k) { twos[idx[k]] = Math.min(g, total(rounds[idx[k]])); });
      spare -= idx.reduce(function (a, i) { return a + twos[i]; }, 0);
    });
    rounds.forEach(function (R, i) {
      var n = total(R), k = twos[i];
      /* the 2-mark questions are spread through the round (not all at the start) */
      R.each = [];
      for (var q = 0; q < n; q++) R.each.push(Math.floor((q + 1) * k / n) - Math.floor(q * k / n) ? 2 : 1);
      R.marks = R.each.reduce(function (a, v) { return a + v; }, 0);
    });
    function marksWord(n) { return n + (n === 1 ? " mark" : " marks"); }
    function mkTag(n) { return "<i class='xq-mkt" + (n > 1 ? " two" : "") + "'>" + marksWord(n) + "</i>"; }
    /* a best kept from before the paper was out of 40 (it was out of 100) is shown as a percentage */
    function bestText(r) { return r.total === GRAND ? r.score + " / " + GRAND : Math.round(r.score / r.total * 100) + "%"; }

    /* the screen became phone-narrow (a turned phone, a resized window, zooming in): a wide crossword is turned
       on its side so it runs down the screen, with the letters already typed moved along with their squares */
    var resizeT = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () {
        var now = (window.innerWidth || 1024) < 760;
        if (now === narrow) return;
        narrow = now;
        if (!narrow || done) return;
        var redraw = false;
        rounds.forEach(function (R, i) {
          if (R.def.type !== "crossword" || R.grid.cols <= R.grid.rows) return;
          R.grid = number(turn(R.grid));
          var moved = {};
          Object.keys(R.answers).forEach(function (k) { var rc = k.split(","); moved[rc[1] + "," + rc[0]] = R.answers[k]; });
          R.answers = moved;
          if (i === cur && stage) redraw = true;
        });
        if (redraw) show(cur);
      }, 150);
    });

    /* ---------------------------------------------------------- the frame */
    var best = lsGet(BEST);
    var m = document.getElementById("xq");
    m.innerHTML =
      "<section class='xq-intro'>" +
        "<div class='xq-intro-copy'><p class='xq-kicker'>Lecture " + META.code + " · Extra quiz</p><h1>" + esc(META.short || "") + "</h1>" +
        "<p class='xq-lede'>" + rounds.length + " rounds, from easy to extreme. Move between rounds as you like and change any answer; nothing is marked until you hand your paper in.</p>" +
        "<ul class='xq-facts'><li><b>" + GRAND + "</b> marks</li><li><b>" + QUESTIONS + "</b> questions</li><li><b>" + rounds.length + "</b> rounds</li>" + (best ? "<li>Your best <b>" + bestText(best) + "</b></li>" : "") + "</ul>" +
        "<button class='xq-go' type='button' id='xqStart'><span>Start</span><kbd>Enter</kbd></button></div>" +
        "<ol class='xq-map' aria-label='Rounds'>" + rounds.map(function (R, i) {
          return "<li><span class='xq-map-n'>" + (i + 1) + "</span><span><b>" + esc(R.def.name) + "</b><i class='lvl lvl-" + esc(R.def.level.toLowerCase()) + "'>" + esc(R.def.level) + "</i><small class='xq-mk'>" + marksWord(R.marks) + "</small></span></li>";
        }).join("") + "</ol>" +
      "</section>";
    function begin() {
      document.removeEventListener("keydown", enterToStart);
      startedAt = Date.now();
      play();
    }
    function enterToStart(e) { if (e.key === "Enter") { e.preventDefault(); begin(); } }
    document.getElementById("xqStart").addEventListener("click", begin);
    document.addEventListener("keydown", enterToStart);

    /* ---------------------------------------------------------- playing */
    var hud, rail, stage, clock, count;
    function play() {
      m.innerHTML =
        "<div class='xq-hud'>" +
          "<ol class='xq-rail' aria-label='Rounds'></ol>" +
          "<div class='xq-meta'><span class='xq-clock' aria-label='Time'>0:00</span><span class='xq-count' aria-live='polite'></span>" +
          "<button class='xq-submit' type='button' data-x='submit'>Hand in</button></div>" +
        "</div><div class='xq-stage' id='xqStage'></div>";
      hud = m.querySelector(".xq-hud"); rail = m.querySelector(".xq-rail"); stage = m.querySelector("#xqStage");
      clock = m.querySelector(".xq-clock"); count = m.querySelector(".xq-count");
      rail.innerHTML = rounds.map(function (R, i) {
        return "<li><button type='button' data-go='" + i + "' title='" + esc(R.def.name) + "'><span class='st' style='--p:0'></span><span class='nm'>" + esc(R.def.name) + "</span></button></li>";
      }).join("");
      m.addEventListener("click", function (e) {
        var go = e.target.closest("[data-go]");
        if (go) { show(+go.dataset.go); return; }
        var x = e.target.closest("[data-x]");
        if (!x) return;
        if (x.dataset.x === "submit") handIn();
        else if (x.dataset.x === "next") show(cur + 1);
        else if (x.dataset.x === "prev") show(cur - 1);
      });
      tick = setInterval(function () { clock.textContent = mmss(Date.now() - startedAt); }, 1000);
      show(0);
    }
    function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
    function refreshHud() {
      var got = 0;
      rounds.forEach(function (R, i) {
        var a = answered(R), t = total(R); got += a;
        var b = rail.querySelector("[data-go='" + i + "']");
        b.querySelector(".st").style.setProperty("--p", t ? a / t : 0);
        b.classList.toggle("now", i === cur);
        b.classList.toggle("full", a === t);
      });
      count.textContent = got + " / " + QUESTIONS + " answered";
    }
    function show(i) {
      if (i < 0 || i >= rounds.length) return;
      cur = i;
      var R = rounds[i], d = R.def;
      var card = h("section", "xq-round");
      card.innerHTML = "<header class='xq-rh'><p class='xq-kicker'>Round " + (i + 1) + " of " + rounds.length + " · " + marksWord(R.marks) + "</p><h2>" + esc(d.name) +
        "<i class='lvl lvl-" + esc(d.level.toLowerCase()) + "'>" + esc(d.level) + "</i></h2>" + (d.intro ? "<p>" + d.intro + "</p>" : "") + "</header>";
      var body = h("div", "xq-body");
      ({ choice: drawChoice, spot: drawSpot, crossword: drawCross, sort: drawSort })[d.type](R, body);
      card.appendChild(body);
      var nav = h("nav", "xq-nav");
      nav.innerHTML = (i > 0 ? "<button type='button' class='btn ghost' data-x='prev'>" + BACK_ARROW + " " + esc(rounds[i - 1].def.name) + "</button>" : "<span></span>") +
        (i < rounds.length - 1 ? "<button type='button' class='btn' data-x='next'>" + esc(rounds[i + 1].def.name) + " " + NEXT_ARROW + "</button>" : "<button type='button' class='btn' data-x='submit'>Hand in your paper</button>");
      card.appendChild(nav);
      stage.innerHTML = "";
      stage.appendChild(card);
      if (!reduce) card.classList.add("enter");
      refreshHud();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }

    /* ---------------------------------------------------------- multiple choice */
    function drawChoice(R, body) {
      R.def.items.forEach(function (it, n) {
        var q = h("div", "xq-q");
        q.innerHTML = "<p class='xq-qt'><span class='xq-qn'>" + (n + 1) + "</span><span>" + it.q + "</span>" + mkTag(R.each[n]) + "</p>";
        var opts = h("div", "xq-opts");
        opts.setAttribute("role", "radiogroup");
        R.order[n].forEach(function (k, pos) {
          var b = h("button", "xq-opt", "<kbd>" + OPT_LETTERS[pos] + "</kbd><span>" + it.options[k] + "</span>");
          b.type = "button";
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", R.answers[n] === k ? "true" : "false");
          b.addEventListener("click", function () {
            R.answers[n] = k;
            each(opts.children, function (x) { x.setAttribute("aria-checked", "false"); });
            b.setAttribute("aria-checked", "true");
            refreshHud();
          });
          opts.appendChild(b);
        });
        q.appendChild(opts);
        body.appendChild(q);
      });
    }

    /* ---------------------------------------------------------- spot the error: a red-pen circle
       Tap a word to circle it. Tap the word just before or after the circle to stretch the circle over it too
       (an error of several words, e.g. "up to date" before a noun), tap an end of the circle to take that word
       out again, and tap any other word to move the circle there. An answer is a span: { a: first, b: last }. */
    /* the red-pen loop, drawn in a 100 × 40 box (absolute points), stretched to each circle's real size */
    var PEN_PTS = [[8, 22], [10, 9, 40, 4, 62, 6], [84, 8, 95, 15, 93, 23], [91, 32, 67, 36, 43, 35], [20, 34, 4, 29, 9, 18], [13, 10, 30, 7, 46, 7]];
    function penPath(sx, sy, ox, oy) {
      var f = function (n) { return Math.round(n * 10) / 10; };
      return PEN_PTS.map(function (seg, k) {
        var xy = [];
        for (var j = 0; j < seg.length; j += 2) xy.push(f((seg[j] - ox) * sx) + " " + f((seg[j + 1] - oy) * sy));
        return (k ? "C" : "M") + xy.join(" ");
      }).join("");
    }
    /* where the loop really reaches in its 100 × 40 box (it is hand-drawn, so not centred), measured once */
    var penBox = null;
    var SPAN_MAX = 4;
    function tokens(text) { return text.split(/\s+/); }
    /* a word without the punctuation around it; letters of any script (Arabic too) and digits stay */
    function bare(w) { return w.replace(/^[^\p{L}\p{N}_']+|[^\p{L}\p{N}_']+$/gu, ""); }
    /* where a phrase sits in a sentence, as a span, or null */
    function spanOf(t, phrase) {
      var want = phrase.split(/\s+/), plain = t.map(bare);
      for (var i = 0; i + want.length <= plain.length; i++) {
        var k = 0;
        while (k < want.length && plain[i + k] === want[k]) k++;
        if (k === want.length) return { a: i, b: i + want.length - 1 };
      }
      return null;
    }
    function spanText(t, s) { return t.slice(s.a, s.b + 1).join(" "); }
    function spotRight(it, t, s) {
      if (!s) return false;
      return [it.wrong].concat(it.accept || []).some(function (ph) { var w = spanOf(t, ph); return w && w.a === s.a && w.b === s.b; });
    }
    function nextSpan(s, wi) {
      if (!s) return { a: wi, b: wi };
      if (s.a === wi && s.b === wi) return null;
      /* the next word stretches the circle, up to SPAN_MAX words (past that the tap changes nothing) */
      if (wi === s.a - 1) return s.b - wi < SPAN_MAX ? { a: wi, b: s.b } : s;
      if (wi === s.b + 1) return wi - s.a < SPAN_MAX ? { a: s.a, b: wi } : s;
      if (wi === s.a) return { a: s.a + 1, b: s.b };
      if (wi === s.b) return { a: s.a, b: s.b - 1 };
      return { a: wi, b: wi };
    }
    /* one circle around the picked words, one per line if the words wrap onto the next line */
    function drawPen(p, s, fresh) {
      each(p.querySelectorAll(".pen"), function (x) { x.remove(); });
      if (!s) return;
      var box = p.getBoundingClientRect(), lines = [];
      each(p.querySelectorAll(".xq-word"), function (b, wi) {
        if (wi < s.a || wi > s.b) return;
        var r = b.getBoundingClientRect(), line = lines.filter(function (l) { return Math.abs(l.top - r.top) < r.height / 2; })[0];
        if (!line) lines.push({ top: r.top, left: r.left, right: r.right, bottom: r.bottom });
        else { line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right); line.bottom = Math.max(line.bottom, r.bottom); }
      });
      lines.forEach(function (l) {
        var w = l.right - l.left, ht = l.bottom - l.top;
        /* the loop's drawn edges, centred on the words with room all round (an oval needs more room
           above and below than at the ends to clear the corners of the words) */
        var bw = w * 1.07 + 18, bh = ht * 1.5 + Math.min(8, w * .015);
        var NS = "http://www.w3.org/2000/svg", svgEl = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
        svgEl.setAttribute("class", "pen" + (fresh ? "" : " drawn"));
        svgEl.setAttribute("aria-hidden", "true");
        svgEl.appendChild(path);
        p.appendChild(svgEl);
        if (!penBox) {
          path.setAttribute("d", penPath(1, 1, 0, 0));
          var bb = path.getBBox ? path.getBBox() : null;
          if (bb && bb.width > 50) penBox = { x: bb.x, y: bb.y, w: bb.width, h: bb.height };
        }
        var pb = penBox || { x: 4.5, y: 5.5, w: 90, h: 30.5 };
        path.setAttribute("d", penPath(bw / pb.w, bh / pb.h, pb.x, pb.y));
        svgEl.setAttribute("viewBox", "0 0 " + bw + " " + bh);
        svgEl.style.left = (l.left - box.left + w / 2 - bw / 2) + "px";
        svgEl.style.top = (l.top - box.top + ht / 2 - bh / 2) + "px";
        svgEl.style.width = bw + "px";
        svgEl.style.height = bh + "px";
        /* the whole loop is one dash as long as the loop itself, so it draws in completely at any width */
        var len = Math.ceil(path.getTotalLength ? path.getTotalLength() : (bw + bh) * 2.4) + 2;
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = fresh ? len : 0;
        if (fresh) requestAnimationFrame(function () { requestAnimationFrame(function () { svgEl.classList.add("drawn"); }); });
      });
    }
    function drawSpot(R, body) {
      var redraws = [];
      R.def.items.forEach(function (it, n) {
        var q = h("div", "xq-q xq-spot");
        var p = h("p", "xq-sentence");
        p.innerHTML = "<span class='xq-qn'>" + (n + 1) + "</span>";
        var words = [];
        function paint(fresh) {
          var s = R.answers[n];
          words.forEach(function (b, wi) {
            var on = !!s && wi >= s.a && wi <= s.b;
            b.classList.toggle("picked", on);
            b.setAttribute("aria-pressed", on ? "true" : "false");
          });
          drawPen(p, s, fresh);
        }
        tokens(it.text).forEach(function (w, wi) {
          var b = h("button", "xq-word", esc(w));
          b.type = "button";
          b.addEventListener("click", function () {
            R.answers[n] = nextSpan(R.answers[n], wi);
            paint(true);
            refreshHud();
          });
          words.push(b);
          p.appendChild(b);
          p.appendChild(document.createTextNode(" "));
        });
        q.appendChild(p);
        q.appendChild(h("p", "xq-mkline", mkTag(R.each[n])));
        body.appendChild(q);
        redraws.push(function () { paint(false); });
      });
      /* the circles are placed from the words' positions, so they are drawn once the round is on the page
         and again whenever the sentences reflow (a resized window, zooming, a turned phone) */
      requestAnimationFrame(function () { redraws.forEach(function (f) { f(); }); });
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { if (!body.isConnected) { ro.disconnect(); return; } redraws.forEach(function (f) { f(); }); });
        ro.observe(body);
      }
    }

    /* ---------------------------------------------------------- crossword */
    function buildGrid(words) {
      var list = words.map(function (w, i) { return { word: w.word.toUpperCase().replace(/[^A-Z]/g, ""), clue: w.clue, i: i }; });
      var bestGrid = null;
      for (var attempt = 0; attempt < 40; attempt++) {
        var order = attempt === 0 ? list.slice().sort(function (a, b) { return b.word.length - a.word.length; }) : shuffle(list, 7 + attempt * 13);
        var g = tryPlace(order);
        if (!bestGrid || better(g, bestGrid)) bestGrid = g;
        if (!narrow && bestGrid.placed.length === list.length && attempt > 6) break;
      }
      /* on a phone the grid's longer side runs down the screen: turn a wide grid on its side
         (across becomes down; the words and clues stay the same) */
      if (narrow && bestGrid.cols > bestGrid.rows) bestGrid = turn(bestGrid);
      return number(bestGrid);
    }
    /* numbering, left to right and top to bottom */
    function number(g) {
      var starts = {};
      g.placed.forEach(function (p) { starts[p.r + "," + p.c] = true; });
      var keys = Object.keys(starts).sort(function (a, b) { var A = a.split(",").map(Number), B = b.split(",").map(Number); return A[0] - B[0] || A[1] - B[1]; });
      var num = {};
      keys.forEach(function (k, i) { num[k] = i + 1; });
      g.placed.forEach(function (p) { p.n = num[p.r + "," + p.c]; });
      return g;
    }
    /* phones: prefer the grid whose shorter side is smallest, so it fits the width once turned upright */
    function better(g, b) {
      if (g.placed.length !== b.placed.length) return g.placed.length > b.placed.length;
      if (narrow) { var gs = Math.min(g.rows, g.cols), bs = Math.min(b.rows, b.cols); if (gs !== bs) return gs < bs; }
      return g.area < b.area;
    }
    function turn(g) {
      var cells = {};
      Object.keys(g.cells).forEach(function (k) {
        var rc = k.split(","), c = g.cells[k];
        cells[rc[1] + "," + rc[0]] = { l: c.l, a: c.d, d: c.a };
      });
      return { cells: cells, rows: g.cols, cols: g.rows, area: g.area,
        placed: g.placed.map(function (p) { return { word: p.word, clue: p.clue, i: p.i, r: p.c, c: p.r, down: !p.down }; }) };
    }
    function tryPlace(order) {
      var cells = {}, placed = [];
      function at(r, c) { return cells[r + "," + c]; }
      function fits(w, r, c, down) {
        var hits = 0;
        if (at(r - (down ? 1 : 0), c - (down ? 0 : 1)) || at(r + (down ? w.length : 0), c + (down ? 0 : w.length))) return -1;
        for (var k = 0; k < w.length; k++) {
          var rr = r + (down ? k : 0), cc = c + (down ? 0 : k), ch = at(rr, cc);
          if (ch) { if (ch.l !== w[k] || ch[down ? "d" : "a"]) return -1; hits++; continue; }
          /* no letters touching the sides of a new letter */
          if (down ? (at(rr, cc - 1) || at(rr, cc + 1)) : (at(rr - 1, cc) || at(rr + 1, cc))) return -1;
        }
        return hits;
      }
      function put(item, r, c, down) {
        for (var k = 0; k < item.word.length; k++) {
          var key = (r + (down ? k : 0)) + "," + (c + (down ? 0 : k));
          cells[key] = cells[key] || { l: item.word[k] };
          cells[key][down ? "d" : "a"] = true;
        }
        placed.push({ word: item.word, clue: item.clue, i: item.i, r: r, c: c, down: down });
      }
      order.forEach(function (item, idx) {
        if (idx === 0) { put(item, 0, 0, false); return; }
        var best = null;
        placed.forEach(function (p) {
          for (var a = 0; a < p.word.length; a++) for (var b = 0; b < item.word.length; b++) {
            if (p.word[a] !== item.word[b]) continue;
            var down = !p.down, r = p.down ? p.r + a : p.r - b, c = p.down ? p.c - b : p.c + a;
            var s = fits(item.word, r, c, down);
            if (s > 0 && (!best || s > best.s)) best = { s: s, r: r, c: c, down: down };
          }
        });
        if (best) put(item, best.r, best.c, best.down);
      });
      var rs = [], cs = [];
      Object.keys(cells).forEach(function (k) { var x = k.split(",").map(Number); rs.push(x[0]); cs.push(x[1]); });
      var r0 = Math.min.apply(null, rs), c0 = Math.min.apply(null, cs);
      placed.forEach(function (p) { p.r -= r0; p.c -= c0; });
      var shifted = {};
      Object.keys(cells).forEach(function (k) { var x = k.split(",").map(Number); shifted[(x[0] - r0) + "," + (x[1] - c0)] = cells[k]; });
      var rows = Math.max.apply(null, rs) - r0 + 1, cols = Math.max.apply(null, cs) - c0 + 1;
      return { cells: shifted, placed: placed, rows: rows, cols: cols, area: rows * cols };
    }
    function wordGuess(R, p) {
      var out = "";
      for (var k = 0; k < p.word.length; k++) out += R.answers[(p.r + (p.down ? k : 0)) + "," + (p.c + (p.down ? 0 : k))] || " ";
      return out;
    }
    function drawCross(R, body) {
      var G = R.grid, dir = false, active = null;
      var wrap = h("div", "xq-cross");
      var board = h("div", "xq-board");
      board.style.setProperty("--cols", G.cols);
      board.style.setProperty("--rows", G.rows);
      var inputs = {};
      for (var r = 0; r < G.rows; r++) for (var c = 0; c < G.cols; c++) {
        var key = r + "," + c, cell = G.cells[key], d = h("div", cell ? "cell" : "cell void");
        if (cell) {
          var n = G.placed.filter(function (p) { return p.r === r && p.c === c; })[0];
          if (n) d.appendChild(h("span", "num", String(n.n)));
          var inp = h("input");
          inp.maxLength = 1; inp.autocomplete = "off"; inp.spellcheck = false;
          inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (c + 1));
          inp.dataset.k = key;
          inp.value = R.answers[key] || "";
          inputs[key] = inp;
          d.appendChild(inp);
        }
        board.appendChild(d);
      }
      var clues = h("div", "xq-clues");
      [false, true].forEach(function (down) {
        var list = G.placed.filter(function (p) { return p.down === down; }).sort(function (a, b) { return a.n - b.n; });
        if (!list.length) return;
        var col = h("div", "xq-clue-col", "<h3>" + (down ? "Down" : "Across") + "</h3>");
        var ol = h("ol");
        list.forEach(function (p) {
          var li = h("li", null, "<button type='button'><b>" + p.n + "</b><span>" + p.clue + "</span>" + mkTag(R.each[G.placed.indexOf(p)]) + "</button>");
          li.firstChild.addEventListener("click", function () { dir = p.down; focus(p.r + "," + p.c); });
          p.li = li;
          ol.appendChild(li);
        });
        col.appendChild(ol);
        clues.appendChild(col);
      });
      function wordAt(key, down) {
        var rc = key.split(",").map(Number);
        return G.placed.filter(function (p) { return p.down === down && (down ? p.c === rc[1] && rc[0] >= p.r && rc[0] < p.r + p.word.length : p.r === rc[0] && rc[1] >= p.c && rc[1] < p.c + p.word.length); })[0];
      }
      function light(key) {
        var w = wordAt(key, dir) || wordAt(key, !dir);
        if (w && w.down !== dir) dir = w.down;
        active = w;
        each(board.querySelectorAll(".cell"), function (x) { x.classList.remove("lit", "here"); });
        G.placed.forEach(function (p) { if (p.li) p.li.classList.toggle("on", p === w); });
        if (!w) return;
        for (var k = 0; k < w.word.length; k++) inputs[(w.r + (w.down ? k : 0)) + "," + (w.c + (w.down ? 0 : k))].parentNode.classList.add("lit");
        inputs[key].parentNode.classList.add("here");
      }
      function focus(key) { if (inputs[key]) { inputs[key].focus(); inputs[key].select(); light(key); } }
      function step(key, by) {
        var rc = key.split(",").map(Number);
        return (rc[0] + (dir ? by : 0)) + "," + (rc[1] + (dir ? 0 : by));
      }
      board.addEventListener("click", function (e) {
        var inp = e.target.closest("input");
        if (!inp) return;
        if (active && document.activeElement === inp && inp.dataset.k === board.dataset.last && wordAt(inp.dataset.k, !dir)) dir = !dir;
        board.dataset.last = inp.dataset.k;
        light(inp.dataset.k);
      });
      board.addEventListener("focusin", function (e) { if (e.target.dataset.k) light(e.target.dataset.k); });
      board.addEventListener("input", function (e) {
        var inp = e.target, v = inp.value.toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
        inp.value = v;
        R.answers[inp.dataset.k] = v || null;
        if (v) { var nx = step(inp.dataset.k, 1); if (inputs[nx]) focus(nx); }
        refreshHud();
      });
      board.addEventListener("keydown", function (e) {
        var k = e.target.dataset.k;
        if (!k) return;
        var moves = { ArrowRight: [false, 1], ArrowLeft: [false, -1], ArrowDown: [true, 1], ArrowUp: [true, -1] };
        if (moves[e.key]) {
          e.preventDefault();
          dir = moves[e.key][0];
          var nx = step(k, moves[e.key][1]);
          if (inputs[nx]) focus(nx); else light(k);
        } else if (e.key === "Backspace" && !e.target.value) {
          var pv = step(k, -1);
          if (inputs[pv]) { e.preventDefault(); inputs[pv].value = ""; R.answers[pv] = null; focus(pv); refreshHud(); }
        }
      });
      wrap.appendChild(board);
      wrap.appendChild(clues);
      body.appendChild(wrap);
    }

    /* ---------------------------------------------------------- sort into groups */
    function drawSort(R, body) {
      var d = R.def, held = null;
      var tray = h("div", "xq-tray");
      var bins = h("div", "xq-bins");
      bins.style.setProperty("--n", d.groups.length);
      function chip(i) {
        var b = h("button", "xq-chip", d.items[i].t + mkTag(R.each[i]));
        b.type = "button";
        b.dataset.i = i;
        b.draggable = true;
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          /* holding an item and tapping one already in a group: the held item goes into that group */
          var slot = b.parentNode;
          if (held && held !== b && slot && slot.classList.contains("xq-slot")) { drop(slot, +slot.dataset.g); return; }
          hold(held === b ? null : b);
        });
        b.addEventListener("dragstart", function (e) { hold(b); e.dataTransfer.setData("text/plain", String(i)); });
        return b;
      }
      function hold(b) {
        if (held) held.classList.remove("held");
        held = b;
        if (held) held.classList.add("held");
        wrap.classList.toggle("holding", !!held);
      }
      function drop(target, g) {
        if (!held) return;
        var i = +held.dataset.i, from = held.getBoundingClientRect();
        R.answers[i] = g;
        target.appendChild(held);
        if (!reduce) {
          var to = held.getBoundingClientRect();
          held.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px)" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.3,1.1)" });
        }
        hold(null);
        trayEmpty();
        refreshHud();
      }
      function trayEmpty() { tray.classList.toggle("empty", !tray.querySelector(".xq-chip")); }
      R.items.forEach(function (i) { if (R.answers[i] == null) tray.appendChild(chip(i)); });
      d.groups.forEach(function (name, g) {
        var bin = h("div", "xq-bin");
        bin.innerHTML = "<h3>" + name + "</h3>";
        var slot = h("div", "xq-slot");
        slot.dataset.g = g;
        R.items.forEach(function (i) { if (R.answers[i] === g) slot.appendChild(chip(i)); });
        bin.appendChild(slot);
        bin.addEventListener("click", function () { drop(slot, g); });
        bin.addEventListener("dragover", function (e) { e.preventDefault(); bin.classList.add("over"); });
        bin.addEventListener("dragleave", function () { bin.classList.remove("over"); });
        bin.addEventListener("drop", function (e) { e.preventDefault(); bin.classList.remove("over"); drop(slot, g); });
        bins.appendChild(bin);
      });
      tray.addEventListener("click", function () {
        if (!held || held.parentNode === tray) return;
        var i = +held.dataset.i;
        R.answers[i] = null;
        tray.appendChild(held);
        hold(null);
        trayEmpty();
        refreshHud();
      });
      var wrap = h("div", "xq-sort");
      wrap.appendChild(h("p", "xq-hint", "Tap an item, then tap its group. Tap a placed item and then the tray to take it back."));
      wrap.appendChild(tray);
      wrap.appendChild(bins);
      body.appendChild(wrap);
      trayEmpty();
    }

    /* ================================================================ handing in and marking */
    function handIn() {
      var left = QUESTIONS - rounds.reduce(function (s, R) { return s + answered(R); }, 0);
      var o = { title: "Hand in your paper?", message: left + (left === 1 ? " question is" : " questions are") + " still unanswered. Unanswered questions get no mark.", confirmLabel: "Hand in", cancelLabel: "Keep going" };
      /* on an Arabic page the dialog (theme.js) gets its words in Arabic first (engine/i18n-ar.js) */
      if (window.ForlabI18n) ["title", "message", "confirmLabel", "cancelLabel"].forEach(function (k) { o[k] = window.ForlabI18n.t(o[k]); });
      var ask = left > 0 && window.ForlabUI ? window.ForlabUI.confirm(o) : Promise.resolve(true);
      ask.then(function (yes) { if (yes) mark(); });
    }
    function mark() {
      if (done) return;
      done = true;
      clearInterval(tick);
      var time = Date.now() - startedAt;
      var review = [], score = 0;
      var per = rounds.map(function (R) {
        var d = R.def, got = 0, items = [];
        if (d.type === "choice") d.items.forEach(function (it, n) {
          var ok = R.answers[n] === it.answer; if (ok) got += R.each[n];
          items.push({ mk: R.each[n], ok: ok, q: it.q, you: R.answers[n] == null ? null : it.options[R.answers[n]], right: it.options[it.answer], why: it.why });
        });
        if (d.type === "spot") d.items.forEach(function (it, n) {
          var t = tokens(it.text), wrong = spanOf(t, it.wrong), you = R.answers[n], ok = spotRight(it, t, you); if (ok) got += R.each[n];
          items.push({ mk: R.each[n], ok: ok, q: t.map(function (w, wi) {
              return (wi === wrong.a ? "<mark>" : "") + esc(w) + (wi === wrong.b ? "</mark>" : "");
            }).join(" "), you: you ? spanText(t, you) : null, right: "“" + esc(it.wrong) + "” " + NEXT_ARROW + " “" + esc(it.fix) + "”", why: it.why });
        });
        if (d.type === "crossword") R.grid.placed.map(function (p, k) { return { p: p, k: k }; }).sort(function (a, b) { return (a.p.down - b.p.down) || a.p.n - b.p.n; }).forEach(function (x) {
          var p = x.p, guess = wordGuess(R, p), ok = guess === p.word; if (ok) got += R.each[x.k];
          items.push({ mk: R.each[x.k], ok: ok, q: p.n + (p.down ? " down" : " across") + ": " + p.clue, you: guess.trim() ? guess.replace(/ /g, "·") : null, right: p.word, why: "" });
        });
        if (d.type === "sort") d.items.forEach(function (it, i) {
          var ok = R.answers[i] === it.g; if (ok) got += R.each[i];
          items.push({ mk: R.each[i], ok: ok, q: it.t, you: R.answers[i] == null ? null : d.groups[R.answers[i]], right: d.groups[it.g], why: it.why || "" });
        });
        score += got;
        review.push({ name: d.name, level: d.level, marks: R.marks, items: items });
        return { name: d.name, level: d.level, got: got, of: R.marks };
      });
      var pct = Math.round(score / GRAND * 100);
      var verdict = pct >= 90 ? "Outstanding" : pct >= 75 ? "Very good" : pct >= 60 ? "Good" : pct >= 50 ? "A pass" : "Keep practising";
      var prev = lsGet(BEST);
      /* games can differ in size (drawn rounds), so the best is the best share of marks */
      var isBest = !prev || !prev.total || score / GRAND > prev.score / prev.total;
      if (isBest) lsSet(BEST, { score: score, total: GRAND, at: Date.now() });
      /* every hand-in is kept (the latest 15) for the attempts record on the lecture list, and saved to the
         account so it is the same on every device */
      var logKey = "extra-" + META.code, logRec = lsGet("forlab:" + S.store + ":" + logKey + ":state");
      var tries = logRec && Array.isArray(logRec.attempts) ? logRec.attempts.slice() : [];
      var stamp = Date.now();
      tries.push({ s: score, t: GRAND, ms: time, at: stamp });
      logRec = { attempts: tries.slice(-15), at: stamp };
      lsSet("forlab:" + S.store + ":" + logKey + ":state", logRec);
      if (window.ForlabAccount && window.ForlabAccount.saveProgress) window.ForlabAccount.saveProgress(S.store, logKey, logRec);
      if (window.ForlabXP) {
        var gain = Math.max(30, Math.round((pct / 100) * 120)) + (isBest && prev ? 40 : 0);
        window.ForlabXP.earn("xq:" + XC, gain, isBest && prev ? "Extra quiz · New best!" : "Extra quiz completed", { repeat: true });
      }

      m.innerHTML =
        "<section class='xq-result'>" +
          "<div class='xq-score'>" +
            "<svg viewBox='0 0 120 120' class='ring' aria-hidden='true'><circle cx='60' cy='60' r='52' class='ring-bg'/><circle cx='60' cy='60' r='52' class='ring-fg' style='--pct:" + pct + "'/></svg>" +
            "<div class='xq-mark'><b data-to='" + score + "'>0</b><span>/ " + GRAND + "</span></div>" +
            "<div class='xq-stamp" + (pct >= 50 ? "" : " low") + "'>" + verdict + "</div>" +
          "</div>" +
          "<div class='xq-sum'><p class='xq-kicker'>Lecture " + META.code + " · Extra quiz</p><h1>" + pct + "%</h1>" +
            "<p>Time " + mmss(time) + (isBest && prev ? " · <b>a new best</b> (before: " + bestText(prev) + ")" : prev ? " · your best is " + bestText(prev) : "") + "</p>" +
            "<ul class='xq-bars'>" + per.map(function (p) {
              return "<li><span>" + esc(p.name) + " <i class='lvl lvl-" + esc(p.level.toLowerCase()) + "'>" + esc(p.level) + "</i></span><span class='xq-meter'><span style='--w:" + (p.of ? p.got / p.of : 0) + "'></span></span><b>" + p.got + " / " + p.of + "</b></li>";
            }).join("") + "</ul>" +
            "<div class='xq-again'><a class='btn ghost' href='#review'>Review the answers</a><button class='btn' type='button' onclick='location.reload()'>Play again</button><a class='btn ghost' href='../'>Back to the lecture</a></div>" +
          "</div>" +
        "</section>" +
        "<section class='xq-review' id='review'><h2>Answers and explanations</h2>" + review.map(function (r) {
          return "<div class='xq-rv'><h3>" + esc(r.name) + " <small class='xq-mk'>" + marksWord(r.marks) + "</small> <i class='lvl lvl-" + esc(r.level.toLowerCase()) + "'>" + esc(r.level) + "</i></h3><ol>" + r.items.map(function (it) {
            return "<li class='" + (it.ok ? "ok" : "no") + "'><span class='xq-pts'>" + (it.ok ? it.mk : 0) + " / " + marksWord(it.mk) + "</span><p class='q'>" + it.q + "</p>" +
              "<p class='a'><span class='tag'>" + (it.ok ? "Right" : it.you == null ? "Not answered" : "Your answer") + "</span>" + (it.ok ? "" : (it.you == null ? "" : "<s>" + esc(String(it.you).replace(/<[^>]+>/g, "")) + "</s>")) +
              (it.ok ? "<b>" + it.right + "</b>" : "<b>" + it.right + "</b>") + "</p>" + (it.why ? "<p class='xq-why'>" + it.why + "</p>" : "") + "</li>";
          }).join("") + "</ol></div>";
        }).join("") + "</section>";
      /* the number counts up, the ring draws itself */
      var b = m.querySelector(".xq-mark b"), to = score, t0 = performance.now();
      if (reduce) b.textContent = to;
      else (function up(t) { var k = Math.min(1, (t - t0) / 1100); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(up); })(t0);
      window.scrollTo(0, 0);
    }
  }
})();
