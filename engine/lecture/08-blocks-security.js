  /* ================================================================== Week 6: cybersecurity (6.1, 6.2, 6.3)
     Interactive pictures and demonstrations for the security lectures. Every text a student reads comes from the
     lecture file (the block's fields); these functions only draw and move it. Class names start with sx-. */

  /* a small toolbar of tabs: names, the one chosen, and what happens on a choice */
  function sxTabs(names, on, pick) {
    var bar = h("div", "sx-tabs");
    names.forEach(function (n, i) {
      var b = button("sx-tab" + (i === on ? " on" : ""), n);
      b.setAttribute("aria-pressed", i === on ? "true" : "false");
      b.addEventListener("click", function () {
        each(bar.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
        pick(i);
      });
      add(bar, b);
    });
    return bar;
  }

  /* ---- 6.1 threat, vulnerability, risk: the lecture's two analogies (a house, a university network) drawn as a
     scene. The threat keeps trying; the reader closes the vulnerability with the control, and the risk falls.
     { scenes: [{ art: "house" | "network", name, asset, threat, vuln, risk, control, closed }], note } */
  B.riskscene = function (b) {
    var w = h("div", "sx sx-risk rv"), cur = 0, closed = false, timer = 0;
    var stage = h("div", "sx-risk-stage"), side = h("div", "sx-risk-side"), meter = h("div", "sx-risk-meter"), ctl = button("btn sm sx-risk-btn", "");
    meter.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.scenes.map(function (s) { return s.name; }), 0, function (i) { cur = i; closed = false; draw(); });
    function art(s) {
      if (s.art === "house") return "<svg viewBox='0 0 320 200' class='sx-art' aria-hidden='true'>" +
        "<path class='sx-ground' d='M0 182 H320'/>" +
        "<path class='sx-wall' d='M60 182 V96 L150 40 L240 96 V182 Z'/>" +
        "<rect class='sx-door' x='164' y='128' width='34' height='54' rx='3'/>" +
        "<g class='sx-win" + (closed ? " shut" : "") + "'><rect class='sx-frame' x='84' y='120' width='52' height='42' rx='3'/>" +
          "<rect class='sx-pane' x='86' y='122' width='" + (closed ? 48 : 18) + "' height='38'/><path class='sx-bar' d='" + (closed ? "M110 120 V162" : "M104 120 V162") + "'/></g>" +
        "<g class='sx-asset'><rect x='98' y='146' width='24' height='14' rx='2'/><path d='M94 162 H126'/></g>" +
        "<g class='sx-thief" + (closed ? " bounce" : " in") + "'><circle cx='0' cy='-30' r='8'/><path d='M0 -22 V2 M-10 -12 L10 -12 M0 2 L-8 20 M0 2 L8 20'/><path class='sx-mask' d='M-7 -32 H7'/></g>" +
        "</svg>";
      return "<svg viewBox='0 0 320 200' class='sx-art' aria-hidden='true'>" +
        "<g class='sx-cloud'><path d='M18 70 Q18 48 40 50 Q48 32 68 40 Q86 34 90 54 Q106 56 102 72 Z'/><text x='60' y='64'>Internet</text></g>" +
        "<g class='sx-server" + (closed ? " safe" : "") + "'><rect x='140' y='60' width='56' height='92' rx='6'/><path d='M150 80 H186 M150 98 H186 M150 116 H186'/>" +
          "<circle class='sx-led' cx='186' cy='136' r='4'/><text x='168' y='172'>" + (closed ? "updated" : "no update") + "</text></g>" +
        "<g class='sx-db'><path d='M240 86 V126 Q266 140 292 126 V86'/><path d='M240 106 Q266 120 292 106'/><ellipse cx='266' cy='86' rx='26' ry='9'/></g>" +
        "<path class='sx-link' d='M102 70 Q122 70 140 96 M196 106 H240'/>" +
        "<g class='sx-pkts" + (closed ? " blocked" : " through") + "'><circle r='5'/><circle r='5'/><circle r='5'/></g>" +
        (closed ? "<g class='sx-shield'><path d='M128 92 L140 86 L152 92 V104 Q152 114 140 120 Q128 114 128 104 Z'/></g>" : "") +
        "</svg>";
    }
    function row(k, label, text, tone) { return "<li class='sx-rk-" + k + (tone ? " " + tone : "") + "'><b>" + label + "</b><span>" + text + "</span></li>"; }
    function draw() {
      var s = b.scenes[cur];
      stage.innerHTML = art(s);
      side.innerHTML = "<ul class='sx-rk-list'>" + row("a", "Asset", s.asset) + row("t", "Threat", s.threat) +
        row("v", "Vulnerability", closed ? "<s>" + s.vuln + "</s> " + (s.closed || "") : s.vuln, closed ? "done" : "hot") +
        row("c", "Control", s.control, closed ? "done" : "") + "</ul>";
      meter.className = "sx-risk-meter " + (closed ? "low" : "high");
      meter.innerHTML = "<span class='sx-rm-bar'><i></i></span><b>Risk: " + (closed ? "low" : "high") + "</b><small>" + (closed ? b.note : s.risk) + "</small>";
      ctl.innerHTML = closed ? svg("repeat") + "Undo the control" : svg("shield") + "Apply the control: " + s.control;
    }
    ctl.addEventListener("click", function () { closed = !closed; draw(); });
    add(w, tabs, h("div", "sx-risk-grid"), meter, ctl);
    var grid = w.querySelector(".sx-risk-grid"); add(grid, stage, side);
    draw();
    return w;
  };

  /* ---- 6.1 the CIA triad: a triangle of the three goals. Goals: tap a corner for its meaning, example and controls.
     Controls: tap a control to see the goals it mainly protects. Harmed?: for each situation, tap the goal it harms.
     { goals: [{ k: "c"|"i"|"a", name, means, ex, controls }], controls: [{ name, does, protects: ["c"…] }],
       cases: [{ t, g }], modes?: ["goals", "controls", "harmed"] } */
  B.ciatriad = function (b) {
    var ctx = CTX, w = h("div", "sx sx-cia rv"), mode = 0, sel = null, ci = 0, score = 0, tried = {};
    var cases = (b.modes && b.modes.indexOf("harmed") === -1) ? [] : (b.cases || []);
    practiceTotal += cases.length;
    var POS = { c: [160, 34], i: [52, 214], a: [268, 214] }, ICON = { c: "lock", i: "check", a: "bolt" };
    var tri = h("div", "sx-cia-tri"), panel = h("div", "sx-cia-panel"), chips = h("div", "sx-cia-chips");
    panel.setAttribute("aria-live", "polite");
    /* modes: which tabs to show (default all three; "harmed" only when there are cases) */
    var NAMES = { goals: "Goals", controls: "Controls", harmed: "Which goal is harmed?" }, ORDER = ["goals", "controls", "harmed"];
    var modes = (b.modes || ORDER).filter(function (m) { return NAMES[m] && (m !== "harmed" || cases.length) && (m !== "controls" || (b.controls || []).length); });
    mode = ORDER.indexOf(modes[0]);
    var tabs = modes.length > 1 ? sxTabs(modes.map(function (m) { return NAMES[m]; }), 0, function (i) { mode = ORDER.indexOf(modes[i]); sel = null; draw(); }) : null;
    tri.innerHTML = "<svg viewBox='0 0 320 250' class='sx-art' aria-hidden='true'><path class='sx-tri' d='M160 34 L52 214 L268 214 Z'/>" +
      "<text class='sx-tri-mid' x='160' y='158'>CIA</text></svg>";
    var nodes = {};
    b.goals.forEach(function (g) {
      var n = button("sx-cia-node sx-g-" + g.k, svg(ICON[g.k] || "shield") + "<b>" + g.name + "</b>");
      n.style.left = (POS[g.k][0] / 3.2) + "%"; n.style.top = (POS[g.k][1] / 2.5) + "%";
      n.addEventListener("click", function () { tap(g.k); });
      nodes[g.k] = n; add(tri, n);
    });
    function goal(k) { return b.goals.filter(function (g) { return g.k === k; })[0]; }
    function light(ks, cls) { Object.keys(nodes).forEach(function (k) { nodes[k].classList.remove("lit", "sx-bad", "ok"); if (ks.indexOf(k) !== -1) nodes[k].classList.add(cls || "lit"); }); }
    function tap(k) {
      if (mode === 0) { sel = k; draw(); return; }
      if (mode === 2 && ci < cases.length) {
        var c = cases[ci], ok = c.g === k;
        if (!tried[ci]) { tried[ci] = 1; record(ctx + "." + ci, ok); if (ok) score++; if (typeof hitStreak === "function") hitStreak(ok); }
        light([c.g], "sx-bad");
        if (!ok) nodes[k].classList.add("miss");
        panel.innerHTML = "<p class='sx-cia-case'>" + c.t + "</p><p class='" + (ok ? "sx-ok" : "sx-no") + "'><b>" + (ok ? "Right: " : "Not quite: ") + "</b>" +
          goal(c.g).name.toLowerCase() + " is harmed (" + goal(c.g).name.toLowerCase() + ": " + goal(c.g).means.charAt(0).toLowerCase() + goal(c.g).means.slice(1).replace(/\.$/, "") + ").</p>";
        var nx = button("btn sm", ci + 1 < cases.length ? "Next situation →" : "See your score");
        nx.addEventListener("click", function () { ci++; each(tri.querySelectorAll(".miss"), function (x) { x.classList.remove("miss"); }); draw(); });
        add(panel, nx);
      }
    }
    function draw() {
      chips.innerHTML = ""; chips.hidden = mode !== 1;
      tri.classList.toggle("ask", mode === 2);
      if (mode === 0) {
        light(sel ? [sel] : []);
        var g = sel && goal(sel);
        panel.innerHTML = g ? "<h5>" + g.name + "</h5><p>" + g.means + "</p><p class='sx-ex'><i>" + g.ex + "</i></p><p class='sx-ctl'><b>Controls:</b> " + g.controls + "</p>"
          : "<p class='sx-hint'>Tap a goal on the triangle.</p>";
      } else if (mode === 1) {
        light([]);
        panel.innerHTML = "<p class='sx-hint'>Tap a control to see which goals it mainly protects.</p>";
        b.controls.forEach(function (c) {
          var x = button("sx-chip", c.name);
          x.addEventListener("click", function () {
            each(chips.children, function (y) { y.classList.toggle("on", y === x); });
            light(c.protects);
            panel.innerHTML = "<h5>" + c.name + "</h5><p>" + c.does + ".</p><p class='sx-ctl'><b>Protects mainly:</b> " +
              (c.protects.length === 3 ? "all three" : c.protects.map(function (k) { return goal(k).name.toLowerCase(); }).join(", ")) + "</p>";
          });
          add(chips, x);
        });
      } else {
        light([]);
        if (ci >= cases.length) {
          panel.innerHTML = "<p class='sx-ok'><b>" + score + " of " + cases.length + "</b> right.</p>";
          var again = button("btn sm ghost", "Try again");
          again.addEventListener("click", function () { ci = 0; score = 0; tried = {}; draw(); });
          add(panel, again);
        } else panel.innerHTML = "<p class='sx-q'><span>" + (ci + 1) + " / " + cases.length + "</span>" + cases[ci].t + "</p><p class='sx-hint'>Tap the goal it harms.</p>";
      }
    }
    var grid = h("div", "sx-cia-grid");
    add(grid, tri, h("div", "sx-cia-right"));
    add(grid.lastChild, chips, panel);
    add(w, tabs, grid);
    draw();
    return w;
  };

  /* ---- 6.2 warm-up: an inbox of subject lines; mark each real or suspicious, then see why.
     { items: [{ subject, verdict: "real" | "suspicious", why }] } */
  B.inbox = function (b) {
    var ctx = CTX, w = h("div", "sx sx-inbox rv"), list = h("ol", "sx-mails");
    practiceTotal += b.items.length;
    b.items.forEach(function (it, i) {
      var li = h("li", "sx-mail");
      li.innerHTML = "<span class='sx-mail-ico'>" + svg("doc") + "</span><span class='sx-mail-s'>" + it.subject + "</span>" +
        "<span class='sx-mail-act'><button type='button' data-v='real'>Real</button><button type='button' data-v='suspicious'>Suspicious</button></span><p class='sx-mail-why' hidden></p>";
      each(li.querySelectorAll("button"), function (x) {
        x.addEventListener("click", function () {
          var ok = x.dataset.v === it.verdict;
          each(li.querySelectorAll("button"), function (y) { y.disabled = true; y.classList.toggle("on", y.dataset.v === it.verdict); });
          if (!ok) x.classList.add("miss");
          li.classList.add(it.verdict === "real" ? "is-real" : "is-sus");
          var why = li.querySelector(".sx-mail-why");
          why.innerHTML = "<b>" + (ok ? "Right: " : "Not quite: ") + (it.verdict === "real" ? "real." : "suspicious.") + "</b> " + it.why;
          why.hidden = false;
          record(ctx + "." + i, ok);
          if (typeof hitStreak === "function") hitStreak(ok);
        });
      });
      add(list, li);
    });
    add(w, list);
    return w;
  };

  /* replay a lab's animation on its own while it is on screen: it starts again when the reader scrolls to it, rests
     between runs, and stops when it is scrolled away or the tab is hidden. Not with less motion (reduce). */
  var SX_REST = 2600;
  function sxAutoplay(w, replay, halt) {
    var st = { on: false, held: false };
    if (reduce || !("IntersectionObserver" in window)) return st;
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (e.isIntersecting && !st.on) { st.on = true; replay(); }
      else if (!e.isIntersecting && st.on) { st.on = false; halt(); }
    }, { threshold: .35 }).observe(w);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && st.on) { st.held = true; halt(); }
      else if (!document.hidden && st.held) { st.held = false; if (st.on) replay(); }
    });
    return st;
  }

  /* ---- 6.2 types of malware: a small lab of computers; choose a type and watch what it does.
     { items: [{ k: virus|worm|trojan|ransomware|spyware|keylogger|botnet, name, how, effect }] } */
  B.malwarelab = function (b) {
    var w = h("div", "sx sx-mal rv"), cur = 0, t = [], kl = "";
    var stage = h("div", "sx-mal-stage"), info = h("div", "sx-mal-info"), play = button("btn sm", svg("play") + "Play again");
    info.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.items.map(function (it) { return it.name; }), 0, function (i) { cur = i; show(); });
    tabs.classList.add("sx-scroll");
    function later(fn, ms) { t.push(setTimeout(fn, reduce ? 0 : ms)); }
    function stop() { t.forEach(clearTimeout); t = []; }
    function pc(n, extra) { return "<div class='sx-pc" + (extra ? " " + extra : "") + "' data-n='" + n + "'>" + svg("monitor") + "<span class='sx-pc-badge'></span></div>"; }
    function show() {
      stop();
      var it = b.items[cur], k = it.k, html = "";
      info.innerHTML = "<h5>" + it.name + "</h5><p><b>How it works:</b> " + it.how + "</p><p><b>Typical effect:</b> " + it.effect + "</p>";
      if (k === "virus") html = "<div class='sx-files'>" + [1, 2, 3, 4, 5].map(function (n) { return "<span class='sx-file' data-n='" + n + "'>" + svg("doc") + "</span>"; }).join("") + "</div><p class='sx-cap'>A file with a virus is opened…</p>";
      else if (k === "worm") html = "<div class='sx-netrow'>" + [1, 2, 3, 4, 5].map(function (n) { return pc(n); }).join("<i class='sx-wire'></i>") + "</div><p class='sx-cap'>Nobody opens a file.</p>";
      else if (k === "trojan") html = "<div class='sx-troj'><span class='sx-gift'>" + svg("star") + "<b>Useful program</b></span><span class='sx-bdoor'>" + svg("exit") + "<b>back door</b></span><span class='sx-att'>" + svg("user") + "<b>attacker</b></span></div>";
      else if (k === "ransomware") html = "<div class='sx-files'>" + [1, 2, 3, 4, 5].map(function (n) { return "<span class='sx-file' data-n='" + n + "'>" + svg("doc") + "</span>"; }).join("") + "</div><div class='sx-note' hidden>" + svg("lock") + "<b>" + (b.ransomNote || "files cannot be opened") + "</b></div>";
      else if (k === "spyware") html = "<div class='sx-spy'><div class='sx-browser'><span>" + svg("globe") + "</span><ol class='sx-hist'></ol></div><div class='sx-eye'>" + svg("eye") + "<ol class='sx-log'></ol></div></div>";
      else if (k === "keylogger") html = "<div class='sx-kl'><label class='sx-kl-in'>Type a password here <input type='text' maxlength='24' autocomplete='off' autocorrect='off' autocapitalize='off' spellcheck='false' data-lpignore='true' data-1p-ignore='true' data-bwignore='true' data-form-type='other' aria-label='Type something: the keylogger records every key'></label><div class='sx-eye'>" + svg("keyboard") + "<code class='sx-keys'></code></div></div>";
      else if (k === "botnet") html = "<div class='sx-bot'><span class='sx-boss'>" + svg("user") + "<b>attacker</b></span><div class='sx-bots'>" + [1, 2, 3, 4, 5, 6].map(function (n) { return pc(n, "bot"); }).join("") + "</div><span class='sx-target'>" + svg("monitor") + "<b>a website</b><i class='sx-load'><i></i></i></span></div>";
      stage.innerHTML = html;
      stage.className = "sx-mal-stage"; /* a fresh start: no flood or crash left from the last run */
      stage.dataset.k = k;
      run(k);
      /* how long each animation runs (ms), then the rest and the next run; the keylogger waits for the reader's typing */
      var END = { virus: 4000, worm: 3600, trojan: 2400, ransomware: 2700, botnet: 3700, spyware: 700 + (b.spyItems || ["", ""]).length * 700 };
      if (auto && auto.on && END[k]) later(show, END[k] + SX_REST);
    }
    function run(k) {
      var q = function (s) { return stage.querySelector(s); }, qa = function (s) { return stage.querySelectorAll(s); };
      if (k === "virus") {
        later(function () { q(".sx-file[data-n='1']").classList.add("open", "sx-bad"); q(".sx-cap").textContent = "…it spreads when the file is opened: files are damaged or deleted."; }, 1600);
        [2, 3, 4].forEach(function (n, i) { later(function () { q(".sx-file[data-n='" + n + "']").classList.add("sx-bad"); }, 2200 + i * 450); });
        later(function () { q(".sx-file[data-n='4']").classList.add("gone"); }, 3800);
      } else if (k === "worm") {
        [1, 2, 3, 4, 5].forEach(function (n, i) { later(function () { q(".sx-pc[data-n='" + n + "']").classList.add("sx-bad"); if (i) qa(".sx-wire")[i - 1].classList.add("hot"); }, 400 + i * 550); });
        later(function () { stage.classList.add("crash"); q(".sx-cap").textContent = "It spreads by itself across the network: the network slows down or crashes."; }, 3300);
      } else if (k === "trojan") {
        later(function () { q(".sx-gift").classList.add("open"); }, 600);
        later(function () { q(".sx-bdoor").classList.add("on"); }, 1400);
        later(function () { q(".sx-att").classList.add("in"); }, 2100);
      } else if (k === "ransomware") {
        [1, 2, 3, 4, 5].forEach(function (n, i) { later(function () { q(".sx-file[data-n='" + n + "']").classList.add("locked"); }, 400 + i * 350); });
        later(function () { q(".sx-note").hidden = false; }, 2400);
      } else if (k === "spyware") {
        (b.spyItems || ["browsing", "personal data"]).forEach(function (p, i) {
          later(function () { add(q(".sx-hist"), h("li", null, p)); add(q(".sx-log"), h("li", "in", p)); }, 500 + i * 700);
        });
      } else if (k === "keylogger") {
        var inp = q("input"), keys = q(".sx-keys");
        kl = "";
        inp.addEventListener("keydown", function (e) {
          if (e.key.length === 1) kl += e.key; else if (e.key === "Backspace") kl += "⌫";
          keys.textContent = kl.slice(-30);
          keys.classList.remove("blip"); void keys.offsetWidth; keys.classList.add("blip");
        });
        inp.addEventListener("input", function (e) { if (e.inputType === "insertText" && e.data && !kl.endsWith(e.data)) { kl += e.data; keys.textContent = kl.slice(-30); } });
      } else if (k === "botnet") {
        [1, 2, 3, 4, 5, 6].forEach(function (n, i) { later(function () { q(".sx-pc[data-n='" + n + "']").classList.add("sx-bad"); }, 300 + i * 250); });
        later(function () { stage.classList.add("flood"); }, 2000);
        later(function () { q(".sx-target").classList.add("down"); }, 3400);
      }
    }
    play.addEventListener("click", show);
    var grid = h("div", "sx-mal-grid");
    add(grid, stage, info);
    var manual = reduce || !("IntersectionObserver" in window);
    add(w, tabs, grid, manual ? play : null);
    var auto = null;
    show();
    auto = sxAutoplay(w, show, stop);
    return w;
  };

  /* ---- 6.2 anatomy of a phishing email: a (fictional) message in a mail window; find its red flags by tapping
     them. Hovering or focusing the button shows where its link really goes, in a status bar.
     { label, from, subject, greeting, body: [{ text, flag? }], button, link, sign: [..], flags: [{ k, text }] } */
  B.phishmail = function (b) {
    var ctx = CTX, w = h("div", "sx sx-phish rv"), found = {}, shown = false, flags = b.flags || [];
    practiceTotal += 1;
    var num = {}; flags.forEach(function (f, i) { num[f.k] = i + 1; });
    function spot(k, html, tag) { return "<" + (tag || "span") + " class='sx-spot' data-k='" + k + "' tabindex='0' role='button'>" + html + "<i class='sx-pin'>" + (num[k] || "") + "</i></" + (tag || "span") + ">"; }
    var mail = h("div", "sx-mailwin");
    mail.innerHTML = "<div class='sx-mw-bar'><span></span><span></span><span></span><b>Inbox</b><small>" + (b.label || "") + "</small></div>" +
      "<div class='sx-mw-head'><p><span>From:</span> " + spot("from", b.from) + "</p><p><span>Subject:</span> " + spot("subject", "<b>" + b.subject + "</b>") + "</p></div>" +
      "<div class='sx-mw-body'><p>" + spot("greet", b.greeting) + "</p>" +
        b.body.map(function (p) { return "<p>" + (p.flag ? spot(p.flag, p.text) : p.text) + "</p>"; }).join("") +
        "<p class='sx-mw-btnrow'>" + spot("link", "<span class='sx-mw-btn'>" + b.button + "</span>") + "</p>" +
        "<p>" + spot("sign", b.sign.join("<br>")) + "</p></div>" +
      "<div class='sx-mw-status' aria-hidden='true'></div>";
    var side = h("div", "sx-flags"), count = h("p", "sx-flag-count"), showAll = button("btn sm ghost", "Show all red flags");
    count.setAttribute("aria-live", "polite");
    var ol = h("ol", "sx-flag-list");
    flags.forEach(function (f) { add(ol, h("li", null, "<i>" + num[f.k] + "</i><span>" + f.text + "</span>")); });
    add(side, h("h5", null, "Red flags"), count, ol, showAll);
    var status = mail.querySelector(".sx-mw-status");
    function hit(k, auto) {
      if (found[k]) return;
      found[k] = 1;
      each(mail.querySelectorAll(".sx-spot[data-k='" + k + "']"), function (x) { x.classList.add("hit"); });
      var li = ol.children[num[k] - 1]; if (li) li.classList.add("on");
      var n = Object.keys(found).length;
      count.innerHTML = "<b>" + n + " of " + flags.length + "</b> found" + (n === flags.length && !shown ? " — all of them." : "");
      if (n === flags.length && !auto) { record(ctx, !shown); if (typeof hitStreak === "function") hitStreak(!shown); }
    }
    each(mail.querySelectorAll(".sx-spot"), function (x) {
      x.addEventListener("click", function (e) { e.preventDefault(); hit(x.dataset.k); });
      x.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(x.dataset.k); } });
    });
    var btn = mail.querySelector(".sx-spot[data-k='link']");
    function peek(on) { status.textContent = on ? "Link: " + b.link : ""; status.classList.toggle("on", on); }
    btn.addEventListener("pointerenter", function () { peek(true); }); btn.addEventListener("pointerleave", function () { peek(false); });
    btn.addEventListener("focus", function () { peek(true); }); btn.addEventListener("blur", function () { peek(false); });
    showAll.addEventListener("click", function () { if (Object.keys(found).length < flags.length) { if (!shown) record(ctx, false); shown = true; } flags.forEach(function (f) { hit(f.k, true); }); });
    count.innerHTML = "<b>0 of " + flags.length + "</b> found. Tap each suspicious part of the email.";
    var grid = h("div", "sx-phish-grid"); add(grid, mail, side);
    add(w, grid);
    return w;
  };

  /* ---- 6.2 authentication: choose how a login proves who you are; it is MFA only with two or more DIFFERENT
     factors. With a password, its length is checked against the guidance (15 alone, 8 with MFA).
     { factors: [{ k, name, ex }], methods: [{ label, f, pw? }], alone, withMfa, rules: [..] } */
  B.authlab = function (b) {
    var w = h("div", "sx sx-auth rv"), on = {};
    var pick = h("div", "sx-auth-pick"), slots = h("div", "sx-auth-slots"), verdict = h("div", "sx-auth-verdict"), pw = h("div", "sx-auth-pw");
    verdict.setAttribute("aria-live", "polite");
    var ICON = { know: "keyboard", have: "phone", are: "user" };
    b.factors.forEach(function (f) { add(slots, h("div", "sx-slot sx-f-" + f.k, svg(ICON[f.k] || "lock") + "<b>" + f.name + "</b><small>" + f.ex + "</small>")); });
    add(pick, h("p", "sx-hint", "Choose up to three ways to log in:"));
    var row = h("div", "sx-chips"); add(pick, row);
    b.methods.forEach(function (m, i) {
      var c = button("sx-chip sx-f-" + m.f, m.label);
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        if (on[i]) delete on[i]; else if (Object.keys(on).length < 3) on[i] = 1;
        draw();
      });
      add(row, c);
    });
    pw.innerHTML = "<label>Try a password <input type='text' autocomplete='off' spellcheck='false' maxlength='64' aria-label='Try a password'></label><div class='sx-pw-meter'><i></i></div><p class='sx-pw-says'></p>";
    var input = pw.querySelector("input");
    input.addEventListener("input", draw);
    var rules = h("div", "sx-auth-rules", "<h5>" + (b.rulesTitle || "Passwords") + "</h5>" + bullets(b.rules || []).outerHTML);
    function draw() {
      var picked = Object.keys(on).map(function (i) { return b.methods[i]; }), kinds = {};
      picked.forEach(function (m) { kinds[m.f] = 1; });
      each(row.children, function (c, i) { c.classList.toggle("on", !!on[i]); c.setAttribute("aria-pressed", on[i] ? "true" : "false"); });
      each(slots.children, function (s, i) { s.classList.toggle("lit", !!kinds[b.factors[i].k]); });
      var n = Object.keys(kinds).length, mfa = n >= 2, name = function (k) { return b.factors.filter(function (f) { return f.k === k; })[0].name; };
      if (!picked.length) verdict.innerHTML = "<p class='sx-hint'>Nothing chosen yet.</p>";
      else if (mfa) verdict.innerHTML = "<p class='sx-ok'>" + svg("check") + "<b>MFA:</b> " + n + " different factors (" + Object.keys(kinds).map(name).join(" + ") + ").</p>";
      else verdict.innerHTML = "<p class='sx-no'>" + svg("close") + "<b>Not MFA:</b> " + (picked.length > 1 ? "all of these are " + name(picked[0].f) + ". MFA needs two or more different factors." : "one factor only (" + name(picked[0].f) + ").") + "</p>";
      var usesPw = picked.some(function (m) { return m.pw; });
      pw.hidden = !usesPw;
      if (usesPw) {
        var need = mfa ? b.withMfa : b.alone, len = Array.from(input.value).length, ok = len >= need;
        pw.querySelector(".sx-pw-meter i").style.width = Math.min(100, len / need * 100) + "%";
        pw.classList.toggle("ok", ok);
        pw.querySelector(".sx-pw-says").innerHTML = "<b>" + len + " / " + need + "</b> characters " + (mfa ? "(a password with MFA)" : "(a password used alone)") + (ok ? ": long enough." : ".");
      }
    }
    var grid = h("div", "sx-auth-grid"); add(grid, pick, h("div", "sx-auth-right"));
    add(grid.lastChild, slots, verdict, pw);
    add(w, grid, rules);
    draw();
    return w;
  };

  /* ---- 6.2 how encryption works: type a message, encrypt it with a key, send it past someone listening on the
     network, and decrypt it. Symmetric (one shared key) or public-key (the public key encrypts; only the private
     key decrypts). With the wrong key it stays unreadable. The scrambling is a picture of the idea, not a real cipher.
     { plain, steps: [{ name, html }] (the five steps), modes: [{ name, note }], https } */
  B.cryptolab = function (b) {
    var w = h("div", "sx sx-crypt rv"), mode = 0, wrong = false, busy = 0;
    var CH = "AbCdEfGhJkLmNpQrStUvWxYz23456789#$%&!?*+=@";
    function scramble(s, seed) { return Array.from(s).map(function (c, i) { var x = (c.charCodeAt(0) * 7 + seed * 13 + i * 5) % CH.length; return CH[x]; }).join(""); }
    var tabs = sxTabs(b.modes.map(function (m) { return m.name; }), 0, function (i) { mode = i; reset(); });
    var row = h("div", "sx-crypt-row");
    row.innerHTML =
      "<div class='sx-c-end'><b>Sender</b><input class='sx-c-in' maxlength='24' aria-label='Plaintext to send' spellcheck='false'></div>" +
      "<div class='sx-c-key sx-k-enc'>" + svg("lock") + "<span></span></div>" +
      "<div class='sx-c-wire'><span class='sx-c-pkt'></span><div class='sx-c-spy'>" + svg("eye") + "<code></code></div></div>" +
      "<div class='sx-c-key sx-k-dec'>" + svg("lock") + "<span></span></div>" +
      "<div class='sx-c-end'><b>Receiver</b><output class='sx-c-out'></output></div>";
    var steps = h("ol", "sx-c-steps");
    b.steps.forEach(function (s, i) { add(steps, h("li", null, "<i>" + (i + 1) + "</i><b>" + s.name + "</b><span>" + s.html + "</span>")); });
    var ctl = h("div", "sx-c-ctl"), send = button("btn sm", svg("play") + "Encrypt and send"), wk = h("label", "sx-c-wrong", "<input type='checkbox'><span>The receiver uses the wrong key</span>");
    var note = h("p", "sx-c-note"); note.setAttribute("aria-live", "polite");
    add(ctl, send, wk);
    var inp = row.querySelector(".sx-c-in"); inp.value = b.plain;
    var out = row.querySelector(".sx-c-out"), spy = row.querySelector(".sx-c-spy code"), pkt = row.querySelector(".sx-c-pkt");
    function keys() {
      var enc = row.querySelector(".sx-k-enc span"), dec = row.querySelector(".sx-k-dec span");
      row.classList.toggle("pk", mode === 1);
      if (mode === 0) { enc.textContent = "shared key"; dec.textContent = wrong ? "a different key" : "shared key"; }
      else { enc.textContent = "public key"; dec.textContent = wrong ? "public key" : "private key"; }
      row.querySelector(".sx-k-dec").classList.toggle("sx-bad", wrong);
    }
    function lightStep(i) { each(steps.children, function (li, k) { li.classList.toggle("now", k === i); li.classList.toggle("done", k < i); }); }
    function morph(el, from, to, ms, done) {
      if (reduce) { el.textContent = to; if (done) done(); return; }
      var t0 = performance.now(), L = Math.max(from.length, to.length);
      (function f(t) {
        var k = Math.min(1, (t - t0) / ms), n = Math.floor(k * L), s = "";
        for (var i = 0; i < L; i++) s += i < n ? (to[i] || "") : CH[(i * 11 + Math.floor(t / 60)) % CH.length];
        el.textContent = s;
        if (k < 1) busy = requestAnimationFrame(f); else if (done) done();
      })(t0);
    }
    function reset() { cancelAnimationFrame(busy); out.textContent = ""; spy.textContent = ""; out.className = "sx-c-out"; pkt.className = "sx-c-pkt"; note.innerHTML = b.modes[mode].note; lightStep(-1); keys(); }
    function go() {
      reset();
      var plain = inp.value || b.plain, cipher = scramble(plain, 3), bad = scramble(cipher, 8);
      lightStep(0);
      setTimeout(function () { lightStep(1); }, reduce ? 0 : 500);
      morph(spy, plain, cipher, reduce ? 0 : 700, function () {
        lightStep(2);
        pkt.classList.add("go");
        setTimeout(function () {
          lightStep(3);
          morph(out, cipher, wrong ? bad : plain, reduce ? 0 : 800, function () {
            lightStep(wrong ? 3 : 4);
            out.classList.add(wrong ? "sx-bad" : "ok");
            note.innerHTML = wrong ? "<b>Still unreadable:</b> " + (mode === 0 ? "only the same shared key reverses it." : "only the private key decrypts.") : b.modes[mode].note;
          });
        }, reduce ? 0 : 900);
      });
    }
    send.addEventListener("click", go);
    wk.querySelector("input").addEventListener("change", function (e) { wrong = e.target.checked; reset(); });
    add(w, tabs, row, ctl, note, steps, b.https ? h("p", "sx-c-https", svg("lock") + "<span>" + b.https + "</span>") : null);
    reset();
    return w;
  };

  /* ---- 6.2 common cyberattacks: choose an attack and watch it happen.
     { items: [{ k: ddos|mitm|brute|stuffing|sqli|zeroday, name, what, ex }], labels?: {} } */
  B.attacklab = function (b) {
    var w = h("div", "sx sx-atk rv"), cur = 0, t = [], L = b.labels || {};
    var stage = h("div", "sx-atk-stage"), info = h("div", "sx-mal-info"), again = button("btn sm", svg("play") + "Play again");
    info.setAttribute("aria-live", "polite");
    var tabs = sxTabs(b.items.map(function (it) { return it.name; }), 0, function (i) { cur = i; show(); });
    tabs.classList.add("sx-scroll");
    function later(fn, ms) { t.push(setTimeout(fn, reduce ? 0 : ms)); }
    function node(cls, icon, label) { return "<span class='sx-node " + cls + "'>" + svg(icon) + "<b>" + label + "</b></span>"; }
    function show() {
      t.forEach(clearTimeout); t = [];
      var it = b.items[cur], k = it.k, html = "";
      info.innerHTML = "<h5>" + it.name + "</h5><p><b>What happens:</b> " + it.what + "</p><p><b>Example:</b> " + it.ex + "</p>";
      if (k === "ddos") html = "<div class='sx-flood'><div class='sx-bots'>" + Array(8).join("<span class='sx-bot'>" + svg("monitor") + "</span>") + "</div><div class='sx-streams'>" + Array(13).join("<i></i>") + "</div>" + node("sx-srv", "monitor", L.server || "server") + "</div><div class='sx-loadbar'><i></i><b></b></div>";
      else if (k === "mitm") html = "<div class='sx-mitm'>" + node("sx-u", "laptop", L.user || "user") + "<i class='sx-ln'></i>" + node("sx-mid", "wifi", L.wifi || "fake public Wi-Fi") + "<i class='sx-ln'></i>" + node("sx-web", "globe", L.site || "website") + "<span class='sx-env'>" + svg("doc") + "</span><span class='sx-read'>" + svg("eye") + "</span></div>";
      else if (k === "brute") html = "<div class='sx-brute'><div class='sx-lock'>" + svg("lock") + "</div><div class='sx-pinpad'><span>0</span><span>0</span><span>0</span><span>0</span></div><p class='sx-tries'></p></div>";
      else if (k === "stuffing") html = "<div class='sx-stuff'><div class='sx-leak'>" + svg("doc") + "<b>" + (L.leak || "leaked password") + "</b></div><div class='sx-sites'>" + [1, 2, 3, 4].map(function (n) { return "<span class='sx-site' data-n='" + n + "'>" + svg("globe") + "<b>" + (L.siteN || "site") + " " + n + "</b><i></i></span>"; }).join("") + "</div></div>";
      else if (k === "sqli") html = "<div class='sx-sqli'><div class='sx-form'><b>" + (L.form || "a form") + "</b><span class='sx-field'><code></code></span></div><i class='sx-ln'></i><div class='sx-table'>" + Array(7).join("<span></span>") + "</div><b class='sx-cap'>" + (L.db || "database") + "</b></div>";
      else if (k === "zeroday") html = "<div class='sx-zero'><i class='sx-track'></i>" +
        "<span class='sx-z sx-z1'><b>" + (L.vuln || "vulnerability") + "</b></span><span class='sx-z sx-z2'><b>" + (L.attack || "attack") + "</b></span>" +
        "<span class='sx-z sx-z3'><b>" + (L.vendor || "the vendor knows") + "</b></span><span class='sx-z sx-z4'><b>" + (L.patch || "patch") + "</b></span></div>";
      stage.innerHTML = html; stage.dataset.k = k;
      stage.className = "sx-atk-stage"; /* a fresh start: no flood, hit or leak left from the last run */
      run(k);
      var END = { ddos: 3000, mitm: 3000, brute: 3000, stuffing: 2700, sqli: 400 + (L.sql || "malicious SQL").length * 60 + 900, zeroday: 3000 };
      if (auto && auto.on && END[k]) later(show, END[k] + SX_REST);
    }
    function run(k) {
      var q = function (s) { return stage.querySelector(s); };
      if (k === "ddos") {
        later(function () { stage.classList.add("on"); }, 200);
        [20, 45, 70, 92, 100].forEach(function (p, i) { later(function () { q(".sx-loadbar i").style.width = p + "%"; q(".sx-loadbar b").textContent = p < 100 ? p + "%" : (L.offline || "offline"); if (p === 100) q(".sx-srv").classList.add("down"); }, 500 + i * 550); });
      } else if (k === "mitm") {
        later(function () { q(".sx-env").classList.add("a"); }, 300);
        later(function () { q(".sx-read").classList.add("on"); q(".sx-mid").classList.add("sx-bad"); }, 1300);
        later(function () { q(".sx-env").classList.add("b"); }, 2100);
      } else if (k === "brute") {
        var target = 1000 + Math.floor(Math.random() * 8999), n = 0, d = stage.querySelectorAll(".sx-pinpad span"), tries = q(".sx-tries");
        var step = Math.ceil(target / 60);
        (function spin() {
          n = Math.min(target, n + step);
          String(n).padStart(4, "0").split("").forEach(function (c, i) { d[i].textContent = c; });
          tries.textContent = n.toLocaleString("en-US") + " " + (L.tries || "tries");
          if (n < target) later(spin, 40); else { q(".sx-lock").classList.add("open"); stage.classList.add("hit"); }
        })();
      } else if (k === "stuffing") {
        var reused = b.reused || [2, 4];
        [1, 2, 3, 4].forEach(function (s, i) { later(function () { var el = q(".sx-site[data-n='" + s + "']"); el.classList.add("try", reused.indexOf(s) !== -1 ? "in" : "no"); }, 500 + i * 600); });
      } else if (k === "sqli") {
        var code = q(".sx-field code"), txt = L.sql || "malicious SQL", i2 = 0;
        (function type() { code.textContent = txt.slice(0, ++i2); if (i2 < txt.length) later(type, 60); else later(function () { stage.classList.add("leak"); }, 400); })();
      } else if (k === "zeroday") {
        ["sx-z1", "sx-z2", "sx-z3", "sx-z4"].forEach(function (c, i) { later(function () { q("." + c).classList.add("on"); }, 300 + i * 800); });
      }
    }
    again.addEventListener("click", show);
    var grid = h("div", "sx-mal-grid"); add(grid, stage, info);
    add(w, tabs, grid, reduce || !("IntersectionObserver" in window) ? again : null);
    var auto = null;
    show();
    auto = sxAutoplay(w, show, function () { t.forEach(clearTimeout); t = []; });
    return w;
  };

  /* ---- 6.3 responding to an incident: a lab PC goes through the six steps (notice, contain, report, fix, recover,
     learn); each step changes the scene and is said in the passive, as in the lecture.
     { steps: [{ name, html }], note } */
  B.incidentlab = function (b) {
    var w = h("div", "sx sx-ir rv"), n = b.steps.length;
    var stage = h("div", "sx-ir-stage");
    stage.innerHTML =
      "<div class='sx-ir-pc'><div class='sx-ir-screen'><span class='sx-ir-warn'>" + svg("warn") + "</span><span class='sx-ir-bug'>" + svg("bug") + "</span><span class='sx-ir-files'>" + Array(5).join("<i>" + svg("doc") + "</i>") + "</span><span class='sx-ir-acct'>" + svg("lock") + "</span></div><span class='sx-ir-stand'></span></div>" +
      "<span class='sx-ir-cable'><i></i></span><span class='sx-ir-net'>" + svg("net") + "</span>" +
      "<span class='sx-ir-mail'>" + svg("doc") + svg("clock") + "</span><span class='sx-ir-it'>" + svg("headset") + "<b>IT</b></span>" +
      "<span class='sx-ir-key'>" + svg("repeat") + "</span><span class='sx-ir-patch'>" + svg("shield") + "</span>" +
      "<span class='sx-ir-backup'>" + svg("drive") + "</span><span class='sx-ir-learn'>" + svg("search") + svg("list") + "</span>";
    var cards = h("ol", "sx-ir-cards");
    b.steps.forEach(function (s, i) { add(cards, h("li", null, "<i>" + (i + 1) + "</i><b>" + s.name + "</b><span>" + s.html + "</span>")); });
    function show(k) {
      for (var i = 0; i < n; i++) stage.classList.toggle("at" + i, i <= k);
      stage.dataset.now = k;
      each(cards.children, function (li, i) { li.classList.toggle("now", i === k); li.classList.toggle("done", i < k); });
    }
    var s = stepper(n, function (k) { show(k); }, 2600, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, stage, s.rail, cards, s.nav, b.note ? h("p", "sx-ir-note", b.note) : null);
    s.go(0);
    return w;
  };

  /* ---- 6.3 from incident to solution: tap an incident to see the immediate action and the prevention.
     { items: [{ icon, incident, now, prevent }] } */
  B.incidentdesk = function (b) {
    var w = h("div", "sx sx-desk rv"), tiles = h("div", "sx-desk-tiles"), card = h("div", "sx-desk-card");
    card.setAttribute("aria-live", "polite");
    function list(s) { return "<ul>" + s.split(/;\s*/).map(function (x) { return "<li>" + svg("check") + "<span>" + x + "</span></li>"; }).join("") + "</ul>"; }
    b.items.forEach(function (it, i) {
      var t = button("sx-desk-tile", ico(it.icon) + "<b>" + it.incident + "</b>");
      t.addEventListener("click", function () {
        each(tiles.children, function (x) { x.classList.toggle("on", x === t); });
        card.innerHTML = "<h5>" + ico(it.icon) + it.incident + "</h5><div class='sx-desk-cols'><div class='sx-now'><b>" + (b.nowLabel || "Immediate action") + "</b>" + list(it.now) +
          "</div><div class='sx-prev'><b>" + (b.preventLabel || "Prevention") + "</b>" + list(it.prevent) + "</div></div>";
        card.classList.remove("in"); void card.offsetWidth; card.classList.add("in");
      });
      add(tiles, t);
    });
    card.innerHTML = "<p class='sx-hint'>Tap an incident.</p>";
    add(w, tiles, card);
    return w;
  };

  /* ---- 6.3 writing: an 80–100-word incident description, with a live word count and the lecture's checklist ticked
     as the language appears. The text stays in this browser only.
     { choices: [..], checks: [{ k: when|cont|passive|perfect|recs, label }], min, max } */
  B.writecheck = function (b) {
    var w = h("div", "sx sx-write rv"), KEY = "forlab:" + S.store + ":" + L.code + ":write";
    var chips = h("div", "sx-chips"), ta = h("textarea", "sx-w-text"), meter = h("div", "sx-w-count"), list = h("ul", "sx-w-checks");
    ta.rows = 7; ta.placeholder = b.placeholder || ""; ta.setAttribute("aria-label", b.aria || "Your incident description");
    (b.choices || []).forEach(function (c) {
      var x = button("sx-chip", c);
      x.addEventListener("click", function () { each(chips.children, function (y) { y.classList.toggle("on", y === x); }); });
      add(chips, x);
    });
    var TESTS = {
      when: function (s) { return /\b(on (monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d)|at (about |around )?\d|yesterday|last (night|week|month)|this (morning|afternoon|evening))/i.test(s); },
      cont: function (s) { return /\b(was|were) \w+ing\b/i.test(s); },
      passive: function (s) { return /\b(was|were|is|are|been|be) (\w+ed|stolen|taken|broken|lost|sent|written|seen|hit|done|made|given|known|found|left|caught|told|kept|shown|encrypted)\b/i.test(s); },
      perfect: function (s) { return /\b(has|have)( not)? (been|\w+ed|\w+en)\b/i.test(s); },
      recs: function (s) { return (s.match(/\b(should|must|recommends? \w+ing|advise \w+ to)\b/gi) || []).length >= 2; },
      own: function (s) { return wordsOf(s).length >= 12 && !copied(s); }
    };
    function wordsOf(s) { return s.toLowerCase().replace(/<[^>]+>/g, " ").match(/[a-z0-9’'-]+/g) || []; }
    /* seven words in a row from the lecture's reading text: a copied sentence, not the writer's own words */
    var source = " " + wordsOf(L.scenes.map(function (sc) { return sc.blocks.map(function (x) { return x.t === "reading" ? x.paras.join(" ") : ""; }).join(" "); }).join(" ")).join(" ") + " ";
    function copied(s) { var a = wordsOf(s); for (var i = 0; i + 7 <= a.length; i++) if (source.indexOf(" " + a.slice(i, i + 7).join(" ") + " ") !== -1) return true; return false; }
    /* a check written in the lecture file: { re, min?, not?, label }: at least min different matches, or (not) none */
    (b.checks || []).forEach(function (c, i) {
      if (!c.re) return;
      c.k = "re" + i;
      TESTS[c.k] = function (s) { var seen = {}; (s.match(new RegExp(c.re, "gi")) || []).forEach(function (m) { seen[m.toLowerCase()] = 1; }); var n = Object.keys(seen).length; return c.not ? wordsOf(s).length >= 12 && !n : n >= (c.min || 1); };
    });
    (b.checks || []).forEach(function (c) { add(list, h("li", null, svg("check") + "<span>" + c.label + "</span>")).lastChild.dataset.k = c.k; });
    function draw() {
      var s = ta.value, n = (s.match(/[A-Za-z0-9’'-]+/g) || []).length, inRange = n >= b.min && n <= b.max;
      meter.innerHTML = "<span class='sx-w-bar'><i style='width:" + Math.min(100, n / b.max * 100) + "%'></i><em style='left:" + (b.min / b.max * 100) + "%'></em></span><b>" + n + "</b> words · " + b.min + "–" + b.max;
      meter.classList.toggle("ok", inRange); meter.classList.toggle("over", n > b.max);
      each(list.children, function (li) { var f = TESTS[li.dataset.k]; li.classList.toggle("ok", li.dataset.k === "words" ? inRange : !!(f && f(s))); });
      try { localStorage.setItem(KEY, s); } catch (e) { /* not kept */ }
    }
    try { ta.value = localStorage.getItem(KEY) || ""; } catch (e) { /* none */ }
    ta.addEventListener("input", draw);
    var grid = h("div", "sx-write-grid"); add(grid, h("div", null), list);
    add(grid.firstChild, ta, meter);
    add(w, chips, grid);
    draw();
    return w;
  };
