  /* ------------------------------------------------------------------ algorithms & flowcharts (4.3)
     Three interactive blocks built for Lecture 4.3:
       symbols    interactive ISO 5807 flowchart symbol gallery with vector shapes & spotlight card
       flowsim    animated SVG flowchart simulator with speaking stepper:
                    mode "structures": Sequence, Selection (live Mark slider), Iteration (live count + bell)
                    mode "portal":     Student portal login worked example with 3 live scenarios + state watch
       pseudolab  step-by-step pseudocode execution tracer with live variable watch & 5-mark input queue
     Every block follows the site's --t-* theme tokens, respects prefers-reduced-motion, avoids text selection on
     tapped controls, and uses stepper() so tutorials speak in the reader's chosen voice. */

  /* ---- SVG drawings for the 8 ISO 5807 flowchart symbols */
  var SYM_SVG = {
    terminator: "<rect class='fs-sh' x='12' y='16' width='96' height='36' rx='18'/>",
    process: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='3'/>",
    decision: "<polygon class='fs-sh' points='60,8 108,34 60,60 12,34'/><line class='fs-tick' x1='108' y1='34' x2='117' y2='34'/><line class='fs-tick' x1='60' y1='60' x2='60' y2='67'/>",
    io: "<polygon class='fs-sh' points='24,14 110,14 96,54 10,54'/>",
    flowline: "<line class='fs-sh fs-ln' x1='14' y1='34' x2='98' y2='34'/><polyline class='fs-sh fs-ln' points='86,23 100,34 86,45'/><circle class='fs-dot' cx='26' cy='34' r='4'/>",
    predefined: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='2'/><line class='fs-sh' x1='24' y1='14' x2='24' y2='54'/><line class='fs-sh' x1='96' y1='14' x2='96' y2='54'/>",
    connector: "<circle class='fs-sh' cx='60' cy='34' r='20'/><circle class='fs-fill' cx='60' cy='34' r='4'/>",
    document: "<path class='fs-sh' d='M14 14 H106 V49 Q83 39 60 49 T14 49 Z'/>"
  };

  /* ---- 1. Standard flowchart symbols explorer (Slide 5) */
  B.symbols = function (b) {
    var items = b.items || [];
    var w = h("div", "fc-sym rv"), grid = h("div", "fc-sgrid"), spot = h("div", "fc-spot");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Standard flowchart symbols");
    spot.setAttribute("aria-live", "polite");
    var btns = [];
    function pick(idx) {
      var it = items[idx]; if (!it) return;
      btns.forEach(function (bt, j) {
        bt.classList.toggle("on", j === idx);
        bt.setAttribute("aria-pressed", String(j === idx));
      });
      spot.innerHTML =
        "<div class='fc-spot-art'><svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg></div>" +
        "<div class='fc-spot-body'>" +
          "<div class='fc-spot-top'><h5>" + esc(it.name) + "</h5>" + (it.shape ? "<span class='fc-shape-pill'>" + esc(it.shape) + "</span>" : "") + "</div>" +
          "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
          (it.ex ? "<p class='fc-spot-ex'><small>Example</small> " + notes(it.ex) + "</p>" : "") +
        "</div>";
      spot.classList.remove("fc-pop");
      void spot.offsetWidth;
      spot.classList.add("fc-pop");
    }
    items.forEach(function (it, i) {
      var btn = button("fc-stile", "<svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg><b>" + esc(it.name) + "</b>" + (it.short ? "<span>" + esc(it.short) + "</span>" : ""));
      btn.style.setProperty("--i", i);
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () { pick(i); });
      btns.push(btn); add(grid, btn);
    });
    add(w, grid, spot);
    if (b.note) add(w, h("p", "fc-foot", notes(b.note)));
    if (items.length) pick(0);
    return w;
  };

  /* ---- 2. Interactive Flowchart Simulator: Control Structures (Slide 6) & Login Portal (Slide 7) */
  function fcNode(id, shape, x, y, w, hh, lines, extraCls) {
    var cx = x + w / 2, cy = y + hh / 2, sh = "";
    if (shape === "term") sh = "<rect class='fn-bg' x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='" + (hh / 2) + "'/>";
    else if (shape === "dec") sh = "<polygon class='fn-bg' points='" + cx + "," + y + " " + (x + w) + "," + cy + " " + cx + "," + (y + hh) + " " + x + "," + cy + "'/>";
    else if (shape === "io") sh = "<polygon class='fn-bg' points='" + (x + 14) + "," + y + " " + (x + w) + "," + y + " " + (x + w - 14) + "," + (y + hh) + " " + x + "," + (y + hh) + "'/>";
    else sh = "<rect class='fn-bg' x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='7'/>";
    var ls = Array.isArray(lines) ? lines : [lines];
    var dy0 = ls.length === 1 ? 4 : -4;
    var txt = ls.map(function (t, i) {
      return "<text class='fn-t' x='" + cx + "' y='" + (cy + dy0 + i * 14) + "' text-anchor='middle'>" + esc(t) + "</text>";
    }).join("");
    return "<g class='fn fn-" + shape + (extraCls ? " " + extraCls : "") + "' data-node='" + id + "'>" + sh + txt + "</g>";
  }
  function fcEdge(id, d, label, lx, ly, tone) {
    return "<g class='fe" + (tone ? " fe-" + tone : "") + "' data-edge='" + id + "'>" +
      "<path class='fe-p' d='" + d + "' marker-end='url(#fc-arr)'/>" +
      (label ? "<text class='fe-lbl' x='" + lx + "' y='" + ly + "' text-anchor='middle'>" + esc(label) + "</text>" : "") +
      "</g>";
  }
  var FC_DEFS = "<defs>" +
    "<marker id='fc-arr' viewBox='0 0 10 10' refX='8.5' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M1 1.5 L8.5 5 L1 8.5 Z' fill='currentColor'/></marker>" +
    "</defs>";

  function buildStructures(w) {
    var tabs = h("div", "fc-tabs"), ctrl = h("div", "fc-extra"), stage = h("div", "fc-stage"), say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    say.setAttribute("aria-live", "polite");
    var mode = "seq", mark = 72, player = null;
    var TAB_LIST = [["seq", "1 · Sequence"], ["sel", "2 · Selection (decision)"], ["iter", "3 · Iteration (loop)"]];
    var tabBtns = {};

    function plan() {
      if (mode === "seq") {
        var svg = "<svg class='fc-svg' viewBox='0 0 360 286' aria-hidden='true'>" + FC_DEFS +
          fcEdge("e1", "M180 42 V64") + fcEdge("e2", "M180 100 V122") + fcEdge("e3", "M180 158 V180") + fcEdge("e4", "M180 216 V238") +
          fcNode("s0", "term", 120, 8, 120, 34, "Start") +
          fcNode("s1", "proc", 90, 64, 180, 36, "Open the app") +
          fcNode("s2", "proc", 90, 122, 180, 36, "Enter your password") +
          fcNode("s3", "proc", 90, 180, 180, 36, "Select Log in") +
          fcNode("s4", "term", 120, 238, 120, 34, "End") +
          "</svg>";
        return {
          svg: svg,
          watch: function (i) { return "<span class='fc-pill'>Structure: <b>Sequence</b></span><span class='fc-pill'>Step <b>" + (i + 1) + " of 5</b></span>"; },
          steps: [
            { node: "s0", edges: [], text: "<b>Start:</b> in a sequence, the steps run in order, one after another." },
            { node: "s1", edges: ["e1"], text: "<b>First</b>, open the app." },
            { node: "s2", edges: ["e1", "e2"], text: "<b>Then</b>, enter your password." },
            { node: "s3", edges: ["e1", "e2", "e3"], text: "<b>Next</b>, select Log in." },
            { node: "s4", edges: ["e1", "e2", "e3", "e4"], text: "<b>Finally</b>, the sequence ends. Every step ran once, in order." }
          ]
        };
      }
      if (mode === "sel") {
        var pass = mark >= 50;
        var svg = "<svg class='fc-svg' viewBox='0 0 420 248' aria-hidden='true'>" + FC_DEFS +
          fcEdge("ey", "M138 56 H86 V110", "Yes", 104, 48, "yes") +
          fcEdge("en", "M282 56 H334 V110", "No", 316, 48, "no") +
          fcEdge("ey2", "M86 150 V214 H156", "", 0, 0, "yes") +
          fcEdge("en2", "M334 150 V214 H264", "", 0, 0, "no") +
          fcNode("d1", "dec", 138, 16, 144, 80, "Mark ≥ 50?") +
          fcNode("oy", "io", 20, 110, 132, 40, 'Output "Pass"', "fn-yes") +
          fcNode("on", "io", 268, 110, 132, 40, 'Output "Fail"', "fn-no") +
          fcNode("end", "term", 156, 196, 108, 36, "End") +
          "</svg>";
        return {
          svg: svg,
          watch: function (i) {
            var out = i >= 1 ? (pass ? '"Pass"' : '"Fail"') : "—";
            return "<span class='fc-pill'>Mark = <b>" + mark + "</b></span><span class='fc-pill " + (pass ? "ok" : "bad") + "'>Mark ≥ 50? <b>" + (pass ? "Yes" : "No") + "</b></span><span class='fc-pill'>Output: <b>" + out + "</b></span>";
          },
          steps: [
            { node: "d1", edges: [], text: "Test the condition: is <b>" + mark + " ≥ 50</b>? A decision chooses a path depending on a condition." },
            { node: pass ? "oy" : "on", edges: [pass ? "ey" : "en"], text: pass ? "<b>Yes</b> (" + mark + " is 50 or more): <b>\"Pass\"</b> is displayed." : "<b>No</b> (" + mark + " is less than 50): otherwise, <b>\"Fail\"</b> is displayed." },
            { node: "end", edges: [pass ? "ey" : "en", pass ? "ey2" : "en2"], text: "If the mark is 50 or more, \"Pass\" is displayed; otherwise, \"Fail\" is displayed." }
          ]
        };
      }
      /* Iteration (loop): count <- 1, while count <= 3 ring the bell */
      var svg = "<svg class='fc-svg' viewBox='0 0 430 278' aria-hidden='true'>" + FC_DEFS +
        fcEdge("e0", "M186 42 V64") +
        fcEdge("ey", "M186 138 V162", "Yes", 204, 154, "yes") +
        fcEdge("e2", "M186 200 V222") +
        fcEdge("eloop", "M110 241 H42 V101 H116", "", 0, 0, "loop") +
        fcEdge("eno", "M256 101 H354 V196", "No", 312, 92, "no") +
        fcNode("init", "proc", 126, 8, 120, 34, "count ← 1") +
        fcNode("cond", "dec", 116, 64, 140, 74, "count ≤ 3?") +
        fcNode("ring", "proc", 114, 162, 144, 38, "Ring the bell") +
        fcNode("inc", "proc", 110, 222, 152, 38, "count ← count + 1") +
        fcNode("end", "term", 306, 196, 96, 36, "End") +
        "</svg>";
      return {
        svg: svg,
        watch: function (i) {
          var vals = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4];
          var rings = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3];
          var c = vals[i] || 1, r = rings[i] || 0;
          return "<span class='fc-pill'>count = <b>" + c + "</b></span><span class='fc-pill" + (r ? " ok" : "") + "'>🔔 Rings: <b>" + r + " / 3</b></span>";
        },
        steps: [
          { node: "init", edges: [], text: "First, <b>count</b> is set to <b>1</b>." },
          { node: "cond", edges: ["e0"], text: "Check the condition: is <b>1 ≤ 3</b>? Yes, so enter the loop." },
          { node: "ring", edges: ["e0", "ey"], text: "<b>Pass 1:</b> ring the bell (1st ring)." },
          { node: "inc", edges: ["ey", "e2"], text: "<b>count</b> increases by 1: count becomes <b>2</b>." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>2 ≤ 3</b>? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 2:</b> ring the bell (2nd ring)." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>3</b>." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>3 ≤ 3</b>? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 3:</b> ring the bell (3rd ring)." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>4</b>." },
          { node: "cond", edges: ["eloop"], text: "Test again: is <b>4 ≤ 3</b>? <b>No</b>, so the loop ends." },
          { node: "end", edges: ["eno"], text: "The bell rings while the count is 3 or less. The loop is <b>repeated</b> three times." }
        ]
      };
    }

    var current = null, watchEl = null;
    function show(i) {
      var st = current.steps[i];
      if (watchEl) watchEl.innerHTML = current.watch(i);
      each(stage.querySelectorAll(".fn"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(stage.querySelectorAll(".fe"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
    }
    function load(autoPlay) {
      current = plan();
      stage.innerHTML = "<div class='fc-watch'></div>" + current.svg;
      watchEl = stage.querySelector(".fc-watch");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2100, function (i) { return current.steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }
    function drawExtra() {
      ctrl.innerHTML = "";
      if (mode !== "sel") { ctrl.hidden = true; return; }
      ctrl.hidden = false;
      var row = h("div", "fc-mark-row");
      var lbl = h("label", "fc-mark-lbl", "Try a mark: <b id='fcMarkVal'>" + mark + "</b>");
      var rng = document.createElement("input");
      rng.type = "range"; rng.min = "0"; rng.max = "100"; rng.value = String(mark);
      rng.setAttribute("aria-label", "Student mark from 0 to 100");
      var presets = h("div", "fc-presets");
      [35, 50, 72].forEach(function (v) {
        var b = button("fc-pchip", String(v));
        b.addEventListener("click", function () { mark = v; rng.value = String(v); lbl.querySelector("b").textContent = String(v); load(true); });
        add(presets, b);
      });
      rng.addEventListener("input", function () { mark = +rng.value; lbl.querySelector("b").textContent = String(mark); load(false); });
      add(row, lbl, rng, presets);
      add(ctrl, row);
    }
    function choose(m, autoPlay) {
      mode = m;
      TAB_LIST.forEach(function (x) { tabBtns[x[0]].setAttribute("aria-pressed", String(x[0] === m)); });
      drawExtra();
      load(autoPlay);
    }
    TAB_LIST.forEach(function (x) {
      var bt = button("fc-tab", x[1]);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(x[0], false); });
      tabBtns[x[0]] = bt; add(tabs, bt);
    });
    add(w, tabs, ctrl, stage, say, ctl);
    choose("seq", false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
  }

  function buildPortal(w) {
    var tabs = h("div", "fc-tabs"), stage = h("div", "fc-stage"), say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    say.setAttribute("aria-live", "polite");
    var SCENARIOS = [
      { id: "ok1", label: "Correct on 1st try" },
      { id: "ok2", label: "Wrong once, then correct" },
      { id: "lock", label: "3 wrong attempts (locked)" }
    ];
    var scen = "lock", player = null, tabBtns = {};

    var PORTAL_SVG = "<svg class='fc-svg fc-svg-portal' viewBox='0 0 520 436' aria-hidden='true'>" + FC_DEFS +
      fcEdge("e-st", "M160 40 V58") +
      fcEdge("e-in", "M160 94 V114") +
      fcEdge("e-inc", "M160 156 V174") +
      fcEdge("e-pw", "M160 210 V228") +
      fcEdge("e-yes", "M160 304 V328", "Yes", 178, 320, "yes") +
      fcEdge("e-end1", "M160 370 V392", "", 0, 0, "yes") +
      fcEdge("e-no", "M242 266 H302", "No", 272, 256, "no") +
      fcEdge("e-loop", "M382 228 V135 H254", "No", 398, 184, "loop") +
      fcEdge("e-lock", "M382 304 V328", "Yes", 400, 320, "no") +
      fcEdge("e-end2", "M382 370 V392", "", 0, 0, "no") +
      fcNode("start", "term", 106, 6, 108, 34, "Start") +
      fcNode("init", "proc", 88, 58, 144, 36, "attempts ← 0") +
      fcNode("input", "io", 62, 114, 196, 42, ["Input username", "and password"]) +
      fcNode("inc", "proc", 72, 174, 176, 36, "attempts ← attempts + 1") +
      fcNode("checkpw", "dec", 78, 228, 164, 76, ["Password", "correct?"]) +
      fcNode("dash", "io", 72, 328, 176, 42, ["Open the", "dashboard"], "fn-yes") +
      fcNode("end1", "term", 106, 392, 108, 34, "End") +
      fcNode("check3", "dec", 302, 228, 160, 76, "attempts = 3?") +
      fcNode("locked", "io", 278, 328, 208, 42, ['Output "Account', 'locked for 15 minutes"'], "fn-no") +
      fcNode("end2", "term", 328, 392, 108, 34, "End") +
      "</svg>";

    function stepsFor(id) {
      var s = [
        { node: "start", edges: [], att: 0, st: "Login page opened", tone: "", text: "The algorithm <b>starts</b> when the user opens the login page." },
        { node: "init", edges: ["e-st"], att: 0, st: "Counter set to 0", tone: "", text: "The number of attempts <b>is set to 0</b>." }
      ];
      if (id === "ok1") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, st: "Entering details", tone: "", text: "The user <b>enters</b> a username and password." },
          { node: "inc", edges: ["e-inc"], att: 1, st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>." },
          { node: "checkpw", edges: ["e-pw"], att: 1, st: "Checking password", tone: "", text: "Decision: is the <b>password correct</b>? Yes." },
          { node: "dash", edges: ["e-yes"], att: 1, st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 1, st: "Signed in", tone: "ok", text: "The algorithm reaches <b>End</b>." }
        );
      } else if (id === "ok2") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, st: "Attempt 1: wrong password", tone: "", text: "The user <b>enters</b> a username and password (wrong password)." },
          { node: "inc", edges: ["e-inc"], att: 1, st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>." },
          { node: "checkpw", edges: ["e-pw"], att: 1, st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>." },
          { node: "check3", edges: ["e-no"], att: 1, st: "1 = 3? No", tone: "", text: "<b>If not</b>, the algorithm <b>checks</b> the number of attempts: is 1 = 3? No." },
          { node: "input", edges: ["e-loop"], att: 1, st: "Repeating input", tone: "", text: "Input <b>is repeated</b>: the user enters the password again (correct this time)." },
          { node: "inc", edges: ["e-inc"], att: 2, st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>." },
          { node: "checkpw", edges: ["e-pw"], att: 2, st: "Password correct!", tone: "ok", text: "Is the password correct? <b>Yes</b>." },
          { node: "dash", edges: ["e-yes"], att: 2, st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 2, st: "Signed in", tone: "ok", text: "Input was repeated until the password was correct." }
        );
      } else {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, st: "Attempt 1: wrong", tone: "", text: "The user <b>enters</b> a username and password (wrong)." },
          { node: "inc", edges: ["e-inc"], att: 1, st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>." },
          { node: "checkpw", edges: ["e-pw"], att: 1, st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>." },
          { node: "check3", edges: ["e-no"], att: 1, st: "1 = 3? No → loop", tone: "", text: "<b>If not</b>, the algorithm checks the number of attempts: 1 is not 3, so repeat." },
          { node: "input", edges: ["e-loop"], att: 1, st: "Attempt 2: wrong", tone: "", text: "Input <b>is repeated</b>: the user tries a second wrong password." },
          { node: "inc", edges: ["e-inc"], att: 2, st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 2, st: "2 = 3? No → loop", tone: "", text: "Password wrong again. Is attempts = 3? No, so input is repeated." },
          { node: "input", edges: ["e-loop"], att: 2, st: "Attempt 3: wrong", tone: "", text: "Third try: the user enters a third wrong password." },
          { node: "inc", edges: ["e-inc"], att: 3, st: "Attempt 3 of 3", tone: "bad", text: "The counter <b>increases by 1</b>: attempts becomes <b>3</b>." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 3, st: "3 = 3? Yes!", tone: "bad", text: "Password wrong. Check attempts: is <b>attempts = 3</b>? <b>Yes</b>." },
          { node: "locked", edges: ["e-lock"], att: 3, st: "Locked for 15 minutes", tone: "bad", text: "After three wrong attempts, the account <b>is locked for 15 minutes</b>." },
          { node: "end2", edges: ["e-lock", "e-end2"], att: 3, st: "Ended (locked)", tone: "bad", text: "Input is repeated until the password is correct <b>or</b> there have been three attempts." }
        );
      }
      return s;
    }

    var current = [], watchEl = null;
    function show(i) {
      var st = current[i];
      var pips = "";
      for (var p = 0; p < 3; p++) pips += "<i class='" + (p < st.att ? "on" : "") + "'></i>";
      watchEl.innerHTML = "<span class='fc-pill'>attempts = <b>" + st.att + "</b> <span class='fc-pips' aria-hidden='true'>" + pips + "</span></span>" +
        "<span class='fc-pill" + (st.tone ? " " + st.tone : "") + "'>" + esc(st.st) + "</span>";
      each(stage.querySelectorAll(".fn"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(stage.querySelectorAll(".fe"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
    }
    function choose(id, autoPlay) {
      scen = id;
      SCENARIOS.forEach(function (x) { tabBtns[x.id].setAttribute("aria-pressed", String(x.id === id)); });
      current = stepsFor(id);
      stage.innerHTML = "<div class='fc-watch'></div>" + PORTAL_SVG;
      watchEl = stage.querySelector(".fc-watch");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.length, show, 2200, function (i) { return current[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }
    SCENARIOS.forEach(function (x) {
      var bt = button("fc-tab", x.label);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(x.id, true); });
      tabBtns[x.id] = bt; add(tabs, bt);
    });
    add(w, tabs, stage, say, ctl);
    choose("ok2", false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
  }

  B.flowsim = function (b) {
    var w = h("div", "fc-sim rv");
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", b.mode === "portal" ? "Login flowchart simulator" : "Control structures simulator");
    if (b.mode === "portal") buildPortal(w); else buildStructures(w);
    return w;
  };

  /* ---- 3. Interactive Pseudocode Execution Tracer (Slide 9) */
  var PS_LINES = [
    "<em class='ps-kw'>START</em>",
    "  <em class='ps-kw'>SET</em> <span class='ps-var'>total</span> <em class='ps-kw'>TO</em> 0",
    "  <em class='ps-kw'>SET</em> <span class='ps-var'>count</span> <em class='ps-kw'>TO</em> 0",
    "  <em class='ps-kw'>REPEAT</em>",
    "    <em class='ps-kw'>INPUT</em> <span class='ps-var'>mark</span>",
    "    <span class='ps-var'>total</span> <em class='ps-op'>←</em> <span class='ps-var'>total</span> + <span class='ps-var'>mark</span>",
    "    <span class='ps-var'>count</span> <em class='ps-op'>←</em> <span class='ps-var'>count</span> + 1",
    "  <em class='ps-kw'>UNTIL</em> <span class='ps-var'>count</span> = 5",
    "  <span class='ps-var'>average</span> <em class='ps-op'>←</em> <span class='ps-var'>total</span> / 5",
    "  <em class='ps-kw'>OUTPUT</em> <span class='ps-var'>average</span>",
    "<em class='ps-kw'>END</em>"
  ];

  B.pseudolab = function (b) {
    var presets = b.presets || [
      { label: "80, 90, 70, 85, 75", marks: [80, 90, 70, 85, 75] },
      { label: "60, 70, 80, 90, 100", marks: [60, 70, 80, 90, 100] },
      { label: "50, 55, 65, 70, 60", marks: [50, 55, 65, 70, 60] }
    ];
    var w = h("div", "ps-lab rv"), top = h("div", "ps-top"), grid = h("div", "ps-grid"), codeEl = h("div", "ps-code"), side = h("div", "ps-side");
    var say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Pseudocode execution tracer");
    say.setAttribute("aria-live", "polite");

    var pBtns = [], player = null, steps = [];
    function buildSteps(marks) {
      var list = [
        { lines: [0], mark: "—", total: "—", count: "—", avg: "—", read: 0, hi: "", text: "<b>START:</b> this algorithm reads five marks and outputs their average." },
        { lines: [1], mark: "—", total: 0, count: "—", avg: "—", read: 0, hi: "total", text: "<b>SET total TO 0:</b> the variable <i>total</i> is set to 0." },
        { lines: [2], mark: "—", total: 0, count: 0, avg: "—", read: 0, hi: "count", text: "<b>SET count TO 0:</b> the counter <i>count</i> is set to 0." }
      ];
      var tot = 0;
      marks.forEach(function (m, idx) {
        var c = idx + 1, nextTot = tot + m;
        if (idx === 0) {
          list.push(
            { lines: [4], mark: m, total: tot, count: 0, avg: "—", read: 1, hi: "mark", text: "<b>Pass 1 — INPUT mark:</b> reads the first mark, <b>" + m + "</b>." },
            { lines: [5], mark: m, total: nextTot, count: 0, avg: "—", read: 1, hi: "total", text: "<b>total ← total + mark:</b> total becomes 0 plus " + m + " = <b>" + nextTot + "</b>." },
            { lines: [6], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "count", text: "<b>count ← count + 1:</b> count increases by 1 to <b>1</b>." },
            { lines: [7], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "", text: "<b>UNTIL count = 5:</b> count is 1 (not 5 yet), so repeat the loop." }
          );
        } else if (c < 5) {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: c, avg: "—", read: c, hi: "total", text: "<b>Pass " + c + " of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>" + c + "</b> (not 5 → repeat)." }
          );
        } else {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: 5, avg: "—", read: 5, hi: "count", text: "<b>Pass 5 of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>5</b> → <i>UNTIL count = 5</i> ends the loop." }
          );
        }
        tot = nextTot;
      });
      var avg = Math.round((tot / 5) * 100) / 100;
      list.push(
        { lines: [8], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "avg", text: "<b>average ← total / 5:</b> average becomes " + tot + " divided by 5 = <b>" + avg + "</b>." },
        { lines: [9], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "out", text: "<b>OUTPUT average:</b> displays <b>" + avg + "</b>. The algorithm reads five marks and outputs their average." }
      );
      return list;
    }

    codeEl.innerHTML = PS_LINES.map(function (ln, i) {
      return "<div class='ps-ln' data-ln='" + i + "'><span class='ps-num'>" + (i + 1) + "</span><code>" + ln + "</code></div>";
    }).join("");

    var curMarks = presets[0].marks;
    function show(i) {
      var st = steps[i];
      each(codeEl.querySelectorAll(".ps-ln"), function (el) { el.classList.toggle("now", st.lines.indexOf(+el.dataset.ln) !== -1); });
      var qHtml = curMarks.map(function (m, idx) {
        return "<span class='ps-m" + (idx < st.read ? " done" : "") + (idx === st.read - 1 && st.hi === "mark" ? " now" : "") + "'>" + m + "</span>";
      }).join("");
      var cell = function (k, name, val) {
        return "<div class='ps-v" + (st.hi === k ? " hit" : "") + "'><span>" + name + "</span><b>" + val + "</b></div>";
      };
      side.innerHTML =
        "<div class='ps-q'><small>5 marks to read</small><div>" + qHtml + "</div></div>" +
        "<div class='ps-vars'>" + cell("mark", "mark", st.mark) + cell("total", "total", st.total) + cell("count", "count", st.count) + cell("avg", "average", st.avg) + "</div>" +
        "<div class='ps-out" + (st.hi === "out" ? " on" : "") + "'><span>Output</span><b>" + (st.hi === "out" ? st.avg : "—") + "</b></div>";
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
    }

    function load(idx, autoPlay) {
      curMarks = presets[idx].marks;
      pBtns.forEach(function (bt, j) { bt.setAttribute("aria-pressed", String(j === idx)); });
      steps = buildSteps(curMarks);
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(steps.length, show, 1750, function (i) { return steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }

    top.appendChild(h("span", "ps-plbl", "Sample 5 marks:"));
    presets.forEach(function (pr, i) {
      var bt = button("fc-pchip", pr.label);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { load(i, true); });
      pBtns.push(bt); add(top, bt);
    });
    add(grid, codeEl, side);
    add(w, top, grid, say, ctl);
    load(0, false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };
