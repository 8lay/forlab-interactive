  /* ------------------------------------------------------------------ blocks */
  var B = {};

  B.p = function (b) { return h("p", "lead rv", b.html); };
  B.sub = function (b) { var d = h("div", "rv"); add(d, h("h3", "sub", b.html)); if (b.hint) add(d, h("p", "hint", b.hint)); return d; };
  B.list = function (b) { var ul = bullets(b.items); stagger(ul.children, 50); return ul; };
  B.chips = function (b) {
    var d = h("div", "chips rv");
    b.items.forEach(function (t) { add(d, h("span", "chip", t)); });
    return d;
  };

  function cardPlain(s) {
    return String(s || "")
      .replace(/\[\[([\s\S]+?)::([\s\S]+?)\]\]/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function makeCard(c) {
    var card = h("div", "card" + (c.tone ? " t-" + c.tone : ""));
    var head = h("div", "card-head");
    if (c.icon) add(head, h("div", "ico", ico(c.icon)));
    add(head, h("h3", null, c.title));
    add(card, head);
    if (c.html) add(card, h("p", null, c.html));
    if (c.list) add(card, bullets(c.list));
    if (c.foot) add(card, h("p", null, c.foot));
    return card;
  }

  B.cards = function (b) {
    var cols = b.cols || 3;
    var items = b.items || [];
    var hasList = items.some(function (c) { return c.list && c.list.length; });
    var maxLen = items.reduce(function (m, c) {
      var len = cardPlain(c.html).length +
        (c.list ? c.list.reduce(function (s, li) { return s + cardPlain(li).length; }, 0) : 0) +
        cardPlain(c.foot).length;
      return Math.max(m, len);
    }, 0);

    /* Dense 3+ column groups render as a full-width Tabbed Spotlight Deck with a
       "Show all" stacked view toggle so cards never collapse into narrow columns.
       All card <p>/<li> nodes stay in the DOM in original order for trace parity. */
    if (cols >= 3 && items.length >= 2 && items.length <= 5 && (hasList || maxLen >= 115)) {
      var deck = h("div", "cards-deck rv");
      var bar = h("div", "cards-deck-bar");
      var tabs = h("div", "cards-tabs");
      tabs.setAttribute("role", "tablist");
      var allBtn = button("cards-all-btn", "Show all");
      allBtn.setAttribute("aria-pressed", "false");
      add(bar, tabs, allBtn);

      var stage = h("div", "cards-deck-stage");
      var cards = [];
      var tabBtns = [];

      items.forEach(function (c, i) {
        var tab = button("cards-tab" + (c.tone ? " t-" + c.tone : ""));
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", i === 0 ? "true" : "false");
        tab.tabIndex = i === 0 ? 0 : -1;
        add(tab, h("span", "cards-tab-dot"), h("span", "cards-tab-lbl", esc(cardPlain(c.title))));
        tab.addEventListener("click", function () { activate(i); });
        tab.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            var next = (i + 1) % items.length;
            activate(next);
            tabBtns[next].focus();
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            var prev = (i - 1 + items.length) % items.length;
            activate(prev);
            tabBtns[prev].focus();
          }
        });
        add(tabs, tab);
        tabBtns.push(tab);

        var card = makeCard(c);
        card.dataset.idx = String(i);
        card.setAttribute("role", "tabpanel");
        if (i === 0) card.classList.add("is-active");
        add(stage, card);
        cards.push(card);
      });

      var foot = h("div", "cards-deck-foot");
      var count = h("span", "cards-deck-count");
      var nav = h("div", "cards-deck-nav");
      var prevBtn = button("cards-step-btn", "← Prev");
      var nextBtn = button("cards-step-btn", "Next →");
      add(nav, prevBtn, nextBtn);
      add(foot, count, nav);

      var cur = 0;
      function syncNav() {
        count.textContent = (cur + 1) + " of " + items.length;
        prevBtn.disabled = cur === 0;
        nextBtn.disabled = cur === items.length - 1;
      }
      function activate(i) {
        cur = i;
        if (deck.classList.contains("is-all")) {
          deck.classList.remove("is-all");
          allBtn.setAttribute("aria-pressed", "false");
          allBtn.textContent = "Show all";
        }
        tabBtns.forEach(function (t, j) {
          var on = j === i;
          t.classList.toggle("on", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
        });
        cards.forEach(function (card, j) {
          card.classList.toggle("is-active", j === i);
        });
        syncNav();
      }
      tabBtns[0].classList.add("on");
      syncNav();

      prevBtn.addEventListener("click", function () { if (cur > 0) activate(cur - 1); });
      nextBtn.addEventListener("click", function () { if (cur < items.length - 1) activate(cur + 1); });
      allBtn.addEventListener("click", function () {
        var on = deck.classList.toggle("is-all");
        allBtn.setAttribute("aria-pressed", on ? "true" : "false");
        allBtn.textContent = on ? "One at a time" : "Show all";
        tabBtns.forEach(function (t, j) {
          t.classList.toggle("on", !on && j === cur);
          t.setAttribute("aria-selected", !on && j === cur ? "true" : "false");
        });
      });

      deck._activate = activate;
      add(deck, bar, stage, foot);
      return deck;
    }

    var effCols = cols >= 4 ? 2 : cols;
    var g = h("div", "cards c" + effCols + (effCols === 2 && (maxLen >= 210 || hasList) ? " is-dense" : ""));
    var quadTones = items.length === 4 ? ["", "blue", "mint", "sun"] : null;
    items.forEach(function (c, i) {
      var item = quadTones && c.tone !== "dark" ? Object.assign({}, c, { tone: quadTones[i] }) : c;
      add(g, makeCard(item));
    });
    stagger(g.children, 70);
    return g;
  };

  B.stats = function (b) {
    var g = h("div", "stats" + (b.cols ? " s" + b.cols : ""));
    b.items.forEach(function (s) {
      var d = h("div", "stat");
      var big = h("div", "big", s.big);
      if (s.count) { big.dataset.to = s.count.to; big.dataset.dec = s.count.dec || 0; big.dataset.suffix = s.count.suffix || ""; if (/\d,\d/.test(s.big)) big.dataset.sep = "1"; big.textContent = (0).toFixed(s.count.dec || 0) + (s.count.suffix || ""); }
      add(d, big, h("p", null, s.html), s.src ? h("small", null, s.src) : null);
      add(g, d);
    });
    stagger(g.children, 90);
    return g;
  };

  B.table = function (b) {
    var w = h("div", "table-wrap rv" + (b.plain ? " plain" : ""));
    var t = h("table"), th = h("thead"), tr = h("tr"), tb = h("tbody");
    b.head.forEach(function (c) { add(tr, h("th", null, c)); });
    add(th, tr);
    b.rows.forEach(function (r) {
      var row = h("tr");
      /* each cell knows its column's heading, so a narrow Arabic page can show a row as a card (lecture.css) */
      r.forEach(function (c, i) { var td = h("td", null, c); if (b.head[i] != null) td.setAttribute("data-th", plainOf(b.head[i])); add(row, td); });
      add(tb, row);
    });
    add(t, th, tb); add(w, t);
    return w;
  };

  var CALL = { tip: ["bulb", ""], warn: ["warn", "warn"], info: ["info", "info"], teacher: ["cap", "teacher"], todo: ["list", "todo"], guide: ["pencil", "guide"], plus: ["plus", "plus"] };
  B.callout = function (b) {
    var k = CALL[b.tone || "tip"];
    var d = h("div", "callout rv " + k[1] + (b.title ? " has-head" : ""));
    var ic = h("div", "ico", ico(b.icon || k[0]));
    var body = h("div", "co-body");
    if (b.html) add(body, h("p", null, b.html));
    if (b.steps) { var ol = h("ol"); b.steps.forEach(function (s) { add(ol, h("li", null, s)); }); add(body, ol); }
    if (b.list) add(body, bullets(b.list));
    if (b.foot) add(body, h("p", null, b.foot));
    if (b.title) {
      var head = h("div", "co-head");
      add(head, ic, h("h4", null, b.title));
      add(d, head, body);
    } else {
      add(d, ic, body);
    }
    return d;
  };

  B.toasts = function (b) {
    var g = h("div", "toasts");
    b.items.forEach(function (m) {
      var t = h("div", "toast");
      add(t, h("div", "ico", ico(m.icon || "chat")), h("div", null, m.text + (m.note ? "<small>" + m.note + "</small>" : "")));
      add(g, t);
    });
    stagger(g.children, 80);
    return g;
  };

  /* code with a clickable legend: lines are arrays of [text, kind] */
  B.code = function (b) {
    var box = h("div", "codebox");
    var pre = h("pre", "code");
    pre.setAttribute("data-inview", "in");
    b.lines.forEach(function (line, i) {
      var ln = h("span", "ln");
      ln.style.setProperty("--d", i * 130 + "ms");
      line.forEach(function (tok) {
        var s = h("span", tok[1] ? "tk tk-" + tok[1] : "pl");
        s.textContent = tok[0];
        if (tok[1]) s.dataset.k = tok[1];
        add(ln, s);
      });
      add(pre, ln);
    });
    var lg = h("div", "legend");
    function focus(k, btn) {
      var on = btn.classList.contains("on");
      each(lg.children, function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      each(pre.querySelectorAll(".tk"), function (t) { t.classList.toggle("hot", !on && t.dataset.k === k); });
      pre.classList.toggle("focus", !on);
      if (!on) { btn.classList.add("on"); btn.setAttribute("aria-pressed", "true"); }
    }
    b.legend.forEach(function (g) {
      var btn = button();
      btn.setAttribute("aria-pressed", "false");
      add(btn, h("span", "dot"), h("span", null, "<b>" + g.title + "</b><span class='tx'>" + g.html + "</span>"));
      btn.firstChild.style.background = g.color;
      btn.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; focus(g.k, btn); });
      add(lg, btn);
    });
    stagger(lg.children, 70, 150);
    add(box, pre, lg);
    return box;
  };

  /* tap-to-reveal answers */
  /* a long list of short prompts (abbreviations, numbers to say aloud, short sums) is drawn as a grid of tiles */
  function revealTiles(b) {
    return !b.style && b.items.length >= 5 && b.items.every(function (it) { return String(it.q).replace(/<[^>]+>/g, "").length <= 28; });
  }
  /* what a "say it" tile speaks: the item's own "say", or the bold parts of its answer */
  function revealSpeech(it) {
    if (it.say) return it.say;
    var d = document.createElement("div"), out = [];
    d.innerHTML = it.a;
    each(d.querySelectorAll("b"), function (x) { out.push(x.textContent); });
    return out.length ? out.join(". Or: ") : d.textContent;
  }
  B.reveal = function (b) {
    var wrap = h("div", "reveal");
    var tiles = revealTiles(b);
    var list = h("div", "reveal-list" + (tiles ? " rv-tiles" : ""));
    var cta = b.cta || "Show answer";
    b.items.forEach(function (it, i) {
      var spoken = tiles && it.n === "🔊";
      var btn = button("reveal-item" + (b.style ? " " + b.style : "") + (tiles ? " rv-tile" + (/^[\s\d#.,·²³⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₈₁₆x×A-F+\-]+$/.test(String(it.q).replace(/<[^>]+>/g, "")) ? " rv-num" : "") : "") + (spoken ? " rv-say" : ""));
      btn.setAttribute("aria-expanded", "false");
      var label = it.n != null ? ico(it.n) : (i + 1);
      btn.innerHTML = notes("<span class='reveal-q'><span class='n'>" + label + "</span><span class='qt'>" + it.q + "</span><span class='tog'>" + cta + "</span></span>" +
        "<span class='reveal-a'><span><span class='ans'>" + it.a + "</span></span></span>");
      btn.addEventListener("pointerdown", function (e) { btn._down = [e.clientX, e.clientY]; });
      btn.addEventListener("click", function (e) {
        if (e.target.closest(".mn")) return;
        /* selecting text in the question or answer (to note or highlight it) ends in a click: keep the row as it is.
           A drag of more than a few pixels, or a selection inside the row (the browser's or the page's own), is not a tap. */
        var down = btn._down; btn._down = null;
        if (e.detail && down && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) return;
        var sel = window.getSelection && window.getSelection(), kept = window.ForlabSelection && window.ForlabSelection.range();
        var r = kept || (sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0) : null);
        if (r && !r.collapsed && btn.contains(r.commonAncestorContainer)) return;
        var open = btn.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".tog").textContent = open ? "Hide" : cta;
        /* a "say it" tile says the answer as it opens (not while "Reveal all" opens every tile) */
        if (spoken && open && !wrap.classList.contains("rv-all-busy") && window.ForlabVoice) window.ForlabVoice.say(esc(revealSpeech(it)), btn);
        if (spoken && !open && window.ForlabVoice && window.ForlabVoice.stop) window.ForlabVoice.stop();
        if (syncAll) syncAll();
      });
      add(list, btn);
    });
    stagger(list.children, 50);
    /* "Show all" sits above the list, on the right, and always says what it will do: "Hide all" once every item is
       open, whether they were opened one by one or all at once */
    var syncAll = null;
    if (b.items.length > 2) {
      var all = button("reveal-all rv", "");
      syncAll = function () {
        var anyClosed = !!list.querySelector(".reveal-item:not(.open)");
        all.innerHTML = svg(anyClosed ? "eye" : "eye-off") + "<span>" + (anyClosed ? "Show all" : "Hide all") + "</span>";
        all.setAttribute("aria-pressed", anyClosed ? "false" : "true");
      };
      all.addEventListener("click", function () {
        var anyClosed = list.querySelector(".reveal-item:not(.open)");
        wrap.classList.add("rv-all-busy");
        each(list.children, function (x) { if (!!anyClosed !== x.classList.contains("open")) x.click(); });
        wrap.classList.remove("rv-all-busy");
        syncAll();
      });
      syncAll();
      add(wrap, h("div", "reveal-bar"));
      add(wrap.lastChild, all);
    }
    add(wrap, list);
    return wrap;
  };

  function tally(wrap, total) {
    if (total < 3) return function () {};
    var t = h("p", "tally"), done = 0, right = 0;
    t.setAttribute("aria-live", "polite");
    add(wrap, t);
    return function (ok) {
      done++; if (ok) right++;
      t.innerHTML = "<b>" + right + "</b> of " + done + " correct" + (done === total ? (right === total ? " — all right." : " — reread the ones you missed.") : " · " + (total - done) + " to go");
    };
  }

  /* choose-an-option practice with instant feedback */
  B.pick = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div");
    var list = h("div", "pick-list");
    add(wrap, list);
    var count = tally(wrap, b.items.length);
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      /* a single question is not a list: no number */
      add(d, h("p", "pq", (b.items.length > 1 ? "<span class='n'>" + (it.n != null ? ico(it.n) : i + 1) + "</span>" : "") + "<span>" + it.q + "</span>"));
      var opts = h("div", "opts");
      var why = h("div", "why", "<div><p></p></div>");
      why.setAttribute("aria-live", "polite");
      it.options.forEach(function (o, oi) {
        var btn = button("opt", o);
        btn.addEventListener("click", function () {
          var ok = oi === it.answer;
          each(opts.children, function (x, xi) { x.disabled = true; if (xi === it.answer) x.classList.add("correct"); });
          if (!ok) btn.classList.add("wrong");
          why.querySelector("p").innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + (it.why || ""));
          why.classList.add("show");
          count(ok);
          if (typeof hitStreak === "function") hitStreak(ok);
          record(ctx + "." + i, ok);
        });
        add(opts, btn);
      });
      add(d, opts, why);
      add(list, d);
    });
    stagger(list.children, 50);
    return wrap;
  };

  /* type-the-answer practice */
  function norm(s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/[.\s]+$/g, "").replace(/\s+/g, " ").trim(); }
  /* A number answer (binary, octal, decimal or hex) is right whatever its spacing (011 010 110), and with extra
     zeros at the front (011010110 for 11010110) when the answer itself has none. An answer written to a fixed width
     (00000101) keeps its zeros, and a different base subscript or prefix (₈ for ₂, 0x for 0b) is still wrong. */
  function numParts(s) {
    var m = /^(0x|0b|0o)?([0-9a-f]+)([₀-₉]*)$/i.exec(String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, ""));
    return m ? { pre: (m[1] || "").toLowerCase(), d: m[2].toLowerCase(), sub: m[3] } : null;
  }
  function sameNumber(answer, typed) {
    var a = numParts(answer), t = numParts(typed);
    if (!a || !t || !/\d/.test(a.d)) return false;
    if (t.sub && a.sub && t.sub !== a.sub) return false;
    if (t.pre && a.pre && t.pre !== a.pre) return false;
    if (t.sub && !a.sub && !t.pre) return false;
    return /^0./.test(a.d) ? t.d === a.d : t.d.replace(/^0+(?=.)/, "") === a.d;
  }
  /* Type the answer, plainly: a question, a box and a Check button. Used on the pages of an Arabic subject, where the
     terminal below (English prompts, a left-to-right command line) does not fit. An Arabic answer is compared without
     diacritics or tatweel, and with the letters people type either way made the same: أ إ آ ٱ → ا, ة → ه, ى → ي.
     A right answer counts once; "Show the answer" counts as missed. */
  function arNorm(s) {
    return String(s).replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[؟?!.،,؛;:«»"'()]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function typePlain(b) {
    var ctx = CTX, items = b.items || [], total = items.length;
    practiceTotal += total;
    var wrap = h("div", "ty rv"), count = tally(wrap, total), recorded = {};
    items.forEach(function (it, i) {
      var card = h("div", "ty-item"), row = h("div", "ty-row"), fb = h("p", "ty-fb");
      fb.setAttribute("aria-live", "polite");
      var inp = h("input", "ty-in");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
      inp.setAttribute("dir", "auto"); inp.setAttribute("autocapitalize", "off"); inp.setAttribute("enterkeyhint", "go");
      inp.placeholder = b.placeholder || "Type the answer";
      inp.setAttribute("aria-label", "Your answer for question " + (i + 1));
      var go = button("btn sm", "Check"), show = button("btn sm ghost", "Show the answer");
      function once(ok) { if (recorded[i]) return; recorded[i] = true; count(ok); if (typeof hitStreak === "function") hitStreak(ok); record(ctx + "." + i, ok); }
      function finish() { inp.disabled = true; go.disabled = true; show.hidden = true; }
      function check() {
        var v = inp.value;
        if (!arNorm(v)) { inp.focus(); return; }
        var ok = (it.answers || []).some(function (a) { return arNorm(a) === arNorm(v) || sameNumber(a, v.trim()); });
        card.classList.toggle("ok", ok); card.classList.toggle("no", !ok);
        if (ok) { once(true); finish(); fb.innerHTML = "<b>Right.</b> " + (it.why || ""); }
        else fb.innerHTML = "<b>Not yet.</b> Try again, or show the answer.";
      }
      go.addEventListener("click", check);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); check(); } });
      show.addEventListener("click", function () {
        once(false); finish(); card.classList.remove("ok"); card.classList.add("no");
        fb.innerHTML = "<b>The answer:</b> " + esc(String((it.answers || [""])[0])) + (it.why ? " " + it.why : "");
      });
      add(row, inp, go, show);
      add(card, h("p", "ty-q", notes(it.q)), row, fb);
      add(wrap, card);
    });
    return wrap;
  }

  B.type = function (b) {
    if (S.lang === "ar") return typePlain(b);
    var ctx = CTX;
    var items = b.items || [];
    var total = items.length;
    /* single: true (one question on its own): no question count, points or streak, and the result stays on screen */
    var single = !!b.single && total === 1;
    practiceTotal += total;
    var wrap = h("div", "tt-wrap rv");
    var count = tally(wrap, total);
    var recorded = {};

    var rawUser = (window.ForlabAccount && window.ForlabAccount.user && window.ForlabAccount.user()) || "student";
    var handle = String(rawUser).toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 16) || "student";
    var dirName = "~/lecture-" + (L && L.code ? L.code : "practice");
    var placeholder = b.placeholder || "type your answer…";

    var term = h("section", "tt-term");
    term.setAttribute("aria-label", "Interactive Linux terminal exercise");

    var bar = h("div", "tt-bar");
    bar.innerHTML =
      "<div class='tt-dots' aria-hidden='true'><span class='tt-dot tt-r'></span><span class='tt-dot tt-y'></span><span class='tt-dot tt-g'></span></div>" +
      "<div class='tt-title'><b>" + esc(handle) + "@forlab</b>: " + esc(dirName) + "<span class='tt-title-sh'> — bash</span></div>" +
      "<div class='tt-live'><i></i><span>LIVE</span></div>";

    var screen = h("div", "tt-screen");
    screen.setAttribute("aria-live", "polite");
    screen.title = "Click to type at the prompt";

    var foot = h("div", "tt-foot");
    var footLeft = h("div", "tt-foot-cmds");
    footLeft.innerHTML =
      "<span class='tt-foot-key'><kbd>Enter</kbd> check</span>" +
      "<button type='button' class='tt-chip' data-cmd='skip'>skip</button>" +
      "<button type='button' class='tt-chip' data-cmd='restart'>restart</button>";
    var timerEl = h("span", "tt-timer", "00:00 · UTF-8 · bash 5.2");
    add(foot, footLeft, timerEl);

    add(term, bar, screen, foot);
    wrap.insertBefore(term, wrap.firstChild);

    var idx = 0, score = 0, streak = 0, bestStreak = 0, attempts = 0;
    var finished = false, waitingNext = false, results = [];
    var seconds = 0, timerId = 0, nextTimer = 0, started = false;
    var liveEl = bar.querySelector(".tt-live");
    var liveLabel = bar.querySelector(".tt-live span");

    function startTimer() {
      if (started) return;
      started = true;
      timerId = setInterval(function () {
        seconds++;
        var m = String(Math.floor(seconds / 60)).padStart(2, "0");
        var s = String(seconds % 60).padStart(2, "0");
        timerEl.textContent = m + ":" + s + " · UTF-8 · bash 5.2";
      }, 1000);
    }
    function stopTimer() { if (timerId) { clearInterval(timerId); timerId = 0; } }
    function clearNext() { if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; } }
    function scrollDown() { screen.scrollTop = screen.scrollHeight; }
    function clearScreen() { screen.innerHTML = ""; screen.scrollTop = 0; }
    function print(html, cls) {
      var p = h("p", "tt-line" + (cls ? " " + cls : ""));
      p.innerHTML = html;
      screen.appendChild(p);
      scrollDown();
      return p;
    }
    function progressBar(doneCount) {
      var slots = Math.min(total, 12);
      var filled = total ? Math.round((doneCount / total) * slots) : 0;
      return "[" + "█".repeat(filled) + "░".repeat(Math.max(0, slots - filled)) + "]";
    }
    function printStatus() {
      var cur = Math.min(idx + 1, total);
      print(
        "<span class='tt-bar-ascii'>" + progressBar(results.length) + "</span> " +
        "<b class='tt-nw'>" + cur + " / " + total + "</b>  ·  <span class='tt-nw'>score: <b>" + score + " / " + (total * 10) + " pts</b></span>" +
        (streak > 0 ? "  ·  <span class='tt-nw'>streak: <b class='tt-ok'>" + streak + "</b></span>" : ""),
        "tt-status"
      );
    }
    function printRule() {
      print("────────────────────────────────────────────────────────", "tt-rule");
    }
    function formatQ(raw) {
      var html = notes(raw);
      /* style runs of 3+ underscores outside tags */
      html = html.replace(/(<[^>]+>)|(_{3,})/g, function (m, tag, blanks) {
        return tag ? tag : "<span class='tt-blank'>_______</span>";
      });
      /* highlight trailing plain-text parenthetical cue like (secure) or (check) */
      html = html.replace(/(\([^()<>]{1,42}\))(\s*)$/, "<span class='tt-cue'>$1</span>$2");
      return html;
    }
    function formatFilled(raw, answer, isMiss) {
      var html = notes(raw);
      var cls = isMiss ? "tt-warn" : "tt-filled";
      if (/_{3,}/.test(html)) {
        html = html.replace(/(<[^>]+>)|(_{3,})/, function (m, tag) {
          return tag ? tag : "<span class='" + cls + "'>" + esc(answer) + "</span>";
        });
        /* strip trailing root-word cue like (secure) or <i>(program)</i> once filled in */
        html = html.replace(/\s*(?:<i>\([^()<>]{1,42}\)<\/i>|\([^()<>]{1,42}\))\s*$/, "");
        return html;
      }
      return html + " <span class='tt-dim'>→</span> <span class='" + cls + "'>" + esc(answer) + "</span>";
    }
    function currentInput() { return screen.querySelector(".tt-in"); }
    function focusInput() {
      var inp = currentInput();
      if (inp) inp.focus({ preventScroll: true });
    }
    function removePrompt() {
      var old = screen.querySelector(".tt-prompt-row.tt-live-row");
      if (old) old.remove();
    }
    function freezePrompt(typed) {
      var row = screen.querySelector(".tt-prompt-row.tt-live-row");
      if (!row) return;
      row.classList.remove("tt-live-row");
      row.innerHTML =
        "<span class='tt-ps'>" + esc(handle) + "@forlab<span>:~$</span></span>" +
        "<span class='tt-typed'>" + esc(typed) + "</span>";
    }
    function createPrompt(shouldFocus, customPlaceholder) {
      removePrompt();
      var row = h("div", "tt-prompt-row tt-live-row");
      row.innerHTML = "<span class='tt-ps'>" + esc(handle) + "@forlab<span>:~$</span></span>";
      var inp = h("input", "tt-in");
      inp.type = "text";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.setAttribute("autocapitalize", "off");
      /* phone keyboards show "Next" and jump to the next text box on the page; "go" makes the key send Enter */
      inp.setAttribute("enterkeyhint", "go");
      inp.setAttribute("aria-label", finished ? "Terminal command (type restart)" : "Your answer for question " + (idx + 1));
      inp.placeholder = customPlaceholder || (finished ? "type restart…" : placeholder);
      inp.addEventListener("input", startTimer);
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          if (waitingNext) { advanceNow(); return; }
          if (finished) handleFinishCmd(inp.value);
          else handleSubmit(inp.value);
        }
      });
      row.appendChild(inp);
      screen.appendChild(row);
      scrollDown();
      if (shouldFocus) setTimeout(function () { inp.focus({ preventScroll: true }); }, 20);
      return row;
    }
    function recordOnce(itemIdx, ok) {
      if (recorded[itemIdx]) return;
      recorded[itemIdx] = true;
      count(ok);
      if (typeof hitStreak === "function") hitStreak(ok);
      record(ctx + "." + itemIdx, ok);
    }
    function advanceNow() {
      if (!waitingNext) return;
      clearNext();
      waitingNext = false;
      askQuestion(true);
    }
    function scheduleNext(ms) {
      waitingNext = true;
      print("press <span class='tt-cyan'>Enter</span> or wait for next question…", "tt-next");
      var inp = currentInput();
      if (!inp) {
        /* keep a silent focusable capture prompt so pressing Enter immediately advances */
        var row = createPrompt(true, "press Enter for next…");
        row.classList.add("tt-wait-row");
      }
      clearNext();
      nextTimer = setTimeout(advanceNow, ms);
    }

    /* after an answer: the next question, or (single) the end, with the answer left on screen */
    function afterAnswer(ms) {
      if (!single) { scheduleNext(ms); return; }
      finished = true;
      stopTimer();
      liveEl.classList.add("tt-done");
      liveLabel.textContent = "DONE";
      printRule();
      print("<span class='tt-ok'>done.</span> <span class='tt-dim'>type</span> <span class='tt-cyan'>restart</span> <span class='tt-dim'>to try again.</span>");
      createPrompt(true);
    }

    function askQuestion(shouldFocus) {
      if (idx >= total) { finish(shouldFocus); return; }
      attempts = 0;
      waitingNext = false;
      clearNext();
      clearScreen();
      var it = items[idx];
      if (idx === 0) {
        print("<span class='tt-ps-inline'>$</span> ./practice.sh <span class='tt-dim'><span class='tt-nw'>--lecture " + esc(L && L.code ? L.code : "forlab") + "</span>" + (single ? "" : " <span class='tt-nw'>--items " + total + "</span>") + "</span>", "tt-cmd");
      }
      if (!single) printStatus();
      printRule();
      print("<span class='tt-qnum'>" + (single ? "QUESTION" : "Q" + (idx + 1)) + "</span> <span class='tt-dim'>· " + esc(placeholder) + " · 2 tries</span>", "tt-qhead");
      print(formatQ(it.q), "tt-q");
      createPrompt(!!shouldFocus);
    }

    function handleSubmit(raw) {
      if (finished || waitingNext) return;
      var trimmed = String(raw || "").trim();
      if (!trimmed) { focusInput(); return; }
      startTimer();
      var low = norm(trimmed);
      freezePrompt(trimmed);

      var it = items[idx];
      var isAnswer = !!(it && it.answers.some(function (a) { return norm(a) === low || sameNumber(a, trimmed); }));
      if (!isAnswer) {
        if (low === "skip" || low === "show") { doSkip(true); return; }
        if (low === "restart" || low === "reset") { reset(true); return; }
        if (low === "help") {
          print("<span class='tt-cyan'>commands:</span> <b class='tt-white'>skip</b> (reveal answer) · <b class='tt-white'>restart</b> (start over) · <b class='tt-white'>Enter</b> (check / next)", "tt-dim");
          createPrompt(true);
          return;
        }
      }

      attempts++;
      var ok = isAnswer;
      if (ok) {
        var pts = attempts === 1 ? 10 : 5;
        var secondTry = attempts > 1;
        score += pts;
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        results.push({ ok: true, pts: pts, secondTry: secondTry });
        recordOnce(idx, true);
        print("<span class='tt-ok'>✓ CORRECT</span>" + (secondTry ? " <span class='tt-warn'>(2nd try)</span>" : "") + (single ? "" : " <span class='tt-dim'>— <span class='tt-nw'>+" + pts + " pts</span>" + (streak > 1 ? " · <span class='tt-nw'>streak " + streak + "</span>" : "") + "</span>"));
        print(formatFilled(it.q, it.answers[0]), "tt-ans");
        if (it.why) print(notes(it.why), "tt-why");
        idx++;
        afterAnswer(1850);
      } else {
        streak = 0;
        if (attempts >= 2) {
          results.push({ ok: false, pts: 0 });
          recordOnce(idx, false);
          print("<span class='tt-bad'>✗ WRONG</span> <span class='tt-dim'>— out of tries. answer:</span> <b class='tt-white'>" + esc(it.answers[0]) + "</b>");
          print(formatFilled(it.q, it.answers[0]), "tt-ans");
          if (it.why) print(notes(it.why), "tt-why");
          idx++;
          afterAnswer(2400);
        } else {
          print("<span class='tt-bad'>✗ WRONG</span> <span class='tt-warn'>— try again (1 try left · or type skip)</span>");
          var row = createPrompt(true);
          row.classList.remove("tt-shake");
          void row.offsetWidth;
          row.classList.add("tt-shake");
        }
      }
    }

    function doSkip(alreadyFrozen) {
      if (finished || waitingNext || idx >= total) return;
      startTimer();
      if (!alreadyFrozen) freezePrompt("skip");
      var it = items[idx];
      streak = 0;
      results.push({ ok: false, pts: 0, skipped: true });
      recordOnce(idx, false);
      print("<span class='tt-warn'>» SKIPPED</span> <span class='tt-dim'>— answer:</span> <b class='tt-white'>" + esc(it.answers[0]) + "</b>");
      print(formatFilled(it.q, it.answers[0]), "tt-ans");
      if (it.why) print(notes(it.why), "tt-why");
      idx++;
      afterAnswer(2200);
    }

    function finish(shouldFocus) {
      finished = true;
      waitingNext = false;
      clearNext();
      stopTimer();
      liveEl.classList.add("tt-done");
      liveLabel.textContent = "DONE";
      clearScreen();
      var okCount = results.filter(function (r) { return r.ok; }).length;
      var maxScore = total * 10;
      var pct = total ? Math.round((okCount / total) * 100) : 100;
      var verdict = score === maxScore ? "Clean sweep — every answer on the first try."
        : okCount === total ? "All correct — nice recovery on the second try."
        : pct >= 70 ? "Solid run — review any misses below."
        : "Good practice — check the answers below and run restart.";
      print("<span class='tt-ps-inline'>$</span> ./results.sh", "tt-cmd");
      printRule();
      print("RESULT: <span class='tt-nw'><span class='tt-ok'>" + okCount + " / " + total + "</span> correct</span>  ·  <span class='tt-white tt-nw'>" + score + " / " + maxScore + " pts</span>", "tt-big");
      print(esc(verdict) + " <span class='tt-dim tt-nw'>(" + timerEl.textContent.split(" ·")[0] + " · best streak: " + bestStreak + ")</span>");
      printRule();
      items.forEach(function (it, i) {
        var r = results[i] || { ok: false, pts: 0 };
        if (r.ok) {
          print("<span class='tt-ok'>✓</span> <span class='tt-dim'>" + (i + 1) + ".</span> " + formatFilled(it.q, it.answers[0], false) + " <span class='tt-dim tt-nw'>(+" + r.pts + (r.secondTry ? " · 2nd try" : "") + ")</span>");
        } else {
          print("<span class='tt-bad'>✗</span> <span class='tt-dim'>" + (i + 1) + ".</span> " + formatFilled(it.q, it.answers[0], true));
        }
      });
      printRule();
      print("<span class='tt-ok'>session complete.</span> <span class='tt-dim'>type</span> <span class='tt-cyan'>restart</span> <span class='tt-dim'>to run again.</span>");
      createPrompt(!!shouldFocus);
    }

    function handleFinishCmd(raw) {
      var trimmed = String(raw || "").trim();
      if (!trimmed) { focusInput(); return; }
      freezePrompt(trimmed);
      var low = norm(trimmed);
      if (low === "restart" || low === "reset") { reset(true); return; }
      print("<span class='tt-dim'>bash: " + esc(trimmed.split(/\s+/)[0]) + ": command not found — type</span> <span class='tt-cyan'>restart</span>");
      createPrompt(true);
    }

    function reset(shouldFocus) {
      clearNext();
      stopTimer();
      idx = 0; score = 0; streak = 0; bestStreak = 0; attempts = 0;
      finished = false; waitingNext = false; results = [];
      seconds = 0; started = false;
      timerEl.textContent = "00:00 · UTF-8 · bash 5.2";
      liveEl.classList.remove("tt-done");
      liveLabel.textContent = "LIVE";
      askQuestion(!!shouldFocus);
    }

    screen.addEventListener("click", function () {
      if (waitingNext) advanceNow();
      else focusInput();
    });
    footLeft.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-cmd]") : null;
      if (!btn) return;
      var cmd = btn.dataset.cmd;
      if (cmd === "skip") { if (waitingNext) advanceNow(); else doSkip(false); }
      else if (cmd === "restart") reset(true);
    });

    askQuestion(false);
    return wrap;
  };


