  /* ------------------------------------------------------------------ hidden marks
     In every paragraph and list item with enough words, one ordinary space between two words is replaced by a
     slightly wider space (U+2004). Which space depends on a per-user seed from the server, so a screenshot, a
     photo or copied text shows whose account it came from. The words themselves never change. Positions are
     counted on the element's whole text, so notes, Find highlights and study-note spans do not move them. */
  var WIDE = "\u2004", MIN_GAPS = 6;
  function markTargets() {
    return Array.prototype.filter.call(app.querySelectorAll(".scene p, .scene li"), function (e) { return !(e.tagName === "LI" && e.querySelector("p")); });
  }
  function gapsOf(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n, nodes = [], full = "";
    while ((n = w.nextNode())) { nodes.push({ n: n, at: full.length }); full += n.nodeValue; }
    var list = [];
    for (var i = 1; i < full.length - 1; i++) {
      var c = full.charAt(i);
      if ((c === " " || c === WIDE) && /\S/.test(full.charAt(i - 1)) && /\S/.test(full.charAt(i + 1))) list.push(i);
    }
    return { nodes: nodes, list: list, full: full };
  }
  function nodeAt(g, pos) {
    for (var k = g.nodes.length - 1; k >= 0; k--) if (g.nodes[k].at <= pos && pos < g.nodes[k].at + g.nodes[k].n.nodeValue.length) return { n: g.nodes[k].n, o: pos - g.nodes[k].at };
    return null;
  }
  function setChar(g, pos, ch) {
    var t = nodeAt(g, pos);
    if (t && t.n.nodeValue.charAt(t.o) !== ch) t.n.nodeValue = t.n.nodeValue.slice(0, t.o) + ch + t.n.nodeValue.slice(t.o + 1);
  }
  function fnv(str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function gapIndex(seed, idx, count) { return fnv(seed + "|" + L.code + "|" + idx) % count; }
  /* seed null: plain spaces everywhere; otherwise one wide space per element, at that seed's place */
  function setMarks(seed) {
    var out = [];
    markTargets().forEach(function (e, idx) {
      var g = gapsOf(e);
      if (g.list.length < MIN_GAPS) return;
      var pick = seed ? g.list[gapIndex(seed, idx, g.list.length)] : -1;
      g.list.forEach(function (pos) { setChar(g, pos, pos === pick ? WIDE : " "); });
      if (pick !== -1) out.push({ e: e, g: g, pos: pick });
    });
    return out;
  }

