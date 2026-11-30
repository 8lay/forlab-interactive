  /* ------------------------------------------------------------------ algorithms & flowcharts (4.3)
     Four interactive blocks built for Lecture 4.3:
       tea        interactive "making tea" warm-up algorithm studio with animated kettle, boiling loop & sugar decision
       symbols    living ISO 5807 flowchart symbol gallery with per-shape micro-animations & built-in Flash Quiz mode
       flowsim    animated SVG flowchart simulator with flowing arrows & natural voice stepper:
                    mode "structures": Sequence, Selection (instant live Mark slider), Iteration (swinging SVG bell)
                    mode "portal":     Student portal login flowchart synced 1-to-1 with a live Student Portal UI mockup
       pseudolab  13-step pseudocode tracer with editable / random 5 marks, live 5-bar chart + average line & voice
     Every block follows --t-* theme tokens, respects prefers-reduced-motion, avoids accidental text selection on
     tapped controls, and supplies natural spoken English to stepper() so keywords like TO are never spelled out. */

  /* ---- 0. Warm-up: Interactive "Making tea" algorithm studio (Slide 2) */
  B.tea = function () {
    var STEPS = [
      { id: "c", lbl: "c) Fill the kettle with water.", kind: "seq", tag: "Sequence" },
      { id: "e", lbl: "e) Switch on the kettle.", kind: "seq", tag: "Sequence" },
      { id: "b", lbl: "b) Is the water boiling? If not, wait.", kind: "loop", tag: "Loop" },
      { id: "f", lbl: "f) Put a tea bag in the cup.", kind: "seq", tag: "Sequence" },
      { id: "a", lbl: "a) Pour the water into the cup.", kind: "seq", tag: "Sequence" },
      { id: "d", lbl: "d) Do you want sugar? If yes, add it.", kind: "dec", tag: "Decision" }
    ];
    /* display cards in Slide 2's exact scrambled order a..f */
    var SCRAMBLED = ["a", "b", "c", "d", "e", "f"].map(function (id) {
      return STEPS.filter(function (s) { return s.id === id; })[0];
    });
    var MODEL = ["c", "e", "b", "f", "a", "d"];

    var w = h("div", "tea-lab rv"), top = h("div", "tea-top"), grid = h("div", "tea-grid");
    var stageWrap = h("div", "tea-stage"), right = h("div", "tea-right");
    var tray = h("div", "tea-tray"), slots = h("ol", "tea-slots"), msg = h("p", "tea-msg");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Interactive tea-making algorithm");
    msg.setAttribute("aria-live", "polite");

    var sugarYes = true, chosen = [], runTimer = null, running = false;

    /* top bar: sugar decision toggle + action buttons */
    var decWrap = h("div", "tea-dec-tog");
    decWrap.appendChild(h("span", "tea-dec-lbl", "Decision (step d) — Sugar?"));
    var bYes = button("fc-pchip", "Yes, add sugar"), bNo = button("fc-pchip", "No sugar");
    bYes.setAttribute("aria-pressed", "true"); bNo.setAttribute("aria-pressed", "false");
    var bRun = button("btn sm", "▶ Watch it run"), bReset = button("btn sm ghost", "Reset");
    var acts = h("div", "tea-acts");
    add(decWrap, bYes, bNo);
    add(acts, bRun, bReset);
    add(top, decWrap, acts);

    /* animated SVG kitchen stage */
    var svgBox = h("div", "tea-svg-wrap");
    svgBox.innerHTML =
      "<svg class='tea-svg' viewBox='0 0 280 198' aria-hidden='true'>" +
        "<rect class='t-table' x='12' y='162' width='256' height='12' rx='6'/>" +
        /* kettle group */
        "<g class='t-kettle'>" +
          "<path class='t-khandle' d='M42 96 C22 96 22 142 42 142' fill='none'/>" +
          "<path class='t-kspout' d='M110 96 L128 84 L118 112 Z'/>" +
          "<clipPath id='tea-kclip'><rect x='44' y='84' width='68' height='74' rx='12'/></clipPath>" +
          "<rect class='t-kbody' x='44' y='84' width='68' height='74' rx='12'/>" +
          "<rect class='t-kwater' clip-path='url(#tea-kclip)' x='44' y='158' width='68' height='0'/>" +
          "<g class='t-bubbles' clip-path='url(#tea-kclip)'>" +
            "<circle cx='62' cy='144' r='3.5'/><circle cx='78' cy='148' r='4.2'/><circle cx='94' cy='143' r='3'/>" +
          "</g>" +
          "<rect class='t-kbase' x='40' y='154' width='76' height='8' rx='4'/>" +
          "<rect class='t-kcoil' x='52' y='155' width='52' height='4' rx='2'/>" +
          "<rect class='t-klid' x='50' y='78' width='56' height='8' rx='4'/>" +
          "<circle class='t-kled' cx='98' cy='144' r='4'/>" +
        "</g>" +
        /* pouring stream from spout to cup */
        "<path class='t-pour' d='M126 86 Q162 82 184 128'/>" +
        /* teacup group */
        "<g class='t-cup'>" +
          "<path class='t-chandle' d='M222 118 C240 118 240 148 222 148' fill='none'/>" +
          "<clipPath id='tea-cclip'><path d='M162 110 H222 L216 156 Q214 162 206 162 H178 Q170 162 168 156 Z'/></clipPath>" +
          "<path class='t-cbody' d='M162 110 H222 L216 156 Q214 162 206 162 H178 Q170 162 168 156 Z'/>" +
          "<rect class='t-ctea' clip-path='url(#tea-cclip)' x='160' y='162' width='66' height='0'/>" +
          "<g class='t-bag'>" +
            "<line x1='196' y1='110' x2='196' y2='132'/>" +
            "<rect x='186' y='130' width='20' height='22' rx='4'/>" +
            "<rect class='t-tag' x='224' y='110' width='12' height='12' rx='2'/>" +
          "</g>" +
          "<rect class='t-sugar' x='186' y='66' width='12' height='12' rx='2'/>" +
          "<g class='t-steam'>" +
            "<path d='M178 102 Q173 92 178 82 Q183 72 178 64'/>" +
            "<path d='M192 100 Q187 88 192 78 Q197 68 192 58'/>" +
            "<path d='M206 102 Q201 92 206 82 Q211 72 206 64'/>" +
          "</g>" +
        "</g>" +
      "</svg>";
    var badge = h("div", "tea-badge", "Tap the 6 steps in order — or press <b>Watch it run</b>.");
    add(stageWrap, svgBox, badge);

    function setVisual(state) {
      svgBox.className = "tea-svg-wrap" + (state.filled ? " s-fill" : "") + (state.on ? " s-on" : "") +
        (state.boil ? " s-boil" : "") + (state.bag ? " s-bag" : "") + (state.pour ? " s-pour" : "") +
        (state.sugar ? " s-sugar" : "");
    }

    function stopRun() {
      if (runTimer) { clearTimeout(runTimer); runTimer = null; }
      running = false;
      bRun.textContent = "▶ Watch it run";
    }

    var stepBtns = {};
    function renderSlots() {
      slots.innerHTML = "";
      for (var i = 0; i < 6; i++) {
        var id = chosen[i];
        var st = id ? STEPS.filter(function (x) { return x.id === id; })[0] : null;
        var li = h("li", "tea-slot" + (st ? " filled k-" + st.kind : ""));
        li.innerHTML = "<span class='tea-sn'>" + (i + 1) + "</span>" +
          (st ? "<span class='tea-st'>" + esc(st.lbl) + "</span><em class='tea-tag k-" + st.kind + "'>" + esc(st.tag) + "</em>"
              : "<span class='tea-ph'>Tap step " + (i + 1) + "…</span>");
        add(slots, li);
      }
      SCRAMBLED.forEach(function (st) {
        var used = chosen.indexOf(st.id) !== -1;
        stepBtns[st.id].disabled = used;
        stepBtns[st.id].classList.toggle("used", used);
        if (used) stepBtns[st.id].classList.remove("nope");
      });
    }

    function canPick(id) {
      var has = function (k) { return chosen.indexOf(k) !== -1; };
      if (id === "c") return true;
      if (id === "f") return true; /* tea bag can go in cup at any point before pouring */
      if (id === "e") return has("c") ? true : "Fill the kettle with water first (c) before switching it on!";
      if (id === "b") return has("e") ? true : "Switch on the kettle (e) before checking if the water is boiling!";
      if (id === "a") {
        if (!has("b")) return "Wait until the water is boiling (b) before pouring!";
        if (!has("f")) return "Put the tea bag in the cup (f) before pouring the water!";
        return true;
      }
      if (id === "d") return has("a") ? true : "Pour the hot water into the cup (a) before asking about sugar!";
      return true;
    }

    function syncVisualFromChosen() {
      var has = function (k) { return chosen.indexOf(k) !== -1; };
      setVisual({
        filled: has("c"), on: has("e"), boil: has("b"), bag: has("f"),
        pour: has("a"), sugar: has("d") && sugarYes
      });
    }

    function pickStep(id) {
      stopRun();
      var ok = canPick(id);
      if (ok !== true) {
        var btn = stepBtns[id];
        btn.classList.remove("nope"); void btn.offsetWidth; btn.classList.add("nope");
        msg.className = "tea-msg warn";
        msg.innerHTML = "<b>Not yet:</b> " + esc(ok);
        return;
      }
      chosen.push(id);
      renderSlots();
      syncVisualFromChosen();
      var st = STEPS.filter(function (x) { return x.id === id; })[0];
      if (chosen.length === 6) {
        msg.className = "tea-msg ok";
        msg.innerHTML = "<b>Tea is ready!</b> Step <b>b</b> is the <b>repeated loop</b> (check &amp; wait until boiling), and step <b>d</b> is the <b>decision</b> (<i>If yes, add sugar</i>).";
        badge.innerHTML = ico("cup") + " " + (sugarYes ? "Cup of tea ready — <b>with sugar</b>!" : "Cup of tea ready — <b>no sugar</b>!");
      } else {
        msg.className = "tea-msg";
        msg.innerHTML = "Added <b>" + esc(st.lbl) + "</b>";
        badge.innerHTML = st.kind === "loop" ? ico("repeat") + " <b>Loop:</b> checking if water is boiling…" :
          st.kind === "dec" ? ico("split") + " <b>Decision:</b> sugar " + (sugarYes ? "Yes → add cube" : "No → skip") :
          "✓ " + esc(st.lbl);
      }
    }

    function runAnimation() {
      if (running) { stopRun(); return; }
      running = true;
      bRun.textContent = "❚❚ Stop";
      chosen = [];
      renderSlots();
      setVisual({});
      var frames = [
        { id: "c", st: { filled: true }, badge: "1 · <b>Sequence:</b> Fill the kettle with water." },
        { id: "e", st: { filled: true, on: true }, badge: "2 · <b>Sequence:</b> Switch on the kettle." },
        { id: "b", st: { filled: true, on: true, boil: true }, badge: "3 · " + ico("repeat") + " <b>Loop (pass 1):</b> Is the water boiling? <b>No → wait…</b>", hold: true },
        { id: "b", st: { filled: true, on: true, boil: true }, badge: "3 · " + ico("repeat") + " <b>Loop (pass 2):</b> Is the water boiling? <b>Yes!</b> Exit loop." },
        { id: "f", st: { filled: true, on: true, boil: true, bag: true }, badge: "4 · <b>Sequence:</b> Put a tea bag in the cup." },
        { id: "a", st: { filled: true, on: true, boil: true, bag: true, pour: true }, badge: "5 · <b>Sequence:</b> Pour the boiling water into the cup." },
        { id: "d", st: { filled: true, on: true, boil: true, bag: true, pour: true, sugar: sugarYes }, badge: sugarYes ? "6 · " + ico("split") + " <b>Decision:</b> Sugar? <b>Yes → add sugar!</b> " + ico("cup") : "6 · " + ico("split") + " <b>Decision:</b> Sugar? <b>No → enjoy plain tea!</b> " + ico("cup") }
      ];
      var i = 0;
      function next() {
        if (!running || i >= frames.length) {
          running = false; bRun.textContent = "▶ Watch it run";
          msg.className = "tea-msg ok";
          msg.innerHTML = "<b>Model order complete:</b> <b>b</b> is the <b>repeated loop</b> and <b>d</b> is the <b>decision</b>. Toggle <i>Sugar</i> above and watch again!";
          return;
        }
        var fr = frames[i++];
        if (!fr.hold && chosen.indexOf(fr.id) === -1) chosen.push(fr.id);
        renderSlots();
        setVisual(fr.st);
        badge.innerHTML = fr.badge;
        runTimer = setTimeout(next, reduce ? 120 : 1250);
      }
      next();
    }

    SCRAMBLED.forEach(function (st) {
      var bt = button("tea-chip", esc(st.lbl));
      bt.addEventListener("click", function () { pickStep(st.id); });
      stepBtns[st.id] = bt;
      add(tray, bt);
    });
    bYes.addEventListener("click", function () {
      sugarYes = true; bYes.setAttribute("aria-pressed", "true"); bNo.setAttribute("aria-pressed", "false");
      if (chosen.indexOf("d") !== -1) { syncVisualFromChosen(); badge.innerHTML = ico("cup") + " Decision changed: <b>Yes → add sugar!</b>"; }
    });
    bNo.addEventListener("click", function () {
      sugarYes = false; bYes.setAttribute("aria-pressed", "false"); bNo.setAttribute("aria-pressed", "true");
      if (chosen.indexOf("d") !== -1) { syncVisualFromChosen(); badge.innerHTML = ico("cup") + " Decision changed: <b>No → skip sugar!</b>"; }
    });
    bRun.addEventListener("click", runAnimation);
    bReset.addEventListener("click", function () {
      stopRun(); chosen = []; renderSlots(); setVisual({});
      msg.className = "tea-msg"; msg.innerHTML = "";
      badge.innerHTML = "Tap the 6 steps in order — or press <b>Watch it run</b>.";
    });

    add(right, h("div", "tea-sub", "Scrambled steps (tap in order):"), tray, h("div", "tea-sub", "Your tea algorithm:"), slots);
    add(grid, stageWrap, right);
    add(w, top, grid, msg);
    renderSlots();
    return w;
  };

  /* ---- 1. Living Standard Flowchart Symbols Studio (Slide 5) */
  var SYM_SVG = {
    terminator: "<rect class='fs-sh fs-anim-pulse' x='12' y='16' width='96' height='36' rx='18'/>",
    process: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='2'/><rect class='fs-bar' x='22' y='30' width='76' height='8' rx='4'/>",
    decision: "<polygon class='fs-sh' points='60,8 108,34 60,60 12,34'/><line class='fs-tick fs-ty' x1='108' y1='34' x2='117' y2='34'/><line class='fs-tick fs-tn' x1='60' y1='60' x2='60' y2='67'/>",
    io: "<polygon class='fs-sh' points='24,14 110,14 96,54 10,54'/><rect class='fs-pkt' x='32' y='30' width='22' height='8' rx='4'/>",
    flowline: "<line class='fs-sh fs-ln' x1='14' y1='34' x2='98' y2='34'/><polyline class='fs-sh fs-ln' points='86,23 100,34 86,45'/><circle class='fs-dot' cx='26' cy='34' r='4'/>",
    predefined: "<rect class='fs-sh' x='12' y='14' width='96' height='40' rx='2'/><line class='fs-sh' x1='24' y1='14' x2='24' y2='54'/><line class='fs-sh' x1='96' y1='14' x2='96' y2='54'/><rect class='fs-sub' x='34' y='26' width='52' height='16' rx='3'/>",
    connector: "<circle class='fs-sh' cx='60' cy='34' r='20'/><circle class='fs-ring' cx='60' cy='34' r='12'/><circle class='fs-fill' cx='60' cy='34' r='4'/>",
    document: "<path class='fs-sh' d='M14 14 H106 V49 Q83 39 60 49 T14 49 Z'/><line class='fs-docl' x1='26' y1='24' x2='86' y2='24'/><line class='fs-docl d2' x1='26' y1='33' x2='72' y2='33'/>"
  };

  B.symbols = function (b) {
    var items = b.items || [];
    var w = h("div", "fc-sym rv"), bar = h("div", "fc-sbar"), grid = h("div", "fc-sgrid"), spot = h("div", "fc-spot");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Standard flowchart symbols");
    spot.setAttribute("aria-live", "polite");
    var bExp = button("fc-tab", "Explore symbols"), bQuiz = button("fc-tab", ico("bolt") + " Flash quiz (0 / " + items.length + ")");
    bExp.setAttribute("aria-pressed", "true"); bQuiz.setAttribute("aria-pressed", "false");
    add(bar, bExp, bQuiz);

    var btns = [], quizOn = false, order = [], qPos = 0, score = 0, streak = 0, locked = false;

    function pick(idx) {
      var it = items[idx]; if (!it) return;
      btns.forEach(function (bt, j) {
        bt.classList.remove("q-ok", "q-bad", "q-revealed");
        bt.classList.toggle("on", j === idx);
        bt.setAttribute("aria-pressed", String(j === idx));
      });
      spot.innerHTML =
        "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg></div>" +
        "<div class='fc-spot-body'>" +
          "<div class='fc-spot-top'><h5>" + esc(it.name) + "</h5>" + (it.shape ? "<span class='fc-shape-pill'>" + esc(it.shape) + "</span>" : "") + "</div>" +
          "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
          (it.ex ? "<p class='fc-spot-ex'><small>Example</small> " + notes(it.ex) + "</p>" : "") +
        "</div>";
      spot.classList.remove("fc-pop"); void spot.offsetWidth; spot.classList.add("fc-pop");
    }

    function showQuestion() {
      locked = false;
      bQuiz.innerHTML = ico("bolt") + " Flash quiz (" + score + " / " + items.length + ")";
      btns.forEach(function (bt) { bt.classList.remove("on", "q-bad"); bt.setAttribute("aria-pressed", "false"); });
      if (qPos >= order.length) {
        spot.innerHTML =
          "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'><circle class='fs-sh fs-anim-pulse' cx='60' cy='34' r='22'/><path class='fs-sh fs-ln' d='M50 34l7 7 14-15'/></svg></div>" +
          "<div class='fc-spot-body'>" +
            "<div class='fc-spot-top'><h5>All " + items.length + " symbols matched!</h5><span class='fc-shape-pill'>" + score + " / " + items.length + "</span></div>" +
            "<p class='fc-spot-def'>You recognized every ISO 5807 symbol by shape alone. Switch back to <b>Explore symbols</b> or play another shuffled round.</p>" +
            "<p class='fc-spot-ex'><button class='btn sm' type='button' id='fcAgain'>Play again</button></p>" +
          "</div>";
        var ag = spot.querySelector("#fcAgain");
        if (ag) ag.addEventListener("click", startQuiz);
        if (window.ForlabCelebrate) window.ForlabCelebrate();
        if (window.ForlabXP) window.ForlabXP.earn("sym-all:" + XC, 35, "All symbols mastered!");
        return;
      }
      var it = items[order[qPos]];
      spot.innerHTML =
        "<div class='fc-spot-art fc-mystery' aria-hidden='true'><span>?</span></div>" +
        "<div class='fc-spot-body'>" +
          "<div class='fc-spot-top'><h5>Which shape does this job?</h5><span class='fc-shape-pill'>" + (qPos + 1) + " of " + items.length + "</span>" +
            (streak >= 2 ? "<span class='fc-streak-pill'>" + ico("flame") + " " + streak + " streak</span>" : "") + "</div>" +
          "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
          (it.ex ? "<p class='fc-spot-ex'><small>Example</small> " + notes(it.ex) + "</p>" : "") +
          "<p class='fc-spot-ex' id='fcQHint'><button type='button' class='fc-hint-btn' id='fcHintBtn'>Need a hint?</button></p>" +
        "</div>";
      var hb = spot.querySelector("#fcHintBtn");
      if (hb) hb.addEventListener("click", function () {
        var hEl = spot.querySelector("#fcQHint");
        if (hEl) hEl.innerHTML = "<small>Hint</small> Symbol name: <b>" + esc(it.name) + "</b>";
      });
      spot.classList.remove("fc-pop"); void spot.offsetWidth; spot.classList.add("fc-pop");
    }

    function startQuiz() {
      quizOn = true; score = 0; qPos = 0; streak = 0; locked = false;
      order = items.map(function (_, i) { return i; }).sort(function () { return Math.random() - .5; });
      bExp.setAttribute("aria-pressed", "false"); bQuiz.setAttribute("aria-pressed", "true");
      grid.classList.add("quiz-mode");
      btns.forEach(function (bt) { bt.classList.remove("q-ok", "q-bad", "q-revealed", "on"); });
      showQuestion();
    }

    function stopQuiz() {
      quizOn = false; locked = false;
      bExp.setAttribute("aria-pressed", "true"); bQuiz.setAttribute("aria-pressed", "false");
      bQuiz.innerHTML = ico("bolt") + " Flash quiz (0 / " + items.length + ")";
      grid.classList.remove("quiz-mode");
      if (items.length) pick(0);
    }

    bExp.addEventListener("click", stopQuiz);
    bQuiz.addEventListener("click", startQuiz);

    items.forEach(function (it, i) {
      var btn = button("fc-stile", "<svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg><b>" + esc(it.name) + "</b>" + (it.short ? "<span>" + esc(it.short) + "</span>" : ""));
      btn.style.setProperty("--i", i);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", it.name);
      btn.addEventListener("click", function () {
        if (!quizOn) { pick(i); return; }
        if (locked || qPos >= order.length || btn.classList.contains("q-ok")) return;
        if (i === order[qPos]) {
          locked = true;
          score++; streak++;
          btn.classList.add("q-ok", "q-revealed");
          bQuiz.innerHTML = ico("bolt") + " Flash quiz (" + score + " / " + items.length + ")";
          if (window.ForlabXP) window.ForlabXP.earn("sym:" + XC + ":" + (it.icon || i), 10, "Symbol matched");
          /* briefly reveal the matched symbol animation and shape name before moving on */
          spot.innerHTML =
            "<div class='fc-spot-art on'><svg viewBox='0 0 120 68' aria-hidden='true'>" + (SYM_SVG[it.icon] || SYM_SVG.process) + "</svg></div>" +
            "<div class='fc-spot-body'>" +
              "<div class='fc-spot-top'><h5>✓ " + esc(it.name) + "</h5>" + (it.shape ? "<span class='fc-shape-pill'>" + esc(it.shape) + "</span>" : "") + "</div>" +
              "<p class='fc-spot-def'>" + notes(it.def || "") + "</p>" +
            "</div>";
          qPos++;
          setTimeout(showQuestion, reduce ? 120 : 760);
        } else {
          streak = 0;
          btn.classList.remove("q-bad"); void btn.offsetWidth; btn.classList.add("q-bad");
          var hint = spot.querySelector("#fcQHint");
          if (hint) hint.innerHTML = "<small>Not quite</small> Look closely at the job above and pick a different shape, or <button type='button' class='fc-hint-btn' id='fcHintBtn2'>reveal symbol name</button>.";
          var hb2 = spot.querySelector("#fcHintBtn2");
          if (hb2) hb2.addEventListener("click", function () {
            var cur = items[order[qPos]];
            if (hint && cur) hint.innerHTML = "<small>Hint</small> Symbol name: <b>" + esc(cur.name) + "</b>";
          });
        }
      });
      btns.push(btn); add(grid, btn);
    });
    add(w, bar, grid, spot);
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
    else sh = "<rect class='fn-bg' x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='2'/>";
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
      "<path class='fe-flow' d='" + d + "'/>" +
      (label ? "<text class='fe-lbl' x='" + lx + "' y='" + ly + "' text-anchor='middle'>" + esc(label) + "</text>" : "") +
      "</g>";
  }
  var FC_DEFS = "<defs>" +
    "<marker id='fc-arr' viewBox='0 0 10 10' refX='8.5' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M1 1.5 L8.5 5 L1 8.5 Z' fill='currentColor'/></marker>" +
    "</defs>";

  var BELL_SVG = "<svg class='fc-bell' viewBox='0 0 24 24' aria-hidden='true'>" +
    "<path class='b-wave' d='M4 8 C2.5 10 2.5 13 4 15 M20 8 C21.5 10 21.5 13 20 15'/>" +
    "<g class='b-body'><path d='M12 3a6 6 0 0 0-6 6v4l-1.5 2.5h15L18 13V9a6 6 0 0 0-6-6Z'/><path d='M10 18a2 2 0 0 0 4 0'/></g></svg>";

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
            { node: "s0", edges: [], text: "<b>Start:</b> in a sequence, the steps run in order, one after another.", say: "Start. In a sequence, the steps run in order, one after another." },
            { node: "s1", edges: ["e1"], text: "<b>First</b>, open the app.", say: "First, open the app." },
            { node: "s2", edges: ["e1", "e2"], text: "<b>Then</b>, enter your password.", say: "Then, enter your password." },
            { node: "s3", edges: ["e1", "e2", "e3"], text: "<b>Next</b>, select Log in.", say: "Next, select Log in." },
            { node: "s4", edges: ["e1", "e2", "e3", "e4"], text: "<b>Finally</b>, the sequence ends. Every step ran once, in order.", say: "Finally, the sequence ends. Every step ran once, in order." }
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
            return "<span class='fc-pill'>Mark = <b>" + mark + "</b></span><span class='fc-pill " + (pass ? "ok" : "bad") + "'>Mark ≥ 50? <b>" + (pass ? "Yes" : "No") + "</b></span><span class='fc-pill" + (i >= 1 ? (pass ? " ok" : " bad") : "") + "'>Output: <b>" + out + "</b></span>";
          },
          steps: [
            { node: "d1", edges: [], text: "Test the condition: is <b>" + mark + " ≥ 50</b>? A decision chooses a path depending on a condition.", say: "Test the condition: is " + mark + " fifty or more? A decision chooses a path depending on a condition." },
            { node: pass ? "oy" : "on", edges: [pass ? "ey" : "en"], text: pass ? "<b>Yes</b> (" + mark + " is 50 or more): <b>\"Pass\"</b> is displayed." : "<b>No</b> (" + mark + " is less than 50): otherwise, <b>\"Fail\"</b> is displayed.", say: pass ? "Yes, " + mark + " is fifty or more, so Pass is displayed." : "No, " + mark + " is less than fifty. Otherwise, Fail is displayed." },
            { node: "end", edges: [pass ? "ey" : "en", pass ? "ey2" : "en2"], text: "If the mark is 50 or more, \"Pass\" is displayed; otherwise, \"Fail\" is displayed.", say: "If the mark is fifty or more, Pass is displayed; otherwise, Fail is displayed." }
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
          var ringing = (i === 2 || i === 5 || i === 8);
          var c = vals[i] || 1, r = rings[i] || 0;
          return "<span class='fc-pill'>count = <b>" + c + "</b></span>" +
            "<span class='fc-pill" + (r ? " ok" : "") + (ringing ? " ringing" : "") + "'>" + BELL_SVG + " Rings: <b>" + r + " / 3</b></span>";
        },
        steps: [
          { node: "init", edges: [], text: "First, <b>count</b> is set to <b>1</b>.", say: "First, count is set to 1." },
          { node: "cond", edges: ["e0"], text: "Check the condition: is <b>1 ≤ 3</b>? Yes, so enter the loop.", say: "Check the condition: is 1 three or less? Yes, so enter the loop." },
          { node: "ring", edges: ["e0", "ey"], text: "<b>Pass 1:</b> ring the bell (1st ring).", say: "Pass 1: ring the bell, first ring." },
          { node: "inc", edges: ["ey", "e2"], text: "<b>count</b> increases by 1: count becomes <b>2</b>.", say: "Count increases by 1, so count becomes 2." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>2 ≤ 3</b>? Yes.", say: "Loop back and test again: is 2 three or less? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 2:</b> ring the bell (2nd ring).", say: "Pass 2: ring the bell, second ring." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>3</b>.", say: "Count increases by 1, so count becomes 3." },
          { node: "cond", edges: ["eloop"], text: "Loop back and test again: is <b>3 ≤ 3</b>? Yes.", say: "Loop back and test again: is 3 three or less? Yes." },
          { node: "ring", edges: ["ey"], text: "<b>Pass 3:</b> ring the bell (3rd ring).", say: "Pass 3: ring the bell, third ring." },
          { node: "inc", edges: ["e2"], text: "<b>count</b> increases by 1: count becomes <b>4</b>.", say: "Count increases by 1, so count becomes 4." },
          { node: "cond", edges: ["eloop"], text: "Test again: is <b>4 ≤ 3</b>? <b>No</b>, so the loop ends.", say: "Test again: is 4 three or less? No, so the loop ends." },
          { node: "end", edges: ["eno"], text: "The bell rings while the count is 3 or less. The loop is <b>repeated</b> three times.", say: "The bell rings while the count is 3 or less. The loop is repeated three times." }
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
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }
    function load(autoPlay, startStep) {
      current = plan();
      stage.innerHTML = "<div class='fc-watch'></div>" + current.svg;
      watchEl = stage.querySelector(".fc-watch");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.steps.length, show, 2100, function (i) { return current.steps[i].say || current.steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(startStep || 0);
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
        b.addEventListener("click", function () { mark = v; rng.value = String(v); lbl.querySelector("b").textContent = String(v); load(false, 1); });
        add(presets, b);
      });
      rng.addEventListener("input", function () { mark = +rng.value; lbl.querySelector("b").textContent = String(mark); load(false, 1); });
      add(row, lbl, rng, presets);
      add(ctrl, row);
    }
    function choose(m, autoPlay) {
      mode = m;
      TAB_LIST.forEach(function (x) { tabBtns[x[0]].setAttribute("aria-pressed", String(x[0] === m)); });
      drawExtra();
      load(autoPlay, 0);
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
    var tabs = h("div", "fc-tabs"), stage = h("div", "fc-stage fc-stage-portal"), say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    say.setAttribute("aria-live", "polite");
    var SCENARIOS = [
      { id: "ok1", label: "Correct on 1st try" },
      { id: "ok2", label: "Wrong once, then correct" },
      { id: "lock", label: "3 wrong attempts (locked)" }
    ];
    var scen = "ok2", player = null, tabBtns = {};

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

    function portalScreen(ui, att) {
      if (ui === "dash") {
        return "<div class='fp-scr fp-ok'><div class='fp-ico'>✓</div><b>Dashboard Opened</b><span>Welcome back, student01</span><div class='fp-cards'><i></i><i></i><i></i></div></div>";
      }
      if (ui === "lock") {
        return "<div class='fp-scr fp-bad'><div class='fp-ico'>" + ico("lock") + "</div><b>Account locked for 15 minutes</b><span>3 of 3 failed attempts</span><div class='fp-timer'>15:00</div></div>";
      }
      var dots = (ui === "typing" || ui === "check" || ui === "wrong") ? "••••••••" : "";
      var note = ui === "wrong" ? "<div class='fp-alert bad'>Wrong password — checking attempts (" + att + "/3)</div>" :
        ui === "retry" ? "<div class='fp-alert'>Try again (" + att + " of 3 attempts used)</div>" :
        ui === "check" ? "<div class='fp-alert info'>Checking password…</div>" :
        ui === "typing" ? "<div class='fp-alert info'>Entering username &amp; password…</div>" :
        "<div class='fp-alert'>Ready · attempts = " + att + "</div>";
      return "<div class='fp-form" + (ui === "wrong" ? " shake" : "") + "'>" +
        "<div class='fp-f'><small>Username</small><div>student01</div></div>" +
        "<div class='fp-f" + (ui === "typing" ? " typing" : "") + "'><small>Password</small><div>" + (dots || "<em>Enter password</em>") + "</div></div>" +
        note + "</div>";
    }

    function stepsFor(id) {
      var s = [
        { node: "start", edges: [], att: 0, ui: "idle", st: "Login page opened", tone: "", text: "The algorithm <b>starts</b> when the user opens the login page.", say: "The algorithm starts when the user opens the login page." },
        { node: "init", edges: ["e-st"], att: 0, ui: "idle", st: "Counter set to 0", tone: "", text: "The number of attempts <b>is set to 0</b>.", say: "The number of attempts is set to zero." }
      ];
      if (id === "ok1") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Entering details", tone: "", text: "The user <b>enters</b> a username and password.", say: "The user enters a username and password." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "check", st: "Checking password", tone: "", text: "Decision: is the <b>password correct</b>? Yes.", say: "Decision: is the password correct? Yes." },
          { node: "dash", edges: ["e-yes"], att: 1, ui: "dash", st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>.", say: "If the password is correct, the dashboard is opened." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 1, ui: "dash", st: "Signed in", tone: "ok", text: "The algorithm reaches <b>End</b>.", say: "The algorithm reaches End." }
        );
      } else if (id === "ok2") {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Attempt 1: wrong password", tone: "", text: "The user <b>enters</b> a username and password (wrong password).", say: "The user enters a username and password, with a wrong password." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "wrong", st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>.", say: "Is the password correct? No." },
          { node: "check3", edges: ["e-no"], att: 1, ui: "wrong", st: "1 = 3? No", tone: "", text: "<b>If not</b>, the algorithm <b>checks</b> the number of attempts: is 1 = 3? No.", say: "If not, the algorithm checks the number of attempts: does attempts equal three? No." },
          { node: "input", edges: ["e-loop"], att: 1, ui: "retry", st: "Repeating input", tone: "", text: "Input <b>is repeated</b>: the user enters the password again (correct this time).", say: "Input is repeated: the user enters the password again, and this time it is correct." },
          { node: "inc", edges: ["e-inc"], att: 2, ui: "typing", st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>.", say: "The counter increases by one, so attempts becomes two." },
          { node: "checkpw", edges: ["e-pw"], att: 2, ui: "check", st: "Password correct!", tone: "ok", text: "Is the password correct? <b>Yes</b>.", say: "Is the password correct? Yes." },
          { node: "dash", edges: ["e-yes"], att: 2, ui: "dash", st: "Dashboard opened", tone: "ok", text: "<b>If</b> the password is correct, the dashboard <b>is opened</b>.", say: "If the password is correct, the dashboard is opened." },
          { node: "end1", edges: ["e-yes", "e-end1"], att: 2, ui: "dash", st: "Signed in", tone: "ok", text: "Input was repeated until the password was correct.", say: "Input was repeated until the password was correct." }
        );
      } else {
        s.push(
          { node: "input", edges: ["e-in"], att: 0, ui: "typing", st: "Attempt 1: wrong", tone: "", text: "The user <b>enters</b> a username and password (wrong).", say: "The user enters a username and password, which is wrong." },
          { node: "inc", edges: ["e-inc"], att: 1, ui: "typing", st: "Attempt 1 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>1</b>.", say: "The counter increases by one, so attempts becomes one." },
          { node: "checkpw", edges: ["e-pw"], att: 1, ui: "wrong", st: "Password wrong", tone: "bad", text: "Is the password correct? <b>No</b>.", say: "Is the password correct? No." },
          { node: "check3", edges: ["e-no"], att: 1, ui: "wrong", st: "1 = 3? No → loop", tone: "", text: "<b>If not</b>, the algorithm checks the number of attempts: 1 is not 3, so repeat.", say: "If not, the algorithm checks the number of attempts: one is not three, so repeat." },
          { node: "input", edges: ["e-loop"], att: 1, ui: "retry", st: "Attempt 2: wrong", tone: "", text: "Input <b>is repeated</b>: the user tries a second wrong password.", say: "Input is repeated: the user tries a second wrong password." },
          { node: "inc", edges: ["e-inc"], att: 2, ui: "typing", st: "Attempt 2 of 3", tone: "", text: "The counter <b>increases by 1</b>: attempts becomes <b>2</b>.", say: "The counter increases by one, so attempts becomes two." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 2, ui: "wrong", st: "2 = 3? No → loop", tone: "", text: "Password wrong again. Is attempts = 3? No, so input is repeated.", say: "Password wrong again. Does attempts equal three? No, so input is repeated." },
          { node: "input", edges: ["e-loop"], att: 2, ui: "retry", st: "Attempt 3: wrong", tone: "", text: "Third try: the user enters a third wrong password.", say: "Third try: the user enters a third wrong password." },
          { node: "inc", edges: ["e-inc"], att: 3, ui: "typing", st: "Attempt 3 of 3", tone: "bad", text: "The counter <b>increases by 1</b>: attempts becomes <b>3</b>.", say: "The counter increases by one, so attempts becomes three." },
          { node: "check3", edges: ["e-pw", "e-no"], att: 3, ui: "wrong", st: "3 = 3? Yes!", tone: "bad", text: "Password wrong. Check attempts: is <b>attempts = 3</b>? <b>Yes</b>.", say: "Password wrong. Check attempts: does attempts equal three? Yes." },
          { node: "locked", edges: ["e-lock"], att: 3, ui: "lock", st: "Locked for 15 minutes", tone: "bad", text: "After three wrong attempts, the account <b>is locked for 15 minutes</b>.", say: "After three wrong attempts, the account is locked for fifteen minutes." },
          { node: "end2", edges: ["e-lock", "e-end2"], att: 3, ui: "lock", st: "Ended (locked)", tone: "bad", text: "Input is repeated until the password is correct <b>or</b> there have been three attempts.", say: "Input is repeated until the password is correct or there have been three attempts." }
        );
      }
      return s;
    }

    var current = [], watchEl = null, uiEl = null;
    function show(i) {
      var st = current[i];
      var pips = "";
      for (var p = 0; p < 3; p++) pips += "<i class='" + (p < st.att ? "on" : "") + "'></i>";
      watchEl.innerHTML = "<span class='fc-pill'>attempts = <b>" + st.att + "</b> <span class='fc-pips' aria-hidden='true'>" + pips + "</span></span>" +
        "<span class='fc-pill" + (st.tone ? " " + st.tone : "") + "'>" + esc(st.st) + "</span>";
      if (uiEl) uiEl.innerHTML = "<div class='fp-bar'><i></i><i></i><i></i><span>student-portal.edu/login</span></div>" + portalScreen(st.ui, st.att);
      each(stage.querySelectorAll(".fn"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(stage.querySelectorAll(".fe"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }
    function choose(id, autoPlay) {
      scen = id;
      SCENARIOS.forEach(function (x) { tabBtns[x.id].setAttribute("aria-pressed", String(x.id === id)); });
      current = stepsFor(id);
      stage.innerHTML = "<div class='fc-watch'></div><div class='fc-portal-split'><div class='fc-portal-ui'></div>" + PORTAL_SVG + "</div>";
      watchEl = stage.querySelector(".fc-watch");
      uiEl = stage.querySelector(".fc-portal-ui");
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(current.length, show, 2200, function (i) { return current[i].say || current[i].text; });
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

    var pBtns = [], player = null, steps = [], curMarks = presets[0].marks.slice(), predictOn = false, predBox = h("div", "ps-pred");
    predBox.hidden = true;
    function buildSteps(marks) {
      var list = [
        { lines: [0], mark: "—", total: "—", count: "—", avg: "—", read: 0, hi: "",
          text: "<b>START:</b> this algorithm reads five marks and outputs their average.",
          say: "Start. This algorithm reads five marks and outputs their average." },
        { lines: [1], mark: "—", total: 0, count: "—", avg: "—", read: 0, hi: "total",
          text: "<b>SET total TO 0:</b> the variable <i>total</i> is set to 0.",
          say: "Set total to zero: the variable total is set to zero." },
        { lines: [2], mark: "—", total: 0, count: 0, avg: "—", read: 0, hi: "count",
          text: "<b>SET count TO 0:</b> the counter <i>count</i> is set to 0.",
          say: "Set count to zero: the counter count is set to zero." }
      ];
      var tot = 0;
      marks.forEach(function (m, idx) {
        var c = idx + 1, nextTot = tot + m;
        if (idx === 0) {
          list.push(
            { lines: [4], mark: m, total: tot, count: 0, avg: "—", read: 1, hi: "mark",
              text: "<b>Pass 1 — INPUT mark:</b> reads the first mark, <b>" + m + "</b>.",
              say: "Pass 1, input mark: reads the first mark, " + m + "." },
            { lines: [5], mark: m, total: nextTot, count: 0, avg: "—", read: 1, hi: "total",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>total ← total + mark:</b> total becomes 0 plus " + m + " = <b>" + nextTot + "</b>.",
              say: "Total becomes total plus mark: total becomes zero plus " + m + ", which is " + nextTot + "." },
            { lines: [6], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "count",
              text: "<b>count ← count + 1:</b> count increases by 1 to <b>1</b>.",
              say: "Count becomes count plus one: count increases by one to one." },
            { lines: [7], mark: m, total: nextTot, count: 1, avg: "—", read: 1, hi: "",
              text: "<b>UNTIL count = 5:</b> count is 1 (not 5 yet), so repeat the loop.",
              say: "Until count equals five: count is one, not five yet, so repeat the loop." }
          );
        } else if (c < 5) {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: c, avg: "—", read: c, hi: "total",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>Pass " + c + " of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>" + c + "</b> (not 5 → repeat).",
              say: "Pass " + c + " of 5: reads mark " + m + "; total becomes " + tot + " plus " + m + ", which is " + nextTot + "; count becomes " + c + ", not five yet, so repeat." }
          );
        } else {
          list.push(
            { lines: [4, 5, 6, 7], mark: m, total: nextTot, count: 5, avg: "—", read: 5, hi: "count",
              pred: { label: "total", prev: tot, add: m, ans: nextTot },
              text: "<b>Pass 5 of 5:</b> reads mark <b>" + m + "</b>; total becomes " + tot + " + " + m + " = <b>" + nextTot + "</b>; count becomes <b>5</b> → <i>UNTIL count = 5</i> ends the loop.",
              say: "Pass 5 of 5: reads mark " + m + "; total becomes " + tot + " plus " + m + ", which is " + nextTot + "; count becomes five, so until count equals five ends the loop." }
          );
        }
        tot = nextTot;
      });
      var avg = Math.round((tot / 5) * 100) / 100;
      list.push(
        { lines: [8], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "avg",
          pred: { label: "average", div: tot, ans: avg },
          text: "<b>average ← total / 5:</b> average becomes " + tot + " divided by 5 = <b>" + avg + "</b>.",
          say: "Average becomes total divided by five: average becomes " + tot + " divided by five, which is " + avg + "." },
        { lines: [9], mark: marks[4], total: tot, count: 5, avg: avg, read: 5, hi: "out",
          text: "<b>OUTPUT average:</b> displays <b>" + avg + "</b>. The algorithm reads five marks and outputs their average.",
          say: "Output average: displays " + avg + ". The algorithm reads five marks and outputs their average." }
      );
      return list;
    }

    codeEl.innerHTML = PS_LINES.map(function (ln, i) {
      return "<div class='ps-ln' data-ln='" + i + "'><span class='ps-num'>" + (i + 1) + "</span><code>" + ln + "</code></div>";
    }).join("");

    /* live editable 5-mark inputs + visual bar chart + variable watch */
    var qWrap = h("div", "ps-q"), barsWrap = h("div", "ps-bars"), varsWrap = h("div", "ps-vars"), outWrap = h("div", "ps-out");
    add(side, qWrap, barsWrap, varsWrap, outWrap);

    function renderInputs(st) {
      var inputs = qWrap.querySelectorAll("input.ps-in");
      if (inputs.length !== 5) {
        qWrap.innerHTML = "<small>5 marks (tap any mark to edit)</small><div class='ps-inrow'>" +
          curMarks.map(function (m, idx) {
            return "<input class='ps-in' type='number' min='0' max='100' value='" + m + "' aria-label='Mark " + (idx + 1) + "'>";
          }).join("") + "</div>";
        each(qWrap.querySelectorAll("input.ps-in"), function (inp, idx) {
          inp.addEventListener("change", function () {
            var v = Math.max(0, Math.min(100, Math.round(+inp.value || 0)));
            inp.value = String(v);
            curMarks[idx] = v;
            pBtns.forEach(function (bt) { bt.setAttribute("aria-pressed", "false"); });
            runMarks(curMarks, false);
          });
        });
        inputs = qWrap.querySelectorAll("input.ps-in");
      }
      each(inputs, function (inp, idx) {
        if (document.activeElement !== inp) inp.value = String(curMarks[idx]);
        inp.classList.toggle("done", idx < st.read);
        inp.classList.toggle("now", idx === st.read - 1 && (st.hi === "mark" || st.lines.length > 1));
      });
    }

    function show(i) {
      var st = steps[i];
      each(codeEl.querySelectorAll(".ps-ln"), function (el) { el.classList.toggle("now", st.lines.indexOf(+el.dataset.ln) !== -1); });
      renderInputs(st);
      var needPred = predictOn && st.pred && !st._solved;
      var showAvg = st.avg !== "—" && !(needPred && st.pred.label === "average");
      var avgPct = showAvg ? Math.max(4, Math.min(96, st.avg)) : 0;
      barsWrap.innerHTML =
        "<div class='ps-bars-area'>" +
          curMarks.map(function (m, idx) {
            var on = idx < st.read;
            var ht = on ? Math.max(6, Math.min(100, m)) : 6;
            return "<div class='ps-bar-track'><i class='ps-bar-fill" + (on ? " on" : "") + (idx === st.read - 1 ? " now" : "") + "' style='height:" + ht + "%'></i></div>";
          }).join("") +
          (showAvg ? "<div class='ps-avg-ln' style='bottom:" + avgPct + "%'><em>avg " + st.avg + "</em></div>" : "") +
        "</div><div class='ps-bars-lbls'>" +
          curMarks.map(function (m, idx) { return "<span>" + (idx < st.read ? m : "·") + "</span>"; }).join("") +
        "</div>";

      var cell = function (k, name, val) {
        return "<div class='ps-v" + (st.hi === k ? " hit" : "") + "'><span>" + name + "</span><b>" + val + "</b></div>";
      };
      var dispTotal = needPred && st.pred.label === "total" ? "?" : st.total;
      var dispAvg = needPred && st.pred.label === "average" ? "?" : st.avg;
      varsWrap.innerHTML = cell("mark", "mark", st.mark) + cell("total", "total", dispTotal) + cell("count", "count", st.count) + cell("avg", "average", dispAvg);
      outWrap.className = "ps-out" + (st.hi === "out" ? " on" : "");
      outWrap.innerHTML = "<span>Output</span><b>" + (st.hi === "out" ? st.avg : "—") + "</b>";
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + (needPred ? "<b>Predict the value!</b> Choose the right result above to unlock this step." : st.text) + "</span>";
      if (st.say && !needPred) say.dataset.say = st.say; else delete say.dataset.say;

      if (needPred) {
        if (player) player.stop();
        var pr = st.pred, ans = pr.ans;
        var choices = [ans, ans + (pr.label === "average" ? 4 : 10), Math.max(0, ans - (pr.label === "average" ? 5 : 15))];
        choices = choices.filter(function (v, idx, a) { return a.indexOf(v) === idx; });
        while (choices.length < 3) choices.push(ans + choices.length * 7);
        choices = shuffle(choices);
        var qTxt = pr.label === "average"
          ? "<b>average ← " + pr.div + " / 5</b> — what is <i>average</i>?"
          : "<b>total ← " + pr.prev + " + " + pr.add + "</b> — what is the new <i>total</i>?";
        predBox.innerHTML = "<span class='ps-pq'>" + qTxt + "</span><div class='ps-popts'>" +
          choices.map(function (v) { return "<button type='button' class='fc-pchip' data-val='" + v + "'>" + v + "</button>"; }).join("") + "</div>";
        predBox.hidden = false;
        each(predBox.querySelectorAll("button"), function (bt) {
          bt.addEventListener("click", function () {
            var ok = Number(bt.dataset.val) === ans;
            if (ok) {
              st._solved = true;
              if (typeof hitStreak === "function") hitStreak(true);
              if (window.ForlabXP) window.ForlabXP.earn("pred:" + XC + ":" + i, 15, "Predicted right");
              predBox.hidden = true;
              show(i);
            } else {
              bt.disabled = true;
              bt.classList.add("nope");
              if (typeof hitStreak === "function") hitStreak(false);
            }
          });
        });
      } else {
        predBox.hidden = true;
      }
    }

    function runMarks(marks, autoPlay) {
      curMarks = marks.slice();
      steps = buildSteps(curMarks);
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(steps.length, show, 1850, function (i) { return steps[i].say || steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }

    function loadPreset(idx, autoPlay) {
      pBtns.forEach(function (bt, j) { bt.setAttribute("aria-pressed", String(j === idx)); });
      runMarks(presets[idx].marks, autoPlay);
    }

    top.appendChild(h("span", "ps-plbl", "Sample 5 marks:"));
    presets.forEach(function (pr, i) {
      var bt = button("fc-pchip", pr.label);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { loadPreset(i, true); });
      pBtns.push(bt); add(top, bt);
    });
    var rnd = button("fc-pchip ps-rnd", ico("dice") + " Random");
    rnd.addEventListener("click", function () {
      pBtns.forEach(function (bt) { bt.setAttribute("aria-pressed", "false"); });
      var arr = [];
      for (var k = 0; k < 5; k++) arr.push(45 + Math.floor(Math.random() * 11) * 5);
      runMarks(arr, true);
    });
    var predBtn = button("fc-pchip ps-pred-tog", ico("bulb") + " Predict mode");
    predBtn.setAttribute("aria-pressed", "false");
    predBtn.addEventListener("click", function () {
      predictOn = !predictOn;
      predBtn.setAttribute("aria-pressed", String(predictOn));
      steps.forEach(function (s) { s._solved = false; });
      if (player) player.stop();
      predBox.hidden = true;
      runMarks(curMarks, false);
    });
    add(top, rnd, predBtn);

    add(grid, codeEl, side);
    add(w, top, grid, predBox, say, ctl);
    loadPreset(0, false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

  /* ---- 4. Worked Flowchart + Synchronized Pseudocode + Live Trace Table Lab (5.2) */
  function tlTerm(id, x, y, w, h, txt) {
    return "<g class='fn tl-n' data-node='" + id + "'><rect class='fn-box fn-term' x='" + (x - w / 2) + "' y='" + (y - h / 2) + "' width='" + w + "' height='" + h + "' rx='" + (h / 2) + "'/><text class='fn-t fn-t-inv' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlIO(id, x, y, w, h, txt) {
    var x1 = x - w / 2, y1 = y - h / 2, sk = 12;
    var pts = (x1 + sk) + "," + y1 + " " + (x1 + w) + "," + y1 + " " + (x1 + w - sk) + "," + (y1 + h) + " " + x1 + "," + (y1 + h);
    return "<g class='fn tl-n' data-node='" + id + "'><polygon class='fn-box fn-io' points='" + pts + "'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlProc(id, x, y, w, h, txt) {
    return "<g class='fn tl-n' data-node='" + id + "'><rect class='fn-box fn-proc' x='" + (x - w / 2) + "' y='" + (y - h / 2) + "' width='" + w + "' height='" + h + "' rx='2'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  function tlDec(id, x, y, w, h, txt) {
    var pts = x + "," + (y - h / 2) + " " + (x + w / 2) + "," + y + " " + x + "," + (y + h / 2) + " " + (x - w / 2) + "," + y;
    return "<g class='fn tl-n' data-node='" + id + "'><polygon class='fn-box fn-dec' points='" + pts + "'/><text class='fn-t' x='" + x + "' y='" + (y + 4) + "'>" + esc(txt) + "</text></g>";
  }
  var tlSvgSeq = 0;
  function tlEdge(id, d, lbl, lx, ly, cls) {
    return "<path class='fe tl-e" + (cls ? " " + cls : "") + "' data-edge='" + id + "' d='" + d + "' marker-end='url(#__TL_ARR__)'/>" +
      (lbl ? "<text class='tl-elbl" + (cls ? " " + cls : "") + "' x='" + lx + "' y='" + ly + "'>" + esc(lbl) + "</text>" : "");
  }
  function tlSvg(w, h, body) {
    var mid = "tl-arr-" + (++tlSvgSeq);
    return "<svg class='tl-svg' viewBox='0 0 " + w + " " + h + "' role='img' aria-label='Algorithm flowchart'>" +
      "<defs><marker id='" + mid + "' viewBox='0 0 10 10' refX='8' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'><path d='M1 1.5 L8.5 5 L1 8.5 Z' fill='currentColor'/></marker></defs>" +
      body.replace(/__TL_ARR__/g, mid) + "</svg>";
  }
  function tlKw(line) {
    return esc(line).replace(/\b(START|END WHILE|END IF|END FOR|END|INPUT|SET|PRINT|OUTPUT|WHILE|DO|IF|THEN|ELSE|REPEAT|UNTIL|FOR|TO)\b/g, "<em class='ps-kw'>$1</em>");
  }
  function tlRound(v) { return Math.round(v * 100) / 100; }

  var TL_PROBS = {
    circle: {
      name: "1. Area of a circle",
      tag: "SEQUENCE",
      cols: ["r (input)", "AREA = 3.14 × r × r", "PRINT AREA"],
      code: ["START", "INPUT r", "AREA = 3.14 * r * r", "PRINT AREA", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 134, 34, "READ r") +
        tlProc("n2", 120, 138, 178, 36, "AREA = 3.14 × r × r") + tlIO("n3", 120, 197, 146, 34, "PRINT AREA") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "r = 5", val: 5 },
        { label: "r = 1", val: 1 },
        { label: "r = 10", val: 10 }
      ],
      steps: function (r) {
        var area = tlRound(3.14 * r * r);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Every step runs once, in order — this is a <b>sequence</b>.", say: "Start. Every step runs once, in order. This is a sequence." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(r), "—", "—"]], out: "—", text: "<b>INPUT r:</b> The user enters the radius <b>r = " + r + "</b>.", say: "Input r. The user enters the radius: r is " + r + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(r), "3.14 × " + r + " × " + r + " = " + area, "—"]], out: "—", text: "<b>AREA = 3.14 × r × r:</b> The area is calculated: 3.14 × " + r + " × " + r + " = <b>" + area + "</b>.", say: "Area equals 3.14 times r times r. So the area is 3.14 times " + r + " times " + r + ", which is " + area + "." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(r), "3.14 × " + r + " × " + r, String(area)]], out: String(area), text: "<b>PRINT AREA:</b> The result <b>" + area + "</b> is printed.", say: "Print area. The result, " + area + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(r), "3.14 × " + r + " × " + r, String(area)]], out: String(area), text: "<b>END:</b> <i>Say:</i> The algorithm reads the radius, calculates the area of the circle and prints it.", say: "End. You can say: the algorithm reads the radius, calculates the area of the circle and prints it." }
        ];
      }
    },
    temp: {
      name: "2. Fahrenheit → Celsius",
      tag: "SEQUENCE",
      cols: ["F (input)", "C = 5/9 × (F − 32)", "PRINT C"],
      code: ["START", "INPUT F", "C = 5 / 9 * (F - 32)", "PRINT C", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 134, 34, "READ F") +
        tlProc("n2", 120, 138, 178, 36, "C = 5/9 × (F − 32)") + tlIO("n3", 120, 197, 138, 34, "PRINT C") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "212 °F (boils)", val: 212 },
        { label: "98.6 °F (body)", val: 98.6 },
        { label: "32 °F (freezes)", val: 32 },
        { label: "−40 °F (same)", val: -40 }
      ],
      steps: function (f) {
        var c = tlRound((5 / 9) * (f - 32));
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> A three-step sequence converts Fahrenheit (F) into Celsius (C).", say: "Start. This three-step sequence converts Fahrenheit, F, into Celsius, C." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(f), "—", "—"]], out: "—", text: "<b>INPUT F:</b> The user enters a temperature in Fahrenheit: <b>" + f + " °F</b>.", say: "Input F. The user enters a temperature in Fahrenheit: " + f + " degrees." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(f), "5/9 × (" + f + " − 32) = " + c, "—"]], out: "—", text: "<b>C = 5/9 × (F − 32):</b> 32 is subtracted from " + f + ", and the result is multiplied by 5/9 to get <b>" + c + " °C</b>.", say: "C equals five ninths times F minus 32. So 32 is subtracted from " + f + ", and the result is multiplied by five ninths. That gives " + c + " degrees Celsius." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(f), "5/9 × (" + f + " − 32)", String(c)]], out: c + " °C", text: "<b>PRINT C:</b> The temperature in Celsius (<b>" + c + "</b>) is printed.", say: "Print C. The temperature in Celsius, " + c + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(f), "5/9 × (" + f + " − 32)", String(c)]], out: c + " °C", text: "<b>END:</b> <i>Say:</i> The algorithm converts a temperature from Fahrenheit to Celsius.", say: "End. You can say: the algorithm converts a temperature from Fahrenheit to Celsius." }
        ];
      }
    },
    sum: {
      name: "3. Sum of two numbers",
      tag: "SEQUENCE",
      cols: ["A", "B", "C = A + B", "PRINT C"],
      code: ["START", "INPUT A, B", "C = A + B", "PRINT C", "END"],
      svg: tlSvg(240, 290,
        tlEdge("e1", "M120 40 V62") + tlEdge("e2", "M120 96 V120") + tlEdge("e3", "M120 156 V180") + tlEdge("e4", "M120 214 V238") +
        tlTerm("n0", 120, 24, 92, 30, "START") + tlIO("n1", 120, 79, 140, 34, "READ A, B") +
        tlProc("n2", 120, 138, 152, 36, "C = A + B") + tlIO("n3", 120, 197, 138, 34, "PRINT C") +
        tlTerm("n4", 120, 254, 92, 30, "END")
      ),
      presets: [
        { label: "7 and 5", val: [7, 5] },
        { label: "−3 and 10", val: [-3, 10] },
        { label: "2.5 and 4.5", val: [2.5, 4.5] }
      ],
      steps: function (pair) {
        var a = pair[0], bVal = pair[1], c = tlRound(a + bVal);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Test with positive, negative and decimal values.", say: "Start. Test it with positive, negative and decimal values." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(a), String(bVal), "—", "—"]], out: "—", text: "<b>INPUT A, B:</b> The user enters two numbers: A = <b>" + a + "</b> and B = <b>" + bVal + "</b>.", say: "Input ay and bee. The user enters two numbers: ay is " + a + ", and bee is " + bVal + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(a), String(bVal), a + " + " + bVal + " = " + c, "—"]], out: "—", text: "<b>C = A + B:</b> Their sum (<b>" + c + "</b>) is stored in C.", say: "C equals ay plus bee. Their sum, " + c + ", is stored in C." },
          { node: "n3", edges: ["e3"], ln: [3], rows: [[String(a), String(bVal), a + " + " + bVal, String(c)]], out: String(c), text: "<b>PRINT C:</b> C (<b>" + c + "</b>) is printed.", say: "Print C. C, which is " + c + ", is printed." },
          { node: "n4", edges: ["e4"], ln: [4], rows: [[String(a), String(bVal), a + " + " + bVal, String(c)]], out: String(c), text: "<b>END:</b> <i>Say:</i> The algorithm reads two numbers, adds them and prints their sum.", say: "End. You can say: the algorithm reads two numbers, adds them and prints their sum." }
        ];
      }
    },
    greater: {
      name: "4. Greater of two numbers",
      tag: "SELECTION (DECISION)",
      cols: ["A", "B", "A > B ?", "Output"],
      code: ["START", "INPUT A, B", "IF A > B THEN", "  PRINT A", "ELSE", "  PRINT B", "END IF", "END"],
      svg: tlSvg(268, 302,
        tlEdge("e1", "M134 38 V58") + tlEdge("e2", "M134 90 V112") +
        tlEdge("et", "M84 140 H58 V176", "True", 62, 132, "yes") +
        tlEdge("ef", "M184 140 H210 V176", "False", 204, 132, "no") +
        tlEdge("et2", "M58 210 V248 H88") + tlEdge("ef2", "M210 210 V248 H180") +
        tlTerm("n0", 134, 22, 88, 28, "START") + tlIO("n1", 134, 74, 136, 32, "READ A, B") +
        tlDec("n2", 134, 140, 102, 54, "A > B ?") +
        tlIO("nA", 58, 193, 98, 32, "PRINT A") + tlIO("nB", 210, 193, 98, 32, "PRINT B") +
        tlTerm("n4", 134, 248, 88, 28, "END")
      ),
      presets: [
        { label: "A = 8, B = 3 (True)", val: [8, 3] },
        { label: "A = 2, B = 9 (False)", val: [2, 9] },
        { label: "A = 4, B = 4 (Equal!)", val: [4, 4] }
      ],
      steps: function (pair) {
        var a = pair[0], bVal = pair[1], gt = a > bVal;
        var outStr = gt ? ("A = " + a) : ("B = " + bVal);
        return [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> A decision diamond splits execution into two branches — only <b>one</b> branch runs.", say: "Start. A decision diamond splits the algorithm into two branches, and only one branch runs." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [[String(a), String(bVal), "—", "—"]], out: "—", text: "<b>INPUT A, B:</b> Reads A = <b>" + a + "</b> and B = <b>" + bVal + "</b>.", say: "Input ay and bee. It reads ay, which is " + a + ", and bee, which is " + bVal + "." },
          { node: "n2", edges: ["e2"], ln: [2], rows: [[String(a), String(bVal), gt ? "True" : "False", "—"]], out: "—", text: "<b>IF A &gt; B THEN:</b> Is " + a + " &gt; " + bVal + "? <b>" + (gt ? "True" : "False") + "</b>" + (a === bVal ? " (boundary case: they are equal, so the False branch runs!)." : "."), say: "If ay is greater than bee. Is " + a + " greater than " + bVal + "? " + (gt ? "Yes, that is true." : "No, that is false.") + (a === bVal ? " This is the boundary case: they are equal, so the false branch runs." : "") },
          gt
            ? { node: "nA", edges: ["et"], ln: [3], rows: [[String(a), String(bVal), "True", outStr]], out: outStr, text: "<b>PRINT A:</b> Because A &gt; B is True, A (<b>" + a + "</b>) is printed and the ELSE branch is skipped.", say: "Print ay. Because ay is greater than bee, ay, which is " + a + ", is printed, and the else branch is skipped." }
            : { node: "nB", edges: ["ef"], ln: [4, 5], rows: [[String(a), String(bVal), "False", outStr]], out: outStr, text: "<b>ELSE → PRINT B:</b> Because A &gt; B is False, B (<b>" + bVal + "</b>) is printed.", say: "Else, print bee. Because ay is not greater than bee, bee, which is " + bVal + ", is printed." },
          { node: "n4", edges: [gt ? "et2" : "ef2"], ln: [6, 7], rows: [[String(a), String(bVal), gt ? "True" : "False", outStr]], out: outStr, text: "<b>END:</b> Both branches meet again at END. <i>Say:</i> If A is greater than B, the algorithm prints A; otherwise, it prints B.", say: "End. Both branches meet again at the end. You can say: if ay is greater than bee, the algorithm prints ay; otherwise, it prints bee." }
        ];
      }
    },
    evens: {
      name: "5. Even numbers (9–100)",
      tag: "ITERATION (LOOP)",
      cols: ["Pass", "WRITE I", "I = I + 2", "I <= 98 ?"],
      code: ["START", "SET I = 10", "WHILE I <= 98 DO", "  PRINT I", "  I = I + 2", "END WHILE", "END"],
      svg: tlSvg(260, 326,
        tlEdge("e1", "M112 36 V54") + tlEdge("e2", "M112 86 V112") + tlEdge("e3", "M112 146 V168") + tlEdge("e4", "M112 200 V218") +
        tlEdge("eloop", "M166 246 H226 V99 H115", "Yes", 198, 238, "yes") +
        tlEdge("eend", "M112 274 V290", "No", 126, 286, "no") +
        tlTerm("n0", 112, 22, 86, 28, "START") + tlProc("n1", 112, 70, 114, 30, "I = 10") +
        tlIO("n2", 112, 129, 126, 32, "WRITE I") + tlProc("n3", 112, 184, 126, 30, "I = I + 2") +
        tlDec("n4", 112, 246, 108, 54, "I <= 98 ?") + tlTerm("n5", 112, 304, 86, 28, "END")
      ),
      presets: [
        { label: "10..98 (Slide 13 · 45 passes)", val: 98 },
        { label: "10..16 (Short trace · 4 passes)", val: 16 }
      ],
      steps: function (limit) {
        var rows = [], st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> We want every even number strictly between 9 and 100 (10, 12, 14 … 98).", say: "Start. We want every even number between 9 and 100: 10, 12, 14, and so on, up to 98." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [], out: "—", text: "<b>SET I = 10:</b> I starts at <b>10</b>, the first even number after 9.", say: "Set I to 10. I starts at 10, the first even number after 9." }
        ];
        var seq = limit === 98 ? [10, 12, 14, -1, 96, 98] : [10, 12, 14, 16];
        var passMap = { 10: 1, 12: 2, 14: 3, 16: 4, 96: 44, 98: 45 };
        seq.forEach(function (v) {
          if (v === -1) {
            rows = rows.concat([["…", "…", "…", "…"]]);
            st.push({ node: "n2", edges: ["eloop"], ln: [2, 3, 4], rows: rows.slice(), out: "10, 12, 14 …", text: "<b>Passes 4–43:</b> The loop keeps printing I and increasing I by 2 each pass.", say: "Passes 4 to 43. The loop keeps printing I, and adding 2 to I on each pass." });
            return;
          }
          var nxt = v + 2, keep = nxt <= limit, pNum = passMap[v];
          rows = rows.concat([[String(pNum), String(v), String(nxt), keep ? "Yes (repeat)" : "No (stop)"]]);
          st.push({
            node: keep ? "n4" : "n4", edges: pNum === 1 ? ["e2", "e3", "e4"] : ["eloop", "e3", "e4"],
            ln: [2, 3, 4], rows: rows.slice(), out: limit === 98 ? "10..98 (45 nums)" : "10, 12, 14, 16",
            text: "<b>Pass " + pNum + ":</b> Prints <b>" + v + "</b>, then I = I + 2 becomes <b>" + nxt + "</b>. Is " + nxt + " ≤ " + limit + "? <b>" + (keep ? "Yes — loop back!" : "No — stop!") + "</b>", say: "Pass " + pNum + ". It prints " + v + ", then adds 2 to I, so I becomes " + nxt + ". Is " + nxt + " less than or equal to " + limit + "? " + (keep ? "Yes, so loop back." : "No, so stop.")
          });
        });
        st.push({ node: "n5", edges: ["eend"], ln: [5, 6], rows: rows.slice(), out: limit === 98 ? "45 even numbers" : "10, 12, 14, 16", text: "<b>END:</b> When I becomes " + (limit + 2) + ", the loop stops. Count = (" + limit + " − 10) ÷ 2 + 1 = <b>" + ((limit - 10) / 2 + 1) + "</b> numbers.", say: "End. When I becomes " + (limit + 2) + ", the loop stops. To count them: " + limit + " minus 10, divided by 2, plus 1, gives " + ((limit - 10) / 2 + 1) + " numbers." });
        return st;
      }
    },
    odds: {
      name: "6. Odd numbers < n, sum & count",
      tag: "ITERATION + COUNTER + TOTAL",
      cols: ["I", "I < n ?", "PRINT I", "S", "W", "I = I + 2"],
      code: ["START", "INPUT n", "SET S = 0", "SET W = 0", "SET I = 1", "WHILE I < n DO", "  PRINT I", "  S = S + I", "  W = W + 1", "  I = I + 2", "END WHILE", "PRINT S", "PRINT W", "END"],
      svg: tlSvg(286, 384,
        tlEdge("e1", "M112 31 V49") + tlEdge("e2", "M112 77 V94") + tlEdge("e3", "M112 122 V142") +
        tlEdge("ey", "M112 192 V209", "Yes", 128, 204, "yes") +
        tlEdge("en", "M164 167 H224 V217", "No", 196, 160, "no") +
        tlEdge("e4", "M112 237 V251") + tlEdge("e5", "M112 277 V291") + tlEdge("e6", "M112 317 V331") +
        tlEdge("eloop", "M50 344 H16 V132 H109") +
        tlEdge("eout", "M224 247 V271") +
        tlTerm("n0", 112, 18, 82, 26, "START") + tlIO("n1", 112, 63, 118, 28, "READ n") +
        tlProc("n2", 112, 108, 138, 28, "S = 0, W = 0, I = 1") +
        tlDec("n3", 112, 167, 104, 50, "I < n ?") +
        tlIO("n4", 112, 223, 118, 28, "WRITE I") +
        tlProc("n5", 112, 264, 124, 26, "S = S + I") +
        tlProc("n5b", 112, 304, 124, 26, "W = W + 1") +
        tlProc("n6", 112, 344, 124, 26, "I = I + 2") +
        tlIO("n7", 224, 232, 110, 30, "WRITE S, W") + tlTerm("n8", 224, 284, 82, 26, "END")
      ),
      presets: [
        { label: "n = 10 (Slide 15)", val: 10 },
        { label: "n = 9 (boundary)", val: 9 },
        { label: "n = 6", val: 6 }
      ],
      steps: function (n) {
        var rows = [], s = 0, wCount = 0, iVal = 1, printed = [];
        var st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Prints odd numbers below n, their running total <b>S</b> and their count <b>W</b>.", say: "Start. This prints the odd numbers below n, their running total, S, and how many there are, W." },
          { node: "n1", edges: ["e1"], ln: [1], rows: [], out: "—", text: "<b>INPUT n:</b> Reads <b>n = " + n + "</b>.", say: "Input n. It reads n, which is " + n + "." },
          { node: "n2", edges: ["e2"], ln: [2, 3, 4], rows: [], out: "—", text: "<b>Initialise:</b> SET S = 0, SET W = 0, SET I = 1. S and W must start at 0 so the total and count stay accurate.", say: "Initialise. Set S to 0, W to 0, and I to 1. S and W must start at 0, so the total and the count stay accurate." }
        ];
        while (iVal < n) {
          var nextS = s + iVal, nextW = wCount + 1, nextI = iVal + 2;
          printed.push(iVal);
          rows = rows.concat([[String(iVal), iVal + " < " + n + ": Yes", String(iVal), String(nextS), String(nextW), String(nextI)]]);
          st.push({
            node: "n5", edges: rows.length === 1 ? ["e3", "ey", "e4", "e5", "e6"] : ["eloop", "ey", "e4", "e5", "e6"],
            ln: [5, 6, 7, 8, 9], rows: rows.slice(), out: printed.join(", "),
            text: "<b>I = " + iVal + " (&lt; " + n + "):</b> Prints <b>" + iVal + "</b>, adds it to S (" + s + " + " + iVal + " = <b>" + nextS + "</b>), increments W to <b>" + nextW + "</b>, and advances I to <b>" + nextI + "</b>.", say: "I is " + iVal + ", which is less than " + n + ", so the loop runs. It prints " + iVal + " and adds it to S: " + s + " plus " + iVal + " is " + nextS + ". W goes up to " + nextW + ", and I moves on to " + nextI + "."
          });
          s = nextS; wCount = nextW; iVal = nextI;
        }
        rows = rows.concat([[String(iVal), iVal + " < " + n + ": No", "—", String(s), String(wCount), "stop"]]);
        st.push({
          node: "n3", edges: ["eloop"], ln: [5, 10], rows: rows.slice(), out: "S=" + s + ", W=" + wCount,
          text: "<b>Condition False:</b> I = " + iVal + ", and " + iVal + " &lt; " + n + " is <b>No</b> — exit the loop!", say: "Now I is " + iVal + ". Is " + iVal + " less than " + n + "? No, so the loop ends."
        });
        st.push({
          node: "n7", edges: ["en"], ln: [11, 12], rows: rows.slice(), out: "S = " + s + ", W = " + wCount,
          text: "<b>PRINT S, PRINT W:</b> Displays total <b>S = " + s + "</b> (= " + wCount + "²) and count <b>W = " + wCount + "</b>.", say: "Print S and W. The total, S, is " + s + ", which is " + wCount + " squared, and the count, W, is " + wCount + "."
        });
        st.push({
          node: "n8", edges: ["eout"], ln: [13], rows: rows.slice(), out: "S = " + s + ", W = " + wCount,
          text: "<b>END:</b> <i>Pattern:</i> The sum of the first " + wCount + " odd numbers is " + wCount + "² = <b>" + s + "</b>.", say: "End. Here is the pattern: the sum of the first " + wCount + " odd numbers is " + wCount + " squared, which is " + s + "."
        });
        return st;
      }
    },
    scores: {
      name: "7. Average of exam scores",
      tag: "ITERATION (COUNTED LOOP)",
      cols: ["S (input)", "Sum = Sum + S", "C = C + 1", "C = N ?"],
      code: ["START", "SET Sum = 0", "SET C = 0", "WHILE C < N DO", "  INPUT S", "  Sum = Sum + S", "  C = C + 1", "END WHILE", "Av = Sum / N", "PRINT Av", "END"],
      svg: tlSvg(286, 344,
        tlEdge("e1", "M108 32 V48") + tlEdge("e2", "M108 78 V100") + tlEdge("e3", "M108 130 V146") + tlEdge("e4", "M108 174 V190") + tlEdge("e5", "M108 218 V234") +
        tlEdge("eloop", "M54 260 H18 V89 H105", "No", 36, 252, "no") +
        tlEdge("eyes", "M162 260 H180", "Yes", 171, 252, "yes") +
        tlEdge("e6", "M228 274 V290") + tlEdge("e7", "M228 318 V332") +
        tlTerm("n0", 108, 18, 82, 26, "START") + tlProc("n1", 108, 63, 128, 28, "Sum = 0, C = 0") +
        tlIO("n2", 108, 115, 130, 28, "INPUT score S") + tlProc("n3", 108, 160, 132, 26, "Sum = Sum + S") +
        tlProc("n4", 108, 204, 114, 26, "C = C + 1") + tlDec("n5", 108, 260, 108, 50, "C = N ?") +
        tlProc("n6", 228, 260, 96, 28, "Av = Sum / N") + tlIO("n7", 228, 304, 96, 28, "PRINT Av") +
        tlTerm("n8", 228, 336, 70, 20, "END")
      ),
      presets: [
        { label: "70, 85, 90 (Slide 17 · N=3)", val: [70, 85, 90] },
        { label: "60, 80, 100 (N=3)", val: [60, 80, 100] },
        { label: "45, 80, 62, 30 (Task 6 · N=4)", val: [45, 80, 62, 30] }
      ],
      steps: function (arr) {
        var n = arr.length, rows = [], sum = 0;
        var st = [
          { node: "n0", edges: [], ln: [0], rows: [], out: "—", text: "<b>START:</b> Test small with <b>" + n + " scores</b> (same logic as 25 scores — just change N back to 25!).", say: "Start. Test it small, with " + n + " scores. The logic is the same as for 25 scores: just change N back to 25." },
          { node: "n1", edges: ["e1"], ln: [1, 2], rows: [], out: "—", text: "<b>SET Sum = 0, SET C = 0:</b> Initialise both the running total Sum and counter C to 0.", say: "Set Sum to 0 and C to 0. Both the running total, Sum, and the counter, C, start at 0." }
        ];
        arr.forEach(function (sc, idx) {
          var c = idx + 1, nextSum = sum + sc, done = c === n;
          rows = rows.concat([[String(sc), String(nextSum), String(c), done ? "Yes" : "No (repeat)"]]);
          st.push({
            node: "n5", edges: idx === 0 ? ["e2", "e3", "e4", "e5"] : ["eloop", "e3", "e4", "e5"],
            ln: [3, 4, 5, 6], rows: rows.slice(), out: "Sum = " + nextSum,
            text: "<b>Score " + c + " (" + sc + "):</b> Sum becomes " + sum + " + " + sc + " = <b>" + nextSum + "</b>; C becomes <b>" + c + "</b>. Is C = " + n + "? <b>" + (done ? "Yes — exit loop!" : "No — repeat!") + "</b>", say: "Score " + c + " is " + sc + ". Sum becomes " + sum + " plus " + sc + ", which is " + nextSum + ", and C becomes " + c + ". Is C equal to " + n + "? " + (done ? "Yes, so leave the loop." : "No, so repeat.")
          });
          sum = nextSum;
        });
        var av = tlRound(sum / n);
        rows = rows.concat([["", "Av = " + sum + " / " + n, "", "PRINT " + av]]);
        st.push({
          node: "n6", edges: ["eyes"], ln: [7, 8], rows: rows.slice(), out: String(av),
          text: "<b>Av = Sum / " + n + ":</b> Computes " + sum + " ÷ " + n + " = <b>" + av + "</b>.", say: "Av equals Sum divided by " + n + ". So " + sum + " divided by " + n + " is " + av + "."
        });
        st.push({
          node: "n7", edges: ["e6"], ln: [9, 10], rows: rows.slice(), out: String(av),
          text: "<b>PRINT Av → END:</b> Prints average <b>" + av + "</b>. <i>Say:</i> The algorithm reads the scores, adds them up and prints their average.", say: "Print Av, then end. It prints the average, " + av + ". You can say: the algorithm reads the scores, adds them up and prints their average."
        });
        return st;
      }
    }
  };

  B.tracelab = function (b) {
    var ids = (b.problems || ["circle", "temp", "sum"]).filter(function (id) { return TL_PROBS[id]; });
    var w = h("div", "fc-sim tl rv"), tabs = h("div", "fc-tabs"), pBar = h("div", "tl-presets");
    var grid = h("div", "tl-grid"), fcWrap = h("div", "tl-fc"), right = h("div", "tl-right");
    var codeWrap = h("div", "ps-code tl-code"), tblWrap = h("div", "tl-tbl-wrap");
    var say = h("p", "fc-say"), ctl = h("div", "fc-ctl");
    w.setAttribute("role", "group"); w.setAttribute("aria-label", "Worked flowchart and trace table lab");
    say.setAttribute("aria-live", "polite");

    var curId = ids[0], curPreset = 0, steps = [], player = null, tabBtns = {};
    ids.forEach(function (id) {
      var bt = button("fc-tab", TL_PROBS[id].name);
      bt.setAttribute("aria-pressed", "false");
      bt.addEventListener("click", function () { choose(id, 0, false); });
      tabBtns[id] = bt; add(tabs, bt);
    });

    function show(i) {
      var st = steps[i], P = TL_PROBS[curId];
      each(fcWrap.querySelectorAll(".tl-n"), function (el) { el.classList.toggle("now", el.dataset.node === st.node); });
      each(fcWrap.querySelectorAll(".tl-e"), function (el) { el.classList.toggle("now", st.edges.indexOf(el.dataset.edge) !== -1); });
      each(codeWrap.querySelectorAll(".ps-ln"), function (el) { el.classList.toggle("now", st.ln.indexOf(+el.dataset.ln) !== -1); });
      var head = "<tr>" + P.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
      var body = st.rows.length
        ? st.rows.map(function (r, ri) { return "<tr class='" + (ri === st.rows.length - 1 ? "now" : "") + "'>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("")
        : "<tr><td colspan='" + P.cols.length + "' class='tl-empty'>Step through to populate the trace table…</td></tr>";
      tblWrap.innerHTML = "<div class='tl-tbar'><span>Trace table</span><b class='tl-out-pill'>Output: " + esc(st.out) + "</b></div><table class='tl-tbl'><thead>" + head + "</thead><tbody>" + body + "</tbody></table>";
      say.innerHTML = "<span class='fc-n'>" + (i + 1) + "</span><span>" + st.text + "</span>";
      if (st.say) say.dataset.say = st.say; else delete say.dataset.say;
    }

    function choose(id, pi, autoPlay) {
      curId = id; curPreset = pi || 0;
      var P = TL_PROBS[id];
      ids.forEach(function (x) { if (tabBtns[x]) tabBtns[x].setAttribute("aria-pressed", String(x === id)); });
      pBar.innerHTML = "<span class='tl-tag'>" + esc(P.tag) + "</span><span class='tl-plbl'>Test data:</span>";
      P.presets.forEach(function (pr, idx) {
        var chip = button("fc-pchip", pr.label);
        chip.setAttribute("aria-pressed", String(idx === curPreset));
        chip.addEventListener("click", function () { choose(id, idx, true); });
        add(pBar, chip);
      });
      fcWrap.innerHTML = P.svg;
      codeWrap.innerHTML = P.code.map(function (ln, li) {
        return "<div class='ps-ln' data-ln='" + li + "'><span class='ps-num'>" + (li + 1) + "</span><code>" + tlKw(ln) + "</code></div>";
      }).join("");
      steps = P.steps(P.presets[curPreset].val);
      if (player) player.stop();
      ctl.innerHTML = "";
      player = stepper(steps.length, show, 2300, function (i) { return steps[i].say || steps[i].text; });
      add(ctl, player.rail, player.nav);
      player.go(0);
      if (autoPlay && !reduce) player.play(true);
    }

    add(right, codeWrap, tblWrap);
    add(grid, fcWrap, right);
    if (ids.length > 1) add(w, tabs);
    add(w, pBar, grid, say, ctl);
    choose(curId, 0, false);
    w.dataset.inview = "play";
    w._play = function () { if (!reduce && player) player.play("auto"); };
    return w;
  };

  /* ---- 5. Paired Flowchart + Pseudocode + Marginal Boxes Card (5.2 & 4.3) ---- */
  var FP_EXTRA = {
    scores25: {
      name: "Problem 7: the average of 25 exam scores",
      tag: "ITERATION (COUNTED LOOP)",
      code: ["START", "SET Sum = 0", "SET C = 0", "WHILE C < 25 DO", "    INPUT S", "    Sum = Sum + S", "    C = C + 1", "END WHILE", "Av = Sum / 25", "PRINT Av", "END"],
      svg: tlSvg(294, 358,
        tlEdge("e1", "M108 31 V49") + tlEdge("e2", "M108 77 V101") + tlEdge("e3", "M108 129 V147") +
        tlEdge("e4", "M108 173 V191") + tlEdge("e5", "M108 217 V235") +
        tlEdge("eloop", "M54 260 H16 V89 H105", "No", 34, 252, "no") +
        tlEdge("eyes", "M162 260 H181", "Yes", 171, 251, "yes") +
        tlEdge("e6", "M233 274 V290") + tlEdge("e7", "M233 318 V330") +
        tlTerm("n0", 108, 18, 82, 26, "START") + tlProc("n1", 108, 63, 128, 28, "Sum = 0, C = 0") +
        tlIO("n2", 108, 115, 134, 28, "INPUT score S") + tlProc("n3", 108, 160, 132, 26, "Sum = Sum + S") +
        tlProc("n4", 108, 204, 114, 26, "C = C + 1") + tlDec("n5", 108, 260, 108, 50, "C = 25 ?") +
        tlProc("n6", 233, 260, 102, 28, "Av = Sum / 25") + tlIO("n7", 233, 304, 102, 28, "PRINT Av") +
        tlTerm("n8", 233, 342, 76, 24, "END")
      )
    },
    avg5: {
      name: "Average of five marks",
      tag: "ITERATION (REPEAT … UNTIL)",
      code: ["START", "  SET total TO 0", "  SET count TO 0", "  REPEAT", "    INPUT mark", "    total ← total + mark", "    count ← count + 1", "  UNTIL count = 5", "  average ← total / 5", "  OUTPUT average", "END"],
      svg: tlSvg(312, 358,
        tlEdge("e1", "M114 31 V49") + tlEdge("e2", "M114 77 V101") + tlEdge("e3", "M114 129 V147") +
        tlEdge("e4", "M114 173 V191") + tlEdge("e5", "M114 217 V235") +
        tlEdge("eloop", "M57 260 H16 V89 H111", "No", 35, 252, "no") +
        tlEdge("eyes", "M171 260 H190", "Yes", 180, 251, "yes") +
        tlEdge("e6", "M246 274 V290") + tlEdge("e7", "M246 318 V330") +
        tlTerm("n0", 114, 18, 82, 26, "START") + tlProc("n1", 114, 63, 150, 28, "total ← 0, count ← 0") +
        tlIO("n2", 114, 115, 130, 28, "INPUT mark") + tlProc("n3", 114, 160, 148, 26, "total ← total + mark") +
        tlProc("n4", 114, 204, 138, 26, "count ← count + 1") + tlDec("n5", 114, 260, 114, 50, "count = 5 ?") +
        tlProc("n6", 246, 260, 110, 28, "avg ← total / 5") + tlIO("n7", 246, 304, 118, 28, "OUTPUT average") +
        tlTerm("n8", 246, 342, 76, 24, "END")
      )
    }
  };

  var FPC_ICO_HOW = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='10' cy='10' r='7.5'/><polygon points='13.2,6.8 11.4,11.4 6.8,13.2 8.6,8.6' fill='currentColor' stroke='none'/></svg>";
  var FPC_ICO_ENR = "<svg viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M10 2.5l1.9 4.6 4.9.5-3.7 3.2 1.1 4.8L10 13.1l-4.2 2.5 1.1-4.8-3.7-3.2 4.9-.5z'/></svg>";

  B.flowpair = function (b) {
    var src = (b.id && (FP_EXTRA[b.id] || TL_PROBS[b.id])) || null;
    var w = h("div", "fpc rv" + (b.onlyNotes ? " fpc-notes-only" : ""));
    w.setAttribute("role", "region");
    w.setAttribute("aria-label", b.title || (src && src.name) || "Flowchart and pseudocode");

    if (!b.onlyNotes && src) {
      var head = h("div", "fpc-head");
      var titleText = b.title || src.name;
      var tagText = b.tag || src.tag || "";
      head.innerHTML =
        "<div class='fpc-hleft'>" +
          "<span class='fpc-k'>Flowchart &amp; pseudocode</span>" +
          "<h4 class='fpc-title'>" + esc(titleText) + "</h4>" +
        "</div>" +
        (tagText ? "<span class='fpc-badge'>" + esc(tagText) + "</span>" : "");
      add(w, head);

      var body = h("div", "fpc-body");
      var fcPanel = h("div", "fpc-panel fpc-fc-panel");
      fcPanel.innerHTML = "<div class='fpc-pbar'><span class='fpc-plbl'>Flowchart</span><span class='fpc-pchip'>ISO 5807</span></div><div class='fpc-svg-box'>" + src.svg + "</div>";

      var codeLines = b.code || src.code || [];
      var codePanel = h("div", "fpc-panel fpc-code-panel");
      codePanel.innerHTML =
        "<div class='fpc-code-shell'>" +
          "<div class='fpc-code-bar'><span class='fpc-dots' aria-hidden='true'><i></i><i></i><i></i></span><span class='fpc-plbl'>Pseudocode</span><span class='fpc-clines'>" + codeLines.length + " lines</span></div>" +
          "<div class='ps-code fpc-code'>" +
            codeLines.map(function (ln, li) {
              return "<div class='ps-ln'><span class='ps-num'>" + (li + 1) + "</span><code>" + tlKw(ln) + "</code></div>";
            }).join("") +
          "</div>" +
        "</div>";

      add(body, fcPanel, codePanel);
      add(w, body);
    }

    var hasHow = Array.isArray(b.how) && b.how.length;
    var hasEnrich = Array.isArray(b.enrich) && b.enrich.length;
    if (hasHow || hasEnrich) {
      var notesGrid = h("div", "fpc-notes" + (hasHow && hasEnrich ? " two" : ""));
      if (hasHow) {
        var howBox = h("div", "fpc-note fpc-how");
        howBox.innerHTML =
          "<div class='fpc-nhead'>" +
            "<span class='fpc-nico'>" + FPC_ICO_HOW + "</span>" +
            "<div class='fpc-ntitle'><b>How it works</b><span>Step-by-step walkthrough</span></div>" +
            (b.onlyNotes && b.tag ? "<span class='fpc-nbadge'>" + esc(b.tag) + "</span>" : "") +
          "</div>" +
          "<ol class='fpc-list fpc-steps'>" + b.how.map(function (it, idx) {
            return "<li><span class='fpc-snum' aria-hidden='true'>" + (idx + 1) + "</span><span>" + notes(it) + "</span></li>";
          }).join("") + "</ol>" +
          (b.say ? "<div class='fpc-say'><span class='fpc-say-tag'>Say it</span><p><i>" + notes(b.say) + "</i></p></div>" : "");
        add(notesGrid, howBox);
      }
      if (hasEnrich) {
        var enrBox = h("div", "fpc-note fpc-enrich");
        enrBox.innerHTML =
          "<div class='fpc-nhead'>" +
            "<span class='fpc-nico'>" + FPC_ICO_ENR + "</span>" +
            "<div class='fpc-ntitle'><b>Enrich it</b><span>Edge cases, accuracy &amp; extensions</span></div>" +
          "</div>" +
          "<ul class='fpc-list fpc-sparks'>" + b.enrich.map(function (it) {
            return "<li><span class='fpc-spark' aria-hidden='true'>✦</span><span>" + notes(it) + "</span></li>";
          }).join("") + "</ul>";
        add(notesGrid, enrBox);
      }
      add(w, notesGrid);
    }

    return w;
  };


