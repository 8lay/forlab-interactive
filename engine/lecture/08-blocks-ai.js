  /* ================================================================== Week 7: artificial intelligence (7.1, 7.2, 7.3)
     Hands-on pictures for the AI lectures. Every text a student reads comes from the lecture file (the block's
     fields); these functions only draw and move it. Class names start with vx- (shared by weeks 7, 9 and 10). */

  /* a later step of a small animation, dropped if the reader starts another one: var t = vxClock(); t.at(400, fn); t.clear() */
  function vxClock() {
    var ts = [];
    return {
      at: function (ms, fn) { if (reduce) { fn(); return; } ts.push(setTimeout(fn, ms)); },
      clear: function () { ts.forEach(clearTimeout); ts = []; }
    };
  }
  /* the card every one of these blocks sits in */
  function vxBox(cls, label) {
    var w = h("div", "vx " + cls + " rv");
    if (label) { w.setAttribute("role", "group"); w.setAttribute("aria-label", label); }
    return w;
  }
  function vxLive(cls) { var e = h("div", cls); e.setAttribute("aria-live", "polite"); return e; }
  function vxAgain(e, cls) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  /* right or wrong, for the blocks that ask: counts once for each question */
  function vxVerdict(ok, html) { return "<p class='" + (ok ? "vx-ok" : "vx-no") + "'>" + svg(ok ? "check" : "close") + "<span><b>" + (ok ? "Right. " : "Not quite. ") + "</b>" + notes(html) + "</span></p>"; }

  /* ---- 7.1 a model learns to predict the price of a flat, in the five steps of the machine learning process: the
     examples arrive (collect), each gets its real price as a label (prepare), a line finds the pattern (train), it is
     checked on examples it has not seen (test), and it predicts the price of a new flat (use).
     { steps: [{ name, html }] (5), axes: [x, y], data, label, seen, unseen, answer, fresh } */
  B.trainlab = function (b) {
    var w = vxBox("vx-train", "How a model is trained"), n = b.steps.length;
    var pts = [[62, 196], [88, 176], [112, 184], [134, 154], [158, 160], [182, 134], [206, 142], [232, 112], [256, 122], [282, 94], [306, 100], [334, 70]];
    var held = [[100, 170], [194, 146], [300, 88]];
    var s = "<svg class='vx-art' viewBox='0 0 460 260' aria-hidden='true'>" +
      "<path class='vx-tr-grid' d='M40 60 H420 M40 105 H420 M40 150 H420 M40 195 H420'/><path class='vx-axis' d='M40 28 V226 H424'/>" +
      "<text class='vx-tr-ax' x='424' y='246' text-anchor='end'>" + b.axes[0] + " →</text><text class='vx-tr-ax' x='48' y='34'>↑ " + b.axes[1] + "</text>";
    pts.forEach(function (p, i) {
      s += "<g class='vx-tr-pt' style='--k:" + i + "'><circle cx='" + p[0] + "' cy='" + p[1] + "' r='7'/><path class='vx-tr-tag' d='M" + (p[0] + 6) + " " + (p[1] - 9) + " l7 -7 h13 v12 h-13 z'/></g>";
    });
    held.forEach(function (p, i) {
      var y = 212 - (p[0] - 40) * .43;
      s += "<g class='vx-tr-held' style='--k:" + i + "'><path d='M" + p[0] + " " + p[1] + " V" + y.toFixed(1) + "'/><circle cx='" + p[0] + "' cy='" + p[1] + "' r='7'/></g>";
    });
    s += "<g class='vx-tr-line'><path d='M40 212 L410 53'/></g>" +
      "<g class='vx-tr-new'><path class='vx-tr-drop' d='M378 226 V67 H40'/><g transform='translate(378 226)'><path class='vx-tr-home' d='M-13 0 V-14 L0 -26 L13 -14 V0 Z'/><path class='vx-tr-door' d='M-4 0 V-10 H4 V0'/></g><circle class='vx-tr-hit' cx='378' cy='67' r='9'/></g></svg>";
    var stage = h("div", "vx-stage vx-tr-stage", s +
      "<span class='vx-tr-cap a'>" + b.data + "</span><span class='vx-tr-cap b'>" + b.label + "</span><span class='vx-tr-cap c'>" + b.seen + "</span><span class='vx-tr-cap d'>" + b.unseen + "</span><span class='vx-tr-cap e'><small>" + b.fresh + "</small><b>" + b.answer + "</b></span>");
    var say = vxLive("vx-say");
    var st = stepper(n, function (k) {
      for (var i = 0; i < n; i++) stage.classList.toggle("at" + i, i <= k);
      stage.dataset.now = k;
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><b>" + b.steps[k].name + "</b><p>" + notes(b.steps[k].html) + "</p></div>";
      vxAgain(say, "in");
    }, 3000, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 7.1 three ways to learn: with labelled examples, without labels, by trial and error. Each is drawn as it
     learns when the reader presses the button.
     { modes: [{ k: "sup" | "uns" | "rei", name, how, ex, words }], go, again } */
  B.learntypes = function (b) {
    var w = vxBox("vx-learn", "Three types of machine learning"), cur = 0, clock = vxClock(), tries = 0;
    var stage = h("div", "vx-stage vx-le-stage"), info = vxLive("vx-le-info"), go = button("btn sm", "");
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { cur = i; draw(); });
    var CAT = "<path class='vx-cat' d='M-9 7 V-3 L-10 -11 L-4 -7 H4 L10 -11 L9 -3 V7 Q0 13 -9 7 Z'/><circle cx='-4' cy='0' r='1.4'/><circle cx='4' cy='0' r='1.4'/>";
    var NOT = ["<path d='M-9 8 L0 -9 L9 8 Z'/>", "<rect x='-8' y='-8' width='16' height='16' rx='3'/>", "<circle r='9'/>"];
    var SUP = [[70, 60, 1], [350, 70, 1], [150, 170, 1], [260, 50, 1], [110, 110, 0], [300, 160, 0], [200, 100, 0], [390, 130, 0]];
    var SUPTO = [[60, 60], [120, 60], [60, 125], [120, 125], [340, 60], [400, 60], [340, 125], [400, 125]];
    var UNS = [], C = [[90, 80], [230, 150], [370, 80]], rnd = seeded(77);
    for (var i = 0; i < 18; i++) { var c = C[i % 3], a = i * 2.4, r = 10 + (i % 6) * 4.6; UNS.push([40 + rnd() * 380, 24 + rnd() * 160, c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, i % 3]); }
    function svgOpen() { return "<svg class='vx-art' viewBox='0 0 460 210' aria-hidden='true'>"; }
    function draw() {
      clock.clear(); tries = 0;
      var m = b.modes[cur], s = svgOpen();
      stage.className = "vx-stage vx-le-stage k-" + m.k;
      if (m.k === "sup") {
        s += "<path class='vx-le-wall' pathLength='1' d='M230 14 V178'/>";
        SUP.forEach(function (p, i) {
          var to = SUPTO[i];
          s += "<g class='vx-le-photo" + (p[2] ? " cat" : "") + "' style='--x:" + p[0] + "px;--y:" + p[1] + "px;--tx:" + to[0] + "px;--ty:" + to[1] + "px;--k:" + i + "'><rect x='-22' y='-20' width='44' height='40' rx='7'/><g class='vx-le-pic' transform='translate(0 -4)'>" + (p[2] ? CAT : NOT[i % 3]) + "</g><text y='32'>" + (p[2] ? "cat" : "not cat") + "</text></g>";
        });
        s += "<g class='vx-le-fresh'><rect x='-24' y='-22' width='48' height='44' rx='8'/><g transform='translate(0 0) scale(1.15)'>" + CAT + "</g></g>";
      } else if (m.k === "uns") {
        C.forEach(function (c, i) { s += "<circle class='vx-le-ring' style='--k:" + i + "' cx='" + c[0] + "' cy='" + c[1] + "' r='52'/>"; });
        UNS.forEach(function (p, i) { s += "<g class='vx-le-cust g" + p[4] + "' style='--x:" + p[0].toFixed(0) + "px;--y:" + p[1].toFixed(0) + "px;--tx:" + p[2].toFixed(0) + "px;--ty:" + p[3].toFixed(0) + "px;--k:" + (i % 6) + "'><circle cy='-5' r='4.4'/><path d='M-7 8 Q-7 1 0 1 Q7 1 7 8 Z'/></g>"; });
      } else {
        for (var y = 0; y < 3; y++) for (var x = 0; x < 6; x++) s += "<rect class='vx-le-cell' x='" + (72 + x * 54) + "' y='" + (18 + y * 54) + "' width='48' height='48' rx='9'/>";
        [[2, 1], [3, 0], [4, 2]].forEach(function (c) { s += "<g class='vx-le-trap' transform='translate(" + (96 + c[0] * 54) + " " + (42 + c[1] * 54) + ")'><path d='M-10 -10 L10 10 M10 -10 L-10 10'/></g>"; });
        s += "<g class='vx-le-goal' transform='translate(366 42)'><path d='M0 -14 L4.4 -4.6 L14 -4 L6.6 2.8 L9 13 L0 7.4 L-9 13 L-6.6 2.8 L-14 -4 L-4.4 -4.6 Z'/></g><polyline class='vx-le-path' points=''/>" +
          "<g class='vx-le-bot' style='--x:96px;--y:150px'><rect x='-14' y='-13' width='28' height='25' rx='8'/><circle cx='-5' cy='-2' r='2.6'/><circle cx='5' cy='-2' r='2.6'/><path d='M0 -13 V-20'/><circle cx='0' cy='-21' r='2.4'/></g>";
      }
      stage.innerHTML = s + "</svg><span class='vx-le-tag'></span>";
      info.innerHTML = "<h5>" + m.name + "</h5><p>" + notes(m.how) + "</p><p class='vx-ex'>" + notes(m.ex) + "</p><p class='vx-keys'>" + m.words.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</p>";
      vxAgain(info, "in");
      go.innerHTML = svg("play") + b.go;
    }
    function tag(t, cls) { var e = stage.querySelector(".vx-le-tag"); e.textContent = t; e.className = "vx-le-tag " + (cls || ""); vxAgain(e, "in"); }
    /* the game: three tries; the first two meet a penalty, the third finds the way to the reward */
    var PATHS = [[[0, 2], [1, 2], [2, 2], [2, 1]], [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], [[0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [4, 1], [5, 1], [5, 0]]];
    function play() {
      var p = PATHS[tries % 3], last = tries % 3 === 2, bot = stage.querySelector(".vx-le-bot"), line = stage.querySelector(".vx-le-path"), done = "";
      clock.clear(); bot.classList.remove("win", "hurt"); go.disabled = !reduce;
      p.forEach(function (q, i) {
        clock.at(i * 300, function () {
          var x = 96 + q[0] * 54, y = 42 + q[1] * 54;
          bot.style.setProperty("--x", x + "px"); bot.style.setProperty("--y", y + "px");
          done += x + "," + y + " "; line.setAttribute("points", done);
          if (i === p.length - 1) { bot.classList.add(last ? "win" : "hurt"); tag(last ? "reward: points" : "penalty", last ? "good" : "bad"); go.disabled = false; tries++; go.innerHTML = svg("repeat") + (last ? b.again : b.next); }
        });
      });
    }
    go.addEventListener("click", function () {
      var k = b.modes[cur].k;
      if (k === "rei") { play(); return; }
      if (stage.classList.contains("done")) { draw(); return; }
      stage.classList.add("done");
      go.innerHTML = svg("repeat") + b.again;
      if (k === "sup") clock.at(1500, function () { stage.classList.add("fresh"); clock.at(700, function () { tag("prediction: cat", "good"); }); });
      else clock.at(1100, function () { tag("groups", "good"); });
    });
    add(w, tabs, h("div", "vx-two"));
    add(w.lastChild, h("div", null), info);
    add(w.lastChild.firstChild, stage, go);
    draw();
    return w;
  };

  /* ---- 7.1 the spam filter from the reading: choose what a new message contains, and the model compares it with the
     patterns it has learned. Reporting a message as spam gives it a new labelled example, and it learns.
     { signals: [{ k: "words" | "link" | "sender", label }], ask, spam, ham, fp, report, learned } */
  B.spamlab = function (b) {
    var w = vxBox("vx-spam", "A spam filter you can test"), on = {}, taught = false, sent = false;
    var chips = h("div", "vx-chips"), stage = h("div", "vx-stage vx-sp-stage"), out = vxLive("vx-sp-out"), acts = h("div", "vx-row");
    b.signals.forEach(function (s) {
      var c = button("vx-chip", svg(s.k === "link" ? "link" : s.k === "sender" ? "user" : "chat") + s.label);
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () { on[s.k] = !on[s.k]; c.classList.toggle("on", !!on[s.k]); c.setAttribute("aria-pressed", on[s.k] ? "true" : "false"); sent = false; draw(); });
      add(chips, c);
    });
    stage.innerHTML = "<div class='vx-sp-mail'><span class='vx-sp-from'>" + svg("user") + "<i></i></span><i class='l1'></i><i class='l2'></i><i class='l3'></i><span class='vx-sp-link'>" + svg("link") + "<i></i></span></div>" +
      "<div class='vx-sp-model'><svg viewBox='0 0 120 90' aria-hidden='true'>" + net() + "</svg><b>" + b.model + "</b></div>" +
      "<div class='vx-sp-boxes'><span class='in'>" + svg("mail") + "<b>" + b.ham + "</b></span><span class='sp'>" + svg("block") + "<b>" + b.spam + "</b></span></div>";
    /* a little network: three layers, every node joined to the next layer */
    function net() {
      var L = [[14, [18, 45, 72]], [60, [10, 33, 57, 80]], [106, [30, 60]]], s = "";
      for (var l = 0; l < 2; l++) L[l][1].forEach(function (y1, i) { L[l + 1][1].forEach(function (y2, j) { s += "<path style='--k:" + ((i + j) % 4) + "' d='M" + L[l][0] + " " + y1 + " L" + L[l + 1][0] + " " + y2 + "'/>"; }); });
      L.forEach(function (c, l) { c[1].forEach(function (y, i) { s += "<circle style='--k:" + (l * 2 + i) + "' cx='" + c[0] + "' cy='" + y + "' r='6.5'/>"; }); });
      return s;
    }
    function count() { return b.signals.filter(function (s) { return on[s.k]; }).length; }
    function draw() {
      stage.classList.toggle("s-words", !!on.words); stage.classList.toggle("s-link", !!on.link); stage.classList.toggle("s-sender", !!on.sender);
      stage.classList.toggle("sent", sent);
      var n = count(), spam = n >= (taught ? 1 : 2);
      stage.classList.toggle("to-spam", sent && spam); stage.classList.toggle("to-in", sent && !spam);
      acts.innerHTML = ""; out.innerHTML = "";
      var go = button("btn sm", svg("mail") + b.go);
      go.addEventListener("click", function () { sent = true; draw(); });
      if (!sent) { add(acts, go); out.innerHTML = "<p class='vx-hint'>" + b.ask + "</p>"; return; }
      out.innerHTML = "<p>" + svg(spam ? "block" : "check") + "<span>" + notes(spam ? b.saysSpam : b.saysHam) + "</span></p>";
      if (spam) add(out, h("p", "vx-hint", b.fp));
      if (!spam && n > 0) {
        var rep = button("btn sm ghost", svg("warn") + b.report);
        rep.addEventListener("click", function () { taught = true; sent = false; draw(); stage.classList.add("learn"); setTimeout(function () { stage.classList.remove("learn"); }, 1400); out.innerHTML = "<p>" + svg("repeat") + "<span>" + notes(b.learned) + "</span></p>"; });
        add(acts, rep);
      }
      var re = button("btn sm ghost", svg("repeat") + b.another);
      re.addEventListener("click", function () { on = {}; sent = false; each(chips.children, function (c) { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); }); draw(); });
      add(acts, re);
    }
    add(w, chips, stage, out, acts);
    draw();
    return w;
  };

  /* ---- 7.2 eight AI applications: tap one and watch what the AI does.
     { items: [{ k: code | spam | rec | vision | speech | trans | chat | anom, name, does, ex }] } */
  B.applab = function (b) {
    var w = vxBox("vx-apps", "AI applications"), tiles = h("div", "vx-ap-tiles"), stage = h("div", "vx-stage vx-ap-stage"), info = vxLive("vx-ap-info");
    var ICON = { code: "code", spam: "shield", rec: "star", vision: "eye", speech: "sound", trans: "globe", chat: "chat", anom: "chart" };
    function bars(n, f) { var s = ""; for (var i = 0; i < n; i++) s += f(i); return s; }
    var ART = {
      code: function () { return "<div class='vx-ap-code'>" + "<p><i style='--w:7em'></i></p><p class='in'><i style='--w:4em'></i><i style='--w:6em' class='k'></i></p><p class='in ghost'><i style='--w:9em'></i><i style='--w:3em'></i><kbd>" + svg("check") + "</kbd></p><p class='in ghost b'><i style='--w:6em'></i></p></div>"; },
      spam: function () { return "<div class='vx-ap-sort'>" + bars(5, function (i) { return "<span class='" + (i % 2 ? "bad" : "good") + "' style='--k:" + i + "'>" + svg(i === 3 ? "doc" : "mail") + "</span>"; }) + "<b class='good'>" + svg("check") + "safe</b><b class='bad'>" + svg("warn") + "dangerous</b></div>"; },
      rec: function () { return "<div class='vx-ap-rec'>" + bars(5, function (i) { return "<span style='--k:" + i + "' class='" + (i === 3 ? "pick" : "") + "'>" + svg(["play", "sound", "cart", "play", "sound"][i]) + "</span>"; }) + "</div>"; },
      vision: function () { return "<svg class='vx-art' viewBox='0 0 300 170' aria-hidden='true'><g class='vx-ap-face'><circle cx='110' cy='78' r='38'/><path d='M52 160 Q56 124 110 124 Q164 124 168 160'/><circle class='e' cx='97' cy='74' r='4'/><circle class='e' cx='123' cy='74' r='4'/><path d='M96 92 Q110 103 124 92'/></g><g class='vx-ap-mug'><path d='M214 98 h40 v44 q0 10 -10 10 h-20 q-10 0 -10 -10 z M254 108 h8 q10 0 10 12 t-10 12 h-8'/></g><rect class='vx-ap-box a' x='62' y='30' width='96' height='98' rx='8'/><rect class='vx-ap-box b' x='204' y='88' width='78' height='74' rx='8'/><g class='vx-ap-lab a'><rect x='62' y='14' width='44' height='18' rx='5'/><text x='84' y='27'>face</text></g><g class='vx-ap-lab b'><rect x='204' y='72' width='50' height='18' rx='5'/><text x='229' y='85'>object</text></g></svg>"; },
      speech: function () { return "<div class='vx-ap-voice'><div class='w'>" + bars(22, function (i) { return "<i style='--h:" + (18 + Math.abs(Math.sin(i * 1.3)) * 60 + (i % 3) * 8).toFixed(0) + "%;--k:" + i + "'></i>"; }) + "</div>" + svg("arrow") + "<div class='t'>" + bars(3, function (i) { return "<i style='--k:" + i + "'></i>"; }) + "</div></div>"; },
      trans: function () { return "<div class='vx-ap-trans'><span>A</span>" + svg("repeat") + "<span class='b' lang='ar'>ع</span></div>"; },
      chat: function () { return "<div class='vx-ap-chat'><p class='u'>" + svg("question") + "<i></i></p><p class='a'>" + svg("chip") + "<em><i></i><i></i><i></i></em><span><i></i><i></i></span></p></div>"; },
      anom: function () { return "<svg class='vx-art' viewBox='0 0 300 150' aria-hidden='true'><path class='vx-axis' d='M14 12 V134 H290'/><path class='vx-ap-line' pathLength='1' d='M18 104 L40 98 L62 106 L84 96 L106 102 L128 95 L150 104 L166 98 L182 26 L198 100 L220 94 L242 104 L264 97 L286 101'/><circle class='vx-ap-alert' cx='182' cy='26' r='15'/></svg>"; }
    };
    function pick(i) {
      var it = b.items[i];
      each(tiles.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      stage.innerHTML = ART[it.k]();
      vxAgain(stage, "go");
      info.innerHTML = "<h5>" + svg(ICON[it.k]) + it.name + "</h5><p>" + notes(it.does) + "</p><p class='vx-ex'>e.g. " + notes(it.ex) + "</p>";
      vxAgain(info, "in");
    }
    b.items.forEach(function (it, i) {
      var t = button("vx-ap-tile", svg(ICON[it.k]) + "<b>" + it.name + "</b>");
      t.addEventListener("click", function () { pick(i); });
      add(tiles, t);
    });
    add(w, tiles, h("div", "vx-two"));
    add(w.lastChild, stage, info);
    pick(0);
    return w;
  };

  /* ---- 7.2 almost right: run the AI's code with a normal list, then with an empty one. The line that is running
     lights up; the empty list stops it.
     { file, prompt, lines: [html], runs: [{ label, path: [line numbers], out, ok, note }] } */
  B.coderun = function (b) {
    var w = vxBox("vx-code", "Run the code"), clock = vxClock(), done = {};
    var code = h("ol", "vx-co-lines"), con = vxLive("vx-co-out"), acts = h("div", "vx-row"), note = vxLive("vx-co-note");
    b.lines.forEach(function (l) { add(code, h("li", null, "<code>" + l + "</code>")); });
    function lit(n, cls) { each(code.children, function (li, i) { li.classList.toggle("now", i === n && !cls); li.classList.toggle("err", i === n && cls === "err"); }); }
    b.runs.forEach(function (r) {
      var x = button("btn sm" + (r.ok ? "" : " vx-warnbtn"), svg("play") + "<span class='vx-mono'>" + r.label + "</span>");
      x.addEventListener("click", function () {
        clock.clear(); lit(-1); note.innerHTML = ""; con.className = "vx-co-out"; con.innerHTML = "<span class='vx-cur'></span>";
        r.path.forEach(function (n, i) { clock.at(i * 330, function () { lit(n); }); });
        clock.at(r.path.length * 330, function () {
          var end = r.path[r.path.length - 1];
          lit(r.ok ? -1 : end, r.ok ? "" : "err");
          con.className = "vx-co-out " + (r.ok ? "ok" : "bad"); con.innerHTML = r.out;
          note.innerHTML = "<p class='" + (r.ok ? "vx-ok" : "vx-no") + "'>" + svg(r.ok ? "check" : "warn") + "<span>" + notes(r.note) + "</span></p>";
          vxAgain(note, "in");
          done[r.label] = 1; x.classList.add("done");
        });
      });
      add(acts, x);
    });
    con.innerHTML = "<span class='vx-cur'></span>";
    add(w, h("p", "vx-co-prompt", svg("chat") + "<span><b>Prompt:</b> <i>" + b.prompt + "</i></span>"),
      h("div", "vx-co-win", "<div class='vx-co-bar'><i></i><i></i><i></i><b>" + b.file + "</b></div>"), acts, note);
    add(w.querySelector(".vx-co-win"), code, con);
    return w;
  };

  /* ---- 7.3 a balanced answer: tap benefits and limitations to put them on the scale. When both sides weigh the same,
     the balanced sentence appears.
     { left: { name, items: [{ b, html }] }, right: { name, items }, hint, done, heavy: [left, right] } */
  B.balance = function (b) {
    var w = vxBox("vx-bal", b.left.name + " and " + b.right.name), on = [[], []];
    var stage = h("div", "vx-stage vx-ba-stage"), msg = vxLive("vx-ba-msg"), cols = h("div", "vx-two vx-ba-cols");
    stage.innerHTML = "<svg class='vx-art' viewBox='0 0 480 230' aria-hidden='true'><path class='vx-ba-foot' d='M190 222 H290 L272 206 H208 Z'/><path class='vx-ba-post' d='M240 208 V58'/>" +
      "<g class='vx-ba-beam'><path d='M92 58 H388'/><g class='vx-ba-pan l'><path class='s' d='M92 58 L52 142 M92 58 L132 142'/><path class='p' d='M40 142 H144 Q136 168 92 168 Q48 168 40 142 Z'/><g class='vx-ba-load'></g></g>" +
      "<g class='vx-ba-pan r'><path class='s' d='M388 58 L348 142 M388 58 L428 142'/><path class='p' d='M336 142 H440 Q432 168 388 168 Q344 168 336 142 Z'/><g class='vx-ba-load'></g></g></g><circle class='vx-ba-hub' cx='240' cy='58' r='11'/></svg>";
    var loads = stage.querySelectorAll(".vx-ba-load");
    function draw() {
      var d = on[1].length - on[0].length, a = Math.max(-14, Math.min(14, d * 5));
      stage.style.setProperty("--a", a + "deg");
      [0, 1].forEach(function (s) {
        var x0 = s ? 388 : 92;
        loads[s].innerHTML = on[s].map(function (i, k) { var row = Math.floor(k / 3), n = Math.min(3, on[s].length - row * 3); return "<g class='vx-ba-w' transform='translate(" + (x0 + (k % 3 - (n - 1) / 2) * 31) + " " + (141 - row * 27) + ")'><path d='M-13 0 L-10 -19 H10 L13 0 Z'/><circle cy='-22' r='4'/></g>"; }).join("");
      });
      var even = on[0].length && on[0].length === on[1].length;
      stage.classList.toggle("even", !!even);
      msg.innerHTML = !on[0].length && !on[1].length ? "<p class='vx-hint'>" + b.hint + "</p>" : even ? "<p class='vx-ok'>" + svg("check") + "<span>" + notes(b.done) + "</span></p>" : "<p class='vx-hint'>" + notes(b.heavy[d < 0 ? 0 : 1]) + "</p>";
    }
    [b.left, b.right].forEach(function (side, s) {
      var c = h("div", "vx-ba-col s" + s, "<h5>" + side.name + "</h5>");
      side.items.forEach(function (it, i) {
        var x = button("vx-ba-item", "<b>" + it.b + "</b>" + (it.html ? "<span>" + it.html + "</span>" : ""));
        x.setAttribute("aria-pressed", "false");
        x.addEventListener("click", function () { var at = on[s].indexOf(i); if (at === -1) on[s].push(i); else on[s].splice(at, 1); x.classList.toggle("on", at === -1); x.setAttribute("aria-pressed", at === -1 ? "true" : "false"); draw(); });
        add(c, x);
      });
      add(cols, c);
    });
    add(w, stage, msg, cols);
    draw();
    return w;
  };

  /* ---- 7.3 what makes AI trustworthy: six qualities round a wheel. Explore them, or decide which one is missing
     when a system fails.
     { center, tabs: [explore, missing], items: [{ icon, name, means }], ask, cases: [{ t, g, why }] } */
  B.trustwheel = function (b) {
    var ctx = CTX, w = vxBox("vx-trust", b.center), mode = 0, ci = 0, tried = {}, score = 0, n = b.items.length;
    practiceTotal += b.cases.length;
    var wheel = h("div", "vx-tw-wheel"), panel = vxLive("vx-tw-panel"), nodes = [];
    add(wheel, h("span", "vx-tw-mid", svg("shield") + "<b>" + b.center + "</b>"));
    b.items.forEach(function (it, i) {
      var a = (-90 + i * 360 / n) * Math.PI / 180, x = button("vx-tw-node", ico(it.icon) + "<b>" + it.name + "</b>");
      x.style.setProperty("--x", (50 + 37 * Math.cos(a)).toFixed(2) + "%"); x.style.setProperty("--y", (50 + 38 * Math.sin(a)).toFixed(2) + "%");
      x.addEventListener("click", function () { tap(i); });
      nodes.push(x); add(wheel, x);
    });
    var tabs = sxTabs(b.tabs, 0, function (i) { mode = i; draw(); });
    function light(k, cls) { nodes.forEach(function (x, i) { x.classList.remove("on", "gap", "miss"); if (i === k) x.classList.add(cls); }); }
    function draw() {
      light(-1); wheel.classList.toggle("ask", mode === 1);
      if (mode === 0) { tap(0); return; }
      if (ci >= b.cases.length) {
        panel.innerHTML = "<h5>" + score + " / " + b.cases.length + "</h5>";
        var re = button("btn sm ghost", svg("repeat") + "Try again");
        re.addEventListener("click", function () { ci = 0; score = 0; tried = {}; draw(); }); add(panel, re); return;
      }
      panel.innerHTML = "<p class='vx-hint'>" + b.ask + "</p><p class='vx-q'><span class='vx-num'>" + (ci + 1) + "</span><span>" + notes(b.cases[ci].t) + "</span></p>";
      vxAgain(panel, "in");
    }
    function tap(i) {
      if (mode === 0) { light(i, "on"); panel.innerHTML = "<h5>" + ico(b.items[i].icon) + b.items[i].name + "</h5><p>" + notes(b.items[i].means) + "</p>"; vxAgain(panel, "in"); return; }
      if (ci >= b.cases.length || tried[ci]) return;
      var c = b.cases[ci], ok = c.g === i;
      tried[ci] = 1; record(ctx + "." + ci, ok); if (ok) score++;
      if (typeof hitStreak === "function") hitStreak(ok);
      light(c.g, "gap"); if (!ok) nodes[i].classList.add("miss");
      panel.innerHTML += vxVerdict(ok, "<b>" + b.items[c.g].name + ":</b> " + c.why);
      var nx = button("btn sm", ci + 1 < b.cases.length ? "Next →" : "See your score");
      nx.addEventListener("click", function () { ci++; draw(); }); add(panel, nx);
    }
    add(w, tabs, h("div", "vx-two vx-tw-two"));
    add(w.lastChild, wheel, panel);
    draw();
    return w;
  };
