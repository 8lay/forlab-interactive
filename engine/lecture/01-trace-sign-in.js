  /* ------------------------------------------------------------------ the owner's trace tool: sign-in */
  var TRACE_KEY = "forlab_trace";
  function readTrace() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TRACE_KEY) || "null");
      return t && typeof t.token === "string" && Array.isArray(t.users) && t.exp > Date.now() ? t : null;
    } catch (e) { return null; }
  }
  function traceGate() {
    /* opened from the admin page: the admin token arrives in the address fragment, which never reaches a server */
    var handed = location.hash.match(/^#t=([^&]+)/);
    if (handed) {
      var token = decodeURIComponent(handed[1]);
      history.replaceState(null, "", location.pathname + location.search);
      gateShell("<h1>Trace a screenshot</h1><p>Opening the trace tool…</p>");
      fetch(API_BASE + "/api/admin/marks", { headers: { Authorization: "Bearer " + token } })
        .then(function (r) { return r.json().then(function (m) { if (!r.ok) throw new Error(m.error || "Could not load accounts"); return m; }); })
        .then(function (m) { sessionStorage.setItem(TRACE_KEY, JSON.stringify({ token: token, users: m.users || [], exp: Date.now() + 7 * 3600 * 1000 })); location.reload(); })
        .catch(function () { traceForm(); });
      return;
    }
    traceForm();
  }
  function traceForm() {
    gateShell("<h1>Trace a screenshot</h1><p>Owner only. Sign in with the admin account used for the messages dashboard.</p>" +
      "<form class='gate-form' id='traceForm'><label>Username<input name='username' autocomplete='username' required></label>" +
      "<label>Password<input name='password' type='password' autocomplete='current-password' required></label>" +
      "<p class='gate-err' role='alert' hidden></p><div class='gate-row'><button class='btn' type='submit'>Open the trace tool</button></div></form>");
    var form = document.getElementById("traceForm"), err = form.querySelector(".gate-err");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.hidden = true;
      var btn = form.querySelector("button"); btn.disabled = true;
      var fail = function (msg) { err.textContent = msg; err.hidden = false; btn.disabled = false; };
      fetch(API_BASE + "/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: form.username.value, password: form.password.value }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Could not sign in"); return j; }); })
        .then(function (j) {
          return fetch(API_BASE + "/api/admin/marks", { headers: { Authorization: "Bearer " + j.token } })
            .then(function (r) { return r.json().then(function (m) { if (!r.ok) throw new Error(m.error || "Could not load accounts"); return { token: j.token, users: m.users || [], exp: Date.now() + Math.max(60, (+j.expiresIn || 3600) - 60) * 1000 }; }); });
        })
        .then(function (t) { sessionStorage.setItem(TRACE_KEY, JSON.stringify(t)); location.reload(); })
        .catch(function (x) { fail(x && x.message ? x.message : "Could not reach the server"); });
    });
  }

