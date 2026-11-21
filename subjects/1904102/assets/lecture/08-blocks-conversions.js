  /* ------------------------------------------------------------------ the conversion lab (4.2)
     Four conversions, animated one step at a time, each step said in the lecture's own language:
       b2d  binary → decimal: the place values, the positions with a 1, their sum, the check
       d2b  decimal → binary: divide by 2 until the quotient is 0, then read the remainders from bottom to top
       b2h  binary → hex: groups of four bits from the right, leading zeros, one hex digit per group
       h2b  hex → binary: each hex digit becomes four bits
     The reader picks a method, then an example or a number of their own. Fields: modes (which tabs, in order) and
     examples ({ b2d: ["10110"], d2b: [45], b2h: ["101101"], h2b: ["3A"] }; the first of each is shown first).
     Built from parts that appear at a step (data-at), light up at one (data-hi) or stay lit from one (data-on); with
     less motion the parts simply appear. */
  var CL_NAMES = { b2d: "Binary → decimal", d2b: "Decimal → binary", b2h: "Binary → hex", h2b: "Hex → binary" };
  var CL_ASK = { b2d: "A binary number (up to 8 bits)", d2b: "A decimal number from 1 to 255", b2h: "A binary number (up to 12 bits)", h2b: "A hex number (1 to 3 digits)" };
  var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  /* a number in words, as the lecture says them (forty-five, one hundred and twenty-eight) */
  function inWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
    return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + inWords(n % 100) : "");
  }
  /* "the sixteens, fours and twos": place values as position names */
  function placeNames(list) {
    var names = list.map(function (v) { var w = inWords(v); return /x$/.test(w) ? w + "es" : w + "s"; });
    return names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
  }
  function clList(parts, joiner) { return parts.length > 1 ? parts.slice(0, -1).join(", ") + " " + joiner + " " + parts[parts.length - 1] : parts[0]; }
  var HEXD = "0123456789ABCDEF";
  function nib(v) { return ("0000" + v.toString(2)).slice(-4); }

  /* each method: read(text) → a value or null; plan(value) → { html of the stage, steps: [sentence, …] } */
  var CL = {
    b2d: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,8}$/.test(t) ? t : null; },
      plan: function (bits) {
        var n = bits.length, val = parseInt(bits, 2), ones = [], cols = "";
        bits.split("").forEach(function (bit, i) {
          var pv = Math.pow(2, n - 1 - i);
          if (bit === "1") ones.push(pv);
          cols += "<div class='cl-col" + (bit === "1" ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + (n - 1 - i) + "'>" + pv + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (bit === "1" ? " data-on='2'" : "") + ">" + bit + "</span>" + (bit === "1" ? "<span class='cl-drop' data-at='3'>+" + pv + "</span>" : "<span class='cl-drop cl-nil'></span>") + "</div>";
        });
        var next = Math.pow(2, n), sum = ones.length > 1 ? ones.join(" + ") + " = " : "";
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + sum + "<b>" + val + "</b></p>" +
            "<p class='cl-check' data-at='4'>Check: " + val + " is smaller than the next place value, " + next + ". ✓</p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            "First, write the place values above the bits, from right to left: " + clList(bits.split("").map(function (_, i) { return Math.pow(2, i); }), "and") + ".",
            ones.length ? "Next, find the positions with a 1: the " + placeNames(ones) + "." : "There are no positions with a 1.",
            ones.length > 1 ? "Then add their place values: " + ones.join(" plus ") + " equals <b>" + val + "</b>." :
              ones.length ? "There is only one, so the value is its place value: <b>" + val + "</b>." : "So the value is <b>0</b>.",
            "Finally, check: " + val + " is smaller than the next place value, " + next + ". " +
              (ones.length ? "<i>Say:</i> There " + (ones.length > 1 ? "are ones" : "is a one") + " in the " + placeNames(ones) + " position" + (ones.length > 1 ? "s" : "") +
              ", so the value is " + ones.map(inWords).join(" plus ") + (ones.length > 1 ? ", which equals " + inWords(val) : "") + "." : "")
          ]
        };
      }
    },
    d2b: {
      read: function (t) { t = t.replace(/[\s,]/g, ""); if (!/^\d{1,3}$/.test(t)) return null; var v = +t; return v >= 1 && v <= 255 ? v : null; },
      plan: function (v) {
        var rows = "", rem = [], q = v, steps = ["Divide " + v + " by 2 repeatedly, until the quotient is 0. Write each remainder."], k = 1;
        while (q > 0) {
          var nq = Math.floor(q / 2), r = q % 2;
          rem.push(r);
          rows += "<div class='cl-lad' data-at='" + k + "' data-hi='" + k + "'><span class='cl-div'>" + q + " ÷ 2</span><span class='cl-q'>" + nq + "</span><span class='cl-r'>" + r + "</span></div>";
          steps.push(q + " divided by 2 is " + nq + ", remainder " + r + "." + (nq === 0 ? " The quotient is 0, so stop." : ""));
          q = nq; k++;
        }
        var bin = rem.slice().reverse().join(""), parts = [];
        bin.split("").forEach(function (bit, i) { if (bit === "1") parts.push(Math.pow(2, bin.length - 1 - i)); });
        var out = bin.split("").map(function (bit, i) { return "<span class='cl-bit' style='--i:" + i + "'>" + bit + "</span>"; }).join("");
        steps.push("Read the remainders <b>from bottom to top</b>: <b>" + bin + "</b>.");
        steps.push("To check the answer, convert it back to decimal: " + parts.join(" + ") + " = " + v + ". ✓");
        return {
          html: "<div class='cl-ladder'><div class='cl-lad cl-head'><span>Calculation</span><span>Quotient</span><span>Remainder</span></div>" + rows +
            "<span class='cl-up' data-at='" + k + "' aria-hidden='true'></span></div>" +
            "<div class='cl-row cl-out' data-at='" + k + "'>" + out + "</div>" +
            "<p class='cl-check' data-at='" + (k + 1) + "'>Check: " + parts.join(" + ") + " = " + v + " ✓</p>",
          steps: steps
        };
      }
    },
    b2h: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,12}$/.test(t) ? t : null; },
      plan: function (bits) {
        var pad = (4 - bits.length % 4) % 4, full = "0000".slice(0, pad) + bits, groups = full.match(/.{4}/g), hx = "", nibs = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2), cells = "";
          g.split("").forEach(function (bit, i) {
            var lead = gi === 0 && i < pad;
            cells += "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'" + (lead ? " data-at='2'" : "") + ">" + bit + "<small data-at='3'>" + [8, 4, 2, 1][i] + "</small></span>";
          });
          hx += HEXD[v];
          nibs += "<div class='cl-nib'><div class='cl-nibbits'>" + cells + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + HEXD[v] + "<small>" + v + "</small></span></div>";
        });
        var dec = parseInt(bits, 2);
        return {
          html: "<div class='cl-row cl-nibs' data-split='1'>" + nibs + "</div><p class='cl-eq' data-at='4'><b>" + hx + "</b> <span>(= " + dec + ")</span></p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            "Split the bits into <b>groups of four</b>, starting from the <b>right</b>.",
            pad ? "Add leading zeros: " + bits + " → <b>" + groups.join(" ") + "</b>." : "No leading zeros are needed: every group already has four bits.",
            "Convert each group: " + groups.map(function (g) { return g + " = " + HEXD[parseInt(g, 2)]; }).join(", ") + ".",
            "Answer: <b>" + hx + "</b> (= " + dec + "). One hex digit is four bits (one nibble), because 16 = 2⁴."
          ]
        };
      }
    },
    h2b: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/\s/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var digits = hx.split(""), cols = "", steps = ["Replace <b>each</b> hex digit with <b>four bits</b>."];
        digits.forEach(function (d, i) {
          var v = HEXD.indexOf(d), b4 = nib(v), parts = [];
          [8, 4, 2, 1].forEach(function (w, j) { if (b4[j] === "1") parts.push(w); });
          cols += "<div class='cl-nib' data-hi='" + (i + 1) + "'><span class='cl-hex'>" + d + "<small>" + v + "</small></span><span class='cl-arrow' data-at='" + (i + 1) + "'>↓</span>" +
            "<div class='cl-nibbits' data-at='" + (i + 1) + "'>" + b4.split("").map(function (bit, j) { return "<span class='cl-bit' style='--i:" + j + "'>" + bit + "<small>" + [8, 4, 2, 1][j] + "</small></span>"; }).join("") + "</div></div>";
          steps.push(d + (v > 9 ? " is " + v : "") + " = <b>" + b4 + "</b>" + (parts.length ? " (" + parts.join(" + ") + ")" : "") + ".");
        });
        var all = digits.map(function (d) { return nib(HEXD.indexOf(d)); }).join(" "), dec = parseInt(hx, 16);
        steps.push("Answer: <b>" + all + "</b> (= " + dec + ").");
        return { html: "<div class='cl-row cl-nibs'>" + cols + "</div><p class='cl-eq' data-at='" + (digits.length + 1) + "'><b>" + all + "</b> <span>(= " + dec + ")</span></p>", steps: steps };
      }
    }
  };

  B.convlab = function (b) {
    var modes = (b.modes || ["b2d", "d2b", "b2h", "h2b"]).filter(function (m) { return CL[m]; }), ex = b.examples || {};
    var w = h("div", "cl rv"), mode = modes[0], player = null, k = 0;
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Conversion lab");
    var tabs = h("div", "cl-tabs"), tabBtns = {};
    modes.forEach(function (m) {
      var t = button("cl-tab", CL_NAMES[m]); t.setAttribute("aria-pressed", "false");
      t.addEventListener("click", function () { choose(m); });
      tabBtns[m] = t; add(tabs, t);
    });
    var form = h("form", "cl-form"), inp = h("input", "cl-in"), lab = h("label", "cl-lab"), chips = h("div", "cl-ex"), go = button("btn sm", "Show the steps");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "characters");
    go.type = "submit"; lab.appendChild(document.createTextNode(""));
    add(form, lab, inp, go);
    var err = h("p", "cl-err"); err.setAttribute("role", "alert");
    var stage = h("div", "cl-stage"), say = h("p", "cl-say"), ctl = h("div", "cl-ctl");
    say.setAttribute("aria-live", "polite");
    add(w, tabs, form, chips, err, stage, say, ctl);

    function show(i) {
      k = i;
      each(stage.querySelectorAll("[data-at]"), function (e) { e.classList.toggle("in", +e.dataset.at <= i); });
      each(stage.querySelectorAll("[data-hi]"), function (e) { e.classList.toggle("now", +e.dataset.hi === i); });
      each(stage.querySelectorAll("[data-on]"), function (e) { e.classList.toggle("on", i >= +e.dataset.on); });
      each(stage.querySelectorAll("[data-split]"), function (e) { e.classList.toggle("split", i >= 1); });
      say.innerHTML = "<span class='cl-n'>" + (i + 1) + "</span><span>" + current.steps[i] + "</span>";
    }
    var current = null;
    function load(value) {
      current = CL[mode].plan(value);
      stage.className = "cl-stage cl-" + mode;
      stage.innerHTML = current.html;
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2400, function (i) { return current.steps[i]; });
      add(ctl, player.rail, player.nav);
      k = -1;
      player.go(0);
    }
    function choose(m) {
      mode = m;
      modes.forEach(function (x) { tabBtns[x].setAttribute("aria-pressed", String(x === m)); });
      lab.firstChild.nodeValue = CL_ASK[m];
      var list = (ex[m] || []).map(String);
      chips.innerHTML = list.length ? "<span>Examples:</span>" : "";
      list.forEach(function (v) {
        var c = button("cl-chip", esc(v));
        c.addEventListener("click", function () { inp.value = v; submit(); });
        add(chips, c);
      });
      err.textContent = "";
      inp.value = list[0] || "";
      if (inp.value) load(CL[m].read(inp.value));
    }
    function submit() {
      var v = CL[mode].read(inp.value || "");
      if (v === null) { err.textContent = "That is not " + CL_ASK[mode].charAt(0).toLowerCase() + CL_ASK[mode].slice(1) + "."; return; }
      err.textContent = "";
      load(v);
      if (!reduce && player) player.play(true); /* play it through, said aloud: the reader asked for it */
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    choose(mode);
    /* the first time it comes into view, the first example plays through, said aloud once the page may make sound */
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

