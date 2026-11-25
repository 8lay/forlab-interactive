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
    items.forEach(function (c) { add(g, makeCard(c)); });
    stagger(g.children, 70);
    return g;
  };

  B.stats = function (b) {
    var g = h("div", "stats" + (b.cols ? " s" + b.cols : ""));
    b.items.forEach(function (s) {
      var d = h("div", "stat");
      var big = h("div", "big", s.big);
      if (s.count) { big.dataset.to = s.count.to; big.dataset.dec = s.count.dec || 0; big.dataset.suffix = s.count.suffix || ""; big.textContent = (0).toFixed(s.count.dec || 0) + (s.count.suffix || ""); }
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
      r.forEach(function (c) { add(row, h("td", null, c)); });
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
    var wrap = h("div");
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
      btn.addEventListener("click", function (e) {
        if (e.target.closest(".mn")) return;
        var open = btn.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".tog").textContent = open ? "Hide" : cta;
        /* a "say it" tile says the answer as it opens (not while "Reveal all" opens every tile) */
        if (spoken && open && !wrap.classList.contains("rv-all-busy") && window.ForlabVoice) window.ForlabVoice.say(esc(revealSpeech(it)), btn);
        if (spoken && !open && window.ForlabVoice && window.ForlabVoice.stop) window.ForlabVoice.stop();
      });
      add(list, btn);
    });
    stagger(list.children, 50);
    add(wrap, list);
    if (b.items.length > 2) {
      var all = button("reveal-all rv", "Reveal all");
      all.addEventListener("click", function () {
        var anyClosed = list.querySelector(".reveal-item:not(.open)");
        wrap.classList.add("rv-all-busy");
        each(list.children, function (x) { if (!!anyClosed !== x.classList.contains("open")) x.click(); });
        wrap.classList.remove("rv-all-busy");
        all.textContent = anyClosed ? "Hide all" : "Reveal all";
      });
      add(wrap, all);
    }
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
      add(d, h("p", "pq", "<span class='n'>" + (it.n != null ? ico(it.n) : i + 1) + "</span><span>" + it.q + "</span>"));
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
  B.type = function (b) {
    var ctx = CTX;
    practiceTotal += b.items.length;
    var wrap = h("div");
    var list = h("div", "pick-list");
    add(wrap, list);
    var count = tally(wrap, b.items.length);
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      add(d, h("p", "pq", "<span class='n'>" + (i + 1) + "</span><span>" + it.q + "</span>"));
      var row = h("div", "type-row");
      var inp = h("input");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off");
      inp.setAttribute("aria-label", "Your answer for item " + (i + 1));
      inp.placeholder = b.placeholder || "Type your answer";
      var check = button("btn sm", "Check");
      var show = button("btn sm ghost", "Show");
      var why = h("div", "why", "<div><p></p></div>");
      why.setAttribute("aria-live", "polite");
      function done(ok, revealed) {
        inp.classList.remove("wrong", "correct");
        if (ok || revealed) {
          if (revealed) inp.value = it.answers[0];
          inp.classList.add("correct"); inp.disabled = true; check.disabled = true; show.disabled = true;
          why.querySelector("p").innerHTML = notes((ok ? "<b>Correct.</b> " : "<b>Answer: " + it.answers[0] + ".</b> ") + (it.why || ""));
          why.classList.add("show");
          count(ok);
          if (typeof hitStreak === "function") hitStreak(ok);
          record(ctx + "." + i, ok);
        } else {
          void inp.offsetWidth; inp.classList.add("wrong");
        }
      }
      function run() {
        if (!inp.value.trim()) { inp.focus(); return; }
        done(it.answers.some(function (a) { return norm(a) === norm(inp.value) || sameNumber(a, inp.value); }), false);
      }
      check.addEventListener("click", run);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
      show.addEventListener("click", function () { done(false, true); });
      add(row, inp, check, show);
      add(d, row, why);
      add(list, d);
    });
    stagger(list.children, 50);
    return wrap;
  };

