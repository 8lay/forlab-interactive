  /* ================================================================== study layouts: a lecture's own text, laid out
     to be scanned. Each block only arranges the words it is given: nothing is added, so a paragraph turned into
     points reads exactly as before, point after point. All of them follow the site's themes and either direction. */

  /* ---- points: the sentences of a paragraph (or the items of a list) as tiles, each with a small marker. A point may
     start with a few of its own words in bold (b), which is how the eye finds it again. Numbers only where the lecture
     itself numbers the items (numbered: true): a paragraph's sentences are not a numbered list.
     { t: "points", cols?: 1 | 2, tone?: "warn" (challenges, in red), numbered?, count?, items: [{ b?, html, tag? }] }
     tag: a short mark above the item, such as its year
     b + " " + html is the sentence, as in the lecture.
     count: words naming what is counted (from the lecture, such as "من مظاهر الفساد السياسي"); the list then opens
     with how many there are, large, which is the number a student remembers ("7 …"). Only for words that name the
     things counted: a sentence that leads into the list ("… من خلال:") is a head instead.
     head: the lecture's words that lead into the list, as a heading over it, with no number */
  B.points = function (b) {
    var items = b.items || [];
    var w = h("ol", "sl-points" + (b.cols === 2 ? " sl-two" : "") + (b.tone === "warn" ? " sl-warn" : ""));
    if (b.count || b.head) {
      var box = h("div", "sl-counted" + (b.tone === "warn" ? " sl-warn" : ""));
      add(box, b.count ? h("p", "sl-count rv", "<b class='sl-count-n'>" + items.length + "</b><span class='sl-count-t'>" + b.count + "</span>")
        : h("p", "sl-head rv", b.head));
      add(box, w);
      fillPoints(w, items, b);
      return box;
    }
    fillPoints(w, items, b);
    return w;
  };
  function fillPoints(w, items, b) {
    items.forEach(function (it, i) {
      var li = h("li", "sl-point rv");
      li.style.setProperty("--d", Math.min(i, 8) * 60 + "ms");
      li.innerHTML = (b.numbered ? "<span class='sl-n' aria-hidden='true'>" + badgeNum(i + 1) + "</span>" : "<span class='sl-m' aria-hidden='true'></span>") + "<div class='sl-t'>" +
        (it.tag ? "<span class='sl-tag'>" + it.tag + "</span>" : "") + (it.b ? "<b class='sl-lead'>" + it.b + "</b> " : "") + it.html + "</div>";
      add(w, li);
    });
  }

  /* ---- recall: remember it now. Cards with a question on the front and the lecture's own answer on the back; tap
     (or Space / Enter) to turn one over, then say whether you knew it. A card you knew leaves the pile, one you did
     not goes to the back, so the pile ends with what you have learned. The dots and the bar show how many you know,
     and what you knew is kept on this device. Nothing is counted as practice or in the quiz.
     { t: "recall", label?, items: [{ q, a }] }   q: a question about the section; a: its answer in the lecture's words */
  B.recall = function (b) {
    var items = b.items || [];
    var known = [];
    var w = h("div", "rc rv");
    var head = h("div", "rc-head");
    add(head, h("p", "rc-k", svg("deck") + "<span>" + (b.label || "Remember it") + "</span>"));
    var meter = h("div", "rc-meter"), meterFill = h("span", "rc-meter-fill"), score = h("span", "rc-score");
    meter.setAttribute("aria-hidden", "true");
    add(meter, meterFill); add(head, score, meter);
    var dots = h("div", "rc-dots");
    dots.setAttribute("aria-hidden", "true");
    var dotEls = items.map(function () { var d = h("i"); add(dots, d); return d; });
    var stage = h("div", "rc-stage");
    var card = h("div", "rc-card");
    card.tabIndex = 0; card.setAttribute("role", "button");
    var inner = h("span", "rc-inner"), front = h("span", "rc-face rc-front"), back = h("span", "rc-face rc-back");
    add(inner, front, back); add(card, inner); add(stage, card);
    var tip = h("p", "rc-tip", "Tap or press Space to flip");
    var acts = h("div", "rc-acts");
    var again = button("btn ghost rc-again", "← Review again"), got = button("btn rc-got", "Got it →");
    add(acts, again, got);
    var done = h("div", "rc-done");
    var restart = button("btn ghost rc-restart", "Start again");
    add(done, h("p", "rc-done-t", "<b>" + svg("check") + "</b><span>All cards known. Well done.</span>"), restart);
    /* the tip and the two buttons share one row, so nothing below moves when the buttons appear */
    var ctl = h("div", "rc-ctl");
    add(ctl, tip, acts);
    add(w, head, dots, stage, ctl, done);

    /* Two layers move, never the same one twice: .rc-inner only turns (the flip, a transition), and .rc-card only
       slides in and out (rc-leave / rc-enter, animations). A new card is set face up while it is out of sight. */
    var pile = [], cur = -1, flipped = false, busy = false;
    function paint() {
      var n = known.length;
      score.textContent = n + " of " + items.length + " known";
      meterFill.style.transform = "scaleX(" + (items.length ? n / items.length : 0) + ")";
      dotEls.forEach(function (d, k) { d.className = known.indexOf(k) >= 0 ? "ok" : (k === cur ? "now" : ""); });
    }
    function show() {
      flipped = false;
      card.classList.remove("flip");
      w.classList.toggle("rc-fin", !pile.length);
      if (!pile.length) { cur = -1; paint(); return; }
      cur = pile[0];
      var it = items[cur];
      front.innerHTML = "<span class='rc-n'>" + (cur + 1) + " / " + items.length + "</span><span class='rc-q'>" + it.q + "</span><span class='rc-turn' aria-hidden='true'>" + svg("arrow") + "</span>";
      back.innerHTML = "<span class='rc-n'>" + (cur + 1) + " / " + items.length + "</span><span class='rc-a'>" + it.a + "</span>";
      card.setAttribute("aria-label", plainOf(it.q));
      card.setAttribute("aria-expanded", "false");
      w.classList.remove("rc-open");
      paint();
    }
    function turn() {
      if (cur < 0 || busy) return;
      flipped = !flipped;
      card.classList.toggle("flip", flipped);
      card.setAttribute("aria-expanded", flipped ? "true" : "false");
      if (flipped) { w.classList.add("rc-open"); card.setAttribute("aria-label", plainOf(items[cur].a)); }
      else card.setAttribute("aria-label", plainOf(items[cur].q));
    }
    function after(el, name, ms, fn) {
      var fired = false;
      function go() { if (fired) return; fired = true; el.removeEventListener("animationend", onEnd); fn(); }
      function onEnd(e) { if (e.target === el && e.animationName === name) go(); }
      el.addEventListener("animationend", onEnd);
      setTimeout(go, ms + 120); /* in case the animation never runs (a hidden tab) */
    }
    function next(knewIt) {
      if (cur < 0 || busy) return;
      var k = pile.shift();
      if (knewIt) { if (known.indexOf(k) < 0) known.push(k); }
      else pile.push(k);
      w.classList.remove("rc-open");
      if (reduce) { show(); return; }
      busy = true;
      card.classList.remove("rc-enter");
      card.dataset.dir = knewIt ? "ok" : "again";
      card.classList.add("rc-leave");
      after(card, "rc-leave", 240, function () {
        inner.classList.add("rc-still");
        show();
        void inner.offsetWidth;
        inner.classList.remove("rc-still");
        card.classList.remove("rc-leave");
        if (!pile.length) { busy = false; return; }
        card.classList.add("rc-enter");
        after(card, "rc-enter", 320, function () { card.classList.remove("rc-enter"); busy = false; });
      });
    }
    card.addEventListener("click", turn);
    card.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); turn(); } });
    got.addEventListener("click", function () { next(true); });
    again.addEventListener("click", function () { next(false); });
    restart.addEventListener("click", function () { known = []; start(); card.focus(); });
    function start() {
      pile = items.map(function (_, k) { return k; }).filter(function (k) { return known.indexOf(k) < 0; });
      show();
    }
    start();
    return w;
  };

  /* ---- explain: an extra explanation the owner adds to the lecture, where students need it. It is drawn in its
     own colour, with its own label and a dashed edge, so it is never taken for the lecture's text. Inside any other
     text, {{words}} does the same for a few words (05-helpers.js).
     { t: "explain", title?, html }   title: the label (default "Extra explanation") */
  B.explain = function (b) {
    var a = h("aside", "ex rv");
    add(a, h("p", "ex-k", svg("bulb") + "<span>" + (b.title || "Extra explanation") + "</span>"), h("div", "ex-t", b.html));
    return a;
  };

  /* ---- hook: a memory hook (in Arabic "ملقط ذاكرة") that the owner asks for: a short way to hold a list, a number
     or a year in mind. Like explain, it is the owner's extra and never the lecture's text, so it is drawn as a note
     clipped onto the page with its own label.
     { t: "hook", title?, html }   title: the label (default "Memory hook") */
  B.hook = function (b) {
    var a = h("aside", "hk rv");
    var clip = h("span", "hk-clip");
    clip.setAttribute("aria-hidden", "true");
    add(a, clip, h("p", "hk-k", "<span>" + (b.title || "Memory hook") + "</span>"), h("div", "hk-t", b.html));
    return a;
  };

  /* ---- drill: the two kinds of question the exam asks about a section, answered in the lecture's own words.
     - count ("عدّد"): list the items. One empty ring stands for each item, and the number of items is shown, so the
       student knows how many to name. "Next" writes the next item and fills its ring, so each one can be said before
       it is seen; "Show all" writes the rest.
     - why ("علّل"): give the reason. The answer stays covered until "Show the answer".
     Nothing is scored. q is the question without its verb: the card writes the verb (List / Give the reason).
     { t: "drill", items: [{ k: "count", q, list: [html] } | { k: "why", q, a }] } */
  B.drill = function (b) {
    var w = h("div", "dr rv");
    (b.items || []).forEach(function (it, i) {
      var count = it.k === "count", list = it.list || [];
      var c = h("div", "dr-card " + (count ? "dr-count" : "dr-why"));
      c.style.setProperty("--d", Math.min(i, 6) * 70 + "ms");
      var q = h("p", "dr-q");
      q.innerHTML = "<span class='dr-k'><span>" + (count ? "List" : "Give the reason") + "</span></span><span class='dr-qt'>" + it.q +
        (count ? " <b class='dr-num'>(" + badgeNum(list.length) + ")</b>" : "") + "</span>";
      add(c, q);
      var acts = h("div", "dr-acts");
      if (count) {
        var rings = h("div", "dr-rings");
        rings.setAttribute("aria-hidden", "true");
        var ringEls = list.map(function (_, k) { var r = h("i", null, badgeNum(k + 1)); add(rings, r); return r; });
        var ol = h("ol", "dr-list");
        var lis = list.map(function (x, k) {
          var li = h("li", null, "<span class='dr-n' aria-hidden='true'>" + badgeNum(k + 1) + "</span><span>" + x + "</span>");
          add(ol, li); return li;
        });
        var shown = 0;
        var nxt = button("btn sm dr-next", "Next →"), all = button("btn sm ghost dr-all", "Show all"), again = button("btn sm ghost dr-again", "Start again");
        var paint = function () {
          lis.forEach(function (li, k) { li.classList.toggle("on", k < shown); li.inert = k >= shown; });
          ringEls.forEach(function (r, k) { r.classList.toggle("on", k < shown); });
          nxt.hidden = all.hidden = shown >= list.length; again.hidden = shown < list.length;
          c.classList.toggle("dr-done", shown >= list.length);
        };
        nxt.addEventListener("click", function () { shown = Math.min(list.length, shown + 1); paint(); });
        all.addEventListener("click", function () { shown = list.length; paint(); });
        again.addEventListener("click", function () { shown = 0; paint(); nxt.focus(); });
        add(acts, nxt, all, again);
        add(c, rings, acts, ol);
        paint();
      } else {
        var ans = h("div", "dr-a", it.a);
        var show = button("btn sm dr-show", "Show the answer");
        ans.inert = true;
        show.addEventListener("click", function () {
          var on = !c.classList.contains("dr-open");
          c.classList.toggle("dr-open", on); ans.inert = !on;
          show.textContent = on ? "Hide the answer" : "Show the answer";
        });
        add(acts, show);
        add(c, ans, acts);
      }
      add(w, c);
    });
    return w;
  };

  /* ---- anchor: what to hold on to for the exam, in the lecture's words. Three kinds, each with its own edge colour
     and label: concept (a key concept, teal), fact (a fact to remember, gold) and warn (watch out, crimson).
     { t: "anchor", kind: "concept" | "fact" | "warn", title?, html?, list?: [html], numbered? } */
  var ANCHOR = { concept: ["Key concept", "bulb"], fact: ["Remember this", "pin"], warn: ["Watch out", "warn"] };
  B.anchor = function (b) {
    var k = ANCHOR[b.kind] ? b.kind : "fact";
    var a = h("aside", "an an-" + k + " rv");
    add(a, h("p", "an-pill", svg(ANCHOR[k][1]) + "<span>" + ANCHOR[k][0] + "</span>"));
    if (b.title) add(a, h("h4", "an-title", b.title));
    if (b.html) add(a, h("div", "an-t", b.html));
    if (b.list) {
      var ol = h(b.numbered ? "ol" : "ul", "an-list");
      b.list.forEach(function (x, i) { add(ol, h("li", null, (b.numbered ? "<span class='an-n' aria-hidden='true'>" + badgeNum(i + 1) + "</span>" : "") + "<span>" + x + "</span>")); });
      add(a, ol);
    }
    return a;
  };

  /* ---- statgrid: the unit's key numbers in a grid, four across (two on a phone); each counts up as it comes into view.
     { t: "statgrid", label?, items: [{ n, count?: { to, dec?, prefix?, suffix? }, html }] }
     n: the number as the lecture writes it (shown with reduced motion and before counting) */
  B.statgrid = function (b) {
    var w = h("div", "sg rv");
    if (b.label) add(w, h("p", "sg-label", svg("chart") + "<span>" + b.label + "</span>"));
    var g = h("ul", "sg-grid");
    (b.items || []).forEach(function (it, i) {
      var li = h("li", "sg-item");
      li.style.setProperty("--d", Math.min(i, 8) * 70 + "ms");
      var big = h("b", "sg-n", it.n);
      if (it.count) {
        big.dataset.to = it.count.to; big.dataset.dec = it.count.dec || 0;
        big.dataset.suffix = it.count.suffix || ""; big.dataset.prefix = it.count.prefix || "";
        if (/\d,\d/.test(it.n)) big.dataset.sep = "1";
        big.classList.add("big");
      }
      add(li, big, h("span", "sg-t", it.html));
      add(g, li);
    });
    add(w, g);
    return w;
  };

  /* ---- fold: a list whose items open and close, one panel each. kind "stages": a vertical timeline, each stage with
     its years in a pill (the first open); kind "list": numbered rows with round badges (all closed). "Show all" opens
     every one. Closed text stays in the page (Find opens the item it lands in, 12-find.js).
     { t: "fold", kind?: "list" | "stages", count?, open?: [indexes], items: [{ title, tag?, html }] }
     count: as in points, the lecture's words for what is listed, after the number of items */
  B.fold = function (b) {
    var items = b.items || [], stages = b.kind === "stages";
    var w = h("div", "fd " + (stages ? "fd-stages" : "fd-list") + " rv");
    var head = h("div", "fd-head");
    if (b.count) add(head, h("p", "sl-count fd-count", "<b class='sl-count-n'>" + items.length + "</b><span class='sl-count-t'>" + b.count + "</span>"));
    var all = button("btn sm ghost fd-all", "Show all");
    all.setAttribute("aria-pressed", "false");
    add(head, all);
    add(w, head);
    var ol = h("ol", "fd-items"), rows = [];
    var open = b.open || (stages ? [0] : []);
    items.forEach(function (it, i) {
      /* an item whose words all fit in its title has nothing to open: a plain numbered row */
      if (!it.html) {
        var row = h("li", "fd-item fd-static", "<div class='fd-btn'><span class='fd-n' aria-hidden='true'>" + (stages ? "" : badgeNum(i + 1)) + "</span>" +
          "<span class='fd-title'>" + (it.tag ? "<span class='fd-tag'>" + it.tag + "</span>" : "") + "<b>" + it.title + "</b></span></div>");
        add(ol, row);
        return;
      }
      var li = h("li", "fd-item");
      var btn = button("fd-btn", "<span class='fd-n' aria-hidden='true'>" + (stages ? "" : badgeNum(i + 1)) + "</span>" +
        "<span class='fd-title'>" + (it.tag ? "<span class='fd-tag'>" + it.tag + "</span>" : "") + "<b>" + it.title + "</b></span>" +
        "<span class='fd-chev' aria-hidden='true'>" + svg("chevron") + "</span>");
      var panel = h("div", "fd-panel"), inner = h("div", "fd-inner", it.html);
      var pid = "fd-" + CTX.replace(/\./g, "-") + "-" + i;
      panel.id = pid; btn.setAttribute("aria-controls", pid); btn.setAttribute("aria-expanded", "false");
      add(panel, inner); add(li, btn, panel); add(ol, li);
      li._open = function (on) {
        li.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
        panel.setAttribute("aria-hidden", on ? "false" : "true"); inner.inert = !on;
      };
      li._open(open.indexOf(i) >= 0);
      btn.addEventListener("click", function () { li._touched = true; li._open(!li.classList.contains("open")); paintAll(); });
      rows.push(li);
    });
    function paintAll() {
      var every = rows.every(function (r) { return r.classList.contains("open"); });
      all.textContent = every ? "Hide all" : "Show all";
      all.setAttribute("aria-pressed", every ? "true" : "false");
    }
    if (!rows.length) all.hidden = true;
    all.addEventListener("click", function () {
      var every = rows.every(function (r) { return r.classList.contains("open"); });
      rows.forEach(function (r) { r._touched = true; r._open(!every); });
      paintAll();
    });
    add(w, ol);
    /* in a cinema unit (L.cinema) the stages come out of the dark as the reader scrolls to them, the line fills down
       behind them, and each stage opens by itself when it reaches the middle of the screen. Nothing closes by itself,
       and a stage the reader opened or closed is left as the reader left it. */
    if (stages && L.cinema && !reduce && window.IntersectionObserver) {
      w.classList.add("fd-scroll");
      rows.forEach(function (r) { r._open(false); });
      each(ol.children, function (li) { li.classList.add("fd-void"); });
      var near = false, tk = false;
      var frame = function () {
        tk = false;
        var H = window.innerHeight || 800, r = ol.getBoundingClientRect();
        w.style.setProperty("--fd-p", r.height ? Math.max(0, Math.min(1, (H * 0.6 - r.top) / r.height)).toFixed(3) : 0);
        each(ol.children, function (li) {
          var top = li.getBoundingClientRect().top;
          if (top < H * 0.9) li.classList.remove("fd-void");
          if (top < H * 0.6 && li._open && !li._touched && !li._auto) { li._auto = true; li._open(true); paintAll(); }
        });
      };
      var onScroll = function () { if (near && !tk) { tk = true; requestAnimationFrame(frame); } };
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; onScroll(); }, { rootMargin: "100px 0px" }).observe(w);
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    paintAll();
    return w;
  };

  /* ---- quote: words someone said or wrote, as the lecture quotes them (its own «» marks), with who said it when the lecture says
     { t: "quote", title?, html, by? } */
  B.quote = function (b) {
    var f = h("figure", "sl-quote rv");
    f.innerHTML = (b.title ? "<p class='sl-q-k'>" + b.title + "</p>" : "") +
      "<blockquote class='sl-q-t'>" + b.html + "</blockquote>" + (b.by ? "<figcaption class='sl-q-by'>" + b.by + "</figcaption>" : "");
    return f;
  };

  /* ---- timeline: dated steps down a line. The line fills as the reader scrolls past, and each step lights up as
     it reaches the middle of the screen; tap a step to keep it lit. A step without a date has a plain dot.
     { t: "timeline", label?, items: [{ when?, html }] } */
  B.timeline = function (b) {
    var items = b.items || [];
    var w = h("div", "sl-tl rv"), line = h("div", "sl-tl-line"), fill = h("span", "sl-tl-fill");
    if (b.label) add(w, h("p", "sl-tl-label", b.label));
    line.setAttribute("aria-hidden", "true");
    add(line, fill);
    var ol = h("ol", "sl-tl-list");
    var rows = items.map(function (it) {
      var li = h("li", "sl-tl-item" + (it.when && it.when !== "—" ? "" : " sl-tl-nodate"));
      li.innerHTML = "<span class='sl-tl-dot' aria-hidden='true'></span>" +
        (it.when && it.when !== "—" ? "<span class='sl-tl-when'>" + it.when + "</span>" : "<span class='sl-tl-when sl-tl-dash'>" + (it.when || "") + "</span>") +
        "<div class='sl-tl-t'>" + it.html + "</div>";
      li.tabIndex = 0;
      li.addEventListener("click", function () { li.classList.toggle("pin"); });
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); li.classList.toggle("pin"); } });
      add(ol, li);
      return li;
    });
    add(w, line, ol);
    var ticking = false;
    function frame() {
      ticking = false;
      var r = ol.getBoundingClientRect(), mid = (window.innerHeight || 800) * 0.55;
      var p = r.height ? Math.max(0, Math.min(1, (mid - r.top) / r.height)) : 0;
      fill.style.transform = "scaleY(" + p.toFixed(3) + ")";
      rows.forEach(function (li) { li.classList.toggle("on", li.getBoundingClientRect().top < mid); });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    if (window.IntersectionObserver) {
      var near = false;
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) onScroll(); }, { rootMargin: "300px 0px" }).observe(w);
      window.addEventListener("scroll", function () { if (near) onScroll(); }, { passive: true });
      window.addEventListener("resize", function () { if (near) onScroll(); });
    } else rows.forEach(function (li) { li.classList.add("on"); });
    return w;
  };

  /* ---- key numbers: a strip of the lecture's own numbers and dates, each with the words the lecture gives it.
     The strip scrolls sideways inside itself on a narrow screen (the page never does).
     { t: "keynums", label?, items: [{ n, html }] } */
  B.keynums = function (b) {
    var w = h("div", "sl-kn rv");
    if (b.label) add(w, h("p", "sl-kn-label", b.label));
    var strip = h("ul", "sl-kn-strip");
    strip.setAttribute("tabindex", "0");
    if (b.label) strip.setAttribute("aria-label", plainOf(b.label));
    (b.items || []).forEach(function (it, i) {
      var li = h("li", "sl-kn-item");
      li.style.setProperty("--d", Math.min(i, 10) * 70 + "ms");
      li.innerHTML = "<b class='sl-kn-n'>" + it.n + "</b><span class='sl-kn-t'>" + it.html + "</span>";
      add(strip, li);
    });
    add(w, strip);
    return w;
  };
