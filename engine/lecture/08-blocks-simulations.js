  /* ---- RAM fills up: open apps and watch memory spill over to the much slower drive (2.1) */
  B.ramsim = function (b) {
    var w = h("div", "ramsim rv"), ram = b.ram, on = {};
    var apps = h("div", "rs-apps");
    var meters = h("div", "rs-meters");
    var status = h("p", "rs-status");
    status.setAttribute("aria-live", "polite");
    b.apps.forEach(function (a, i) {
      var c = button("rs-app", "<b>" + a.name + "</b><small>" + a.gb + " GB</small>");
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () { on[i] = !on[i]; c.setAttribute("aria-pressed", on[i] ? "true" : "false"); draw(); });
      add(apps, c);
    });
    var up = button("btn sm ghost rs-up", "Upgrade to " + b.upgrade + " GB");
    up.addEventListener("click", function () { ram = ram === b.ram ? b.upgrade : b.ram; up.textContent = ram === b.ram ? "Upgrade to " + b.upgrade + " GB" : "Back to " + b.ram + " GB"; draw(); });
    meters.innerHTML = "<div class='rs-row'><span class='rs-lab'>RAM <i class='rs-cap'></i></span><div class='rs-bar ram'></div></div>" +
      "<div class='rs-row'><span class='rs-lab'>Moved to the drive</span><div class='rs-bar swap'></div></div>";
    function seg(name, gb, total, cls) { return "<span class='rs-seg " + (cls || "") + "' style='--w:" + (gb / total * 100) + "%' title='" + name + ": " + gb + " GB'>" + (gb / total > .09 ? name : "") + "</span>"; }
    function draw() {
      var list = [{ name: "System", gb: b.os, cls: "os" }].concat(b.apps.filter(function (_, i) { return on[i]; })), used = 0, inRam = [], out = [];
      list.forEach(function (a) {
        var free = Math.max(0, ram - used), fit = Math.min(a.gb, free);
        if (fit > 0) inRam.push({ name: a.name, gb: fit, cls: a.cls });
        if (a.gb > fit) out.push({ name: a.name, gb: +(a.gb - fit).toFixed(1) });
        used += a.gb;
      });
      meters.querySelector(".rs-cap").textContent = Math.min(used, ram).toFixed(1).replace(/\.0$/, "") + " / " + ram + " GB";
      meters.querySelector(".ram").innerHTML = inRam.map(function (a) { return seg(a.name, a.gb, ram, a.cls); }).join("");
      meters.querySelector(".swap").innerHTML = out.map(function (a) { return seg(a.name, a.gb, ram, "out"); }).join("");
      var over = used - ram;
      w.classList.toggle("slow", over > 0);
      status.innerHTML = over > 0
        ? "<b>RAM is full.</b> " + over.toFixed(1).replace(/\.0$/, "") + " GB had to move to the storage drive, which is much slower than RAM, so the laptop freezes, even with a fast CPU."
        : "<b>Smooth.</b> Everything fits in RAM, where the CPU can read it quickly. " + (ram - used).toFixed(1).replace(/\.0$/, "") + " GB free.";
    }
    add(w, h("p", "rs-hint", b.hint || "Open the programs one by one."), apps, meters, status, up);
    draw();
    return w;
  };

  /* ---- compare devices: bars that rearrange for each spec, with the sentence that says it (2.3) */
  B.bars = function (b) {
    var w = h("div", "bars rv"), tabs = h("div", "bc-tabs"), rows = h("div", "bc-rows"), say = h("p", "bc-say");
    say.setAttribute("aria-live", "polite");
    b.items.forEach(function (name) { add(rows, h("div", "bc-row", "<span class='bc-name'>" + name + "</span><span class='bc-track'><span class='bc-fill'></span></span><b class='bc-val'></b>")); });
    function show(k) {
      var m = b.metrics[k], max = Math.max.apply(null, m.values), best = m.better === "less" ? Math.min.apply(null, m.values) : max;
      each(tabs.children, function (t, i) { t.setAttribute("aria-selected", i === k ? "true" : "false"); });
      each(rows.children, function (r, i) {
        var v = m.values[i];
        r.querySelector(".bc-fill").style.width = (v / max * 100) + "%";
        r.querySelector(".bc-val").textContent = (m.pre || "") + v + (m.unit ? " " + m.unit : "");
        r.classList.toggle("best", v === best);
      });
      say.innerHTML = m.say + " <small>(" + (m.better === "less" ? "less is better" : "more is better") + ")</small>";
    }
    b.metrics.forEach(function (m, k) {
      var t = button("bc-tab", m.name); t.setAttribute("role", "tab");
      t.addEventListener("click", function () { show(k); });
      add(tabs, t);
    });
    tabs.setAttribute("role", "tablist");
    add(w, tabs, rows, say);
    show(0);
    return w;
  };

  /* ---- a decimal number becomes binary, then four bits at a time become hex (4.1) */
  B.convert = function (b) {
    var w = h("div", "conv rv");
    var inp = h("input"); inp.type = "number"; inp.min = 0; inp.max = 255; inp.value = b.start || 200; inp.setAttribute("aria-label", "A decimal number from 0 to 255");
    var top = h("label", "cv-in", "<span>Decimal</span>"); add(top, inp);
    var bitsRow = h("div", "cv-bits"), nib = h("div", "cv-nib"), sum = h("p", "cv-sum");
    sum.setAttribute("aria-live", "polite");
    for (var i = 0; i < 8; i++) add(bitsRow, h("span", "cv-bit", "<small>" + Math.pow(2, 7 - i) + "</small><b>0</b>"));
    function draw() {
      var v = Math.max(0, Math.min(255, Math.floor(+inp.value || 0)));
      var bin = ("00000000" + v.toString(2)).slice(-8), parts = [];
      each(bitsRow.children, function (c, i) {
        var bit = bin[i], was = c.querySelector("b").textContent;
        c.querySelector("b").textContent = bit;
        c.classList.toggle("on", bit === "1");
        if (was !== bit && !reduce) { c.classList.remove("flip"); void c.offsetWidth; c.classList.add("flip"); }
        if (bit === "1") parts.push(Math.pow(2, 7 - i));
      });
      var hi = bin.slice(0, 4), lo = bin.slice(4), hx = function (q) { return parseInt(q, 2).toString(16).toUpperCase(); };
      nib.innerHTML = "<span class='cv-q'><code>" + hi + "</code><i>→</i><b>" + hx(hi) + "</b><small>" + parseInt(hi, 2) + "</small></span>" +
        "<span class='cv-q'><code>" + lo + "</code><i>→</i><b>" + hx(lo) + "</b><small>" + parseInt(lo, 2) + "</small></span>" +
        "<span class='cv-res'>hex <b>0x" + hx(hi) + hx(lo) + "</b> · octal <b>" + v.toString(8) + "<sub>8</sub></b></span>";
      sum.innerHTML = v ? v + " = " + parts.join(" + ") + " → binary <b>" + bin + "</b>" : "0 is 00000000 in binary.";
    }
    inp.addEventListener("input", draw);
    add(w, top, bitsRow, h("p", "cv-note", "Each group of four bits is one hex digit:"), nib, sum);
    draw();
    return w;
  };

  /* ---- one sentence becomes another; the words that change light up (1.1 audience, 3.3 passive) */
  B.morph = function (b) {
    var w = h("div", "morph rv" + (b.skin === "screens" ? " mo-screens" : "")), k = 0, side = 0;
    /* skin "screens": the text sits on the screen each audience sees (b.frames: a title for each side) */
    var frame = b.skin === "screens" ? h("div", "mo-frame") : null, fbar = frame ? h("div", "mo-fbar") : null, fbtn = frame ? h("div", "mo-fbtn") : null;
    var head = h("div", "mo-head"), text = h("p", "mo-text"), note = h("p", "mo-note");
    text.setAttribute("aria-live", "polite");
    var sw = button("mo-switch", "");
    var next = b.pairs.length > 1 ? button("btn sm ghost", "Next example →") : null;
    function words(s) { return s.split(/(\s+)/); }
    /* the words of `to` that are not in `from`, by a longest-common-subsequence on words */
    function changed(from, to) {
      var A = from.split(/\s+/), Bw = to.split(/\s+/), n = A.length, m = Bw.length, L = [];
      for (var i = 0; i <= n; i++) { L[i] = []; for (var j = 0; j <= m; j++) L[i][j] = 0; }
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === Bw[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      var keep = {}; i = 0; j = 0;
      while (i < n && j < m) { if (A[i] === Bw[j]) { keep[j] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
      return keep;
    }
    function draw(animate) {
      var pr = b.pairs[k], from = pr.texts[1 - side], to = pr.texts[side], keep = animate ? changed(from, to) : null, n = 0;
      /* before the first switch nothing has changed yet: no highlights */
      if (!keep) { keep = {}; to.split(/\s+/).forEach(function (_, j) { keep[j] = true; }); }
      text.innerHTML = to.split(/\s+/).map(function (wd, j) { return keep[j] ? esc(wd) : "<mark class='mo-chg' style='--d:" + (n++ * 40) + "ms'>" + esc(wd) + "</mark>"; }).join(" ");
      if (animate && !reduce) { text.classList.remove("in"); void text.offsetWidth; text.classList.add("in"); }
      note.innerHTML = pr.notes ? pr.notes[side] : "";
      head.innerHTML = "<span class='" + (side === 0 ? "on" : "") + "'>" + b.labels[0] + "</span><span class='" + (side === 1 ? "on" : "") + "'>" + b.labels[1] + "</span>";
      sw.textContent = "Switch to “" + b.labels[1 - side] + "”";
      if (frame) {
        frame.className = "mo-frame side-" + side;
        fbar.innerHTML = "<i></i><i></i><i></i><span>" + ((b.frames || [])[side] || b.labels[side]) + "</span>";
        fbtn.innerHTML = side === 1 ? "<span class='in-btn yes'>Try again</span>" : "";
        if (animate && !reduce) { frame.classList.remove("swap"); void frame.offsetWidth; frame.classList.add("swap"); }
      }
    }
    sw.addEventListener("click", function () { side = 1 - side; draw(true); });
    if (next) next.addEventListener("click", function () { k = (k + 1) % b.pairs.length; side = 0; draw(true); });
    var row = h("div", "mo-row"); add(row, sw); if (next) add(row, next);
    if (frame) { add(frame, fbar, text, fbtn); add(w, head, frame, note, row); }
    else add(w, head, text, note, row);
    draw(false);
    return w;
  };

  B.glossary = function (b) {
    var wrap = h("div", "rv");
    var tools = h("div", "gloss-tools");
    var q = h("input", "field"); q.type = "search"; q.placeholder = "Search " + b.items.length + " terms"; q.setAttribute("aria-label", "Search the glossary");
    var test = button("btn sm ghost", "Test yourself"); test.setAttribute("aria-pressed", "false");
    var ar = button("btn sm ghost", "Hide Arabic"); ar.setAttribute("aria-pressed", "true");
    add(tools, q, test, ar);
    var list = h("div", "gloss");
    var empty = h("p", "gloss-empty", "No term matches your search."); empty.hidden = true;
    b.items.forEach(function (it) {
      var c = button("gcard", notes(
        "<span class='gt'><b>" + it.term + "</b><small>" + it.cls + "</small></span>" +
        "<span class='gd'>" + it.def + (it.ex ? "<i>" + it.ex + "</i>" : "") + "</span>" +
        "<span class='ga' lang='ar' dir='rtl'>" + (it.ar || "") + "</span>"));
      c.dataset.s = (it.term + " " + it.def + " " + (it.ar || "")).toLowerCase().replace(/<[^>]+>/g, "");
      c.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; if (list.classList.contains("test")) c.classList.toggle("open"); });
      add(list, c);
    });
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase(), shown = 0;
      each(list.children, function (c) { var ok = c.dataset.s.indexOf(v) !== -1; c.hidden = !ok; if (ok) shown++; });
      empty.hidden = shown > 0;
    });
    test.addEventListener("click", function () {
      var on = list.classList.toggle("test");
      each(list.children, function (c) { c.classList.remove("open"); });
      test.setAttribute("aria-pressed", on ? "true" : "false");
      test.textContent = on ? "Show all definitions" : "Test yourself";
    });
    ar.addEventListener("click", function () {
      var off = list.classList.toggle("no-ar");
      ar.setAttribute("aria-pressed", off ? "false" : "true");
      ar.textContent = off ? "Show Arabic" : "Hide Arabic";
    });
    add(wrap, tools, list, empty);
    if (b.note) add(wrap, h("p", "hint", b.note));
    return wrap;
  };

