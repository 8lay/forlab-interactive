/* The animated summary pages: the opening scene, then the lecture's summaryDeck, section by section.
   window.SUMMARY_META = { code } comes from the page (tools/build-course.mjs). */
(function () {
  var META = window.SUMMARY_META || {}, CODE = META.code;
  var UNIT = META.part ? "Chapter " + META.chapter + " · Part " + META.part : "Lecture " + CODE;
  var SUBJECT_ID = META.subjectId || decodeURIComponent(location.pathname.split("/")[2]);
  var hero = document.getElementById("hero"), terminal = document.getElementById("terminal"), seed = document.getElementById("seed");
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the dot sits exactly on the light of the thing at the centre (the week's scene), and that thing grows from it */
  function playOpening() {
    var led = (terminal.getAttribute("data-led") || "100,258").split(",");
    function placeSeed() {
      /* measured from the untransformed box, which is right even while it is still scaled down */
      var box = terminal.offsetParent ? { left: terminal.offsetLeft, top: terminal.offsetTop, width: terminal.offsetWidth, height: terminal.offsetHeight } : null;
      if (!box) return;
      var fx = +led[0] / 200, fy = +led[1] / 420; /* the light's place in the drawing (viewBox 200 x 420) */
      seed.style.left = (box.left + box.width * fx) + "px";
      seed.style.top = (box.top + box.height * fy) + "px";
      terminal.style.setProperty("--ox", (fx * 100) + "%");
      terminal.style.setProperty("--oy", (fy * 100) + "%");
    }
    placeSeed();
    window.addEventListener("resize", placeSeed);
    /* start once the fonts are in, so the letters do not jump */
    var start = function () { if (!still) hero.classList.add("play"); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
    if (still) seed.style.display = "none";
    /* the dot is gone once the thing at the centre has grown */
    setTimeout(function () { seed.style.display = "none"; }, 2200);
    /* the scene's own motion (a fan, steam, blinking lights) pauses while it is scrolled out of view */
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { hero.classList.toggle("away", !es[es.length - 1].isIntersecting); }).observe(hero);

    /* after the opening, the scene follows the pointer a little: nearer things move more */
    var layers = [].slice.call(document.querySelectorAll(".layer[data-depth], .decor[data-depth]")), ready = false, raf = 0, px = 0, py = 0;
    setTimeout(function () { ready = true; layers.forEach(function (l) { l.style.animation = "none"; l.style.opacity = "1"; l.style.transform = "none"; }); }, still ? 0 : 3700);
    hero.addEventListener("pointermove", function (e) {
      if (!ready || still || e.pointerType === "touch") return;
      var r = hero.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        layers.forEach(function (l) { var d = +l.dataset.depth; l.style.transform = "translate(" + (-px * d).toFixed(1) + "px," + (-py * d * .5).toFixed(1) + "px)"; });
      });
    });

  }
  if (terminal) playOpening();

  /* the summary: from the lecture itself (signed-in readers only, like the lecture) */
  var box = document.getElementById("content"), ACC = window.ForlabAccount;
  function reveal(root) {
    var items = [].slice.call(root.querySelectorAll(".reveal"));
    if (still || !("IntersectionObserver" in window)) { items.forEach(function (x) { x.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (x) { io.observe(x); });
  }
  reveal(document);
  function fetchSource() {
    var local = window.FORLAB_LECTURES_FROM && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? window.FORLAB_LECTURES_FROM : null;
    if (local) return fetch(local + CODE).then(function (r) { if (!r.ok) throw { status: r.status }; return r.text(); });
    if (!ACC || !ACC.call) return Promise.reject({ status: 0 });
    return ACC.call("GET", "/api/lectures/" + encodeURIComponent(SUBJECT_ID) + "/" + encodeURIComponent(CODE)).then(function (r) { if (!r.ok || !r.json.source) throw { status: r.status, json: r.json }; return r.json.source; });
  }
  function signInBox(text) {
    box.innerHTML = "<div class='gatebox reveal in'><p>" + text + "</p><button class='btn pri' type='button' id='sumIn'>Sign in</button></div>";
    document.getElementById("sumIn").addEventListener("click", function () { if (window.ForlabUI) window.ForlabUI.signIn("Sign in to read the " + UNIT + " summary."); });
  }
  /* ---- the animated summary, built from the lecture's summaryDeck; each section plays when it comes into view */
  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function sup(n) { return String(n).split("").map(function (d) { return SUP[+d]; }).join(""); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, still ? 0 : ms); }); }
  /* run play() once the element is well in view */
  function whenSeen(node, play) {
    if (still || !("IntersectionObserver" in window)) { play(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); play(); } }); }, { threshold: .35 });
    io.observe(node);
  }
  function head(sec, d) {
    sec.appendChild(el("p", "kicker reveal", esc(d.kicker)));
    sec.appendChild(el("h2", "reveal", d.title));
    if (d.lead) sec.appendChild(el("p", "lead reveal", d.lead));
  }
  function noteOf(sec, d) { if (d.note) sec.appendChild(el("p", "note reveal", d.note)); }

  var SECTIONS = {
    /* 1. one value, all four systems at once; it counts up the first time, then the reader picks */
    systems: function (sec, d) {
      var panel = el("div", "panel reveal");
      var top = el("div", "sys-top");
      top.appendChild(el("span", "lbl", "Value"));
      var chips = d.values.map(function (v) { var b = el("button", "chipbtn", String(v)); b.type = "button"; b.setAttribute("aria-pressed", "false"); top.appendChild(b); return b; });
      var range = el("input", "sys-range"); range.type = "range"; range.min = 0; range.max = 255; range.value = 0; range.setAttribute("aria-label", "Value from 0 to 255");
      top.appendChild(range);
      var rows = el("div", "sys-rows");
      var nums = d.rows.map(function (r) {
        var row = el("div", "sys-row");
        row.appendChild(el("div", "sys-name", "<b>" + esc(r.name) + "</b><span>base " + r.base + " · " + esc(r.digits) + "</span>"));
        var num = el("div", "sys-num"); num.setAttribute("aria-live", "off"); row.appendChild(num);
        row.appendChild(el("div", "sys-use", r.use));
        rows.appendChild(row);
        return { num: num, base: r.base, last: "" };
      });
      panel.appendChild(top); panel.appendChild(rows);
      sec.appendChild(panel);
      var live = el("p", "", ""); live.setAttribute("aria-live", "polite"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"; sec.appendChild(live);
      function show(v, announce) {
        nums.forEach(function (n) {
          var s = v.toString(n.base).toUpperCase(), old = n.last;
          /* digits that changed roll in; the rest stay still */
          n.num.innerHTML = s.split("").map(function (ch, i) { var j = old.length - s.length + i; return "<i" + (old[j] !== ch ? " class='tick'" : "") + ">" + ch + "</i>"; }).join("") + "<sub>" + n.base + "</sub>";
          n.last = s;
        });
        range.value = v;
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(+c.textContent === v)); });
        if (announce) live.textContent = v + " is " + nums.map(function (n) { return n.last + " in base " + n.base; }).join(", ");
      }
      var counting = 0;
      function countTo(target) {
        var from = +range.value, t0 = performance.now(), dur = still ? 0 : 1100, my = ++counting;
        (function step(now) {
          if (my !== counting) return;
          var k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
          show(Math.round(from + (target - from) * e), k === 1);
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }
      chips.forEach(function (c) { c.addEventListener("click", function () { countTo(+c.textContent); }); });
      range.addEventListener("input", function () { counting++; show(+range.value, true); });
      show(0);
      whenSeen(panel, function () { countTo(d.values[0]); });
      noteOf(sec, d);
    },

    /* 2. place value: the powers, the digits, each product, then the sum */
    place: function (sec, d) {
      var panel = el("div", "panel reveal");
      var tabs = el("div", "tabs"), stage = el("div", ""), sum = el("p", "pv-sum");
      sum.setAttribute("aria-live", "polite");
      panel.appendChild(tabs); panel.appendChild(stage); panel.appendChild(sum);
      sec.appendChild(panel);
      var run = 0;
      function build(it) {
        var my = ++run, ds = it.digits.split(""), k = ds.length, b = it.base;
        var grid = el("div", "pv"); grid.style.setProperty("--n", k);
        var parts = [], total = 0;
        ds.forEach(function (ch, i) {
          var p = k - 1 - i, pv = Math.pow(b, p), v = parseInt(ch, 16), col = el("div", "pv-col"); col.style.setProperty("--i", i);
          total += v * pv;
          parts.push(v * pv);
          if (b === 2 && i === 0) col.appendChild(el("span", "pv-tag", "MSB"));
          if (b === 2 && i === k - 1) col.appendChild(el("span", "pv-tag", "LSB"));
          col.appendChild(el("span", "pv-pow", b + sup(p)));
          col.appendChild(el("span", "pv-val", String(pv)));
          col.appendChild(el("span", "pv-dig", ch + (/[A-F]/.test(ch) ? "<small>= " + v + "</small>" : "")));
          col.appendChild(el("span", "pv-prod", v + " × " + pv + "<br>= " + (v * pv)));
          grid.appendChild(col);
        });
        stage.innerHTML = ""; stage.appendChild(grid);
        sum.classList.remove("on"); sum.innerHTML = "";
        var line = parts.join(" + ") + " = <b>" + total + "</b>" + (b !== 10 ? " in decimal" : "");
        wait(60).then(function () { if (my === run) grid.classList.add("s1"); return wait(500); })
          .then(function () { if (my === run) grid.classList.add("s2"); return wait(450 + k * 120); })
          .then(function () { if (my === run) grid.classList.add("s3"); return wait(350 + k * 160); })
          .then(function () { if (my === run) { sum.innerHTML = line; sum.classList.add("on"); } });
      }
      var btns = d.items.map(function (it, i) {
        var x = el("button", "chipbtn", esc(it.label)); x.type = "button"; x.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        x.addEventListener("click", function () { btns.forEach(function (y) { y.setAttribute("aria-pressed", String(y === x)); }); build(it); });
        tabs.appendChild(x); return x;
      });
      whenSeen(panel, function () { build(d.items[0]); });
      noteOf(sec, d);
    },

    /* 3. the same bits, grouped in fours (hex) and in threes (octal), from the right */
    groups: function (sec, d) {
      var wrap = el("div", "grp-wrap reveal");
      var panel = el("div", "panel");
      var tabs = el("div", "tabs"), row = el("div", "grp"), out = el("p", "grp-out");
      out.setAttribute("aria-live", "polite");
      panel.appendChild(tabs); panel.appendChild(row); panel.appendChild(out);
      var rules = el("div", "grp-rules");
      var ruleEls = d.rules.map(function (r) { var x = el("div", "rule", "<b>" + esc(r.title) + "</b><p>" + r.html + "</p>"); rules.appendChild(x); return x; });
      wrap.appendChild(panel); wrap.appendChild(rules);
      sec.appendChild(wrap);
      var bits = d.bits, value = parseInt(bits, 2), run = 0;
      var MODES = [{ size: 4, base: 16, name: "Hex: groups of 4" }, { size: 3, base: 8, name: "Octal: groups of 3" }];
      function build(m, mi) {
        var my = ++run;
        ruleEls.forEach(function (r, i) { r.classList.toggle("on", i === mi); });
        var pad = (m.size - bits.length % m.size) % m.size, full = new Array(pad + 1).join("0") + bits, groups = [];
        for (var i = 0; i < full.length; i += m.size) groups.push(full.slice(i, i + m.size));
        row.className = "grp"; row.innerHTML = "";
        groups.forEach(function (g, gi) {
          var col = el("div", "g"); col.style.setProperty("--i", gi);
          var bb = el("div", "g-bits");
          g.split("").forEach(function (c, ci) { var isPad = gi * m.size + ci < pad; bb.appendChild(el("span", "bit" + (isPad ? " pad" : ""), c)); });
          var v = parseInt(g, 2);
          col.appendChild(bb);
          col.appendChild(el("div", "g-val", "<span>" + g + " = " + v + "</span><b>" + v.toString(16).toUpperCase() + "</b>"));
          row.appendChild(col);
        });
        out.classList.remove("on");
        out.innerHTML = bits + "<sub>2</sub> = <b>" + value.toString(m.base).toUpperCase() + "<sub>" + m.base + "</sub></b> = " + value + "<sub>10</sub>" + (pad ? "<small class='grp-pad'>" + pad + " zero" + (pad > 1 ? "s" : "") + " added on the left, to make full groups</small>" : "");
        return wait(80).then(function () { if (my === run) row.classList.add("split"); return wait(450); })
          .then(function () { if (my === run) row.classList.add("vals"); return wait(500 + groups.length * 260); })
          .then(function () { if (my === run) out.classList.add("on"); return my; });
      }
      var btns = MODES.map(function (m, i) {
        var x = el("button", "chipbtn", m.name); x.type = "button"; x.setAttribute("aria-pressed", "false");
        x.addEventListener("click", function () { auto = false; btns.forEach(function (y) { y.setAttribute("aria-pressed", String(y === x)); }); build(m, i); });
        tabs.appendChild(x); return x;
      });
      var auto = true;
      function pick(i) { btns.forEach(function (y, j) { y.setAttribute("aria-pressed", String(i === j)); }); return build(MODES[i], i); }
      /* the first time: hex, then octal by itself */
      whenSeen(panel, function () { pick(0).then(function () { return wait(2600); }).then(function () { if (auto) pick(1); }); });
    },

    /* 4. transistors are switches: they flip to the bits; ten levels are hard to read, two are not */
    switches: function (sec, d) {
      var panel = el("div", "panel reveal");
      var rowEl = el("div", "sw-row");
      var sws = d.bits.split("").map(function () { var s = el("div", "sw", "<span class='sw-t' aria-hidden='true'></span><b>0</b>"); rowEl.appendChild(s); return s; });
      panel.appendChild(rowEl);
      var lv = el("div", "levels");
      var ten = "", two = "";
      for (var i = 0; i < 10; i++) ten += "<i style='top:" + (i * 10) + "%'></i>";
      lv.innerHTML = "<div class='lv ten'><h4>Ten voltage levels</h4><div class='gauge'>" + ten + "<span class='needle'></span></div><p>Is that 4, 5 or 6? Close levels are hard to tell apart.</p></div>" +
        "<div class='lv two'><h4>Two states</h4><div class='gauge'><i style='top:50%'></i><span class='band' style='top:0;height:50%'>ON · 1</span><span class='band' style='top:50%;height:50%'>OFF · 0</span><span class='needle'></span></div><p>On or off: easy and reliable to detect.</p></div>";
      panel.appendChild(lv);
      sec.appendChild(panel);
      whenSeen(panel, function () {
        d.bits.split("").forEach(function (c, i) {
          setTimeout(function () { sws[i].classList.toggle("on", c === "1"); sws[i].querySelector("b").textContent = c; }, still ? 0 : 200 + i * 160);
        });
      });
    },

    /* 5. notation on the front, how to say it on the back */
    flip: function (sec, d) { SECTIONS.say(sec, d, true); },
    say: function (sec, d, plain) {
      var grid = el("div", "say reveal" + (plain ? " plain" : ""));
      var cards = d.items.map(function (it) {
        var c = el("button", "card3"); c.type = "button"; c.setAttribute("aria-pressed", "false");
        c.setAttribute("aria-label", it[0] + (plain ? ": tap to see the answer" : ": tap to see how to say it"));
        c.innerHTML = "<span class='in3'><span class='f'><b>" + esc(it[0]) + "</b><span>" + (plain ? "Think, then tap" : "Say it, then tap") + "</span></span><span class='bk'><b>" + esc(it[1]) + "</b>" + (it[2] ? "<span>" + esc(it[2]) + "</span>" : "") + "</span></span>";
        c.addEventListener("click", function () { var on = c.getAttribute("aria-pressed") !== "true"; c.setAttribute("aria-pressed", String(on)); c.setAttribute("aria-label", on ? it[0] + ": " + it[1] : it[0] + (plain ? ": tap to see the answer" : ": tap to see how to say it")); });
        grid.appendChild(c); return c;
      });
      sec.appendChild(grid);
      /* the first card turns once by itself, so the reader sees what to do */
      whenSeen(grid, function () { if (still) return; setTimeout(function () { cards[0].click(); setTimeout(function () { cards[0].click(); }, 1700); }, 400); });
      noteOf(sec, d);
    },

    /* a term, then a line drawn to what it means, one pair after another */
    pairs: function (sec, d) {
      var list = el("div", "pairs reveal");
      var rows = d.items.map(function (it, i) {
        var r = el("div", "pair");
        r.style.setProperty("--i", i);
        r.innerHTML = "<span class='pl'>" + it[0] + "</span><span class='pline' aria-hidden='true'><i></i></span><span class='pr'>" + it[1] + "</span>";
        list.appendChild(r); return r;
      });
      sec.appendChild(list);
      whenSeen(list, function () { rows.forEach(function (r, i) { setTimeout(function () { r.classList.add("on"); }, still ? 0 : i * 320); }); });
      noteOf(sec, d);
    },

    /* an order: each step lights up in turn, joined by a line that fills */
    steps: function (sec, d) {
      /* up: true draws a stack from the bottom up (the first item at the bottom, the last on top), and it lights up
         in that order */
      var box = el("ol", "steps reveal" + (d.up ? " up" : ""));
      var items = d.items.map(function (t, i) { var li = el("li", "", "<span class='sn'>" + (i + 1) + "</span><span class='st'>" + t + "</span>"); box.appendChild(li); return li; });
      sec.appendChild(box);
      whenSeen(box, function () { items.forEach(function (li, i) { setTimeout(function () { li.classList.add("on"); }, still ? 0 : 200 + i * 360); }); });
      noteOf(sec, d);
    },

    /* 6. word parts: the prefix, then its number, built up piece by piece */
    parts: function (sec, d) {
      var grid = el("div", "parts reveal");
      var items = d.items.map(function (it) {
        var p = el("div", "part");
        p.innerHTML = "<span class='pfx'>" + esc(it.part) + "</span><div class='eq" + (it.value.length > 6 ? " long" : "") + "'>" + it.value.split(" ").map(function (t, i) { return "<span style='transition-delay:" + (i * 220) + "ms'>" + esc(t) + "&nbsp;</span>"; }).join("") + "</div><p>→ " + it.words + "</p>";
        grid.appendChild(p); return p;
      });
      sec.appendChild(grid);
      whenSeen(grid, function () { items.forEach(function (p, i) { setTimeout(function () { p.classList.add("on"); }, still ? 0 : i * 380); }); });
      noteOf(sec, d);
    },

    /* 7. the exit question: choose, then watch why: decimal adds eight place values, hex reads two groups */
    exit: function (sec, d) {
      var panel = el("div", "panel reveal");
      panel.appendChild(el("p", "exitq", d.q));
      var opts = el("div", "opts");
      var keys = "ABCD";
      /* the answers in a mixed order that is the same on every visit (seeded by the question) */
      var seed = 0; for (var si = 0; si < d.q.length; si++) seed = (seed * 31 + d.q.charCodeAt(si)) >>> 0;
      var order = d.options.map(function (o, i) { return i; });
      for (var oi = order.length - 1; oi > 0; oi--) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; var oj = (seed >>> 16) % (oi + 1), tmp = order[oi]; order[oi] = order[oj]; order[oj] = tmp; }
      d = Object.assign({}, d, { options: order.map(function (i) { return d.options[i]; }) });
      var btns = d.options.map(function (o, i) {
        var b = el("button", "opt", "<span class='k'>" + keys[i] + "</span><span><span>" + o.text + "</span><span class='why'>" + o.why + "</span></span>"); b.type = "button";
        opts.appendChild(b); return b;
      });
      var race = el("div", "race");
      race.innerHTML = "<div class='lane'><h4>To decimal: add the place values <span class='st' data-l='dec'>working…</span></h4><div class='lane-body' data-l='dec'></div></div>" +
        "<div class='lane'><h4>To hex: read each group of four <span class='st' data-l='hex'>working…</span></h4><div class='lane-body' data-l='hex'></div></div>" +
        "<p class='race-note'>Same value, two ways. Hex is a short form of binary: each hex digit stands for exactly four bits, so FF comes straight from the bits.</p>";
      var again = el("button", "btn replay", "Play it again"); again.type = "button";
      race.appendChild(again);
      panel.appendChild(opts);
      var answer = d.answer ? el("div", "exit-answer", "<b>Why</b><p>" + d.answer + "</p>") : null;
      if (d.bits) panel.appendChild(race); else if (answer) panel.appendChild(answer);
      sec.appendChild(panel);
      var bits = d.bits || "", run = 0;
      function play() {
        var my = ++run;
        var dec = race.querySelector(".lane-body[data-l=dec]"), hex = race.querySelector(".lane-body[data-l=hex]");
        var sd = race.querySelector(".st[data-l=dec]"), sh = race.querySelector(".st[data-l=hex]");
        sd.textContent = sh.textContent = "working…"; sd.classList.remove("done"); sh.classList.remove("done");
        var n = bits.length, decT = [], hexT = [];
        dec.innerHTML = ""; hex.innerHTML = "";
        bits.split("").forEach(function (c, i) { var v = Math.pow(2, n - 1 - i); if (c === "1") { var t = el("span", "tk", String(v)); dec.appendChild(t); decT.push(t); if (i < n - 1) dec.appendChild(el("span", "", "+")); } });
        var dres = el("span", "tk res", "= " + parseInt(bits, 2)); dec.appendChild(dres); decT.push(dres);
        var g = []; for (var i = 0; i < n; i += 4) g.push(bits.slice(i, i + 4));
        g.forEach(function (x) { var t = el("span", "tk", x + " → " + parseInt(x, 2).toString(16).toUpperCase()); hex.appendChild(t); hexT.push(t); });
        var hres = el("span", "tk hx", "= " + parseInt(bits, 2).toString(16).toUpperCase()); hex.appendChild(hres); hexT.push(hres);
        /* the two lanes run at the same pace per step: hex needs three, decimal nine */
        var STEP = 420;
        decT.forEach(function (t, i) { setTimeout(function () { if (my !== run) return; t.classList.add("on"); if (i === decT.length - 1) { sd.textContent = "done: 9 steps"; sd.classList.add("done"); } }, still ? 0 : 300 + i * STEP); });
        hexT.forEach(function (t, i) { setTimeout(function () { if (my !== run) return; t.classList.add("on"); if (i === hexT.length - 1) { sh.textContent = "done: 3 steps"; sh.classList.add("done"); } }, still ? 0 : 300 + i * STEP); });
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          btns.forEach(function (x, j) { x.disabled = true; if (d.options[j].right) x.classList.add("right"); });
          if (!d.options[i].right) b.classList.add("wrong");
          opts.classList.add("done");
          if (d.bits) { race.classList.add("on"); play(); }
          else if (answer) answer.classList.add("on");
        });
      });
      again.addEventListener("click", play);
    }
  };

  function render(L) {
    var scene = (L.scenes || []).filter(function (s) { return s.nav === "Summary"; })[0] || L.scenes[L.scenes.length - 1];
    box.innerHTML = "";
    const study = window.ForlabCourseStudy;
    if (study && scene.visual) document.getElementById("courseSummaryArt").append(study.illustration(scene.visual));
    (L.summaryDeck || []).forEach(function (d) {
      if (!SECTIONS[d.t]) return;
      var sec = el("section", "sx sx-" + d.t);
      sec.id = "part-" + (box.children.length + 1);
      head(sec, d);
      SECTIONS[d.t](sec, d);
      if (study && d.activity) {
        const block = L.scenes.flatMap(s => s.blocks).find(b => b.id === d.activity);
        if (block && Object.hasOwn(study.blocks, block.t)) sec.append(study.blocks[block.t](block));
      }
      box.appendChild(sec);
    });
    /* the lecture's own summary points and the after-class card */
    var last = el("section", "sx sx-points");
    last.appendChild(el("p", "kicker reveal", "In five lines"));
    last.appendChild(el("h2", "reveal", "What to <em>remember</em>"));
    var html = "";
    (scene.blocks || []).forEach(function (b) {
      if (b.t === "list") html += "<ol class='points'>" + b.items.map(function (x, i) { return "<li class='point reveal' style='--d:" + (i * 0.06) + "s'><span>" + x + "</span></li>"; }).join("") + "</ol>";
      /* the exit question is asked above, with its animated answer; the after-class card stays */
      if (b.t === "cards") html += "<div class='cards'>" + b.items.filter(function (c) { return !/exit question/i.test(c.title) || !L.summaryDeck; }).map(function (c, i) {
        return "<div class='card reveal" + (c.tone === "dark" ? " dark" : "") + "' style='--d:" + (i * 0.08) + "s'><h3>" + (c.icon ? "<span aria-hidden='true'>" + c.icon + "</span>" : "") + c.title + "</h3>" +
          (c.html ? "<p>" + c.html + "</p>" : "") + (c.list ? "<ul>" + c.list.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : "") + "</div>";
      }).join("") + "</div>";
    });
    html += "<div class='actions reveal'><a class='btn pri' href='../#quiz'>Take the final quiz</a><a class='btn' href='../extra-quiz/'>Play the extra quiz</a><a class='btn' href='../'>Back to the lecture</a></div>";
    last.insertAdjacentHTML("beforeend", html);
    last.id = "part-" + (box.children.length + 1);
    box.appendChild(last);
    /* the stops at the top: each section's own label, linked */
    var jump = document.getElementById("jump");
    var NUM = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], n = box.querySelectorAll(".sx").length;
    var intro = document.querySelector(".intro"); if (intro) intro.textContent = study ? "Turn each card to check your recall, then try the worked activity." : "The whole lecture in " + (NUM[n] || n) + " short stops, each one moving. Start at the top, or jump to one.";
    jump.innerHTML = [].map.call(box.querySelectorAll(".sx"), function (x) {
      var k = x.querySelector(".kicker");
      return "<a href='#" + x.id + "'>" + esc(k ? k.textContent : "") + "</a>";
    }).join("");
    reveal(box);
  }
  var signedIn = ACC && ACC.user && ACC.user();
  var open = window.FORLAB_GATE === false && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!signedIn && !open) signInBox("The summary is for Forlab accounts, like the lecture. Sign in, or create a free account in a few seconds.");
  else fetchSource().then(function (src) {
    var w = {}; new Function("window", src)(w);
    if (!w.LECTURE) throw { status: 0 };
    render(w.LECTURE);
  }).catch(function (e) {
    if (e && e.status === 401) signInBox("Please sign in again to read the summary.");
    else if (e && e.status === 403 && e.json && e.json.subjectAccessRequired) {
      box.innerHTML = "<div class='gatebox reveal in'><p>This subject is locked. Ask an admin to grant Subject Access to your account.</p><a class='btn' href='../../'>All lectures</a></div>";
    }
    else if (e && e.status === 403 && e.json && e.json.paymentRequired && window.ForlabCliQ) {
      box.innerHTML = "<div class='gatebox reveal in'><div id='sumPaywall'></div></div>";
      window.ForlabCliQ.renderPaywall(document.getElementById("sumPaywall"), {
        subjectId: e.json.subjectId || SUBJECT_ID,
        subjectName: META.subjectName || "English for Computing",
        lectureCode: CODE,
        backHref: "../../",
        onUnlocked: function () { location.reload(); }
      });
    }
    else box.innerHTML = "<div class='gatebox'><p>The summary could not be loaded. Check your connection and try again.</p><a class='btn' href=''>Try again</a></div>";
  });
  /* signing in or out here reloads the page */
  var who = signedIn || null;
  window.addEventListener("forlab:account", function () { var now = ACC && ACC.user ? ACC.user() : null; if (now !== who) location.reload(); });
})();
