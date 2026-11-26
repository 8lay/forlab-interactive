  /* ------------------------------------------------------------------ helpers */
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  /* {{words}} in a lecture's text: an extra explanation the owner added, in its own colour (ex-in, lecture.css) */
  function notes(html) {
    if (typeof html !== "string") return html;
    if (html.indexOf("{{") !== -1) html = html.replace(/\{\{([\s\S]+?)\}\}/g, "<span class='ex-in'>$1</span>");
    if (html.indexOf("[[") === -1) return html;
    return html.replace(/\[\[([\s\S]+?)::([\s\S]+?)\]\]/g, function (_, text, note) {
      return '<span class="mn" tabindex="0" role="button" aria-label="' + esc(text.replace(/<[^>]+>/g, "")) + ' (study note)" data-note="' + esc(note) + '">' + text + "</span>";
    });
  }
  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = notes(html);
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function stagger(nodes, step, base) {
    each(nodes, function (n, i) {
      n.classList.add("rv");
      n.style.setProperty("--d", Math.min((base || 0) + i * (step || 60), 600) + "ms");
    });
  }
  function bullets(items) {
    var ul = h("ul", "bullets");
    items.forEach(function (t) { add(ul, h("li", null, t)); });
    return ul;
  }
  /* a number for a badge: Arabic-Indic digits (١ ٢ ٣) on an Arabic page. Only badges: the lecture's own numbers
     (years, laws, figures) keep the digits the lecture uses. */
  function badgeNum(n) { return S.lang === "ar" ? String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : String(n); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function button(cls, html) { var b = h("button", cls, html); b.type = "button"; return b; }

