  /* ================================================================== Week 9: technical reading (9.1, 9.2, 9.3)
     Reading done by hand: where the eyes go, skimming and scanning against the clock, a documentation page to explore,
     version numbers, context clues, main ideas, and sentences taken apart. The texts come from the lecture file.
     Class names start with vx- (the shared card and helpers are in 08-blocks-ai.js). */

  /* a countdown or a stopwatch: vxTimer(seconds or 0, onEnd) → { el, start, stop, secs } */
  function vxTimer(total, end) {
    var el = h("span", "vx-timer", svg("clock") + "<b></b>"), num = el.querySelector("b"), t0 = 0, id = 0, last = 0;
    function show(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); num.textContent = m + ":" + pad(r); if (total) el.style.setProperty("--p", (1 - s / total)); }
    function tick() { var g = (Date.now() - t0) / 1000; last = g; if (total) { show(Math.max(0, Math.ceil(total - g))); if (g >= total) { stop(); el.classList.add("out"); if (end) end(); } } else show(g); }
    function stop() { clearInterval(id); id = 0; el.classList.remove("run"); }
    show(total || 0);
    return { el: el, start: function () { stop(); el.classList.remove("out"); el.classList.add("run"); t0 = Date.now(); tick(); id = setInterval(tick, 250); }, stop: function () { if (id) tick(); stop(); return last; },
      reset: function () { stop(); el.classList.remove("out"); last = 0; show(total || 0); }, on: function () { return !!id; } };
  }

  /* ---- 9.1 where readers look on a web page: the eye moves over a page in each of the three patterns; the F-pattern
     can be mirrored for Arabic text.
     { patterns: [{ k: "f" | "cake" | "spot", name, html }], mirror: { label, html } } */
  B.gazelab = function (b) {
    var w = vxBox("vx-gaze", "Eye-tracking patterns"), cur = 0, rtl = false;
    var stage = h("div", "vx-stage vx-ga-stage"), info = vxLive("vx-ga-info"), flip = button("vx-chip", svg("repeat") + b.mirror.label), re = button("btn sm ghost", svg("repeat") + "Watch again");
    var P = {
      f: [[46, 44], [110, 42], [190, 46], [280, 43], [50, 74], [120, 78], [196, 76], [48, 108], [54, 140], [47, 172], [52, 206]],
      cake: [[60, 40], [170, 42], [54, 96], [150, 95], [56, 152], [176, 153], [52, 208], [140, 208]],
      spot: [[70, 48], [262, 112], [92, 168], [210, 199]]
    };
    /* the page the eye reads: headings and lines of text */
    function page(k) {
      var s = "", ys = [[60, 4], [116, 3], [172, 3]];
      s += "<rect class='hd' x='34' y='34' width='" + (k === "f" ? 262 : 170) + "' height='" + (k === "f" ? 8 : 13) + "' rx='4'/>";
      if (k === "f") for (var i = 1; i < 14; i++) s += "<rect class='ln' x='34' y='" + (34 + i * 14.5) + "' width='" + [262, 240, 256, 210][i % 4] + "' height='7' rx='3.5'/>";
      else ys.forEach(function (y, j) {
        if (j) s += "<rect class='hd' x='34' y='" + (y[0] - 26) + "' width='" + [0, 130, 160][j] + "' height='11' rx='4'/>";
        for (var i = 0; i < 3 - (j ? 0 : 1); i++) s += "<rect class='ln' x='34' y='" + (y[0] - (j ? 6 : 4) + i * 13) + "' width='" + [262, 246, 180][i] + "' height='6' rx='3'/>";
      });
      if (k !== "f") s += "<rect class='hd' x='34' y='202' width='120' height='11' rx='4'/><rect class='ln' x='34' y='220' width='250' height='6' rx='3'/>";
      if (k === "spot") s += "<rect class='lk' x='236' y='107' width='52' height='9' rx='4'/><rect class='lk' x='188' y='194' width='46' height='9' rx='4'/><rect class='lk' x='72' y='163' width='40' height='9' rx='4'/>";
      return s;
    }
    function draw() {
      var p = b.patterns[cur], pts = P[p.k];
      var d = pts.map(function (q, i) { return (i ? "L" : "M") + q[0] + " " + q[1]; }).join(" ");
      stage.innerHTML = "<svg class='vx-art" + (rtl && p.k === "f" ? " rtl" : "") + "' viewBox='0 0 330 250' aria-hidden='true'><g class='vx-ga-m'><rect class='pg' x='16' y='10' width='298' height='230' rx='12'/><path class='br' d='M16 24 H314'/><circle class='bd' cx='26' cy='17' r='2.4'/><circle class='bd' cx='34' cy='17' r='2.4'/><circle class='bd' cx='42' cy='17' r='2.4'/>" + page(p.k) +
        pts.map(function (q, i) { return "<circle class='heat' style='--k:" + i + "' cx='" + q[0] + "' cy='" + q[1] + "' r='" + (p.k === "spot" ? 21 : 17) + "'/>"; }).join("") +
        "<path class='path" + (p.k === "spot" ? " jump" : "") + "' pathLength='1' d='" + d + "'/>" + pts.map(function (q, i) { return "<circle class='fix' style='--k:" + i + "' cx='" + q[0] + "' cy='" + q[1] + "' r='4.5'/>"; }).join("") + "</g></svg>";
      stage.style.setProperty("--n", pts.length);
      vxAgain(stage, "go");
      info.innerHTML = "<h5>" + p.name + "</h5><p>" + notes(p.html) + "</p>" + (rtl && p.k === "f" ? "<p class='vx-ex'>" + notes(b.mirror.html) + "</p>" : "");
      flip.hidden = p.k !== "f"; flip.classList.toggle("on", rtl); flip.setAttribute("aria-pressed", rtl ? "true" : "false");
    }
    flip.addEventListener("click", function () { rtl = !rtl; draw(); });
    re.addEventListener("click", draw);
    var tabs = sxTabs(b.patterns.map(function (p) { return p.name; }), 0, function (i) { cur = i; draw(); });
    var side = h("div", null), row = h("div", "vx-row"); add(row, re, flip); add(side, info, row);
    add(w, tabs, h("div", "vx-two")); add(w.lastChild, stage, side);
    w.dataset.inview = "play"; w._play = draw;
    draw();
    return w;
  };

  /* ---- 9.1 one text, three ways to read it. Skim keeps the title, the headings and each first sentence in view, with
     a time limit; Scan lights up what scanning looks for (numbers, names, times: marked <em class='rk'> in the text);
     Read shows it all.
     { label, title, sections: [{ h, sents: [html] }], modes: [{ name, html, secs? }] } (Read, Skim, Scan) */
  B.readlens = function (b) {
    var w = vxBox("vx-lens", "Read, skim or scan"), cur = 0, timer = null;
    var text = h("article", "vx-ln-text"), bar = h("div", "vx-ln-bar"), tip = vxLive("vx-ln-tip");
    text.innerHTML = "<p class='vx-ln-lab'>" + b.label + "</p><h5 class='vx-ln-t'>" + b.title + "</h5>";
    b.sections.forEach(function (s) {
      add(text, h("h6", null, s.h), h("p", null, s.sents.map(function (x, i) { return "<span class='" + (i ? "rs" : "r1") + "'>" + x + "</span>"; }).join(" ")));
    });
    function draw() {
      var m = b.modes[cur];
      if (timer) timer.stop();
      text.className = "vx-ln-text m" + cur; bar.innerHTML = "";
      tip.innerHTML = "<p>" + notes(m.html) + "</p>";
      if (m.secs) {
        timer = vxTimer(m.secs, function () { tip.innerHTML = "<p class='vx-no'>" + svg("clock") + "<span>Time! Now answer the questions.</span></p>"; });
        var go = button("btn sm", svg("play") + "Start " + m.secs + " seconds"), tm = timer;
        go.addEventListener("click", function () { if (tm.on()) { tm.reset(); go.innerHTML = svg("play") + "Start " + m.secs + " seconds"; } else { tm.start(); go.innerHTML = svg("repeat") + "Reset"; } });
        add(bar, go, timer.el);
      } else timer = null;
    }
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { cur = i; draw(); });
    add(w, tabs, tip, bar, text);
    draw();
    return w;
  };

  /* ---- 9.1 a scanning race: a question appears, the clock runs, and the reader taps the cell of the table that
     answers it. A question may need several cells.
     { title, head, rows, items: [{ q, cells: [[row, col]…], why }] } */
  B.scanrace = function (b) {
    var ctx = CTX, w = vxBox("vx-race", b.title), i = -1, score = 0, wrong = false, got = {}, timer = vxTimer(0), KEY = "forlab:" + S.store + ":" + L.code + ":race";
    practiceTotal += b.items.length;
    var ask = vxLive("vx-ra-ask"), top = h("div", "vx-ra-top"), wrap = h("div", "vx-ra-wrap"), tb = "<table><thead><tr>" + b.head.map(function (x) { return "<th scope='col'>" + x + "</th>"; }).join("") + "</tr></thead><tbody></tbody></table>";
    wrap.innerHTML = tb;
    var body = wrap.querySelector("tbody"), cells = [];
    b.rows.forEach(function (r, y) {
      var tr = h("tr"); cells[y] = [];
      r.forEach(function (c, x) {
        var td = h("td"), bt = button("vx-ra-c", c); bt.dataset.h = b.head[x];
        bt.addEventListener("click", function () { tap(y, x); });
        cells[y][x] = bt; add(td, bt); add(tr, td);
      });
      add(body, tr);
    });
    function clean() { cells.forEach(function (r) { r.forEach(function (c) { c.classList.remove("hit", "miss"); }); }); }
    function best() { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }
    function start() { i = 0; score = 0; timer.reset(); timer.start(); next(); }
    function next() {
      clean(); got = {}; wrong = false;
      if (i >= b.items.length) {
        var s = timer.stop(), was = best();
        if (score === b.items.length && (!was || s < was)) { try { localStorage.setItem(KEY, s.toFixed(1)); } catch (e) { /* not kept */ } }
        ask.innerHTML = "<p class='vx-q'>" + svg("trophy") + "<span><b>" + score + " / " + b.items.length + "</b> right at the first tap, in <b>" + s.toFixed(1) + " seconds</b>." + (best() ? " Your best full score: <b>" + best() + " s</b>." : "") + "</span></p>";
        var again = button("btn sm", svg("repeat") + "Race again"); again.addEventListener("click", start); add(ask, again);
        i = -1; return;
      }
      ask.innerHTML = "<p class='vx-q'><span class='vx-num'>" + (i + 1) + "</span><span>" + notes(b.items[i].q) + (b.items[i].cells.length > 1 ? " <em>(tap " + b.items[i].cells.length + " cells)</em>" : "") + "</span></p>";
      vxAgain(ask, "in");
    }
    function tap(y, x) {
      if (i < 0) return;
      var it = b.items[i], ok = it.cells.some(function (c) { return c[0] === y && c[1] === x; });
      if (!ok) { wrong = true; vxAgain(cells[y][x], "miss"); return; }
      if (got[y + "." + x]) return;
      got[y + "." + x] = 1; cells[y][x].classList.add("hit");
      if (Object.keys(got).length < it.cells.length) return;
      if (!wrong) score++;
      record(ctx + "." + i, !wrong);
      if (typeof hitStreak === "function") hitStreak(!wrong);
      var my = ++i;
      setTimeout(function () { if (i === my) next(); }, reduce ? 0 : 650);
    }
    var go = button("btn sm", svg("play") + "Start the race"); go.addEventListener("click", start);
    ask.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>"; add(ask, go);
    add(top, h("b", null, b.title), timer.el);
    add(w, top, ask, wrap);
    return w;
  };

  /* ---- 9.2 the anatomy of a documentation web page: twelve numbered parts. Explore them from the page or the list,
     or find the part that is asked for.
     { page: { url, site, version, search, nav: [[text, level?, on?]], crumbs, title, lead, before, steps: [], cmd, note, warn, see, foot },
       parts: [{ name, html }] (1–12), ask: [part numbers] } */
  B.docpage = function (b) {
    var ctx = CTX, w = vxBox("vx-doc", "A documentation web page"), mode = 0, qi = 0, score = 0, tried = {}, p = b.page;
    practiceTotal += b.ask.length;
    function spot(n, tag, cls, html) { return "<" + tag + " class='vx-dc-s " + cls + "' data-n='" + n + "' role='button' tabindex='0' aria-label='Part " + n + "'>" + html + "<i class='vx-dc-n'>" + n + "</i></" + tag + ">"; }
    var win = h("div", "vx-dc-win");
    win.innerHTML = "<div class='vx-dc-url'><i></i><i></i><i></i>" + spot(1, "span", "url", p.url) + "</div>" +
      "<div class='vx-dc-bar'><b>" + p.site + "</b>" + spot(2, "span", "search", svg("search") + p.search) + spot(3, "span", "ver", p.version + svg("chevron")) + "</div>" +
      "<div class='vx-dc-body'>" + spot(4, "div", "nav", p.nav.map(function (n) { return "<span class='l" + (n[1] || 0) + (n[2] ? " on" : "") + "'>" + n[0] + "</span>"; }).join("")) +
      "<div class='vx-dc-main'>" + spot(5, "div", "crumbs", p.crumbs) + spot(6, "div", "title", p.title) + "<p class='lead'>" + p.lead + "</p>" + spot(7, "div", "before", p.before) +
      spot(8, "div", "steps", "<ol>" + p.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>") + spot(9, "div", "cmd", "<code>" + p.cmd + "</code>") +
      spot(10, "div", "note", p.note) + spot(11, "div", "warn", p.warn) + spot(12, "div", "see", p.see) + "<p class='foot'>" + p.foot + "</p></div></div>";
    var list = h("ol", "vx-dc-list"), say = vxLive("vx-dc-say");
    b.parts.forEach(function (x, i) { var bt = button("", "<i>" + (i + 1) + "</i>" + x.name); bt.addEventListener("click", function () { if (mode === 0) show(i + 1, true); }); add(list, add(h("li"), bt)); });
    function mark(n, cls) { each(win.querySelectorAll(".vx-dc-s"), function (s) { s.classList.remove("on", "ok", "miss"); if (+s.dataset.n === n) s.classList.add(cls); }); each(list.children, function (li, i) { li.classList.toggle("on", i + 1 === n && mode === 0); }); }
    function show(n) { mark(n, "on"); say.innerHTML = "<p><span class='vx-num'>" + n + "</span><span><b>" + b.parts[n - 1].name + ":</b> " + notes(b.parts[n - 1].html) + "</span></p>"; vxAgain(say, "in"); }
    function ask() {
      mark(0);
      if (qi >= b.ask.length) { say.innerHTML = "<p>" + svg("trophy") + "<span><b>" + score + " / " + b.ask.length + "</b> parts found at the first tap.</span></p>"; var re = button("btn sm ghost", svg("repeat") + "Try again"); re.addEventListener("click", function () { qi = 0; score = 0; tried = {}; ask(); }); add(say, re); return; }
      say.innerHTML = "<p><span class='vx-num'>" + (qi + 1) + "</span><span>Tap this part of the page: <b>" + b.parts[b.ask[qi] - 1].name + "</b></span></p>"; vxAgain(say, "in");
    }
    function tap(n) {
      if (mode === 0) { show(n); return; }
      if (qi >= b.ask.length || tried[qi] === 2) return;
      var want = b.ask[qi], ok = n === want;
      if (!tried[qi]) { tried[qi] = 1; record(ctx + "." + qi, ok); if (ok) score++; if (typeof hitStreak === "function") hitStreak(ok); }
      if (!ok) { var s = win.querySelector(".vx-dc-s[data-n='" + n + "']"); vxAgain(s, "miss"); return; }
      tried[qi] = 2; mark(n, "ok");
      say.innerHTML = vxVerdict(true, "<b>" + b.parts[n - 1].name + ":</b> " + b.parts[n - 1].html);
      var nx = button("btn sm", qi + 1 < b.ask.length ? "Next →" : "See your score"); nx.addEventListener("click", function () { qi++; ask(); }); add(say, nx);
    }
    each(win.querySelectorAll(".vx-dc-s"), function (s) {
      var n = +s.dataset.n;
      s.addEventListener("click", function () { tap(n); });
      s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(n); } });
    });
    var tabs = sxTabs(["Explore the page", "Find the part"], 0, function (i) { mode = i; w.classList.toggle("quiz", mode === 1); if (mode) { qi = 0; score = 0; tried = {}; ask(); } else show(1); });
    add(w, tabs, say, h("div", "vx-dc-grid")); add(w.lastChild, win, list);
    show(1);
    return w;
  };

  /* ---- 9.2 version numbers: release a patch, a minor or a major version and watch MAJOR.MINOR.PATCH change.
     { start: [4, 3, 1], names: [major, minor, patch], kinds: [{ i: 2 | 1 | 0, name, html }] } */
  B.semver = function (b) {
    var w = vxBox("vx-ver", "Version numbers"), v = b.start.slice(), digits = h("div", "vx-ve-digits"), acts = h("div", "vx-ve-acts"), say = vxLive("vx-say"), log = h("ol", "vx-ve-log");
    function draw(at) {
      digits.innerHTML = v.map(function (n, i) { return "<span class='" + (i === at ? "up" : at != null && i > at ? "zero" : "") + "'><b>" + n + "</b><small>" + b.names[i] + "</small></span>"; }).join("<i>.</i>");
    }
    b.kinds.forEach(function (k) {
      var x = button("vx-ve-btn k" + k.i, "<b>" + k.name + "</b><span>" + notes(k.html) + "</span>");
      x.addEventListener("click", function () {
        var was = v.join("."); v[k.i]++; for (var j = k.i + 1; j < 3; j++) v[j] = 0;
        draw(k.i); vxAgain(digits, "go");
        say.innerHTML = "<p><b class='vx-mono'>" + was + " → " + v.join(".") + "</b> · <b>" + k.name + "</b>: " + notes(k.html) + "</p>";
        var li = h("li", "k" + k.i, "<b>" + v.join(".") + "</b><span>" + k.name + "</span>"); log.insertBefore(li, log.firstChild); while (log.children.length > 4) log.removeChild(log.lastChild);
      });
      add(acts, x);
    });
    draw(null);
    say.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>";
    var re = button("btn sm ghost", svg("repeat") + "Back to " + b.start.join(".")); re.addEventListener("click", function () { v = b.start.slice(); log.innerHTML = ""; draw(null); say.innerHTML = "<p class='vx-hint'>" + b.hint + "</p>"; });
    add(w, digits, acts, say, log, re);
    return w;
  };

  /* ---- 9.3 context clues: a new word is lit up in its sentence; tap the words that help you guess it. In the text,
     {word} is the new word and [words] the signal.
     { hint, items: [{ s, clue, means, note? }] } */
  B.clues = function (b) {
    var ctx = CTX, w = vxBox("vx-clue", "Find the clue"), i = 0, tried = {}, open = {};
    practiceTotal += b.items.length;
    var line = h("p", "vx-cl-line"), out = vxLive("vx-cl-out"), nav = h("div", "vx-row"), dots = h("div", "vx-dots");
    var back = button("btn sm ghost", "← Back"), next = button("btn sm", "Next →");
    b.items.forEach(function () { add(dots, h("i")); });
    function draw() {
      var it = b.items[i], done = open[i];
      line.innerHTML = "";
      (it.s.match(/\{[^}]+\}|\[[^\]]+\]|[^\s{}\[\]]+|\s+/g) || []).forEach(function (t) {
        if (/^\s+$/.test(t)) { line.appendChild(document.createTextNode(" ")); return; }
        if (/^[.,;:!?…]+$/.test(t)) { line.appendChild(document.createTextNode(t)); return; }
        if (t.charAt(0) === "{") { add(line, h("mark", null, t.slice(1, -1))); return; }
        var sig = t.charAt(0) === "[", x = button("vx-cl-w" + (sig && done ? " hit" : ""), sig ? t.slice(1, -1) : t);
        if (!done) x.addEventListener("click", function () {
          if (!tried[i]) { tried[i] = 1; record(ctx + "." + i, sig); if (typeof hitStreak === "function") hitStreak(sig); }
          if (sig) { open[i] = 1; draw(); } else vxAgain(x, "miss");
        });
        add(line, x);
      });
      out.innerHTML = done ? "<div class='vx-cl-card'><span class='vx-cl-kind'>" + svg("search") + it.clue + "</span><p>" + notes(it.means) + "</p></div>" : "<p class='vx-hint'>" + b.hint + "</p>";
      if (done) vxAgain(out, "in");
      back.disabled = i === 0; next.disabled = i === b.items.length - 1;
      next.classList.toggle("ghost", !done);
      each(dots.children, function (d, k) { d.className = (k === i ? "on " : "") + (open[k] ? "ok" : ""); });
    }
    back.addEventListener("click", function () { if (i) { i--; draw(); } });
    next.addEventListener("click", function () { if (i < b.items.length - 1) { i++; draw(); } });
    add(nav, back, dots, next);
    add(w, line, out, nav);
    draw();
    return w;
  };

  /* ---- 9.3 where is the main idea? Tap the sentence that holds it, or say that it is not written in one sentence.
     { none, items: [{ sents: [html], at: index | -1, idea, why }] } */
  B.mainidea = function (b) {
    var ctx = CTX, w = vxBox("vx-main", "Find the main idea"), cur = 0, tried = {}, done = {};
    practiceTotal += b.items.length;
    var para = h("div", "vx-mi-para"), out = vxLive("vx-mi-out");
    var tabs = sxTabs(b.items.map(function (x, i) { return "Paragraph " + (i + 1); }), 0, function (i) { cur = i; draw(); });
    function draw() {
      var it = b.items[cur], ok = done[cur];
      para.innerHTML = ""; para.className = "vx-mi-para" + (ok ? " done" : "") + (ok && it.at === -1 ? " none" : "");
      function choice(x, k) {
        if (ok) { x.disabled = true; x.classList.toggle("main", k === it.at); return; }
        x.addEventListener("click", function () {
          var r = k === it.at;
          if (!tried[cur]) { tried[cur] = 1; record(ctx + "." + cur, r); if (typeof hitStreak === "function") hitStreak(r); }
          if (r) { done[cur] = 1; draw(); } else vxAgain(x, "miss");
        });
      }
      it.sents.forEach(function (s, k) { var x = button("vx-mi-s", s); choice(x, k); add(para, x); });
      var none = button("vx-mi-none", svg("close") + b.none); choice(none, -1); add(para, none);
      out.innerHTML = ok ? "<div class='vx-mi-idea'><span>" + svg("bulb") + "Main idea</span><b>" + it.idea + "</b><p>" + notes(it.why) + "</p></div>" : "<p class='vx-hint'>" + b.hint + "</p>";
      if (ok) vxAgain(out, "in");
    }
    add(w, tabs, para, out);
    draw();
    return w;
  };

  /* ---- 9.3, 10.1, 10.2 a sentence taken apart: each part in its colour with its name below. Hide the names to test
     yourself, and tap a part to bring its name back.
     { items: [{ tab, parts: [[text, name, colour 1–4] | text], note? }] } */
  B.parse = function (b) {
    var w = vxBox("vx-parse", "The parts of a sentence"), cur = 0, hide = false;
    var line = h("p", "vx-pa-line"), note = vxLive("vx-pa-note"), eye = button("btn sm ghost", "");
    var tabs = sxTabs(b.items.map(function (x) { return x.tab; }), 0, function (i) { cur = i; draw(); });
    function draw() {
      var it = b.items[cur], k = 0;
      line.innerHTML = "";
      it.parts.forEach(function (p) {
        if (typeof p === "string") { add(line, h("span", "", p)); line.appendChild(document.createTextNode(" ")); return; }
        var x = button("vx-pa-part c" + p[2] + (hide ? " hid" : ""), "<span>" + p[0] + "</span><small>" + p[1] + "</small>");
        x.style.setProperty("--k", k++);
        x.addEventListener("click", function () { x.classList.toggle("hid", hide && !x.classList.contains("hid")); });
        add(line, x); line.appendChild(document.createTextNode(" "));
      });
      vxAgain(line, "go");
      note.innerHTML = it.note ? "<p>" + notes(it.note) + "</p>" : "";
      eye.innerHTML = svg("eye") + (hide ? "Show the names" : "Hide the names: test yourself");
    }
    eye.addEventListener("click", function () { hide = !hide; draw(); });
    add(w, tabs, line, note, eye);
    draw();
    return w;
  };
