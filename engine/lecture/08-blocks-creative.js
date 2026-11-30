  /* =========================================================================
     CREATIVE INTERACTIVE BLOCKS (Lectures 5.1 & 5.2 — native ForLab core tokens)
     1. B.bitboard   — Live 8-bit toggle switches + 0–15 strip + 4-base telemetry + cheat sheet
     2. B.bitbridge  — Interactive unfold-and-regroup 3-bit ↔ 4-bit binary bridge
     3. B.placescale — Visual place-value coin multiplier & balance meter (base 8 / base 16)
     4. B.carrygame  — Hands-on interactive carry & borrow column challenge (base 2 / base 8)
     5. B.symmatch   — Fast SVG flowchart-symbol ↔ pseudocode keyword snap matcher
     6. B.formulalab — Live sequence machines (scaling circle, glowing thermometer + 5/9 bug, sum/zero guard)
     7. B.branchgate — Interactive decision-diamond chute simulator with equal-value boundary fix
     8. B.loopmeter  — Live loop pass odometer + <=98/<=100 boundary switch + inline symbol check
     9. B.oddgrid    — Geometric k² L-layer square builder for odd-number sums (1+3+5+7+9 = 25)
    10. B.tracefill  — Interactive fill-the-blank trace table challenge + WHILE/FOR code switcher
     ========================================================================= */

  /* ---- 1. B.bitboard (5.1 §2) ---- */
  B.bitboard = function (b) {
    var w = h("div", "cr-box cr-bb rv"), bits = (b.initial || [0, 0, 0, 0, 1, 1, 0, 1]).slice(0, 8);
    while (bits.length < 8) bits.unshift(0);
    var weights = [128, 64, 32, 16, 8, 4, 2, 1];
    var head = h("div", "cr-head", "<div><span class='cr-k'>Four number systems</span><h4>Flip any bit — watch all four systems move together</h4></div>");
    var strip = h("div", "cr-strip"), swRow = h("div", "cr-bits"), sumLine = h("p", "cr-sum"), readouts = h("div", "cr-read4");
    var drawerBtn = button("btn sm ghost cr-tog", "Show full 0–15 reference table");
    var drawer = h("div", "cr-drawer"); drawer.hidden = true;
    var rows = "";
    for (var n = 0; n < 16; n++) {
      rows += "<tr><td><b>" + n + "</b></td><td class='mono'>" + ("0000" + n.toString(2)).slice(-4) + "</td><td class='mono'>" + n.toString(8) + "</td><td class='mono'><b>" + n.toString(16).toUpperCase() + "</b></td></tr>";
    }
    drawer.innerHTML = "<div class='table-wrap'><table><thead><tr><th>Decimal</th><th>Binary (4 bits)</th><th>Octal</th><th>Hex</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
    drawerBtn.addEventListener("click", function () {
      drawer.hidden = !drawer.hidden;
      drawerBtn.textContent = drawer.hidden ? "Show full 0–15 reference table" : "Hide 0–15 reference table";
    });

    function paint() {
      var val = parseInt(bits.join(""), 2);
      var oct = val.toString(8), hex = val.toString(16).toUpperCase();
      var binTrim = val.toString(2);
      strip.innerHTML = "<span class='cr-plbl'>Quick 0–15:</span>" + Array.apply(null, Array(16)).map(function (_, i) {
        return "<button type='button' class='cr-pill" + (val === i ? " on" : "") + "' data-v='" + i + "'>" + i + "</button>";
      }).join("");
      each(strip.querySelectorAll("[data-v]"), function (bt) {
        bt.addEventListener("click", function () {
          var v = +bt.dataset.v, s = ("00000000" + v.toString(2)).slice(-8);
          bits = s.split("").map(Number);
          paint();
        });
      });
      swRow.innerHTML = bits.map(function (bit, i) {
        return "<div class='cr-bcol'><span class='cr-wt'>" + weights[i] + "</span><button type='button' class='cr-btile" + (bit ? " on" : "") + "' data-i='" + i + "' aria-pressed='" + (bit ? "true" : "false") + "'>" + bit + "</button></div>";
      }).join("");
      each(swRow.querySelectorAll("[data-i]"), function (bt) {
        bt.addEventListener("click", function () { var idx = +bt.dataset.i; bits[idx] = bits[idx] ? 0 : 1; paint(); });
      });
      var parts = [];
      weights.forEach(function (wt, i) { if (bits[i]) parts.push(wt); });
      sumLine.innerHTML = parts.length ? ("Active place values: " + parts.join(" + ") + " = <b>" + val + "</b>") : "All bits are 0 → value = <b>0</b>";
      readouts.innerHTML =
        "<div class='cr-stat'><span>Decimal (base 10)</span><b>" + val + "<sub>10</sub></b></div>" +
        "<div class='cr-stat'><span>Binary (base 2)</span><b>" + binTrim + "<sub>2</sub></b></div>" +
        "<div class='cr-stat hi'><span>Octal (3-bit groups)</span><b>" + oct + "<sub>8</sub></b></div>" +
        "<div class='cr-stat hi2'><span>Hex (4-bit groups)</span><b>" + hex + "<sub>16</sub></b></div>";
    }
    paint();
    add(w, head, strip, swRow, sumLine, readouts, drawerBtn, drawer);
    return w;
  };

  /* ---- 2. B.bitbridge (5.1 §4 — interactive 3-bit ↔ 4-bit regrouping bridge) ---- */
  B.bitbridge = function (b) {
    var items = b.items || [
      { label: "75₈ → Hex", from: 8, val: "75", to: 16 },
      { label: "1534₈ → Hex", from: 8, val: "1534", to: 16 },
      { label: "B6₁₆ → Octal", from: 16, val: "B6", to: 8 },
      { label: "7D2₁₆ → Octal", from: 16, val: "7D2", to: 8 },
      { label: "2F₁₆ → Octal (Exit)", from: 16, val: "2F", to: 8 }
    ];
    var w = h("div", "cr-box cr-br rv"), idx = 0, unfolded = {}, phase = 0, revealed = {};
    var head = h("div", "cr-head", "<div><span class='cr-k'>Octal ↔ hexadecimal</span><h4>Unfold digits into bits, then slice &amp; regroup from the right</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage"), foot = h("div", "cr-foot");

    function padBits(s, sz) {
      var r = (sz - s.length % sz) % sz;
      return { pad: r, full: new Array(r + 1).join("0") + s };
    }
    function paint() {
      var it = items[idx], fromSz = it.from === 8 ? 3 : 4, toSz = it.to === 8 ? 3 : 4;
      var digits = it.val.split(""), dec = parseInt(it.val, it.from), targetStr = dec.toString(it.to).toUpperCase();
      var allUnfolded = digits.every(function (_, i) { return unfolded[i]; });
      var rawBin = digits.map(function (d) { return ("0000" + parseInt(d, it.from).toString(2)).slice(-fromSz); }).join("");
      var cleanBin = rawBin.replace(/^0+(?=.)/, "");
      var pg = padBits(cleanBin, toSz), groups = pg.full.match(new RegExp(".{" + toSz + "}", "g"));
      var allRev = groups.every(function (_, i) { return revealed[i]; });

      var srcHtml = "<div class='cr-br-row'>" + digits.map(function (d, i) {
        var bStr = ("0000" + parseInt(d, it.from).toString(2)).slice(-fromSz);
        var open = !!unfolded[i];
        return "<button type='button' class='cr-dig-card" + (open ? " open" : "") + "' data-u='" + i + "'>" +
          "<span class='cr-dig-big'>" + d + "<sub>" + it.from + "</sub></span>" +
          (open ? "<span class='cr-dig-bits'>" + bStr + "</span>" : "<span class='cr-dig-tap'>Tap → " + fromSz + " bits</span>") +
          "</button>";
      }).join("") + "</div>";

      var actionHtml = "<div class='cr-br-mid'>" +
        (!allUnfolded
          ? "<button type='button' class='btn sm' id='brUnfoldAll'>Unfold all digits (" + fromSz + " bits each) ↓</button>"
          : "<button type='button' class='btn sm" + (phase ? " ghost" : "") + "' id='brSlice'>" + (phase ? "↺ Back to " + fromSz + "-bit groups" : "Slice into " + toSz + "-bit groups from right ⇄") + "</button>") +
        "</div>";

      var dstHtml = "";
      if (phase === 1) {
        dstHtml = "<div class='cr-br-row cr-br-dst'>" + groups.map(function (g, gi) {
          var v = parseInt(g, 2), outCh = v.toString(it.to).toUpperCase(), rev = !!revealed[gi];
          var bCells = g.split("").map(function (ch, bi) {
            var isPad = gi === 0 && bi < pg.pad;
            return "<i class='" + (isPad ? "pad" : "") + "'>" + ch + "</i>";
          }).join("");
          return "<button type='button' class='cr-grp-card" + (rev ? " rev" : "") + "' data-r='" + gi + "'>" +
            "<span class='cr-grp-bits'>" + bCells + "</span>" +
            (rev ? "<span class='cr-grp-out'>" + outCh + (v >= 10 ? "<small>=" + v + "</small>" : "") + "</span>" : "<span class='cr-dig-tap'>Tap to read</span>") +
            "</button>";
        }).join("") + "</div>";
      }

      stage.innerHTML = srcHtml + actionHtml + dstHtml;
      each(stage.querySelectorAll("[data-u]"), function (bt) {
        bt.addEventListener("click", function () { unfolded[+bt.dataset.u] = true; paint(); });
      });
      var uAll = stage.querySelector("#brUnfoldAll");
      if (uAll) uAll.addEventListener("click", function () { digits.forEach(function (_, i) { unfolded[i] = true; }); phase = 1; paint(); });
      var sl = stage.querySelector("#brSlice");
      if (sl) sl.addEventListener("click", function () { phase = phase ? 0 : 1; revealed = {}; paint(); });
      each(stage.querySelectorAll("[data-r]"), function (bt) {
        bt.addEventListener("click", function () { revealed[+bt.dataset.r] = true; paint(); });
      });

      if (phase === 1 && allRev) {
        foot.innerHTML = "<span class='cr-ok'>✓ " + it.val + "<sub>" + it.from + "</sub> = <b>" + targetStr + "<sub>" + it.to + "</sub></b> — Decimal check: both equal <b>" + dec.toLocaleString("en-US") + "</b>!</span>";
      } else if (phase === 1) {
        foot.innerHTML = "<span class='cr-hint'>Tap each " + toSz + "-bit bracket to read its base-" + it.to + " digit" + (pg.pad ? " (dashed zeros were added on the left)." : ".") + "</span>";
      } else if (allUnfolded) {
        foot.innerHTML = "<span class='cr-hint'>All digits expanded! Now press <b>Slice into " + toSz + "-bit groups from right</b> above.</span>";
      } else {
        foot.innerHTML = "<span class='cr-hint'>Tap each digit above to expand it into " + fromSz + " bits, or press <b>Unfold all digits</b>.</span>";
      }
    }

    items.forEach(function (it, i) {
      var bt = button("cl-tab", it.label);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        idx = i; unfolded = {}; phase = 0; revealed = {};
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage, foot);
    return w;
  };

  /* ---- 3. B.placescale (5.1 §5 — interactive place-value coin multiplier) ---- */
  B.placescale = function (b) {
    var items = b.items || [
      { label: "145₈ → Decimal", base: 8, val: "145" },
      { label: "2075₈ → Decimal", base: 8, val: "2075" },
      { label: "3F₁₆ → Decimal", base: 16, val: "3F" },
      { label: "2C9₁₆ → Decimal", base: 16, val: "2C9" }
    ];
    var w = h("div", "cr-box cr-ps rv"), idx = 0, dropped = {};
    var head = h("div", "cr-head", "<div><span class='cr-k'>Place values</span><h4>Tap each column to drop its weighted value into the total</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage");

    function paint() {
      var it = items[idx], ds = it.val.split(""), n = ds.length, total = parseInt(it.val, it.base);
      var curSum = 0, expr = [];
      var cols = ds.map(function (d, i) {
        var p = n - 1 - i, pv = Math.pow(it.base, p), v = parseInt(d, 16), prod = v * pv, on = !!dropped[i];
        if (on) { curSum += prod; expr.push(prod.toLocaleString("en-US")); }
        return "<button type='button' class='cr-ps-col" + (on ? " on" : "") + "' data-c='" + i + "'>" +
          "<span class='cr-ps-pv'>" + it.base + "<sup>" + p + "</sup> = " + pv.toLocaleString("en-US") + "</span>" +
          "<span class='cr-ps-d'>" + d + (v >= 10 ? "<small>=" + v + "</small>" : "") + "</span>" +
          "<span class='cr-ps-prod'>" + (on ? (v + " × " + pv.toLocaleString("en-US") + " = <b>" + prod.toLocaleString("en-US") + "</b>") : "Tap to weigh") + "</span>" +
          "</button>";
      }).join("");
      var pct = total ? Math.round((curSum / total) * 100) : 100;
      var allOn = ds.every(function (_, i) { return dropped[i]; });
      stage.innerHTML = "<div class='cr-ps-row'>" + cols + "</div>" +
        "<div class='cr-meter'><div class='cr-meter-bar'><i style='width:" + pct + "%'></i></div>" +
        "<div class='cr-meter-txt'>" + (expr.length ? expr.join(" + ") + " = " : "Total so far: ") + "<b>" + curSum.toLocaleString("en-US") + "</b>" + (allOn ? " <span class='cr-ok'>✓ " + it.val + "<sub>" + it.base + "</sub> = " + total.toLocaleString("en-US") + "<sub>10</sub></span>" : "") + "</div></div>" +
        (!allOn ? "<div class='cr-br-mid'><button type='button' class='btn sm ghost' id='psAll'>Drop all columns</button></div>" : "");
      each(stage.querySelectorAll("[data-c]"), function (bt) {
        bt.addEventListener("click", function () { dropped[+bt.dataset.c] = !dropped[+bt.dataset.c]; paint(); });
      });
      var allBtn = stage.querySelector("#psAll");
      if (allBtn) allBtn.addEventListener("click", function () { ds.forEach(function (_, i) { dropped[i] = true; }); paint(); });
    }

    items.forEach(function (it, i) {
      var bt = button("cl-tab", it.label);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        idx = i; dropped = {};
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage);
    return w;
  };

  /* ---- 4. B.carrygame (5.1 §7 — hands-on carry & borrow column challenge) ---- */
  B.carrygame = function (b) {
    var tasks = b.tasks || [
      { label: "1011₂ + 0111₂", base: 2, op: "+", a: "1011", b: "0111" },
      { label: "101000₂ − 010011₂", base: 2, op: "−", a: "101000", b: "010011" },
      { label: "467₈ + 235₈", base: 8, op: "+", a: "467", b: "235" },
      { label: "724₈ − 356₈", base: 8, op: "−", a: "724", b: "356" },
      { label: "5020₈ − 1647₈", base: 8, op: "−", a: "5020", b: "1647" }
    ];
    var DIGS = "0123456789ABCDEF";
    var w = h("div", "cr-box cr-cg rv"), tIdx = 0, customTask = null, step = 0, solved = {};
    var head = h("div", "cr-head", "<div><span class='cr-k'>Column arithmetic</span><h4>You drive the carries and borrows — right to left</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage");

    var own = h("form", "cr-cg-own");
    var ia = h("input", "cs-in cr-cg-in"), opSel = h("select", "cr-cg-sel"), ib = h("input", "cs-in cr-cg-in"), baseSel = h("select", "cr-cg-sel");
    ia.type = "text"; ib.type = "text"; ia.maxLength = ib.maxLength = 8;
    ia.spellcheck = ib.spellcheck = false;
    ia.setAttribute("aria-label", "First number"); ib.setAttribute("aria-label", "Second number");
    opSel.setAttribute("aria-label", "Operation"); baseSel.setAttribute("aria-label", "Number base");
    [["+", "+"], ["−", "−"]].forEach(function (o) { var opt = document.createElement("option"); opt.value = o[0]; opt.textContent = o[1]; opSel.appendChild(opt); });
    [[2, "Base 2"], [8, "Base 8"], [10, "Base 10"], [16, "Base 16"]].forEach(function (bs) { var opt = document.createElement("option"); opt.value = String(bs[0]); opt.textContent = bs[1]; baseSel.appendChild(opt); });
    var goBtn = button("btn sm", "Start"); goBtn.type = "submit";
    var ownErr = h("p", "cr-cg-err cr-cg-own-err"); ownErr.setAttribute("role", "alert");
    add(own, ia, opSel, ib, baseSel, goBtn);

    function activeTask() { return customTask || tasks[tIdx]; }
    function syncInputs(t) { ia.value = t.a; ib.value = t.b; opSel.value = t.op; baseSel.value = String(t.base); }
    function dStr(v) { return DIGS[v] != null ? DIGS[v] : String(v); }

    function buildMoves(t) {
      var base = t.base, isAdd = t.op === "+", wLen = Math.max(t.a.length, t.b.length);
      var pa = new Array(wLen - t.a.length + 1).join("0") + t.a;
      var pb = new Array(wLen - t.b.length + 1).join("0") + t.b;
      var moves = [], carry = 0, borrow = 0;
      if (isAdd) {
        for (var i = wLen - 1; i >= 0; i--) {
          var da = parseInt(pa[i], base), db = parseInt(pb[i], base), cIn = carry;
          var sum = da + db + cIn, wr = sum % base, nC = Math.floor(sum / base);
          moves.push({ col: i, kind: "pick", carryIn: cIn, nextCarry: nC, wr: wr,
            msg: "Col " + (wLen - i) + ": <b>" + dStr(da) + " + " + dStr(db) + (cIn ? " + " + cIn + " (carry)" : "") + " = " + sum + "</b>" + (nC ? " (= " + base + " + " + wr + " → carry 1!)." : ".") + " Which digit do you write?" });
          carry = nC;
        }
        if (carry) moves.push({ col: -1, kind: "final", wr: carry, msg: "A carry of <b>1</b> remains past the leftmost column! Drop it as the new front digit." });
      } else {
        for (var j = wLen - 1; j >= 0; j--) {
          var ta = parseInt(pa[j], base), tb = parseInt(pb[j], base), bIn = borrow;
          var after = ta - bIn, need = after < tb, eff = need ? after + base : after, diff = eff - tb;
          if (need) {
            moves.push({ col: j, kind: "borrow", eff: eff,
              msg: "Col " + (wLen - j) + ": " + (ta === 0 && bIn ? "0 lent 1 → borrow " + base + " so 0 + " + base + " − 1 = <b>" + eff + "</b>." : (bIn ? dStr(ta) + " − 1 (lent) = " + after : dStr(ta)) + " &lt; " + dStr(tb) + " — borrow <b>" + base + "</b> so it becomes <b>" + eff + "</b>!") });
          }
          moves.push({ col: j, kind: "pick", eff: eff, changed: bIn > 0 || need, wr: diff,
            msg: "Col " + (wLen - j) + ": <b>" + eff + " − " + dStr(tb) + " = ?</b> Tap the result digit." });
          borrow = need ? 1 : 0;
        }
      }
      return { pa: pa, pb: pb, wLen: wLen, moves: moves, hasExtra: isAdd && carry > 0 };
    }

    function paint() {
      var t = activeTask(), data = buildMoves(t), mv = data.moves[step], done = step >= data.moves.length;
      var sub = ({ 2: "₂", 8: "₈", 10: "₁₀", 16: "₁₆" })[t.base] || "";
      var totalCols = data.wLen + (data.hasExtra ? 1 : 0);
      var off = data.hasExtra ? 1 : 0;
      var topVals = new Array(totalCols).fill(""), struck = new Array(totalCols).fill(false), ansVals = new Array(totalCols).fill("");

      for (var k = 0; k < Math.min(step, data.moves.length); k++) {
        var m = data.moves[k];
        if (t.op === "+") {
          if (m.kind === "pick") {
            ansVals[m.col + off] = dStr(m.wr);
            if (m.nextCarry) topVals[m.col + off - 1] = "1";
          } else if (m.kind === "final") {
            ansVals[0] = dStr(m.wr);
          }
        } else {
          if (m.kind === "borrow") { topVals[m.col] = String(m.eff); struck[m.col] = true; }
          else if (m.kind === "pick") {
            if (m.changed) { topVals[m.col] = String(m.eff); struck[m.col] = true; }
            ansVals[m.col] = dStr(m.wr);
          }
        }
      }
      var activeG = done ? -99 : (mv.col === -1 ? 0 : mv.col + off);

      var topRow = "<span class='al-lbl'>" + (t.op === "+" ? "carry" : "after borrow") + "</span><span class='al-op'></span>";
      var rowA = "<span class='al-lbl'></span><span class='al-op'></span>";
      var rowB = "<span class='al-lbl'></span><span class='al-op'>" + t.op + "</span>";
      var rowR = "<span class='al-lbl'>answer</span><span class='al-op'></span>";
      for (var c = 0; c < totalCols; c++) {
        var aCh = c < off ? "" : data.pa[c - off];
        var bCh = c < off ? "" : data.pb[c - off];
        topRow += "<span class='al-cell al-top" + (topVals[c] ? " in" : " al-empty") + "'>" + (topVals[c] || "·") + "</span>";
        rowA += "<span class='al-cell al-dig" + (c === activeG ? " now" : "") + (struck[c] ? " al-can-strike on" : "") + "'>" + aCh + "</span>";
        rowB += "<span class='al-cell al-dig" + (c === activeG ? " now" : "") + "'>" + bCh + "</span>";
        rowR += "<span class='al-cell al-res" + (ansVals[c] ? " in" : " cr-qmark") + "'>" + (ansVals[c] || "?") + "</span>";
      }

      var ctrlHtml = "";
      if (done) {
        var decA = parseInt(t.a, t.base), decB = parseInt(t.b, t.base), decR = t.op === "+" ? decA + decB : decA - decB;
        if (!customTask) solved[tIdx] = true;
        ctrlHtml = "<p class='cr-ok'>✓ Solved! <b>" + decR.toString(t.base).toUpperCase() + sub + "</b> — Decimal check: " + decA.toLocaleString("en-US") + " " + t.op + " " + decB.toLocaleString("en-US") + " = <b>" + decR.toLocaleString("en-US") + "</b></p>" +
          "<button type='button' class='btn sm ghost' id='cgReset'>Replay ↺</button>";
      } else if (mv.kind === "borrow") {
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><button type='button' class='btn sm' id='cgAct'>Borrow " + t.base + " → " + mv.eff + "</button>";
      } else if (mv.kind === "final") {
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><button type='button' class='btn sm' id='cgAct'>Write front digit 1</button>";
      } else {
        var opts = t.base === 2 ? [0, 1] : [mv.wr, (mv.wr + 1) % t.base, (mv.wr + 2) % t.base, (mv.wr + t.base - 1) % t.base].filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (x, y) { return x - y; });
        ctrlHtml = "<p class='cr-cg-msg'>" + mv.msg + "</p><div class='cr-cg-opts'>" + opts.map(function (o) {
          return "<button type='button' class='cr-cg-btn' data-o='" + o + "'>" + dStr(o) + "</button>";
        }).join("") + "</div><p class='cr-cg-err' id='cgErr'></p>";
      }

      stage.innerHTML = "<div class='al-grid' style='--cols:" + totalCols + "'>" +
        "<div class='al-line al-carries'>" + topRow + "</div><div class='al-line'>" + rowA + "</div>" +
        "<div class='al-line al-bar'>" + rowB + "</div><div class='al-line al-out'>" + rowR + "</div></div>" +
        "<div class='cr-cg-ctrl'>" + ctrlHtml + "</div>";

      var act = stage.querySelector("#cgAct");
      if (act) act.addEventListener("click", function () { step++; paint(); });
      var rst = stage.querySelector("#cgReset");
      if (rst) rst.addEventListener("click", function () { step = 0; paint(); });
      each(stage.querySelectorAll("[data-o]"), function (bt) {
        bt.addEventListener("click", function () {
          if (+bt.dataset.o === mv.wr) { step++; paint(); }
          else {
            bt.classList.add("bad");
            var err = stage.querySelector("#cgErr");
            if (err) err.textContent = "Try again — check the column math in base " + t.base + "!";
          }
        });
      });
      each(tabs.children, function (c, ci) {
        c.textContent = (solved[ci] ? "✓ " : "") + tasks[ci].label;
      });
    }

    own.addEventListener("submit", function (e) {
      e.preventDefault();
      var bs = +baseSel.value || 2, opV = opSel.value === "−" ? "−" : "+";
      var a = String(ia.value || "").toUpperCase().replace(/\s+/g, "");
      var bVal = String(ib.value || "").toUpperCase().replace(/\s+/g, "");
      var validRe = bs === 2 ? /^[01]{1,8}$/ : bs === 8 ? /^[0-7]{1,8}$/ : bs === 10 ? /^[0-9]{1,8}$/ : /^[0-9A-F]{1,8}$/;
      if (!validRe.test(a) || !validRe.test(bVal)) {
        ownErr.textContent = "Base " + bs + " uses only digits " + (bs === 16 ? "0–9 and A–F" : "0–" + (bs - 1)) + ".";
        return;
      }
      if (opV === "−" && parseInt(a, bs) < parseInt(bVal, bs)) {
        ownErr.textContent = "For subtraction, put the larger number first.";
        return;
      }
      ownErr.textContent = "";
      customTask = { base: bs, op: opV, a: a, b: bVal };
      step = 0;
      each(tabs.children, function (c) { c.setAttribute("aria-pressed", "false"); });
      paint();
    });

    tasks.forEach(function (t, i) {
      var bt = button("cl-tab", t.label);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        customTask = null; tIdx = i; step = 0; ownErr.textContent = "";
        syncInputs(t);
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    syncInputs(tasks[0]);
    paint();
    add(w, head, tabs, own, ownErr, stage);
    return w;
  };

  /* ---- 5. B.symmatch (5.2 §2 — flowchart shape ↔ pseudocode snap matcher) ---- */
  B.symmatch = function () {
    var pairs = [
      { id: 0, shape: "<svg viewBox='0 0 80 30'><rect x='6' y='4' width='68' height='22' rx='11'/></svg>", name: "Terminal", kw: "START · END" },
      { id: 1, shape: "<svg viewBox='0 0 80 30'><polygon points='14,4 74,4 66,26 6,26'/></svg>", name: "Parallelogram", kw: "INPUT · PRINT" },
      { id: 2, shape: "<svg viewBox='0 0 80 30'><rect x='8' y='4' width='64' height='22' rx='3'/></svg>", name: "Rectangle", kw: "SET I = 10 · C = A + B" },
      { id: 3, shape: "<svg viewBox='0 0 80 30'><polygon points='40,2 74,15 40,28 6,15'/></svg>", name: "Diamond", kw: "IF … THEN … ELSE" },
      { id: 4, shape: "<svg viewBox='0 0 80 30'><path d='M58 22 H22 V8 H56' fill='none'/><polygon points='54,4 62,8 54,12'/></svg>", name: "Loop arrow", kw: "WHILE … DO … END WHILE" },
      { id: 5, shape: "<svg viewBox='0 0 80 30'><circle cx='40' cy='15' r='11'/></svg>", name: "Connector", kw: "(no keyword — continues at A)" }
    ];
    var orderR = [3, 0, 4, 1, 5, 2];
    var w = h("div", "cr-box cr-sm rv"), selL = null, done = {}, msg = "Tap a flowchart symbol on the left, then its matching pseudocode on the right.";
    var head = h("div", "cr-head", "<div><span class='cr-k'>Matching</span><h4>Pair every symbol with its pseudocode</h4></div>");
    var grid = h("div", "cr-sm-grid"), fb = h("p", "cr-hint");

    function paint() {
      var nDone = Object.keys(done).length;
      var leftHtml = "<div class='cr-sm-col'>" + pairs.map(function (p) {
        return "<button type='button' class='cr-sm-btn" + (done[p.id] ? " ok" : selL === p.id ? " sel" : "") + "' data-l='" + p.id + "'" + (done[p.id] ? " disabled" : "") + ">" + p.shape + "<span>" + p.name + "</span></button>";
      }).join("") + "</div>";
      var rightHtml = "<div class='cr-sm-col'>" + orderR.map(function (id) {
        var p = pairs[id];
        return "<button type='button' class='cr-sm-btn cr-sm-kw" + (done[id] ? " ok" : "") + "' data-r='" + id + "'" + (done[id] ? " disabled" : "") + "><code>" + p.kw + "</code></button>";
      }).join("") + "</div>";
      grid.innerHTML = leftHtml + rightHtml;
      fb.innerHTML = nDone === pairs.length ? "<span class='cr-ok'>✓ All 6 symbols matched! Every shape maps cleanly to pseudocode.</span>" : msg;
      each(grid.querySelectorAll("[data-l]"), function (bt) {
        bt.addEventListener("click", function () { selL = +bt.dataset.l; msg = "Now tap the pseudocode for <b>" + pairs[selL].name + "</b>."; paint(); });
      });
      each(grid.querySelectorAll("[data-r]"), function (bt) {
        bt.addEventListener("click", function () {
          if (selL === null) { msg = "Pick a symbol on the left first!"; paint(); return; }
          if (+bt.dataset.r === selL) { done[selL] = true; msg = "<span class='cr-ok'>✓ Matched " + pairs[selL].name + " → " + pairs[selL].kw + "</span>"; selL = null; paint(); }
          else { bt.classList.add("bad"); msg = "Not that one — try matching <b>" + pairs[selL].name + "</b> again."; fb.innerHTML = msg; }
        });
      });
    }
    paint();
    add(w, head, grid, fb);
    return w;
  };

  /* ---- 6. B.formulalab (5.2 §3 — live visual sequence machines for Problems 1–3) ---- */
  B.formulalab = function () {
    var w = h("div", "cr-box cr-fl rv"), tab = 0;
    var rVal = 5, fVal = 98.6, intBug = false, aVal = 7, bVal = 5;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problems 1–3 · Sequence</span><h4>Drag the inputs &amp; test the edge cases</h4></div>");
    var tabs = h("div", "cl-tabs"), stage = h("div", "cr-stage");

    /* Each tab is built once (build), and a drag or a keystroke only updates the readouts (update): rebuilding the
       slider while it is being dragged stopped the drag after one step, and rebuilding a number box lost the typing. */
    var built = -1, q = function (sel) { return stage.querySelector(sel); };
    function build() {
      built = tab;
      if (tab === 0) {
        stage.innerHTML = "<div class='cr-fl-split'>" +
          "<div class='cr-fl-vis'><svg viewBox='0 0 160 160' class='cr-fl-svg'><circle cx='80' cy='80' r='12' class='cr-circ'/>" +
            "<line x1='80' y1='80' x2='92' y2='80' class='cr-rad'/><text x='80' y='152' class='cr-svg-lbl'></text></svg></div>" +
          "<div class='cr-fl-ctl'><label class='cr-rng'>Radius <b class='fl-lbl'></b><input type='range' id='flR' min='-2' max='10' step='1'></label>" +
            "<div class='cr-chips'><button type='button' class='cl-chip' data-rv='1'>r = 1</button><button type='button' class='cl-chip' data-rv='5'>r = 5</button><button type='button' class='cl-chip' data-rv='10'>r = 10</button><button type='button' class='cl-chip' data-rv='-2'>r = −2 (test error)</button></div>" +
            "<div class='cr-code-mini'><code>START → INPUT r → AREA = 3.14 * r * r → PRINT AREA → END</code></div>" +
            "<div class='fl-res'></div></div></div>";
        q("#flR").addEventListener("input", function (e) { rVal = +e.target.value; update(); });
        each(stage.querySelectorAll("[data-rv]"), function (bt) { bt.addEventListener("click", function () { rVal = +bt.dataset.rv; update(); }); });
      } else if (tab === 1) {
        stage.innerHTML = "<div class='cr-fl-split'>" +
          "<div class='cr-fl-vis'><svg viewBox='0 0 110 160' class='cr-fl-svg'><rect x='45' y='14' width='20' height='104' rx='10' class='cr-th-tube'/>" +
            "<rect x='49' y='100' width='12' height='16' rx='6' class='cr-th-fill fl-col'/><circle cx='55' cy='124' r='16' class='cr-th-fill fl-bulb'/>" +
            "<text x='55' y='154' class='cr-svg-lbl'></text></svg></div>" +
          "<div class='cr-fl-ctl'><label class='cr-rng'>Fahrenheit <b class='fl-lbl'></b><input type='range' id='flF' min='-40' max='212' step='0.2'></label>" +
            "<div class='cr-chips'><button type='button' class='cl-chip' data-fv='212'>212 °F (boils)</button><button type='button' class='cl-chip' data-fv='98.6'>98.6 °F (body)</button><button type='button' class='cl-chip' data-fv='32'>32 °F (freezes)</button><button type='button' class='cl-chip' data-fv='-40'>−40 °F (same!)</button></div>" +
            "<label class='cr-bug-tog'><input type='checkbox' id='flBug'><span>Simulate integer-division bug (<code>5 / 9 = 0</code>)</span></label>" +
            "<div class='fl-res'></div></div></div>";
        q("#flF").addEventListener("input", function (e) { fVal = Math.round(+e.target.value * 10) / 10; update(); });
        each(stage.querySelectorAll("[data-fv]"), function (bt) { bt.addEventListener("click", function () { fVal = +bt.dataset.fv; update(); }); });
        q("#flBug").addEventListener("change", function (e) { intBug = e.target.checked; update(); });
      } else {
        stage.innerHTML = "<div class='cr-fl-sum'>" +
          "<div class='cr-fl-pair'><label>A <input type='number' step='0.5' id='flA'></label><span>+</span><label>B <input type='number' step='0.5' id='flB'></label></div>" +
          "<div class='cr-chips'><button type='button' class='cl-chip' data-ab='7,5'>7, 5</button><button type='button' class='cl-chip' data-ab='-3,10'>−3, 10 (negative)</button><button type='button' class='cl-chip' data-ab='2.5,4.5'>2.5, 4.5 (decimal)</button><button type='button' class='cl-chip' data-ab='8,0'>8, 0 (zero guard!)</button></div>" +
          "<div class='fl-res'></div></div>";
        q("#flA").addEventListener("input", function (e) { aVal = +e.target.value || 0; update(); });
        q("#flB").addEventListener("input", function (e) { bVal = +e.target.value || 0; update(); });
        each(stage.querySelectorAll("[data-ab]"), function (bt) {
          bt.addEventListener("click", function () { var p = bt.dataset.ab.split(","); aVal = +p[0]; bVal = +p[1]; update(); });
        });
      }
    }
    /* a control is set from the value only when the reader is not using it (a chip was pressed) */
    function setCtl(el, v) { if (el && document.activeElement !== el && String(el.value) !== String(v)) el.value = v; }
    function update() {
      if (built !== tab) build();
      if (tab === 0) {
        var neg = rVal < 0, area = Math.round(3.14 * rVal * rVal * 100) / 100, circ = Math.round(2 * 3.14 * rVal * 100) / 100;
        var radPx = neg ? 8 : Math.max(12, Math.min(68, 12 + rVal * 5.6));
        var c = q(".cr-circ"); c.setAttribute("r", radPx); c.classList.toggle("err", neg);
        q(".cr-rad").setAttribute("x2", 80 + radPx);
        q(".cr-svg-lbl").textContent = "r = " + rVal + " cm";
        q(".fl-lbl").textContent = "r = " + rVal;
        setCtl(q("#flR"), rVal);
        q(".fl-res").innerHTML = neg ? "<p class='cr-bad-box'><b>IF r &lt; 0 THEN PRINT \"Error\"</b> — A negative radius makes no sense! Guarding it prevents a misleading area.</p>"
          : "<div class='cr-fl-out'><span>AREA = 3.14 × " + rVal + " × " + rVal + " = <b>" + area + " cm²</b></span><small>Extend: Circumference C = 2 × 3.14 × r = " + circ + " cm</small></div>";
      } else if (tab === 1) {
        var cVal = intBug ? 0 : Math.round(((5 / 9) * (fVal - 32)) * 100) / 100;
        var pct = Math.max(4, Math.min(100, ((fVal + 40) / 252) * 100)), hMerc = Math.round(pct * 0.96);
        var col = q(".fl-col"); col.setAttribute("y", 116 - hMerc); col.setAttribute("height", hMerc);
        col.classList.toggle("bug", intBug); q(".fl-bulb").classList.toggle("bug", intBug);
        q(".cr-svg-lbl").textContent = cVal + " °C";
        q(".fl-lbl").textContent = "F = " + fVal + " °F";
        setCtl(q("#flF"), fVal);
        q("#flBug").checked = intBug;
        q(".fl-res").innerHTML = intBug ? "<p class='cr-bad-box'><b>Bug active!</b> <code>5 / 9</code> truncates to <b>0</b>, so <code>0 × (" + fVal + " − 32) = 0 °C</code> for EVERY input! Fix: write <code>5.0 / 9</code> or <code>(F − 32) × 5 / 9</code>.</p>"
          : "<div class='cr-fl-out'><span>C = 5/9 × (" + fVal + " − 32) = <b>" + cVal + " °C</b></span><small>" + (fVal === -40 ? "−40 is the exact same temperature in both scales!" : "Reverse algorithm: F = 9 / 5 × C + 32") + "</small></div>";
      } else {
        var sum = Math.round((aVal + bVal) * 100) / 100, avg = Math.round(((aVal + bVal) / 2) * 100) / 100;
        var zero = bVal === 0, quot = zero ? "Blocked (B = 0)" : String(Math.round((aVal / bVal) * 100) / 100);
        setCtl(q("#flA"), aVal); setCtl(q("#flB"), bVal);
        q(".fl-res").innerHTML = "<div class='cr-read4 cr-read3'>" +
            "<div class='cr-stat hi'><span>Sum (C = A + B)</span><b>" + sum + "</b></div>" +
            "<div class='cr-stat'><span>Average (AV)</span><b>" + avg + "</b></div>" +
            "<div class='cr-stat" + (zero ? " bad" : "") + "'><span>Quotient (A / B)</span><b>" + quot + "</b></div>" +
          "</div>" +
          (zero ? "<p class='cr-bad-box'><b>Selection needed!</b> Dividing by 0 crashes — add <code>IF B = 0 THEN PRINT \"Cannot divide\"</code>.</p>" : "<p class='cr-hint'>Good test data covers positive, negative, zero and decimal values.</p>");
      }
    }
    var paint = update;

    ["1. Circle area", "2. °F → °C thermometer", "3. Sum & zero guard"].forEach(function (lbl, i) {
      var bt = button("cl-tab", lbl);
      bt.setAttribute("aria-pressed", String(i === 0));
      bt.addEventListener("click", function () {
        tab = i;
        each(tabs.children, function (c, ci) { c.setAttribute("aria-pressed", String(ci === i)); });
        paint();
      });
      add(tabs, bt);
    });
    paint();
    add(w, head, tabs, stage);
    return w;
  };

  /* ---- 7. B.branchgate (5.2 §4 — interactive selection diamond chute for Problem 4) ---- */
  B.branchgate = function () {
    var w = h("div", "cr-box cr-bg rv"), a = 8, bVal = 3, fixTie = false;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 4 · Selection</span><h4>Drop two numbers into the diamond — only ONE branch runs</h4></div>");
    var stage = h("div", "cr-stage");

    function paint() {
      var tie = a === bVal, gt = a > bVal;
      var branch = (tie && fixTie) ? "eq" : (gt ? "true" : "false");
      var out = branch === "eq" ? "\"Equal\" (A = B = " + a + ")" : branch === "true" ? ("PRINT A → " + a) : ("PRINT B → " + bVal);
      /* the two number boxes and the chips are built once: rebuilding a box while typing lost the typing */
      if (!stage.querySelector("#bgA")) {
        stage.innerHTML = "<div class='cr-fl-pair'><label>A <input type='number' id='bgA'></label><span class='cr-vs'>vs</span><label>B <input type='number' id='bgB'></label></div>" +
          "<div class='cr-chips'><button type='button' class='cl-chip' data-ab='8,3'>8, 3 (True)</button><button type='button' class='cl-chip' data-ab='2,9'>2, 9 (False)</button><button type='button' class='cl-chip' data-ab='4,4'>4, 4 (Boundary tie!)</button></div>" +
          "<div class='bg-res'></div>" +
          "<label class='cr-bug-tog bg-tog' hidden><input type='checkbox' id='bgFix'><span>Improve it: add <code>IF A = B THEN PRINT \"Equal\"</code></span></label><div class='bg-msg'></div>";
        stage.querySelector("#bgFix").addEventListener("change", function (e) { fixTie = e.target.checked; paint(); });
        stage.querySelector("#bgA").addEventListener("input", function (e) { a = +e.target.value || 0; paint(); });
        stage.querySelector("#bgB").addEventListener("input", function (e) { bVal = +e.target.value || 0; paint(); });
        each(stage.querySelectorAll("[data-ab]"), function (bt) {
          bt.addEventListener("click", function () { var p = bt.dataset.ab.split(","); a = +p[0]; bVal = +p[1]; paint(); });
        });
      }
      [["#bgA", a], ["#bgB", bVal]].forEach(function (x) { var el = stage.querySelector(x[0]); if (document.activeElement !== el && String(el.value) !== String(x[1])) el.value = x[1]; });
      stage.querySelector(".bg-res").innerHTML = "<div class='cr-gate-diag'>" +
          "<div class='cr-dia'><span>" + a + " &gt; " + bVal + " ?</span><b>" + (gt ? "True" : "False") + "</b></div>" +
          "<div class='cr-chutes'>" +
            "<div class='cr-chute" + (branch === "true" ? " live ok" : " dim") + "'><small>True branch</small><b>PRINT A (" + a + ")</b></div>" +
            "<div class='cr-chute" + (branch === "false" ? " live" : " dim") + "'><small>False (ELSE) branch</small><b>PRINT B (" + bVal + ")</b></div>" +
          "</div>" +
          "<div class='cr-end-pill'>Both branches rejoin at END · Output: <b>" + out + "</b></div>" +
        "</div>";
      stage.querySelector(".bg-tog").hidden = !tie;
      stage.querySelector("#bgFix").checked = fixTie;
      stage.querySelector(".bg-msg").innerHTML = (tie ? (!fixTie ? "<p class='cr-bad-box'><b>Boundary spotted!</b> For 4 and 4, <code>4 &gt; 4</code> is False so it prints B = 4 even though neither number is greater. Toggle the fix above!</p>"
            : "<p class='cr-ok'>✓ Boundary handled! Equal values now print <b>\"Equal\"</b> cleanly.</p>") : "<p class='cr-hint'>Say: <i>If A is greater than B, the algorithm prints A; otherwise, it prints B.</i></p>");
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 8. B.loopmeter (5.2 §5 — live loop odometer + boundary switch + symbol check for Problem 5) ---- */
  B.loopmeter = function () {
    var w = h("div", "cr-box cr-lm rv"), limit = 98, curI = 10, pass = 0, outList = [], timer = null, symPick = null;
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 5 · Iteration</span><h4>Watch <code>I</code> step by 2 from 10 until the condition stops it</h4></div>");
    var stage = h("div", "cr-stage");

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function stepOnce() {
      if (curI > limit) { stop(); return; }
      pass++;
      outList.push(curI);
      curI += 2;
      paint();
      if (curI > limit) stop();
    }
    function paint() {
      var total = (limit - 10) / 2 + 1, stopped = curI > limit;
      var shown = outList.length > 10 ? outList.slice(0, 4).concat(["…"], outList.slice(-4)) : outList;
      stage.innerHTML = "<div class='cr-lm-top'>" +
        "<div class='cr-lm-dial'><span>Current I</span><b>" + curI + "</b><small>" + (stopped ? curI + " &lt;= " + limit + " → No (STOP)" : curI + " &lt;= " + limit + " → Yes (repeat)") + "</small></div>" +
        "<div class='cr-lm-dial'><span>Passes</span><b>" + pass + " / " + total + "</b><small>(" + limit + " − 10) ÷ 2 + 1 = " + total + "</small></div>" +
        "</div>" +
        "<div class='cr-lm-strip'>" + (shown.length ? shown.map(function (v) { return "<span>" + v + "</span>"; }).join("") : "<small class='cr-hint'>Press Step or Run to start printing even numbers…</small>") + "</div>" +
        "<div class='cr-lm-acts'>" +
          "<button type='button' class='btn sm' id='lmStep'" + (stopped ? " disabled" : "") + ">Step +1 pass</button>" +
          "<button type='button' class='btn sm ghost' id='lmRun'" + (stopped ? " disabled" : "") + ">" + (timer ? "Pause" : "Run fast ▶") + "</button>" +
          "<button type='button' class='btn sm ghost' id='lmJump'" + (stopped ? " disabled" : "") + ">Jump to pass " + total + "</button>" +
          "<button type='button' class='btn sm ghost' id='lmReset'>Reset ↺</button>" +
        "</div>" +
        "<label class='cr-bug-tog'><input type='checkbox' id='lmBound'" + (limit === 100 ? " checked" : "") + "><span>Boundary check: include 100? (<code>I &lt;= 100</code> → 46 passes instead of 45)</span></label>" +
        "<div class='cr-sym-mini'><span><b>Symbol check:</b> Which shape holds <code>I = I + 2</code>?</span>" +
          "<button type='button' class='cl-chip" + (symPick === "rect" ? " ok" : "") + "' data-sp='rect'>Rectangle (Process)</button>" +
          "<button type='button' class='cl-chip" + (symPick === "io" ? " bad" : "") + "' data-sp='io'>Parallelogram (I/O)</button>" +
          (symPick ? "<small class='" + (symPick === "rect" ? "cr-ok" : "cr-err-t") + "'>" + (symPick === "rect" ? "✓ Correct! Updating I is a process, not input/output." : "✗ Parallelogram is only for READ/WRITE. I = I + 2 is a process rectangle!") + "</small>" : "") +
        "</div>";

      stage.querySelector("#lmStep").addEventListener("click", function () { stop(); stepOnce(); });
      stage.querySelector("#lmRun").addEventListener("click", function () {
        if (timer) { stop(); paint(); return; }
        timer = setInterval(stepOnce, 120);
        paint();
      });
      stage.querySelector("#lmJump").addEventListener("click", function () {
        stop(); outList = []; pass = 0;
        for (var v = 10; v <= limit; v += 2) { outList.push(v); pass++; }
        curI = limit + 2;
        paint();
      });
      stage.querySelector("#lmReset").addEventListener("click", function () { stop(); curI = 10; pass = 0; outList = []; paint(); });
      stage.querySelector("#lmBound").addEventListener("change", function (e) { stop(); limit = e.target.checked ? 100 : 98; curI = 10; pass = 0; outList = []; paint(); });
      each(stage.querySelectorAll("[data-sp]"), function (bt) { bt.addEventListener("click", function () { symPick = bt.dataset.sp; paint(); }); });
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 9. B.oddgrid (5.2 §6 — geometric k² L-layer square builder for Problem 6) ---- */
  B.oddgrid = function () {
    var w = h("div", "cr-box cr-og rv"), k = 1, maxK = 6;
    var colors = ["#1f5fd1", "#1a7f5a", "#d97706", "#7c5ce0", "#dc2626", "#0891b2"];
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 6 · Sum of odd numbers</span><h4>Why the sum of the first <i>k</i> odd numbers is always <b>k²</b></h4></div>");
    var stage = h("div", "cr-stage");

    function paint() {
      var cells = "";
      for (var r = 0; r < k; r++) {
        for (var c = 0; c < k; c++) {
          var layer = Math.max(r, c);
          cells += "<span class='cr-og-cell" + (layer === k - 1 ? " newest" : "") + "' style='background:" + colors[layer % colors.length] + "'>" + (2 * layer + 1) + "</span>";
        }
      }
      var odds = [];
      for (var i = 0; i < k; i++) odds.push(2 * i + 1);
      stage.innerHTML = "<div class='cr-og-wrap'>" +
        "<div class='cr-og-grid' style='--k:" + k + "'>" + cells + "</div>" +
        "<div class='cr-og-info'>" +
          "<p class='cr-og-eq'>" + odds.join(" + ") + " = <b>" + (k * k) + "</b> = " + k + "²</p>" +
          "<p class='cr-hint'>Count <b>W = " + k + "</b> odd numbers · Running total <b>S = " + (k * k) + "</b>. Each new odd number wraps cleanly around the previous square as one new L-shaped layer!</p>" +
          "<div class='cr-lm-acts'>" +
            "<button type='button' class='btn sm' id='ogAdd'" + (k >= maxK ? " disabled" : "") + ">+ Add next odd (" + (2 * k + 1) + ")</button>" +
            "<button type='button' class='btn sm ghost' id='ogReset'>Reset to 1 ↺</button>" +
          "</div></div></div>";
      stage.querySelector("#ogAdd").addEventListener("click", function () { if (k < maxK) { k++; paint(); } });
      stage.querySelector("#ogReset").addEventListener("click", function () { k = 1; paint(); });
    }
    paint();
    add(w, head, stage);
    return w;
  };

  /* ---- 10. B.tracefill (5.2 §7 — hands-on fill-the-blank trace table for Problem 7) ---- */
  B.tracefill = function () {
    var blanks = [
      { row: 0, col: "Sum", ans: 70, opts: [70, 85, 0] },
      { row: 1, col: "Sum", ans: 155, opts: [140, 155, 165] },
      { row: 2, col: "Sum", ans: 245, opts: [235, 245, 255] },
      { row: 3, col: "Av", ans: 81.67, opts: [78.33, 81.67, 85] }
    ];
    var w = h("div", "cr-box cr-tf rv"), cur = 0, mode = "while25";
    var head = h("div", "cr-head", "<div><span class='cr-k'>Problem 7 · Trace table</span><h4>Test small with 3 scores (70, 85, 90) before scaling to 25</h4></div>");
    var stage = h("div", "cr-stage");

    var CODES = {
      while25: "START\nSET Sum = 0 · SET C = 0\nWHILE C < 25 DO\n  INPUT S · Sum = Sum + S · C = C + 1\nEND WHILE\nAv = Sum / 25 · PRINT Av · END",
      whileN: "START\nINPUT N\nSET Sum = 0 · SET C = 0\nWHILE C < N DO\n  INPUT S · Sum = Sum + S · C = C + 1\nEND WHILE\nAv = Sum / N · PRINT Av · END",
      forLoop: "START\nSET Sum = 0\nFOR C = 1 TO 25\n  INPUT S\n  Sum = Sum + S\nEND FOR\nAv = Sum / 25 · PRINT Av · END"
    };

    function cell(i, val) {
      if (cur > i) return "<b class='cr-ok'>" + val + " ✓</b>";
      if (cur === i) return "<span class='cr-tf-cur'>?</span>";
      return "—";
    }

    function paint() {
      var done = cur >= blanks.length, bNow = blanks[cur];
      stage.innerHTML = "<div class='table-wrap'><table class='tl-tbl'><thead><tr><th>S (input)</th><th>Sum = Sum + S</th><th>C = C + 1</th><th>C = 3 ?</th></tr></thead><tbody>" +
        "<tr class='" + (cur === 0 ? "now" : "") + "'><td>70</td><td>" + cell(0, 70) + "</td><td>1</td><td>No (repeat)</td></tr>" +
        "<tr class='" + (cur === 1 ? "now" : "") + "'><td>85</td><td>" + cell(1, 155) + "</td><td>2</td><td>No (repeat)</td></tr>" +
        "<tr class='" + (cur === 2 ? "now" : "") + "'><td>90</td><td>" + cell(2, 245) + "</td><td>3</td><td>Yes (exit)</td></tr>" +
        "<tr class='" + (cur === 3 ? "now" : "") + "'><td></td><td>Av = 245 / 3</td><td></td><td>PRINT " + cell(3, "81.67") + "</td></tr>" +
        "</tbody></table></div>" +
        "<div class='cr-cg-ctrl'>" +
          (done ? "<p class='cr-ok'>✓ Trace complete! Average = <b>81.67</b>. Now compare how to scale or rewrite the loop:</p>" +
            "<div class='cl-tabs' style='justify-content:center;margin:8px 0'>" +
              "<button type='button' class='cl-tab' data-m='while25' aria-pressed='" + (mode === "while25") + "'>Original (25 scores)</button>" +
              "<button type='button' class='cl-tab' data-m='whileN' aria-pressed='" + (mode === "whileN") + "'>Generalised (N scores)</button>" +
              "<button type='button' class='cl-tab' data-m='forLoop' aria-pressed='" + (mode === "forLoop") + "'>FOR loop</button>" +
            "</div><pre class='cr-pre'>" + esc(CODES[mode]) + "</pre>"
            : "<p class='cr-cg-msg'>Step " + (cur + 1) + " of 4 — choose the value for <b>" + bNow.col + "</b>:</p>" +
              "<div class='cr-cg-opts'>" + bNow.opts.map(function (o) { return "<button type='button' class='cr-cg-btn' data-v='" + o + "'>" + o + "</button>"; }).join("") + "</div><p class='cr-cg-err' id='tfErr'></p>") +
        "</div>";

      each(stage.querySelectorAll("[data-v]"), function (bt) {
        bt.addEventListener("click", function () {
          if (+bt.dataset.v === bNow.ans) { cur++; paint(); }
          else { bt.classList.add("bad"); var e = stage.querySelector("#tfErr"); if (e) e.textContent = "Check the addition or division and try again!"; }
        });
      });
      each(stage.querySelectorAll("[data-m]"), function (bt) {
        bt.addEventListener("click", function () { mode = bt.dataset.m; paint(); });
      });
    }
    paint();
    add(w, head, stage);
    return w;
  };
