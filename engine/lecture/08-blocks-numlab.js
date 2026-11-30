  /* ------------------------------------------------------------------ number-systems lab blocks (4.1)
     wild:      numbers as they appear in real places (a style sheet, a router label, a terminal, a textbook, code).
                Guess the system, then the answer opens with the allowed digits lit up and a live tool to play with.
     placewalk: place value, step by step: positions from 0 on the right, place values, digit × place value, sum. */

  /* run fn once, the first time el is on screen (at once where there is no IntersectionObserver) */
  function nlSeen(el, fn, margin) {
    if (!("IntersectionObserver" in window)) { setTimeout(fn, 0); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { rootMargin: margin || "0px 0px -15% 0px" });
    io.observe(el);
  }
  /* type text into el, one character at a time */
  function nlType(el, text, speed, done) {
    if (reduce) { el.textContent = text; if (done) done(); return; }
    var i = 0;
    el.textContent = "";
    (function step() {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, speed || 55); else if (done) done();
    })();
  }
  var NL_SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function nlSup(n) { return String(n).split("").map(function (c) { return NL_SUP[c]; }).join(""); }
  var NL_SYS = {
    dec: { name: "Decimal", base: 10, digits: "0123456789" },
    bin: { name: "Binary", base: 2, digits: "01" },
    oct: { name: "Octal", base: 8, digits: "01234567" },
    hex: { name: "Hexadecimal", short: "Hex", base: 16, digits: "0123456789ABCDEF" }
  };
  function nlHex2(v) { return ("0" + v.toString(16).toUpperCase()).slice(-2); }

  /* ---- the context each number is seen in */
  function nlStage(it) {
    var st = h("div", "nw-stage nw-s-" + it.kind), v = esc(it.value);
    if (it.kind === "css") {
      st.innerHTML = "<div class='nw-win'><div class='nw-tb'><i></i><i></i><i></i><span>style.css</span></div>" +
        "<pre class='nw-code'><span class='nw-sel'>.header</span> {\n  <span class='nw-prop'>background</span>: <span class='nw-val nw-type' data-v='" + v + "'></span><span class='nw-sw'></span>;\n}</pre></div>";
    } else if (it.kind === "router") {
      st.innerHTML = "<div class='nw-label'><div class='nw-lb-top'>" + svg("wifi") + "<b>Wi-Fi router</b></div>" +
        "<div class='nw-lb-row'><span>IP address</span><b class='nw-val nw-type' data-v='" + v + "'></b></div>" +
        "<div class='nw-lb-code' aria-hidden='true'>" + new Array(29).join("<i></i>") + "</div></div>";
    } else if (it.kind === "terminal") {
      st.innerHTML = "<div class='nw-win nw-term'><div class='nw-tb'><i></i><i></i><i></i><span>Terminal</span></div>" +
        "<pre class='nw-code'><span class='nw-pr'>$</span> <span class='nw-type' data-v='" + v + " app.sh'></span><span class='nw-cur'></span>\n<span class='nw-out'></span></pre></div>";
    } else if (it.kind === "book") {
      st.innerHTML = "<div class='nw-page'><div class='nw-pg-l'><i></i><i></i><i style='width:72%'></i></div>" +
        "<p class='nw-val nw-type nw-bk' data-v='" + v + "'></p><div class='nw-pg-l'><i style='width:84%'></i><i></i><i style='width:58%'></i></div></div>";
    } else {
      st.innerHTML = "<div class='nw-win'><div class='nw-tb'><i></i><i></i><i></i><span class='nw-tabs'><b class='on'>main.c</b><b>main.py</b></span></div>" +
        "<pre class='nw-code'><span class='nw-c'><span class='nw-kw'>int</span> x = <span class='nw-val nw-type' data-v='" + v + "'></span>;</span>" +
        "<span class='nw-py' hidden>x = <span class='nw-val'>" + v + "</span></span></pre></div>";
      var tabs = st.querySelectorAll(".nw-tabs b");
      each(tabs, function (t, k) {
        t.addEventListener("click", function () {
          each(tabs, function (x, j) { x.classList.toggle("on", j === k); });
          st.querySelector(".nw-c").hidden = k !== 0;
          st.querySelector(".nw-py").hidden = k !== 1;
        });
      });
    }
    return st;
  }

  /* ---- the allowed digits of the right system, with the digits this number uses lit up */
  function nlSyncStrip(strip, sys, value, live) {
    if (!strip) return;
    var S = NL_SYS[sys], used = {};
    String(value).toUpperCase().replace(/^0X|^#/, "").split("").forEach(function (c) { if (S.digits.indexOf(c) !== -1) used[c] = true; });
    if (live) strip.classList.add("live");
    each(strip.querySelectorAll(".nw-st-d i"), function (el) {
      el.classList.toggle("u", !!used[el.textContent]);
    });
  }
  function nlStrip(sys, value) {
    var S = NL_SYS[sys], strip = h("div", "nw-strip");
    add(strip, h("span", "nw-st-l", "Base " + S.base + " uses"));
    var row = h("span", "nw-st-d");
    S.digits.split("").forEach(function (c, i) { add(row, h("i", null, c)).lastChild.style.setProperty("--d", i * 45 + "ms"); });
    add(strip, row);
    nlSyncStrip(strip, sys, value, false);
    return strip;
  }

  /* ---- the live tool for each kind of number */
  function nlToolCss(it, card, strip) {
    var m = it.value.match(/[0-9A-F]{6}/i), v = m ? m[0] : "1F4E79";
    var ch = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
    var t = h("div", "nw-tool nw-mix");
    var names = ["Red", "Green", "Blue"], rows = [];
    var big = h("div", "nw-mx-top");
    add(t, big);
    names.forEach(function (nm, k) {
      var r = h("label", "nw-mx-row nw-c" + k, "<span class='nw-mx-n'>" + nm + "</span><b class='nw-mx-h'></b><input type='range' min='0' max='255' step='1'><span class='nw-mx-d'></span>");
      var inp = r.querySelector("input");
      inp.value = ch[k];
      inp.setAttribute("aria-label", nm + ", 0 to 255");
      inp.addEventListener("input", function () { ch[k] = +inp.value; draw(true); });
      rows.push(r);
      add(t, r);
    });
    add(t, h("p", "nw-tip", "Each pair of hex digits is one colour: from <b>00</b> (0, none) to <b>FF</b> (255, full)."));
    function draw(live) {
      var code = "#" + ch.map(nlHex2).join("");
      big.innerHTML = "<span class='nw-mx-sw' style='background:" + code + "'></span><span><code>" + code.slice(0, 1) + "<b class='nw-c0'>" + nlHex2(ch[0]) + "</b><b class='nw-c1'>" + nlHex2(ch[1]) + "</b><b class='nw-c2'>" + nlHex2(ch[2]) + "</b></code><small>rgb(" + ch.join(", ") + ")</small></span>";
      rows.forEach(function (r, k) {
        r.querySelector(".nw-mx-h").textContent = nlHex2(ch[k]);
        r.querySelector(".nw-mx-d").textContent = "= " + ch[k];
        r.style.setProperty("--p", (ch[k] / 255 * 100) + "%");
      });
      var val = card.querySelector(".nw-stage .nw-val"), sw = card.querySelector(".nw-sw");
      if (val) val.textContent = code;
      if (sw) sw.style.background = code;
      if (live) nlSyncStrip(strip, "hex", code, true);
    }
    draw(false);
    return t;
  }
  function nlToolRouter(it) {
    var t = h("div", "nw-tool nw-ip"), parts = it.value.split(".");
    var row = h("div", "nw-ip-row");
    parts.forEach(function (p, k) {
      if (k) add(row, h("span", "nw-ip-dot", "."));
      add(row, h("span", "nw-ip-p", "<b>" + esc(p) + "</b><small>number " + (k + 1) + "</small>")).lastChild.style.setProperty("--d", k * 140 + "ms");
    });
    add(t, row, h("p", "nw-tip", "Four ordinary decimal numbers, separated by dots. No letters, no prefix: every digit is from 0 to 9."));
    return t;
  }
  function nlToolTerminal(it, card, strip) {
    var m = it.value.match(/\d{3}/), start = m ? m[0] : "755";
    var who = ["Owner", "Group", "Others"], bits = [["r", "read", 4], ["w", "write", 2], ["x", "run", 1]];
    var val = start.split("").map(Number);
    var t = h("div", "nw-tool nw-perm"), grid = h("div", "nw-pm-grid"), cmd = h("p", "nw-pm-cmd");
    var cols = who.map(function (nm, k) {
      var col = h("div", "nw-pm-col", "<span class='nw-pm-who'>" + nm + "</span><b class='nw-pm-dig'></b>");
      var btns = bits.map(function (b) {
        var x = button("nw-pm-b", "<i>" + b[0] + "</i><span>" + b[1] + "</span><small>" + b[2] + "</small>");
        x.addEventListener("click", function () { val[k] ^= b[2]; draw(true, k); });
        add(col, x);
        return x;
      });
      add(col, h("span", "nw-pm-bin"));
      add(grid, col);
      return { col: col, btns: btns };
    });
    add(t, grid, cmd, h("p", "nw-tip", "Each octal digit is the sum of three permissions: read = 4, write = 2, run = 1. So one octal digit is three bits (0–7)."));
    function draw(anim, k) {
      var code = val.join(""), rwx = "-";
      cols.forEach(function (c, i) {
        var d = c.col.querySelector(".nw-pm-dig");
        d.textContent = val[i];
        if (anim && i === k && !reduce) { d.classList.remove("nw-bump"); void d.offsetWidth; d.classList.add("nw-bump"); }
        c.btns.forEach(function (x, j) { var on = !!(val[i] & bits[j][2]); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); rwx += on ? bits[j][0] : "-"; });
        c.col.querySelector(".nw-pm-bin").textContent = ("00" + val[i].toString(2)).slice(-3);
      });
      cmd.innerHTML = "<span class='nw-pr'>$</span> chmod <b>" + code + "</b> app.sh <span class='nw-pm-ls'>" + rwx + "</span>";
      var typed = card.querySelector(".nw-stage .nw-type");
      if (typed && anim) typed.textContent = "chmod " + code + " app.sh";
      var out = card.querySelector(".nw-out");
      if (out) out.innerHTML = "<span class='nw-pr'>$</span> ls -l app.sh\n" + rwx + "  app.sh";
      if (anim) nlSyncStrip(strip, "oct", code, true);
    }
    draw(false);
    return t;
  }
  function nlToolBook(it) {
    var bytes = it.value.split(/\s+/), t = h("div", "nw-tool nw-dec");
    var rows = bytes.map(function (by) {
      var r = h("div", "nw-dc-row"), cells = h("span", "nw-dc-bits"), n = parseInt(by, 2);
      by.split("").forEach(function (c, i) { add(cells, h("i", c === "1" ? "on" : null, "<small>" + Math.pow(2, 7 - i) + "</small>" + c)); });
      add(r, cells, h("span", "nw-dc-eq", "= <b>" + n + "</b>"), h("span", "nw-dc-ch", "<b>" + esc(String.fromCharCode(n)) + "</b>"));
      add(t, r);
      return r;
    });
    var go = button("btn sm nw-dc-go", "Decode the bytes");
    add(t, go, h("p", "nw-tip", "Groups of eight bits are bytes. As text (ASCII, Lecture 4.2), 72 is <b>H</b> and 105 is <b>i</b>."));
    go.addEventListener("click", function () {
      go.disabled = true;
      rows.forEach(function (r, k) { setTimeout(function () { r.classList.add("done"); }, reduce ? 0 : k * 700); });
      setTimeout(function () { t.classList.add("read"); go.textContent = "“" + rows.map(function (r) { return r.querySelector(".nw-dc-ch b").textContent; }).join("") + "”"; }, reduce ? 0 : rows.length * 700);
    });
    return t;
  }
  function nlToolCode(it) {
    var digits = it.value.replace(/^0x/i, "").toUpperCase().split(""), n = digits.length, t = h("div", "nw-tool nw-x");
    var row = h("div", "nw-x-row"), sum = h("p", "nw-x-sum"), step = 0;
    add(row, h("span", "nw-x-pre", "<b>0x</b><small>means hex</small>"));
    var cells = digits.map(function (d, i) {
      var p = n - 1 - i, v = parseInt(d, 16);
      return add(row, h("span", "nw-x-d", "<b>" + d + "</b><small>" + (v > 9 ? d + " = " + v : "&nbsp;") + "</small><em>× 16" + nlSup(p) + "</em><strong>" + (v * Math.pow(16, p)).toLocaleString("en-US") + "</strong>")).lastChild;
    });
    var next = button("btn sm nw-x-go", "Show the next step");
    add(t, row, sum, next);
    sum.setAttribute("aria-live", "polite");
    function draw() {
      cells.forEach(function (c, i) { c.classList.toggle("lit", i >= n - step); });
      var on = digits.map(function (d, i) { return i >= n - step ? parseInt(d, 16) * Math.pow(16, n - 1 - i) : null; }).filter(function (x) { return x !== null; });
      var total = digits.reduce(function (a, d, i) { return a + parseInt(d, 16) * Math.pow(16, n - 1 - i); }, 0);
      sum.innerHTML = step === 0 ? "Start on the right: each place is worth 16 times the place to its right." :
        on.map(function (x) { return x.toLocaleString("en-US"); }).join(" + ") + (step === n ? " = <b>" + total.toLocaleString("en-US") + "</b> in decimal" : " + …");
      next.textContent = step === n ? "Start again" : "Show the next step";
    }
    next.addEventListener("click", function () { step = step === n ? 0 : step + 1; draw(); });
    draw();
    return t;
  }

  B.wild = function (b) {
    var w = h("div", "nw"), count = tally(w, b.items.length);
    var list = h("div", "nw-list");
    add(w, list);
    w.insertBefore(list, w.firstChild);
    b.items.forEach(function (it, i) {
      var card = h("article", "nw-card rv nw-k-" + it.kind);
      card.style.setProperty("--d", Math.min(i * 70, 400) + "ms");
      var head = h("header", "nw-head", "<span class='nw-n'>" + (i + 1) + "</span><span class='nw-where'>" + it.where + "</span>");
      var stage = nlStage(it);
      var guess = h("div", "nw-guess", "<span class='nw-g-l'>Which system?</span>");
      var opts = h("div", "nw-g-o");
      ["dec", "bin", "oct", "hex"].forEach(function (k) {
        var x = button("nw-g-b", NL_SYS[k].short || NL_SYS[k].name);
        x.dataset.k = k;
        x.addEventListener("click", function () { choose(k); });
        add(opts, x);
      });
      var skip = button("nw-g-skip", "Show answer");
      skip.addEventListener("click", function () { choose(null); });
      add(guess, opts, skip);
      var ans = h("div", "nw-ans");
      ans.hidden = true;
      var verdict = h("p", "nw-verdict");
      verdict.setAttribute("aria-live", "polite");
      add(card, head, stage, guess, verdict, ans);
      add(list, card);
      var done = false;
      function choose(k) {
        if (done) return;
        done = true;
        var ok = k === it.answer;
        each(opts.children, function (x) {
          x.disabled = true;
          if (x.dataset.k === it.answer) x.classList.add("right");
          else if (x.dataset.k === k) x.classList.add("wrong");
        });
        skip.hidden = true;
        card.classList.add(k === null ? "shown" : ok ? "ok" : "no");
        verdict.innerHTML = k === null ? "" : ok ? svg("check") + "<span>Right!</span>" : "<span>Not quite: it is <b>" + NL_SYS[it.answer].name.toLowerCase() + "</b>.</span>";
        count(ok); /* a skipped card counts as not guessed */
        ans.innerHTML = "<p class='nw-a'>" + notes(it.a) + "</p>";
        var strip = nlStrip(it.answer, it.kind === "terminal" ? (it.value.match(/\d+/) || [""])[0] : it.value);
        add(ans, strip);
        var tool = it.kind === "css" ? nlToolCss(it, card, strip) : it.kind === "router" ? nlToolRouter(it) : it.kind === "terminal" ? nlToolTerminal(it, card, strip) :
          it.kind === "book" ? nlToolBook(it) : nlToolCode(it);
        add(ans, h("p", "nw-try", svg("play") + "<span>" + (it.kind === "css" ? "Mix your own colour" : it.kind === "router" ? "Four numbers, one address" :
          it.kind === "terminal" ? "Switch the permissions" : it.kind === "book" ? "Read the bits" : "Expand the hex number") + "</span>"), tool);
        ans.hidden = false;
        if (!reduce) { ans.classList.remove("in"); void ans.offsetWidth; ans.classList.add("in"); }
      }
      /* the number types itself in when the card comes on screen */
      nlSeen(card, function () {
        var typed = stage.querySelector(".nw-type"), sw = stage.querySelector(".nw-sw");
        if (!typed) return;
        nlType(typed, typed.dataset.v, it.kind === "book" ? 40 : 65, function () {
          if (sw) sw.style.background = it.value;
          var cur = stage.querySelector(".nw-cur");
          if (cur) cur.classList.add("idle");
        });
      });
    });
    return w;
  };

  /* ---- place value, step by step */
  B.placewalk = function (b) {
    var w = h("div", "pw rv"), k = 0, step = 0, timer = 0, auto = false;
    var tabs = h("div", "pw-tabs"), stage = h("div", "pw-stage"), say = h("p", "pw-say"), sum = h("div", "pw-sum");
    var ctrl = h("div", "pw-ctrl"), back = button("pw-btn", "← Back"), play = button("pw-btn pw-play", ""), fwd = button("pw-btn pw-pri", "Next step →");
    var dots = h("div", "pw-dots");
    say.setAttribute("aria-live", "polite");
    tabs.setAttribute("role", "tablist");
    b.items.forEach(function (it, i) {
      var t = button("pw-tab", "<span>" + (it.label || ({ 2: "Binary", 8: "Octal", 10: "Decimal", 16: "Hex" })[it.base] + " (base " + it.base + ")") + "</span><b>" + esc(it.value) + "</b>");
      t.setAttribute("role", "tab");
      t.addEventListener("click", function () { stopAuto(); k = i; step = 0; build(); draw(); });
      add(tabs, t);
    });
    add(ctrl, back, play, fwd);
    add(w, tabs, stage, sum, say, dots, ctrl);
    var STEPS = 5;
    for (var d = 0; d < STEPS; d++) add(dots, h("i"));
    function cur() { return b.items[k]; }
    function digitVal(c) { return parseInt(c, 16); }
    var cols = [];
    function build() {
      var it = cur(), ds = it.value.toUpperCase().split(""), n = ds.length;
      stage.innerHTML = "";
      stage.style.setProperty("--n", n);
      var rowLab = h("div", "pw-lab", "<span class='pw-l1'>position</span><span class='pw-l2'>place value</span><span class='pw-l3'>digit</span><span class='pw-l4'>digit × place value</span>");
      add(stage, rowLab);
      cols = ds.map(function (c, i) {
        var p = n - 1 - i, pv = Math.pow(it.base, p), v = digitVal(c);
        var col = h("div", "pw-col" + (v === 0 ? " zero" : ""),
          "<span class='pw-pos'>" + p + "</span>" +
          "<span class='pw-pv'><em>" + it.base + nlSup(p) + "</em><b>" + pv.toLocaleString("en-US") + "</b></span>" +
          "<span class='pw-dig'><b>" + c + "</b>" + (v > 9 ? "<small>" + c + " = " + v + "</small>" : "") + "</span>" +
          "<span class='pw-prod'><em>" + v + " × " + pv.toLocaleString("en-US") + "</em><b>" + (v * pv).toLocaleString("en-US") + "</b></span>");
        col.style.setProperty("--r", (n - 1 - i) * 120 + "ms");
        add(stage, col);
        return { col: col, v: v, pv: pv };
      });
      each(tabs.children, function (t, i) { t.classList.toggle("on", i === k); t.setAttribute("aria-selected", i === k ? "true" : "false"); });
    }
    function line() {
      var it = cur();
      return cols.map(function (c) { return c.v + " × " + c.pv.toLocaleString("en-US"); }).join(" + ");
    }
    function total() { return cols.reduce(function (a, c) { return a + c.v * c.pv; }, 0); }
    function draw() {
      var it = cur(), n = cols.length;
      stage.className = "pw-stage s" + step;
      var texts = [
        "<b>" + esc(it.value) + "</b> in base " + it.base + " has " + n + " digits. Each digit sits in a <b>position</b>.",
        "Count the positions from <b>0</b>, starting on the <b>right</b>.",
        "Each position has a <b>place value</b>: the base (" + it.base + ") to the power of the position" + (it.base === 2 ? ". In binary, each place value is twice the one to its right." : "."),
        "Multiply each digit by its place value." + (it.base === 16 && /[A-F]/.test(it.value.toUpperCase()) ? " In hex, the letters are values: A = 10 … F = 15." : ""),
        "Add the results: " + line() + " = <b>" + total().toLocaleString("en-US") + "</b>" + (it.base !== 10 ? " in decimal." : ".")
      ];
      say.innerHTML = texts[step];
      sum.innerHTML = step < 4 ? "" : "<span>" + cols.filter(function (c) { return true; }).map(function (c) { return "<i" + (c.v ? "" : " class='z'") + ">" + (c.v * c.pv).toLocaleString("en-US") + "</i>"; }).join("<em>+</em>") + "<em>=</em><b class='pw-tot'>" + total().toLocaleString("en-US") + "</b>" + (it.base !== 10 ? "<small>in decimal</small>" : "") + "</span>";
      if (step === 4 && !reduce) { var tt = sum.querySelector(".pw-tot"); if (tt) countUp(tt, total()); }
      each(dots.children, function (x, i) { x.classList.toggle("on", i <= step); });
      back.disabled = step === 0;
      fwd.textContent = step === STEPS - 1 ? (k < b.items.length - 1 ? "Next example →" : "Start again") : "Next step →";
      play.innerHTML = auto ? svg("close") + "<span>Pause</span>" : svg("play") + "<span>Play</span>";
    }
    function countUp(el, to) {
      var t0 = 0, dur = 650;
      function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US"); if (p < 1 && el.isConnected) requestAnimationFrame(f); }
      requestAnimationFrame(f);
    }
    function forward() {
      if (step < STEPS - 1) step++;
      else if (k < b.items.length - 1) { k++; step = 0; build(); }
      else { k = 0; step = 0; build(); }
      draw();
    }
    function stopAuto() { auto = false; clearTimeout(timer); }
    function tick() {
      if (!auto) return;
      if (step === STEPS - 1 && k === b.items.length - 1) { stopAuto(); draw(); return; }
      forward();
      timer = setTimeout(tick, step === 0 ? 1700 : 2300);
    }
    fwd.addEventListener("click", function () { stopAuto(); forward(); });
    back.addEventListener("click", function () { stopAuto(); if (step > 0) step--; draw(); });
    play.addEventListener("click", function () {
      if (auto) { stopAuto(); draw(); return; }
      auto = true;
      if (step === STEPS - 1 && k === b.items.length - 1) { k = 0; step = 0; build(); draw(); }
      timer = setTimeout(tick, 900);
      draw();
    });
    build();
    draw();
    /* plays through the first example by itself when it comes on screen (not with reduced motion) */
    if (!reduce) nlSeen(w, function () { if (step === 0 && k === 0 && !auto) { auto = true; draw(); timer = setTimeout(function first() { if (!auto) return; if (step === STEPS - 1) { stopAuto(); draw(); return; } forward(); timer = setTimeout(first, 2300); }, 1200); } }, "0px 0px -30% 0px");
    return w;
  };

  /* ---- UTF-8: how many bytes each character takes (4.2 reading: one byte for ASCII, two to four for others) */
  B.utf8 = function (b) {
    var w = h("div", "u8 rv"), enc = window.TextEncoder ? new TextEncoder() : null;
    var top = h("div", "u8-top"), inp = h("input", "u8-in");
    inp.type = "text"; inp.value = b.start || "Hi بيت 🚀"; inp.maxLength = 40; inp.setAttribute("aria-label", "Type English, Arabic or emoji"); inp.setAttribute("dir", "auto");
    var stats = h("div", "u8-stats");
    add(top, inp, stats);
    var quick = h("div", "u8-quick", "<span>Add:</span>");
    (b.quick || ["A", "z", "ب", "ي", "ت", "🚀", "💻"]).forEach(function (c) {
      var x = button("u8-q", "<b>" + esc(c) + "</b>");
      x.addEventListener("click", function () { if (Array.from(inp.value).length < 40) { inp.value += c; draw(true); } });
      add(quick, x);
    });
    var clear = button("u8-q u8-clr", "Clear");
    clear.addEventListener("click", function () { inp.value = ""; draw(false); inp.focus(); });
    add(quick, clear);
    var bag = h("div", "u8-bag"), legend = h("div", "u8-leg",
      "<span><i class='u8-b1'></i>1 byte · ASCII</span><span><i class='u8-b2'></i>2 bytes · e.g. Arabic</span><span><i class='u8-b3'></i>3 bytes</span><span><i class='u8-b4'></i>4 bytes · e.g. emoji</span>");
    var myth = h("p", "u8-myth", "UTF-8 does <b>not</b> use four bytes for every character: ASCII characters take <b>one</b> byte, an Arabic letter normally takes <b>two</b>, and other characters take up to <b>four</b>.");
    add(w, top, quick, bag, legend, myth);
    var last = [];
    function bytesOf(ch) {
      if (enc) return Array.prototype.slice.call(enc.encode(ch));
      var u = unescape(encodeURIComponent(ch)), out = [];
      for (var i = 0; i < u.length; i++) out.push(u.charCodeAt(i));
      return out;
    }
    function draw(anim) {
      var chars = Array.from(inp.value), total = 0;
      bag.innerHTML = "";
      chars.forEach(function (ch, i) {
        var by = bytesOf(ch), n = by.length, cp = ch.codePointAt(0);
        total += n;
        var box = h("div", "u8-ch u8-n" + Math.min(n, 4) + (ch === " " ? " u8-sp" : ""));
        box.innerHTML = "<b class='u8-glyph'" + (/[؀-ۿ]/.test(ch) ? " lang='ar'" : "") + ">" + (ch === " " ? "␣" : esc(ch)) + "</b><small>U+" + ("000" + cp.toString(16).toUpperCase()).slice(-4) + "</small>" +
          "<span class='u8-bytes'>" + by.map(function (x) { return "<i>" + nlHex2(x) + "</i>"; }).join("") + "</span><em>" + n + (n === 1 ? " byte" : " bytes") + "</em>";
        if (anim && !reduce && (i >= last.length || last[i] !== ch)) box.classList.add("u8-new");
        add(bag, box);
      });
      if (!chars.length) bag.innerHTML = "<p class='u8-empty'>Type or add a character.</p>";
      stats.innerHTML = "<span><b>" + chars.length + "</b> characters</span><span class='u8-arrow'>→</span><span class='u8-total'><b>" + total + "</b> bytes</span>";
      last = chars;
    }
    inp.addEventListener("input", function () { draw(true); });
    draw(false);
    return w;
  };

  /* ---- b and B: a download race (Mbps is megabits per second; a file is measured in megabytes) */
  B.race = function (b) {
    var w = h("div", "rc rv"), plans = b.plans || [50, 100, 200, 400], files = b.files || [100, 250, 400];
    var plan = b.plan || 100, file = b.file || 100, raf = 0, running = false;
    var pick = h("div", "rc-pick");
    function seg(label, list, unit, get, set) {
      var g = h("div", "rc-seg", "<span>" + label + "</span>"), row = h("div", "rc-sg");
      list.forEach(function (v) {
        var x = button("rc-o", v + " " + unit);
        x.addEventListener("click", function () { set(v); stop(); draw(); });
        add(row, x);
      });
      add(g, row);
      return g;
    }
    var gp = seg("Internet plan", plans, "Mbps", function () { return plan; }, function (v) { plan = v; });
    var gf = seg("File size", files, "MB", function () { return file; }, function (v) { file = v; });
    add(pick, gp, gf);
    var math = h("div", "rc-math");
    var lanes = h("div", "rc-lanes");
    var wrong = h("div", "rc-lane rc-wrong", "<div class='rc-lt'><b>Reading b as B</b><span></span></div><div class='rc-track'><i></i></div><div class='rc-num'></div>");
    var right = h("div", "rc-lane rc-right", "<div class='rc-lt'><b>Real download</b><span></span></div><div class='rc-track'><i></i></div><div class='rc-num'></div>");
    add(lanes, wrong, right);
    var go = button("btn sm rc-go", svg("play") + "<span>Start the download</span>");
    var note = h("p", "rc-note");
    add(w, pick, math, lanes, go, note);
    function times() { var mbs = plan / 8; return { mbs: mbs, real: file / mbs, naive: file / plan }; }
    function fmt(s) { return (Math.round(s * 10) / 10).toString(); }
    function draw() {
      each(gp.querySelectorAll(".rc-o"), function (x, i) { x.classList.toggle("on", plans[i] === plan); });
      each(gf.querySelectorAll(".rc-o"), function (x, i) { x.classList.toggle("on", files[i] === file); });
      var t = times();
      math.innerHTML = "<span class='rc-chip'><b>" + plan + "</b> Mbps</span><span class='rc-op'>÷ 8</span><span class='rc-chip rc-hi'><b>" + fmt(t.mbs) + "</b> MB/s</span>" +
        "<span class='rc-op'>→</span><span class='rc-chip'><b>" + file + "</b> MB ÷ " + fmt(t.mbs) + " = <b>" + fmt(t.real) + " s</b></span>";
      wrong.querySelector(".rc-lt span").textContent = file + " MB at " + plan + " “MB/s” = " + fmt(t.naive) + " s";
      right.querySelector(".rc-lt span").textContent = file + " MB at " + fmt(t.mbs) + " MB/s = " + fmt(t.real) + " s";
      set(0);
      note.innerHTML = "<b>b</b> = bit, <b>B</b> = byte, and 1 byte = 8 bits. So the real time is <b>8 ×</b> longer than the wrong guess.";
    }
    function set(sec) {
      var t = times();
      [[wrong, t.naive], [right, t.real]].forEach(function (p) {
        var f = Math.min(1, sec / p[1]);
        p[0].querySelector(".rc-track i").style.width = (f * 100) + "%";
        p[0].querySelector(".rc-num").innerHTML = "<b>" + fmt(Math.min(sec, p[1])) + " s</b> · " + Math.round(f * file) + " / " + file + " MB";
        p[0].classList.toggle("done", f >= 1);
      });
    }
    function stop() { running = false; cancelAnimationFrame(raf); go.disabled = false; }
    go.addEventListener("click", function () {
      var t = times(), speed = Math.max(1, t.real / 8), t0 = 0;
      if (reduce) { set(t.real); return; }
      running = true; go.disabled = true;
      note.innerHTML = speed > 1 ? "Shown " + fmt(speed) + "× faster than real time." : "Real time: watch the seconds.";
      raf = requestAnimationFrame(function f(ts) {
        if (!running) return;
        if (!t0) t0 = ts;
        var sec = (ts - t0) / 1000 * speed;
        set(sec);
        if (sec < t.real) raf = requestAnimationFrame(f);
        else { stop(); note.innerHTML = "Done: " + fmt(t.real) + " s, not " + fmt(t.naive) + " s. <b>Mbps ÷ 8 = MB/s.</b>"; }
      });
    });
    draw();
    return w;
  };

  /* ---- column addition and subtraction in any base, one column at a time (5.1) */
  B.colstep = function (b) {
    var w = h("div", "cs rv"), D = "0123456789ABCDEF";
    var presets = b.presets || [];
    var base = 2, op = "+", A = "", Bv = "", plan = null, step = 0, auto = 0, practice = false;
    var head = h("div", "cs-head");
    var bases = h("div", "cs-seg"), ops = h("div", "cs-seg");
    [2, 8, 10, 16].forEach(function (bs) { var x = button("cs-o", "Base " + bs); x.dataset.b = bs; x.addEventListener("click", function () { base = bs; var p = presets.filter(function (q) { return q.base === bs && q.op === op; })[0] || presets.filter(function (q) { return q.base === bs; })[0]; if (p) { op = p.op; load(p.a, p.b); } else randomise(); }); add(bases, x); });
    ["+", "−"].forEach(function (o) { var x = button("cs-o", o === "+" ? "Add +" : "Subtract −"); x.dataset.o = o; x.addEventListener("click", function () { op = o; var p = presets.filter(function (q) { return q.base === base && q.op === o; })[0]; if (p) load(p.a, p.b); else randomise(); }); add(ops, x); });
    var ia = h("input", "cs-in"), ib = h("input", "cs-in"), lbtn = button("cs-o cs-load", "Load"), rnd = button("cs-o", "Random");
    ia.setAttribute("aria-label", "First number"); ib.setAttribute("aria-label", "Second number");
    ia.maxLength = ib.maxLength = 8; ia.spellcheck = ib.spellcheck = false;
    var own = h("div", "cs-own"); add(own, ia, h("span", "cs-own-op"), ib, lbtn, rnd);
    add(head, bases, ops);
    var pre = h("div", "cs-pre");
    if (presets.length) add(pre, h("span", "cs-pre-lbl", "Examples:"));
    presets.forEach(function (p) {
      var x = button("cs-p", esc(p.a) + " " + p.op + " " + esc(p.b) + "<sub>" + p.base + "</sub>");
      x.addEventListener("click", function () { base = p.base; op = p.op; load(p.a, p.b); });
      add(pre, x);
    });
    var err = h("p", "cs-err"); err.setAttribute("aria-live", "polite");
    var board = h("div", "cs-board"), work = h("div", "cs-work"), say = h("p", "cs-say"), check = h("div", "cs-check");
    work.setAttribute("aria-live", "polite");
    say.setAttribute("aria-live", "polite");
    var scrub = h("input", "cs-scrub"); scrub.type = "range"; scrub.min = 0; scrub.setAttribute("aria-label", "Step");
    var ctrl = h("div", "cs-ctrl"), prev = button("pw-btn", "← Back"), play = button("pw-btn", ""), next = button("pw-btn pw-pri", "Next column →");
    var prac = h("label", "cs-prac", "<input type='checkbox'><span>Practice: I work out each column</span>");
    var tryBox = h("div", "cs-try");
    add(ctrl, prev, play, next);
    add(w, head, pre, own, err, board, work, scrub, say, tryBox, ctrl, prac, check);
    function val(s) { return s.split("").reduce(function (a, c) { return a * base + D.indexOf(c); }, 0); }
    function ok(s) { return s.length > 0 && s.split("").every(function (c) { var k = D.indexOf(c); return k >= 0 && k < base; }); }
    function digitName(k) { return k > 9 ? D[k] + "(" + k + ")" : String(k); }
    function load(a, bb) {
      a = String(a).toUpperCase().replace(/\s/g, ""); bb = String(bb).toUpperCase().replace(/\s/g, "");
      ia.value = a; ib.value = bb;
      if (!ok(a) || !ok(bb)) { err.textContent = "Base " + base + " uses only the digits " + (base === 16 ? "0–9 and A–F" : "0–" + (base - 1)) + "."; return; }
      if (op === "−" && val(a) < val(bb)) { err.textContent = "For subtraction, put the larger number first."; return; }
      err.textContent = "";
      A = a; Bv = bb; build(); step = 0; stopAuto(); draw();
    }
    function randomise() {
      var len = base === 2 ? 6 : base === 16 ? 3 : 3, mk = function () { var s = D[1 + Math.floor(Math.random() * (base - 1))]; for (var i = 1; i < len; i++) s += D[Math.floor(Math.random() * base)]; return s; };
      var a = mk(), bb = mk();
      if (op === "−" && val(a) < val(bb)) { var t = a; a = bb; bb = t; }
      load(a, bb);
    }
    /* the whole sum, worked out column by column, with what to say at each one */
    function build() {
      var n = Math.max(A.length, Bv.length), a = A.padStart(n, "0"), bb = Bv.padStart(n, "0"), cols = [], carry = 0;
      for (var i = n - 1; i >= 0; i--) {
        var x = D.indexOf(a[i]), y = D.indexOf(bb[i]), c = { a: x, b: y, cin: carry }, pos = n - i;
        if (op === "+") {
          var s = x + y + carry;
          c.out = s >= base ? 1 : 0; c.r = s - c.out * base; c.sum = s;
          c.say = "Column " + pos + ": " + digitName(x) + " + " + digitName(y) + (carry ? " + 1 (carried)" : "") + " = " + s + ". " +
            (c.out ? s + " reaches the base (" + base + "), so write " + s + " − " + base + " = <b>" + D[c.r] + "</b> and carry 1." : "Less than " + base + ", so write <b>" + D[c.r] + "</b>.");
        } else {
          var top = x - carry, X = digitName(x), Y = digitName(y), P = "Column " + pos + ": ";
          c.out = top < y ? 1 : 0; c.r = top + c.out * base - y; c.top = top; c.eff = top + c.out * base;
          var R = "<b>" + D[c.r] + "</b>.";
          if (!c.out) c.say = P + (carry ? X + " − 1 (lent) = " + top + "; " + top : X) + " − " + Y + " = " + R;
          else if (carry && x === 0) c.say = P + "the 0 has lent, so borrow 1 worth " + base + ": 0 + " + base + " − 1 = " + (base - 1) + "; " + (base - 1) + " − " + Y + " = " + R + " (A 0 that has lent becomes " + D[base - 1] + ".)";
          else if (carry) c.say = P + X + " − 1 (lent) = " + top + ". " + top + " is less than " + Y + ", so borrow 1 worth " + base + ": " + top + " + " + base + " = " + (top + base) + "; " + (top + base) + " − " + Y + " = " + R;
          else c.say = P + X + " is less than " + Y + ", so borrow 1 worth " + base + ": " + x + " + " + base + " = " + (x + base) + "; " + (x + base) + " − " + Y + " = " + R;
        }
        carry = c.out;
        cols.unshift(c);
      }
      if (op === "+" && carry) cols.unshift({ a: -1, b: -1, cin: 1, out: 0, r: 1, lead: true, say: "The last carry becomes a new digit on the left: <b>1</b>." });
      var res = cols.map(function (c) { return D[c.r]; }).join("");
      if (op === "−") res = res.replace(/^0+(?=.)/, "");
      plan = { n: n, a: a, b: bb, cols: cols, res: res };
      scrub.max = cols.length;
      render();
    }
    function render() {
      var cols = plan.cols, m = cols.length;
      board.style.setProperty("--m", m + 1);
      var rows = { c: "", a: "", b: "", r: "" };
      rows.c += "<span class='cs-lab'>" + (op === "+" ? "carry" : "borrow") + "</span>";
      rows.a += "<span class='cs-lab'></span>";
      rows.b += "<span class='cs-lab cs-opl'>" + op + "</span>";
      rows.r += "<span class='cs-lab'>=</span>";
      cols.forEach(function (c, i) {
        rows.c += "<span class='cs-cell cs-cc' data-i='" + i + "'></span>";
        rows.a += "<span class='cs-cell cs-ca' data-i='" + i + "'>" + (c.lead ? "" : "<b>" + D[c.a] + "</b>") + "</span>";
        rows.b += "<span class='cs-cell cs-cb' data-i='" + i + "'>" + (c.lead ? "" : "<b>" + D[c.b] + "</b>") + "</span>";
        rows.r += "<span class='cs-cell cs-cr' data-i='" + i + "'><b></b></span>";
      });
      board.innerHTML = "<div class='cs-row cs-rc'>" + rows.c + "</div><div class='cs-row cs-ra'>" + rows.a + "</div><div class='cs-row cs-rb'>" + rows.b + "</div><div class='cs-line'></div><div class='cs-row cs-rr'>" + rows.r + "</div>";
      each(bases.children, function (x) { x.classList.toggle("on", +x.dataset.b === base); });
      each(ops.children, function (x) { x.classList.toggle("on", x.dataset.o === op); });
      own.querySelector(".cs-own-op").textContent = op;
      each(pre.querySelectorAll(".cs-p"), function (x, i) {
        var p = presets[i];
        x.hidden = p.base !== base;
        x.classList.toggle("on", p.base === base && p.op === op && p.a.toUpperCase() === A && p.b.toUpperCase() === Bv);
      });
    }
    function draw() {
      var cols = plan.cols, m = cols.length, done = m - step; /* columns from index done onwards are worked */
      scrub.value = step;
      each(board.querySelectorAll(".cs-cell"), function (cell) {
        var i = +cell.dataset.i, c = cols[i], worked = i >= done;
        if (cell.classList.contains("cs-cr")) { cell.querySelector("b").textContent = worked ? D[c.r] : ""; cell.classList.toggle("in", worked); }
        if (cell.classList.contains("cs-cc")) {
          /* the carry into this column (+1), or for subtraction the 1 this column lends to the right (−1) and the base
             it gains when it borrows itself (+16): each shown from the step it happens, the newest one moving in */
          var into = i + 1 < m ? cols[i + 1] : null, fresh = into && into.out && i + 1 === done;
          /* a carry stays on its column; a lend and a borrow are shown only at the step they happen */
          var gave = into && into.out && (op === "+" ? i + 1 >= done : fresh);
          var gain = op === "−" && !c.lead && c.out && i === done;
          cell.innerHTML = (gave ? "<i class='" + (op === "+" ? "cs-plus" : "cs-lend") + (fresh ? " cs-fly" : "") + "'>" + (op === "+" ? "+1" : "−1<span class='cs-ar'> →</span>") + "</i>" : "") +
            (gain ? "<i class='cs-gain" + (i === done ? " cs-pop" : "") + "'>+" + base + "</i>" : "");
          cell.classList.toggle("in", !!(gave || gain));
        }
        if (cell.classList.contains("cs-ca") && op === "−" && !c.lead) {
          /* a digit that lent 1 to the right is struck through and shows its new value (x − 1) */
          var lent = c.cin && i + 1 >= done, borrowed = c.out && i >= done;
          cell.classList.toggle("lent", !!lent);
          cell.classList.toggle("gained", !!borrowed);
          cell.innerHTML = "<b>" + D[c.a] + "</b>" + (borrowed ? "<small class='cs-eff'>" + c.eff + "</small>" : lent ? "<small>" + (c.a > 0 ? c.a - 1 : "−1") + "</small>" : "");
        }
      });
      each(board.querySelectorAll(".cs-cell"), function (cell) { cell.classList.toggle("now", +cell.dataset.i === m - step && step > 0); });
      var askI = practice && step < m && !cols[m - 1 - step].lead ? m - 1 - step : -1;
      each(board.querySelectorAll(".cs-cell"), function (cell) {
        var ask = +cell.dataset.i === askI && !cell.classList.contains("cs-cc");
        cell.classList.toggle("ask", ask);
        if (cell.classList.contains("cs-cr") && ask) cell.querySelector("b").textContent = "?";
      });
      var fin = step === m;
      drawWork(step > 0 ? cols[m - step] : null, m - step);
      say.innerHTML = step === 0 ? "Start with the rightmost column and work from right to left. " + (op === "+" ?
        "If the column sum is equal to or exceeds the base (sum ≥ base), carry 1 to the left, subtract the base (sum − base), and write the remainder down." :
        "If the top digit is smaller than the bottom digit, borrow 1 from the column on the left: that digit goes down by 1, and the top digit here gains the base (+" + base + ").")
        : cols[m - step].say + (fin ? " Answer: <b>" + plan.res + "<sub>" + base + "</sub></b>." : "");
      check.innerHTML = fin ? "<span class='cs-ck'>" + svg("check") + "Decimal check</span><span>" + val(A).toLocaleString("en-US") + " " + op + " " + val(Bv).toLocaleString("en-US") + " = <b>" + (op === "+" ? val(A) + val(Bv) : val(A) - val(Bv)).toLocaleString("en-US") + "</b>, and " + plan.res + "<sub>" + base + "</sub> = <b>" + parseInt(plan.res, base).toLocaleString("en-US") + "</b>.</span>" : "";
      check.classList.toggle("on", fin);
      prev.disabled = step === 0;
      next.textContent = fin ? "Start again" : step === 0 ? "First column →" : "Next column →";
      play.innerHTML = auto ? svg("close") + "<span>Pause</span>" : svg("play") + "<span>Play</span>";
      drawTry();
    }
    /* the working for the column just done, line by line, under that column: addition shows the sum, the test against
       the base, and sum − base = the digit written (the +1 moves to the left); subtraction shows the 1 lent, the borrow
       (top + base) and (top + base) − bottom = the digit written */
    function dn(k) { return k > 9 ? D[k] + "<small>(" + k + ")</small>" : String(k); }
    function drawWork(c, i) {
      if (!c) { work.innerHTML = ""; work.classList.remove("on"); return; }
      var L = [];
      function line(math, note, tone) { L.push("<div class='cs-wl" + (tone ? " " + tone : "") + "' style='--d:" + L.length + "'><span class='cs-wm'>" + math + "</span>" + (note ? "<span class='cs-wn'>" + note + "</span>" : "") + "</div>"); }
      if (c.lead) line("1", "the last carry has no column left: write it at the front", "res");
      else if (op === "+") {
        line(dn(c.a) + " + " + dn(c.b) + (c.cin ? " + <b class='cs-k'>1</b>" : "") + " = <b>" + c.sum + "</b>", c.cin ? "the <b class='cs-k'>1</b> is the carry" : "");
        if (c.out) {
          line(c.sum + " ≥ " + base, "carry <b class='cs-k'>1</b> to the left ←", "carry");
          line(c.sum + " − " + base + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else line(c.sum + " &lt; " + base, "write <b>" + D[c.r] + "</b>", "res");
      } else {
        if (c.cin && c.a === 0) {
          /* a 0 that has lent has nothing to give: it borrows too (the lecture: 0 + 16 − 1 = 15) */
          line("0 − <b class='cs-k'>1</b>", "it lent 1 to the right, but it is 0", "lend");
          line("0 + " + base + " − 1 = <b>" + c.eff + "</b>", "← so it borrows 1 from the left, worth " + base, "carry");
          line(c.eff + " − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else if (c.cin) line(dn(c.a) + " − <b class='cs-k'>1</b> = " + c.top, "it lent 1 to the right", "lend");
        if (c.cin && c.a === 0) { /* done above */ }
        else if (c.out) {
          line(c.top + " &lt; " + dn(c.b), "← borrow 1 from the left", "carry");
          line(c.top + " + " + base + " = <b>" + c.eff + "</b>", "the borrowed 1 is worth " + base, "carry");
          line("(" + c.top + " + " + base + ") − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
        } else line(c.top + " − " + dn(c.b) + " = <b>" + c.r + "</b>", "write <b>" + D[c.r] + "</b>", "res");
      }
      work.innerHTML = "<div class='cs-wcard'>" + L.join("") + "</div>";
      work.classList.add("on");
      /* the card points at its column */
      var cell = board.querySelector(".cs-ca[data-i='" + i + "']");
      if (cell) {
        var bx = work.getBoundingClientRect(), cx = cell.getBoundingClientRect();
        work.style.setProperty("--px", Math.round(cx.left + cx.width / 2 - bx.left) + "px");
      }
    }
    /* practice: the student gives the digit and the carry (or borrow) before the column is shown */
    function drawTry() {
      tryBox.innerHTML = "";
      tryBox.hidden = !practice || step >= plan.cols.length;
      if (tryBox.hidden) return;
      var c = plan.cols[plan.cols.length - 1 - step];
      if (c.lead) { tryBox.hidden = true; return; }
      /* say exactly what to work out: which column, its numbers, and two plain questions in the order a student
         thinks them (subtraction: borrow first, then the digit; addition: the digit, then the carry) */
      var top = op === "−" ? (c.cin ? D[c.a] + " <small>(it lent 1, so " + (c.a > 0 ? "now " + D[c.a - 1] : "it must borrow too") + ")</small>" : D[c.a]) : D[c.a];
      var sum = op === "+" ? D[c.a] + " + " + D[c.b] + (c.cin ? " + <b class='cs-k'>1</b> <small>(carried)</small>" : "") : top + " − " + D[c.b];
      var qDigit = "<label class='cs-t-q'><span class='cs-t-n'>{n}</span><span>Which digit do you write in the answer row, under this column?</span><input class='cs-t-d' maxlength='1' aria-label='Digit to write'></label>";
      var qYN = "<div class='cs-t-q'><span class='cs-t-n'>{n}</span><span>" + (op === "+" ? "Do you carry 1 to the next column on the left? <small>(you carry when the sum is " + base + " or more)</small>" :
        "Do you borrow 1 from the column on the left? <small>(you borrow when the top digit is smaller than the bottom digit)</small>") +
        "</span><span class='cs-t-yn'><button type='button' data-v='0'>No</button><button type='button' data-v='1'>Yes</button></span></div>";
      tryBox.innerHTML = "<div class='cs-t-head'>Your turn · Column " + (step + 1) + ": <span class='cs-t-sum'>" + sum + "</span></div>" +
        (op === "+" ? qDigit.replace("{n}", "1") + qYN.replace("{n}", "2") : qYN.replace("{n}", "1") + qDigit.replace("{n}", "2")) +
        "<div class='cs-t-act'><button type='button' class='pw-btn pw-pri cs-t-go'>Check</button></div><span class='cs-t-msg'></span>";
      var yn = null;
      each(tryBox.querySelectorAll(".cs-t-yn button"), function (x) { x.addEventListener("click", function () { yn = +x.dataset.v; each(tryBox.querySelectorAll(".cs-t-yn button"), function (q) { q.classList.toggle("on", q === x); }); }); });
      var inD = tryBox.querySelector(".cs-t-d"), msg = tryBox.querySelector(".cs-t-msg");
      tryBox.querySelector(".cs-t-go").addEventListener("click", function () {
        var d = (inD.value || "").toUpperCase();
        if (!d || yn === null) { msg.textContent = "Answer both questions: the digit, and yes or no."; msg.className = "cs-t-msg"; return; }
        var okD = D.indexOf(d) === c.r, okYN = yn === c.out;
        if (okD && okYN) { msg.textContent = "Right!"; msg.className = "cs-t-msg good"; setTimeout(function () { step++; draw(); }, 500); return; }
        /* a hint for the part that is wrong, without giving the answer */
        msg.className = "cs-t-msg bad";
        if (!okYN) msg.textContent = op === "+" ? "Check the carry: is the column sum " + base + " or more?" : "Check the borrow: is the top digit" + (c.cin ? " (after lending 1)" : "") + " smaller than " + D[c.b] + "?";
        else msg.textContent = op === "+" ? "Check the digit: if the sum is " + base + " or more, write the sum − " + base + "; otherwise write the sum." : "Check the digit: if you borrow, add " + base + " to the top digit first, then subtract " + D[c.b] + ".";
      });
    }
    function stopAuto() { clearTimeout(auto); auto = 0; }
    function tick() {
      if (step >= plan.cols.length) { stopAuto(); draw(); return; }
      step++; draw();
      auto = setTimeout(tick, 2200);
    }
    next.addEventListener("click", function () { stopAuto(); step = step >= plan.cols.length ? 0 : step + 1; draw(); });
    prev.addEventListener("click", function () { stopAuto(); if (step > 0) step--; draw(); });
    play.addEventListener("click", function () { if (auto) { stopAuto(); draw(); return; } if (step >= plan.cols.length) step = 0; practice = false; prac.querySelector("input").checked = false; auto = setTimeout(tick, 400); draw(); });
    scrub.addEventListener("input", function () { stopAuto(); step = +scrub.value; draw(); });
    prac.querySelector("input").addEventListener("change", function (e) { practice = e.target.checked; stopAuto(); draw(); });
    lbtn.addEventListener("click", function () { load(ia.value, ib.value); });
    rnd.addEventListener("click", randomise);
    ib.setAttribute("enterkeyhint", "go");
    [ia, ib].forEach(function (x) { x.addEventListener("keydown", function (e) { if (e.key === "Enter") load(ia.value, ib.value); }); });
    var first = presets[0] || { base: 2, op: "+", a: "1011", b: "0111" };
    base = first.base; op = first.op; load(first.a, first.b);
    return w;
  };
