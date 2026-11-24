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
  function nlStrip(sys, value) {
    var S = NL_SYS[sys], used = {}, strip = h("div", "nw-strip");
    value.toUpperCase().replace(/^0X|^#/, "").split("").forEach(function (c) { if (S.digits.indexOf(c) !== -1) used[c] = true; });
    add(strip, h("span", "nw-st-l", "Base " + S.base + " uses"));
    var row = h("span", "nw-st-d");
    S.digits.split("").forEach(function (c, i) { add(row, h("i", used[c] ? "u" : null, c)).lastChild.style.setProperty("--d", i * 45 + "ms"); });
    add(strip, row);
    return strip;
  }

  /* ---- the live tool for each kind of number */
  function nlToolCss(it, card) {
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
      inp.addEventListener("input", function () { ch[k] = +inp.value; draw(); });
      rows.push(r);
      add(t, r);
    });
    add(t, h("p", "nw-tip", "Each pair of hex digits is one colour: from <b>00</b> (0, none) to <b>FF</b> (255, full)."));
    function draw() {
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
    }
    draw();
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
  function nlToolTerminal(it, card) {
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
        add(ans, nlStrip(it.answer, it.kind === "terminal" ? (it.value.match(/\d+/) || [""])[0] : it.value));
        var tool = it.kind === "css" ? nlToolCss(it, card) : it.kind === "router" ? nlToolRouter(it) : it.kind === "terminal" ? nlToolTerminal(it, card) :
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
