/* Forlab interactive lecture engine. Each lecture page defines window.LECTURE (content.js) and this file renders it. */
(function () {
  "use strict";
  var L = window.LECTURE;
  var app = document.getElementById("app");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function stagger(nodes, step, base) {
    Array.prototype.forEach.call(nodes, function (n, i) {
      n.classList.add("rv");
      n.style.setProperty("--d", Math.min((base || 0) + i * (step || 80), 900) + "ms");
    });
  }
  function bullets(items) {
    var ul = h("ul", "bullets");
    items.forEach(function (t) { add(ul, h("li", null, t)); });
    return ul;
  }
  function slug(s) { return s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  /* ------------------------------------------------------------------ blocks */
  var B = {};

  B.p = function (b) { return h("p", "lead rv", b.html); };
  B.sub = function (b) { var d = h("div", "rv"); add(d, h("h3", "sub", b.html)); if (b.hint) add(d, h("p", "hint", b.hint)); return d; };
  B.list = function (b) { var ul = bullets(b.items); stagger(ul.children, 70); return ul; };
  B.chips = function (b) {
    var d = h("div", "chips");
    b.items.forEach(function (t) { add(d, h("span", "chip", t)); });
    stagger(d.children, 45);
    return d;
  };

  B.cards = function (b) {
    var g = h("div", "cards c" + (b.cols || 3));
    b.items.forEach(function (c) {
      var card = h("div", "card" + (c.tone ? " t-" + c.tone : ""));
      var head = h("div", "card-head");
      if (c.icon) add(head, h("div", "ico", c.icon));
      add(head, h("h3", null, c.title));
      add(card, head);
      if (c.html) add(card, h("p", null, c.html));
      if (c.list) add(card, bullets(c.list));
      if (c.foot) add(card, h("p", null, c.foot));
      add(g, card);
    });
    stagger(g.children, 90);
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
    stagger(g.children, 120);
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
    stagger(tb.children, 60, 150);
    add(t, th, tb); add(w, t);
    return w;
  };

  var CALL = { tip: ["💡", ""], warn: ["⚠️", "warn"], info: ["ℹ️", "info"], teacher: ["🎓", "teacher"], todo: ["📝", "todo"] };
  B.callout = function (b) {
    var k = CALL[b.tone || "tip"];
    var d = h("div", "callout rv " + k[1]);
    var body = h("div");
    if (b.title) add(body, h("h4", null, b.title));
    if (b.html) add(body, h("p", null, b.html));
    if (b.steps) { var ol = h("ol"); b.steps.forEach(function (s) { add(ol, h("li", null, s)); }); add(body, ol); }
    if (b.list) add(body, bullets(b.list));
    if (b.foot) add(body, h("p", null, b.foot));
    add(d, h("div", "ico", b.icon || k[0]), body);
    return d;
  };

  B.toasts = function (b) {
    var g = h("div", "toasts");
    b.items.forEach(function (m) {
      var t = h("div", "toast");
      add(t, h("div", "ico", m.icon || "💬"), h("div", null, m.text + (m.note ? "<small>" + m.note + "</small>" : "")));
      add(g, t);
    });
    stagger(g.children, 110);
    return g;
  };

  /* code with a clickable legend: lines are arrays of [text, kind] */
  B.code = function (b) {
    var box = h("div", "codebox");
    var pre = h("pre", "code");
    pre.setAttribute("data-inview", "in");
    b.lines.forEach(function (line, i) {
      var ln = h("span", "ln");
      ln.style.setProperty("--d", i * 160 + "ms");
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
      Array.prototype.forEach.call(lg.children, function (x) { x.classList.remove("on"); });
      Array.prototype.forEach.call(pre.querySelectorAll(".tk"), function (t) { t.classList.toggle("hot", !on && t.dataset.k === k); });
      pre.classList.toggle("focus", !on);
      if (!on) btn.classList.add("on");
    }
    b.legend.forEach(function (g) {
      var btn = h("button");
      btn.type = "button";
      add(btn, h("span", "dot"), h("span", null, "<b>" + g.title + "</b><span class='tx'>" + g.html + "</span>"));
      btn.firstChild.style.background = g.color;
      btn.addEventListener("click", function () { focus(g.k, btn); });
      add(lg, btn);
    });
    stagger(lg.children, 90, 200);
    add(box, pre, lg);
    return box;
  };

  /* tap-to-reveal answers */
  B.reveal = function (b) {
    var wrap = h("div");
    var list = h("div", "reveal-list");
    b.items.forEach(function (it, i) {
      var btn = h("button", "reveal-item" + (b.style ? " " + b.style : ""));
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      var label = it.n != null ? it.n : (i + 1);
      btn.innerHTML = "<div class='reveal-q'><span class='n'>" + label + "</span><span class='qt'>" + it.q + "</span><span class='tog'>" + (b.cta || "Show answer") + "</span></div>" +
        "<div class='reveal-a'><div><div class='ans'>" + it.a + "</div></div></div>";
      btn.addEventListener("click", function () {
        var open = btn.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".tog").textContent = open ? "Hide" : (b.cta || "Show answer");
      });
      add(list, btn);
    });
    stagger(list.children, 70);
    add(wrap, list);
    if (b.items.length > 2) {
      var all = h("button", "reveal-all rv", "Reveal all");
      all.type = "button";
      all.addEventListener("click", function () {
        var anyClosed = list.querySelector(".reveal-item:not(.open)");
        Array.prototype.forEach.call(list.children, function (x) {
          if (!!anyClosed !== x.classList.contains("open")) x.click();
        });
        all.textContent = anyClosed ? "Hide all" : "Reveal all";
      });
      add(wrap, all);
    }
    return wrap;
  };

  /* choose-an-option practice with instant feedback */
  B.pick = function (b) {
    var list = h("div", "pick-list");
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      add(d, h("p", "pq", "<span class='n'>" + (it.n != null ? it.n : i + 1) + "</span><span>" + it.q + "</span>"));
      var opts = h("div", "opts");
      var why = h("div", "why", "<div><p></p></div>");
      it.options.forEach(function (o, oi) {
        var btn = h("button", "opt", o);
        btn.type = "button";
        btn.addEventListener("click", function () {
          var ok = oi === it.answer;
          Array.prototype.forEach.call(opts.children, function (x, xi) {
            x.disabled = true;
            if (xi === it.answer) x.classList.add("correct");
          });
          if (!ok) btn.classList.add("wrong");
          why.querySelector("p").innerHTML = (ok ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + (it.why || "");
          why.classList.add("show");
        });
        add(opts, btn);
      });
      add(d, opts, why);
      add(list, d);
    });
    stagger(list.children, 70);
    return list;
  };

  /* type-the-answer practice */
  function norm(s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/[.\s]+$/g, "").replace(/\s+/g, " ").trim(); }
  B.type = function (b) {
    var list = h("div", "pick-list");
    b.items.forEach(function (it, i) {
      var d = h("div", "pick-item");
      add(d, h("p", "pq", "<span class='n'>" + (i + 1) + "</span><span>" + it.q + "</span>"));
      var row = h("div", "type-row");
      var inp = h("input");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off");
      inp.setAttribute("aria-label", "Your answer for item " + (i + 1));
      inp.placeholder = b.placeholder || "Type your answer";
      var check = h("button", "btn", "Check"); check.type = "button";
      var show = h("button", "btn ghost", "Show"); show.type = "button";
      var why = h("div", "why", "<div><p></p></div>");
      function done(ok, revealed) {
        inp.classList.remove("wrong", "correct");
        if (ok || revealed) {
          if (revealed) inp.value = it.answers[0];
          inp.classList.add("correct"); inp.disabled = true; check.disabled = true; show.disabled = true;
          why.querySelector("p").innerHTML = (ok ? "<b>Correct.</b> " : "<b>Answer: " + it.answers[0] + ".</b> ") + (it.why || "");
          why.classList.add("show");
        } else {
          void inp.offsetWidth; inp.classList.add("wrong");
        }
      }
      function run() {
        if (!inp.value.trim()) { inp.focus(); return; }
        done(it.answers.map(norm).indexOf(norm(inp.value)) !== -1, false);
      }
      check.addEventListener("click", run);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
      show.addEventListener("click", function () { done(false, true); });
      add(row, inp, check, show);
      add(d, row, why);
      add(list, d);
    });
    stagger(list.children, 70);
    return list;
  };

  B.flow = function (b) {
    var f = h("div", "flow rv");
    b.nodes.forEach(function (n, i) {
      if (i) add(f, h("div", "arrow"));
      var d = h("div", "node" + (n.sys ? " sys" : ""));
      add(d, h("h3", null, (n.icon ? "<span>" + n.icon + "</span>" : "") + n.title));
      d.insertAdjacentHTML("beforeend", n.html);
      add(f, d);
    });
    if (b.under) {
      var u = h("div", "flow-under");
      var d2 = h("div", "node");
      add(d2, h("h3", null, (b.under.icon ? "<span>" + b.under.icon + "</span>" : "") + b.under.title));
      d2.insertAdjacentHTML("beforeend", b.under.html);
      add(u, h("div", "arrow v"), d2);
      add(f, u);
    }
    return f;
  };

  B.builder = function (b) {
    var w = h("div", "builder");
    var keys = b.key || [["prefix", "prefix"], ["root / base word", "root"], ["suffix", "suffix"]];
    var key = h("div", "bkey rv", keys.map(function (k) { return "<span class='bp " + k[1] + "' style='opacity:1;transform:none'>" + k[0] + "</span>"; }).join(""));
    add(w, key);
    b.items.forEach(function (it) {
      var row = h("div", "brow");
      row.setAttribute("data-inview", "in");
      var t = 0;
      it.parts.forEach(function (p, i) {
        if (i) { var pl = h("span", "bplus", "+"); pl.style.setProperty("--d", t + "ms"); add(row, pl); }
        var s = h("span", "bp " + p[1], p[0]); s.style.setProperty("--d", t + "ms"); add(row, s);
        t += 260;
      });
      if (it.result) {
        var eq = h("span", "beq", "="); eq.style.setProperty("--d", t + "ms");
        var res = h("span", "bres", it.result); res.style.setProperty("--d", (t + 120) + "ms");
        var mean = h("span", "bmean", it.meaning || ""); mean.style.setProperty("--d", (t + 380) + "ms");
        add(row, eq, res, mean);
      }
      add(w, row);
    });
    return w;
  };

  B.chat = function (b) {
    var wrap = h("div", "rv");
    var c = h("div", "chat");
    b.lines.forEach(function (ln) {
      var d = h("div", "bubble " + (ln[0] === b.right ? "b" : "a"));
      d.innerHTML = "<b class='who'>" + ln[0] + "</b>" + ln[1];
      add(c, d);
    });
    var timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      Array.prototype.forEach.call(c.children, function (x) { x.classList.remove("show"); });
      Array.prototype.forEach.call(c.children, function (x, i) {
        timers.push(setTimeout(function () { x.classList.add("show"); }, reduce ? 0 : 250 + i * 650));
      });
    }
    function all() { timers.forEach(clearTimeout); Array.prototype.forEach.call(c.children, function (x) { x.classList.add("show"); }); }
    c._play = play;
    c.setAttribute("data-inview", "play");
    var ctl = h("div", "chat-ctl");
    var r = h("button", "btn ghost", "↻ Replay"); r.type = "button"; r.addEventListener("click", play);
    var s = h("button", "btn ghost", "Show all"); s.type = "button"; s.addEventListener("click", all);
    add(ctl, r, s);
    add(wrap, c, ctl);
    return wrap;
  };

  B.reading = function (b) {
    var d = h("div", "reading rv");
    if (b.label) add(d, h("p", "lbl", b.label));
    b.paras.forEach(function (p) { add(d, h("p", null, p)); });
    return d;
  };

  /* stack of layers (top = user, bottom = hardware) */
  B.layers = function (b) {
    var w = h("div", "layers");
    b.items.forEach(function (it, i) {
      if (i) add(w, h("div", "layer-link"));
      var d = h("div", "layer" + (it.tone ? " l-" + it.tone : ""));
      add(d, h("div", "ico", it.icon || ""), h("div", null, "<b>" + it.title + "</b><span>" + it.html + "</span>"));
      d.style.setProperty("--w", (100 - (b.items.length - 1 - i) * 4) + "%");
      add(w, d);
    });
    stagger(w.querySelectorAll(".layer"), 130);
    return w;
  };

  /* shared: list of names linked to parts of a picture */
  function linked(w, pic, items) {
    var list = h("div", "unit-list");
    function sel(k) {
      var already = w.dataset.sel === k;
      w.dataset.sel = already ? "" : k;
      w.classList.toggle("focus", !already);
      Array.prototype.forEach.call(w.querySelectorAll("[data-k]"), function (x) { x.classList.toggle("on", !already && x.dataset.k === k); });
    }
    items.forEach(function (it) {
      var btn = h("button", null, "<b>" + it.title + "</b><span>" + it.html + "</span>");
      btn.type = "button"; btn.dataset.k = it.k;
      btn.addEventListener("click", function () { sel(it.k); });
      add(list, btn);
    });
    stagger(list.children, 60, 150);
    Array.prototype.forEach.call(pic.querySelectorAll("[data-k]"), function (g) {
      g.setAttribute("role", "button"); g.setAttribute("tabindex", "0");
      g.addEventListener("click", function (e) { e.stopPropagation(); sel(g.dataset.k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); sel(g.dataset.k); } });
    });
    add(w, pic, list);
    return w;
  }

  /* mock application window with a Print dialog box */
  B.gui = function (b) {
    var w = h("div", "unit gui rv");
    var n = function (i) { return "<i class='gn'>" + i + "</i>"; };
    var pic = h("div", null,
      "<div class='win' aria-label='Simplified word processor window with a Print dialog box'>" +
        "<div class='w-title' data-k='title'>" + n(1) + "<span>Report.docx – WriteRight</span><span class='w-ctl'>–&nbsp;&nbsp;□&nbsp;&nbsp;×</span></div>" +
        "<div class='w-menu' data-k='menu'>" + n(2) + "<span>File</span><span>Edit</span><span>View</span><span>Insert</span><span>Format</span><span>Help</span></div>" +
        "<div class='w-tool' data-k='tool'>" + n(3) + "<b>B</b><i>I</i><u>U</u><span>≡</span><span>A</span><span>⎙</span></div>" +
        "<div class='w-body'>" +
          "<div class='w-dialog' data-k='dialog'>" + n(4) +
            "<div class='d-head'><b>Print</b><span>×</span></div>" +
            "<div class='d-row'><label>Printer:</label><span class='d-drop' data-k='drop'>" + n(5) + "Office Printer 2 <em>▼</em></span></div>" +
            "<div class='d-row top'><label>Pages:</label><div class='d-radio' data-k='radio'>" + n(6) +
              "<span><em class='r on'></em>All</span><span><em class='r'></em>Current page</span><span><em class='r'></em>Custom: <span class='d-text' data-k='text'>" + n(7) + "1-3</span></span></div></div>" +
            "<div class='d-row'><span class='d-check' data-k='check'>" + n(8) + "<em class='c'>✓</em>Print on both sides</span></div>" +
            "<div class='d-btns' data-k='btn'>" + n(9) + "<span class='pb'>Print</span><span>Cancel</span></div>" +
          "</div>" +
          "<div class='w-scroll' data-k='scroll'>" + n(10) + "<span></span></div>" +
        "</div>" +
        "<div class='w-status' data-k='status'>" + n(11) + "<span>Page 1 of 3</span><span>412 words</span><span>English (UK)</span></div>" +
      "</div><p class='cap'>A simplified, original drawing of a word processor with a Print dialog box.</p>");
    return linked(w, pic, b.items);
  };

  /* eight toggleable bits with live decimal / hex / octal values */
  B.bits = function (b) {
    var w = h("div", "bits rv");
    var row = h("div", "bit-row");
    var out = h("div", "bit-out");
    var state = (b.start || "00000000").split("").map(Number);
    function render() {
      var val = 0, parts = [];
      state.forEach(function (s, i) { var pv = Math.pow(2, 7 - i); if (s) { val += pv; parts.push(pv); } });
      Array.prototype.forEach.call(row.children, function (c, i) {
        c.classList.toggle("on", !!state[i]);
        c.querySelector(".bv").textContent = state[i];
        c.setAttribute("aria-pressed", state[i] ? "true" : "false");
      });
      var hex = val.toString(16).toUpperCase(); if (hex.length < 2) hex = "0" + hex;
      out.innerHTML =
        "<div><small>Binary</small><b class='mono'>" + state.join("").replace(/(....)(....)/, "$1 $2") + "<sub>2</sub></b></div>" +
        "<div><small>Decimal</small><b class='mono'>" + val + "</b></div>" +
        "<div><small>Hexadecimal</small><b class='mono'>0x" + hex + "</b></div>" +
        "<div><small>Octal</small><b class='mono'>" + val.toString(8) + "<sub>8</sub></b></div>" +
        "<p>" + (parts.length ? parts.join(" + ") + " = <b>" + val + "</b>" : "All bits are 0, so the value is <b>0</b>") + "</p>";
    }
    state.forEach(function (_, i) {
      var c = h("button", "bit", "<small>2<sup>" + (7 - i) + "</sup> = " + Math.pow(2, 7 - i) + "</small><span class='bv'>0</span>" + (i === 0 ? "<em>MSB</em>" : i === 7 ? "<em>LSB</em>" : "<em>&nbsp;</em>"));
      c.type = "button";
      c.setAttribute("aria-label", "Bit with place value " + Math.pow(2, 7 - i));
      c.addEventListener("click", function () { state[i] = state[i] ? 0 : 1; render(); });
      add(row, c);
    });
    add(w, row, out);
    render();
    return w;
  };

  /* system unit diagram with linked hotspots */
  B.unit = function (b) {
    var w = h("div", "unit rv");
    var svg =
      '<svg viewBox="0 0 600 440" role="img" aria-label="System unit (case), side view">' +
      '<rect x="6" y="6" width="588" height="428" rx="14" fill="#eef2f7" stroke="#c5cfdd" stroke-width="2"/>' +
      '<line x1="110" y1="95" x2="110" y2="122" stroke="#27364d" stroke-width="4"/>' +
      '<g class="hs" data-k="mb" tabindex="0"><rect class="shape" x="24" y="120" width="552" height="296" rx="8" fill="#2f6b4f"/><text x="566" y="404" text-anchor="end" fill="#fff">Motherboard</text></g>' +
      '<g class="hs" data-k="psu" tabindex="0"><rect class="shape" x="24" y="24" width="220" height="72" rx="6" fill="#465166"/><text x="134" y="65" text-anchor="middle" fill="#fff">Power supply unit (PSU)</text></g>' +
      '<g class="hs" data-k="fan" tabindex="0"><circle class="shape" cx="520" cy="62" r="42" fill="#8c95a6"/><g class="fan-blades" fill="#aab2c0"><ellipse cx="520" cy="40" rx="9" ry="20"/><ellipse cx="520" cy="84" rx="9" ry="20"/><ellipse cx="498" cy="62" rx="20" ry="9"/><ellipse cx="542" cy="62" rx="20" ry="9"/></g><circle cx="520" cy="62" r="17" fill="#5d6678"/><text x="520" y="66" text-anchor="middle" fill="#fff" style="font-size:12px">Fan</text></g>' +
      '<g class="hs" data-k="ports" tabindex="0"><rect class="shape" x="36" y="134" width="46" height="200" rx="4" fill="#8c93a8"/><text x="59" y="238" text-anchor="middle" fill="#fff">Ports</text></g>' +
      '<g class="hs" data-k="cpu" tabindex="0"><rect class="shape" x="128" y="146" width="136" height="122" rx="6" fill="#b9c0cd"/><text x="196" y="212" text-anchor="middle" fill="#122033">CPU + cooler</text></g>' +
      '<g class="hs" data-k="ram" tabindex="0"><rect x="296" y="138" width="78" height="150" fill="transparent"/><rect class="shape" x="300" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="319" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="338" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="357" y="140" width="12" height="130" fill="#1d3c6e"/><text x="335" y="290" text-anchor="middle" fill="#fff">RAM slots</text></g>' +
      '<g class="hs" data-k="ssd" tabindex="0"><rect class="shape" x="128" y="284" width="140" height="30" rx="4" fill="#c9a227"/><text x="198" y="304" text-anchor="middle" fill="#122033">M.2 SSD</text></g>' +
      '<g class="hs" data-k="gpu" tabindex="0"><rect class="shape" x="100" y="338" width="340" height="40" rx="5" fill="#2d3445"/><text x="270" y="363" text-anchor="middle" fill="#fff">Graphics card (GPU)</text></g>' +
      "</svg>";
    var left = h("div", null, svg + "<p class='cap'>System unit (case), side view — tap a part.</p>");
    var list = h("div", "unit-list");
    function sel(k) {
      var already = w.dataset.sel === k;
      w.dataset.sel = already ? "" : k;
      w.classList.toggle("focus", !already);
      Array.prototype.forEach.call(w.querySelectorAll("[data-k]"), function (x) { x.classList.toggle("on", !already && x.dataset.k === k); });
    }
    b.items.forEach(function (it) {
      var btn = h("button", null, "<b>" + it.title + "</b><span>" + it.html + "</span>");
      btn.type = "button"; btn.dataset.k = it.k;
      btn.addEventListener("click", function () { sel(it.k); });
      add(list, btn);
    });
    stagger(list.children, 70, 150);
    add(w, left, list);
    Array.prototype.forEach.call(left.querySelectorAll(".hs"), function (g) {
      g.setAttribute("role", "button");
      g.addEventListener("click", function () { sel(g.dataset.k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sel(g.dataset.k); } });
    });
    return w;
  };

  /* ------------------------------------------------------------------ page */
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function build() {
    document.title = "Lecture " + L.code + " — " + L.short + " — Forlab";

    var bar = h("div", "bar");
    bar.innerHTML = "<div class='wrap bar-in'><a class='logo' href='https://forlab.me'>For<i>Lab</i>.</a>" +
      "<div class='bar-title'><b>Lecture " + L.code + "</b> · " + L.short + "</div>" +
      "<a class='bar-back' href='../'>← All lectures</a></div><div class='bar-progress'><span id='prog'></span></div>";
    add(app, bar);

    var main = h("main", "wrap");
    var hero = h("section", "hero");
    add(hero, h("div", "meta", "English for Computing · Week " + L.week + " · Lecture " + L.code),
      h("h1", null, L.title), h("p", "intro", L.intro));
    var stage = h("div", "stage");
    var pos = [[12, 8], [70, 12], [6, 62], [74, 70], [38, 6], [44, 80], [84, 40], [2, 34]];
    L.words.slice(0, pos.length).forEach(function (wd, i) {
      var s = h("span", "fw", wd);
      s.style.left = pos[i][0] + "%"; s.style.top = pos[i][1] + "%";
      s.style.animationDelay = (0.9 + i * 0.22) + "s, " + (1.9 + i * 0.4) + "s";
      add(stage, s);
    });
    add(stage, h("div", "stage-core", "<strong>" + L.code + "</strong><small>Week " + L.week + "</small>"));
    add(hero, stage);

    var out = h("div", "outcomes rv");
    add(out, h("h2", null, "By the end of this lecture, you will be able to:"));
    var ol = h("ol");
    L.outcomes.forEach(function (o) { add(ol, h("li", null, "<span>" + o + "</span>")); });
    add(out, ol);
    var toc = h("div", "toc");
    L.scenes.forEach(function (s, i) { add(toc, h("a", null, pad(i + 1) + " · " + (s.nav || s.title))).href = "#s" + (i + 1); });
    var ql = h("a", "quiz-link", "★ Final quiz"); ql.href = "#quiz"; add(toc, ql);
    add(out, toc);
    add(hero, out);
    add(main, hero);

    L.scenes.forEach(function (s, i) {
      var sec = h("section", "scene");
      sec.id = "s" + (i + 1);
      var head = h("div", "scene-head rv");
      add(head, h("div", "scene-num", pad(i + 1)), h("div", null, (s.kicker ? "<div class='scene-kicker'>" + s.kicker + "</div>" : "") + "<h2>" + s.title + "</h2>"));
      add(sec, head);
      s.blocks.forEach(function (b) {
        if (!B[b.t]) throw new Error("Unknown block type: " + b.t);
        var el = B[b.t](b);
        var wrap = h("div", "block");
        add(wrap, el);
        add(sec, wrap);
      });
      add(main, sec);
    });

    add(main, quiz());

    if (L.refs) {
      var refs = h("details", "refs");
      var ul = h("ul");
      L.refs.forEach(function (r) { add(ul, h("li", null, r)); });
      add(refs, h("summary", null, "References used in this lecture"), ul);
      if (L.refsNote) add(refs, h("p", null, "<i>" + L.refsNote + "</i>"));
      add(main, refs);
    }

    var pager = h("div", "pager");
    var p = h("a", null, L.prev ? "← " + L.prev.label : "← All lectures"); p.href = L.prev ? L.prev.href : "../";
    var n = h("a", null, L.next ? L.next.label + " →" : "All lectures →"); n.href = L.next ? L.next.href : "../";
    add(pager, p, n);
    add(main, pager);
    add(app, main);
  }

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
    var Q = L.quiz, idx, score, missed;

    function start() {
      idx = 0; score = 0; missed = [];
      box.innerHTML = "";
      add(box, h("div", "meta", "Final quiz · Lecture " + L.code), h("h2", null, "Check what you learned"),
        h("p", "qintro", Q.length + " questions on the content of this lecture. You get the explanation after every answer."));
      var pips = h("div", "pips");
      Q.forEach(function () { add(pips, h("span", "pip")); });
      add(box, pips);
      var slot = h("div"); slot.id = "qslot";
      add(box, slot);
      show();
    }

    function show() {
      var q = Q[idx];
      var slot = box.querySelector("#qslot");
      var pips = box.querySelectorAll(".pip");
      pips[idx].classList.add("now");
      slot.innerHTML = "";
      var card = h("div", "qcard");
      add(card, h("div", "qcount", "Question " + (idx + 1) + " of " + Q.length), h("p", "qtext", q.q));
      var opts = h("div", "qopts");
      var order = shuffle(q.options.map(function (_, i) { return i; }));
      var fb = null;
      order.forEach(function (oi, pos) {
        var btn = h("button", "qopt", "<span class='k'>" + "ABCD".charAt(pos) + "</span><span>" + q.options[oi] + "</span>");
        btn.type = "button";
        btn.addEventListener("click", function () {
          var ok = oi === q.answer;
          Array.prototype.forEach.call(opts.children, function (x, xi) {
            x.disabled = true;
            if (order[xi] === q.answer) x.classList.add("correct"); else if (x !== btn) x.classList.add("dim");
          });
          if (ok) score++; else { btn.classList.add("wrong"); missed.push({ q: q, chosen: q.options[oi] }); }
          pips[idx].classList.remove("now");
          pips[idx].classList.add(ok ? "ok" : "no");
          fb = h("div", "qfb" + (ok ? "" : " no"), "<b>" + (ok ? "Correct!" : "Not quite.") + "</b> " + q.why);
          fb.setAttribute("role", "status");
          var nav = h("div", "qnav");
          var next = h("button", "btn", idx === Q.length - 1 ? "See my result →" : "Next question →");
          next.type = "button";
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
      var C = 2 * Math.PI * 62;
      var msg = pct === 1 ? ["Perfect score!", "Every answer correct. You are ready for the next lecture."]
        : pct >= 0.8 ? ["Great work!", "You know this lecture well. Check the points below, then move on."]
        : pct >= 0.5 ? ["Good start.", "Review the points below, revisit those parts of the lecture, and try again."]
        : ["Keep going.", "Go through the lecture once more, then retry the quiz. The explanations below will help."];
      var res = h("div", "result");
      res.innerHTML = "<svg class='ring' viewBox='0 0 150 150' aria-hidden='true'><circle class='tr' cx='75' cy='75' r='62'/><circle class='fg' cx='75' cy='75' r='62' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/><text x='75' y='75'>" + score + "/" + Q.length + "</text></svg>" +
        "<div><h3>" + msg[0] + "</h3><p>You scored <b>" + score + " out of " + Q.length + "</b>. " + msg[1] + "</p></div>";
      add(slot, res);
      setTimeout(function () { res.querySelector(".fg").style.strokeDashoffset = C * (1 - pct); }, 80);
      if (missed.length) {
        var rev = h("div", "review");
        add(rev, h("h4", null, "Review these points"));
        missed.forEach(function (m) {
          add(rev, h("div", "rev", "<div class='rq'>" + m.q.q + "</div><div class='ra'>✓ " + m.q.options[m.q.answer] + "</div><div class='rw'>" + m.q.why + "</div>"));
        });
        add(slot, rev);
      }
      var end = h("div", "qend");
      var again = h("button", "btn", "↻ Try again"); again.type = "button";
      again.addEventListener("click", function () { start(); sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
      add(end, again);
      var nx = h("a", "btn alt", L.next ? "Next: " + L.next.label + " →" : "Back to all lectures →");
      nx.href = L.next ? L.next.href : "../";
      add(end, nx);
      add(slot, end);
      try {
        var key = "forlab:efc:" + L.code;
        var best = parseInt(localStorage.getItem(key) || "-1", 10);
        if (score > best) localStorage.setItem(key, String(score));
        localStorage.setItem(key + ":total", String(Q.length));
      } catch (e) { /* storage unavailable: the page still works */ }
    }

    start();
    return sec;
  }

  /* ------------------------------------------------------------------ motion */
  function countUp(el) {
    var to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec, 10) || 0, suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
    var t0 = null, dur = 1500;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function observe() {
    var targets = document.querySelectorAll(".rv, [data-inview], .big[data-to]");
    function fire(el) {
      el.classList.add("in");
      if (el.dataset.to != null && !el.dataset.done) { el.dataset.done = "1"; countUp(el); }
      if (el.dataset.inview === "play" && el._play && !el.dataset.done) { el.dataset.done = "1"; el._play(); }
    }
    if (!("IntersectionObserver" in window)) { Array.prototype.forEach.call(targets, fire); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { fire(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(targets, function (t) { io.observe(t); });

    var prog = document.getElementById("prog"), ticking = false;
    function upd() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  build();
  observe();

  var loader = document.getElementById("loader"), t0 = performance.now();
  function hide() { setTimeout(function () { loader.classList.add("is-hidden"); }, Math.max(0, 600 - (performance.now() - t0))); }
  if (loader) { if (document.readyState === "complete") hide(); else window.addEventListener("load", hide); }
})();
