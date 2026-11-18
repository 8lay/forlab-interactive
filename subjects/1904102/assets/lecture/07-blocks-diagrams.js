  B.flow = function (b) {
    var f = h("div", "flow rv");
    function node(n, cls) {
      var d = h("div", "node" + (cls || ""));
      add(d, h("h3", null, (n.icon ? ico(n.icon) : "") + "<span>" + n.title + "</span>"));
      d.insertAdjacentHTML("beforeend", notes(n.html));
      return d;
    }
    b.nodes.forEach(function (n, i) {
      if (i) add(f, h("div", "arrow"));
      add(f, node(n, n.sys ? " sys" : ""));
    });
    if (b.under) {
      var u = h("div", "flow-under");
      add(u, h("div", "arrow v"), node(b.under));
      add(f, u);
    }
    return f;
  };

  /* a process drawn as boxes joined by labelled arrows; it stacks vertically on narrow screens */
  B.pipe = function (b) {
    var w = h("figure", "pipe rv");
    if (b.title) add(w, h("figcaption", "pipe-title", b.title));
    if (b.lead) add(w, h("p", "pipe-lead", b.lead));
    b.rows.forEach(function (r) {
      if (r.label) add(w, h("div", "pipe-label", r.label));
      var row = h("div", "pipe-row");
      r.steps.forEach(function (it) {
        if (it.a != null) add(row, h("div", "pa" + (it.key ? " key" : ""), "<span>" + it.a + "</span>"));
        else add(row, h("div", "pn" + (it.tone ? " " + it.tone : ""), "<b>" + it.n + "</b>" + (it.sub ? "<small>" + it.sub + "</small>" : "")));
      });
      add(w, row);
    });
    if (b.cap) add(w, h("p", "pipe-cap", b.cap));
    return w;
  };

  B.builder = function (b) {
    var w = h("div", "builder");
    var keys = b.key || [["prefix", "prefix"], ["root / base word", "root"], ["suffix", "suffix"]];
    add(w, h("div", "bkey rv", keys.map(function (k) { return "<span class='bp " + k[1] + "' style='opacity:1;transform:none'>" + k[0] + "</span>"; }).join("")));
    b.items.forEach(function (it) {
      var row = h("div", "brow");
      row.setAttribute("data-inview", "in");
      var t = 0;
      it.parts.forEach(function (p, i) {
        if (i) { var pl = h("span", "bplus", "+"); pl.style.setProperty("--d", t + "ms"); add(row, pl); }
        var s = h("span", "bp " + p[1], p[0]); s.style.setProperty("--d", t + "ms"); add(row, s);
        t += 220;
      });
      if (it.result) {
        var eq = h("span", "beq", "="); eq.style.setProperty("--d", t + "ms");
        var res = h("span", "bres", it.result); res.style.setProperty("--d", (t + 100) + "ms");
        var mean = h("span", "bmean", it.meaning || ""); mean.style.setProperty("--d", (t + 300) + "ms");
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
      d.innerHTML = notes("<b class='who'>" + ln[0] + "</b>" + ln[1]);
      add(c, d);
    });
    var timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      each(c.children, function (x) { x.classList.remove("show"); });
      each(c.children, function (x, i) { timers.push(setTimeout(function () { x.classList.add("show"); }, reduce ? 0 : 200 + i * 600)); });
    }
    function all() { timers.forEach(clearTimeout); each(c.children, function (x) { x.classList.add("show"); }); }
    c._play = play;
    c.setAttribute("data-inview", "play");
    var ctl = h("div", "chat-ctl");
    var r = button("btn sm ghost", "Replay"); r.addEventListener("click", play);
    var s = button("btn sm ghost", "Show all"); s.addEventListener("click", all);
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

  B.layers = function (b) {
    var w = h("div", "layers");
    b.items.forEach(function (it, i) {
      if (i) add(w, h("div", "layer-link"));
      var d = h("div", "layer" + (it.tone ? " l-" + it.tone : ""));
      add(d, h("div", "ico", ico(it.icon)), h("div", null, "<b>" + it.title + "</b><span>" + it.html + "</span>"));
      d.style.setProperty("--w", (100 - (b.items.length - 1 - i) * 4) + "%");
      add(w, d);
    });
    stagger(w.querySelectorAll(".layer"), 100);
    return w;
  };

  /* shared: a list of names linked to parts of a picture */
  function linked(w, pic, items) {
    var list = h("div", "unit-list");
    function sel(k) {
      var already = w.dataset.sel === k;
      w.dataset.sel = already ? "" : k;
      w.classList.toggle("focus", !already);
      each(w.querySelectorAll("[data-k]"), function (x) { x.classList.toggle("on", !already && x.dataset.k === k); });
    }
    items.forEach(function (it) {
      var btn = button(null, notes("<b>" + it.title + "</b><span>" + it.html + "</span>"));
      btn.dataset.k = it.k;
      btn.addEventListener("click", function (e) { if (e.target.closest(".mn")) return; sel(it.k); });
      add(list, btn);
    });
    stagger(list.children, 50, 120);
    each(pic.querySelectorAll("[data-k]"), function (g) {
      g.setAttribute("role", "button"); g.setAttribute("tabindex", "0");
      g.addEventListener("click", function (e) { e.stopPropagation(); sel(g.dataset.k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); sel(g.dataset.k); } });
    });
    add(w, pic, list);
    return w;
  }

  B.unit = function (b) {
    var w = h("div", "unit rv");
    var pic = h("div", null,
      '<svg class="diagram" viewBox="0 0 600 440" role="img" aria-label="System unit (case), side view">' +
      '<rect x="6" y="6" width="588" height="428" rx="14" fill="#efece3" stroke="#cfc9b8" stroke-width="2"/>' +
      '<line x1="110" y1="95" x2="110" y2="122" stroke="#27364d" stroke-width="4"/>' +
      '<g class="hs" data-k="mb"><rect class="shape" x="24" y="120" width="552" height="296" rx="8" fill="#2f6b4f"/><text x="566" y="404" text-anchor="end" fill="#fff">Motherboard</text></g>' +
      '<g class="hs" data-k="psu"><rect class="shape" x="24" y="24" width="220" height="72" rx="6" fill="#465166"/><text x="134" y="65" text-anchor="middle" fill="#fff">Power supply unit (PSU)</text></g>' +
      '<g class="hs" data-k="fan"><circle class="shape" cx="520" cy="62" r="42" fill="#8c95a6"/><g class="fan-blades" fill="#aab2c0"><ellipse cx="520" cy="40" rx="9" ry="20"/><ellipse cx="520" cy="84" rx="9" ry="20"/><ellipse cx="498" cy="62" rx="20" ry="9"/><ellipse cx="542" cy="62" rx="20" ry="9"/></g><circle cx="520" cy="62" r="17" fill="#5d6678"/><text x="520" y="66" text-anchor="middle" fill="#fff" style="font-size:12px">Fan</text></g>' +
      '<g class="hs" data-k="ports"><rect class="shape" x="36" y="134" width="46" height="200" rx="4" fill="#8c93a8"/><text x="59" y="238" text-anchor="middle" fill="#fff">Ports</text></g>' +
      '<g class="hs" data-k="cpu"><rect class="shape" x="128" y="146" width="136" height="122" rx="6" fill="#b9c0cd"/><text x="196" y="212" text-anchor="middle" fill="#122033">CPU + cooler</text></g>' +
      '<g class="hs" data-k="ram"><rect x="296" y="138" width="78" height="150" fill="transparent"/><rect class="shape" x="300" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="319" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="338" y="140" width="12" height="130" fill="#1d3c6e"/><rect class="shape" x="357" y="140" width="12" height="130" fill="#1d3c6e"/><text x="335" y="290" text-anchor="middle" fill="#fff">RAM slots</text></g>' +
      '<g class="hs" data-k="ssd"><rect class="shape" x="128" y="284" width="140" height="30" rx="4" fill="#c9a227"/><text x="198" y="304" text-anchor="middle" fill="#122033">M.2 SSD</text></g>' +
      '<g class="hs" data-k="gpu"><rect class="shape" x="100" y="338" width="340" height="40" rx="5" fill="#2d3445"/><text x="270" y="363" text-anchor="middle" fill="#fff">Graphics card (GPU)</text></g>' +
      "</svg><p class='cap'>System unit (case), side view. Select a part to find it.</p>");
    return linked(w, pic, b.items);
  };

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
    out.setAttribute("aria-live", "polite");
    var st = (b.start || "00000000").split("").map(Number);
    function render() {
      var val = 0, parts = [];
      st.forEach(function (s, i) { var pv = Math.pow(2, 7 - i); if (s) { val += pv; parts.push(pv); } });
      each(row.children, function (c, i) {
        c.classList.toggle("on", !!st[i]);
        c.querySelector(".bv").textContent = st[i];
        c.setAttribute("aria-pressed", st[i] ? "true" : "false");
      });
      var hex = val.toString(16).toUpperCase(); if (hex.length < 2) hex = "0" + hex;
      out.innerHTML =
        "<div><small>Binary</small><b>" + st.join("").replace(/(....)(....)/, "$1 $2") + "<sub>2</sub></b></div>" +
        "<div><small>Decimal</small><b>" + val + "</b></div>" +
        "<div><small>Hexadecimal</small><b>0x" + hex + "</b></div>" +
        "<div><small>Octal</small><b>" + val.toString(8) + "<sub>8</sub></b></div>" +
        "<p>" + (parts.length ? parts.join(" + ") + " = " + val : "All bits are 0, so the value is 0") + "</p>";
    }
    st.forEach(function (_, i) {
      var c = button("bit", "<small>2<sup>" + (7 - i) + "</sup> = " + Math.pow(2, 7 - i) + "</small><span class='bv'>0</span>" + (i === 0 ? "<em>MSB</em>" : i === 7 ? "<em>LSB</em>" : "<em>&nbsp;</em>"));
      c.setAttribute("aria-label", "Bit with place value " + Math.pow(2, 7 - i));
      c.addEventListener("click", function () { st[i] = st[i] ? 0 : 1; render(); });
      add(row, c);
    });
    add(w, row, out);
    render();
    return w;
  };

  function trim1(x) { return (Math.round(x * 10) / 10).toString(); }

  /* processor speed: clock speed x word size */
  B.clock = function (b) {
    var w = h("div", "calc rv");
    var ghz = b.ghz || 2.3, bits = b.bits || 64;
    add(w, h("h4", null, "Try it: clock speed × word size"));
    var inp = h("div", "calc-in");
    var lab = h("label", null, "<span>Clock speed</span>");
    var range = h("input"); range.type = "range"; range.min = "1"; range.max = "6"; range.step = "0.1"; range.value = String(ghz);
    range.setAttribute("aria-label", "Clock speed in gigahertz");
    var o = h("output");
    add(lab, range, o);
    var seg = h("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Word size");
    var out = h("div", "calc-out c3");
    out.setAttribute("aria-live", "polite");
    function render() {
      o.textContent = ghz.toFixed(1) + " GHz";
      each(seg.children, function (x) { var on = +x.dataset.b === bits; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      var bps = ghz * bits;
      out.innerHTML =
        "<div><small>Clock cycles per second</small><b>" + trim1(ghz) + " billion</b></div>" +
        "<div><small>Word size</small><b>" + bits + " bits = " + bits / 8 + " bytes</b></div>" +
        "<div><small>Bits per second</small><b>" + trim1(bps) + " billion</b></div>" +
        "<p>" + bits + " × " + trim1(ghz) + " × 10<sup>9</sup> = " + trim1(bps) + " billion bits/second = " + trim1(bps / 8) + " billion bytes/second (theoretical, assuming one " + bits + "-bit operation per clock cycle)</p>";
    }
    [32, 64].forEach(function (n) {
      var x = button(null, n + "-bit"); x.dataset.b = n;
      x.addEventListener("click", function () { bits = n; render(); });
      add(seg, x);
    });
    range.addEventListener("input", function () { ghz = parseFloat(range.value); render(); });
    add(inp, lab, seg);
    add(w, inp, out);
    render();
    return w;
  };

  /* decimal GB on the box vs binary GiB shown by Windows */
  B.gib = function (b) {
    var w = h("div", "calc rv");
    var gb = b.gb || 1000;
    add(w, h("h4", null, "Try it: the size on the box vs the size Windows shows"));
    var inp = h("div", "calc-in");
    var seg = h("div", "seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Drive size as sold");
    var out = h("div", "calc-out c2");
    out.setAttribute("aria-live", "polite");
    function render() {
      each(seg.children, function (x) { var on = +x.dataset.g === gb; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      var gib = gb * 1e9 / 1073741824;
      out.innerHTML =
        "<div><small>Sold as (decimal GB)</small><b>" + gb.toLocaleString("en-US") + " GB</b></div>" +
        "<div><small>Windows shows about</small><b>" + Math.round(gib).toLocaleString("en-US") + " GB</b></div>" +
        "<p>" + gb.toLocaleString("en-US") + " × 1,000,000,000 bytes ÷ 1,073,741,824 = " + gib.toFixed(1) + " GiB (Windows labels this “GB”)</p>";
    }
    [256, 512, 1000, 2000].forEach(function (n) {
      var x = button(null, n.toLocaleString("en-US") + " GB"); x.dataset.g = n;
      x.addEventListener("click", function () { gb = n; render(); });
      add(seg, x);
    });
    add(inp, seg);
    add(w, inp, out);
    render();
    return w;
  };

  /* glossary: searchable, with a self-test mode and optional Arabic */
