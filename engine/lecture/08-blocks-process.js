  /* ================================================================== Week 10: processes and procedures (10.1, 10.2)
     How a system works, step by step (a web page opening, an email on its way), the words that put events in time, and
     how to follow a procedure safely (four levels of safety message, replacing an SSD), and a small drawing board.
     Every sentence comes from the lecture file. Class names start with vx- (see 08-blocks-ai.js). */

  /* ---- 10.1 a process as a journey: the stations stand on a map, and at each step a packet travels between them.
     { title, nodes: [{ k, name, icon, x, y }] (percent), links: [[k, k]], steps: [{ name, html, from, to, icon, tag, back? }], ms? } */
  B.packetflow = function (b) {
    var w = vxBox("vx-flow", b.title), at = {}, n = b.steps.length, clock = vxClock();
    var stage = h("div", "vx-stage vx-fl-stage"), say = vxLive("vx-say"), s = "<svg class='vx-fl-links' viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>";
    b.nodes.forEach(function (d) { at[d.k] = d; });
    (b.links || []).forEach(function (l, i) { s += "<path data-l='" + l.join("-") + "' d='M" + at[l[0]].x + " " + at[l[0]].y + " L" + at[l[1]].x + " " + at[l[1]].y + "'/>"; });
    stage.innerHTML = s + "</svg>";
    var els = {};
    b.nodes.forEach(function (d) { var e = h("span", "vx-fl-node", "<i>" + svg(d.icon) + "</i><b>" + d.name + "</b>"); e.style.left = d.x + "%"; e.style.top = d.y + "%"; els[d.k] = e; add(stage, e); });
    var pk = h("span", "vx-fl-pkt"); add(stage, pk);
    function place(k) { pk.style.left = at[k].x + "%"; pk.style.top = at[k].y + "%"; }
    function show(k) {
      var st = b.steps[k]; clock.clear();
      Object.keys(els).forEach(function (x) { els[x].classList.toggle("on", x === st.from || x === st.to); els[x].classList.toggle("end", x === st.to); });
      each(stage.querySelectorAll("path[data-l]"), function (p) { var l = p.dataset.l; p.classList.toggle("hot", st.from !== st.to && (l === st.from + "-" + st.to || l === st.to + "-" + st.from)); });
      pk.innerHTML = svg(st.icon) + (st.tag ? "<b>" + st.tag + "</b>" : "");
      pk.classList.add("jump"); place(st.from); void pk.offsetWidth; pk.classList.remove("jump");
      clock.at(260, function () { place(st.to); });
      /* an answer comes back the same way: a question to a DNS server and its reply */
      if (st.back) clock.at(1500, function () { pk.innerHTML = svg(st.icon) + "<b>" + st.back + "</b>"; place(st.from); });
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><b>" + st.name + "</b><p>" + notes(st.html) + "</p></div>"; vxAgain(say, "in");
    }
    var st = stepper(n, show, b.ms || 2800, function (k) { return b.steps[k].name + ". " + b.steps[k].html; });
    add(w, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 10.1 when does it happen? Two events on a time line, drawn for each time word: the next stage, at the same
     time, immediately after, up to a point.
     { items: [{ word, kind: "next" | "while" | "after" | "until", a, b, html, use }] }  a: the first event, b: the second */
  B.timewords = function (b) {
    var w = vxBox("vx-time", "Time words"), stage = h("div", "vx-stage vx-ti-stage"), info = vxLive("vx-ti-info");
    /* where each bar starts and ends (percent of the line) */
    var G = { next: [[4, 40], [50, 92]], while: [[8, 92], [24, 76]], after: [[6, 50], [51, 94]], until: [[4, 62], [62, 66]] };
    var tabs = sxTabs(b.items.map(function (x) { return x.word; }), 0, draw);
    function draw(i) {
      var it = b.items[i], g = G[it.kind];
      function bar(c, r, t) { return "<div class='vx-ti-row'><span class='vx-ti-bar " + c + "' style='--l:" + r[0] + "%;--w:" + (r[1] - r[0]) + "%'></span><em style='--l:" + r[0] + "%'>" + t + "</em></div>"; }
      stage.innerHTML = bar("a", g[0], it.a) + bar("b" + (it.kind === "until" ? " pt" : ""), g[1], it.b) + (it.kind === "after" || it.kind === "until" ? "<span class='vx-ti-cut' style='--l:" + (it.kind === "after" ? 50.5 : 62) + "%'></span>" : "") + "<span class='vx-ti-axis'>time</span>";
      vxAgain(stage, "go");
      info.innerHTML = "<p class='vx-ti-s'>" + notes(it.html) + "</p><p class='vx-hint'>" + notes(it.use) + "</p>"; vxAgain(info, "in");
    }
    add(w, tabs, stage, info);
    draw(0);
    return w;
  };

  /* ---- 10.2 four levels of safety message, from the highest risk to damage to things only.
     { levels: [{ k: danger | warning | caution | notice, name, risk, ex, who: "people" | "things" }], people, things } */
  B.safetysigns = function (b) {
    var w = vxBox("vx-safe", "Safety messages"), ladder = h("div", "vx-sa-ladder"), sign = vxLive("vx-sa-sign");
    var ART = { danger: "bolt", warning: "flame", caution: "drive", notice: "save" };
    function pick(i) {
      var l = b.levels[i];
      each(ladder.children, function (x, k) { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      sign.className = "vx-sa-sign s-" + l.k;
      sign.innerHTML = "<div class='hd'>" + (l.k === "notice" ? svg("info") : svg("warn")) + "<b>" + l.name + "</b></div><div class='bd'><span class='pic'>" + svg(ART[l.k]) + "</span><div><p class='rk'>" + notes(l.risk) + "</p><p>" + notes(l.ex) + "</p><p class='who'>" + svg(l.who === "people" ? "users" : "monitor") + (l.who === "people" ? b.people : b.things) + "</p></div></div>";
      vxAgain(sign, "in");
    }
    b.levels.forEach(function (l, i) {
      var x = button("vx-sa-step s-" + l.k, "<b>" + l.name + "</b><span class='m'><i></i><i></i><i></i><i></i></span>");
      x.dataset.lv = 4 - i; x.addEventListener("click", function () { pick(i); }); add(ladder, x);
    });
    add(w, h("div", "vx-two vx-sa-two")); add(w.firstChild, ladder, sign);
    pick(0);
    return w;
  };

  /* ---- 10.2 the hardware procedure, carried out on a drawn computer: safety messages first, then the seven steps.
     { before, signs: [{ k: "warning" | "notice", html }], steps: [html] (7) } */
  B.ssdlab = function (b) {
    var w = vxBox("vx-ssd", "Replace the SSD, step by step"), n = b.steps.length, stage = h("div", "vx-stage vx-sd-stage"), say = vxLive("vx-say");
    stage.innerHTML = "<svg class='vx-art' viewBox='0 0 520 300' aria-hidden='true'>" +
      "<path class='desk' d='M10 284 H510'/>" +
      /* the open case: the motherboard and its parts */
      "<g class='case'><rect class='body' x='120' y='34' width='250' height='250' rx='14'/><rect class='in' x='134' y='48' width='222' height='222' rx='8'/>" +
      "<rect class='mb' x='146' y='60' width='150' height='176' rx='6'/><rect class='cpu' x='168' y='78' width='46' height='46' rx='5'/><circle class='fan' cx='191' cy='101' r='17'/><path class='fan2' d='M191 84 V118 M174 101 H208'/>" +
      "<path class='ram' d='M232 74 V134 M242 74 V134 M252 74 V134'/><rect class='psu' x='304' y='196' width='44' height='66' rx='5'/><path class='psu2' d='M314 210 H338 M314 220 H338 M314 230 H338'/>" +
      "<rect class='slot' x='164' y='172' width='12' height='24' rx='2'/><path class='lane' d='M176 177 H268 M176 191 H268' /><circle class='post' cx='272' cy='184' r='5'/></g>" +
      "<g class='old drv'><rect x='172' y='174' width='98' height='20' rx='3'/><path d='M184 180 h20 v8 h-20 z M212 180 h20 v8 h-20 z'/><text x='252' y='188'>SSD</text></g>" +
      "<g class='new drv'><rect x='172' y='174' width='98' height='20' rx='3'/><path d='M184 180 h20 v8 h-20 z M212 180 h20 v8 h-20 z'/><text x='252' y='188'>new</text></g>" +
      "<g class='screw s0'><circle cx='272' cy='184' r='5.5'/><path d='M268.5 184 H275.5 M272 180.5 V187.5'/></g>" +
      "<g class='vx-lid'><rect x='120' y='34' width='250' height='250' rx='14'/><path d='M150 70 H230 M150 82 H230 M150 94 H230'/><circle class='pw' cx='332' cy='66' r='9'/></g>" +
      "<g class='screw s1'><circle cx='382' cy='76' r='6'/><path d='M378 76 H386 M382 72 V80'/></g><g class='screw s2'><circle cx='382' cy='242' r='6'/><path d='M378 242 H386 M382 238 V246'/></g>" +
      "<g class='cable'><path d='M370 214 C410 214 402 262 452 262'/><g><rect x='452' y='250' width='30' height='24' rx='5'/><path d='M482 257 H490 M482 267 H490'/></g></g>" +
      "<g class='driver'><path d='M0 0 L0 -46'/><rect x='-7' y='-84' width='14' height='40' rx='6'/></g>" +
      "<path class='arc' d='M306 184 A44 44 0 0 0 300 162'/><text class='deg' x='312' y='172'>30°</text>" +
      "<g class='ring'><circle cx='222' cy='184' r='66'/></g>" +
      "<g class='mon'><rect x='20' y='150' width='84' height='60' rx='7'/><path d='M54 210 V224 M40 226 H84'/><path class='tick' d='M46 180 L58 192 L80 168'/></g></svg>";
    var signs = h("div", "vx-sd-signs"); b.signs.forEach(function (s) { add(signs, h("p", "s-" + s.k, svg(s.k === "warning" ? "warn" : "info") + "<span>" + notes(s.html) + "</span>")); });
    var st = stepper(n, function (k) {
      stage.dataset.now = k + 1;
      for (var i = 0; i < n; i++) stage.classList.toggle("d" + (i + 1), i <= k);
      say.innerHTML = "<span class='vx-num'>" + (k + 1) + "</span><div><p>" + notes(b.steps[k]) + "</p></div>"; vxAgain(say, "in");
    }, 3400, function (k) { return "Step " + (k + 1) + ". " + b.steps[k]; });
    add(w, h("p", "vx-sd-before", svg("clipboard") + "<span>" + notes(b.before) + "</span>"), signs, st.rail, stage, say, st.nav);
    st.go(0);
    return w;
  };

  /* ---- 10.2 a drawing board for the pair task: boxes, solid and dotted lines, and labels.
     { tools: [box, solid, dotted, label], hint, labelHint } */
  B.sketchpad = function (b) {
    var w = vxBox("vx-sketch", "Drawing board"), NS = "http://www.w3.org/2000/svg", tool = 0, a = null, live = null;
    var bar = h("div", "vx-chips"), inp = h("input", "vx-sk-in"), pad2 = h("div", "vx-stage vx-sk-stage"), row = h("div", "vx-row");
    var s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 600 340"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Your drawing"); pad2.appendChild(s);
    inp.type = "text"; inp.maxLength = 24; inp.placeholder = b.labelHint; inp.setAttribute("aria-label", b.labelHint); inp.hidden = true;
    var IC = ["card", "minus", "dots", "pencil"], SVGS = ["<rect x='4' y='7' width='16' height='10' rx='2'/>", "<path d='M4 12 H20'/>", "<path d='M4 12 H20' stroke-dasharray='1 4'/>", "<path d='M6 6 H18 M12 6 V18'/>"];
    b.tools.forEach(function (t, i) {
      var c = button("vx-chip" + (i === 0 ? " on" : ""), "<svg class='i' viewBox='0 0 24 24' aria-hidden='true'>" + SVGS[i] + "</svg>" + t); c.dataset.t = IC[i]; c.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      c.addEventListener("click", function () { tool = i; inp.hidden = i !== 3; if (i === 3) inp.focus(); each(bar.children, function (x) { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c ? "true" : "false"); }); });
      add(bar, c);
    });
    function pt(e) { var r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 340]; }
    function el(tag, o) { var x = document.createElementNS(NS, tag); Object.keys(o).forEach(function (k) { x.setAttribute(k, o[k]); }); s.appendChild(x); return x; }
    s.addEventListener("pointerdown", function (e) {
      a = pt(e); e.preventDefault();
      if (tool === 3) { var v = inp.value.trim(); if (!v) { inp.focus(); return; } el("text", { x: a[0], y: a[1], "text-anchor": "middle" }).textContent = v; a = null; return; }
      s.setPointerCapture(e.pointerId);
      live = tool === 0 ? el("rect", { x: a[0], y: a[1], width: 1, height: 1, rx: 9 }) : el("path", { d: "M" + a.join(" ") + " L" + a.join(" "), "class": tool === 2 ? "dot" : "" });
    });
    s.addEventListener("pointermove", function (e) {
      if (!live || !a) return;
      var p = pt(e);
      if (tool === 0) { live.setAttribute("x", Math.min(a[0], p[0])); live.setAttribute("y", Math.min(a[1], p[1])); live.setAttribute("width", Math.abs(p[0] - a[0])); live.setAttribute("height", Math.abs(p[1] - a[1])); }
      else live.setAttribute("d", "M" + a.join(" ") + " L" + p.join(" "));
    });
    function end(e) { if (!live) return; var p = pt(e); if (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) < 10) { if (tool === 0) { live.setAttribute("x", a[0] - 45); live.setAttribute("y", a[1] - 24); live.setAttribute("width", 90); live.setAttribute("height", 48); } else s.removeChild(live); } live = null; a = null; }
    s.addEventListener("pointerup", end); s.addEventListener("pointercancel", end);
    var undo = button("btn sm ghost", "← Undo"), clear = button("btn sm ghost", "Clear");
    undo.addEventListener("click", function () { if (s.lastChild) s.removeChild(s.lastChild); });
    clear.addEventListener("click", function () { s.innerHTML = ""; });
    add(row, undo, clear);
    add(w, h("p", "vx-hint", b.hint), bar, inp, pad2, row);
    return w;
  };
