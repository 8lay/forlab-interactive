  /* =========================================================================
     INTERACTIVE VISUAL ANIMATION LABS (reusable across all current & future lectures)
     1. B.conceptsim  — Live SVG signal-flow & architecture animator (Play / Step /
                        Scenario switch / clickable nodes with animated travelling packets).
     2. B.comparelab  — Live animated side-by-side comparator ("tradeoff" animated bars
                        & "transform" sliding syntax / grammar / morpheme visualizer).
     ========================================================================= */

  B.conceptsim = function (b) {
    var root = h("div", "vlab conceptsim rv");
    var scenarios = Array.isArray(b.scenarios) && b.scenarios.length ? b.scenarios : [{ label: b.title || "Trace", steps: b.steps || [] }];
    var nodes = Array.isArray(b.nodes) ? b.nodes : [];
    var scIdx = 0, stepIdx = 0, curAt = null, playing = false, timer = null, animId = null;

    var head = h("div", "vl-head");
    var titleBox = h("div", "vl-titles");
    if (b.kicker) add(titleBox, h("span", "vl-kicker", b.kicker));
    if (b.title) add(titleBox, h("h4", "vl-title", b.title));
    add(head, titleBox);

    var ctrl = h("div", "vl-ctrl");
    var prevBtn = button("vl-btn", "← Prev");
    var playBtn = button("vl-btn primary", "▶ Play");
    var stepBtn = button("vl-btn", "Next →");
    var resetBtn = button("vl-btn", "↺");
    resetBtn.setAttribute("aria-label", "Reset animation");
    add(ctrl, prevBtn, playBtn, stepBtn, resetBtn);
    add(head, ctrl);
    add(root, head);

    var tabs = null;
    if (scenarios.length > 1) {
      tabs = h("div", "vl-tabs");
      scenarios.forEach(function (sc, i) {
        var tb = button("vl-tab" + (i === 0 ? " on" : ""), sc.label);
        tb.addEventListener("click", function () {
          stopPlay();
          scIdx = i;
          stepIdx = 0;
          curAt = null;
          each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
          render(false);
        });
        add(tabs, tb);
      });
      add(root, tabs);
    }

    var stage = h("div", "vl-stage");
    var nCount = Math.max(2, nodes.length);
    var W = 760, H = 176, padX = 84;
    var xs = nodes.map(function (_, i) {
      return nCount === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (nCount - 1);
    });
    var cy = 82;
    var pktX = xs[0] || padX;

    var svgNS = "http://www.w3.org/2000/svg";
    var svgEl = document.createElementNS(svgNS, "svg");
    svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgEl.setAttribute("class", "vl-svg");
    svgEl.setAttribute("role", "img");
    svgEl.setAttribute("aria-label", b.title || "Interactive system flow");

    var wireGroup = document.createElementNS(svgNS, "g");
    var wires = [];
    for (var wi = 0; wi < nCount - 1; wi++) {
      var bgLine = document.createElementNS(svgNS, "line");
      bgLine.setAttribute("x1", xs[wi] + 54);
      bgLine.setAttribute("y1", cy);
      bgLine.setAttribute("x2", xs[wi + 1] - 54);
      bgLine.setAttribute("y2", cy);
      bgLine.setAttribute("class", "vl-wire-bg");
      wireGroup.appendChild(bgLine);

      var fgLine = document.createElementNS(svgNS, "line");
      fgLine.setAttribute("x1", xs[wi] + 54);
      fgLine.setAttribute("y1", cy);
      fgLine.setAttribute("x2", xs[wi + 1] - 54);
      fgLine.setAttribute("y2", cy);
      fgLine.setAttribute("class", "vl-wire-fg");
      wireGroup.appendChild(fgLine);
      wires.push(fgLine);
    }
    svgEl.appendChild(wireGroup);

    var packet = document.createElementNS(svgNS, "g");
    packet.setAttribute("class", "vl-packet");
    var pktGlow = document.createElementNS(svgNS, "circle");
    pktGlow.setAttribute("r", "14");
    pktGlow.setAttribute("class", "vl-pkt-glow");
    var pktDot = document.createElementNS(svgNS, "circle");
    pktDot.setAttribute("r", "6");
    pktDot.setAttribute("class", "vl-pkt-dot");
    packet.appendChild(pktGlow);
    packet.appendChild(pktDot);
    svgEl.appendChild(packet);

    var nodeEls = [];
    nodes.forEach(function (nd, i) {
      var g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", "vl-node");
      g.setAttribute("transform", "translate(" + xs[i].toFixed(1) + "," + cy + ")");
      g.style.cursor = "pointer";

      var rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", "-54");
      rect.setAttribute("y", "-36");
      rect.setAttribute("width", "108");
      rect.setAttribute("height", "72");
      rect.setAttribute("rx", "14");
      rect.setAttribute("class", "vl-nbox");

      var tag = document.createElementNS(svgNS, "text");
      tag.setAttribute("y", "-10");
      tag.setAttribute("text-anchor", "middle");
      tag.setAttribute("class", "vl-ntag");
      tag.textContent = nd.tag || ("0" + (i + 1));

      var lab = document.createElementNS(svgNS, "text");
      lab.setAttribute("y", "13");
      lab.setAttribute("text-anchor", "middle");
      lab.setAttribute("class", "vl-nlab");
      lab.textContent = nd.label || "";

      var sub = document.createElementNS(svgNS, "text");
      sub.setAttribute("y", "55");
      sub.setAttribute("text-anchor", "middle");
      sub.setAttribute("class", "vl-nsub");
      sub.textContent = nd.sub || "";

      g.appendChild(rect);
      g.appendChild(tag);
      g.appendChild(lab);
      g.appendChild(sub);
      g.addEventListener("click", function () {
        stopPlay();
        var steps = scenarios[scIdx].steps || [];
        var found = -1;
        for (var si = 0; si < steps.length; si++) {
          if (steps[si].at === i) { found = si; break; }
        }
        if (found !== -1) { stepIdx = found; render(true); }
      });
      svgEl.appendChild(g);
      nodeEls.push(g);
    });
    stage.appendChild(svgEl);
    add(root, stage);

    var read = h("div", "vl-read");
    read.setAttribute("aria-live", "polite");
    var readHead = h("div", "vl-read-head");
    var badge = h("span", "vl-step-pill", "Step 1");
    var stateTag = h("span", "vl-state", "");
    add(readHead, badge, stateTag);
    var desc = h("p", "vl-desc", "");
    add(read, readHead, desc);
    add(root, read);

    var dots = h("div", "vl-dots");
    add(root, dots);

    function setPacketX(x) {
      pktX = x;
      packet.setAttribute("transform", "translate(" + x.toFixed(1) + "," + cy + ")");
    }

    function animatePacketTo(targetX, shouldAnimate) {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      if (!shouldAnimate || reduce || Math.abs(targetX - pktX) < 0.5) {
        setPacketX(targetX);
        return;
      }
      var startX = pktX;
      var delta = targetX - startX;
      var dur = 480;
      var t0 = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var ease = 1 - Math.pow(1 - p, 3);
        setPacketX(startX + delta * ease);
        if (p < 1) {
          animId = requestAnimationFrame(tick);
        } else {
          animId = null;
          setPacketX(targetX);
        }
      }
      animId = requestAnimationFrame(tick);
    }

    function stopPlay() {
      playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      playBtn.textContent = "▶ Play";
    }

    function render(animate) {
      var sc = scenarios[scIdx];
      var steps = sc.steps || [];
      if (!steps.length) return;
      if (stepIdx >= steps.length) stepIdx = 0;
      if (stepIdx < 0) stepIdx = 0;
      var st = steps[stepIdx];
      var at = Math.max(0, Math.min(nCount - 1, Number(st.at) || 0));
      var from = (curAt !== null) ? curAt : at;
      var tone = st.tone || "ok";

      var isErr = tone === "bad";
      nodeEls.forEach(function (g, i) {
        g.classList.toggle("active", i === at);
        g.classList.toggle("done", i < at && !isErr);
        g.classList.toggle("err", i === at && isErr);
      });
      wires.forEach(function (line, i) {
        var activeWire = i < at && !(isErr && i === at - 1);
        line.classList.toggle("lit", activeWire);
        line.classList.toggle("err", isErr && i === Math.max(0, at - 1));
      });

      packet.classList.toggle("err", isErr);
      if (!animate || curAt === null) {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        setPacketX(xs[at]);
      } else {
        animatePacketTo(xs[at], from !== at);
      }
      curAt = at;

      prevBtn.disabled = stepIdx === 0;
      badge.textContent = "Step " + (stepIdx + 1) + " of " + steps.length;
      stateTag.textContent = st.badge || "";
      stateTag.className = "vl-state " + (isErr ? "err" : tone);
      desc.innerHTML = st.say || "";

      dots.innerHTML = "";
      steps.forEach(function (_, di) {
        var d = button("vl-dot" + (di === stepIdx ? " on" : di < stepIdx ? " past" : ""), "");
        d.setAttribute("aria-label", "Go to step " + (di + 1));
        d.addEventListener("click", function () { stopPlay(); stepIdx = di; render(true); });
        add(dots, d);
      });
    }

    function advance() {
      var steps = scenarios[scIdx].steps || [];
      if (!steps.length) return;
      stepIdx = (stepIdx + 1) % steps.length;
      if (stepIdx === 0) curAt = null;
      render(stepIdx !== 0);
      if (playing) {
        if (stepIdx === steps.length - 1) {
          timer = setTimeout(function () { stopPlay(); }, 1800);
        } else {
          timer = setTimeout(advance, 1950);
        }
      }
    }

    prevBtn.addEventListener("click", function () {
      stopPlay();
      if (stepIdx > 0) {
        stepIdx--;
        render(true);
      }
    });
    playBtn.addEventListener("click", function () {
      if (playing) { stopPlay(); return; }
      var steps = scenarios[scIdx].steps || [];
      if (stepIdx >= steps.length - 1) { stepIdx = 0; curAt = null; render(false); }
      playing = true;
      playBtn.textContent = "❚❚ Pause";
      timer = setTimeout(advance, 1250);
    });
    stepBtn.addEventListener("click", function () {
      stopPlay();
      var steps = scenarios[scIdx].steps || [];
      var nextIdx = (stepIdx + 1) % Math.max(1, steps.length);
      stepIdx = nextIdx;
      if (nextIdx === 0) { curAt = null; render(false); }
      else render(true);
    });
    resetBtn.addEventListener("click", function () {
      stopPlay();
      stepIdx = 0;
      curAt = null;
      render(false);
    });

    render(false);
    return root;
  };

  /* ---- Interactive Animated Comparator / Syntax Transformer (B.comparelab) ---- */
  B.comparelab = function (b) {
    var root = h("div", "vlab comparelab rv");
    var head = h("div", "vl-head");
    var titleBox = h("div", "vl-titles");
    if (b.kicker) add(titleBox, h("span", "vl-kicker", b.kicker));
    if (b.title) add(titleBox, h("h4", "vl-title", b.title));
    add(head, titleBox);
    add(root, head);

    if (b.mode === "transform") {
      var cases = Array.isArray(b.cases) ? b.cases : [];
      var cIdx = 0, flipped = false;
      var tabs = h("div", "vl-tabs");
      cases.forEach(function (cs, i) {
        var tb = button("vl-tab" + (i === 0 ? " on" : ""), cs.label);
        tb.addEventListener("click", function () {
          cIdx = i; flipped = false;
          each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
          drawTransform();
        });
        add(tabs, tb);
      });
      if (cases.length > 1) add(root, tabs);

      var stage = h("div", "cl-tstage");
      var modePill = h("span", "cl-mode-pill", "");
      var tokRow = h("div", "cl-tokens");
      var rule = h("p", "vl-desc cl-rule", "");
      var toggleBtn = button("vl-btn primary cl-flip", b.toggleLabel || "Transform ⇄");
      toggleBtn.addEventListener("click", function () { flipped = !flipped; drawTransform(); });
      add(stage, modePill, tokRow, rule, toggleBtn);
      add(root, stage);

      function drawTransform() {
        var cs = cases[cIdx];
        if (!cs) return;
        var state = flipped ? cs.after : cs.before;
        modePill.textContent = state.tag || (flipped ? "Transformed" : "Original");
        modePill.className = "cl-mode-pill " + (flipped ? "after" : "before");
        tokRow.innerHTML = "";
        (state.tokens || []).forEach(function (tk, ti) {
          var el = h("span", "cl-tok " + (tk.role || "plain"),
            "<b>" + tk.text + "</b>" + (tk.note ? "<small>" + tk.note + "</small>" : ""));
          el.style.animationDelay = (ti * 55) + "ms";
          add(tokRow, el);
        });
        rule.innerHTML = state.why || cs.why || "";
        toggleBtn.textContent = flipped ? (cs.backLabel || "← Show original") : (cs.goLabel || b.toggleLabel || "Transform ⇄");
      }
      drawTransform();
      return root;
    }

    /* Default mode: "tradeoff" animated metric comparison across selectable profiles/scenarios */
    var profiles = Array.isArray(b.profiles) ? b.profiles : [];
    var pIdx = 0;
    var tabs = h("div", "vl-tabs");
    profiles.forEach(function (pr, i) {
      var tb = button("vl-tab" + (i === 0 ? " on" : ""), pr.label);
      tb.addEventListener("click", function () {
        pIdx = i;
        each(tabs.children, function (x, xi) { x.classList.toggle("on", xi === i); });
        drawTradeoff();
      });
      add(tabs, tb);
    });
    if (profiles.length > 1) add(root, tabs);

    var brief = h("p", "cl-brief", "");
    var barsHost = h("div", "cl-bars");
    var verdict = h("div", "cl-verdict");
    add(root, brief, barsHost, verdict);

    function drawTradeoff() {
      var pr = profiles[pIdx];
      if (!pr) return;
      brief.innerHTML = pr.brief || "";
      barsHost.innerHTML = "";
      (pr.items || []).forEach(function (it, idx) {
        var row = h("div", "cl-row" + (it.win ? " win" : ""));
        var top = h("div", "cl-row-top",
          "<b>" + it.name + (it.win ? " <span class='cl-win-tag'>Best fit</span>" : "") + "</b><span>" + (it.val || "") + "</span>");
        var track = h("div", "cl-track");
        var fill = h("i", "cl-fill");
        fill.style.width = "0%";
        track.appendChild(fill);
        add(row, top, track);
        if (it.note) add(row, h("div", "cl-note", it.note));
        add(barsHost, row);
        setTimeout(function () { fill.style.width = Math.max(6, Math.min(100, Number(it.pct) || 50)) + "%"; }, 30 + idx * 70);
      });
      verdict.innerHTML = pr.verdict || "";
    }
    drawTradeoff();
    return root;
  };
