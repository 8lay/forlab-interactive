/* Sets uses the existing math renderer hooks; this file is loaded only by chapter 2 part 1. */
(() => {
  "use strict";
  const study = window.ForlabCourseStudy;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isLesson = Boolean(window.LECTURE_META);
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  function svg(tag, attributes, text) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text != null) node.textContent = text;
    return node;
  }
  const choice = (label, action) => {
    const key = make("button", "btn ghost sm set-key", label);
    key.type = "button";
    key.addEventListener("click", action);
    return key;
  };
  const setText = values => values.length ? "{" + values.join(", ") + "}" : "∅";
  const universe = Array.from({ length: 10 }, (_, i) => i + 1);
  const examples = [
    { label: "Shared element", a: [3, 4, 5], b: [1, 2, 3] },
    { label: "Disjoint sets", a: [1, 2], b: [3, 4, 5, 6] },
    { label: "Subset inside B", a: [2, 4], b: [2, 4, 6, 8] },
  ];
  const operations = {
    union: ["A ∪ B", (a, b) => a || b, "A union includes each point in A or B, including the overlap."],
    intersection: ["A ∩ B", (a, b) => a && b, "An intersection retains points belonging to both sets."],
    left: ["A − B", (a, b) => a && !b, "Start in A and take the difference with B."],
    right: ["B − A", (a, b) => b && !a, "Start in B and take the difference with A."],
    complement: ["Aᶜ", a => !a, "The complement of A includes every element of the universal set that is outside A."],
    symmetric: ["A Δ B", (a, b) => a !== b, "The symmetric difference keeps the two exclusive regions."],
  };
  const panelIcons = {
    assembly: "layers", specimens: "layers", containment: "compare", subsets: "flow",
    pairs: "list", regions: "compare", ledger: "compare", register: "list",
    diagram: "layers", identity: "formula",
  };
  function panel(title, kind, data) {
    const root = study.watch(make("section", "set-panel set-" + kind));
    const controls = make("div", "set-controls");
    const stage = make("div", "set-display");
    const result = make("output", "set-result");
    result.setAttribute("aria-live", "polite");
    const explain = make("ol", "set-explain");
    const workspace = isLesson ? make("div", "set-workspace") : root;
    const heading = make("h3", "set-label dm-card-title", title);
    heading.prepend(study.badge(panelIcons[kind], kind === "identity" ? "sun" : "blue"));
    workspace.append(heading, controls, stage, result, explain);
    if (!isLesson) return { root, controls, stage, result, explain };

    root.classList.add("set-live");
    const figure = make("figure", "set-live-stage");
    const art = study.watch(make("div", "set-live-art"));
    figure.append(art, make("figcaption", "", data.caption));
    root.append(workspace, figure);
    function showDiagram(next) {
      if (art.firstChild !== next) art.replaceChildren(next);
    }
    return { root, controls, stage, result, explain, showDiagram };
  }
  function liveChart(view) {
    if (!view.showDiagram) return () => {};
    const picture = svg("svg", { viewBox: "0 0 320 180", "aria-hidden": "true", class: "set-chart" });
    view.showDiagram(picture);
    return (...nodes) => picture.replaceChildren(...nodes);
  }
  function labelAt(x, y, text, cls = "") {
    return svg("text", { x, y, "text-anchor": "middle", "dominant-baseline": "central", class: cls }, text);
  }
  function chip(x, y, text, role = "", { width = 34, height = 20, shift = [0, 6] } = {}) {
    const group = svg("g", { class: "set-chart-token", "data-role": role,
      style: "--set-x:" + shift[0] + "px;--set-y:" + shift[1] + "px" });
    group.append(svg("rect", { x: x - width / 2, y: y - height / 2, width, height, rx: 5 }),
      labelAt(x, y, text));
    return group;
  }
  function enclosure(x, y, width, height, role = "") {
    return svg("rect", { x, y, width, height, rx: 12, class: "set-chart-boundary", "data-role": role });
  }
  function trace(d, cls = "", attributes = {}) {
    return svg("path", { d, pathLength: 1, class: "set-trace " + cls, ...attributes });
  }
  function explain(view, ...steps) {
    view.explain.replaceChildren(...steps.map(step => make("li", "", step)));
  }
  function choose(parent, options, draw) {
    const keys = options.map((label, i) => choice(label, () => select(i)));
    function select(i) {
      keys.forEach((key, j) => key.setAttribute("aria-pressed", String(i === j)));
      draw(i);
    }
    parent.append(...keys);
    select(0);
  }
  function selectCase(parent, label, cases, draw) {
    const field = make("label", "set-select", label);
    const input = make("select");
    input.append(...cases.map(entry => make("option", "", entry.label)));
    input.addEventListener("change", () => draw(cases[input.selectedIndex]));
    field.append(input);
    parent.append(field);
    return input;
  }
  function markers(values) {
    const row = make("div", "set-markers");
    row.append(...values.map(value => make("span", "set-marker", value)));
    return row;
  }
  function tile(label, values, active = false) {
    const box = make("div", "set-bin");
    box.dataset.active = String(active);
    box.append(make("b", "", label), markers(values));
    return box;
  }

  function assembly(data) {
    const view = panel("Counting elements", "assembly", data);
    const drawing = svg("svg", { viewBox: "0 0 360 174", "aria-hidden": "true", class: "set-count-art" });
    const flow = svg("g", {});
    const count = labelAt(303, 94, "", "set-count");
    const dial = svg("circle", { cx: 303, cy: 88, r: 35, pathLength: 1, class: "set-dial-progress",
      transform: "rotate(-90 303 88)" });
    const xAt = i => 46 + 55 * i;
    const capacity = Math.max(...data.examples.map(example => example.members.length));
    drawing.append(
      enclosure(12, 63, 233, 83, "member"),
      ...Array.from({ length: capacity }, (_, i) => svg("rect", {
        x: xAt(i) - 23, y: 89, width: 46, height: 34, rx: 9, class: "set-count-slot",
      })),
      trace("M245 106h13q10 0 10-10v-8"),
      svg("circle", { cx: 303, cy: 88, r: 35, class: "set-dial-track" }), dial,
      labelAt(35, 77, "Set S", "set-small-label"),
      labelAt(303, 75, "|S|", "set-small-label"),
      count, flow,
    );
    if (view.showDiagram) view.showDiagram(drawing);
    else view.stage.append(drawing);
    let tokens = [], age = 0, last = null, frame = 0, visible = false, paused = false;
    const pause = choice("Pause motion", () => {
      paused = !paused;
      pause.textContent = paused ? "Resume motion" : "Pause motion";
      schedule();
    });
    function paint(elapsed) {
      let arrived = 0;
      tokens.forEach((token, i) => {
        const phase = Math.max(0, Math.min(1, (elapsed - 220 - i * 430) / 620));
        const progress = 1 - (1 - phase) ** 3;
        if (phase === 1) arrived++;
        token.setAttribute("transform", "translate(" + (24 * Math.sin(Math.PI * progress)) + " " + (80 * progress) + ")");
        token.dataset.arrived = String(phase === 1);
      });
      const value = String(arrived);
      if (count.textContent !== value) count.textContent = value;
      dial.style.strokeDasharray = (tokens.length ? arrived / tokens.length : 0) + " 1";
      flow.style.opacity = elapsed > 5050 && elapsed < 5400 ? String(1 - (elapsed - 5050) / 350) : "1";
    }
    function tick(now) {
      frame = 0;
      if (last !== null) age = (age + now - last) % 5400;
      last = now;
      paint(age);
      if (view.root.isConnected) frame = requestAnimationFrame(tick);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      pause.hidden = motion.matches || !tokens.length;
      if (motion.matches) paint(Infinity);
      else if (!paused && visible && !document.hidden && tokens.length) frame = requestAnimationFrame(tick);
    }
    choose(view.controls, data.examples.map(example => example.label), i => {
      const { members, reason } = data.examples[i];
      tokens = members.map((label, index) => {
        const x = xAt(index);
        const token = svg("g", { class: "set-token" });
        token.append(svg("rect", { x: x - 22, y: 10, width: 44, height: 32, rx: 8 }),
          labelAt(x, 26, label, label.length > 4 ? "set-small-label" : ""));
        return token;
      });
      flow.replaceChildren(...tokens);
      age = 0;
      paint(paused || motion.matches ? Infinity : 0);
      view.result.textContent = "S = " + setText(members) + " · Cardinality: " + members.length;
      explain(view, reason, "Count each distinct element in the outer braces once.");
      schedule();
    });
    view.controls.append(pause);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: 0.08 }).observe(drawing);
    } else {
      visible = true;
      schedule();
    }
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return view.root;
  }

  function specimens(data) {
    const isMembership = data.mode === "membership";
    const samples = isMembership ? [
      { label: "Odd integers below 10", inside: ["1", "3", "5", "7", "9"], outside: ["0", "2", "10"] },
      { label: "Vowels", inside: ["a", "e", "i", "o", "u"], outside: ["b", "d", "f"] },
    ] : [
      { label: "Nested set", inside: ["1", "2", "{1, 2}", "∅"], reason: "A nested set is an element in its own right." },
      { label: "Empty set", inside: [], reason: "No element lies inside the braces." },
      { label: "Singleton", inside: ["∅"], reason: "The empty set is the one element of this singleton." },
    ];
    const view = panel(isMembership ? "Test the set boundary" : "Inspect the outer braces", "specimens", data);
    const draw = liveChart(view);
    choose(view.controls, samples.map(sample => sample.label), i => {
      const { label, inside, outside, reason } = samples[i];
      const bin = tile(label, inside, true);
      bin.classList.add("set-specimen");
      view.stage.replaceChildren(bin);
      if (outside) view.stage.append(tile("Outside the set", outside));
      view.result.textContent = setText(inside) + " · Cardinality: " + inside.length;
      explain(view, outside ? "Apply the membership rule to each candidate. Only elements that pass it are inside." : reason,
        outside ? "The universal set contains both the displayed members and the rejected candidates." : "Count distinct top-level elements for the cardinality.");
      if (outside) {
        draw(enclosure(10, 12, 300, 156), labelAt(29, 31, "U"),
          svg("ellipse", { cx: 129, cy: 94, rx: 87, ry: 61, class: "set-chart-boundary", "data-role": "member" }),
          trace("M228 41v106", "set-dashed"), labelAt(129, 53, "S"),
          ...inside.map((value, i) => {
            const x = 81 + (i % 3) * 47;
            return chip(x, 86 + Math.floor(i / 3) * 33, value, "member", { width: 34, shift: [229 - x, 0] });
          }),
          ...outside.map((value, i) => chip(269, 58 + i * 34, value, "outside", { width: 34, shift: [-32, 0] })));
      } else {
        draw(enclosure(15, 33, 290, 94, "member"), labelAt(30, 52, "S"),
          ...inside.map((value, i) => chip(160 + (i - (inside.length - 1) / 2) * 63, 85, value,
            value.startsWith("{") ? "proposed" : "member", { width: 57, height: 32, shift: [0, 14] })),
          chip(160, 149, "|S| = " + inside.length, "outside", { width: 94, height: 26 }));
      }
    });
    return view.root;
  }
  function subsets(data) {
    const view = panel(data.title || "Build a power set", "subsets", data);
    const chart = liveChart(view);
    const edit = make("div", "set-controls");
    const presets = [
      { label: "{0, 1, 2}", values: data.values || ["0", "1", "2"] },
      { label: "{∅}", values: ["∅"] },
      { label: "{∅, {2}}", values: ["∅", "{2}"] },
    ];
    function use({ values }) {
      const chosen = new Set(values);
      function draw() {
        const members = values.filter(value => chosen.has(value));
        const sizes = Array.from({ length: members.length + 1 }, () => []);
        for (let mask = 0; mask < 2 ** members.length; mask++) {
          const group = members.filter((_, i) => mask & (1 << i));
          sizes[group.length].push(setText(group));
        }
        view.stage.replaceChildren(...sizes.map((sets, size) => tile(size + " selected", sets, true)));
        view.result.textContent = "S = " + setText(members) + " · |P(S)| = 2^" + members.length + " = " + 2 ** members.length;
        explain(view, "Include or omit each element independently.",
          "Every distinct choice gives one subset. The empty choice always appears in the power set.");
        const n = members.length;
        const nextX = depth => 24 + depth * 67;
        const yAt = (depth, i) => 28 + (i + 0.5) * 140 / 2 ** depth;
        const branches = [];
        const nodes = [];
        for (let depth = 0; depth <= n; depth++) {
          for (let i = 0; i < 2 ** depth; i++) {
            const x = nextX(depth), y = yAt(depth, i);
            if (depth) {
              const fromX = nextX(depth - 1), fromY = yAt(depth - 1, Math.floor(i / 2));
              const mid = (fromX + x) / 2;
              branches.push(trace(`M${fromX} ${fromY} C${mid} ${fromY} ${mid} ${y} ${x} ${y}`,
                "set-chart-link", { "data-include": i % 2, style: "--set-branch-delay:" + (depth - 1) * 95 + "ms" }));
            }
            if (depth === n) {
              const subset = members.filter((_, bit) => i & (1 << (n - 1 - bit)));
              nodes.push(chip(x + 44, y, setText(subset), "member", { width: 84, height: 16 }));
            } else nodes.push(svg("rect", { x: x - 4, y: y - 4, width: 8, height: 8, rx: 2, class: "set-chart-node" }));
          }
        }
        chart(...branches, ...nodes, ...members.map((value, i) => labelAt(nextX(i + 1) - 15, 13, value)));
      }
      edit.replaceChildren(...values.map(value => {
        const key = choice(value, () => {
          if (chosen.has(value)) chosen.delete(value); else chosen.add(value);
          key.setAttribute("aria-pressed", String(chosen.has(value)));
          draw();
        });
        key.setAttribute("aria-pressed", "true");
        return key;
      }));
      draw();
    }
    selectCase(view.controls, "Set to explore", presets, use);
    view.controls.append(edit);
    use(presets[0]);
    return view.root;
  }
  function containment(data) {
    const view = panel("Test subset membership", "containment", data);
    const chart = liveChart(view);
    const parent = ["∅", "1", "2", "3", "4", "5", "{1}"];
    const cases = [
      { label: "Nested member", values: ["{1}"] },
      { label: "Same set", values: parent },
      { label: "Includes 6", values: ["1", "6"] },
    ];
    selectCase(view.controls, "Subset example", cases, use);
    function use({ values }) {
      const missing = values.filter(value => !parent.includes(value));
      const fits = !missing.length;
      view.stage.replaceChildren(tile("Proposed subset T", values, fits), tile("Set S", parent, true));
      view.result.textContent = fits ? (values.length === parent.length ? "T = S, so T ⊆ S." : "T ⊂ S.") : "T is not a subset of S.";
      explain(view, fits ? "Each element of T is present in S at the outer level." : "The element " + missing[0] + " is absent from S.",
        "A proper subset requires both inclusion and inequality.");
      const equal = fits && values.length === parent.length;
      const shared = parent.filter(value => values.includes(value));
      const remaining = parent.filter(value => !values.includes(value));
      const slots = (entries, left, top, columns, gap, role) => entries.map((value, i) =>
        chip(left + (i % columns) * gap, top + Math.floor(i / columns) * 31, value, role));
      chart(enclosure(10, 21, 224, 125, "member"), trace("M241 34v104", "set-dashed"),
        equal ? enclosure(15, 26, 214, 115, "equal") : enclosure(158, 62, fits ? 65 : 151, 63, "proposed"),
        labelAt(equal ? 50 : 28, 40, equal ? "S = T" : "S"),
        ...slots(equal ? parent : remaining, 43, equal ? 73 : 71, equal ? 4 : 3, equal ? 52 : 43, "member"),
        ...(!equal ? [labelAt(191, 75, "T"), ...slots(shared, fits ? 191 : 202, 102, 1, 0, "proposed")] : []),
        ...slots(missing, 273, 102, 1, 0, "outside"),
        chip(160, 165, equal ? "T = S" : fits ? "T ⊂ S" : "6 ∉ S  →  T ⊈ S", "status", { width: 170 }));
    }
    use(cases[0]);
    return view.root;
  }
  function pairs(data) {
    const view = panel(data.title || "Ordered pair grid", "pairs", data);
    const chart = liveChart(view);
    const cases = [
      { label: "Two rows, three columns", left: data.left || ["1", "2"], right: data.right || ["a", "b", "c"] },
      { label: "One row, two columns", left: ["∅"], right: ["1", "2"] },
      { label: "Empty factor", left: ["1", "2"], right: [] },
    ];
    let current = cases[0], reverse = false;
    function draw() {
      const [first, second] = reverse ? [current.right, current.left] : [current.left, current.right];
      view.stage.replaceChildren(...first.map(x => tile(x + " first", second.map(y => "(" + x + ", " + y + ")"), true)));
      if (!first.length || !second.length) view.stage.replaceChildren(tile("No ordered pairs", ["∅"]));
      view.result.textContent = first.length + " × " + second.length + " = " + (first.length * second.length) + " ordered pairs";
      explain(view, "Take the first coordinate from the left factor and the second from the right factor.",
        "The Cartesian product is empty when either factor has no element to supply.");
      chart(labelAt(160, 20, reverse ? "B × A" : "A × B"), trace("M60 46v99m0-83h244", "set-axis"),
        ...second.map((_, i) => trace(`M${100 + i * 83} 60v72`, "set-dashed")),
        ...second.map((y, i) => labelAt(100 + i * 83, 50, y)),
        ...first.flatMap((x, i) => [labelAt(35, 80 + i * 34, x),
          ...second.map((y, j) => chip(100 + j * 83, 80 + i * 34, "(" + x + ", " + y + ")", "member", { width: 69 }))]),
        ...(!first.length || !second.length ? [labelAt(160, 151, "∅")] : []));
    }
    selectCase(view.controls, "Factors", cases, value => { current = value; draw(); });
    choose(view.controls, ["A × B", "B × A"], i => { reverse = i === 1; draw(); });
    return view.root;
  }

  const buckets = [
    ["10", "A only"], ["11", "Both"], ["01", "B only"], ["00", "Outside both"],
  ];
  const membership = bits => [...bits].map(bit => bit === "1");
  const twoSetSlots = {
    "10": [[78, 67], [101, 67], [78, 90], [101, 90], [78, 113], [101, 113]],
    "11": [[143, 68], [143, 90], [143, 112]],
    "01": [[185, 67], [208, 67], [185, 90], [208, 90], [185, 113], [208, 113]],
    "00": [[42, 22], [83, 22], [124, 22], [165, 22], [206, 22], [247, 22], [42, 157], [83, 157], [206, 157], [247, 157]],
  };
  const threeSetNames = {
    "000": "Outside all", "001": "C only", "010": "B only", "011": "B and C only",
    "100": "A only", "101": "A and C only", "110": "A and B only", "111": "All three",
  };
  function classify(data) {
    const ledger = data.mode === "ledger";
    const view = panel(data.title || (ledger ? "Membership ledger" : "Sort by membership"), ledger ? "ledger" : "regions", data);
    const keys = data.operations || Object.keys(operations);
    const showDiagram = data.diagram === "membership";
    const bucketGrid = make("div", "set-buckets");
    const diagram = showDiagram ? vennDrawing(2) : null;
    const numbers = showDiagram ? svg("g", {}) : null;
    if (diagram) {
      diagram.drawing.append(numbers);
      view.stage.classList.add("set-membership");
      view.stage.append(bucketGrid);
      if (view.showDiagram) view.showDiagram(diagram.drawing);
      else view.stage.prepend(diagram.drawing);
    }
    let left = new Set(examples[0].a), right = new Set(examples[0].b), index = 0;
    const previousPositions = new Map();
    const editor = make("div", "set-controls");
    function draw() {
      const [name, includes, reason] = operations[keys[index]];
      const groups = buckets.map(([bits, label]) => {
        const [inA, inB] = membership(bits);
        return { bits, label, active: includes(inA, inB),
          values: universe.filter(value => left.has(value) === inA && right.has(value) === inB) };
      });
      const cards = groups.map(({ bits, label, values, active }) => {
        const card = tile(label, values, active);
        card.dataset.region = bits;
        return card;
      });
      if (diagram) {
        bucketGrid.replaceChildren(...cards);
        diagram.shade(groups.filter(group => group.active).map(group => group.bits));
        numbers.replaceChildren(...groups.map(({ bits, values, active }) => {
          const group = svg("g", { "data-region": bits, "data-active": active });
          group.append(...values.map((value, i) => {
            const [x, y] = twoSetSlots[bits][i];
            const [oldX, oldY] = previousPositions.get(value) || [x, y];
            previousPositions.set(value, [x, y]);
            const token = svg("g", { class: "set-venn-token",
              "data-moving": String(x !== oldX || y !== oldY),
              style: `--set-x:${oldX - x}px;--set-y:${oldY - y}px` });
            token.append(svg("rect", { x: x - 10, y: y - 12, width: 20, height: 16, rx: 5 }),
              svg("text", { x, y, "text-anchor": "middle", class: "set-venn-number" }, value));
            return token;
          }));
          return group;
        }));
      } else view.stage.replaceChildren(...cards);
      const selected = groups.filter(group => group.active).flatMap(group => group.values).sort((a, b) => a - b);
      view.result.textContent = name + " = " + setText(selected);
      explain(view, "Sort U by membership using A = " + setText([...left].sort((a, b) => a - b)) +
        " and B = " + setText([...right].sort((a, b) => a - b)) + ".", reason,
        ...(diagram ? ["The Venn diagram and the matching boxes show the same elements. Each element stays inside the universal set U."] : []));
    }
    function updateEditor() {
      if (!ledger) return;
      editor.replaceChildren(...[["A", left], ["B", right]].map(([label, set]) => {
        const key = choice("Toggle 3 in " + label, () => {
          if (set.has(3)) set.delete(3); else set.add(3);
          key.setAttribute("aria-pressed", String(set.has(3)));
          draw();
        });
        key.setAttribute("aria-pressed", String(set.has(3)));
        return key;
      }));
    }
    selectCase(view.controls, "Example", examples, ({ a, b }) => {
      left = new Set(a); right = new Set(b); updateEditor(); draw();
    });
    choose(view.controls, keys.map(key => operations[key][0]), i => { index = i; draw(); });
    if (ledger) view.controls.append(editor);
    updateEditor();
    return view.root;
  }

  function register(data) {
    const view = panel(data.title || "Membership register", "register", data);
    const chart = liveChart(view);
    const cases = [
      { label: "Odd numbers and B", a: [1, 3, 5, 7, 9], b: [1, 2, 3, 5, 7, 9, 10] },
      ...examples,
    ];
    const commands = [
      ["OR", (a, b) => a | b, "Write 1 when either input bit is 1."],
      ["AND", (a, b) => a & b, "Write 1 only when both input bits are 1."],
      ["B AND NOT A", (a, b) => b & (1 - a), "Start with a 1 in B and require a 0 in A."],
      ["NOT A", a => 1 - a, "Flip each bit of A inside the fixed universal set."],
    ];
    let current = cases[0], index = 0;
    function draw() {
      const a = universe.map(x => Number(current.a.includes(x)));
      const b = universe.map(x => Number(current.b.includes(x)));
      const [label, operation, reason] = commands[index];
      const out = a.map((bit, i) => operation(bit, b[i]));
      view.stage.replaceChildren(...[["U", universe], ["A", a], ["B", b], [label, out]].map(([name, bits], i) => {
        const row = make("div", "set-bit-row");
        row.append(make("b", "", name), ...bits.map(bit => {
          const cell = make("span", "", bit);
          if (i === 3) cell.dataset.value = String(bit);
          return cell;
        }));
        return row;
      }));
      view.result.textContent = "Output bit string: " + out.join("");
      const firstOne = out.indexOf(1);
      explain(view, "Align the two bit strings with the same positions in U.", reason,
        firstOne === -1 ? "No position passes the test." : "At position " + universe[firstOne] +
          ", A is " + a[firstOne] + " and B is " + b[firstOne] + ". This position produces 1.");
      chart(labelAt(160, 19, label), trace("M51 127h253", "set-axis"),
        ...out.map((bit, i) => trace(`M${69 + i * 24.2} 41v103`, bit ? "set-readout-wire" : "set-dashed")),
        ...[["U", universe], ["A", a], ["B", b], ["Result", out]].flatMap(([name, values], row) =>
          [labelAt(29, 49 + row * 32, name),
            ...values.map((value, col) => chip(69 + col * 24.2, 49 + row * 32, value,
              row === 3 && value === 1 ? "member" : "", { width: 21 }))]));
    }
    selectCase(view.controls, "Register example", cases, value => { current = value; draw(); });
    choose(view.controls, commands.map(([name]) => name), i => { index = i; draw(); });
    return view.root;
  }

  let vennId = 0;
  function vennDrawing(size) {
    const drawing = svg("svg", { viewBox: "0 0 286 172", "aria-hidden": "true", class: "set-venn-art" });
    const two = size === 2;
    const circles = two ? [[105, 90], [181, 90]] : [[108, 68], [178, 68], [143, 116]];
    const circle = (i, attributes = {}) => svg("circle", { cx: circles[i][0], cy: circles[i][1], r: two ? 60 : 49, ...attributes });
    const bounds = { x: 7, y: 6, width: 272, height: 160 };
    const defs = svg("defs", {});
    const prefix = "sets-venn-" + ++vennId;
    circles.forEach((_, i) => {
      const clip = svg("clipPath", { id: prefix + "-inside-" + i });
      clip.append(circle(i));
      defs.append(clip);
    });
    drawing.append(defs, svg("rect", { ...bounds, rx: 14, class: "set-universe" }));
    const regions = Array.from({ length: 2 ** size }, (_, i) => {
      const bits = i.toString(2).padStart(size, "0");
      const id = prefix + "-" + bits;
      const mask = svg("mask", { id, maskUnits: "userSpaceOnUse", ...bounds });
      mask.append(svg("rect", { ...bounds, fill: "white" }));
      for (const [j, bit] of [...bits].entries()) if (bit === "0") mask.append(circle(j, { fill: "black" }));
      defs.append(mask);
      const region = svg("g", { class: "set-shaded", "data-region": bits, mask: "url(#" + id + ")" });
      let layer = region;
      for (const [j, bit] of [...bits].entries()) if (bit === "1") {
        const clip = svg("g", { "clip-path": "url(#" + prefix + "-inside-" + j + ")" });
        layer.append(clip);
        layer = clip;
      }
      layer.append(svg("rect", { ...bounds, rx: 14 }));
      drawing.append(region);
      return region;
    });
    circles.forEach((_, i) => {
      drawing.append(
        circle(i, { class: "set-contour", "data-set": i }),
        circle(i, { class: "set-venn-flow", "data-set": i, pathLength: 1 }),
      );
    });
    const labels = two ? [["U", 19, 24], ["A", 61, 99], ["B", 225, 99]] :
      [["U", 17, 24], ["A", 44, 75], ["B", 238, 75], ["C", 215, 149]];
    for (const [label, x, y] of labels) {
      drawing.append(chip(x, y - 4, label, "tag", { width: 18, height: 15, shift: [0, 0] }));
    }
    return {
      drawing,
      shade(active) {
        for (const region of regions) region.dataset.active = String(active.includes(region.dataset.region));
      },
    };
  }

  function venn(data) {
    const view = panel(data.title || "Read a Venn region", "diagram", data);
    const diagram = vennDrawing(3);
    view.stage.classList.add("set-venn");
    if (view.showDiagram) view.showDiagram(diagram.drawing);
    else view.stage.append(diagram.drawing);
    const progress = make("div", "set-controls set-venn-steps");
    view.stage.after(progress);
    const regionList = make("ul", "set-region-key");
    if (data.diagram === "regions") view.result.before(regionList);
    let current, pending, stepKeys = [];
    function show(i) {
      const step = current.steps[i];
      diagram.shade(step.regions);
      if (data.diagram === "regions") {
        regionList.replaceChildren(...step.regions.map(bits => {
          const item = make("li", "", threeSetNames[bits]);
          item.dataset.region = bits;
          return item;
        }));
      }
      stepKeys.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      view.result.textContent = current.expression + " · Step " + (i + 1) + " of " + current.steps.length;
      explain(view, ...current.steps.slice(0, i + 1).map(item => item.explain));
    }
    function use(example) {
      clearTimeout(pending);
      current = example;
      stepKeys = example.steps.map((_, i) => choice("Step " + (i + 1), () => { clearTimeout(pending); show(i); }));
      const replay = choice("Replay steps", () => {
        clearTimeout(pending);
        function next(i) {
          show(i);
          if (i + 1 < current.steps.length) pending = setTimeout(() => next(i + 1), 1250);
        }
        next(0);
      });
      progress.replaceChildren(...stepKeys, replay);
      show(example.steps.length - 1);
    }
    // Older saved content can still show its original B-only region during rollout.
    const cases = data.examples || [{
      label: "B only", expression: "B − (A ∪ C)",
      steps: [{ regions: ["010"], explain: "Keep the part of B that is outside both A and C." }],
    }];
    selectCase(view.controls, "Venn example", cases, use);
    use(cases[0]);
    return view.root;
  }

  function identity(data) {
    const view = panel("Compare membership outputs", "identity", data);
    const inputs = [true, false, true];
    const cases = [
      { label: "Distributive law", side: ["A ∩ (B ∪ C)", "(A ∩ B) ∪ (A ∩ C)"],
        evaluate: (a, b, c) => [a && (b || c), (a && b) || (a && c)],
        steps: ["On the left find B ∪ C, then intersect with A.", "On the right calculate each intersection and take their union."] },
      { label: "De Morgan’s law", side: ["(A ∩ B)ᶜ", "Aᶜ ∪ Bᶜ"],
        evaluate: (a, b) => [!(a && b), !a || !b],
        steps: ["On the left find A ∩ B and reverse that membership bit.", "On the right take each complement first, then use union."] },
      { label: "Absorption law", side: ["A ∪ (A ∩ B)", "A"],
        evaluate: (a, b) => [a || (a && b), a],
        steps: ["On the left find A ∩ B. Any element it contains is already in A.", "The union adds no new member. The right-hand membership is simply A."] },
    ];
    const positions = {
      ...Object.fromEntries(Object.entries(twoSetSlots).map(([bits, slots]) => [bits, slots[0]])),
      "000": [240, 130], "001": [143, 137], "010": [203, 62], "011": [175, 102],
      "100": [82, 62], "101": [111, 102], "110": [143, 52], "111": [143, 88],
    };
    const comparison = data.diagram === "comparison";
    const diagrams = comparison ? [vennDrawing(2), vennDrawing(3)] : [];
    const spotlight = comparison ? svg("g", { class: "set-spotlight" }) : null;
    if (spotlight) spotlight.append(
      svg("circle", { r: 8, class: "set-spotlight-ring" }),
      svg("circle", { r: 4, class: "set-spotlight-dot" }),
    );
    const results = make("div", "set-buckets");
    if (comparison) view.stage.classList.add("set-membership");
    let current = cases[0];
    const bitKeys = ["A", "B", "C"].map((label, i) => choice(label, () => { inputs[i] = !inputs[i]; draw(); }));
    function draw() {
      const outputs = current.evaluate(...inputs);
      bitKeys.forEach((key, i) => {
        key.hidden = i >= current.evaluate.length;
        key.textContent = "ABC"[i] + " = " + Number(inputs[i]);
        key.setAttribute("aria-pressed", String(inputs[i]));
      });
      const tiles = outputs.map((bit, i) => tile(current.side[i], [Number(bit)], bit));
      if (comparison) {
        const size = current.evaluate.length;
        const diagram = diagrams[size - 2];
        const active = Array.from({ length: 2 ** size }, (_, i) => i.toString(2).padStart(size, "0"))
          .filter(bits => current.evaluate(...membership(bits)).every(Boolean));
        const selected = inputs.slice(0, size).map(Number).join("");
        diagram.shade(active);
        const [x, y] = positions[selected];
        spotlight.style.transform = `translate(${x}px, ${y}px)`;
        spotlight.dataset.region = selected;
        diagram.drawing.append(spotlight);
        results.replaceChildren(...tiles);
        if (view.showDiagram) {
          if (results.parentNode !== view.stage) view.stage.append(results);
          view.showDiagram(diagram.drawing);
        } else if (view.stage.firstChild !== diagram.drawing) view.stage.replaceChildren(diagram.drawing, results);
      } else view.stage.replaceChildren(...tiles);
      view.result.textContent = "Both sides give " + Number(outputs[0]) + " on this membership row.";
      explain(view, ...current.steps, "A membership table proves the set identity by checking every row.",
        ...(comparison ? ["The Venn diagram shades the regions both sides include. The dot marks the current membership row."] : []));
    }
    selectCase(view.controls, "Set identity", cases, value => { current = value; draw(); });
    view.controls.append(...bitKeys);
    draw();
    return view.root;
  }

  function visual(data) {
    switch (data.mode) {
      case "assembly": return assembly(data);
      case "collection": case "membership": return specimens(data);
      case "containment": return containment(data);
      case "subsets": return subsets(data);
      case "pairs": return pairs(data);
      case "regions": case "ledger": return classify(data);
      case "register": return register(data);
      case "region-proof": return venn(data);
      case "identity": return identity(data);
      default: return specimens(data);
    }
  }
  window.ForlabCourseStudy = {
    ...study,
    blocks: { ...study.blocks, setLab: visual },
    illustration(data) {
      if (data.kind !== "sets") return study.illustration(data);
      const figure = make("figure", "dm-visual set-visual");
      if (isLesson) figure.classList.add("set-visual-live");
      const art = make("div", "set-art");
      const caption = make("figcaption", "");
      caption.append(make("p", "", data.caption));
      study.captionBadge(caption, data.kind);
      art.append(visual(data));
      figure.append(art, caption);
      if (data === window.LECTURE?.cover) {
        figure.classList.add("dm-hero-visual");
        queueMicrotask(() => {
          figure.parentElement?.querySelector(".intro")?.after(figure);
        });
      }
      return study.watch(figure);
    },
  };
})();
