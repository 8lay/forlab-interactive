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
  var CL_NAMES = {
    b2d: "Binary → decimal", d2b: "Decimal → binary", b2h: "Binary → hex", h2b: "Hex → binary",
    b2o: "Binary → octal", o2b: "Octal → binary", o2d: "Octal → decimal", o2h: "Octal → hex",
    h2d: "Hex → decimal", h2o: "Hex → octal"
  };
  var CL_ASK = {
    b2d: "A binary number (up to 8 bits)", d2b: "A decimal number from 1 to 255",
    b2h: "A binary number (up to 12 bits)", h2b: "A hex number (1 to 3 digits)",
    b2o: "A binary number (up to 12 bits)", o2b: "An octal number (1 to 4 digits, 0–7)",
    o2d: "An octal number (1 to 4 digits, 0–7)", o2h: "An octal number (1 to 4 digits, 0–7)",
    h2d: "A hex number (1 to 3 digits, 0–F)", h2o: "A hex number (1 to 3 digits, 0–F)"
  };
  var CL_METHOD = {
    b2d: "Method: <b>add the place values</b> (powers of 2) of the bits that are <b>1</b>.",
    o2b: "Method: replace <b>each octal digit</b> with <b>3 bits</b>; keep the inner zeros, drop only the leading zeros.",
    h2b: "Method: replace <b>each hex digit</b> with <b>4 bits</b> (A = 1010 … F = 1111); drop only the leading zeros."
  };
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
  var SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function supNum(n) { return String(n).split("").map(function (c) { return SUPD[+c] || c; }).join(""); }
  function nib(v) { return ("0000" + v.toString(2)).slice(-4); }
  function tri(v) { return ("000" + v.toString(2)).slice(-3); }
  function trimBin(s) { return s.replace(/^0+(?=.)/, ""); }
  function fmtNum(n) { return Number(n).toLocaleString("en-US"); }

  /* ---- what the voice says. A step is shown with symbols (3A7₁₆, A(10) + C(12), 001 → 1) but spoken as a person would
     say it: a step can be { t: what is shown, say: what is spoken }, or one string used for both. */
  var SAY_LETTER = { A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "eff" };
  /* digits one by one: "3A7" "three ay seven", "0010" "zero zero one zero" */
  function sayDigits(s) { return String(s).toUpperCase().split("").map(function (c) { return SAY_LETTER[c] || ONES[+c]; }).join(" "); }
  /* a number with its base: "three ay seven base sixteen"; a decimal number is said as a number */
  var SAY_BASE = { 2: "two", 8: "eight", 10: "ten", 16: "sixteen" };
  function sayNum(raw, base) { return base === 10 ? String(raw) : sayDigits(raw) + " base " + SAY_BASE[base]; }
  /* one digit's value: 7 "7"; 10 in hex "ay, which is 10," */
  function sayVal(v, base) { return base === 16 && v > 9 ? SAY_LETTER[HEXD[v]] + ", which is " + v + "," : String(v); }
  /* one digit to write: "7", or "ay" */
  function sayDigit(v) { return v > 9 ? SAY_LETTER[HEXD[v]] : String(v); }
  function sayList(parts) { return clList(parts, "and"); }
  function sayZeros(n) { return n === 1 ? "a zero" : n === 2 ? "two zeros" : "three zeros"; }
  /* every spoken sentence starts with a capital ("Ay is 10."), which also tells the voice where a sentence ends */
  function step(t, say) { return { t: t, say: say.replace(/(^|[.!?]\s+)([a-z])/g, function (m, pre, c) { return pre + c.toUpperCase(); }) }; }
  function stepT(x) { return typeof x === "string" ? x : x.t; }
  function stepSay(x) { return typeof x === "string" ? x : x.say; }
  /* the step line under the stage: what it shows, and (data-say) what the page's read-aloud says for it */
  function showStep(el, i, x) {
    el.innerHTML = "<span class='cl-n'>" + (i + 1) + "</span><span>" + stepT(x) + "</span>";
    if (typeof x === "string") delete el.dataset.say; else el.dataset.say = x.say;
  }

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
    b2o: {
      read: function (t) { t = t.replace(/^0b/i, "").replace(/[\s₂]/g, ""); return /^[01]{1,12}$/.test(t) ? t : null; },
      plan: function (bits) {
        var pad = (3 - bits.length % 3) % 3, full = "000".slice(0, pad) + bits, groups = full.match(/.{3}/g), oct = "", tris = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2), cells = "";
          g.split("").forEach(function (bit, i) {
            var lead = gi === 0 && i < pad;
            cells += "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'" + (lead ? " data-at='2'" : "") + ">" + bit + "<small data-at='3'>" + [4, 2, 1][i] + "</small></span>";
          });
          oct += String(v);
          tris += "<div class='cl-nib'><div class='cl-nibbits'>" + cells + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + v + "<small>octal</small></span></div>";
        });
        var dec = parseInt(bits, 2);
        return {
          html: "<div class='cl-row cl-nibs' data-split='1'>" + tris + "</div><p class='cl-eq' data-at='4'><b>" + oct + "₈</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: both numbers equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            step("Split the bits into <b>groups of 3</b>, starting from the <b>right</b>.", "Split the bits into groups of three, starting from the right."),
            pad ? step("Add leading zeros on the left: " + bits + " → <b>" + groups.join(" ") + "</b>.",
              "The group on the left is short, so add " + sayZeros(pad) + " at the front. Now the groups are " + sayList(groups.map(sayDigits)) + ".")
              : "No leading zeros are needed: every group already has 3 bits.",
            step("Convert each group (4-2-1): " + groups.map(function (g) { return g + " = " + parseInt(g, 2); }).join(", ") + ".",
              "Now turn each group into one octal digit, with the place values four, two and one. " + groups.map(function (g) { return sayDigits(g) + " is " + parseInt(g, 2); }).join(". ") + "."),
            step("Answer: <b>" + oct + "₈</b>. Check: both numbers equal <b>" + fmtNum(dec) + "</b> in decimal. (1 octal digit = 3 bits, because 8 = 2³.)",
              "So the answer is " + sayNum(oct, 8) + ". To check, both numbers are " + fmtNum(dec) + " in decimal. One octal digit is always three bits, because eight is two cubed.")
          ]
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
          html: "<div class='cl-row cl-nibs' data-split='1'>" + nibs + "</div><p class='cl-eq' data-at='4'><b>" + hx + "</b> <span>(= " + fmtNum(dec) + ")</span></p>",
          steps: [
            "Here is the binary number <b>" + bits + "₂</b>.",
            "Split the bits into <b>groups of four</b>, starting from the <b>right</b>.",
            pad ? step("Add leading zeros: " + bits + " → <b>" + groups.join(" ") + "</b>.",
              "The group on the left is short, so add " + sayZeros(pad) + " at the front. Now the groups are " + sayList(groups.map(sayDigits)) + ".")
              : "No leading zeros are needed: every group already has four bits.",
            step("Convert each group: " + groups.map(function (g) { return g + " = " + HEXD[parseInt(g, 2)]; }).join(", ") + ".",
              "Now turn each group into one hex digit. " + groups.map(function (g) { var v = parseInt(g, 2); return sayDigits(g) + " is " + (v > 9 ? v + ", which is " + SAY_LETTER[HEXD[v]] : v); }).join(". ") + "."),
            step("Answer: <b>" + hx + "</b> (= " + fmtNum(dec) + "). One hex digit is four bits (one nibble), because 16 = 2⁴.",
              "So the answer is " + sayNum(hx, 16) + ", which is " + fmtNum(dec) + " in decimal. One hex digit is four bits, one nibble, because sixteen is two to the power of four.")
          ]
        };
      }
    },
    o2b: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var digits = oct.split(""), cols = "", steps = [step("Replace <b>each</b> octal digit with <b>3 bits</b> (4-2-1).", "Replace each octal digit with three bits, using the place values four, two and one.")];
        digits.forEach(function (d, i) {
          var v = +d, b3 = tri(v), parts = [];
          [4, 2, 1].forEach(function (w, j) { if (b3[j] === "1") parts.push(w); });
          cols += "<div class='cl-nib' data-hi='" + (i + 1) + "'><span class='cl-hex'>" + d + "<small>octal</small></span><span class='cl-arrow' data-at='" + (i + 1) + "'>↓</span>" +
            "<div class='cl-nibbits' data-at='" + (i + 1) + "'>" + b3.split("").map(function (bit, j) { return "<span class='cl-bit' style='--i:" + j + "'>" + bit + "<small>" + [4, 2, 1][j] + "</small></span>"; }).join("") + "</div></div>";
          steps.push(step(d + " → <b>" + b3 + "</b>" + (parts.length ? " (" + parts.join(" + ") + ")" : " (zero)") + ".",
            v + " becomes " + sayDigits(b3) + (parts.length > 1 ? ", because " + parts.join(" plus ") + " is " + v : "") + "."));
        });
        var grouped = digits.map(function (d) { return tri(+d); }).join(" ");
        var clean = trimBin(digits.map(function (d) { return tri(+d); }).join(""));
        var dec = parseInt(oct, 8);
        var dropped = clean.length < digits.length * 3;
        steps.push(step("Join the groups" + (dropped ? " and drop the leading zeros: " + grouped + " → " : ": ") + "<b>" + clean + "₂</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
          "Join the groups" + (dropped ? " and drop the zeros at the front" : "") + ". The answer is " + sayNum(clean, 2) + ". To check, both numbers are " + fmtNum(dec) + " in decimal."));
        return {
          html: "<div class='cl-row cl-nibs'>" + cols + "</div><p class='cl-eq' data-at='" + (digits.length + 1) + "'><b>" + clean + "₂</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='" + (digits.length + 1) + "'>Keep inner zeros; drop only leading zeros. Check: " + fmtNum(dec) + " ✓</p>",
          steps: steps
        };
      }
    },
    o2d: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var ds = oct.split(""), n = ds.length, dec = parseInt(oct, 8), cols = "", terms = [], prods = [], says = [];
        ds.forEach(function (d, i) {
          var p = n - 1 - i, pv = Math.pow(8, p), v = +d, pr = v * pv;
          terms.push(v + " × " + fmtNum(pv));
          says.push(v + " times " + fmtNum(pv));
          prods.push(fmtNum(pr));
          cols += "<div class='cl-col" + (v > 0 ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + p + "'>8" + supNum(p) + "=" + fmtNum(pv) + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (v > 0 ? " data-on='2'" : "") + ">" + d + "</span>" +
            "<span class='cl-drop' data-at='3'>" + fmtNum(pr) + "</span></div>";
        });
        var pvs = ds.map(function (_, i) { return fmtNum(Math.pow(8, i)); });
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b></p>" +
            "<p class='cl-check' data-at='4'>Answer: " + oct + "₈ = " + fmtNum(dec) + "₁₀ ✓</p>",
          steps: [
            "Here is the octal number <b>" + oct + "₈</b>.",
            step("Write the place values (powers of 8) from right to left: " + clList(pvs, "and") + ".", "Write the place values, the powers of eight, from right to left: " + clList(pvs, "and") + "."),
            step("Multiply each digit by its place value: " + terms.join(" + ") + ".", "Multiply each digit by its place value: " + sayList(says) + "."),
            step("Add the results: " + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b>.", "Add the results: " + prods.join(" plus ") + " equals " + fmtNum(dec) + "."),
            step("Answer: <b>" + oct + "₈ = " + fmtNum(dec) + "₁₀</b>.", "So " + sayNum(oct, 8) + " is " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    o2h: {
      read: function (t) { t = t.replace(/^0o/i, "").replace(/[\s₈]/g, ""); return /^[0-7]{1,4}$/.test(t) ? t : null; },
      plan: function (oct) {
        var ds = oct.split(""), rawBin = ds.map(function (d) { return tri(+d); }).join("");
        var step1 = ds.map(function (d, i) {
          var b3 = tri(+d);
          return "<div class='cl-nib'><span class='cl-hex cl-oct'>" + d + "</span><span class='cl-arrow' data-at='1'>↓</span>" +
            "<div class='cl-nibbits' data-at='1'>" + b3.split("").map(function (b) { return "<span class='cl-bit'>" + b + "</span>"; }).join("") + "</div></div>";
        }).join("");
        var trimmed = trimBin(rawBin);
        var pad = (4 - trimmed.length % 4) % 4, full = "0000".slice(0, pad) + trimmed, groups = full.match(/.{4}/g);
        var hx = "", step2 = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2);
          hx += HEXD[v];
          step2 += "<div class='cl-nib'><div class='cl-nibbits' data-at='2'>" + g.split("").map(function (b, bi) {
            var lead = gi === 0 && bi < pad;
            return "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'>" + b + "</span>";
          }).join("") + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex' data-at='3' style='--i:" + gi + "'>" + HEXD[v] + "<small>" + v + "</small></span></div>";
        });
        var dec = parseInt(oct, 8);
        return {
          html: "<div class='cl-bridge'><div class='cl-bstep'><span class='cl-blbl'>Step 1 · Octal → binary (3 bits)</span><div class='cl-row cl-nibs cl-nibs-open'>" + step1 + "</div></div>" +
            "<div class='cl-bstep' data-at='2'><span class='cl-blbl'>Step 2 · Regroup in 4s from right → hex</span><div class='cl-row cl-nibs cl-nibs-open'>" + step2 + "</div></div></div>" +
            "<p class='cl-eq' data-at='4'><b>" + hx + "₁₆</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: " + oct + "₈ and " + hx + "₁₆ both equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            step("To convert <b>" + oct + "₈</b> to hexadecimal, go <b>through binary</b>.", "To change " + sayNum(oct, 8) + " to hexadecimal, go through binary."),
            step("Step 1: replace each octal digit with 3 bits: " + ds.map(function (d) { return d + " → " + tri(+d); }).join(", ") + ".",
              "First, replace each octal digit with three bits. " + ds.map(function (d) { return d + " becomes " + sayDigits(tri(+d)); }).join(". ") + "."),
            step("Step 2: regroup those bits in <b>4s from the right</b>" + (pad ? " (adding leading zeros)" : "") + ": <b>" + groups.join(" ") + "</b>.",
              "Then regroup the bits in fours, starting from the right" + (pad ? ", with " + sayZeros(pad) + " added at the front" : "") + ". The groups are " + sayList(groups.map(sayDigits)) + "."),
            step("Convert each 4-bit group to hex: " + groups.map(function (g) { return g + " = " + HEXD[parseInt(g, 2)]; }).join(", ") + ".",
              "Now turn each group of four into one hex digit. " + groups.map(function (g) { var v = parseInt(g, 2); return sayDigits(g) + " is " + (v > 9 ? v + ", which is " + SAY_LETTER[HEXD[v]] : v); }).join(". ") + "."),
            step("Answer: <b>" + oct + "₈ = " + hx + "₁₆</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
              "So " + sayNum(oct, 8) + " is " + sayNum(hx, 16) + ". To check, both are " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    h2b: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var digits = hx.split(""), cols = "", steps = ["Replace <b>each</b> hex digit with <b>four bits</b>."];
        digits.forEach(function (d, i) {
          var v = HEXD.indexOf(d), b4 = nib(v), parts = [];
          [8, 4, 2, 1].forEach(function (w, j) { if (b4[j] === "1") parts.push(w); });
          cols += "<div class='cl-nib' data-hi='" + (i + 1) + "'><span class='cl-hex'>" + d + "<small>" + v + "</small></span><span class='cl-arrow' data-at='" + (i + 1) + "'>↓</span>" +
            "<div class='cl-nibbits' data-at='" + (i + 1) + "'>" + b4.split("").map(function (bit, j) { return "<span class='cl-bit' style='--i:" + j + "'>" + bit + "<small>" + [8, 4, 2, 1][j] + "</small></span>"; }).join("") + "</div></div>";
          steps.push(step(d + (v > 9 ? " is " + v : "") + " = <b>" + b4 + "</b>" + (parts.length ? " (" + parts.join(" + ") + ")" : "") + ".",
            (v > 9 ? SAY_LETTER[d] + " is " + v + ", and " + v : String(v)) + " becomes " + sayDigits(b4) + (parts.length > 1 ? ", because " + parts.join(" plus ") + " is " + v : "") + "."));
        });
        var all = digits.map(function (d) { return nib(HEXD.indexOf(d)); }).join(" "), dec = parseInt(hx, 16);
        steps.push(step("Answer: <b>" + all + "</b> (= " + fmtNum(dec) + ").",
          "So the answer is " + sayList(all.split(" ").map(sayDigits)) + ". That is " + fmtNum(dec) + " in decimal."));
        return { html: "<div class='cl-row cl-nibs'>" + cols + "</div><p class='cl-eq' data-at='" + (digits.length + 1) + "'><b>" + all + "</b> <span>(= " + fmtNum(dec) + ")</span></p>", steps: steps };
      }
    },
    h2d: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var ds = hx.split(""), n = ds.length, dec = parseInt(hx, 16), cols = "", terms = [], prods = [], letters = [], lettersSay = [], says = [];
        ds.forEach(function (d, i) {
          var p = n - 1 - i, pv = Math.pow(16, p), v = HEXD.indexOf(d), pr = v * pv;
          if (v > 9) { letters.push(d + " = " + v); lettersSay.push(SAY_LETTER[d] + " is " + v); }
          terms.push(v + " × " + fmtNum(pv));
          says.push(v + " times " + fmtNum(pv));
          prods.push(fmtNum(pr));
          cols += "<div class='cl-col" + (v > 0 ? " one" : "") + "'><span class='cl-pv' data-at='1' style='--i:" + p + "'>16" + supNum(p) + "=" + fmtNum(pv) + "</span>" +
            "<span class='cl-bit' data-hi='2'" + (v > 0 ? " data-on='2'" : "") + ">" + d + (v > 9 ? "<small>=" + v + "</small>" : "") + "</span>" +
            "<span class='cl-drop' data-at='3'>" + fmtNum(pr) + "</span></div>";
        });
        var pvs = ds.map(function (_, i) { return fmtNum(Math.pow(16, i)); });
        return {
          html: "<div class='cl-row'>" + cols + "</div><p class='cl-eq' data-at='3'>" + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b></p>" +
            "<p class='cl-check' data-at='4'>Answer: " + hx + "₁₆ = " + fmtNum(dec) + "₁₀ ✓</p>",
          steps: [
            "Here is the hexadecimal number <b>" + hx + "₁₆</b>.",
            step("Write the place values (powers of 16) from right to left: " + clList(pvs, "and") + ".", "Write the place values, the powers of sixteen, from right to left: " + clList(pvs, "and") + "."),
            step((letters.length ? "Change letters to numbers (" + letters.join(", ") + ") and multiply: " : "Multiply each digit by its place value: ") + terms.join(" + ") + ".",
              (lettersSay.length ? "Change the letters to numbers: " + sayList(lettersSay) + ". Then multiply" : "Multiply") + " each digit by its place value: " + sayList(says) + "."),
            step("Add the results: " + prods.join(" + ") + " = <b>" + fmtNum(dec) + "</b>.", "Add the results: " + prods.join(" plus ") + " equals " + fmtNum(dec) + "."),
            step("Answer: <b>" + hx + "₁₆ = " + fmtNum(dec) + "₁₀</b>.", "So " + sayNum(hx, 16) + " is " + fmtNum(dec) + " in decimal.")
          ]
        };
      }
    },
    h2o: {
      read: function (t) { t = t.replace(/^0x/i, "").replace(/[\s₁₆]/g, "").toUpperCase(); return /^[0-9A-F]{1,3}$/.test(t) ? t : null; },
      plan: function (hx) {
        var ds = hx.split(""), rawBin = ds.map(function (d) { return nib(HEXD.indexOf(d)); }).join("");
        var step1 = ds.map(function (d) {
          var v = HEXD.indexOf(d), b4 = nib(v);
          return "<div class='cl-nib'><span class='cl-hex'>" + d + "<small>" + v + "</small></span><span class='cl-arrow' data-at='1'>↓</span>" +
            "<div class='cl-nibbits' data-at='1'>" + b4.split("").map(function (b) { return "<span class='cl-bit'>" + b + "</span>"; }).join("") + "</div></div>";
        }).join("");
        var trimmed = trimBin(rawBin);
        var pad = (3 - trimmed.length % 3) % 3, full = "000".slice(0, pad) + trimmed, groups = full.match(/.{3}/g);
        var oct = "", step2 = "";
        groups.forEach(function (g, gi) {
          var v = parseInt(g, 2);
          oct += String(v);
          step2 += "<div class='cl-nib'><div class='cl-nibbits' data-at='2'>" + g.split("").map(function (b, bi) {
            var lead = gi === 0 && bi < pad;
            return "<span class='cl-bit" + (lead ? " cl-lead" : "") + "'>" + b + "</span>";
          }).join("") + "</div><span class='cl-arrow' data-at='3'>↓</span><span class='cl-hex cl-oct' data-at='3' style='--i:" + gi + "'>" + v + "<small>octal</small></span></div>";
        });
        var dec = parseInt(hx, 16);
        return {
          html: "<div class='cl-bridge'><div class='cl-bstep'><span class='cl-blbl'>Step 1 · Hex → binary (4 bits)</span><div class='cl-row cl-nibs cl-nibs-open'>" + step1 + "</div></div>" +
            "<div class='cl-bstep' data-at='2'><span class='cl-blbl'>Step 2 · Regroup in 3s from right → octal</span><div class='cl-row cl-nibs cl-nibs-open'>" + step2 + "</div></div></div>" +
            "<p class='cl-eq' data-at='4'><b>" + oct + "₈</b> <span>(= " + fmtNum(dec) + ")</span></p>" +
            "<p class='cl-check' data-at='4'>Check: " + hx + "₁₆ and " + oct + "₈ both equal " + fmtNum(dec) + " in decimal. ✓</p>",
          steps: [
            step("To convert <b>" + hx + "₁₆</b> to octal, go <b>through binary</b>.", "To change " + sayNum(hx, 16) + " to octal, go through binary."),
            step("Step 1: replace each hex digit with 4 bits: " + ds.map(function (d) { return d + " → " + nib(HEXD.indexOf(d)); }).join(", ") + ".",
              "First, replace each hex digit with four bits. " + ds.map(function (d) { return sayDigits(d) + " becomes " + sayDigits(nib(HEXD.indexOf(d))); }).join(". ") + "."),
            step("Step 2: regroup those bits in <b>3s from the right</b>" + (pad ? " (adding leading zeros)" : "") + ": <b>" + groups.join(" ") + "</b>.",
              "Then regroup the bits in threes, starting from the right" + (pad ? ", with " + sayZeros(pad) + " added at the front" : "") + ". The groups are " + sayList(groups.map(sayDigits)) + "."),
            step("Convert each 3-bit group to octal: " + groups.map(function (g) { return g + " = " + parseInt(g, 2); }).join(", ") + ".",
              "Now turn each group of three into one octal digit. " + groups.map(function (g) { return sayDigits(g) + " is " + parseInt(g, 2); }).join(". ") + "."),
            step("Answer: <b>" + hx + "₁₆ = " + oct + "₈</b>. Check: both equal <b>" + fmtNum(dec) + "</b> in decimal.",
              "So " + sayNum(hx, 16) + " is " + sayNum(oct, 8) + ". To check, both are " + fmtNum(dec) + " in decimal.")
          ]
        };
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
    var methodNote = h("div", "cl-method"); methodNote.hidden = true;
    var err = h("p", "cl-err"); err.setAttribute("role", "alert");
    var stage = h("div", "cl-stage"), say = h("p", "cl-say"), ctl = h("div", "cl-ctl");
    say.setAttribute("aria-live", "polite");
    add(w, tabs, form, chips, methodNote, err, stage, say, ctl);

    function show(i) {
      k = i;
      each(stage.querySelectorAll("[data-at]"), function (e) { e.classList.toggle("in", +e.dataset.at <= i); });
      each(stage.querySelectorAll("[data-hi]"), function (e) { e.classList.toggle("now", +e.dataset.hi === i); });
      each(stage.querySelectorAll("[data-on]"), function (e) { e.classList.toggle("on", i >= +e.dataset.on); });
      each(stage.querySelectorAll("[data-split]"), function (e) { e.classList.toggle("split", i >= 1); });
      showStep(say, i, current.steps[i]);
    }
    var current = null;
    function load(value) {
      current = CL[mode].plan(value);
      stage.className = "cl-stage cl-" + mode;
      stage.innerHTML = current.html;
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2400, function (i) { return stepSay(current.steps[i]); });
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
      if (CL_METHOD[m]) {
        methodNote.innerHTML = "<span class='cl-mico'>" + ico("bulb") + "</span><span>" + CL_METHOD[m] + "</span>";
        methodNote.hidden = false;
      } else {
        methodNote.hidden = true;
      }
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

  /* ------------------------------------------------------------------ the base arithmetic lab (5.1)
     Animated column-by-column addition and subtraction in binary (base 2), octal (base 8),
     hexadecimal (base 16), and decimal (base 10), showing carries / after-borrow values and
     a decimal check at the end. */
  var AL_MODES = {
    bin_add: { name: "Binary +", base: 2, sub: "₂", op: "+", re: /^[01]{1,8}$/, ask: "Two binary numbers (1–8 bits)" },
    bin_sub: { name: "Binary −", base: 2, sub: "₂", op: "−", re: /^[01]{1,8}$/, ask: "Two binary numbers (top ≥ bottom, 1–8 bits)" },
    oct_add: { name: "Octal +", base: 8, sub: "₈", op: "+", re: /^[0-7]{1,5}$/, ask: "Two octal numbers (digits 0–7)" },
    oct_sub: { name: "Octal −", base: 8, sub: "₈", op: "−", re: /^[0-7]{1,5}$/, ask: "Two octal numbers (top ≥ bottom, digits 0–7)" },
    hex_add: { name: "Hex +", base: 16, sub: "₁₆", op: "+", re: /^[0-9A-F]{1,5}$/, ask: "Two hex numbers (digits 0–9, A–F)" },
    hex_sub: { name: "Hex −", base: 16, sub: "₁₆", op: "−", re: /^[0-9A-F]{1,5}$/, ask: "Two hex numbers (top ≥ bottom, digits 0–F)" },
    dec_add: { name: "Decimal +", base: 10, sub: "₁₀", op: "+", re: /^[0-9]{1,5}$/, ask: "Two decimal numbers" },
    dec_sub: { name: "Decimal −", base: 10, sub: "₁₀", op: "−", re: /^[0-9]{1,5}$/, ask: "Two decimal numbers (top ≥ bottom)" }
  };
  function alDig(v, base) {
    var d = HEXD[v];
    return base === 16 && v >= 10 ? d + "(" + v + ")" : d;
  }
  function alClean(t, base) {
    t = String(t || "").trim().replace(/[\s,₂₈₁₆₀]/g, "").toUpperCase();
    if (base === 2) t = t.replace(/^0B/i, "");
    if (base === 8) t = t.replace(/^0O/i, "");
    if (base === 16) t = t.replace(/^0X/i, "");
    return t;
  }
  /* the working for one column, line by line (the same as the column-step lab): addition shows the sum, the test
     against the base and sum − base = the digit written, with the carried 1; subtraction shows the 1 lent, the borrow
     (y + base) and (y + base) − bottom = the digit written */
  function alWork(c, base, isAdd, pos) {
    var L = [];
    function line(math, note, tone) { L.push("<div class='cs-wl" + (tone ? " " + tone : "") + "' style='--d:" + L.length + "'><span class='cs-wm'>" + math + "</span>" + (note ? "<span class='cs-wn'>" + note + "</span>" : "") + "</div>"); }
    function dn(v) { return v > 9 ? HEXD[v] + "<small>(" + v + ")</small>" : String(v); }
    if (c.lead) line("1", "the last carry has no column left: write it at the front", "res");
    else if (isAdd) {
      line(dn(c.da) + " + " + dn(c.db) + (c.cIn ? " + <b class='cs-k'>1</b>" : "") + " = <b>" + c.sum + "</b>", c.cIn ? "the <b class='cs-k'>1</b> is the carry" : "");
      if (c.out) {
        line(c.sum + " ≥ " + base, "carry <b class='cs-k'>1</b> to the left ←", "carry");
        line(c.sum + " − " + base + " = <b>" + c.wr + "</b>", "write <b>" + HEXD[c.wr] + "</b>", "res");
      } else line(c.sum + " &lt; " + base, "write <b>" + HEXD[c.wr] + "</b>", "res");
    } else if (c.bIn && c.ta === 0) {
      line("0 − <b class='cs-k'>1</b>", "it lent 1 to the right, but it is 0", "lend");
      line("0 + " + base + " − 1 = <b>" + c.eff + "</b>", "← so it borrows 1 from the left, worth " + base, "carry");
      line(c.eff + " − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
    } else {
      if (c.bIn) line(dn(c.ta) + " − <b class='cs-k'>1</b> = " + c.top, "it lent 1 to the right", "lend");
      if (c.out) {
        line(c.top + " &lt; " + dn(c.tb), "← borrow 1 from the left", "carry");
        line(c.top + " + " + base + " = <b>" + c.eff + "</b>", "the borrowed 1 is worth " + base, "carry");
        line("(" + c.top + " + " + base + ") − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
      } else line(c.top + " − " + dn(c.tb) + " = <b>" + c.diff + "</b>", "write <b>" + HEXD[c.diff] + "</b>", "res");
    }
    return "<div class='cs-wcard'><div class='al-wh'>" + (c.lead ? "The final carry" : "Column " + pos) + "</div>" + L.join("") + "</div>";
  }
  function alPlan(mKey, rawA, rawB) {
    var cfg = AL_MODES[mKey], base = cfg.base, sub = cfg.sub, isAdd = cfg.op === "+";
    var decA = parseInt(rawA, base), decB = parseInt(rawB, base);
    var decRes = isAdd ? decA + decB : decA - decB;
    var w = Math.max(rawA.length, rawB.length);
    var padA = new Array(w - rawA.length + 1).join("0") + rawA;
    var padB = new Array(w - rawB.length + 1).join("0") + rawB;
    var steps = [];
    var cols = []; /* left to right */

    if (isAdd) {
      var carry = 0, stepNum = 1, colData = [];
      for (var i = w - 1; i >= 0; i--) {
        var cIdx = w - i;
        var da = parseInt(padA[i], base), db = parseInt(padB[i], base), cIn = carry;
        var sum = da + db + cIn, wr = sum % base, nextC = Math.floor(sum / base);
        var expr = alDig(da, base) + " + " + alDig(db, base) + (cIn ? " + " + cIn + " (carry)" : "") + " = " + sum;
        var desc;
        if (nextC) {
          desc = "Column " + cIdx + ": " + expr + " = " + base + " + " + wr + " → write <b>" + HEXD[wr] + "</b>, carry <b>1</b>.";
        } else {
          desc = "Column " + cIdx + ": " + expr + " → write <b>" + HEXD[wr] + "</b>.";
        }
        /* said as a person would: "Column 2. Ay is 10 and see is 12. 10 plus 12, plus the 1 we carried, makes 23.
           That is one full 16, with 7 left over, so write 7 and carry 1." */
        var named = [da, db].filter(function (v, k, all) { return base === 16 && v > 9 && all.indexOf(v) === k; })
          .map(function (v) { return SAY_LETTER[HEXD[v]] + " is " + v; });
        var said = "Column " + cIdx + ". " + (named.length ? named.join(" and ") + ". " : "") +
          da + " plus " + db + (cIn ? ", plus the 1 we carried," : "") + " makes " + sum + ". " +
          (nextC ? "That is one full " + base + (wr ? ", with " + wr + " left over" : ", with nothing left over") + ", so write " + sayDigit(wr) + " and carry 1."
            : "That is less than " + base + ", so just write " + sayDigit(wr) + (wr > 9 ? ", for " + wr : "") + ".");
        desc = step(desc, said);
        colData.unshift({ a: padA[i], b: padB[i], res: HEXD[wr], at: stepNum, da: da, db: db, cIn: cIn, sum: sum, wr: wr, out: nextC });
        steps.push(desc);
        carry = nextC;
        stepNum++;
      }
      if (carry) {
        colData.unshift({ a: "", b: "", res: HEXD[carry], at: stepNum, lead: true });
        steps.push(step("The final carry becomes a new leftmost digit: write <b>" + HEXD[carry] + "</b>.", "There is still a carry of 1, and no column left, so write the 1 at the front."));
        stepNum++;
      }
      cols = colData;
      var ansStr = decRes.toString(base).toUpperCase();
      steps.unshift(step("Add <b>" + rawA + sub + " + " + rawB + sub + "</b> column by column, from right to left. If the column sum is equal to or exceeds the base (sum ≥ " + base + "), carry 1 to the left, subtract the base (sum − " + base + "), and write the remainder down.",
        "Let's add " + sayNum(rawA, base) + " and " + sayNum(rawB, base) + ". Work one column at a time, from right to left. If a column adds up to " + base + " or more, carry 1 to the left, take " + base + " away, and write down what is left."));
      steps.push(step("Answer: <b>" + ansStr + sub + "</b>. Check in decimal: " + fmtNum(decA) + " + " + fmtNum(decB) + " = <b>" + fmtNum(decRes) + "</b>. ✓",
        "So the answer is " + sayNum(ansStr, base) + "." + (base === 10 ? "" : " To check it in decimal: " + fmtNum(decA) + " plus " + fmtNum(decB) + " equals " + fmtNum(decRes) + ".")));
    } else {
      var borrow = 0, stepN = 1, subCols = [];
      for (var j = w - 1; j >= 0; j--) {
        var cN = w - j;
        var ta = parseInt(padA[j], base), tb = parseInt(padB[j], base), bIn = borrow;
        var afterLent = ta - bIn, needBorrow = afterLent < tb;
        var eff = needBorrow ? afterLent + base : afterLent;
        var diff = eff - tb, nextB = needBorrow ? 1 : 0;
        var changed = bIn > 0 || needBorrow;
        var sText;
        if (ta === 0 && bIn > 0) {
          sText = "Column " + cN + ": 0 has lent, borrow " + base + ": 0 + " + base + " − 1 = " + eff + "; " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (bIn > 0 && needBorrow) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − 1 (lent) = " + afterLent + " &lt; " + alDig(tb, base) + ", borrow " + base + ": " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (needBorrow) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " &lt; " + alDig(tb, base) + ", borrow " + base + ": " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else if (bIn > 0) {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − 1 (lent) = " + eff + "; " + eff + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        } else {
          sText = "Column " + cN + ": " + alDig(ta, base) + " − " + alDig(tb, base) + " = " + diff + (diff >= 10 ? " (" + HEXD[diff] + ")" : "") + " → write <b>" + HEXD[diff] + "</b>.";
        }
        subCols.unshift({ a: padA[j], b: padB[j], res: HEXD[diff], at: stepN, ta: ta, tb: tb, bIn: bIn, top: afterLent, out: needBorrow ? 1 : 0, eff: eff, diff: diff });
        /* said as a person would: "Column 2. The top digit, see, is 12, but it lent 1, so now it is 11. 11 is less
           than ee, which is 14, so borrow 1 from the next column. That adds 16, making 27. 27 minus 14 is 13, so write dee." */
        var sNamed = [ta, tb].filter(function (v, k, all) { return base === 16 && v > 9 && all.indexOf(v) === k; })
          .map(function (v) { return SAY_LETTER[HEXD[v]] + " is " + v; });
        var sWrite = "so write " + sayDigit(diff) + ".";
        var sSay;
        if (ta === 0 && bIn > 0) sSay = "The top digit is 0, and it has already lent 1 to the column on its right. So it borrows 1 from the next column, worth " + base + ": 0 plus " + base + " minus 1 is " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (bIn > 0 && needBorrow) sSay = "The top digit, " + ta + ", lent 1, so now it is " + afterLent + ". " + afterLent + " is less than " + tb + ", so borrow 1 from the next column. That adds " + base + ", making " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (needBorrow) sSay = ta + " is less than " + tb + ", so borrow 1 from the next column. That adds " + base + ", making " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else if (bIn > 0) sSay = "The top digit, " + ta + ", lent 1, so now it is " + eff + ". " + eff + " minus " + tb + " is " + diff + ", " + sWrite;
        else sSay = ta + " minus " + tb + " is " + diff + ", " + sWrite;
        sSay = (sNamed.length ? sNamed.join(" and ") + ". " : "") + sSay;
        steps.push(step(sText, "Column " + cN + ". " + sSay));
        borrow = nextB;
        stepN++;
      }
      cols = subCols;
      var ansSub = decRes.toString(base).toUpperCase();
      steps.unshift(step("Subtract <b>" + rawA + sub + " − " + rawB + sub + "</b> column by column, from right to left. If the top digit is smaller than the bottom digit, borrow 1 from the column on the left: that digit goes down by 1 (x − 1), and the top digit here gains the base (y + " + base + ").",
        "Let's take " + sayNum(rawB, base) + " away from " + sayNum(rawA, base) + ". Work one column at a time, from right to left. When the top digit is too small, borrow 1 from the column on the left: that digit goes down by 1, and the top digit here gains " + base + "."));
      steps.push(step("Answer: <b>" + ansSub + sub + "</b>. Check in decimal: " + fmtNum(decA) + " − " + fmtNum(decB) + " = <b>" + fmtNum(decRes) + "</b>. ✓",
        "So the answer is " + sayNum(ansSub, base) + "." + (base === 10 ? "" : " To check it in decimal: " + fmtNum(decA) + " minus " + fmtNum(decB) + " equals " + fmtNum(decRes) + ".")));
    }

    var lastStep = steps.length - 1;
    var ansFinal = decRes.toString(base).toUpperCase();
    /* The stage. Carry row: in addition, the +1 a column carries appears over the column on its left (and stays); in
       subtraction, at the step a column borrows, the column on its left shows −1 → (it lends 1) and the column itself
       shows +base. Top row: a digit that lent is struck through and shows x − 1; a digit that borrowed shows its new
       value (y + base). Under the sum, each step has its working, line by line. */
    var topRow = "<span class='al-lbl'>" + (isAdd ? "carry" : "borrow") + "</span><span class='al-op'></span>";
    var rowA = "<span class='al-lbl'></span><span class='al-op'></span>";
    var rowB = "<span class='al-lbl'></span><span class='al-op'>" + cfg.op + "</span>";
    var rowR = "<span class='al-lbl'>answer</span><span class='al-op'></span>";
    var works = "";
    cols.forEach(function (c, j) {
      var right = cols[j + 1];
      if (isAdd) {
        topRow += right && right.out ? "<span class='al-cell al-top al-plus' data-at='" + right.at + "'>+1</span>" : "<span class='al-cell al-top al-empty'>·</span>";
      } else {
        topRow += "<span class='al-cell al-chips'>" + (right && right.out ? "<i class='al-lend' data-hi='" + right.at + "'>−1<span class='cs-ar'> →</span></i>" : "") +
          (c.out ? "<i class='al-gain' data-hi='" + c.at + "'>+" + base + "</i>" : "") + "</span>";
      }
      var lent = !isAdd && c.bIn && right;
      rowA += "<span class='al-cell al-dig" + (lent ? " al-can-strike" : "") + "' data-hi='" + c.at + "'" + (lent ? " data-on='" + right.at + "'" : "") + ">" + (c.a || "") +
        (lent ? "<small class='al-new' data-at='" + right.at + "'>" + (c.ta > 0 ? c.ta - 1 : "−1") + "</small>" : "") +
        (!isAdd && c.out ? "<small class='al-eff' data-at='" + c.at + "'>" + c.eff + "</small>" : "") + "</span>";
      rowB += "<span class='al-cell al-dig' data-hi='" + c.at + "'>" + (c.b || "") + "</span>";
      rowR += "<span class='al-cell al-res' data-at='" + c.at + "' data-hi='" + c.at + "'>" + c.res + "</span>";
      works += "<div class='al-work' data-hi='" + c.at + "'>" + alWork(c, base, isAdd, cols.length - j) + "</div>";
    });
    var gridStyle = "--cols:" + cols.length;
    var html = "<div class='al-grid' style='" + gridStyle + "'>" +
      "<div class='al-line al-carries'>" + topRow + "</div>" +
      "<div class='al-line'>" + rowA + "</div>" +
      "<div class='al-line al-bar'>" + rowB + "</div>" +
      "<div class='al-line al-out'>" + rowR + "</div>" +
      "</div>" + works +
      "<p class='cl-eq' data-at='" + lastStep + "'><b>" + ansFinal + sub + "</b></p>" +
      "<p class='cl-check' data-at='" + lastStep + "'>Decimal check: " + fmtNum(decA) + " " + cfg.op + " " + fmtNum(decB) + " = " + fmtNum(decRes) + " ✓</p>";
    return { html: html, steps: steps };
  }

  B.arithlab = function (b) {
    var modes = (b.modes || ["bin_add", "bin_sub"]).filter(function (m) { return AL_MODES[m]; }), ex = b.examples || {};
    var w = h("div", "cl al rv"), mode = modes[0], player = null;
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Base arithmetic lab");
    var tabs = h("div", "cl-tabs"), tabBtns = {};
    modes.forEach(function (m) {
      var t = button("cl-tab", AL_MODES[m].name); t.setAttribute("aria-pressed", "false");
      t.addEventListener("click", function () { choose(m); });
      tabBtns[m] = t; add(tabs, t);
    });
    var form = h("form", "cl-form al-form"), lab = h("label", "cl-lab");
    var inpA = h("input", "cl-in al-in"), opBadge = h("span", "al-op-badge", "+"), inpB = h("input", "cl-in al-in");
    var go = button("btn sm", "Show the steps");
    [inpA, inpB].forEach(function (x) { x.type = "text"; x.autocomplete = "off"; x.spellcheck = false; x.setAttribute("autocapitalize", "characters"); });
    inpA.setAttribute("aria-label", "First number"); inpB.setAttribute("aria-label", "Second number");
    go.type = "submit"; lab.appendChild(document.createTextNode(""));
    add(form, lab, inpA, opBadge, inpB, go);
    var chips = h("div", "cl-ex"), err = h("p", "cl-err"); err.setAttribute("role", "alert");
    var stage = h("div", "cl-stage al-stage"), say = h("p", "cl-say"), ctl = h("div", "cl-ctl");
    say.setAttribute("aria-live", "polite");
    if (modes.length > 1) add(w, tabs);
    add(w, form, chips, err, stage, say, ctl);

    var current = null;
    function show(i) {
      each(stage.querySelectorAll("[data-at]"), function (e) { e.classList.toggle("in", +e.dataset.at <= i); });
      each(stage.querySelectorAll("[data-hi]"), function (e) { e.classList.toggle("now", +e.dataset.hi === i); });
      each(stage.querySelectorAll("[data-on]"), function (e) { e.classList.toggle("on", i >= +e.dataset.on); });
      showStep(say, i, current.steps[i]);
    }
    function load(a, bVal) {
      current = alPlan(mode, a, bVal);
      stage.innerHTML = current.html;
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2400, function (i) { return stepSay(current.steps[i]); });
      add(ctl, player.rail, player.nav);
      player.go(0);
    }
    function choose(m) {
      mode = m;
      var cfg = AL_MODES[m];
      modes.forEach(function (x) { if (tabBtns[x]) tabBtns[x].setAttribute("aria-pressed", String(x === m)); });
      lab.firstChild.nodeValue = cfg.ask;
      opBadge.textContent = cfg.op;
      var list = ex[m] || [];
      chips.innerHTML = list.length ? "<span>Examples:</span>" : "";
      list.forEach(function (pair) {
        var c = button("cl-chip", esc(pair[0] + " " + cfg.op + " " + pair[1]));
        c.addEventListener("click", function () { inpA.value = pair[0]; inpB.value = pair[1]; submit(); });
        add(chips, c);
      });
      err.textContent = "";
      if (list[0]) { inpA.value = list[0][0]; inpB.value = list[0][1]; load(alClean(list[0][0], cfg.base), alClean(list[0][1], cfg.base)); }
    }
    function submit() {
      var cfg = AL_MODES[mode];
      var a = alClean(inpA.value, cfg.base), bVal = alClean(inpB.value, cfg.base);
      if (!cfg.re.test(a) || !cfg.re.test(bVal)) {
        err.textContent = "Please enter " + cfg.ask.charAt(0).toLowerCase() + cfg.ask.slice(1) + ".";
        return;
      }
      if (cfg.op === "−" && parseInt(a, cfg.base) < parseInt(bVal, cfg.base)) {
        err.textContent = "For subtraction here, the first number must be greater than or equal to the second.";
        return;
      }
      err.textContent = "";
      load(a, bVal);
      if (!reduce && player) player.play(true);
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    choose(mode);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };


