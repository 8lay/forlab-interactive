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
    var boxW = nCount <= 3 ? 176 : nCount === 4 ? 152 : nCount === 5 ? 130 : 124;
    var halfW = boxW / 2;
    var W = nCount <= 4 ? 760 : nCount === 5 ? 800 : Math.max(800, nCount * 160);
    var padX = Math.max(halfW + 14, nCount <= 4 ? 88 : 78);
    var xs = nodes.map(function (_, i) {
      return nCount === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (nCount - 1);
    });
    var stepX = nCount > 1 ? (W - padX * 2) / (nCount - 1) : W;
    var maxLabPx = boxW - 30;
    var hardBoxPx = boxW - 16;
    var cy = 55;
    var H = 148;
    var pktX = xs[0] || padX;

    function estTextW(str, charPx) {
      var w = 0;
      for (var ci = 0; ci < str.length; ci++) {
        var ch = str.charAt(ci);
        if (ch === " ") w += 0.42;
        else if ("iltfrjI1.,:;'|/!()[]".indexOf(ch) !== -1) w += 0.56;
        else if ("MWmw@&%#".indexOf(ch) !== -1) w += 1.28;
        else if (ch >= "A" && ch <= "Z") w += 1.1;
        else w += 0.94;
      }
      return w * charPx;
    }

    function wrapBalanced(text, maxPx, measureFn, maxLines) {
      var raw = String(text || "").trim().replace(/\s+/g, " ");
      if (!raw) return [""];
      if (measureFn(raw) <= maxPx) return [raw];
      var words = raw.split(" ");
      if (words.length === 1) return [raw];

      var best2 = null, bestMax = Infinity;
      for (var wi = 1; wi < words.length; wi++) {
        var a = words.slice(0, wi).join(" ");
        var b = words.slice(wi).join(" ");
        var m = Math.max(measureFn(a), measureFn(b));
        if (m < bestMax) { bestMax = m; best2 = [a, b]; }
      }
      if (best2 && (bestMax <= maxPx || (maxLines || 3) <= 2)) return best2;

      var lines = [], cur = words[0];
      for (var k = 1; k < words.length; k++) {
        var next = cur + " " + words[k];
        if (measureFn(next) <= maxPx) cur = next;
        else { lines.push(cur); cur = words[k]; }
      }
      lines.push(cur);
      return lines;
    }

    function maxSubPxFor(i) {
      var edgeMax = (i === 0 || i === nCount - 1) ? (padX * 2 - 12) : stepX - 12;
      return Math.max(88, Math.min(stepX - 12, edgeMax));
    }

    var svgNS = "http://www.w3.org/2000/svg";
    var svgEl = document.createElementNS(svgNS, "svg");
    svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgEl.setAttribute("class", "vl-svg");
    svgEl.setAttribute("role", "img");
    svgEl.setAttribute("aria-label", b.title || "Interactive system flow");

    var wireGroup = document.createElementNS(svgNS, "g");
    var bgWires = [];
    var wires = [];
    for (var wi = 0; wi < nCount - 1; wi++) {
      var bgLine = document.createElementNS(svgNS, "line");
      bgLine.setAttribute("x1", (xs[wi] + halfW).toFixed(1));
      bgLine.setAttribute("y1", cy);
      bgLine.setAttribute("x2", (xs[wi + 1] - halfW).toFixed(1));
      bgLine.setAttribute("y2", cy);
      bgLine.setAttribute("class", "vl-wire-bg");
      wireGroup.appendChild(bgLine);
      bgWires.push(bgLine);

      var fgLine = document.createElementNS(svgNS, "line");
      fgLine.setAttribute("x1", (xs[wi] + halfW).toFixed(1));
      fgLine.setAttribute("y1", cy);
      fgLine.setAttribute("x2", (xs[wi + 1] - halfW).toFixed(1));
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
    var nodeParts = [];
    nodes.forEach(function (nd, i) {
      var g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", "vl-node");
      g.setAttribute("transform", "translate(" + xs[i].toFixed(1) + "," + cy + ")");
      g.style.cursor = "pointer";

      var rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", String(-halfW));
      rect.setAttribute("y", "-37");
      rect.setAttribute("width", String(boxW));
      rect.setAttribute("height", "74");
      rect.setAttribute("rx", "14");
      rect.setAttribute("class", "vl-nbox");

      var tag = document.createElementNS(svgNS, "text");
      tag.setAttribute("y", "-11");
      tag.setAttribute("text-anchor", "middle");
      tag.setAttribute("class", "vl-ntag");
      tag.textContent = nd.tag || ("0" + (i + 1));

      var lab = document.createElementNS(svgNS, "text");
      lab.setAttribute("text-anchor", "middle");
      lab.setAttribute("class", "vl-nlab");

      var sub = document.createElementNS(svgNS, "text");
      sub.setAttribute("text-anchor", "middle");
      sub.setAttribute("class", "vl-nsub");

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
        if (found === -1) {
          for (var sj = 0; sj < steps.length; sj++) {
            if (steps[sj].from === i) { found = sj; break; }
          }
        }
        if (found !== -1) { stepIdx = found; render(true); }
      });
      svgEl.appendChild(g);
      nodeEls.push(g);
      nodeParts.push({ g: g, rect: rect, tag: tag, lab: lab, sub: sub, nd: nd });
    });

    function setLines(textEl, lines, ys) {
      textEl.textContent = "";
      textEl.style.fontSize = "";
      textEl.removeAttribute("textLength");
      textEl.removeAttribute("lengthAdjust");
      if (lines.length === 1) {
        textEl.setAttribute("y", String(ys[0]));
        textEl.textContent = lines[0];
        return;
      }
      textEl.removeAttribute("y");
      lines.forEach(function (ln, li) {
        var ts = document.createElementNS(svgNS, "tspan");
        ts.setAttribute("x", "0");
        ts.setAttribute("y", String(ys[li]));
        ts.textContent = ln;
        textEl.appendChild(ts);
      });
    }

    function applyLayout(labLinesArr, subLinesArr) {
      var maxLabLines = 1, maxSubLines = 1;
      labLinesArr.forEach(function (ls) { if (ls.length > maxLabLines) maxLabLines = ls.length; });
      subLinesArr.forEach(function (ls) { if (ls.length > maxSubLines) maxSubLines = ls.length; });

      var boxH = maxLabLines === 1 ? 74 : 88 + (maxLabLines - 2) * 16;
      var halfH = boxH / 2;
      cy = Math.round(halfH) + 18;
      var subY = Math.round(halfH) + 20;
      H = cy + subY + 14 + (maxSubLines - 1) * 14;
      svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);

      bgWires.forEach(function (ln) { ln.setAttribute("y1", cy); ln.setAttribute("y2", cy); });
      wires.forEach(function (ln) { ln.setAttribute("y1", cy); ln.setAttribute("y2", cy); });
      packet.setAttribute("transform", "translate(" + pktX.toFixed(1) + "," + cy + ")");

      var tagY = maxLabLines === 1 ? -11 : Math.round(-halfH + 23);
      var lineH = 16;
      var zoneCenter = 12;

      nodeParts.forEach(function (p, i) {
        p.g.setAttribute("transform", "translate(" + xs[i].toFixed(1) + "," + cy + ")");
        p.rect.setAttribute("x", String(-halfW));
        p.rect.setAttribute("y", String(-halfH));
        p.rect.setAttribute("width", String(boxW));
        p.rect.setAttribute("height", String(boxH));
        p.tag.setAttribute("y", String(tagY));

        var lLines = labLinesArr[i];
        var lYs = [];
        if (maxLabLines === 1) {
          lYs.push(14);
        } else {
          var startY = zoneCenter - ((lLines.length - 1) * lineH) / 2 + 4;
          for (var li = 0; li < lLines.length; li++) lYs.push(Math.round(startY + li * lineH));
        }
        setLines(p.lab, lLines, lYs);

        var sLines = subLinesArr[i];
        var sYs = [];
        for (var si = 0; si < sLines.length; si++) sYs.push(subY + si * 14);
        setLines(p.sub, sLines, sYs);
      });
    }

    var curLabLines = nodes.map(function (nd) {
      return wrapBalanced(nd.label || "", maxLabPx, function (s) { return estTextW(s, 8.1); }, 3);
    });
    var curSubLines = nodes.map(function (nd, i) {
      return wrapBalanced(nd.sub || "", maxSubPxFor(i), function (s) { return estTextW(s, 6.4); }, 2);
    });
    applyLayout(curLabLines, curSubLines);

    function shrinkToFit(el, maxW, baseSize, minSize) {
      if (!el || !el.textContent) return;
      el.style.fontSize = "";
      el.removeAttribute("textLength");
      el.removeAttribute("lengthAdjust");
      var w = 0;
      try { w = el.getComputedTextLength(); } catch (_) { return; }
      if (!w || w <= maxW) return;
      var nextSize = Math.max(minSize, Math.floor((baseSize * (maxW / w)) * 10) / 10);
      el.style.fontSize = nextSize + "px";
      try {
        if (el.getComputedTextLength() > maxW) {
          el.setAttribute("textLength", String(Math.floor(maxW)));
          el.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
      } catch (_) {}
    }

    function fitSvgNodes() {
      if (!svgEl.isConnected) return;
      var r = svgEl.getBoundingClientRect();
      if (!r || r.width < 10) return;
      try {
        var probe = document.createElementNS(svgNS, "text");
        probe.setAttribute("visibility", "hidden");
        probe.setAttribute("aria-hidden", "true");
        svgEl.appendChild(probe);

        function measureCls(cls, text) {
          probe.setAttribute("class", cls);
          probe.textContent = text;
          return probe.getComputedTextLength();
        }

        var nextLab = curLabLines.slice();
        var nextSub = curSubLines.slice();
        var changed = false;

        nodeParts.forEach(function (p, i) {
          var rawLab = p.nd.label || "";
          var wrappedLab = wrapBalanced(rawLab, maxLabPx, function (s) { return measureCls("vl-nlab", s); }, 3);
          if (wrappedLab.join("\n") !== curLabLines[i].join("\n")) {
            nextLab[i] = wrappedLab;
            changed = true;
          }
          var rawSub = p.nd.sub || "";
          var wrappedSub = wrapBalanced(rawSub, maxSubPxFor(i), function (s) { return measureCls("vl-nsub", s); }, 2);
          if (wrappedSub.join("\n") !== curSubLines[i].join("\n")) {
            nextSub[i] = wrappedSub;
            changed = true;
          }
        });

        svgEl.removeChild(probe);

        if (changed) {
          curLabLines = nextLab;
          curSubLines = nextSub;
          applyLayout(curLabLines, curSubLines);
        }

        nodeParts.forEach(function (p, i) {
          shrinkToFit(p.tag, hardBoxPx, 10.5, 8);

          var labSpans = p.lab.querySelectorAll("tspan");
          if (labSpans.length) {
            each(labSpans, function (ts) { shrinkToFit(ts, hardBoxPx, 13.5, 10); });
          } else {
            shrinkToFit(p.lab, hardBoxPx, 13.5, 10);
          }

          var subMax = maxSubPxFor(i);
          var subSpans = p.sub.querySelectorAll("tspan");
          if (subSpans.length) {
            each(subSpans, function (ts) { shrinkToFit(ts, subMax, 11, 8.5); });
          } else {
            shrinkToFit(p.sub, subMax, 11, 8.5);
          }
        });
      } catch (_) {}
    }

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(fitSvgNodes);
    }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(fitSvgNodes);
    }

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
      /* what this scenario has really passed through so far: the nodes of the earlier steps, and the wires of each
         hand-off (from the step's "from", or the step before it, to its node). Never "everything to the left", so a
         scenario that starts in the middle or goes backwards lights only its own path. */
      var clampN = function (v) { return Math.max(0, Math.min(nCount - 1, Number(v) || 0)); };
      var visited = {}, litW = {}, errW = {};
      for (var k = 0; k <= stepIdx; k++) {
        var sk = steps[k], to = clampN(sk.at);
        var fr = sk.from != null ? clampN(sk.from) : (k > 0 ? clampN(steps[k - 1].at) : to);
        var loopBack = to < fr && !!visited[to];
        if (loopBack) {
          for (var vn in visited) if (Number(vn) >= to) delete visited[vn];
          for (var lw in litW) if (Number(lw) >= to) delete litW[lw];
          for (var ew in errW) if (Number(ew) >= to) delete errW[ew];
        }
        if (k < stepIdx) visited[to] = true;
        if (!loopBack) {
          for (var w = Math.min(fr, to); w < Math.max(fr, to); w++) {
            if (k === stepIdx && isErr) errW[w] = true; else litW[w] = true;
          }
        }
      }
      nodeEls.forEach(function (g, i) {
        g.classList.toggle("active", i === at);
        g.classList.toggle("done", !!visited[i] && i !== at);
        g.classList.toggle("err", i === at && isErr);
      });
      wires.forEach(function (line, i) {
        line.classList.toggle("lit", !!litW[i] && !errW[i]);
        line.classList.toggle("err", !!errW[i]);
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

      function renderTokens(container, tokens, defaultJoin, delayBase) {
        var joined = false;
        (tokens || []).forEach(function (tk, ti) {
          if (ti > 0) {
            var joiner = tk.sep != null ? tk.sep : defaultJoin;
            if (joiner) {
              joined = true;
              var j = h("span", "cl-join" + (joiner === "→" ? " is-arrow" : ""), joiner);
              j.setAttribute("aria-hidden", "true");
              add(container, j);
            }
          }
          var el = h("span", "cl-tok " + (tk.role || "plain"),
            "<b>" + tk.text + "</b>" + (tk.note ? "<small>" + tk.note + "</small>" : ""));
          el.style.animationDelay = ((delayBase || 0) + ti * 55) + "ms";
          add(container, el);
        });
        if (joined) container.classList.add("has-join");
      }

      function drawTransform() {
        var cs = cases[cIdx];
        if (!cs) return;
        var state = flipped ? cs.after : cs.before;
        modePill.textContent = state.tag || (flipped ? "Transformed" : "Original");
        modePill.className = "cl-mode-pill " + (flipped ? "after" : "before");
        tokRow.innerHTML = "";
        if (Array.isArray(state.lanes) && state.lanes.length) {
          tokRow.className = "cl-lanes";
          state.lanes.forEach(function (lane, li) {
            var box = h("div", "cl-lane" + (lane.tone ? " t-" + lane.tone : ""));
            if (lane.label) add(box, h("span", "cl-lane-lbl", lane.label));
            var row = h("div", "cl-tokens");
            renderTokens(row, lane.tokens, lane.join || "", li * 80);
            add(box, row);
            add(tokRow, box);
          });
        } else {
          tokRow.className = "cl-tokens";
          renderTokens(tokRow, state.tokens, state.join || "", 0);
        }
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
          "<b>" + it.name + (it.win ? " <span class='cl-win-tag'>" + (pr.winLabel || b.winLabel || "Best fit") + "</span>" : "") + "</b><span>" + (it.val || "") + "</span>");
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
