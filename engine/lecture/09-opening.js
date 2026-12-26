  /* ------------------------------------------------------------------ the opening
     Every lecture opens with a short title sequence of its own (about three seconds) on a stage above its title, in
     its week's colours (as on its summary page): a point of light in the dark, an iris that opens from it while the
     camera pulls back, the scene building itself out of the lecture's own words (L.words), and the lecture's number
     arriving last. The title rises in word by word with it, then the introduction, the facts and the buttons.
     - The scene for each lecture is named in OPENINGS (by XC: "4.2" for English for Computing, "<subject id>/1.1" for
       any other subject, so a subject never borrows another's scenes). A lecture without one gets its week's scene
       (WEEK_OPENING); a scene gives a word a special look or place only when the word fits a pattern, so any words work.
     - It plays once the fonts are in, the site's loading screen has gone and the stage is on screen; the button on the
       stage plays it again. It pauses while scrolled away. With less motion (prefers-reduced-motion) the finished
       scene is simply there, still.
     - The stage is a picture: hidden from screen readers (the title below says the same), left out of Find and the
       voice. Only the lecture's own words are written on it: L.words, its code and "Lecture".
     - A scene draws on a canvas of 800 x 320 units that scales with the stage (1em = 10 units). On a phone the stage is
       taller than the canvas, so the canvas's sides are cut: what matters stays between x = 120 and x = 680.
     - Base styles are the finished scene; the animations (lecture.css, "the opening") start from elsewhere. */
  var OPENINGS = { "1.1": "screen", "1.2": "keys", "1.3": "badges", "2.1": "board", "2.2": "blueprint", "2.3": "flaps", "3.1": "stack", "3.2": "gui", "3.3": "install", "4.1": "binary", "4.2": "byte", "4.3": "flowchart", "5.1": "arith", "5.2": "trace", "6.1": "shield", "6.2": "phish", "6.3": "respond", "7.1": "neurons", "7.2": "vision", "7.3": "scales", "9.1": "gaze", "9.2": "docs", "9.3": "pinboard", "10.1": "conveyor", "10.2": "signs",
    /* National Culture (3400100) */
    "3400100/4.1": "papers" };
  var WEEK_OPENING = ["screen", "flaps", "install", "binary"];
  var WEEK_COLOURS = 10; /* weeks with colours of their own: raise it when a new week gets its colours */
  var SC = {};

  /* ---- drawing helpers */
  function n2(v) { return Math.round(v * 100) / 100; }
  function tx(w) { return esc(String(w)); }
  /* a point on the canvas, as the stage's percentages */
  function at(x, y) { return "left:" + n2(x / 8) + "%;top:" + n2(y / 3.2) + "%"; }
  /* a place for one word (or the number): k its look, (x, y) its anchor, d when it arrives (s), o more style */
  function slot(k, x, y, d, inner, o) {
    return "<span class='op-slot " + k + "' style='" + at(x, y) + ";--d:" + n2(d) + "s" + (o || "") + "'>" + inner + "</span>";
  }
  /* where a word flies in from, as an offset from its place (1em = 10 units) */
  function from(x, y, x0, y0) { return ";--ox:" + n2((x0 - x) / 10) + "em;--oy:" + n2((y0 - y) / 10) + "em"; }
  /* a long word is set a little smaller */
  function lk(w) { return String(w).length > 12 ? " op-long" : ""; }
  /* the lecture's words, handed out: take() the first that fits a pattern, rest() all the others, in order */
  function cast(list) {
    var left = (Array.isArray(list) ? list : []).filter(function (w) { return typeof w === "string" && w.trim(); }).slice(0, 8);
    return {
      take: function (re) { for (var i = 0; i < left.length; i++) if (re.test(left[i])) return left.splice(i, 1)[0]; return null; },
      rest: function () { return left.splice(0, left.length); }
    };
  }
  /* the lecture's number with "Lecture" over it; each character its own span (--k: its turn). A subject taught in
     units, one page per unit, shows the unit's number under "Unit" */
  function num(code) {
    if (S.period === "unit") return "<small>Unit</small><b>" + String(code).split(".")[0].split("").map(function (c, i) { return "<span style='--k:" + i + "'>" + tx(c) + "</span>"; }).join("") + "</b>";
    return "<small>Lecture</small><b>" + String(code).split("").map(function (c, i) { return "<span style='--k:" + i + "'>" + tx(c) + "</span>"; }).join("") + "</b>";
  }
  function ring(x, y) { return "<span class='op-ring' style='" + at(x, y) + "'></span>"; }
  /* a line from a word to the part it names, drawn out, with a dot on the part */
  function lead(x1, y1, x2, y2, d) {
    return "<path class='op-lead' pathLength='1' style='--d:" + n2(d) + "s' d='M" + x1 + " " + y1 + " L" + x2 + " " + y2 + "'/>" +
      "<circle class='op-lead-dot' style='--d:" + n2(d + .3) + "s' cx='" + x2 + "' cy='" + y2 + "' r='3.2'/>";
  }
  /* shapes as paths, so that they can be drawn out line by line in every browser */
  function rp(x, y, w, h, r) {
    return "M" + (x + r) + " " + y + " H" + (x + w - r) + " Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + " V" + (y + h - r) + " Q" + (x + w) + " " + (y + h) + " " + (x + w - r) + " " + (y + h) +
      " H" + (x + r) + " Q" + x + " " + (y + h) + " " + x + " " + (y + h - r) + " V" + (y + r) + " Q" + x + " " + y + " " + (x + r) + " " + y + " Z";
  }
  function cp(cx, cy, r) { return "M" + (cx - r) + " " + cy + " A" + r + " " + r + " 0 1 0 " + (cx + r) + " " + cy + " A" + r + " " + r + " 0 1 0 " + (cx - r) + " " + cy + " Z"; }
  /* the same pseudo-random letters on every visit (the rolling flaps and bits) */
  function seeded(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  /* the stage's own icons (24 x 24, drawn like the engine's); the engine's (P) are used too */
  var OI = {
    down: '<path d="M12 4.5v10M7.5 10.5l4.5 4.5 4.5-4.5M5 19.5h14"/>',
    share: '<circle cx="6.5" cy="12" r="2.2"/><circle cx="17" cy="6.5" r="2.2"/><circle cx="17" cy="17.5" r="2.2"/><path d="M8.5 11l6.4-3.4M8.5 13l6.4 3.4"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5h4"/>',
    person: '<circle cx="12" cy="9" r="3.6"/><path d="M5 20.5c.9-3.9 3.6-5.6 7-5.6s6.1 1.7 7 5.6"/>'
  };
  function oi(name) { return "<svg class='op-i' viewBox='0 0 24 24' aria-hidden='true'>" + (OI[name] || P[name] || "") + "</svg>"; }

  /* ---- what drifts on the wall behind a week's scenes (as on the summary pages) */
  function glyphs(kind, list) {
    return "<div class='op-glyphs " + kind + "'>" + list.map(function (g, i) {
      return "<span style='left:" + g[1] + "%;top:" + g[2] + "%;font-size:" + g[3] + "em;--k:" + i + "'>" + tx(g[0]) + "</span>";
    }).join("") + "</div>";
  }
  var TRACES = ["M0 70 H64 L92 98 V150", "M0 250 H58 L88 220 H126", "M800 64 H736 L706 94 V150", "M800 246 H744 L714 276 H668", "M28 320 V292 L56 264", "M772 0 V26 L744 54", "M300 0 V14 L326 40", "M500 320 V306 L476 282"];
  function endOf(d) {
    var x = 0, y = 0;
    (d.match(/[MHVL][^MHVL]*/g) || []).forEach(function (s) {
      var v = s.slice(1).trim().split(/[ ,]+/).map(Number);
      if (s.charAt(0) === "M" || s.charAt(0) === "L") { x = v[0]; y = v[1]; } else if (s.charAt(0) === "H") x = v[0]; else y = v[0];
    });
    return [x, y];
  }
  function decor(week) {
    if (week === 1) return glyphs("serif", [["A", 5, 18, 5.6], ["e", 15, 72, 3.4], ["?", 28, 10, 3], ["&", 72, 14, 4], ["b", 90, 22, 5], ["Z", 94, 74, 3], ["r", 9, 86, 2.6], ["“", 63, 88, 3]]);
    if (week === 2) {
      return "<svg class='op-decor' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'><g class='op-trc'>" + TRACES.map(function (d) { return "<path d='" + d + "'/>"; }).join("") + "</g>" +
        "<g class='op-pads'>" + TRACES.map(function (d) { var e = endOf(d); return "<circle cx='" + e[0] + "' cy='" + e[1] + "' r='4.5'/>"; }).join("") + "</g>" +
        "<g class='op-pulse'>" + TRACES.map(function (d, i) { return "<path pathLength='100' style='--k:" + i + "' d='" + d + "'/>"; }).join("") + "</g></svg>";
    }
    if (week === 6) {
      /* week 6: shields and padlocks on the wall, and a radar that sweeps */
      return "<svg class='op-decor op-vault' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" +
        "<path d='M70 40 L104 52 V88 Q104 116 70 130 Q36 116 36 88 V52 Z'/><path d='M712 196 L740 206 V234 Q740 256 712 268 Q684 256 684 234 V206 Z'/>" +
        "<path d='M60 250 V236 Q60 220 76 220 Q92 220 92 236 V250 M50 250 H102 V290 H50 Z'/><path d='M716 70 V58 Q716 44 730 44 Q744 44 744 58 V70 M706 70 H754 V104 H706 Z'/>" +
        "<g transform='translate(752 150)'><circle r='30'/><circle r='17'/><path class='op-vsweep' d='M0 0 L30 0 A30 30 0 0 0 21.2 -21.2 Z'/></g></svg>";
    }
    if (week === 7) {
      /* week 7: a net of neurons at the edges of the wall, with signals running along it */
      var N = [[36, 44], [96, 98], [40, 164], [104, 226], [44, 286], [764, 40], [700, 92], [758, 158], [696, 224], [760, 284]], E = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [0, 2], [5, 7], [2, 4], [7, 9]];
      var link = function (e) { return "M" + N[e[0]].join(" ") + " L" + N[e[1]].join(" "); };
      return "<svg class='op-decor op-net' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" + E.map(function (e) { return "<path d='" + link(e) + "'/>"; }).join("") +
        E.slice(0, 8).map(function (e, i) { return "<path class='sig' pathLength='100' style='--k:" + i + "' d='" + link(e) + "'/>"; }).join("") + N.map(function (n) { return "<circle cx='" + n[0] + "' cy='" + n[1] + "' r='7'/>"; }).join("") + "</svg>";
    }
    if (week === 9) {
      /* week 9: a ruled page with its red margin line, and big printed letters */
      return "<div class='op-ruled'></div>" + glyphs("serif", [["A", 4, 14, 7], ["¶", 91, 12, 5.4], ["g", 5, 66, 6.4], ["&", 92, 62, 6], ["“", 14, 42, 4.6], ["R", 84, 40, 4.6]]);
    }
    if (week === 10) {
      /* week 10: gears that turn, pipes with something flowing in them, and a strip of hazard tape */
      var gear = function (x, y, r, t, k) { var d = ""; for (var i = 0; i < t; i++) { var a = i / t * Math.PI * 2, b = Math.PI / t * .5; d += (i ? " L" : "M") + [[a - b * 1.2, r], [a - b * .7, r * 1.2], [a + b * .7, r * 1.2], [a + b * 1.2, r]].map(function (q) { return n2(q[1] * Math.cos(q[0])) + " " + n2(q[1] * Math.sin(q[0])); }).join(" L"); } return "<g transform='translate(" + x + " " + y + ")'><g class='op-gear g" + k + "'><path d='" + d + " Z'/><circle r='" + r * .4 + "'/></g></g>"; };
      return "<svg class='op-decor op-works' viewBox='0 0 800 320' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>" + gear(48, 216, 44, 12, 0) + gear(112, 276, 27, 8, 1) + gear(754, 92, 40, 11, 1) + gear(702, 36, 24, 8, 0) +
        "<path class='pipe' d='M0 96 H64 Q84 96 84 116 V150'/><path class='pipe' d='M800 236 H748 Q728 236 728 256 V320'/><path class='flow' pathLength='100' d='M0 96 H64 Q84 96 84 116 V150'/><path class='flow' pathLength='100' d='M800 236 H748 Q728 236 728 256 V320'/></svg><div class='op-tape'></div>";
    }
    if (week === 3) {
      var wins = [[24, 34, 104, 66, 0], [672, 26, 100, 62, 1], [34, 222, 88, 56, 2], [680, 222, 92, 58, 3]];
      var sparks = [[160, 28, 1], [636, 150, .8], [118, 158, .7], [704, 300, .9], [258, 298, .6]];
      return "<svg class='op-decor' viewBox='0 0 800 320' preserveAspectRatio='none' aria-hidden='true'>" + wins.map(function (w) {
        return "<g class='op-fw' style='--k:" + w[4] + "'><rect x='" + w[0] + "' y='" + w[1] + "' width='" + w[2] + "' height='" + w[3] + "' rx='10'/><path d='M" + w[0] + " " + (w[1] + 18) + " H" + (w[0] + w[2]) + "'/>" +
          "<circle cx='" + (w[0] + 11) + "' cy='" + (w[1] + 9) + "' r='3'/><circle cx='" + (w[0] + 21) + "' cy='" + (w[1] + 9) + "' r='3'/><circle cx='" + (w[0] + 31) + "' cy='" + (w[1] + 9) + "' r='3'/></g>";
      }).join("") + sparks.map(function (s, k) {
        return "<g transform='translate(" + s[0] + " " + s[1] + ") scale(" + s[2] + ")'><path class='op-twinkle' style='--k:" + k + "' d='M0 -14 L3 -3 L14 0 L3 3 L0 14 L-3 3 L-14 0 L-3 -3 Z'/></g>";
      }).join("") + "</svg>";
    }
    return glyphs("mono", [["1", 5, 20, 4.4], ["0", 15, 70, 3], ["1", 28, 12, 2.6], ["0", 72, 16, 3.4], ["1", 89, 24, 4.2], ["0", 94, 72, 2.8], ["0", 10, 86, 2.4], ["1", 64, 88, 2.6]]);
  }
  /* the ones and zeros that rain behind 4.1 */
  function rain(code) {
    var rnd = seeded(77 + String(code).charCodeAt(2)), cols = "";
    for (var c = 0; c < 15; c++) {
      var s = "";
      for (var k = 0; k < 24; k++) s += (rnd() < .5 ? "0" : "1") + "<br>";
      cols += "<span style='left:" + n2(2 + c * 6.75) + "%;--t:" + n2(6 + rnd() * 6) + "s;--o:" + n2(.07 + rnd() * .12) + ";--k:" + c + "'>" + s + s + "</span>";
    }
    return "<div class='op-rain'>" + cols + "</div>";
  }

  /* ================================================================ the scenes
     Each takes the words (cast) and the lecture's code and gives back its drawing (art: SVG on the 800 x 320 canvas),
     the words and the number in their places (html), the point it starts from (focus), how close the camera starts
     (zoom), when the number arrives (tc, seconds) and, if it has one, its own wall (bg). */

  /* ---- 1.1 English on the screen: a laptop's cursor is the first light; the interface bursts out of the screen,
     each word as what it would be on a screen (a button, a menu, a download, a line of code, a notice, Wi-Fi, Share,
     a file), and the lecture's number is typed on the screen last */
  var UI_KINDS = [
    ["btn", /^(log ?in|log ?out|sign (in|up|out)|ok|save|submit|send|next|start|continue)$/i],
    ["menu", /setting|option|preference/i],
    ["dl", /download|upload/i],
    ["code", /\b(if|else|for|while|return|print|true|false|null)\b|[{};=]/],
    ["toast", /update|upgrade|restart|warning|error/i],
    ["wifi", /wi-?fi|bluetooth|network/i],
    ["share", /\bshare\b/i],
    ["file", /readme|\.[a-z]{2,4}$|\bfile\b/i]
  ];
  function uiKind(w) { for (var i = 0; i < UI_KINDS.length; i++) if (UI_KINDS[i][1].test(w)) return UI_KINDS[i][0]; return "chip"; }
  function uiWord(k, w) {
    var t = tx(w);
    if (k === "menu") return oi("gear") + "<b>" + t + "</b><i class='op-chev'></i>";
    if (k === "dl") return oi("down") + "<b>" + t + "</b><i class='op-bar'><i></i></i>";
    if (k === "code") return "<b>" + t.replace(/\b(if|else|for|while|return|print|true|false|null)\b/g, "<em>$1</em>") + "</b><i class='op-caret'></i>";
    if (k === "toast") return "<i class='op-bell'>" + oi("bell") + "</i><b>" + t + "</b>";
    if (k === "wifi") return "<svg class='op-i op-wf' viewBox='0 0 24 24' aria-hidden='true'><path d='M3.5 9.5a12 12 0 0 1 17 0'/><path d='M6.8 13a7.5 7.5 0 0 1 10.4 0'/><path d='M10 16.4a3 3 0 0 1 4 0'/><circle cx='12' cy='19.3' r='.9'/></svg><b>" + t + "</b>";
    if (k === "share") return oi("share") + "<b>" + t + "</b>";
    if (k === "file") return oi("doc") + "<b>" + t + "</b>";
    return "<b>" + t + "</b>";
  }
  SC.screen = function (W, code) {
    var C = [400, 122];
    var spots = [[206, 88], [596, 80], [190, 170], [616, 166], [400, 30], [602, 254], [200, 252], [400, 294]];
    var art = "<defs><linearGradient id='opg-glass' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#17352d'/><stop offset='1' stop-color='#0a1914'/></linearGradient>" +
      "<radialGradient id='opg-spill'><stop offset='0' stop-color='#8cf5a8' stop-opacity='.28'/><stop offset='1' stop-color='#8cf5a8' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='122' rx='250' ry='140' fill='url(#opg-spill)'/>" +
      "<ellipse cx='400' cy='238' rx='170' ry='9' fill='rgba(0,0,0,.3)'/>" +
      "<rect x='298' y='48' width='204' height='146' rx='12' fill='#1f232a'/>" +
      "<rect x='307' y='57' width='186' height='126' rx='5' fill='url(#opg-glass)'/>" +
      "<circle cx='400' cy='52.5' r='1.8' fill='#4b515b'/>" +
      "<g class='op-scr'><circle cx='318' cy='66' r='2.8' fill='#ff6a4d'/><circle cx='327.5' cy='66' r='2.8' fill='#ffd977'/><circle cx='337' cy='66' r='2.8' fill='#7cc96b'/>" +
      "<rect x='307' y='73' width='186' height='1' fill='rgba(255,255,255,.08)'/>" +
      "<rect x='322' y='160' width='72' height='4' rx='2' fill='rgba(140,245,168,.22)'/><rect x='322' y='169' width='46' height='4' rx='2' fill='rgba(140,245,168,.13)'/></g>" +
      "<rect x='292' y='194' width='216' height='5' rx='2.5' fill='#9aa1ab'/>" +
      "<path d='M268 199 H532 L554 222 Q558 228 550 228 H250 Q242 228 246 222 Z' fill='#dfe3e8'/>" +
      "<path d='M268 199 H532 L535.5 202.5 H264.5 Z' fill='#f6f8fa'/>" +
      "<rect x='372' y='223' width='56' height='3.5' rx='1.75' fill='#b9bfc8'/>";
    var html = "";
    W.rest().forEach(function (w, i) {
      var k = uiKind(w), p = spots[i], top = p[1] < 50;
      html += slot("op-ui op-ui-" + k + (top ? " op-drop" : " op-burst") + " op-bob", p[0], p[1], .95 + i * .09, "<span class='op-w'>" + uiWord(k, w) + "</span>", top ? "" : from(p[0], p[1], C[0], C[1]));
    });
    /* the cursor is on the screen from the start: it is the light the scene opens from */
    html += slot("op-code op-c-screen", 322, 122, 1.75, "<span class='op-w'>" + num(code) + "<i class='op-cur'></i></span>");
    return { art: art, html: html, focus: [329, 128], zoom: 2.7, tc: 1.75, spark: false };
  };

  /* ---- 1.2 words are built: keycaps rain onto a keyboard; an abbreviation gets a key of its own, and a prefix and its
     root land apart, slide together and become one word; the lecture's number is the big key, pressed last */
  function deck() {
    var s = "<path d='M118 262 H682 L722 336 H78 Z' fill='#e8d8b8'/><path d='M118 262 H682 L686 267 H114 Z' fill='#f7eedb'/>";
    for (var r = 0; r < 3; r++) {
      var n = 15 + r, kw = 27 + r * 1.5, gap = 6, y = 271 + r * 17, x0 = 400 - (n * kw + (n - 1) * gap) / 2;
      for (var i = 0; i < n; i++) {
        var mid = r === 0 && i === 7;
        s += "<rect" + (mid ? " class='op-k0'" : "") + " x='" + n2(x0 + i * (kw + gap)) + "' y='" + y + "' width='" + n2(kw) + "' height='12' rx='3' fill='" + (mid ? "#ff6a4d" : "#fffaf0") + "' stroke='" + (mid ? "#d9502f" : "#cdb98f") + "'/>";
      }
    }
    return s;
  }
  SC.keys = function (W, code) {
    var joins = [[232, 70], [568, 70]], abbr = [[194, 160], [606, 160]], free = [[268, 234], [532, 234], [400, 26], [400, 236], [160, 98], [640, 98], [150, 234], [650, 234]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var m = /^([a-z]+)\s*\+\s*([a-z]+)$/i.exec(w), ab = /^[A-Z0-9]{2,5}$/.test(w), p, inner, k = "op-key";
      if (m && joins.length) {
        p = joins.shift(); k += " op-join";
        inner = "<span class='op-w op-cap op-j1'>" + tx(m[1]) + "</span><span class='op-w op-cap op-j2'>" + tx(m[2]) + "</span><span class='op-w op-cap op-jm'><em>" + tx(m[1]) + "</em>" + tx(m[2]) + "</span><i class='op-zap'></i>";
      } else {
        p = ab && abbr.length ? abbr.shift() : free.shift();
        if (ab) k += " op-abbr";
        inner = "<span class='op-w op-cap'>" + tx(w) + "</span>";
      }
      html += slot(k, p[0], p[1], .72 + i * .11, inner);
    });
    /* the big key drops (d), then is pressed as its number arrives (tc) */
    html += slot("op-key op-code op-c-key", 400, 142, 1.4, "<span class='op-w op-cap'>" + num(code) + "</span>") + ring(400, 142);
    return { art: deck(), html: html, focus: [400, 277], zoom: 2.5, tc: 2.3 };
  };

  /* ---- 1.3 careers day: name badges swing in on their lanyards (a job on each), two people talk in speech bubbles
     (typing first), skills are stuck on like stickers; the lecture's number is on the visitor's pass in the middle */
  SC.badges = function (W, code) {
    /* x, the top of the badge (canvas units), the swing it starts with; badges are set at 1.5em, so the cord is y / 15 em */
    var roles = [[244, 70, 22], [556, 62, -20], [672, 30, 16]], says = [[236, 254, "l"], [566, 254, "r"]];
    var stick = [[178, 194, -7], [400, 292, 4], [630, 206, 7], [150, 290, -4], [652, 292, 5], [400, 24, -3], [134, 96, 5], [668, 120, -5]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var d = .85 + i * .13, p;
      if (/(developer|tester|analyst|engineer|designer|manager|administrator|architect|programmer|technician|specialist|scientist)$/i.test(w) && roles.length) {
        p = roles.shift();
        html += slot("op-badge", p[0], 0, d, "<span class='op-w'><i class='op-hole'></i><i class='op-av'>" + oi("person") + "</i><b>" + tx(w) + "</b></span>", ";--cord:" + n2(p[1] / 15) + "em;--sw:" + p[2] + "deg");
      } else if (/[?…]$|^(i'?m|i am|what|how|can|could|would|do|does)\b/i.test(w) && says.length) {
        p = says.shift();
        html += slot("op-say op-say-" + p[2] + lk(w), p[0], p[1], d + .25, "<span class='op-w'><i class='op-dots'><i></i><i></i><i></i></i><b>" + tx(w) + "</b></span>");
      } else {
        p = stick.shift();
        html += slot("op-sticker op-st" + (i % 3), p[0], p[1], d + .1, "<span class='op-w' style='--r:" + p[2] + "deg'><b>" + tx(w) + "</b></span>");
      }
    });
    html += slot("op-badge op-pass", 400, 0, .45, "<span class='op-w'><i class='op-hole'></i>" + num(code) + "<i class='op-stripes'></i></span>", ";--cord:" + n2(84 / 15) + "em;--sw:-14deg") + ring(400, 150);
    return { art: "", html: html, focus: [400, 112], zoom: 2.2, tc: 2.15 };
  };

  /* ---- 2.1 inside the system unit: a motherboard in the dark; its power light comes on, power runs along the
     traces, the parts drop into their sockets with their names on them, and the debug display shows the number */
  var SEG = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
  function seg7(code, x0, y0, z) {
    var s = "", x = x0, k = 0;
    String(code).split("").forEach(function (c) {
      if (c === ".") { s += "<rect class='op-sg on' style='--k:" + (k++) + "' x='" + n2(x - z) + "' y='" + n2(y0 + 27 * z) + "' width='" + n2(4 * z) + "' height='" + n2(4 * z) + "' rx='" + n2(z) + "'/>"; x += 7 * z; return; }
      var R = { a: [3, 0, 12, 3.4], g: [3, 13.3, 12, 3.4], d: [3, 26.6, 12, 3.4], f: [0, 2, 3.4, 12], b: [14.6, 2, 3.4, 12], e: [0, 16, 3.4, 12], c: [14.6, 16, 3.4, 12] };
      "abcdefg".split("").forEach(function (sg) {
        var r = R[sg], on = (SEG[c] || "").indexOf(sg) !== -1;
        s += "<rect class='op-sg" + (on ? " on" : "") + "' style='--k:" + k + "' x='" + n2(x + r[0] * z) + "' y='" + n2(y0 + r[1] * z) + "' width='" + n2(r[2] * z) + "' height='" + n2(r[3] * z) + "' rx='" + n2(1.4 * z) + "'/>";
      });
      k++; x += 24 * z;
    });
    return s;
  }
  /* the width of seg7()'s digits, to centre them */
  function seg7w(code, z) { var w = 0; String(code).split("").forEach(function (c) { w += c === "." ? 7 * z : 24 * z; }); return w - 6 * z; }
  /* a fan: its blades turn about its centre (the group's transform-origin is that point, in the drawing's units) */
  function fan(cx, cy, r) {
    var b = "";
    for (var i = 0; i < 7; i++) b += "<path transform='rotate(" + n2(i * 360 / 7) + ")' d='M-2 " + n2(-r * .25) + " Q" + n2(r * .45) + " " + n2(-r * .55) + " " + n2(r * .3) + " " + n2(-r * .95) + " Q" + n2(-r * .1) + " " + n2(-r * .8) + " " + n2(-r * .3) + " " + n2(-r * .3) + " Z'/>";
    return "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='#12161c' stroke='#3c4757' stroke-width='2'/><g class='op-fan' style='transform-origin:" + cx + "px " + cy + "px'><g transform='translate(" + cx + " " + cy + ")' fill='#8d99aa'>" + b + "</g></g><circle cx='" + cx + "' cy='" + cy + "' r='" + n2(r * .24) + "' fill='#c9d0d8'/>";
  }
  SC.board = function (W, code) {
    var wCPU = W.take(/\bcpu\b|processor/i), wRAM = W.take(/\bram\b|memory/i), wSSD = W.take(/ssd|nvme|hdd/i), wTB = W.take(/^\d+(\.\d+)?\s?(tb|gb)$/i),
      wGPU = W.take(/\bgpu\b|graphics/i), wCache = W.take(/cache/i), wUSB = W.take(/usb|hdmi|\bport/i), wMB = W.take(/motherboard/i);
    var t = function (w, x, y, cls) { return w ? "<text class='op-pt " + (cls || "") + "' x='" + x + "' y='" + y + "'>" + tx(w) + "</text>" : ""; };
    var holes = [[166, 38], [634, 38], [166, 282], [634, 282]].map(function (h) { return "<circle cx='" + h[0] + "' cy='" + h[1] + "' r='6' fill='#0a1c22' stroke='#c9a64e' stroke-width='2'/>"; }).join("");
    var paths = ["M614 232 H560 V180 H548", "M614 232 H556 V214 H476 V196", "M614 232 V250 H568", "M614 232 V206", "M330 172 V186 H262 V196", "M280 120 H246 V108 H178", "M494 173 H478 V152 H380", "M384 222 V230 H300 V236", "M404 100 H380"];
    var pins = "";
    for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) pins += "<circle cx='" + (294 + i * 12) + "' cy='" + (84 + j * 12) + "' r='1.5'/>";
    var art = "<rect x='150' y='22' width='500' height='276' rx='14' fill='#10303a' stroke='#245866' stroke-width='2'/>" + holes +
      "<g class='op-trc2'>" + paths.map(function (d) { return "<path d='" + d + "'/>"; }).join("") + "</g>" +
      "<g class='op-surge'>" + paths.map(function (d, i) { return "<path pathLength='100' style='--k:" + i + "' d='" + d + "'/>"; }).join("") + "</g>" +
      /* the rear ports */
      "<rect x='150' y='40' width='28' height='164' fill='#97a2b0'/><g fill='#0b1015'><rect x='155' y='50' width='18' height='9' rx='1.5'/><rect x='155' y='64' width='18' height='9' rx='1.5'/>" +
      "<rect x='155' y='138' width='18' height='16' rx='2'/><circle cx='164' cy='172' r='4.5'/><circle cx='164' cy='188' r='4.5'/></g>" +
      "<rect class='op-usbc' x='156' y='104' width='16' height='8' rx='4' fill='#0b1015' stroke='#7ff7d0' stroke-width='1.5'/>" +
      /* the CPU socket and the CPU */
      "<rect x='280' y='70' width='100' height='100' rx='7' fill='#0a1f26' stroke='#3f7280' stroke-width='2'/><g fill='#c9a64e' opacity='.55'>" + pins + "</g>" +
      "<g class='op-part op-cpu'><rect x='288' y='78' width='84' height='84' rx='7' fill='#aeb7c2'/><rect x='294' y='84' width='72' height='72' rx='5' fill='#dce2e9'/>" +
      "<rect x='294' y='84' width='72' height='9' rx='4' fill='#eef2f6'/>" + t(wCPU, 330, 128, "big") + "</g>" +
      /* the memory slots and two sticks */
      "<g fill='#081419' stroke='#2c5c68'><rect x='404' y='42' width='12' height='154' rx='2'/><rect x='422' y='42' width='12' height='154' rx='2'/><rect x='440' y='42' width='12' height='154' rx='2'/><rect x='458' y='42' width='12' height='154' rx='2'/></g>" +
      "<g class='op-part op-ram'>" + [402, 438].map(function (x) {
        return "<g><rect x='" + x + "' y='40' width='16' height='158' rx='2' fill='#1d6b4b'/><rect x='" + x + "' y='190' width='16' height='8' fill='#c9a64e'/><g fill='#11161c'>" +
          [50, 84, 118, 152].map(function (y) { return "<rect x='" + (x + 3) + "' y='" + y + "' width='10' height='26' rx='1'/>"; }).join("") + "</g></g>";
      }).join("") + "</g>" +
      /* the chipset */
      "<rect x='494' y='146' width='54' height='54' rx='6' fill='#1b2530'/><path d='M502 156 H540 M502 166 H540 M502 176 H540 M502 186 H540' stroke='#3a4a5a' stroke-width='3'/>" +
      /* the M.2 drive */
      "<rect x='200' y='194' width='12' height='30' rx='2' fill='#081419' stroke='#3f7280'/>" +
      "<g class='op-part op-m2'><rect x='208' y='194' width='176' height='30' rx='4' fill='#1b242e'/><rect x='216' y='199' width='102' height='20' rx='2.5' fill='#e8edf2'/>" +
      t(wSSD, 267, 213, "on-light") + (wTB ? "<rect x='323' y='199' width='44' height='20' rx='2.5' fill='#7ff7d0'/>" + t(wTB, 345, 213, "on-light") : "") +
      "<g class='op-screw'><circle cx='392' cy='209' r='5.5' fill='#c9a64e'/><path d='M389 209 H395 M392 206 V212' stroke='#7a5d1c' stroke-width='1.4'/></g></g>" +
      /* the graphics card */
      "<rect x='196' y='256' width='372' height='8' rx='2' fill='#081419' stroke='#2c5c68'/>" +
      "<g class='op-part op-gpu'><rect x='196' y='234' width='372' height='54' rx='11' fill='#252b35' stroke='#3c4757' stroke-width='2'/><rect x='206' y='234' width='352' height='5' rx='2.5' fill='#34e39b' opacity='.85'/>" +
      fan(298, 262, 21) + fan(466, 262, 21) + t(wGPU, 382, 268, "big") + "</g>" +
      /* the debug display (the lecture's number) and the power light */
      "<rect x='566' y='142' width='80' height='64' rx='7' fill='#05090c' stroke='#2c5c68' stroke-width='1.5'/>" + seg7(code, n2(606 - seg7w(code, 1.4) / 2), 153, 1.4) +
      "<text class='op-pt op-silk op-lbl' x='606' y='136'>Lecture</text>" +
      "<circle class='op-halo' cx='614' cy='232' r='9' fill='rgba(52,227,155,.35)'/><circle cx='614' cy='232' r='5' fill='#34e39b'/>" +
      (wMB ? "<text class='op-pt op-silk op-mb' x='596' y='114'>" + tx(wMB) + "</text>" : "") +
      (wRAM ? lead(560, 78, 454, 70, 1.25) : "") + (wCache ? lead(214, 52, 292, 82, 1.15) : "") + (wUSB ? lead(232, 140, 172, 108, 1.35) : "");
    var html = (wRAM ? slot("op-tag", 560, 78, 1.5, "<span class='op-w'>" + tx(wRAM) + "</span>") : "") +
      (wCache ? slot("op-tag", 214, 52, 1.4, "<span class='op-w'>" + tx(wCache) + "</span>") : "") +
      (wUSB ? slot("op-tag", 232, 140, 1.6, "<span class='op-w'>" + tx(wUSB) + "</span>") : "");
    var free = [[400, 12], [400, 308], [126, 100], [674, 100], [126, 220], [674, 220], [126, 160], [674, 160]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag" + lk(w), p[0], p[1], 1.6 + i * .1, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [614, 232], zoom: 2.4, tc: 1.9 };
  };

  /* ---- 2.2 describing parts: a blueprint draws itself line by line, lines run out from its parts to what each
     one does (processes, stores, supplies...), and the drawing is stamped with the lecture's number */
  SC.blueprint = function (W, code) {
    var D = [rp(330, 40, 140, 250, 8), rp(344, 56, 100, 136, 3), rp(362, 74, 40, 40, 3), cp(382, 94, 15), rp(410, 70, 6, 52, 1), rp(420, 70, 6, 52, 1),
      rp(350, 148, 90, 15, 2), rp(344, 234, 78, 44, 3), cp(383, 256, 13), rp(432, 226, 30, 52, 2), "M436 244 H458 M436 260 H458", "M352 234 C 336 214, 336 202, 356 192",
      "M492 40 V290 M486 40 H498 M486 290 H498 M488.5 48 L492 40 L495.5 48 M488.5 282 L492 290 L495.5 282", "M330 304 H470 M330 298 V310 M470 298 V310"];
    var art = "<g class='op-bp'>" + D.map(function (d, i) { return "<path class='op-ln' pathLength='1' style='--k:" + i + "' d='" + d + "'/>"; }).join("") +
      "<g class='op-fanbp' style='transform-origin:382px 94px'><path d='M382 82 V106 M370 94 H394'/></g></g>";
    var spots = [[/process/i, 590, 70, 384, 92], [/connected to|plugged/i, 590, 140, 440, 155], [/\bstores?\b|saves/i, 590, 250, 462, 250], [/mounted on|inserted/i, 210, 124, 362, 110], [/suppl/i, 210, 256, 344, 256]];
    var html = "", n = 0;
    spots.forEach(function (s) {
      var w = W.take(s[0]);
      if (!w) return;
      art += lead(s[1], s[2], s[3], s[4], 1.25 + n * .14);
      html += slot("op-note" + lk(w), s[1], s[2], 1.45 + n * .14, "<span class='op-w'><b>" + tx(w) + "</b></span>");
      n++;
    });
    var free = [[210, 190], [590, 196], [400, 18], [210, 300], [590, 302], [126, 160], [674, 160], [400, 312]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-note op-free" + lk(w), p[0], p[1], 1.6 + i * .14, "<span class='op-w'><b>" + tx(w) + "</b></span>"); });
    html += slot("op-code op-c-stamp", 214, 52, 2.25, "<span class='op-w'>" + num(code) + "</span>") + ring(214, 52);
    return { art: art, html: html, focus: [382, 94], zoom: 2.6, tc: 2.25, spark: "cross", bg: "none" };
  };

  /* ---- 2.3 reading specifications: a split-flap board flips through letters until each line reads one of the
     lecture's words; the number rolls in at the top, beside three laptops being compared */
  function flaps(text, rnd) {
    var LET = "ABCDEFGHJKLMNPRSTUVWXYZ", DIG = "0123456789", cells = "";
    String(text).split("").forEach(function (c, i) {
      if (c === " ") { cells += "<i class='op-fc sp'></i>"; return; }
      var pool = /\d/.test(c) ? DIG : LET, strip = "<span></span>";
      for (var k = 0; k < 3; k++) strip += "<span>" + pool.charAt(Math.floor(rnd() * pool.length)) + "</span>";
      cells += "<i class='op-fc'><i style='--c:" + i + "'>" + strip + "<span>" + tx(c) + "</span></i></i>";
    });
    return cells;
  }
  SC.flaps = function (W, code) {
    var rnd = seeded(String(code).charCodeAt(0) * 977 + String(code).charCodeAt(2) * 131), html = "";
    var art = "<rect x='136' y='22' width='528' height='284' rx='14' fill='#0b0f14' stroke='#2d3846' stroke-width='2'/>" +
      "<rect x='146' y='32' width='508' height='44' rx='8' fill='#121922'/>" +
      [[486, .8], [540, 1], [600, 1.2]].map(function (l, i) {
        return "<g transform='translate(" + l[0] + " 58) scale(" + l[1] + ")'><rect x='-16' y='-14' width='32' height='21' rx='2.5' fill='none' stroke='#9cf2cf' stroke-width='2'/><path d='M-21 10 H21' stroke='#9cf2cf' stroke-width='2.4' stroke-linecap='round'/>" +
          "<rect class='op-meter' style='--k:" + i + "' x='-10' y='-8' width='20' height='4' rx='2' fill='#34e39b'/></g>";
      }).join("");
    W.rest().forEach(function (w, r) {
      var y = 100 + r * 26.5, d = .7 + r * .1;
      art += "<circle class='op-rowled' style='--d:" + n2(d + .45) + "s' cx='160' cy='" + y + "' r='3.5'/>";
      /* a line longer than the board holds (20 flaps) is set smaller, so that it still fits */
      var fz = w.length > 20 ? Math.max(.5, 20 / w.length) : 1;
      html += slot("op-flaprow", 174, y, d, "<span class='op-w' style='--r0:" + n2(d) + "s" + (fz < 1 ? ";font-size:" + n2(fz) + "em" : "") + "'>" + flaps(w, rnd) + "</span>");
    });
    html += slot("op-code op-c-flap", 158, 54, 1.95, "<span class='op-w' style='--r0:1.95s'><small>Lecture</small><span class='op-big'>" + flaps(code, rnd) + "</span></span>");
    return { art: art, html: html, focus: [160, 100], zoom: 2.4, tc: 1.95 };
  };

  /* ---- 3.1 the layers of software: slabs drop and stack up from the hardware (firmware, drivers, the operating
     system, the applications); a crack in one is mended with a patch, and it is up to date; the number lands on top */
  function slab(cy, cols, i) {
    var cx = 400, a = 120, b = 24, t = 22;
    var top = (cx - a) + "," + cy + " " + cx + "," + (cy - b) + " " + (cx + a) + "," + cy + " " + cx + "," + (cy + b);
    var left = (cx - a) + "," + cy + " " + cx + "," + (cy + b) + " " + cx + "," + (cy + b + t) + " " + (cx - a) + "," + (cy + t);
    var right = cx + "," + (cy + b) + " " + (cx + a) + "," + cy + " " + (cx + a) + "," + (cy + t) + " " + cx + "," + (cy + b + t);
    return "<g class='op-slab' style='--i:" + i + "'><polygon points='" + left + "' fill='" + cols[1] + "'/><polygon points='" + right + "' fill='" + cols[2] + "'/><polygon points='" + top + "' fill='" + cols[0] + "'/>";
  }
  SC.stack = function (W, code) {
    var C = [["#3b4152", "#2a2f3c", "#20242e"], ["#ff9b7c", "#e8714f", "#c85a3b"], ["#ffe07a", "#e8bd2f", "#c49a17"], ["#73e3cb", "#2ec4a6", "#1d9f86"], ["#b8abff", "#8f7bff", "#735de6"]];
    var Y = [240, 210, 180, 150, 120];
    var wFirm = W.take(/firmware|bios/i), wDrv = W.take(/driver/i), wOS = W.take(/operating system|\bos\b/i), wPatch = W.take(/^patch(es)?$/i), wUp = W.take(/up to date|updated/i);
    var art = "<ellipse cx='400' cy='292' rx='150' ry='12' fill='rgba(20,8,60,.35)'/>";
    Y.forEach(function (cy, i) {
      art += slab(cy, C[i], i);
      /* the hardware: a chip and its tracks on the bottom slab */
      if (i === 0) art += "<g fill='none' stroke='#6c7590' stroke-width='1.3' opacity='.9'><polygon points='370,240 400,234 430,240 400,246' fill='#1a1d26'/><path d='M340 234 L370 240 M430 240 L460 246 M400 246 L400 256 M400 234 L400 224'/></g>";
      if (i === 3) art += "<path class='op-crack' pathLength='1' d='M430 140 L442 148 L436 154 L450 160 L445 166' fill='none' stroke='#0b4a3f' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/>";
      if (i === 4) art += "<g class='op-apps'>" + [[366, 112, "#ff7a59"], [389, 104, "#ffd23f"], [412, 112, "#2ec4a6"], [435, 104, "#ffffff"]].map(function (a, k) {
        return "<rect style='--k:" + k + "' x='" + (a[0] - 9) + "' y='" + (a[1] - 18) + "' width='18' height='18' rx='5' fill='" + a[2] + "'/>";
      }).join("") + "</g>";
      art += "</g>";
    });
    var html = "";
    [[wFirm, 1, "l"], [wDrv, 2, "r"], [wOS, 3, "l"]].forEach(function (g) {
      if (!g[0]) return;
      var y = Y[g[1]] + 12, left = g[2] === "l";
      art += "<path class='op-lead' pathLength='1' style='--d:" + n2(1.0 + g[1] * .2) + "s' d='M" + (left ? 262 : 538) + " " + y + " H" + (left ? 280 : 520) + "'/>";
      html += slot("op-tag op-t" + g[2] + lk(g[0]), left ? 262 : 538, y, 1.1 + g[1] * .2, "<span class='op-w'>" + tx(g[0]) + "</span>");
    });
    if (wPatch) html += slot("op-patch", 442, 153, 1.85, "<span class='op-w'><b>" + tx(wPatch) + "</b></span>");
    if (wUp) html += slot("op-uptodate" + lk(wUp), 560, 116, 2.1, "<span class='op-w'>" + oi("check") + "<b>" + tx(wUp) + "</b></span>");
    var free = [[262, 104, "l"], [538, 262, "r"], [262, 276, "l"], [538, 76, "r"], [262, 40, "l"], [538, 300, "r"], [262, 304, "l"], [538, 38, "r"]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner = /^compil/i.test(w) ? "<b>" + tx(w) + "</b><i class='op-cmp'><i>{ }</i><i>01</i></i>" : "<b>" + tx(w) + "</b>";
      html += slot("op-tag op-t" + p[2] + " op-free" + lk(w), p[0], p[1], 1.6 + i * .12, "<span class='op-w'>" + inner + "</span>");
    });
    html += slot("op-code op-c-top", 400, 44, 2.2, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 50);
    return { art: art, html: html, focus: [400, 252], zoom: 2.4, tc: 2.2 };
  };

  /* ---- 3.2 the language on screen: a Settings window opens from the dock; the path is typed, a pointer ticks a
     checkbox and turns on Dark mode, and the window goes dark in a circle from the switch; a dialog box asks to save */
  SC.gui = function (W, code) {
    var wPath = W.take(/settings\s*>|^go to\b/i), wDark = W.take(/dark mode/i), wCheck = W.take(/checkbox|check box/i), wDlg = W.take(/dialog/i),
      wBtn = W.take(/^select\b|^(save|ok|open|cancel)$/i), wOS = W.take(/android|\bios\b|windows|macos|linux/i), wGUI = W.take(/\bgui\b/i), wRuns = wOS ? W.take(/^runs on$/i) : null;
    function win(dark) {
      var c = dark ? { bg: "#1c1633", bar: "#2a2150", side: "#231c42", line: "#3a3066", ink: "#f3efff", mut: "#a59cd2", box: "#3a3066" } : { bg: "#fffdf8", bar: "#efe9fd", side: "#f6f2fe", line: "#e3dcf7", ink: "#231a4d", mut: "#8f86b8", box: "#ffffff" };
      var t = function (w, x, y, cls) { return w ? "<text class='op-wt " + (cls || "") + "' x='" + x + "' y='" + y + "' fill='" + c.ink + "'>" + tx(w) + "</text>" : ""; };
      return "<rect x='236' y='30' width='328' height='240' rx='14' fill='" + c.bg + "'/>" +
        "<path d='M236 44 Q236 30 250 30 H550 Q564 30 564 44 V56 H236 Z' fill='" + c.bar + "'/>" +
        "<circle cx='253' cy='43' r='4.6' fill='#ff5f57'/><circle cx='268' cy='43' r='4.6' fill='#ffbd2e'/><circle cx='283' cy='43' r='4.6' fill='#28c840'/>" +
        "<rect x='236' y='56' width='328' height='26' fill='" + c.side + "'/><rect x='236' y='82' width='328' height='1' fill='" + c.line + "'/>" +
        "<g class='op-typed'>" + t(wPath, 248, 74, "mono") + "</g>" +
        "<path d='M236 83 H316 V256 Q316 270 302 270 H250 Q236 270 236 256 Z' fill='" + c.side + "'/>" +
        [104, 128, 152, 176].map(function (y, i) { return "<rect x='248' y='" + y + "' width='" + [52, 40, 46, 34][i] + "' height='8' rx='4' fill='" + (i === 1 ? "#7b61ff" : c.line) + "'/>"; }).join("") +
        "<text class='op-wt op-wnum' x='332' y='118' fill='" + c.ink + "'><tspan class='op-wl' fill='" + c.mut + "'>Lecture </tspan>" + tx(code) + "</text>" +
        "<rect x='332' y='138' width='15' height='15' rx='3.5' fill='" + c.box + "' stroke='" + (dark ? "#8f7bff" : "#b9aee6") + "' stroke-width='1.6'/>" +
        "<rect class='op-tickbox' x='332' y='138' width='15' height='15' rx='3.5' fill='#7b61ff'/><path class='op-tick' pathLength='1' d='M335.5 145.5 L338.8 149 L344 142' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/>" +
        t(wCheck, 356, 151) +
        "<rect x='332' y='172' width='30' height='16' rx='8' fill='" + (dark ? "#7b61ff" : c.line) + "'/><circle class='op-knob' cx='" + (dark ? 354 : 340) + "' cy='180' r='6' fill='#fff'/>" +
        t(wDark, 372, 185) +
        "<rect x='332' y='208' width='150' height='8' rx='4' fill='" + c.line + "'/><rect x='332' y='226' width='108' height='8' rx='4' fill='" + c.line + "'/>";
    }
    var art = "<rect x='330' y='292' width='140' height='26' rx='10' fill='rgba(255,255,255,.18)'/>" +
      [[348, "#ff7a59"], [374, "#2ec4a6"], [400, "#ffd23f"], [426, "#4f8cff"], [452, "#ffffff"]].map(function (d) { return "<rect" + (d[0] === 400 ? " class='op-dockon'" : "") + " x='" + (d[0] - 8) + "' y='297' width='16' height='16' rx='4.5' fill='" + d[1] + "'/>"; }).join("") +
      (wOS ? "<g class='op-phone'><rect x='590' y='110' width='72' height='146' rx='14' fill='#1d1533'/><rect x='596' y='118' width='60' height='130' rx='9' fill='#3ddc84'/>" +
        "<rect x='614' y='122' width='24' height='5' rx='2.5' fill='#1d1533'/><text class='op-wt op-os' x='626' y='190'>" + tx(wOS) + "</text></g>" : "") +
      "<g class='op-win'><rect x='244' y='40' width='328' height='240' rx='14' fill='rgba(20,8,60,.28)'/><g class='op-light'>" + win(false) + "</g><g class='op-dark'>" + win(true) + "</g>" +
      "<g class='op-dlg'><rect x='384' y='196' width='176' height='70' rx='10' fill='#2a2150' stroke='#8f7bff' stroke-width='1.5'/>" +
      (wDlg ? "<text class='op-wt op-dt' x='398' y='217' fill='#f3efff'>" + tx(wDlg) + "</text>" : "") +
      "<rect x='398' y='228' width='90' height='6' rx='3' fill='#3a3066'/>" +
      "<g class='op-okbtn'><rect x='" + (wBtn ? 452 : 494) + "' y='241' width='" + (wBtn ? 96 : 54) + "' height='18' rx='9' fill='#7b61ff'/>" + (wBtn ? "<text class='op-wt op-bt' x='500' y='254' fill='#fff'>" + tx(wBtn) + "</text>" : "") + "</g></g></g>" +
      "<g class='op-ptr'><path d='M0 0 L0 22 L6 16.5 L10.5 26 L14.5 24.2 L10.2 15 L18 15 Z' fill='#fff' stroke='#1b1236' stroke-width='2' stroke-linejoin='round'/></g>";
    var html = "";
    if (wGUI) { art += lead(178, 58, 236, 58, 1.0); html += slot("op-tag", 178, 58, 1.15, "<span class='op-w'>" + tx(wGUI) + "</span>"); }
    if (wRuns) html += slot("op-tag op-runs", 626, 88, 1.4, "<span class='op-w'>" + tx(wRuns) + "</span>");
    var free = [[166, 140], [166, 204], [166, 266], [632, 292], [632, 40], [400, 12], [126, 100], [674, 180]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag op-free" + lk(w), p[0], p[1], 1.3 + i * .12, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [400, 305], zoom: 2.3, tc: 2.05 };
  };

  /* ---- 3.3 installing software: a box opens, its files fly over to a laptop and are copied, the progress bar fills to
     100%, the requirements are ticked, and the software is installed in a burst of confetti */
  SC.install = function (W, code) {
    var wSteps = W.take(/first.*finally|^first\b/i), wCopy = W.take(/copied|copy/i), wDone = W.take(/is installed|^installed$/i), wReq = W.take(/requirement/i), wFree = W.take(/freemium|price/i);
    /* the files' flight: a parabola from the box to the screen */
    var art = "<ellipse cx='256' cy='256' rx='92' ry='9' fill='rgba(20,8,60,.3)'/><ellipse cx='550' cy='218' rx='124' ry='8' fill='rgba(20,8,60,.3)'/>" +
      /* the box */
      "<polygon points='290,150 320,128 320,228 290,250' fill='#d9a91a'/><polygon points='190,150 290,150 290,250 190,250' fill='#ffd23f'/>" +
      "<rect x='190' y='212' width='100' height='14' fill='#6b4ff0'/><polygon points='290,212 320,190 320,204 290,226' fill='#5638d6'/>" +
      "<polygon points='190,150 220,128 320,128 290,150' fill='#3d2a8c'/>" +
      "<g class='op-lid'><polygon points='190,150 220,128 320,128 290,150' fill='#ffe27a'/><polygon points='190,150 220,128 223,130 194,151.5' fill='#fff1b8'/></g>" +
      /* the laptop */
      "<rect x='456' y='60' width='188' height='132' rx='10' fill='#1d1533'/><rect x='464' y='68' width='172' height='116' rx='5' fill='#f8f6ff'/>" +
      "<path d='M464 73 Q464 68 469 68 H631 Q636 68 636 73 V84 H464 Z' fill='#e6e0fb'/><circle cx='474' cy='76' r='2.6' fill='#ff5f57'/><circle cx='482' cy='76' r='2.6' fill='#ffbd2e'/><circle cx='490' cy='76' r='2.6' fill='#28c840'/>" +
      "<path d='M440 192 H660 L676 210 Q678 214 672 214 H428 Q422 214 424 210 Z' fill='#d8d2ee'/><rect x='520' y='209' width='60' height='3' rx='1.5' fill='#b3aad6'/>" +
      "<g class='op-bar2'><rect x='480' y='140' width='140' height='10' rx='5' fill='#e6e0fb'/><rect class='op-fill' x='480' y='140' width='140' height='10' rx='5' fill='#6b4ff0'/></g>" +
      "<g class='op-done'><circle cx='550' cy='108' r='17' fill='#2ec4a6'/><path class='op-donetick' pathLength='1' d='M542 108 L548 114 L559 102' fill='none' stroke='#fff' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/>" +
      (wDone ? "<text class='op-wt op-dn' x='550' y='170'>" + tx(wDone) + "</text>" : "") + "</g>" +
      "<path class='op-arc' d='M254 126 Q 400 -14 550 104' fill='none' stroke='rgba(255,255,255,.4)' stroke-width='2.2' stroke-linecap='round' stroke-dasharray='1 9'/>" +
      [0, 1, 2, 3, 4].map(function (k) {
        return "<g transform='translate(254 126)'><g class='op-file' style='--k:" + k + "'><path d='M-7 -9 H3 L8 -4 V9 H-7 Z' fill='#fff' stroke='#6b4ff0' stroke-width='1.6'/><path d='M-3 -1 H4 M-3 3 H4' stroke='#6b4ff0' stroke-width='1.4'/></g></g>";
      }).join("");
    var html = slot("op-pct", 550, 112, .9, "<span class='op-w'></span>") + slot("op-code op-c-box", 240, 182, 1.9, "<span class='op-w'>" + num(code) + "</span>") + ring(240, 182);
    if (wCopy) html += slot("op-tag op-cap2", 400, 92, 1.2, "<span class='op-w'>" + tx(wCopy) + "</span>");
    if (wReq) html += slot("op-req", 396, 238, 1.05, "<span class='op-w'><b>" + tx(wReq) + "</b><i></i><i></i><i></i></span>");
    if (wSteps) html += slot("op-tag op-steps" + lk(wSteps), 566, 248, 1.35, "<span class='op-w'>" + tx(wSteps) + "</span>");
    if (wFree) html += slot("op-price", 236, 292, 1.5, "<span class='op-w'><i></i>" + tx(wFree) + "</span>");
    var conf = "";
    for (var i = 0; i < 20; i++) {
      var a = (i / 20) * Math.PI * 2 + .3, r = 7 + (i % 3) * 3.4;
      conf += "<i style='--tx:" + n2(Math.cos(a) * r) + "em;--ty:" + n2(Math.sin(a) * r * .7 - 2.5) + "em;--rot:" + (i * 47 % 360 + 180) + "deg;--c:" + ["#ffd23f", "#ff7a59", "#2ec4a6", "#ffffff", "#8f7bff"][i % 5] + "'></i>";
    }
    html += slot("op-confetti", 550, 108, 2.38, conf);
    var free = [[168, 50], [612, 292], [640, 38], [400, 300], [168, 300], [400, 18], [126, 170], [674, 140]];
    W.rest().forEach(function (w, i) { var p = free[i]; html += slot("op-tag op-feat" + lk(w), p[0], p[1], 1.45 + i * .12, "<span class='op-w'>" + tx(w) + "</span>"); });
    return { art: art, html: html, focus: [255, 139], zoom: 2.4, tc: 1.9 };
  };

  /* ---- 4.1 number systems: ones and zeros rain down; in the middle, bits roll and lock into a binary number under
     its place values, while a hexadecimal number, a colour code, a file permission and a power arrive around it; the
     number lands last */
  SC.binary = function (W, code) {
    var rnd = seeded(4099 + String(code).charCodeAt(0));
    var wBin = W.take(/^(0b)?[01]{2,8}₂?$/), wPV = wBin ? W.take(/place value/i) : null;
    var art = "", html = "";
    if (wBin) {
      var digits = wBin.replace(/^0b/, "").replace(/₂$/, "").split(""), n = digits.length, tw = 46, gap = 10, x0 = 400 - (n * tw + (n - 1) * gap) / 2;
      digits.forEach(function (dg, i) {
        var x = x0 + i * (tw + gap) + tw / 2, strip = "";
        for (var k = 0; k < 5; k++) strip += "<span>" + (rnd() < .5 ? "0" : "1") + "</span>";
        html += slot("op-pv" + (dg === "1" ? " on" : ""), x, 84, 1.2 + i * .1, "<span class='op-w'>" + Math.pow(2, n - 1 - i) + "</span>");
        html += slot("op-bit" + (dg === "1" ? " on" : ""), x, 134, .62 + i * .13, "<span class='op-w'><i>" + strip + "<span>" + dg + "</span></i></span>");
      });
      if (/₂$/.test(wBin)) html += slot("op-base2", x0 + n * (tw + gap) - 2, 158, 1.3, "<span class='op-w'>₂</span>");
      if (wPV) {
        art += "<path class='op-brace' pathLength='1' d='M" + n2(x0 + 2) + " 68 V61 H" + n2(x0 + n * tw + (n - 1) * gap - 2) + " V68'/>";
        html += slot("op-pvl", 400, 44, 1.45, "<span class='op-w'>" + tx(wPV) + "</span>");
      }
    }
    var free = [[178, 96], [622, 96], [168, 178], [632, 178], [198, 262], [602, 262], [400, 16], [400, 304]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner, k = "op-num op-burst";
      if (/^#[0-9a-f]{6}$/i.test(w)) { k += " op-swatch"; inner = "<i style='--sw:" + w + "'></i><b>" + tx(w) + "</b>"; }
      else if (/^chmod\b/i.test(w)) { k += " op-term"; inner = "<i>$</i><b>" + w.split("").map(function (c, j) { return "<span style='--j:" + j + "'>" + tx(c) + "</span>"; }).join("") + "</b><i class='op-cur'></i>"; }
      else if (/^0x[0-9a-f]+$/i.test(w)) inner = "<i>" + tx(w.slice(0, 2)) + "</i><b>" + tx(w.slice(2)) + "</b>";
      else if (/^bits?$/i.test(w)) { k += " op-onebit"; inner = "<i class='op-bt'><i>0</i><i>1</i></i><b>" + tx(w) + "</b>"; }
      else if (/^\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(w)) { k += " op-pow"; inner = "<b>" + tx(w) + "</b>"; }
      else inner = "<b>" + tx(w) + "</b>";
      html += slot(k + lk(w), p[0], p[1], .95 + i * .12, "<span class='op-w'>" + inner + "</span>", from(p[0], p[1], 400, 134));
    });
    var cy = wBin ? 246 : 160;
    html += slot("op-code op-c-big", 400, cy, 1.95, "<span class='op-w'>" + num(code) + "</span>") + ring(400, cy + 6);
    return { art: art, html: html, focus: [400, 134], zoom: 2.5, tc: 1.95, bg: "rain" };
  };

  /* ---- 4.2 bits and bytes: eight tiles roll into the bits of a byte (from the lecture's hex word, such as 0x41); one
     tile is a bit, four are a nibble, eight are a byte; the byte becomes its decimal value and its ASCII character,
     while the units, the speeds and the Unicode code point arrive around it; the number lands last */
  SC.byte = function (W, code) {
    var rnd = seeded(8191 + String(code).charCodeAt(2));
    var wBit = W.take(/^bits?$/i), wNib = W.take(/^nibbles?$/i), wByte = W.take(/^bytes?$/i), wHex = W.take(/^0x[0-9a-f]{2}$/i);
    var val = wHex ? parseInt(wHex.slice(2), 16) : 255, bits = ("00000000" + val.toString(2)).slice(-8);
    var tw = 44, gap = 8, x0 = 400 - (8 * tw + 7 * gap) / 2, cx = function (i) { return x0 + i * (tw + gap) + tw / 2; };
    var art = "", html = "";
    bits.split("").forEach(function (dg, i) {
      var strip = "";
      for (var k = 0; k < 5; k++) strip += "<span>" + (rnd() < .5 ? "0" : "1") + "</span>";
      html += slot("op-bit" + (dg === "1" ? " on" : ""), cx(i), 118, .55 + i * .07, "<span class='op-w'><i>" + strip + "<span>" + dg + "</span></i></span>");
    });
    /* one tile: a bit; the right four: a nibble; all eight: a byte */
    if (wBit) { art += lead(cx(0), 78, cx(0), 86, 1.2); html += slot("op-pvl", cx(0), 64, 1.25, "<span class='op-w'>" + tx(wBit) + "</span>"); }
    if (wNib) {
      art += "<path class='op-lead' pathLength='1' style='--d:1.45s' d='M" + n2(cx(4) - 22) + " 86 V78 H" + n2(cx(7) + 22) + " V86'/>";
      html += slot("op-pvl", n2((cx(4) + cx(7)) / 2), 64, 1.5, "<span class='op-w'>" + tx(wNib) + "</span>");
    }
    if (wByte) {
      art += "<path class='op-lead' pathLength='1' style='--d:1.7s' d='M" + n2(cx(0) - 22) + " 152 V160 H" + n2(cx(7) + 22) + " V152'/>";
      html += slot("op-pvl", 400, 174, 1.75, "<span class='op-w'>" + tx(wByte) + "</span>");
    }
    /* the byte as a number and, when it is a printable ASCII code, as a character */
    if (wHex) {
      var ch = val >= 33 && val <= 126 ? String.fromCharCode(val) : null;
      html += slot("op-num op-burst", ch ? 300 : 360, 212, 1.85, "<span class='op-w'><i>" + tx(wHex.slice(0, 2)) + "</i><b>" + tx(wHex.slice(2).toUpperCase()) + "</b></span>", from(ch ? 300 : 360, 212, 400, 118)) +
        slot("op-eqs", ch ? 352 : 412, 212, 1.95, "<span class='op-w'>=</span>") +
        slot("op-num op-burst", ch ? 400 : 455, 212, 2.0, "<span class='op-w'><b>" + val + "</b></span>", from(ch ? 400 : 455, 212, 400, 118));
      if (ch) html += slot("op-eqs", 448, 212, 2.1, "<span class='op-w'>=</span>") + slot("op-glyph", 500, 212, 2.15, "<span class='op-w'>" + tx(ch) + "</span>");
    }
    var free = [[262, 24], [538, 24], [206, 256], [592, 256], [400, 24], [168, 300], [632, 300], [120, 160]];
    W.rest().forEach(function (w, i) {
      var p = free[i], inner = "<b>" + tx(w) + "</b>", k = "op-num op-burst", m = /^U\+([0-9A-F]{4,5})$/i.exec(w);
      if (m) {
        var cp = parseInt(m[1], 16);
        if (cp > 31 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF)) { k += " op-cp"; inner = "<i dir='auto'>" + tx(String.fromCodePoint(cp)) + "</i><b>" + tx(w.toUpperCase()) + "</b>"; }
      } else if (/[MGK]bps$/i.test(w)) { k += " op-speed"; inner = "<i class='op-gauge'></i><b>" + tx(w) + "</b>"; }
      html += slot(k + lk(w), p[0], p[1], 1.0 + i * .12, "<span class='op-w'>" + inner + "</span>", from(p[0], p[1], 400, 118));
    });
    html += slot("op-code op-c-big op-c-low", 400, 284, 2.3, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 288);
    return { art: art, html: html, focus: [cx(0), 118], zoom: 2.5, tc: 2.3, bg: "rain" };
  };

  /* ---- 4.3 algorithms and flowcharting: a glowing decision diamond opens the stage; a terminator, an input
     parallelogram, a Yes process branch and a No iteration loop draw themselves out line by line around it,
     populated with the lecture's own terms; the lecture number lands last */
  SC.flowchart = function (W, code) {
    var wAlg = W.take(/^algorithm$/i);
    var wCond = W.take(/^condition$/i) || W.take(/decision|selection/i);
    var wIter = W.take(/^iteration$/i) || W.take(/loop|repeat/i);
    var wSeq = W.take(/^sequence$/i) || W.take(/process|step/i);
    var wVar = W.take(/^variable$/i) || W.take(/←/);
    var wPseudo = W.take(/^pseudocode$/i) || W.take(/if|repeat/i);
    var art =
      "<defs><radialGradient id='opg-fc'><stop offset='0' stop-color='#7dd3fc' stop-opacity='.34'/><stop offset='1' stop-color='#7dd3fc' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='154' rx='260' ry='126' fill='url(#opg-fc)'/>" +
      /* Top terminator (Start) -> Input parallelogram -> Decision diamond */
      "<path class='op-fc-sh' pathLength='1' style='--d:.45s' d='" + rp(334, 24, 132, 30, 15) + "'/>" +
      "<path class='op-fc-ln' pathLength='1' style='--d:.68s' d='M400 54 V74'/>" +
      "<path class='op-fc-sh' pathLength='1' style='--d:.78s' d='M338 74 H474 L462 104 H326 Z'/>" +
      "<path class='op-fc-ln' pathLength='1' style='--d:.96s' d='M400 104 V120'/>" +
      /* Center decision diamond */
      "<path class='op-fc-sh op-fc-dia' pathLength='1' style='--d:.35s' d='M400 120 L468 156 L400 192 L332 156 Z'/>" +
      /* Yes branch (left) -> Process rectangle */
      "<path class='op-fc-ln op-fc-yes' pathLength='1' style='--d:1.12s' d='M332 156 H244 V186'/>" +
      "<path class='op-fc-sh op-fc-yes' pathLength='1' style='--d:1.28s' d='" + rp(184, 186, 120, 34, 6) + "'/>" +
      /* No branch (right) -> Loop arc back to Input parallelogram */
      "<path class='op-fc-ln op-fc-loop' pathLength='1' style='--d:1.22s' d='M468 156 H556 V89 H472'/>" +
      "<circle class='op-lead-dot' style='--d:1.52s' cx='472' cy='89' r='3.6'/>" +
      /* Down connector into Lecture 4.3 terminator */
      "<path class='op-fc-ln' pathLength='1' style='--d:1.68s' d='M400 192 V226'/>";

    var html = "";
    if (wAlg) html += slot("op-num op-fc-top op-burst", 400, 39, .54, "<span class='op-w'><b>" + tx(wAlg) + "</b></span>", from(400, 39, 400, 156));
    if (wCond) html += slot("op-pvl op-fc-lbl", 400, 156, .62, "<span class='op-w'>" + tx(wCond) + "</span>");
    if (wSeq) html += slot("op-num op-fc-chip op-fc-c-yes op-burst", 244, 203, 1.38, "<span class='op-w'><b>" + tx(wSeq) + "</b></span>", from(244, 203, 400, 156));
    if (wIter) html += slot("op-num op-fc-chip op-fc-c-loop op-burst", 556, 124, 1.46, "<span class='op-w'><i>↻</i><b>" + tx(wIter) + "</b></span>", from(556, 124, 400, 156));
    if (wVar) html += slot("op-num op-fc-top op-burst", 400, 89, .92, "<span class='op-w'><b>" + tx(wVar) + "</b></span>", from(400, 89, 400, 156));
    if (wPseudo) html += slot("op-num op-term op-burst", 564, 203, 1.56, "<span class='op-w'><i>IF</i><b>" + tx(wPseudo) + "</b></span>", from(564, 203, 400, 156));

    var free = [[218, 86], [582, 42], [218, 266], [582, 266], [234, 38], [160, 156], [640, 156]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.05 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 156));
    });
    html += slot("op-code op-c-big op-c-low", 400, 268, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 272);
    return { art: art, html: html, focus: [400, 156], zoom: 2.5, tc: 2.05, bg: "rain" };
  };

  /* ---- 5.1 conversions & base arithmetic: three glowing base pillars (2 · 8 · 16) linked by carry/borrow arcs
     around a live columnar calculation grid; the lecture's own words settle around the grid and 5.1 arrives last */
  SC.arith = function (W, code) {
    var wCarry = W.take(/^carry$/i) || W.take(/add/i);
    var wBorrow = W.take(/^borrow$/i) || W.take(/subtract/i);
    var wOct = W.take(/^octal$/i) || W.take(/8/);
    var wHex = W.take(/^hexadecimal$/i) || W.take(/^hex$/i);
    var wBin = W.take(/^binary$/i);
    var wCheck = W.take(/check|decimal/i);
    var art =
      "<defs><radialGradient id='opg-ar'><stop offset='0' stop-color='#fde68a' stop-opacity='.28'/><stop offset='1' stop-color='#fde68a' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='260' ry='120' fill='url(#opg-ar)'/>" +
      /* Center columnar arithmetic card */
      "<path class='op-ar-card' pathLength='1' style='--d:.35s' d='" + rp(296, 56, 208, 134, 14) + "'/>" +
      /* Carry / borrow jump arcs across the top of the card */
      "<path class='op-ar-arc' pathLength='1' style='--d:.78s' d='M456 88 Q430 56 404 88'/>" +
      "<path class='op-ar-arc' pathLength='1' style='--d:.95s' d='M404 88 Q378 56 352 88'/>" +
      "<circle class='op-ar-dot' style='--d:.95s' cx='404' cy='88' r='3.5'/>" +
      "<circle class='op-ar-dot' style='--d:1.12s' cx='352' cy='88' r='3.5'/>" +
      /* Divider rule inside the calculation card */
      "<path class='op-ar-bar' pathLength='1' style='--d:.62s' d='M324 148 H476'/>" +
      /* Base bridge tracks left (base 8) and right (base 16) */
      "<path class='op-ar-ln' pathLength='1' style='--d:.84s' d='M296 122 H218'/>" +
      "<path class='op-ar-ln' pathLength='1' style='--d:.84s' d='M504 122 H582'/>" +
      "<path class='op-ar-pill' pathLength='1' style='--d:1.0s' d='" + rp(142, 102, 76, 40, 10) + "'/>" +
      "<path class='op-ar-pill' pathLength='1' style='--d:1.0s' d='" + rp(582, 102, 76, 40, 10) + "'/>" +
      /* Calculation glyphs inside SVG */
      "<g class='op-ar-txt'>" +
        "<text x='352' y='114'>1</text><text x='384' y='114'>0</text><text x='416' y='114'>1</text><text x='448' y='114'>1</text>" +
        "<text class='op-ar-op' x='326' y='138'>+</text><text x='352' y='138'>0</text><text x='384' y='138'>1</text><text x='416' y='138'>1</text><text x='448' y='138'>1</text>" +
        "<text class='op-ar-res' x='336' y='174'>1</text><text class='op-ar-res' x='364' y='174'>0</text><text class='op-ar-res' x='392' y='174'>0</text><text class='op-ar-res' x='420' y='174'>1</text><text class='op-ar-res' x='448' y='174'>0</text>" +
        "<text class='op-ar-base' x='180' y='127'>BASE 8</text><text class='op-ar-base' x='620' y='127'>BASE 16</text>" +
      "</g>";

    var html = "";
    if (wBin) html += slot("op-num op-burst", 400, 32, .56, "<span class='op-w'><i>2</i><b>" + tx(wBin) + "</b></span>", from(400, 32, 400, 132));
    if (wOct) html += slot("op-num op-burst", 180, 68, .92, "<span class='op-w'><i>3 bits</i><b>" + tx(wOct) + "</b></span>", from(180, 68, 400, 132));
    if (wHex) html += slot("op-num op-burst", 620, 68, .98, "<span class='op-w'><i>4 bits</i><b>" + tx(wHex) + "</b></span>", from(620, 68, 400, 132));
    if (wCarry) html += slot("op-num op-ar-carry op-burst", 224, 206, 1.18, "<span class='op-w'><i>+1</i><b>" + tx(wCarry) + "</b></span>", from(224, 206, 400, 132));
    if (wBorrow) html += slot("op-num op-ar-borrow op-burst", 576, 206, 1.28, "<span class='op-w'><i>−base</i><b>" + tx(wBorrow) + "</b></span>", from(576, 206, 400, 132));
    if (wCheck) html += slot("op-num op-burst", 400, 214, 1.44, "<span class='op-w'><i>✓</i><b>" + tx(wCheck) + "</b></span>", from(400, 214, 400, 132));

    var free = [[206, 266], [594, 266], [238, 34], [562, 34]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.32 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 132));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.4, tc: 2.0, bg: "rain" };
  };

  /* ---- 5.2 worked flowcharts, pseudocode & trace tables: three synced cards — flowchart shapes on the left,
     pseudocode lines in the center, and a glowing trace table on the right — linked by live arrows */
  SC.trace = function (W, code) {
    var wSeq = W.take(/^sequence$/i);
    var wSel = W.take(/^selection$/i);
    var wIter = W.take(/^iteration$/i) || W.take(/loop|while/i);
    var wTrace = W.take(/^trace/i);
    var wCount = W.take(/^counter$/i) || W.take(/total/i);
    var wBound = W.take(/^boundary$/i) || W.take(/initial/i);
    var art =
      "<defs><radialGradient id='opg-tr'><stop offset='0' stop-color='#6ee7b7' stop-opacity='.28'/><stop offset='1' stop-color='#6ee7b7' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='260' ry='124' fill='url(#opg-tr)'/>" +
      /* Left: miniature flowchart */
      "<path class='op-tr-box' pathLength='1' style='--d:.35s' d='" + rp(174, 62, 114, 136, 12) + "'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.52s' d='" + rp(204, 74, 54, 18, 9) + "'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.65s' d='M231 102 L262 122 L231 142 L200 122 Z'/>" +
      "<path class='op-tr-sh' pathLength='1' style='--d:.78s' d='" + rp(198, 154, 66, 22, 4) + "'/>" +
      "<path class='op-tr-ln' pathLength='1' style='--d:.85s' d='M231 92 V102 M231 142 V154'/>" +
      /* Center: pseudocode panel */
      "<path class='op-tr-box op-tr-mid' pathLength='1' style='--d:.42s' d='" + rp(326, 56, 148, 148, 12) + "'/>" +
      /* Right: trace table panel */
      "<path class='op-tr-box' pathLength='1' style='--d:.5s' d='" + rp(512, 62, 114, 136, 12) + "'/>" +
      "<path class='op-tr-ln' pathLength='1' style='--d:.88s' d='M512 96 H626 M512 128 H626 M512 160 H626 M569 62 V198'/>" +
      /* Connecting sync arrows */
      "<path class='op-tr-sync' pathLength='1' style='--d:.95s' d='M288 130 H326 M474 130 H512'/>" +
      "<g class='op-tr-txt'>" +
        "<text class='op-tr-kw' x='344' y='88'>WHILE I &lt; n</text>" +
        "<text x='352' y='114'>PRINT I</text>" +
        "<text x='352' y='138'>S = S + I</text>" +
        "<text x='352' y='162'>W = W + 1</text>" +
        "<text class='op-tr-kw' x='344' y='186'>END WHILE</text>" +
        "<text class='op-tr-th' x='540' y='85'>I</text><text class='op-tr-th' x='597' y='85'>S</text>" +
        "<text class='op-tr-td' x='540' y='118'>1</text><text class='op-tr-td' x='597' y='118'>1</text>" +
        "<text class='op-tr-td' x='540' y='150'>3</text><text class='op-tr-td' x='597' y='150'>4</text>" +
        "<text class='op-tr-ok' x='540' y='184'>9</text><text class='op-tr-ok' x='597' y='184'>25</text>" +
      "</g>";

    var html = "";
    if (wSeq) html += slot("op-num op-burst", 230, 32, .68, "<span class='op-w'><i>1–3</i><b>" + tx(wSeq) + "</b></span>", from(230, 32, 400, 132));
    if (wSel) html += slot("op-num op-burst", 400, 30, .8, "<span class='op-w'><i>IF</i><b>" + tx(wSel) + "</b></span>", from(400, 30, 400, 132));
    if (wIter) html += slot("op-num op-burst", 570, 32, .92, "<span class='op-w'><i>↻</i><b>" + tx(wIter) + "</b></span>", from(570, 32, 400, 132));
    if (wTrace) html += slot("op-num op-burst", 224, 224, 1.15, "<span class='op-w'><i>✓</i><b>" + tx(wTrace) + "</b></span>", from(224, 224, 400, 132));
    if (wCount) html += slot("op-num op-burst", 576, 224, 1.25, "<span class='op-w'><i>+1</i><b>" + tx(wCount) + "</b></span>", from(576, 224, 400, 132));
    if (wBound) html += slot("op-num op-burst", 224, 274, 1.38, "<span class='op-w'><b>" + tx(wBound) + "</b></span>", from(224, 274, 400, 132));

    var free = [[576, 274], [400, 220], [160, 130], [640, 130]];
    W.rest().forEach(function (w, i) {
      var p = free[i];
      if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.45 + i * .12, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 132));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.35, tc: 2.0, bg: "rain" };
  };

  /* ---- 6.1 security terms: a shield with the CIA triangle inside guards the asset (a database); the threat's
     packets fly at the shield and bounce off, a crack (the vulnerability) is patched, and 6.1 arrives last */
  SC.shield = function (W, code) {
    var wCia = W.take(/^cia$/i), wAsset = W.take(/^asset/i), wThreat = W.take(/^threat/i), wVuln = W.take(/vulnerab/i);
    var wRisk = W.take(/^risk/i), wWall = W.take(/firewall/i), wBreach = W.take(/breach/i), wMfa = W.take(/^mfa$/i);
    var art =
      "<defs><radialGradient id='opg-sx'><stop offset='0' stop-color='#ffb703' stop-opacity='.26'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='250' ry='120' fill='url(#opg-sx)'/>" +
      "<path class='op-sx-shd' pathLength='1' style='--d:.3s' d='M400 52 L470 78 V140 Q470 196 400 228 Q330 196 330 140 V78 Z'/>" +
      "<path class='op-sx-tri' pathLength='1' style='--d:.62s' d='M400 96 L440 168 H360 Z'/>" +
      "<path class='op-sx-ln' pathLength='1' style='--d:.8s' d='M470 140 H532'/>" +
      "<path class='op-sx-db' pathLength='1' style='--d:.9s' d='M534 120 V164 Q562 176 590 164 V120 M534 142 Q562 154 590 142'/>" +
      "<ellipse class='op-sx-db op-sx-top' cx='562' cy='120' rx='28' ry='9' pathLength='1' style='--d:.9s'/>" +
      "<path class='op-sx-crack' pathLength='1' style='--d:1s' d='M338 160 L348 170 L340 178 L350 188'/>" +
      "<path class='op-sx-patch' pathLength='1' style='--d:1.7s' d='M334 158 L356 192'/>" +
      "<g class='op-sx-hits'><circle cx='300' cy='112' r='5'/><circle cx='300' cy='140' r='5'/><circle cx='300' cy='168' r='5'/></g>";
    var html = "";
    if (wCia) html += slot("op-num op-sx-cia op-burst", 400, 150, .7, "<span class='op-w'><b>" + tx(wCia) + "</b></span>", from(400, 150, 400, 140));
    if (wWall) html += slot("op-num op-burst", 400, 28, .9, "<span class='op-w'><i>▦</i><b>" + tx(wWall) + "</b></span>", from(400, 28, 400, 140));
    if (wThreat) html += slot("op-num op-sx-bad op-burst", 206, 76, .98, "<span class='op-w'><i>!</i><b>" + tx(wThreat) + "</b></span>", from(206, 76, 400, 140));
    if (wAsset) html += slot("op-num op-sx-good op-burst", 594, 76, 1.06, "<span class='op-w'><i>◆</i><b>" + tx(wAsset) + "</b></span>", from(594, 76, 400, 140));
    if (wVuln) html += slot("op-num op-sx-bad op-burst" + lk(wVuln), 230, 214, 1.14, "<span class='op-w'><b>" + tx(wVuln) + "</b></span>", from(230, 214, 400, 140));
    if (wRisk) html += slot("op-num op-burst", 590, 214, 1.22, "<span class='op-w'><i>▲</i><b>" + tx(wRisk) + "</b></span>", from(590, 214, 400, 140));
    if (wBreach) html += slot("op-num op-sx-bad op-burst", 206, 142, 1.3, "<span class='op-w'><b>" + tx(wBreach) + "</b></span>", from(206, 142, 400, 140));
    if (wMfa) html += slot("op-num op-sx-good op-burst", 594, 266, 1.38, "<span class='op-w'><i>✓✓</i><b>" + tx(wMfa) + "</b></span>", from(594, 266, 400, 140));
    var free = [[206, 266], [636, 142], [164, 30], [636, 30]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.46 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 140));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 140], zoom: 2.4, tc: 2.0 };
  };

  /* ---- 6.2 phishing and attacks: an email hangs on a hook with red flags on it; a padlock turns words into
     ciphertext beside it, a bug crawls on the other side, and 6.2 arrives last */
  SC.phish = function (W, code) {
    var wPhish = W.take(/phish/i), wFlags = W.take(/flag/i), wMal = W.take(/malware/i), wEnc = W.take(/encrypt/i);
    var wCipher = W.take(/cipher/i), wMfa = W.take(/^mfa$/i), wDdos = W.take(/dos/i), wZero = W.take(/zero/i);
    var art =
      "<defs><radialGradient id='opg-ph'><stop offset='0' stop-color='#ffb703' stop-opacity='.24'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='250' ry='120' fill='url(#opg-ph)'/>" +
      "<path class='op-sx-line' pathLength='1' style='--d:.25s' d='M400 0 V62'/>" +
      "<path class='op-sx-hook' pathLength='1' style='--d:.5s' d='M400 62 V80 Q400 92 412 92 Q424 92 424 80'/>" +
      "<g class='op-sx-mail'><path class='op-sx-env' pathLength='1' style='--d:.62s' d='" + rp(336, 100, 128, 86, 10) + "'/>" +
        "<path class='op-sx-env' pathLength='1' style='--d:.82s' d='M340 106 L400 148 L460 106'/></g>" +
      "<path class='op-sx-flag' pathLength='1' style='--d:1s' d='M346 98 V74 L366 81 L346 88'/>" +
      "<path class='op-sx-flag' pathLength='1' style='--d:1.1s' d='M454 98 V74 L474 81 L454 88'/>" +
      "<path class='op-sx-lock' pathLength='1' style='--d:.9s' d='" + rp(578, 128, 46, 38, 7) + " M588 128 V118 Q601 102 614 118 V128'/>" +
      "<g class='op-sx-bug'><ellipse cx='202' cy='142' rx='18' ry='24'/><path d='M184 130 L170 122 M184 144 H166 M184 158 L170 166 M220 130 L234 122 M220 144 H238 M220 158 L234 166 M196 118 L190 106 M208 118 L214 106'/></g>" +
      "<g class='op-sx-hits'><circle cx='640' cy='120' r='4'/><circle cx='652' cy='146' r='4'/><circle cx='640' cy='172' r='4'/></g>";
    var html = "";
    if (wPhish) html += slot("op-num op-sx-bad op-burst", 268, 44, .7, "<span class='op-w'><b>" + tx(wPhish) + "</b></span>", from(268, 44, 400, 140));
    if (wFlags) html += slot("op-num op-sx-bad op-burst", 532, 44, .82, "<span class='op-w'><i>⚑</i><b>" + tx(wFlags) + "</b></span>", from(532, 44, 400, 140));
    if (wMal) html += slot("op-num op-sx-bad op-burst", 202, 208, .96, "<span class='op-w'><b>" + tx(wMal) + "</b></span>", from(202, 208, 400, 140));
    if (wCipher) html += slot("op-num op-burst", 601, 80, 1.06, "<span class='op-w'><b>" + tx(wCipher) + "</b></span>", from(601, 80, 400, 140));
    if (wEnc) html += slot("op-num op-sx-good op-burst" + lk(wEnc), 601, 208, 1.16, "<span class='op-w'><b>" + tx(wEnc) + "</b></span>", from(601, 208, 400, 140));
    if (wZero) html += slot("op-num op-burst", 400, 214, 1.26, "<span class='op-w'><i>0</i><b>" + tx(wZero) + "</b></span>", from(400, 214, 400, 140));
    if (wMfa) html += slot("op-num op-sx-good op-burst", 214, 268, 1.36, "<span class='op-w'><i>✓✓</i><b>" + tx(wMfa) + "</b></span>", from(214, 268, 400, 140));
    if (wDdos) html += slot("op-num op-sx-bad op-burst", 586, 268, 1.44, "<span class='op-w'><b>" + tx(wDdos) + "</b></span>", from(586, 268, 400, 140));
    var free = [[176, 44], [624, 44], [150, 140], [650, 214]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.5 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 140));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.0, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 140], zoom: 2.4, tc: 2.0 };
  };

  /* ---- 6.3 incident response: a warning in the middle of a ring of six steps; the ring fills step by step as the
     steps arrive around it (clockwise from the top), and 6.3 arrives last */
  SC.respond = function (W, code) {
    var wInc = W.take(/incident/i), wNotice = W.take(/^notice/i), wContain = W.take(/^contain/i), wReport = W.take(/^report/i);
    var wRecover = W.take(/^recover/i), wTime = W.take(/timeline/i), wMust = W.take(/^must$/i), wShould = W.take(/^should$/i);
    var R = 84, cx = 400, cy = 136, dots = "";
    for (var k = 0; k < 6; k++) {
      var a = (-90 + k * 60) * Math.PI / 180;
      dots += "<circle class='op-sx-step' style='--k:" + k + "' cx='" + n2(cx + R * Math.cos(a)) + "' cy='" + n2(cy + R * Math.sin(a)) + "' r='7'/>";
    }
    var art =
      "<defs><radialGradient id='opg-rs'><stop offset='0' stop-color='#ffb703' stop-opacity='.24'/><stop offset='1' stop-color='#34e39b' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='136' rx='250' ry='120' fill='url(#opg-rs)'/>" +
      "<path class='op-sx-ring' pathLength='1' style='--d:.3s' d='" + cp(cx, cy, R) + "'/>" +
      "<path class='op-sx-prog' pathLength='1' style='--d:.9s' d='M" + cx + " " + (cy - R) + " A" + R + " " + R + " 0 1 1 " + n2(cx - .01) + " " + (cy - R) + "'/>" +
      "<path class='op-sx-warn' pathLength='1' style='--d:.55s' d='M400 96 L428 146 H372 Z M400 112 V128 M400 136 V138'/>" +
      "<g class='op-sx-steps'>" + dots + "</g>";
    var html = "";
    if (wInc) html += slot("op-num op-sx-bad op-burst", 400, 172, .7, "<span class='op-w'><b>" + tx(wInc) + "</b></span>", from(400, 172, 400, 136));
    if (wNotice) html += slot("op-num op-burst", 400, 30, .95, "<span class='op-w'><i>1</i><b>" + tx(wNotice) + "</b></span>", from(400, 30, 400, 136));
    if (wContain) html += slot("op-num op-burst", 566, 88, 1.08, "<span class='op-w'><i>2</i><b>" + tx(wContain) + "</b></span>", from(566, 88, 400, 136));
    if (wReport) html += slot("op-num op-burst", 566, 186, 1.2, "<span class='op-w'><i>3</i><b>" + tx(wReport) + "</b></span>", from(566, 186, 400, 136));
    if (wRecover) html += slot("op-num op-sx-good op-burst", 234, 186, 1.32, "<span class='op-w'><i>5</i><b>" + tx(wRecover) + "</b></span>", from(234, 186, 400, 136));
    if (wTime) html += slot("op-num op-burst", 196, 30, 1.42, "<span class='op-w'><i>◷</i><b>" + tx(wTime) + "</b></span>", from(196, 30, 400, 136));
    if (wMust) html += slot("op-num op-burst", 210, 266, 1.52, "<span class='op-w'><b>" + tx(wMust) + "</b></span>", from(210, 266, 400, 136));
    if (wShould) html += slot("op-num op-burst", 590, 266, 1.6, "<span class='op-w'><b>" + tx(wShould) + "</b></span>", from(590, 266, 400, 136));
    var free = [[604, 30], [234, 88], [150, 136], [650, 136]];
    W.rest().forEach(function (w, i) {
      var p = free[i]; if (!p) return;
      html += slot("op-num op-burst" + lk(w), p[0], p[1], 1.66 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 136));
    });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 136], zoom: 2.4, tc: 2.05 };
  };

  /* ---- 7.1 a neural network: labelled data goes in on the left, light runs through the layers, the model glows in
     the middle, and a prediction comes out on the right */
  SC.neurons = function (W, code) {
    var wAI = W.take(/^ai$/i), wData = W.take(/data/i), wLabel = W.take(/label/i), wTrain = W.take(/train/i), wModel = W.take(/model/i), wPred = W.take(/predict/i), wPrompt = W.take(/prompt/i), wToken = W.take(/token/i);
    var cols = [[254, [76, 136, 196]], [328, [52, 108, 164, 220]], [472, [52, 108, 164, 220]], [548, [136]]], links = "", dots = "", k = 0;
    cols.forEach(function (c, i) {
      c[1].forEach(function (y, j) {
        if (i < 3) cols[i + 1][1].forEach(function (y2, m) { links += "<path class='op-dr" + ((j + m) % 3 === 0 ? " hot" : "") + "' pathLength='1' style='--d:" + n2(.45 + i * .32 + m * .03) + "s' d='M" + c[0] + " " + y + " L" + cols[i + 1][0] + " " + y2 + "'/>"; });
        dots += "<circle class='op-nn' style='--d:" + n2(.4 + i * .32) + "s;--k:" + (k++) + "' cx='" + c[0] + "' cy='" + y + "' r='" + (i === 3 ? 12 : 9) + "'/>";
      });
    });
    var art = "<defs><radialGradient id='opg-nn'><stop offset='0' stop-color='#c8ff4d' stop-opacity='.3'/><stop offset='1' stop-color='#c8ff4d' stop-opacity='0'/></radialGradient></defs><ellipse class='op-spill' cx='400' cy='136' rx='210' ry='120' fill='url(#opg-nn)'/><g class='op-nnet'>" + links + dots + "</g>";
    var html = "", P0 = [400, 136];
    function w(word, x, y, d, cls, i) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'>" + (i ? "<i>" + i + "</i>" : "") + "<b>" + tx(word) + "</b></span>", from(x, y, P0[0], P0[1])); }
    w(wData, 174, 76, .7, "", oi("db")); w(wLabel, 182, 196, .82, "", oi("tag")); w(wPrompt, 188, 136, .94);
    w(wTrain, 400, 86, 1.1); w(wModel, 400, 142, 1.25, "op-hero7"); w(wPred, 630, 136, 1.55, "op-lit");
    w(wAI, 400, 28, 1.35, "op-lit"); w(wToken, 620, 206, 1.7);
    var free = [[620, 66], [160, 28], [640, 28]];
    W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.8 + i * .08); });
    html += slot("op-code op-c-big op-c-low", 400, 274, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 278);
    return { art: art, html: html, focus: [400, 136], zoom: 2.6, tc: 2.1 };
  };

  /* ---- 7.2 a machine that sees: an eye opens and scans, and every word it finds is caught in a detection box */
  SC.vision = function (W, code) {
    var P1 = [[206, 58], [172, 130], [206, 202], [596, 58], [630, 130], [594, 202]], ray = "", html = "", i = 0, spokes = "";
    var wEdge = W.take(/edge/i), wChat = W.take(/chat/i);
    for (var a = 0; a < 24; a++) { var t = a / 24 * Math.PI * 2; spokes += "<path d='M" + n2(400 + 25 * Math.cos(t)) + " " + n2(126 + 25 * Math.sin(t)) + " L" + n2(400 + 41 * Math.cos(t)) + " " + n2(126 + 41 * Math.sin(t)) + "'/>"; }
    P1.forEach(function (p, k) { var s = p[0] < 400 ? -1 : 1; ray += "<path class='op-ray' pathLength='1' style='--d:" + n2(.95 + k * .1) + "s' d='M" + (400 + s * 58) + " " + n2(126 + (p[1] - 126) * .3) + " L" + (p[0] - s * 62) + " " + p[1] + "'/>"; });
    var art = "<defs><radialGradient id='opg-eye'><stop offset='0' stop-color='#f0abfc'/><stop offset='.55' stop-color='#c026d3'/><stop offset='1' stop-color='#4a0d57'/></radialGradient><clipPath id='opg-lid'><path d='M296 126 Q400 22 504 126 Q400 230 296 126 Z'/></clipPath></defs>" + ray +
      "<g class='op-eye'><path class='lid' d='M296 126 Q400 22 504 126 Q400 230 296 126 Z'/><g clip-path='url(#opg-lid)'><circle cx='400' cy='126' r='46' fill='url(#opg-eye)'/><g class='spk'>" + spokes + "</g><circle cx='400' cy='126' r='20' fill='#16041b'/><circle cx='408' cy='117' r='6' fill='#fff'/><rect class='op-scan' x='290' y='124' width='220' height='4'/></g></g>" +
      "<path class='op-dr op-frame' pathLength='1' style='--d:.55s' d='M286 46 V26 H306 M494 26 H514 V46 M514 206 V226 H494 M306 226 H286 V206'/>";
    function w(word, p, d, cls) { html += slot("op-num op-det op-burst " + (cls || "") + lk(word), p[0], p[1], d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(p[0], p[1], 400, 126)); }
    W.rest().forEach(function (x) { if (P1[i]) w(x, P1[i], 1.05 + i * .11); i++; });
    if (wChat) w(wChat, [186, 270], 1.72); if (wEdge) w(wEdge, [612, 270], 1.8, "op-odd");
    html += slot("op-code op-c-big op-c-low", 400, 274, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 278);
    return { art: art, html: html, focus: [400, 126], zoom: 3, tc: 2.1 };
  };

  /* ---- 7.3 a pair of scales: benefits on one side, limitations and risks on the other; it swings, then balances */
  SC.scales = function (W, code) {
    var wB = W.take(/benefit/i), wL = W.take(/limit/i), wR = W.take(/^risk/i), html = "";
    var pan = function (x, c) { return "<g class='op-pan " + c + "'><path class='cord' d='M" + x + " 78 L" + (x - 66) + " 164 M" + x + " 78 L" + (x + 66) + " 164'/><path class='dish' d='M" + (x - 82) + " 164 H" + (x + 82) + " Q" + (x + 62) + " 196 " + x + " 196 Q" + (x - 62) + " 196 " + (x - 82) + " 164 Z'/></g>"; };
    var art = "<defs><linearGradient id='opg-brass' x1='0' x2='1'><stop offset='0' stop-color='#f5d0fe'/><stop offset='1' stop-color='#c026d3'/></linearGradient></defs><g class='op-sca'><path class='post' d='M392 78 H408 V214 H392 Z M352 214 H448 L456 226 H344 Z'/>" + pan(248, "l") + pan(552, "r") +
      "<g class='beam'><path d='M240 78 Q400 58 560 78 Q400 72 240 78 Z'/><circle cx='248' cy='78' r='6'/><circle cx='552' cy='78' r='6'/></g><circle class='knob' cx='400' cy='68' r='13'/></g>";
    function w(word, x, y, d, cls, fx, fy) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(x, y, fx === undefined ? 400 : fx, fy === undefined ? 68 : fy)); }
    w(wB, 248, 148, .85, "op-hero7", 248, 10); w(wR, 552, 112, 1.2, "op-odd", 552, 0); w(wL, 552, 148, 1.02, "op-odd", 552, 0);
    var free = [[176, 36], [624, 36], [400, 28], [196, 250], [604, 250], [248, 112]];
    W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.4 + i * .1, i > 1 ? "op-lit" : ""); });
    html += slot("op-code op-c-big op-c-low", 400, 276, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 280);
    return { art: art, html: html, focus: [400, 68], zoom: 2.4, tc: 2.1 };
  };

  /* ---- 9.1 how the eyes read: a page of text, the look falls on it in the shape of an F, line by line */
  SC.gaze = function (W, code) {
    var y, lines = "", hot = "", look = [[272, 52], [330, 52], [392, 52], [456, 52], [272, 92], [332, 92], [400, 92], [272, 128], [272, 160], [272, 192]];
    for (y = 0; y < 9; y++) lines += "<path d='M268 " + (52 + y * 20) + " H" + (y % 4 === 3 ? 440 : 520 - (y * 37) % 30) + "'/>";
    [[52, 246], [92, 176], [132, 74], [152, 52], [172, 44], [192, 38]].forEach(function (h, i) { hot += "<rect class='op-hl' style='--d:" + n2(.7 + i * .16) + "s' x='262' y='" + (h[0] - 9) + "' width='" + h[1] + "' height='18' rx='3'/>"; });
    var art = "<g class='op-pg'><rect class='sh' x='250' y='22' width='300' height='204' rx='6'/><rect class='pp' x='244' y='16' width='300' height='204' rx='6'/>" + hot + "<g class='ln'>" + lines + "</g></g>" +
      "<g class='op-look'>" + look.map(function (p, i) { return "<circle style='--d:" + n2(.75 + i * .11) + "s' cx='" + p[0] + "' cy='" + p[1] + "' r='" + (i % 4 ? 7 : 10) + "'/>"; }).join("") + "<path class='op-dr' pathLength='1' style='--d:.75s' d='M" + look.map(function (p) { return p.join(" "); }).join(" L") + "'/></g>" +
      "<g class='op-lens'><circle cx='478' cy='160' r='34'/><path d='M503 184 L530 212'/></g>";
    var html = "", at0 = { p: [170, 46], a: [170, 100], b: [634, 46], c: [634, 100], d: [156, 154], e: [644, 154], f: [170, 208], g: [634, 208] };
    function w(word, k, d, cls) { if (word) { var p = at0[k]; html += slot("op-num op-burst " + (cls || "") + lk(word), p[0], p[1], d, "<span class='op-w'><b>" + tx(word) + "</b></span>", from(p[0], p[1], 400, 110)); } }
    w(W.take(/predict/i), "p", .95); w(W.take(/skim/i), "a", 1.05, "op-mark"); w(W.take(/scan/i), "b", 1.15, "op-mark"); w(W.take(/close/i), "c", 1.25);
    w(W.take(/pattern/i), "g", 1.55, "op-mark"); W.rest().forEach(function (x, i) { w(x, ["d", "e", "f"][i] || "", 1.35 + i * .1); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [272, 52], zoom: 3, tc: 2.05 };
  };

  /* ---- 9.2 a documentation page opens like a browser window: breadcrumb, notes and warnings on it, books, a README
     and a pile of questions around it */
  SC.docs = function (W, code) {
    var wB = W.take(/breadcrumb/i), wN = W.take(/^note/i), wW = W.take(/^warning/i), html = "";
    var art = "<g class='op-dw'><rect class='sh' x='246' y='22' width='320' height='206' rx='12'/><rect class='pp' x='240' y='14' width='320' height='206' rx='12'/><path class='bar' d='M240 26 Q240 14 252 14 H548 Q560 14 560 26 V40 H240 Z'/><circle cx='256' cy='27' r='4.5' class='r'/><circle cx='270' cy='27' r='4.5' class='y'/><circle cx='284' cy='27' r='4.5' class='g'/><rect class='url' x='300' y='20' width='246' height='14' rx='7'/>" +
      "<path class='side' d='M240 40 H304 V220 H252 Q240 220 240 208 Z'/><g class='ln'><path d='M252 62 H290 M252 78 H282 M252 94 H292 M252 110 H278 M252 126 H288'/><path class='op-dr' pathLength='1' style='--d:.9s' d='M322 88 H500 M322 100 H530 M322 112 H470'/></g><rect class='cur' x='246' y='87' width='52' height='14' rx='4'/></g>";
    function w(word, x, y, d, cls, ic) { if (word) html += slot("op-num op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w'>" + (ic ? "<i>" + oi(ic) + "</i>" : "") + "<b>" + tx(word) + "</b></span>", from(x, y, 400, 110)); }
    w(wB, 416, 62, .85, "op-crumb"); w(wN, 380, 144, 1, "op-cl-note", "info"); w(wW, 422, 188, 1.12, "op-cl-warn", "warn");
    w(W.take(/manual/i), 160, 52, 1.22, "op-book", "book"); w(W.take(/readme/i), 160, 122, 1.32, "", "doc"); w(W.take(/^faq/i), 164, 192, 1.42, "op-mark", "question");
    w(W.take(/reference/i), 640, 82, 1.52, "", "search"); w(W.take(/release/i), 640, 160, 1.62, "", "bolt");
    var free = [[640, 30], [640, 220]]; W.rest().forEach(function (x, i) { if (free[i]) w(x, free[i][0], free[i][1], 1.7 + i * .1); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 110], zoom: 2.6, tc: 2.05 };
  };

  /* ---- 9.3 a detective's board: the main idea in the middle, red thread to every clue around it */
  SC.pinboard = function (W, code) {
    var P2 = [[186, 48], [622, 44], [166, 128], [646, 124], [190, 208], [616, 206], [400, 26]], main = W.take(/main/i), html = "", art = "", words = W.rest();
    words.forEach(function (x, i) { var p = P2[i]; if (p) art += "<path class='op-dr op-thread' pathLength='1' style='--d:" + n2(.7 + i * .12) + "s' d='M400 104 Q" + n2((400 + p[0]) / 2) + " " + n2((104 + p[1] - 14) / 2 + 16) + " " + p[0] + " " + (p[1] - 16) + "'/>"; });
    art += "<g class='op-lens big'><circle cx='400' cy='132' r='70'/><path d='M449 182 L484 218'/></g>";
    function card(word, x, y, d, r, cls) { html += slot("op-num op-pin op-burst " + (cls || "") + lk(word), x, y, d, "<span class='op-w' style='--r:" + r + "deg'><b>" + tx(word) + "</b></span>", from(x, y, 400, 132)); }
    if (main) card(main, 400, 134, .6, -2, "op-mark op-hero9");
    words.forEach(function (x, i) { if (P2[i]) card(x, P2[i][0], P2[i][1], .95 + i * .12, [-5, 4, 3, -4, -3, 5, 1][i]); });
    html += slot("op-code op-c-big op-c-low", 400, 272, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 276);
    return { art: art, html: html, focus: [400, 132], zoom: 2.8, tc: 2.05 };
  };

  /* ---- 10.1 a conveyor: the words travel along it as crates, stage by stage, down the chute and back */
  SC.conveyor = function (W, code) {
    var list = W.take(/^process/i), words = (list ? [list] : []).concat(W.rest()).slice(0, 8), html = "", rollers = "", k;
    for (k = 0; k < 13; k++) rollers += "<circle cx='" + (136 + k * 41) + "' cy='92' r='8'/><circle cx='" + (172 + k * 41) + "' cy='200' r='8'/>";
    var art = "<g class='op-cv'><path class='leg' d='M170 102 V122 M420 102 V122 M200 210 V230 M640 210 V230'/><rect class='belt' x='122' y='80' width='520' height='24' rx='12'/><rect class='belt' x='158' y='188' width='538' height='24' rx='12'/>" + rollers +
      "<path class='tread' d='M132 80 H632'/><path class='tread back' d='M168 188 H668'/><path class='chute' d='M642 92 H662 Q682 92 682 112 V162'/><path class='tip' d='M670 152 L682 166 L694 152'/></g>";
    var X = [189, 327, 455, 578], X2 = [622, 501, 355, 215];
    words.forEach(function (x, i) {
      var top = i < 4, px = top ? X[i] : X2[i - 4], py = top ? 60 : 168;
      html += slot("op-num op-crate op-burst" + lk(x), px, py, .6 + i * .17, "<span class='op-w'><i>" + (i + 1) + "</i><b>" + tx(x) + "</b></span>", from(px, py, top ? 40 : 760, py));
    });
    html += slot("op-code op-c-big op-c-low", 400, 276, 2.15, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 280);
    return { art: art, html: html, focus: [180, 70], zoom: 2.4, tc: 2.15 };
  };

  /* ---- 10.2 the four safety signs swing from a rail, highest risk first; the parts of a procedure stand below them */
  SC.signs = function (W, code) {
    var names = [["danger", /^danger$/i], ["warning", /^warning$/i], ["caution", /^caution$/i], ["notice", /^notice$/i]], X = [178, 326, 474, 622], html = "";
    var art = "<g class='op-rail'><path d='M96 16 H704'/>" + X.map(function (x) { return "<path class='ch' d='M" + (x - 40) + " 16 V46 M" + (x + 40) + " 16 V46'/>"; }).join("") + "</g>";
    names.forEach(function (n, i) {
      var w = W.take(n[1]); if (!w) return;
      html += slot("op-sign op-s-" + n[0] + " op-burst", X[i], 88, .55 + i * .22, "<span class='op-w'><em>" + oi(n[0] === "notice" ? "info" : "warn") + "<b>" + tx(w) + "</b></em><u></u><u></u></span>", from(X[i], 88, X[i], -60));
    });
    var X2 = [182, 342, 501, 632];
    W.rest().forEach(function (x, i) { if (X2[i]) html += slot("op-num op-plate op-burst" + lk(x), X2[i], 188, 1.4 + i * .13, "<span class='op-w'><i>" + (i + 1) + "</i><b>" + tx(x) + "</b></span>", from(X2[i], 188, 400, 260)); });
    html += slot("op-code op-c-big op-c-low", 400, 270, 2.1, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 274);
    return { art: art, html: html, focus: [178, 88], zoom: 2.4, tc: 2.1 };
  };

  /* National Culture (3400100), Unit 4: crumpled sheets of an archive land on a desk, a round seal is pressed on the
     middle one, the unit's own words settle onto paper strips around it, and the unit's number is stamped last. */
  SC.papers = function (W, code) {
    var sheet = function (x, y, r, d) {
      /* the place is on the outer group; the inner one is animated (a CSS transform would replace the attribute) */
      return "<g transform='translate(" + x + " " + y + ") rotate(" + r + ")'><g class='op-pp-sheet' style='--d:" + d + "s'>" +
        "<path d='M-70 -52 L-30 -56 L12 -50 L70 -55 L66 -10 L71 52 L24 55 L-22 50 L-71 54 L-66 4 Z' fill='#f6ead2'/>" +
        "<path d='M-70 -52 L-30 -56 L12 -50 L70 -55 L66 -10 L71 52 L24 55 L-22 50 L-71 54 L-66 4 Z' fill='url(#opg-pp-crease)'/>" +
        "<path d='M-46 -24 H40 M-46 -8 H32 M-46 8 H44 M-46 24 H18' stroke='#b9a37a' stroke-width='3' stroke-linecap='round' opacity='.7'/></g></g>";
    };
    var art = "<defs><linearGradient id='opg-pp-crease' x1='0' y1='0' x2='1' y2='1'>" +
        "<stop offset='0' stop-color='#000' stop-opacity='0'/><stop offset='.42' stop-color='#000' stop-opacity='.08'/><stop offset='.45' stop-color='#fff' stop-opacity='.2'/>" +
        "<stop offset='.7' stop-color='#000' stop-opacity='0'/><stop offset='.72' stop-color='#000' stop-opacity='.07'/><stop offset='1' stop-color='#000' stop-opacity='0'/></linearGradient>" +
        "<radialGradient id='opg-pp-lamp'><stop offset='0' stop-color='#ffe2a8' stop-opacity='.32'/><stop offset='1' stop-color='#ffe2a8' stop-opacity='0'/></radialGradient></defs>" +
      "<ellipse class='op-spill' cx='400' cy='140' rx='280' ry='140' fill='url(#opg-pp-lamp)'/>" +
      "<ellipse cx='400' cy='250' rx='220' ry='12' fill='rgba(0,0,0,.28)'/>" +
      sheet(290, 150, -9, .25) + sheet(512, 146, 8, .4) + sheet(400, 136, -2, .55) +
      "<g class='op-pp-seal' style='--d:1.05s'><circle cx='400' cy='136' r='30' fill='#c8102e'/><circle cx='400' cy='136' r='23' fill='none' stroke='#fbe3c7' stroke-width='2' stroke-dasharray='4 3'/>" +
      "<path d='M400 120 L405 131 L417 132 L408 140 L411 152 L400 146 L389 152 L392 140 L383 132 L395 131 Z' fill='#fbe3c7'/></g>";
    var spots = [[400, 30], [600, 52], [200, 52], [640, 230], [160, 230], [560, 290], [240, 290], [400, 300]];
    var html = "";
    W.rest().forEach(function (w, i) {
      var p = spots[i]; if (!p) return;
      html += slot("op-num op-burst op-pp-word", p[0], p[1], 1.2 + i * .1, "<span class='op-w'><b>" + tx(w) + "</b></span>", from(p[0], p[1], 400, 136));
    });
    html += slot("op-code op-c-big op-c-low", 400, 214, 2.05, "<span class='op-w'>" + num(code) + "</span>") + ring(400, 218);
    return { art: art, html: html, focus: [400, 136], zoom: 2.3, tc: 2.05, bg: "none" };
  };

  /* ================================================================ the stage */
  function opening(hero) {
    /* a copy of lecture.css from before the openings (still in the browser's cache) cannot draw one: leave the page as it was */
    if (getComputedStyle(document.documentElement).getPropertyValue("--op-css").trim() !== "1") return;
    /* the week scenes, colours and wall designs are English for Computing's: a lecture of another subject has an
       opening only once it has a scene of its own in OPENINGS ("<subject id>/<code>") */
    if (S.store !== "efc" && !OPENINGS[XC]) return;
    /* each week has its own colours on the stage (lecture.css, .op[data-week]); a new week without its own yet
       borrows an earlier week's until they are added (WEEK_COLOURS) */
    var wk = +L.week || 1, name = OPENINGS[XC] || WEEK_OPENING[(wk - 1) % 4], week = (wk - 1) % WEEK_COLOURS + 1, sc;
    if (week === 8) week = 4; /* week 8 has no lecture yet, so no colours of its own */
    try { sc = SC[name](cast(L.words), L.code); } catch (err) { if (window.console) console.warn("The opening could not be drawn: " + err.message); return; }
    var box = h("div", "op-box"), stage = document.createElement("div");
    stage.className = "op";
    stage.setAttribute("aria-hidden", "true");
    stage.dataset.week = week;
    stage.dataset.subject = S.id; /* a subject's own colours: .op[data-subject="…"][data-week="…"] in lecture.css */
    stage.dataset.scene = name;
    stage.style.cssText = "--fx:" + n2(sc.focus[0] / 8) + "%;--fy:" + n2(sc.focus[1] / 3.2) + "%;--zoom:" + sc.zoom + ";--tc:" + sc.tc + "s";
    stage.innerHTML = "<div class='op-cam'><div class='op-bg'>" + (sc.bg === "rain" ? rain(L.code) : sc.bg === "none" ? "" : decor(week)) + "</div>" +
      "<div class='op-fg'><svg class='op-art' viewBox='0 0 800 320' aria-hidden='true' focusable='false'>" + sc.art + "</svg>" +
      (sc.spark === false ? "" : "<span class='op-spark" + (sc.spark ? " op-" + sc.spark : "") + "' style='" + at(sc.focus[0], sc.focus[1]) + "'></span>") +
      "<div class='op-words'>" + sc.html + "</div></div></div><div class='op-flash'></div>";
    add(box, stage);
    hero.insertBefore(box, hero.firstChild);
    hero.classList.add("has-op");

    /* the title, word by word: each word in a span that clips it, so that it can rise into view */
    var h1 = hero.querySelector("h1"), k = 0, texts = [], node;
    var walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT, null);
    while ((node = walker.nextNode())) texts.push(node);
    texts.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var outer = document.createElement("span"), inner = document.createElement("span");
        outer.className = "op-wd"; inner.textContent = part; inner.style.setProperty("--k", k++);
        outer.appendChild(inner); frag.appendChild(outer);
      });
      t.parentNode.replaceChild(frag, t);
    });
    each(hero.querySelectorAll(".facts li, .cta .btn, .outcomes li"), function (e) { e.style.setProperty("--k", Array.prototype.indexOf.call(e.parentNode.children, e)); });

    if (reduce) return; /* less motion: the finished scene, still */
    var timers = [], started = false, ended = false;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    /* never leave the title hidden: if anything here fails, show everything as it is */
    function bare() { stage.classList.remove("op-wait"); hero.classList.remove("op-wait", "op-in"); }
    function play(first) {
      try {
        timers.forEach(clearTimeout); timers = [];
        box.classList.remove("done"); ended = false;
        stage.classList.remove("play", "op-wait");
        void stage.offsetWidth; /* so that the animations start again from the beginning */
        stage.classList.add("play");
        if (first) {
          hero.classList.remove("op-wait");
          hero.classList.add("op-in");
          later(function () { hero.classList.remove("op-in"); }, 1800);
        }
        later(function () { box.classList.add("done"); ended = true; }, (sc.tc + 1.4) * 1000);
      } catch (err) { bare(); }
    }
    function start() { if (started) return; started = true; play(true); }
    function inView() { var r = stage.getBoundingClientRect(); return r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight); }
    try {
      stage.classList.add("op-wait");
      hero.classList.add("op-wait");
      /* it starts once the fonts are in, the site's loading screen (theme.js) is fading away, and the stage is on
         screen (not while the reader is further down the page) */
      var fontsIn = !(document.fonts && document.fonts.ready) ? Promise.resolve() : Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 250); })]);
      var loaderGone = new Promise(function (r) {
        var t0 = Date.now();
        (function check() {
          var l = document.getElementById("forlab-loader");
          if (!l || !l.parentNode || Date.now() - t0 > 3000) r();
          else if (l.classList.contains("fl-out")) setTimeout(r, 80);
          else setTimeout(check, 40);
        })();
      });
      Promise.all([fontsIn, loaderGone]).then(function () {
        if (inView() || !("IntersectionObserver" in window)) { start(); }
        else {
          /* reader already scrolled past the opening stage: show the hero immediately */
          if (stage.getBoundingClientRect().bottom <= 0) { bare(); }
          var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seen.disconnect(); start(); } }); }, { threshold: .1 });
          seen.observe(stage);
        }
        if ("IntersectionObserver" in window) {
          /* while it is scrolled away, its motion rests */
          new IntersectionObserver(function (es) { stage.classList.toggle("away", !es[es.length - 1].isIntersecting); }).observe(stage);
        }
      }).catch(function () { start(); });
      /* and if all of that never happens, never leave the title hidden */
      setTimeout(function () { if (!started) bare(); }, 2500);
    } catch (err) { bare(); return; }

    /* once it has played, the scene follows the pointer a little: the wall moves less than what stands in front of it */
    var raf = 0, px = 0, py = 0;
    stage.addEventListener("pointermove", function (e) {
      if (!ended || e.pointerType === "touch") return;
      var r = stage.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; stage.style.setProperty("--px", n2(px)); stage.style.setProperty("--py", n2(py)); });
    });
    stage.addEventListener("pointerleave", function () { stage.style.setProperty("--px", 0); stage.style.setProperty("--py", 0); });
  }
