  /* Where to put the reader once the sections exist (they are built after the page has loaded, so the browser's
     own jump to "#sN", or its own scroll restore on a refresh, finds an empty page):
     - a refresh, or Back / Forward: exactly where they were, measured from the section they were reading
     - otherwise a "#sN" address (the Continue link on the lecture list): that section, or the nearest shown one
     - or "#quiz" (Take the final quiz, on the summary page): the final quiz */
  var POS_KEY = "forlab:pos:" + location.pathname;
  function readPos() { try { return JSON.parse(sessionStorage.getItem(POS_KEY) || "null"); } catch (err) { return null; } }
  function sectionAtTop() {
    var all = app.querySelectorAll(".scene, .quiz-sec"), line = 90, pick = null;
    for (var i = 0; i < all.length; i++) {
      if (all[i].offsetParent === null) continue;
      var r = all[i].getBoundingClientRect();
      if (r.top <= line) pick = all[i]; else break;
    }
    return pick;
  }
  function savePos() {
    var sec = sectionAtTop();
    var rec = sec ? { id: sec.id, dy: Math.round(window.pageYOffset - (sec.getBoundingClientRect().top + window.pageYOffset)) } : { id: null, y: Math.round(window.pageYOffset) };
    try { sessionStorage.setItem(POS_KEY, JSON.stringify(rec)); } catch (err) { /* storage blocked */ }
  }
  if (L.scenes && L.scenes.length && !window.__forlabPosWired) {
    window.__forlabPosWired = true;
    var posT = null;
    window.addEventListener("scroll", function () { clearTimeout(posT); posT = setTimeout(savePos, 150); }, { passive: true });
    window.addEventListener("pagehide", savePos);
  }
  var nav = (window.performance && performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || null;
  var again = nav ? (nav.type === "reload" || nav.type === "back_forward") : (window.performance && performance.navigation && (performance.navigation.type === 1 || performance.navigation.type === 2));
  var was = again ? readPos() : null, wasEl = was && was.id ? document.getElementById(was.id) : null;
  var arrived = location.hash.match(/^#s(\d+)$/), landing = null, extra = 0;
  if (was && (!was.id || (wasEl && wasEl.offsetParent !== null))) { landing = wasEl; extra = was.id ? was.dy : was.y; }
  else if (arrived) { landing = shownFrom(+arrived[1]); extra = -76; }
  else if (location.hash === "#quiz") { landing = document.getElementById("quiz"); extra = -76; }
  if ((landing || (was && !was.id)) && L.scenes && L.scenes.length) {
    if (history.scrollRestoration) history.scrollRestoration = "manual";
    var moved = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) {
      window.addEventListener(t, function () { moved = true; }, { once: true, passive: true });
    });
    var land = function () {
      if (moved) return;
      var top = (landing ? landing.getBoundingClientRect().top + window.pageYOffset : 0) + extra;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    };
    land();
    requestAnimationFrame(land);
    setTimeout(land, 250);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(land);
  }
  /* a "#sN" typed or followed on this page that points at a hidden section */
  window.addEventListener("hashchange", function () {
    var m = location.hash.match(/^#s(\d+)$/), want = m && document.getElementById("s" + m[1]);
    if (!want || want.offsetParent !== null) return;
    var to = shownFrom(+m[1]);
    if (to) to.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  });
})();
