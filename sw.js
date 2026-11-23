/* Forlab service worker. It keeps nothing: when there is no connection, any page that is opened shows one plain
   screen asking the reader to reconnect, instead of an old saved copy of the site. The same file is served by
   forlab.me and interactive.forlab.me. */
const OFFLINE = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" href="/favicon.png">
<title>You're offline · ForLab</title>
<style>
  :root { --bg:#f6f5f1; --card:#fff; --text:#1b2230; --muted:#667085; --line:#e2dfd6; --accent:#2457d6; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0f1420; --card:#171e2d; --text:#e8ecf4; --muted:#9aa5b8; --line:#283246; --accent:#6f9bff; } }
  html.dark { --bg:#0f1420; --card:#171e2d; --text:#e8ecf4; --muted:#9aa5b8; --line:#283246; --accent:#6f9bff; }
  * { box-sizing:border-box; }
  html, body { height:100%; margin:0; }
  body { display:grid; place-items:center; padding:24px; background:var(--bg); color:var(--text);
    font:16px/1.55 "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; overflow:hidden;
    -webkit-user-select:none; user-select:none; }
  .card { width:min(400px, 100%); padding:30px 26px; text-align:center; background:var(--card); border:1px solid var(--line); border-radius:16px; }
  .icon { width:52px; height:52px; margin:0 auto 16px; display:grid; place-items:center; border-radius:50%; border:1px solid var(--line); color:var(--muted); }
  h1 { margin:0 0 8px; font-size:1.25rem; letter-spacing:-.01em; }
  p { margin:0; color:var(--muted); }
  .dot { display:inline-block; width:7px; height:7px; margin-right:7px; border-radius:50%; background:var(--accent); vertical-align:1px; animation:pulse 1.6s ease-in-out infinite; }
  .wait { margin-top:18px; font-size:.88rem; }
  @keyframes pulse { 50% { opacity:.25; } }
  @media (prefers-reduced-motion: reduce) { .dot { animation:none; } }
</style>
</head>
<body>
  <main class="card" role="alert">
    <div class="icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/><path d="M3 3l18 18"/></svg></div>
    <h1>You're offline</h1>
    <p>Turn on Wi-Fi or mobile data to keep studying.</p>
    <p class="wait"><span class="dot" aria-hidden="true"></span>This page opens by itself when you're back online.</p>
  </main>
  <script>
    try { var t = (document.cookie.match(/(?:^|; )forlab_theme=([^;]*)/) || [])[1]; if (t && /"theme":"(dark|midnight)"/.test(decodeURIComponent(t))) document.documentElement.className = "dark"; } catch (e) {}
    function retry() { if (navigator.onLine) location.reload(); }
    window.addEventListener("online", retry);
    setInterval(retry, 4000);
  </script>
</body>
</html>`;

function offlinePage() {
  return new Response(OFFLINE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    /* nothing is kept: remove anything an older version may have stored */
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  if (self.navigator && self.navigator.onLine === false) {
    event.respondWith(offlinePage());
    return;
  }
  event.respondWith(fetch(event.request).catch(offlinePage));
});
