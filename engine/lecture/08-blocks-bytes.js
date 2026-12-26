  /* ------------------------------------------------------------------ one byte, lit up
     bits      (4.1) eight switches with lamps; each lit bit sends its place value down a wire to the bus, and the
               value rolls to its new number in binary, decimal, hex and octal. Fields: start ("00001011"),
               show (["bin","dec","hex","oct"], the read-outs and their order), tags (MSB and LSB labels, default on),
               group (the label under each group of four bits, default "4 bits").
     bytelens  (4.2) the same switches feed four live meanings of one byte: a number (0 to 255), a character (ASCII),
               a colour value and part of an IPv4 address. Fields: start, presets ([{ label, bits }]), ip (the first
               three bytes, default [192, 168, 1]), channel ("r", "g" or "b"), group (default "nibble").
     units     (4.2) the units from a bit to a terabyte as a staircase of drawings; each step shows its size and
               example. Fields: items ([{ name, sym, size, ex, icon }]; icon is one of bit nibble byte doc photo film
               drive) and by (the label on each rise, one fewer than the items). */
  var BX_EXP = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷"];
  function bxHex(v) { return ("0" + v.toString(16).toUpperCase()).slice(-2); }
  function bxVal(st) { return st.reduce(function (a, s) { return a * 2 + s; }, 0); }
  function bxBits(s) { return /^[01]{8}$/.test(s || "") ? s.split("").map(Number) : [0, 0, 0, 0, 0, 0, 0, 0]; }
  /* a number that rolls from the value it shows to the new one */
  function bxRoll(el, to, fmt) {
    fmt = fmt || String;
    var from = el.dataset.v == null ? to : +el.dataset.v;
    el.dataset.v = to;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = 0;
    function f(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 460), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e));
      el._raf = k < 1 ? requestAnimationFrame(f) : 0;
    }
    el._raf = requestAnimationFrame(f);
  }
  /* restart a one-shot animation class */
  function bxZap(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* the eight switches, their wires, the bus and the two groups of four bits */
  function bxRig(st, o, onFlip) {
    var rig = h("div", "bx-rig"), keys = h("div", "bx-keys"), bus = h("div", "bx-bus", "<i></i>"), nibs = h("div", "bx-nibs");
    st.forEach(function (_, i) {
      var p = 7 - i, pv = 1 << p;
      var k = button("bx-key", "<span class='bx-pv'><i>2" + BX_EXP[p] + "</i><b>" + pv + "</b></span><span class='bx-lamp'></span>" +
        "<span class='bx-d'>0</span>" + (o.tags ? "<span class='bx-tag'>" + (i === 0 ? "MSB" : i === 7 ? "LSB" : "") + "</span>" : "") + "<span class='bx-wire'></span>");
      k.setAttribute("aria-label", "Bit with place value " + pv);
      k.style.setProperty("--k", i);
      k.addEventListener("click", function () { st[i] = st[i] ? 0 : 1; bxZap(k, "zap"); bxZap(bus, "zap"); onFlip(i); });
      add(keys, k);
    });
    [0, 1].forEach(function () { add(nibs, h("div", "bx-nib", "<span class='bx-nb'></span><span class='bx-nh'><small>" + esc(o.group) + " →</small><b></b></span>")); });
    add(rig, keys, bus, nibs);
    rig.sync = function () {
      each(keys.children, function (k, i) {
        k.classList.toggle("on", !!st[i]);
        k.querySelector(".bx-d").textContent = st[i];
        k.setAttribute("aria-pressed", st[i] ? "true" : "false");
      });
      bus.classList.toggle("on", st.indexOf(1) !== -1);
      each(nibs.children, function (n, j) {
        var four = st.slice(j * 4, j * 4 + 4), d = HEXD[parseInt(four.join(""), 2)], b = n.querySelector(".bx-nh b");
        n.querySelector(".bx-nb").textContent = four.join("");
        if (b.textContent !== d) { b.textContent = d; bxZap(b, "bx-pp"); }
        n.classList.toggle("on", four.indexOf(1) !== -1);
      });
    };
    return rig;
  }
  /* "64 + 1 = 65": a chip for each lit place value; the one just switched on pops in */
  function bxSum(el, st, flipped) {
    var parts = [], val = bxVal(st);
    st.forEach(function (s, i) { if (s) parts.push("<span class='bx-chip" + (i === flipped ? " new" : "") + "'>" + (1 << (7 - i)) + "</span>"); });
    el.innerHTML = parts.length ? parts.join("<i>+</i>") + "<i>=</i><b>" + val + "</b>" : "<span class='bx-none'>All bits are 0, so the value is 0</span>";
  }

  B.bits = function (b) {
    var st = bxBits(b.start), w = h("div", "bx rv"), out = h("div", "bx-out"), sum = h("p", "bx-sum");
    var show = b.show || ["bin", "dec", "hex", "oct"], cells = {};
    var NAMES = { bin: "Binary", dec: "Decimal", hex: "Hexadecimal", oct: "Octal" };
    var rig = bxRig(st, { tags: b.tags !== false, group: b.group || "4 bits" }, function (i) { render(i); });
    show.forEach(function (k) {
      var c = h("div", "bx-r bx-r-" + k, "<small>" + NAMES[k] + "</small><b></b>");
      cells[k] = c.querySelector("b");
      add(out, c);
    });
    out.setAttribute("aria-live", "polite");
    function render(flipped) {
      var val = bxVal(st);
      rig.sync();
      if (cells.bin) cells.bin.innerHTML = st.slice(0, 4).join("") + "<span class='bx-gap'></span>" + st.slice(4).join("") + "<sub>2</sub>";
      if (cells.dec) bxRoll(cells.dec, val);
      if (cells.hex) cells.hex.innerHTML = "<span class='bx-0x'>0x</span>" + bxHex(val);
      if (cells.oct) cells.oct.innerHTML = val.toString(8) + "<sub>8</sub>";
      bxSum(sum, st, flipped);
    }
    add(w, rig, sum, out);
    render(-1);
    return w;
  };

  /* binary ⇄ hex, live, in two nibbles: { t: "nibmap", start?: "00101101", examples: [{ label, bits? | hex? }],
     steps: { b2h: [lines], h2b: [lines] } }. Tap a bit to flip it (binary → hex: each group of four shows its 8-4-2-1
     sum and its hex digit), or step a hex digit with − / + (hex → binary: its four bits change). An example with fewer
     than 8 bits shows the zeros added on the left, dashed. The steps (from the lecture) sit beside it, and the steps
     of the direction being used light up. */
  B.nibmap = function (b) {
    var HX = "0123456789ABCDEF", W8 = [8, 4, 2, 1];
    var bits = String(b.start || "00101101").split("").map(Number), lead = 0, dir = "b2h", pop = -1;
    var w = h("div", "nm rv"), live = h("div", "nm-live"), board = h("div", "nm-board"), out = h("p", "nm-out");
    out.setAttribute("aria-live", "polite");
    var chips = h("div", "nm-chips", "<span>Try:</span>");
    (b.examples || []).forEach(function (ex) {
      var c = button("nm-chip", ex.label);
      c.addEventListener("click", function () {
        if (ex.bits) { var raw = String(ex.bits); lead = Math.max(0, 8 - raw.length); bits = (new Array(lead + 1).join("0") + raw).slice(-8).split("").map(Number); dir = "b2h"; }
        else { var hx = String(ex.hex).toUpperCase(); hx = (hx.length < 2 ? "0" : "") + hx; bits = hx.split("").map(function (d) { return ("000" + HX.indexOf(d).toString(2)).slice(-4); }).join("").split("").map(Number); lead = 0; dir = "h2b"; }
        pop = 2; render();
      });
      add(chips, c);
    });
    var nibs = [0, 1].map(function (k) {
      var col = h("div", "nm-nib");
      var wt = h("div", "nm-w", W8.map(function (v) { return "<span>" + v + "</span>"; }).join(""));
      var row = h("div", "nm-bits"), cells = [];
      for (var j = 0; j < 4; j++) (function (j) {
        var bt = button("nm-bit", "0");
        bt.setAttribute("aria-label", "Bit " + (k * 4 + j + 1) + " of 8 (worth " + W8[j] + ")");
        bt.addEventListener("click", function () { bits[k * 4 + j] ^= 1; lead = 0; dir = "b2h"; pop = k; render(); });
        cells.push(bt); add(row, bt);
      })(j);
      var sum = h("div", "nm-sum"), arrow = h("div", "nm-arrow", "<span>↓</span><span>↑</span>");
      var hexRow = h("div", "nm-hexrow"), minus = button("nm-step", "−"), digit = h("b", "nm-hex"), plus = button("nm-step", "+");
      minus.setAttribute("aria-label", "Hex digit " + (k + 1) + " down"); plus.setAttribute("aria-label", "Hex digit " + (k + 1) + " up");
      function stepBy(d) {
        var v = (parseInt(bits.slice(k * 4, k * 4 + 4).join(""), 2) + d + 16) % 16, b4 = ("000" + v.toString(2)).slice(-4);
        for (var j = 0; j < 4; j++) bits[k * 4 + j] = +b4[j];
        lead = 0; dir = "h2b"; pop = k; render();
      }
      minus.addEventListener("click", function () { stepBy(-1); });
      plus.addEventListener("click", function () { stepBy(1); });
      add(hexRow, minus, digit, plus);
      add(col, wt, row, sum, arrow, hexRow);
      add(board, col);
      return { cells: cells, sum: sum, digit: digit, col: col };
    });
    var leadTag = h("div", "nm-lead-tag", "leading zeros added");
    add(board, leadTag);
    var steps = h("div", "nm-steps");
    var st = b.steps || {};
    var icoB2H = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M4 7h12m0 0-3-3m3 3-3 3M16 13H4'/></svg>";
    var icoH2B = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M16 7H4m0 0 3-3M4 7l3 3M4 13h12'/></svg>";
    steps.innerHTML =
      "<div class='nm-st' data-d='b2h'><div class='nm-st-head'><span class='nm-st-ico'>" + icoB2H + "</span><b>Binary → hex</b></div><ol>" + (st.b2h || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>" +
      "<div class='nm-st' data-d='h2b'><div class='nm-st-head'><span class='nm-st-ico'>" + icoH2B + "</span><b>Hex → binary</b></div><ol>" + (st.h2b || []).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol></div>";
    function render() {
      nibs.forEach(function (n, k) {
        var four = bits.slice(k * 4, k * 4 + 4), v = parseInt(four.join(""), 2), on = [];
        n.cells.forEach(function (c, j) {
          c.textContent = four[j];
          c.classList.toggle("on", four[j] === 1);
          c.classList.toggle("nm-added", k * 4 + j < lead);
          c.setAttribute("aria-pressed", four[j] === 1 ? "true" : "false");
          if (four[j]) on.push(W8[j]);
        });
        n.sum.innerHTML = on.length ? on.join(" + ") + " = <b>" + v + "</b>" : "<b>0</b>";
        n.digit.textContent = HX[v];
        n.digit.setAttribute("title", "");
        n.digit.classList.remove("nm-pop"); if (pop === k || pop === 2) { void n.digit.offsetWidth; n.digit.classList.add("nm-pop"); }
      });
      leadTag.hidden = !lead;
      leadTag.style.setProperty("--lead", lead);
      var dec = parseInt(bits.join(""), 2), hx = HX[parseInt(bits.slice(0, 4).join(""), 2)] + HX[parseInt(bits.slice(4).join(""), 2)];
      out.innerHTML = "<span>Binary <b class='mono'>" + bits.slice(0, 4).join("") + " " + bits.slice(4).join("") + "</b></span><span class='nm-eq'>⇄</span>" +
        "<span>Hex <b class='mono'>" + hx + "</b></span><span class='nm-dec'>= " + dec + " in decimal</span>";
      each(steps.querySelectorAll(".nm-st"), function (x) { x.classList.toggle("on", x.dataset.d === dir); });
      pop = -1;
    }
    add(live, chips, board, out);
    add(w, live, steps);
    render();
    return w;
  };

  B.bytelens = function (b) {
    var st = bxBits(b.start || "01000001"), ip = b.ip || [192, 168, 1], ch = "rgb".indexOf(b.channel || "r");
    var w = h("div", "bx bx-lens rv");
    var rig = bxRig(st, { tags: false, group: b.group || "nibble" }, function (i) { render(i); });

    /* ready-made bytes */
    var pre = null;
    if (b.presets && b.presets.length) {
      pre = h("div", "bx-pre", "<small>Try:</small>");
      b.presets.forEach(function (p) {
        var c = button("bx-pchip", esc(p.label) + " <span class='mono'>" + p.bits + "</span>");
        c.addEventListener("click", function () { var nb = bxBits(p.bits); nb.forEach(function (x, i) { st[i] = x; }); bxZap(rig, "flood"); render(-1); });
        add(pre, c);
      });
    }

    /* the four meanings */
    var grid = h("div", "bxl-grid");
    var num = h("div", "bxl bxl-num",
      "<h5><span>1</span>A number</h5>" +
      "<div class='bxl-gauge'><svg viewBox='0 0 120 68' aria-hidden='true'><path class='bxl-track' d='M10 62 A50 50 0 0 1 110 62'/>" +
      "<path class='bxl-arc' pathLength='255' d='M10 62 A50 50 0 0 1 110 62'/></svg><b class='bxl-big'></b></div>" +
      "<p class='bxl-cap'>One byte: 2⁸ = <b>256</b> values, 0 to 255</p><p class='bx-sum bxl-sum'></p>");
    var chr = h("div", "bxl bxl-chr",
      "<h5><span>2</span>A character</h5>" +
      "<div class='bxl-mon'><div class='bxl-scr'><span class='bxl-glyph'></span><span class='bxl-cur'></span></div><i class='bxl-stand'></i></div>" +
      "<p class='bxl-cap bxl-chcap'></p>");
    var col = h("div", "bxl bxl-col",
      "<h5><span>3</span>A colour value</h5>" +
      "<div class='bxl-seg' role='group' aria-label='Colour channel'></div>" +
      "<div class='bxl-sw'><i></i></div><p class='bxl-hexc mono'></p><p class='bxl-cap bxl-colcap'></p>");
    var adr = h("div", "bxl bxl-ip",
      "<h5><span>4</span>Part of an address</h5>" +
      "<div class='bxl-oct'>" + ip.map(function (x) { return "<span>" + x + "</span><i>.</i>"; }).join("") + "<span class='bxl-me'></span></div>" +
      "<p class='bxl-cap'>An IPv4 address has <b>four bytes</b> (octets). Each part is 0–255.</p>");
    chr.querySelector(".bxl-chcap").setAttribute("aria-live", "polite");
    var seg = col.querySelector(".bxl-seg");
    ["Red", "Green", "Blue"].forEach(function (n, j) {
      var s = button("bxl-ch bxl-ch-" + "rgb"[j], n);
      s.addEventListener("click", function () { ch = j; render(-1); });
      add(seg, s);
    });
    add(grid, num, chr, col, adr);
    stagger(grid.children, 80);

    var big = num.querySelector(".bxl-big"), arc = num.querySelector(".bxl-arc"), glyph = chr.querySelector(".bxl-glyph");
    function render(flipped) {
      var v = bxVal(st), hx = bxHex(v);
      rig.sync();
      /* 1 a number */
      bxRoll(big, v);
      arc.style.strokeDashoffset = String(255 - v);
      bxSum(num.querySelector(".bxl-sum"), st, flipped);
      /* 2 a character: ASCII has 128 (0–127); 0–31 and 127 are control codes */
      var g, cap;
      if (v > 127) { g = "?"; cap = v + " is not in ASCII: ASCII uses <b>7 bits</b>, so it has 128 characters (0–127)."; }
      else if (v < 32 || v === 127) { g = "·"; cap = "In ASCII, " + v + " is a <b>control code</b>, not a letter or a digit."; }
      else if (v === 32) { g = "␣"; cap = "In ASCII, 32 = 0x20 = a <b>space</b>."; }
      else { g = String.fromCharCode(v); cap = "In ASCII, <b>" + esc(g) + "</b> = " + v + " = 0x" + hx + " = <span class='mono'>" + st.join("") + "</span>."; }
      chr.classList.toggle("off", v > 127 || v < 33 || v === 127);
      if (glyph.textContent !== g) { glyph.textContent = g; bxZap(glyph, "bx-ty"); }
      chr.querySelector(".bxl-chcap").innerHTML = cap;
      /* 3 a colour value: this byte in one channel, the other two 0 */
      var rgb = [0, 0, 0]; rgb[ch] = v;
      col.querySelector(".bxl-sw i").style.background = "rgb(" + rgb.join(",") + ")";
      col.querySelector(".bxl-hexc").innerHTML = "#" + rgb.map(function (x, j) { return j === ch ? "<b>" + bxHex(x) + "</b>" : bxHex(x); }).join("");
      col.querySelector(".bxl-colcap").innerHTML = ["red", "green", "blue"].map(function (n, j) { return j === ch ? "<b>" + n + " = " + v + "</b>" : n + " = 0"; }).join(", ") + ".";
      each(seg.children, function (s, j) { s.classList.toggle("on", j === ch); s.setAttribute("aria-pressed", j === ch ? "true" : "false"); });
      /* 4 part of an address */
      var me = adr.querySelector(".bxl-me");
      if (me.textContent !== String(v)) { me.textContent = v; bxZap(me, "bx-pp"); }
    }
    add(w, pre, rig, grid);
    render(-1);
    return w;
  };

  /* the drawings on the unit staircase */
  var BX_ICON = {
    bit: "<rect x='8' y='17' width='32' height='16' rx='8' class='f2'/><circle cx='31' cy='25' r='6' class='f1'/><text x='16' y='29' class='t'>1</text>",
    nibble: "<rect x='9' y='9' width='13' height='13' rx='3' class='f1'/><rect x='26' y='9' width='13' height='13' rx='3' class='f2'/><rect x='9' y='26' width='13' height='13' rx='3' class='f2'/><rect x='26' y='26' width='13' height='13' rx='3' class='f1'/>",
    byte: "<rect x='9' y='7' width='30' height='34' rx='6' class='f1'/><text x='24' y='32' class='t big'>A</text>",
    doc: "<path d='M12 6h17l9 9v27H12z' class='f2'/><path d='M29 6v9h9' class='s'/><path d='M17 22h16M17 28h16M17 34h10' class='s'/>",
    photo: "<rect x='6' y='10' width='36' height='28' rx='4' class='f2'/><circle cx='16' cy='19' r='4' class='f1'/><path d='M8 36l11-11 7 7 6-5 9 9' class='f3'/>",
    film: "<rect x='6' y='12' width='36' height='26' rx='3' class='f2'/><path d='M6 18h36M6 32h36' class='s'/><path d='M10 14v2M16 14v2M22 14v2M28 14v2M34 14v2M38 14v2M10 34v2M16 34v2M22 34v2M28 34v2M34 34v2M38 34v2' class='s'/><path d='M21 21l8 4-8 4z' class='f1'/>",
    drive: "<rect x='7' y='9' width='34' height='30' rx='6' class='f2'/><rect x='12' y='31' width='14' height='3' rx='1.5' class='f3'/><circle cx='34' cy='32.5' r='2.5' class='f1 led'/><path d='M12 15h24' class='s'/>"
  };

  /* put things in order by tapping them: { t: "order", label?, low?, high?, items: [{ k, size? }] (in the right order,
     smallest first), tray: [indexes] (the order they are shown in, as on the slide), by?: ["× 4", …] (between steps) }.
     A right tap moves the item to the next step of a rising ladder and shows its size; a wrong tap shakes and says why.
     One practice item: right when the order was built with no wrong tap. */
  B.order = function (b) {
    if (b.seq) return orderSeq(b);
    var ctx = CTX, items = b.items || [], n = items.length, by = b.by || [];
    var tray = (b.tray && b.tray.length === n ? b.tray : items.map(function (x, i) { return i; }));
    practiceTotal += 1;
    var w = h("div", "od rv"), top = h("div", "od-top"), pool = h("div", "od-pool"), ladder = h("ol", "od-steps");
    var msg = h("p", "od-msg"), again = button("btn sm ghost od-again", "Try again");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", b.label || "Put the items in order");
    msg.setAttribute("aria-live", "polite");
    add(top, h("span", "od-lbl", b.label || "Tap them in order, smallest first"), again);
    var next = 0, wrong = 0, chips = [], rows = [];
    items.forEach(function (it, i) {
      var li = h("li", "od-step");
      li.style.setProperty("--od-w", b.seq ? "100%" : (34 + Math.round(66 * i / Math.max(1, n - 1))) + "%");
      li.innerHTML = "<span class='od-n'>" + (i + 1) + "</span><span class='od-slot'></span><span class='od-bar' aria-hidden='true'><i></i></span>" +
        (i < n - 1 && by[i] ? "<span class='od-by' aria-hidden='true'>" + by[i] + "</span>" : "");
      rows.push(li); add(ladder, li);
    });
    tray.forEach(function (ix) {
      var c = button("od-chip", items[ix].k);
      c.dataset.ix = ix;
      c.addEventListener("click", function () { pickIt(c); });
      chips.push(c); add(pool, c);
    });
    function say(t) { msg.innerHTML = t; }
    function pickIt(c) {
      var ix = +c.dataset.ix;
      if (c.disabled || next >= n) return;
      if (ix !== next) {
        wrong++;
        c.classList.remove("od-no"); void c.offsetWidth; c.classList.add("od-no");
        clearTimeout(c._odT); c._odT = setTimeout(function () { c.classList.remove("od-no"); }, 1400);
        say(b.seq ? "<b>Not yet.</b> " + items[ix].k + " comes later. Find the one that comes next."
          : "<b>Not yet.</b> " + items[ix].k + " is bigger than " + items[next].k + ", which is still in the row. Find the smallest one left.");
        if (typeof hitStreak === "function") hitStreak(false);
        return;
      }
      c.disabled = true; c.classList.add("od-gone");
      var row = rows[next];
      row.querySelector(".od-slot").innerHTML = "<b>" + items[ix].k + "</b>" + (items[ix].size ? "<small>" + items[ix].size + "</small>" : "");
      row.classList.add("od-on");
      next++;
      if (next < n) { say(next === 1 ? "<b>Right:</b> " + items[ix].k + (b.seq ? " comes first. Now the next one." : " is the smallest. Now the next one up.") : "<b>Right.</b> " + (n - next) + " to go."); return; }
      var clean = wrong === 0;
      w.classList.add("od-done");
      say((clean ? "<b>All " + n + " in order, with no wrong tap.</b> " : "<b>All " + n + " in order.</b> <span>Wrong taps: " + wrong + ". Try again for a clean run.</span> ") +
        items.map(function (x) { return x.k; }).join(" " + NEXT_ARROW + " "));
      if (typeof hitStreak === "function") hitStreak(clean);
      record(ctx, clean);
    }
    again.addEventListener("click", function () {
      next = 0; wrong = 0; say("");
      w.classList.remove("od-done");
      chips.forEach(function (c) { c.disabled = false; c.classList.remove("od-gone", "od-no"); });
      rows.forEach(function (r) { r.classList.remove("od-on"); r.querySelector(".od-slot").innerHTML = ""; });
    });
    add(w, top, pool, ladder, msg);
    return w;
  };

  /* put steps in order (seq: true): a trail of numbered stops. A right tap flies the chip onto its stop, the trail
     fills down to it with a burst, and the step's own line from the lecture opens under its name. Right taps in a row
     build a streak; a wrong tap shakes, breaks the streak and makes the next empty stop ask "?". At the end a light
     runs down the whole trail and a stamp says how it went.
     { t: "order", seq: true, time?, label?, items: [{ k, icon?, html?, early? }] (right order), tray: [indexes] }
     early: true for a step that the source also lets come one step sooner: both orders are right.
     time: true for things put in order of their date (events, laws): no "steps", the first stop says earliest and
     the last latest, and the hints speak of earlier and later. */
  function orderSeq(b) {
    var ctx = CTX, items = (b.items || []).slice(), n = items.length;
    var tray = (b.tray && b.tray.length === n ? b.tray : items.map(function (x, i) { return i; }));
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    practiceTotal += 1;
    var w = h("div", "od od-seq rv"), top = h("div", "od-top"), pool = h("div", "od-pool"), trail = h("ol", "od-trail");
    var fill = h("span", "od-fill"), msg = h("p", "od-msg"), again = button("btn sm ghost od-again", "Try again");
    var streak = h("span", "od-streak"), stamp = h("div", "od-stamp");
    var R = 15, C = +(2 * Math.PI * R).toFixed(2);
    var ring = h("span", "od-ring", "<svg viewBox='0 0 36 36' aria-hidden='true'><circle cx='18' cy='18' r='" + R + "' class='od-ring-bg'/>" +
      "<circle cx='18' cy='18' r='" + R + "' class='od-ring-on' stroke-dasharray='" + C + "' stroke-dashoffset='" + C + "'/></svg><b>0/" + n + "</b>");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", b.label || (b.time ? "Put them in order of time" : "Put the steps in order")); w.style.setProperty("--n", n);
    msg.setAttribute("aria-live", "polite"); streak.setAttribute("aria-hidden", "true"); stamp.setAttribute("aria-hidden", "true");
    add(top, h("span", "od-lbl", b.label || "Tap the steps in order"), h("span", "od-meta", null), again);
    add(top.querySelector(".od-meta"), streak, ring);
    add(trail, fill);
    var next = 0, wrong = 0, run = 0, gen = 0, chips = [], stops = [];
    items.forEach(function (it, i) {
      var li = h("li", "od-stop" + (i % 2 ? " od-r" : ""));
      li.style.setProperty("--i", i);
      li.innerHTML = "<span class='od-node'><span class='od-num'>" + (i + 1) + "</span><span class='od-ic'>" + (it.icon ? ico(it.icon) : svg("check")) + "</span><span class='od-burst'></span></span>" +
        "<div class='od-card'><span class='od-ph'>" + (!b.time ? "Step " + (i + 1) + " ?" : i === 0 ? "Earliest ?" : i === n - 1 ? "Latest ?" : "?") + "</span><b class='od-name'></b>" + (it.html ? "<span class='od-desc'>" + it.html + "</span>" : "") + "</div>";
      stops.push(li); add(trail, li);
    });
    tray.forEach(function (ix, j) {
      var it = items[ix];
      var c = button("od-chip", (it.icon ? "<span class='od-cic'>" + ico(it.icon) + "</span>" : "") + "<span>" + it.k + "</span>");
      c.dataset.ix = ix; c.style.setProperty("--j", j);
      c.addEventListener("click", function () { pickIt(c); });
      chips.push(c); add(pool, c);
    });
    function say(t) { msg.innerHTML = t; }
    function setRing(k) {
      ring.querySelector(".od-ring-on").setAttribute("stroke-dashoffset", (C * (1 - k / n)).toFixed(2));
      ring.querySelector("b").textContent = k + "/" + n;
    }
    /* the filled part of the trail runs from the first stop's node to the newest filled one */
    function setFill() {
      w.classList.toggle("od-go", next > 0);
      if (!next) { fill.style.height = "0px"; return; }
      var a = stops[0].querySelector(".od-node"), z = stops[next - 1].querySelector(".od-node");
      var top0 = a.offsetTop + stops[0].offsetTop + a.offsetHeight / 2;
      fill.style.top = top0 + "px";
      fill.style.height = Math.max(0, z.offsetTop + stops[next - 1].offsetTop + z.offsetHeight / 2 - top0) + "px";
    }
    function deal() { bump(pool, "od-deal"); clearTimeout(pool._odT); pool._odT = setTimeout(function () { pool.classList.remove("od-deal"); }, 400 + n * 55 + 100); }
    function bump(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    function burst(stop) {
      var bz = stop.querySelector(".od-burst"), s = "";
      for (var k = 0; k < 10; k++) s += "<i style='--a:" + (k * 36 + (k % 2 ? 14 : 0)) + "deg;--d:" + (k % 3 ? 26 : 34) + "px'></i>";
      bz.innerHTML = s; bump(stop, "od-pop");
    }
    function setStreak() {
      if (run >= 2) { streak.innerHTML = "<b>" + run + "</b> in a row"; bump(streak, "od-hot"); }
      else streak.classList.remove("od-hot");
    }
    /* the chip flies along an arc from the tray onto the stop's card */
    function fly(c, a, card, done) {
      if (calm || !c.animate) { done(); return; }
      var z = card.getBoundingClientRect();
      if (!a.width || !z.width) { done(); return; }
      var g = c.cloneNode(true);
      g.className = "od-chip od-fly"; g.removeAttribute("style");
      g.style.left = a.left + "px"; g.style.top = a.top + "px"; g.style.width = a.width + "px"; g.style.height = a.height + "px";
      document.body.appendChild(g);
      var dx = z.left + 12 - a.left, dy = z.top + 6 - a.top, lift = Math.min(90, 30 + Math.abs(dy) * 0.25);
      var an = g.animate([
        { transform: "translate(0,0) scale(1) rotate(0deg)" },
        { transform: "translate(" + dx * 0.45 + "px," + (dy * 0.45 - lift) + "px) scale(1.18) rotate(" + (dx > 0 ? 8 : -8) + "deg)", offset: 0.45 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.92) rotate(0deg)", opacity: 0.2 }
      ], { duration: 520, easing: "cubic-bezier(.45,.05,.3,1)" });
      var fin = false;
      function end() { if (fin) return; fin = true; g.remove(); done(); }
      an.onfinish = end; setTimeout(end, 700);
    }
    /* two steps that may come in either order change places: their stops and their chips */
    function swapNext() {
      var x = items[next], y = items[next + 1];
      x.early = y.early = true; items[next] = y; items[next + 1] = x;
      [next, next + 1].forEach(function (i) {
        stops[i].querySelector(".od-ic").innerHTML = items[i].icon ? ico(items[i].icon) : svg("check");
        var d = stops[i].querySelector(".od-desc"); if (d) d.innerHTML = items[i].html || "";
      });
      chips.forEach(function (c) { var i = +c.dataset.ix; if (i === next) c.dataset.ix = next + 1; else if (i === next + 1) c.dataset.ix = next; });
    }
    function pickIt(c) {
      var ix = +c.dataset.ix;
      if (c.disabled || next >= n || w.classList.contains("od-busy")) return;
      if (ix === next + 1 && items[ix].early) { swapNext(); ix = next; }
      if (ix !== next) {
        wrong++; run = 0; setStreak();
        bump(c, "od-no"); clearTimeout(c._odT); c._odT = setTimeout(function () { c.classList.remove("od-no"); }, 1400);
        var s = stops[next]; bump(s, "od-ask"); clearTimeout(s._odT); s._odT = setTimeout(function () { s.classList.remove("od-ask"); }, 1600);
        say("<b>Not yet.</b> " + items[ix].k + (b.time ? " is later. Find the earliest one left." : " comes later. Which one comes at step " + (next + 1) + "?"));
        if (typeof hitStreak === "function") hitStreak(false);
        return;
      }
      var stop = stops[next], k = next, r0 = c.getBoundingClientRect();
      c.disabled = true; c.classList.add("od-gone");
      next++; run++;
      w.classList.add("od-busy");
      var my = gen;
      fly(c, r0, stop.querySelector(".od-card"), function () {
        if (my !== gen) return;
        w.classList.remove("od-busy");
        stop.querySelector(".od-name").innerHTML = items[ix].k;
        stop.classList.add("od-on"); burst(stop); setFill(); setRing(next); setStreak();
        if (next < n) { say(k === 0 ? "<b>Right:</b> " + items[ix].k + (b.time ? " is the earliest. Now the next one in time." : " comes first. Now step 2.") : "<b>Right.</b> " + (n - next) + " to go."); return; }
        finish();
      });
    }
    function finish() {
      var clean = wrong === 0;
      w.classList.add("od-done");
      stamp.innerHTML = clean ? "<b>Clean run</b><small>" + n + " of " + n + ", no wrong tap</small>" : "<b>All in order</b><small>Wrong taps: " + wrong + "</small>";
      stamp.classList.toggle("od-clean", clean);
      say((clean ? "<b>All " + n + " in order, with no wrong tap.</b> " : "<b>All " + n + " in order.</b> <span>Wrong taps: " + wrong + ". Try again for a clean run.</span> ") +
        items.map(function (x) { return x.k; }).join(" " + NEXT_ARROW + " "));
      if (typeof hitStreak === "function") hitStreak(clean);
      record(ctx, clean);
    }
    again.addEventListener("click", function () {
      gen++; next = 0; wrong = 0; run = 0; say(""); setStreak(); setRing(0); setFill();
      w.classList.remove("od-done", "od-busy");
      chips.forEach(function (c) { c.disabled = false; c.classList.remove("od-gone", "od-no"); });
      deal();
      stops.forEach(function (s) { s.classList.remove("od-on", "od-pop", "od-ask"); s.querySelector(".od-name").innerHTML = ""; s.querySelector(".od-burst").innerHTML = ""; });
    });
    window.addEventListener("resize", function () { if (next) setFill(); });
    deal();
    add(w, top, pool, trail, stamp, msg);
    return w;
  }

  B.units = function (b) {
    var items = b.items, by = b.by || [], n = items.length;
    var w = h("div", "bxu rv"), stairs = h("ol", "bxu-st"), card = h("div", "bxu-card");
    card.setAttribute("aria-live", "polite");
    var cur = -1, timer = 0;
    items.forEach(function (it, i) {
      var li = h("li", "bxu-s");
      li.style.setProperty("--i", i);
      li.style.setProperty("--h", (0.22 + 0.78 * i / Math.max(1, n - 1)).toFixed(3));
      var bt = button("bxu-b", "<svg viewBox='0 0 48 48' aria-hidden='true' class='bxu-ic'>" + (BX_ICON[it.icon] || "") + "</svg>" +
        "<span class='bxu-bar'></span><span class='bxu-sym'>" + esc(it.sym) + "</span>");
      bt.setAttribute("aria-label", it.name + ": " + it.size.replace(/<[^>]+>/g, ""));
      bt.addEventListener("click", function () { stop(); pick(i); });
      bt.addEventListener("mouseenter", function () { if (!timer) pick(i); });
      add(li, bt);
      if (i < n - 1 && by[i]) add(li, h("span", "bxu-by", esc(by[i])));
      add(stairs, li);
    });
    function pick(i) {
      if (i === cur) return;
      cur = i;
      each(stairs.children, function (li, j) { li.classList.toggle("on", j === i); li.classList.toggle("lit", j <= i); li.querySelector("button").setAttribute("aria-pressed", j === i ? "true" : "false"); });
      var it = items[i];
      card.innerHTML = "<svg viewBox='0 0 48 48' aria-hidden='true' class='bxu-ic'>" + (BX_ICON[it.icon] || "") + "</svg>" +
        "<div><h5>" + it.name + "</h5><p class='bxu-size'>" + it.size + "</p><p class='bxu-ex'><small>Example</small>" + it.ex + "</p></div>";
      bxZap(card, "bx-in");
    }
    function stop() { clearInterval(timer); timer = 0; w.classList.remove("auto"); }
    w._play = function () {
      if (reduce) return;
      var i = 0; pick(0); w.classList.add("auto");
      timer = setInterval(function () { i++; if (i >= n) { stop(); return; } pick(i); }, 1100);
    };
    w.dataset.inview = "play";
    w.style.setProperty("--n", n);
    add(w, stairs, card);
    pick(reduce ? n - 1 : 0);
    return w;
  };

