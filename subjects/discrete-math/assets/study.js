/* All lesson examples and answers arrive through the protected curriculum API. */
(() => {
  "use strict";
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, action) {
    const node = element("button", "btn ghost sm dm-control", label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  // Curriculum strings use the same escaped math comparisons as the rich-text renderer.
  const plain = (value) =>
    String(value)
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&amp;", "&");
  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  const layouts = {
    stair: {
      points: [
        [67, 111],
        [180, 72],
        [292, 32],
      ],
      paths: ["M20 133H102V94H226V54H343", "M67 111V72H180V32H292"],
    },
    gate: {
      points: [
        [72, 38],
        [72, 112],
        [283, 75],
      ],
      paths: [
        "M72 38H164Q177 38 177 51V69H283",
        "M72 112H164Q177 112 177 99V81H283",
      ],
    },
    split: {
      points: [
        [70, 75],
        [273, 34],
        [273, 117],
      ],
      paths: [
        "M70 75H150Q170 75 184 61L210 34H273",
        "M70 75H150Q170 75 184 89L212 117H273",
      ],
    },
    fork: {
      points: [
        [72, 36],
        [180, 104],
        [291, 36],
      ],
      paths: ["M72 36V60L180 104", "M180 104L291 60V36"],
    },
    arrow: {
      points: [
        [67, 104],
        [180, 66],
        [293, 29],
      ],
      paths: ["M67 104H113L150 66H180", "M180 66H229L264 29H293"],
    },
    balance: {
      points: [
        [84, 48],
        [180, 109],
        [278, 48],
      ],
      paths: ["M84 48V76H278V48", "M180 76V109"],
    },
    bits: {
      points: [
        [65, 76],
        [180, 76],
        [295, 76],
      ],
      paths: [
        "M24 109H61V98H87V109H153V98H205V109H273V98H322V109H342",
        "M22 38H62V54H100V38H180V54H230V38H336",
      ],
    },
    column: {
      points: [
        [96, 30],
        [181, 75],
        [266, 120],
      ],
      paths: ["M40 30H319", "M40 75H319", "M40 120H319"],
    },
    domain: {
      points: [
        [85, 74],
        [237, 37],
        [254, 109],
      ],
      paths: [
        "M85 74Q120 6 237 37",
        "M85 74Q145 145 254 109",
        "M27 74a58 59 0 1 0 116 0a58 59 0 1 0 -116 0",
      ],
    },
    chain: {
      points: [
        [61, 110],
        [180, 75],
        [299, 38],
      ],
      paths: ["M61 110H119V75H180", "M180 75H239V38H299"],
    },
  };
  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) =>
              entry.target.classList.toggle("dm-visible", entry.isIntersecting),
            );
          },
          { threshold: 0.02 },
        )
      : null;
  function watch(node) {
    if (observer) observer.observe(node);
    else node.classList.add("dm-visible");
    return node;
  }
  function svgNode(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  }
  // Match ForLab's line icons without introducing text into the lesson or Find index.
  const badgePaths = {
    book: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6",
    check: "M5 12.5l4.5 4.5L19 7.5",
    bulb: "M12 3.5a5.5 5.5 0 0 0-3.4 9.8c.6.5.9 1.2.9 2v.7h5v-.7c0-.8.3-1.5.9-2A5.5 5.5 0 0 0 12 3.5zM9.8 19.5h4.4",
    formula: "M9.5 3.5h5M10 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6M7.5 15h9",
    pencil: "M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM14 7l3 3",
    flow: "M9.5 3.5h5V8h-5zM3.5 16h5v4.5h-5zM15.5 16h5v4.5h-5zM12 8v4M6 16v-4h12v4",
    layers: "M12 4l8.5 4.5L12 13 3.5 8.5zM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5",
    compare: "M12 4v16M5 20h14M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z",
    list: "M9 7h10M9 12h10M9 17h10M5 7h.1M5 12h.1M5 17h.1",
  };
  function badge(kind, tone = "blue") {
    const mark = element("span", "dm-badge");
    mark.dataset.tone = tone;
    mark.setAttribute("aria-hidden", "true");
    const icon = svgNode("svg", { viewBox: "0 0 24 24", focusable: "false" });
    icon.append(svgNode("path", { d: badgePaths[kind] }));
    mark.append(icon);
    return mark;
  }
  const artBadges = {
    gate: "flow", fork: "flow", chain: "flow", stair: "flow", arrow: "flow",
    balance: "compare", split: "compare", column: "list",
    bits: "layers", domain: "layers", sets: "layers",
  };
  function captionBadge(caption, kind) {
    caption.prepend(badge(artBadges[kind] ?? "formula"));
  }

  // The shared renderer inserts these headings once the protected lesson loads.
  function decorateOnRender(root, selector, decorate) {
    const done = () => {
      const nodes = root.querySelectorAll(selector);
      if (!nodes.length) return false;
      nodes.forEach(decorate);
      return true;
    };
    if (done()) return;
    const renderObserver = new MutationObserver(() => {
      if (done()) renderObserver.disconnect();
    });
    renderObserver.observe(root, { childList: true, subtree: true });
  }
  function useKeyTerms(lesson) {
    const terms = lesson?.scenes.flatMap(scene => scene.blocks
      .filter(block => block.t === "glossary").flatMap(block => block.items)) ?? [];
    if (!terms.length) return;
    const root = document.documentElement;
    function applyTerms() {
      const dictionary = window.FORLAB_AR_SUBJECTS?.[root.dataset.hintSubject || "discrete-math"];
      if (!dictionary) return false;
      let translationChanged = false;
      for (const { term, ar, def, ex } of terms) {
        const entry = dictionary[term.toLowerCase()];
        if (!entry || !ar) continue;
        translationChanged ||= entry[0] !== ar;
        entry[0] = ar;
        if (/\p{Script=Arabic}/u.test(def)) {
          entry[1] = def;
          entry[2] = ex;
        }
      }
      if (translationChanged) window.ForlabARHints?.refresh();
      return true;
    }
    if (applyTerms()) return;
    // The platform loads its dictionary lazily when the reader turns hints on.
    function dictionaryLoaded(event) {
      if (event.target.tagName === "SCRIPT" && applyTerms()) {
        document.removeEventListener("load", dictionaryLoaded, true);
      }
    }
    document.addEventListener("load", dictionaryLoaded, true);
  }
  function loadReviewTerms(meta) {
    const route = "/api/lectures/discrete-math/" + encodeURIComponent(meta.code);
    window.ForlabAccount?.call("GET", route)
      .then(response => { if (response.ok) useKeyTerms(response.json.content); })
      .catch(() => {}); // The shared dictionary still works during an offline review.
  }
  function summaryMetrics() {
    const jump = document.getElementById("jump");
    const steps = jump.children.length;
    const points = document.querySelectorAll("#content .points > li").length;
    const cards = element("dl", "dm-summary-metrics");
    for (const [label, value] of [["Review checkpoints", steps], ["Key takeaways", points]]) {
      const card = element("div");
      card.append(element("dt", "", label), element("dd", "", String(value).padStart(2, "0")));
      cards.append(card);
    }
    jump.before(cards);
    cards.querySelectorAll(":scope > div").forEach(watch);
    const status = element("p", "dm-summary-status");
    const code = window.SUMMARY_META.code;
    function showBest() {
      let state;
      try { state = JSON.parse(localStorage.getItem("forlab:dm-parts:" + code + ":state")); }
      catch { /* The review remains available when browser storage is disabled. */ }
      const score = state?.items?.q?.v ?? state?.quiz;
      status.hidden = !(score?.total > 0 && Number.isFinite(score.best));
      if (!status.hidden) status.textContent = "Best quiz result · " + score.best + " / " + score.total;
    }
    cards.before(status);
    showBest();
    window.addEventListener("forlab:progress", showBest);
  }
  if (window.LECTURE_META) {
    const app = document.getElementById("app");
    decorateOnRender(app, ".sp-entry, .xq-entry", watch);
    decorateOnRender(app, ".scene .scene-top", (heading) => {
      const scene = window.LECTURE?.scenes[Number(heading.closest(".scene").dataset.i)];
      if (heading.closest(".scene").dataset.i === "0") useKeyTerms(window.LECTURE);
      const icon = scene?.nav === "Summary" ? "check" :
        scene?.extra ? "book" : artBadges[scene?.visual?.kind] ?? "formula";
      heading.prepend(badge(icon));
    });
  } else if (window.SUMMARY_META) {
    decorateOnRender(document.getElementById("content"), ".sx > .kicker", (heading) => {
      const section = heading.parentElement;
      const icon = section.classList.contains("sx-points") ? ["check", "mint"] :
        section.classList.contains("sx-steps") ? ["list", "sun"] : ["book", "blue"];
      heading.prepend(badge(...icon));
      if (section.classList.contains("sx-points")) {
        summaryMetrics();
        loadReviewTerms(window.SUMMARY_META);
      }
    });
  } else if (window.EXTRA_META) {
    decorateOnRender(document.getElementById("app"), "#xqStart", () => loadReviewTerms(window.EXTRA_META));
  } else {
    document.querySelectorAll(".rows > .item").forEach(watch);
  }
  let illustrationCount = 0;
  function sceneSvg(height) {
    const id = "dm-glass-" + ++illustrationCount;
    const svg = svgNode("svg", {
      viewBox: "0 0 360 " + height,
      "aria-hidden": "true",
      style: "--dm-glass:url(#" + id + ")",
    });
    const defs = svgNode("defs", {});
    const glass = svgNode("linearGradient", { id, x2: "0%", y2: "100%" });
    glass.append(
      svgNode("stop", { offset: "0%", class: "dm-glass-highlight" }),
      svgNode("stop", { offset: "32%", class: "dm-glass-middle" }),
      svgNode("stop", { offset: "100%", class: "dm-glass-shadow" }),
    );
    defs.append(glass);
    svg.append(defs, svgNode("path", {
      d: `M6 20V6H20 M340 6H354V20 M6 ${height - 20}V${height - 6}H20 M340 ${height - 6}H354V${height - 20}`,
      class: "dm-instrument-frame",
    }));
    const orbit = svgNode("g", { class: "dm-orbit" });
    orbit.append(
      svgNode("ellipse", { cx: 180, cy: height / 2, rx: 145, ry: height * .36, class: "dm-orbit-line" }),
      svgNode("ellipse", { cx: 180, cy: height / 2, rx: 124, ry: height * .43, class: "dm-orbit-line" }),
      svgNode("circle", { cx: 325, cy: height / 2, r: 2.8, class: "dm-orbit-dot" }),
    );
    svg.append(orbit);
    return svg;
  }
  function wire(parent, d, { delay = 0, low = false } = {}) {
    parent.append(
      svgNode("path", { d, class: "dm-wire-bed" }),
      svgNode("path", { d, class: low ? "dm-wire dm-low" : "dm-wire" }),
      svgNode("path", {
        d,
        class: low ? "dm-signal dm-low" : "dm-signal",
        pathLength: "1",
        style: "--dm-delay:" + delay + "s",
      }),
    );
  }

  function beat(parent, cls, delay) {
    const node = svgNode("g", {
      class: cls,
      style: "--dm-delay:" + delay + "s",
    });
    parent.append(node);
    return node;
  }

  function diagram(data) {
    const layout = layouts[data.kind] || layouts.chain;
    const svg = sceneSvg(150);
    layout.paths.forEach((d, i) => wire(svg, d, { delay: 0.35 + i * 0.72 }));
    layout.points.forEach(([x, y], i) => {
      const group = beat(svg, "dm-junction dm-node", i * 0.86);
      const word = plain(data.nodes[i]);
      const width = Math.min(151, Math.max(51, word.length * 7.6 + 20));
      const cx = Math.max(width / 2 + 2, Math.min(358 - width / 2, x));
      group.append(
        svgNode("rect", {
          x: cx - width / 2,
          y: y - 14,
          width,
          height: 28,
          rx: data.kind === "domain" ? 14 : 6,
        }),
      );
      const label = svgNode("text", {
        x: cx,
        y: y + 4.5,
        "text-anchor": "middle",
      });
      if (word.length * 7.6 > width - 16) {
        label.setAttribute("textLength", width - 16);
        label.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
      label.textContent = word;
      group.append(label);
    });
    return svg;
  }
  // Each exhibit has a different reading task: trace a gate, compare columns,
  // choose a witness, follow a relation, or climb a justified proof.
  function exhibit(plot) {
    const svg = sceneSvg(165);
    const label = (x, y, value, cls = "dm-plot-label", parent = svg) => {
      const t = svgNode("text", { x, y, class: cls, "text-anchor": "middle" });
      t.textContent = plain(value);
      parent.append(t);
      return t;
    };
    function light(x, y, delay, low = false) {
      svg.append(
        svgNode("circle", {
          cx: x,
          cy: y,
          r: 7,
          class: low ? "dm-light dm-low" : "dm-light",
          style: "--dm-delay:" + delay + "s",
        }),
      );
    }
    switch (plot.type) {
      case "gate": {
        const [pLow, qLow, resultLow] = plot.labels.map((value) =>
          /=\s*F$/.test(value),
        );
        wire(svg, "M38 48H140V64H159", { low: pLow });
        wire(svg, "M38 117H140V100H159", { low: qLow });
        wire(svg, "M219 82H318", { delay: 1.15, low: resultLow });
        const gate = beat(svg, "dm-node", 0.9);
        gate.append(
          svgNode("path", {
            d: "M159 47H184A35 35 0 0 1 184 117H159Z",
            class: "dm-gate-body",
          }),
        );
        light(38, 48, 0, pLow);
        light(38, 117, 0, qLow);
        light(318, 82, 1.9, resultLow);
        label(77, 34, plot.labels[0]);
        label(77, 104, plot.labels[1]);
        label(183, 89, "∧", "dm-sign", gate);
        label(286, 65, plot.labels[2]);
        break;
      }
      case "tape":
      case "matrix": {
        const tape = plot.type === "tape";
        const cellWidth = tape ? 19 : 64;
        const stride = tape ? 25 : 82;
        const ox = tape ? 105 : 25;
        const oy = tape ? 22 : 32;
        const dy = tape ? 49 : 31;
        plot.rows.forEach(([name], index) => {
          const x = tape ? 58 : ox + index * stride + cellWidth / 2;
          const y = tape ? oy + index * dy + 16 : 20;
          label(x, y, name, "dm-small-label");
        });
        plot.rows[0][1].forEach((_, assignment) => {
          const group = beat(
            svg,
            "dm-matrix-beat",
            assignment * (tape ? 0.5 : 1.15),
          );
          plot.rows.forEach(([, values], index) => {
            const value = values[assignment];
            const x = ox + (tape ? assignment : index) * stride;
            const y = oy + (tape ? index : assignment) * dy;
            group.append(
              svgNode("rect", {
                x,
                y,
                width: cellWidth,
                height: 24,
                rx: 4,
                class:
                  "dm-pixel " + (value === "1" || value === "T" ? "dm-on" : ""),
              }),
            );
            label(x + cellWidth / 2, y + 16, value, "dm-digit", group);
          });
        });
        break;
      }
      case "witness": {
        svg.append(
          svgNode("ellipse", {
            cx: 180,
            cy: 83,
            rx: 153,
            ry: 53,
            class: "dm-set",
          }),
        );
        label(180, 17, plot.title);
        plot.values.forEach((v, i) => {
          const x = 75 + i * 70,
            hit = i === plot.selected;
          const node = beat(svg, "dm-node", i * 1.12);
          node.append(
            svgNode("circle", {
              cx: x,
              cy: 83,
              r: 22,
              class: hit ? "dm-exception" : "dm-set-point",
            }),
          );
          label(x, 89, v, "dm-plot-label", node);
          if (hit) label(x, 126, plot.note, "dm-small-label", node);
        });
        break;
      }
      case "mapping": {
        label(62, 23, plot.labels[0]);
        label(300, 23, plot.labels[1]);
        const pos = [48, 91, 134];
        plot.pairs.forEach(([a, b], i) => {
          const j = plot.order[i];
          wire(svg, `M83 ${pos[i]}C168 ${pos[i]} 191 ${pos[j]} 277 ${pos[j]}`, {
            delay: i * 1.15,
          });
          svg.append(
            svgNode("path", {
              d: "m272 " + (pos[j] - 4) + " 7 4 -7 4",
              class: "dm-wire",
            }),
          );
          const node = beat(svg, "dm-node", i * 1.15 + 0.6);
          label(60, pos[i] + 5, a, "dm-plot-label", node);
          label(300, pos[j] + 5, b, "dm-plot-label", node);
        });
        break;
      }
      case "relation": {
        wire(svg, "M50 84C96 84 124 57 180 57S264 84 310 84", { delay: 0.38 });
        svg.append(svgNode("path", { d: "m302 79 8 5-8 5", class: "dm-wire" }));
        [
          [50, 84],
          [180, 57],
          [310, 84],
        ].forEach(([x, y], i) => {
          light(x, y, i * 0.8);
          label(x, 117, plot.labels[i]);
        });
        label(103, 43, plot.edges[0], "dm-small-label");
        label(257, 43, plot.edges[1], "dm-small-label");
        break;
      }
      case "inference": {
        label(98, 53, plot.labels[0], "dm-plot-label", beat(svg, "dm-node", 0));
        label(
          248,
          53,
          plot.labels[1],
          "dm-plot-label",
          beat(svg, "dm-node", 0.55),
        );
        wire(svg, "M48 75H311", { delay: 0.64 });
        wire(svg, "M178 77V104m-5 -5 5 6 5 -6", { delay: 1.36 });
        label(180, 136, plot.labels[2], "dm-sign", beat(svg, "dm-node", 1.97));
        break;
      }
      case "stairs": {
        wire(svg, "M19 145H112V103H222V62H341", { delay: 0.4 });
        [
          [64, 132],
          [167, 91],
          [281, 49],
        ].forEach(([x, y], i) => {
          label(x, y, plot.labels[i]);
          light(x, y - 22, i * 0.7);
        });
        break;
      }
    }
    return svg;
  }

  const connectives = [
    ["¬P", p => !p],
    ["P ∧ Q", (p, q) => p && q],
    ["P ∨ Q", (p, q) => p || q],
    ["P ⊕ Q", (p, q) => p !== q],
    ["P → Q", (p, q) => !p || q],
    ["P ↔ Q", (p, q) => p === q],
  ];
  const truthMark = value => value ? "T" : "F";

  function summaryStage(kind, label) {
    const stage = element("section", "dm-demo dm-demo-" + kind);
    stage.setAttribute("aria-label", label);
    const controls = element("div", "dm-demo-controls");
    const display = element("div", "dm-demo-display");
    const status = element("output", "dm-demo-status");
    status.setAttribute("aria-live", "polite");
    stage.append(controls, display, status);
    return { stage, controls, display, status };
  }

  function choices(parent, names, draw, initial = 0) {
    const buttons = names.map((name, i) => button(plain(name), () => select(i)));
    function select(index) {
      buttons.forEach((key, i) => key.setAttribute("aria-pressed", String(i === index)));
      draw(index);
    }
    parent.append(...buttons);
    select(initial);
  }

  function summaryLogic(data) {
    const { stage, controls, display, status } = summaryStage(data.type, "Logic signal paths");
    let p = true, q = false;
    const gate = element("select");
    gate.setAttribute("aria-label", "Connective");
    connectives.forEach(([symbol], i) => gate.append(new Option(symbol, i)));
    gate.selectedIndex = 1;
    const first = button("", () => { p = !p; draw(); });
    const second = button("", () => { q = !q; draw(); });
    gate.addEventListener("change", draw);
    controls.append(first, second, gate);
    function draw() {
      const [formula, evaluate] = connectives[gate.selectedIndex];
      const result = evaluate(p, q);
      const output = element("strong", "dm-demo-tile", truthMark(result));
      output.dataset.result = truthMark(result);
      first.textContent = "P = " + truthMark(p);
      second.textContent = "Q = " + truthMark(q);
      first.setAttribute("aria-pressed", String(p));
      second.setAttribute("aria-pressed", String(q));
      display.replaceChildren(element("span", "dm-demo-tile", gate.selectedIndex === 0 ?
        first.textContent : first.textContent + " · " + second.textContent),
        element("b", "dm-demo-tile", formula), output);
      status.textContent = formula + " evaluates to " + (result ? "true." : "false.");
    }
    draw();
    return stage;
  }

  function summaryEquivalence(data) {
    if (!Array.isArray(data.steps) || !data.steps.length || !data.rhs) return null;
    const { stage, controls, display, status } = summaryStage(data.type, "De Morgan’s law comparison");
    const assignments = [[true, true], [true, false], [false, true], [false, false]];
    function expression(side, formula, evaluate) {
      const box = element("div", "dm-demo-tile");
      const column = element("div", "dm-demo-values");
      for (const [p, q] of assignments) column.append(element("span", "", truthMark(evaluate(p, q))));
      box.append(element("small", "", side), element("b", "", plain(formula)), column);
      return box;
    }
    choices(controls, data.steps.map(step => step[0]), i => {
      const [, formula, explanation] = data.steps[i];
      display.replaceChildren(
        expression("LHS", formula, i === 0 ? (p, q) => !(p || q) : (p, q) => !p && !q),
        element("b", "dm-demo-equal", "≡"),
        expression("RHS", data.rhs, (p, q) => !p && !q),
      );
      status.textContent = plain(explanation);
    });
    return stage;
  }

  function summaryScope(data) {
    if (!Array.isArray(data.domain) || data.domain.length !== 3) return null;
    const { stage, controls, display, status } = summaryStage(data.type, "Quantifier scope");
    const order = element("select");
    order.setAttribute("aria-label", "Quantifier order");
    order.append(new Option("∀x∃y", "every"), new Option("∃x∀y", "fixed"));
    const axis = element("div", "dm-demo-controls");
    controls.append(order, axis);
    let index = 1;
    order.addEventListener("change", draw);
    function draw() {
      const x = data.domain[index];
      display.replaceChildren(...data.domain.map(y => {
        const cell = element("span", "dm-demo-tile", "y = " + y + " · " + truthMark(x + y === 0));
        cell.dataset.result = truthMark(x + y === 0);
        cell.dataset.required = String(order.value === "fixed");
        return cell;
      }));
      status.textContent = order.value === "every" ?
        "For x = " + x + ", choose y = " + (-x) + "." :
        "Fixed x = " + x + " fails for y = " + data.domain.find(y => x + y !== 0) + ".";
    }
    choices(axis, data.domain.map(x => "x = " + x), i => { index = i; draw(); }, index);
    return stage;
  }

  function summaryTranslation(data) {
    if (!Array.isArray(data.phrases) || data.phrases.length !== 3) return null;
    const { stage, controls, display, status } = summaryStage(data.type, "English phrase and logic mapper");
    choices(controls, data.phrases.map(phrase => phrase[0]), i => {
      const nodes = data.phrases.map(([, symbol], j) => {
        const tile = element("span", "dm-demo-tile", plain(symbol));
        tile.dataset.active = String(i === j);
        return tile;
      });
      display.replaceChildren(nodes[0], element("b", "", "("), nodes[1], nodes[2], element("b", "", ")"));
      status.textContent = plain(data.phrases[i][2]);
    });
    return stage;
  }

  function summaryDeduction(data) {
    if (!Array.isArray(data.steps) || !data.steps.length) return null;
    const { stage, controls, display, status } = summaryStage(data.type, "Deduction chain");
    choices(controls, data.steps.map(step => step[0]), i => {
      display.replaceChildren(...data.steps.map(([name, formula], j) => {
        const node = element("div", "dm-demo-tile");
        node.dataset.active = String(j === i);
        node.dataset.pending = String(j > i);
        node.append(element("small", "", plain(name)), element("b", "", j > i ? "…" : plain(formula)));
        return node;
      }));
      status.textContent = plain(data.steps[i][2]);
    });
    return stage;
  }

  const summaryDemos = Object.freeze({
    logic: summaryLogic, equivalence: summaryEquivalence, scope: summaryScope,
    translation: summaryTranslation, deduction: summaryDeduction,
  });

  function illustration(data) {
    const figure = element("figure", "dm-visual dm-" + data.kind);
    const lesson = window.LECTURE;
    figure.dataset.palette = document.documentElement.dataset.mathPalette ?? lesson?.cover?.palette ?? "circuit";
    figure.dataset.layout = data.kind;
    const caption = element("figcaption");
    const interaction = window.SUMMARY_META && data.interaction;
    const demo = interaction && Object.hasOwn(summaryDemos, interaction.type) ? summaryDemos[interaction.type](interaction) : null;
    caption.append(element("p", "", plain(demo ? interaction.caption : data.caption)));
    captionBadge(caption, data.kind);
    const art = element("div", "dm-drawing");
    const drawing = data.plot ? exhibit(data.plot) : diagram(data);
    art.append(drawing);
    // Keep the formula sequence available to screen readers without reading individual SVG shapes.
    const labels = Array.from(
      drawing.querySelectorAll("text"),
      (node) => node.textContent,
    );
    if (demo) {
      art.classList.add("dm-demo-stage");
      drawing.classList.add("dm-demo-sizer");
      art.append(demo);
    } else art.append(element("span", "dm-sr", labels.join("; ")));
    figure.append(art, caption);
    if (data === lesson?.cover) {
      figure.classList.add("dm-hero-visual");
      art.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || motionPreference.matches) return;
        const bounds = art.getBoundingClientRect();
        art.style.setProperty(
          "--dm-light-x",
          event.clientX - bounds.left + "px",
        );
        art.style.setProperty(
          "--dm-light-y",
          event.clientY - bounds.top + "px",
        );
      });
      art.addEventListener("pointerleave", () => {
        art.style.removeProperty("--dm-light-x");
        art.style.removeProperty("--dm-light-y");
      });
    }
    return watch(figure);
  }
  function panel(title, icon) {
    const box = element("section", "dm-lab");
    const heading = element("h3", "dm-card-title", title);
    heading.prepend(badge(icon));
    box.append(heading);
    return watch(box);
  }
  function truthLab(data) {
    const box = panel(data.title, "flow"),
      keys = element("div", "dm-toolbar");
    const result = element("div", "dm-values");
    result.setAttribute("aria-live", "polite");
    let p = true,
      q = false;
    const a = button("", () => {
        p = !p;
        draw();
      }),
      b = button("", () => {
        q = !q;
        draw();
      });
    keys.append(a, b);
    box.append(
      element("p", "", "Switch either input and compare the outputs."),
      keys,
      result,
    );
    const tf = truthMark;
    function draw() {
      for (const [node, name, value] of [
        [a, "P", p],
        [b, "Q", q],
      ]) {
        node.textContent = name + " = " + tf(value);
        node.setAttribute("aria-pressed", String(value));
      }
      result.replaceChildren();
      for (const [label, evaluate] of connectives) {
        const value = evaluate(p, q);
        const cell = element("div", "dm-value");
        cell.dataset.value = tf(value);
        cell.append(element("span", "", label), element("b", "", tf(value)));
        result.append(cell);
      }
    }
    draw();
    return box;
  }
  function bitLab(data) {
    const box = panel(data.title, "layers"),
      bar = element("div", "dm-toolbar"),
      select = element("select");
    select.setAttribute("aria-label", "Bit operation");
    const ops = {
      OR: (a, b) => a | b,
      AND: (a, b) => a & b,
      XOR: (a, b) => a ^ b,
      NOT: (a) => 1 - a,
    };
    Object.keys(ops).forEach((name) => select.append(new Option(name, name)));
    const board = element("div", "dm-bitgrid"),
      status = element("output");
    let pos = 0;
    const prev = button("Previous bit", () => {
        pos--;
        draw();
      }),
      next = button("Next bit", () => {
        pos++;
        draw();
      });
    bar.append(select, prev, next);
    box.append(bar, board, status);
    function draw() {
      const unary = select.value === "NOT";
      const answer = Array.from(data.left, (a, i) =>
        ops[select.value](+a, +data.right[i]),
      ).join("");
      const rows = [
        ["A", data.left],
        ...(unary ? [] : [["B", data.right]]),
        [select.value, answer],
      ];
      board.replaceChildren();
      board.style.setProperty("--bits", data.left.length);
      for (const [key, values] of rows) {
        board.append(element("b", "", key));
        Array.from(values, (v, i) =>
          board.append(element("span", i === pos ? "dm-current" : "", v)),
        );
      }
      prev.disabled = pos === 0;
      next.disabled = pos === data.left.length - 1;
      status.textContent =
        "Column " +
        (pos + 1) +
        " of " +
        data.left.length +
        " · " +
        (unary
          ? "NOT " + data.left[pos]
          : data.left[pos] + " " + select.value + " " + data.right[pos]) +
        " = " +
        answer[pos];
    }
    select.onchange = draw;
    draw();
    return box;
  }
  function proofPlayer(data, guided = false) {
    const box = guided
        ? element("div", "dm-lab dm-guided-reasoning")
        : panel(data.title, "flow"),
      list = element("ol", "dm-proof"),
      bar = element("div", "dm-toolbar");
    if (guided) {
      const heading = element("h4", "dm-card-title", data.title);
      heading.prepend(badge("flow", "mint"));
      box.append(heading);
    }
    const output = element("output");
    const steps = data.steps.map((step) => {
      const item = element("li");
      item.append(
        element("strong", "", plain(step.formula)),
        element("b", "dm-rule", step.rule),
        element("p", "", step.why),
      );
      list.append(item);
      return item;
    });
    let pos = 0;
    const prev = button("Previous step", () => {
        pos--;
        draw();
      }),
      next = button("Next step", () => {
        pos++;
        draw();
      });
    function draw() {
      steps.forEach((li, i) => {
        li.hidden = i > pos;
        li.classList.toggle("dm-current", i === pos);
      });
      prev.disabled = pos === 0;
      next.disabled = pos === steps.length - 1;
      output.textContent =
        "Step " +
        (pos + 1) +
        " of " +
        steps.length +
        (guided ? "" : " · " + data.steps[pos].rule);
    }
    bar.append(prev, next, output);
    box.append(list, bar);
    draw();
    return box;
  }
  function guidedExample(data) {
    const box = element("section", "dm-guided");
    const heading = element("h3", "dm-card-title", data.title);
    heading.prepend(badge("pencil"));
    box.append(heading);

    const concepts = element("div", "dm-guided-concepts");
    for (const [label, value, icon, tone] of [
      ["The idea", data.idea, "bulb", "sun"],
      ["The rule", data.rule, "formula", "blue"],
    ]) {
      const card = element("div", "dm-guided-concept");
      const labelNode = element("h4", "dm-card-title", label);
      labelNode.prepend(badge(icon, tone));
      card.append(labelNode, element("p", "", plain(value)));
      concepts.append(card);
    }
    const problem = element("div", "dm-guided-problem");
    const problemHeading = element("h4", "dm-card-title", "Worked example");
    problemHeading.prepend(badge("pencil", "mint"));
    problem.append(problemHeading, element("p", "", plain(data.example)));
    const player = proofPlayer(
      { title: "Follow the reasoning", steps: data.steps },
      true,
    );
    const check = element("details", "dm-guided-check");
    check.append(
      element("summary", "", plain(data.check.prompt)),
      element("p", "", plain(data.check.answer)),
    );
    const note = element("aside", "dm-guided-note");
    const noteHeading = element("h4", "dm-card-title", "Keep in mind");
    noteHeading.prepend(badge("bulb", "sun"));
    note.append(noteHeading, element("p", "", plain(data.note)));
    box.append(concepts, problem, player, check, note);
    return watch(box);
  }

  function lawCards(data) {
    const box = panel(data.title, "compare"),
      grid = element("div", "dm-laws");
    for (const law of data.items) {
      const card = element("details", "dm-law"),
        face = element("summary");
      face.append(
        element("strong", "", law.name),
        element("span", "", plain(law.formula)),
      );
      card.append(face, element("p", "", plain(law.example)));
      grid.append(card);
    }
    box.append(grid);
    return box;
  }
  function game(round, body, refresh) {
    const d = round.def;
    if (!d.mode) return false;
    if (d.mode === "sprint") {
      const table = element("table", "dm-sprint"),
        head = table.createTHead().insertRow();
      for (const title of ["P", "Q", "Expression", "Output"])
        head.append(element("th", "", title));
      const rows = table.createTBody();
      d.items.forEach((item, i) => {
        const row = rows.insertRow();
        for (const val of [...item.inputs, item.formula])
          row.insertCell().textContent = val;
        const output = row.insertCell();
        item.options.forEach((opt, k) => {
          const b = button(opt, () => {
            round.answers[i] = k;
            paint();
            refresh();
          });
          b.classList.add("xq-opt");
          b.setAttribute("aria-label", item.q + " " + opt);
          output.append(b);
        });
        function paint() {
          Array.from(output.children).forEach((b, k) =>
            b.setAttribute("aria-pressed", String(round.answers[i] === k)),
          );
        }
        paint();
      });
      body.append(table);
      return true;
    }
    if (!["matcher", "builder"].includes(d.mode)) return false;
    const grid = element(
      "div",
      "dm-match " + (d.mode === "builder" ? "dm-order" : ""),
    );
    // Stable shuffled tiles; each slot accepts one tile. Moving a tile clears its old slot.
    const selects = [];
    const slots = d.groups.map((label, g) => ({ label, g }));
    if (d.mode === "matcher")
      slots.sort((a, b) => a.label.localeCompare(b.label));
    for (const { label, g } of slots) {
      const slot = element("label", "dm-slot"),
        select = element("select");
      select.setAttribute("aria-label", plain(label));
      slot.append(element("strong", "", plain(label)));
      select.add(
        new Option(
          d.mode === "builder" ? "Choose a step" : "Choose a statement",
          "",
        ),
      );
      round.items.forEach((i) =>
        select.add(new Option(plain(d.items[i].t), String(i))),
      );
      select.addEventListener("change", () => {
        for (const i of round.items)
          if (round.answers[i] === g) delete round.answers[i];
        if (select.value !== "") round.answers[+select.value] = g;
        paint();
        refresh();
      });
      slot.append(select);
      grid.append(slot);
      selects.push([select, g]);
    }
    function paint() {
      for (const [sel, g] of selects)
        sel.value = String(
          round.items.find((i) => round.answers[i] === g) ?? "",
        );
    }
    paint();
    body.append(grid);
    return true;
  }
  const blocks = { truthLab, bitLab, proofPlayer, lawCards, guidedExample };
  window.ForlabCourseStudy = { blocks, game, illustration, badge, captionBadge, watch };
})();
