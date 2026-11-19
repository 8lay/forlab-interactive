/* Builds everything on this site that lists the lectures, from one file: subjects/1904102/course.json.

     node tools/build-course.mjs           write the files
     node tools/build-course.mjs --check   change nothing; exit 1 if a file is out of date

   From course.json it writes:
     - lecture-x-y/index.html and lecture-x-y/extra-quiz/index.html for every lecture (new ones are created)
     - lecture-x-y/summary/index.html for every lecture with a "summary" (its title word and screen lines)
     - the week-by-week list on subjects/1904102/index.html (between the "lectures" markers) and its "0 of N"
     - the lecture codes in subjects/index.html (progress on the subjects page) and in the engine's Find
       (assets/lecture/12-find.js), then rebuilds assets/lecture.js from its parts
   The lecture content itself is not here: it is in the forlab repository (content/1904102/), served by the API.
   Its checker (node tools/check-content.mjs there) gives the numbers course.json needs for each lecture. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUB = path.join(root, "subjects/1904102");
const check = process.argv.includes("--check");
const course = JSON.parse(fs.readFileSync(path.join(SUB, "course.json"), "utf8"));
const L = course.lectures;

/* ---------------------------------------------------------------- the catalogue must make sense */
const problems = [];
const seen = new Set();
L.forEach((x, i) => {
  const where = `course.json lecture ${i + 1} (${x.code || "no code"})`;
  if (!/^\d+\.\d+$/.test(x.code || "")) problems.push(`${where}: code must look like 4.2`);
  if (seen.has(x.code)) problems.push(`${where}: the code is used twice`);
  seen.add(x.code);
  if (x.code && +x.code.split(".")[0] !== x.week) problems.push(`${where}: week ${x.week} does not match the code`);
  for (const k of ["short", "title", "blurb"]) if (typeof x[k] !== "string" || !x[k].trim()) problems.push(`${where}: "${k}" is missing`);
  for (const k of ["requiredSections", "summarySection", "quizQuestions"]) if (!Number.isInteger(x[k]) || x[k] < 1) problems.push(`${where}: "${k}" must be a whole number (see check-content.mjs in forlab)`);
  if (i && compare(L[i - 1].code, x.code) >= 0) problems.push(`${where}: lectures must be in order (after ${L[i - 1].code})`);
  if (x.summary !== undefined) {
    if (!/^[A-Z]{4,9}$/.test(x.summary.word || "")) problems.push(`${where}: summary.word must be 4 to 9 capital letters`);
    if (!Array.isArray(x.summary.screen) || x.summary.screen.length !== 3 || x.summary.screen.some((t) => typeof t !== "string" || !t || t.length > 9)) problems.push(`${where}: summary.screen must be three short lines (up to 9 characters each)`);
  }
});
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
function compare(a, b) { const [a1, a2] = a.split(".").map(Number), [b1, b2] = b.split(".").map(Number); return a1 - b1 || a2 - b2; }

const slug = (code) => "lecture-" + code.replace(".", "-");
const json = (o) => JSON.stringify(o);

/* ---------------------------------------------------------------- the files */
const out = new Map(); /* path → wanted content */

for (const x of L) {
  out.set(path.join(SUB, slug(x.code), "index.html"), `<!doctype html>
<html lang="en" data-progress="efc">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Lecture ${x.code} — English for Computing — Forlab</title>
  <link rel="stylesheet" href="../assets/lecture.css">
</head>
<body>
  <div id="app"></div>
  <noscript><p style="padding:40px;text-align:center">This interactive lecture needs JavaScript. Please enable it and reload the page.</p></noscript>
  <script>window.LECTURE_META = ${json({ code: x.code, week: x.week, short: x.short, title: x.title })};</script>
  <script src="../assets/lecture.js"></script>
</body>
</html>
`);
  out.set(path.join(SUB, slug(x.code), "extra-quiz", "index.html"), `<!doctype html>
<html lang="en" data-progress="efc">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Extra quiz · Lecture ${x.code} — Forlab</title>
  <link rel="stylesheet" href="../../assets/lecture.css">
  <link rel="stylesheet" href="../../assets/extra.css">
</head>
<body>
  <div id="app"></div>
  <noscript><p style="padding:40px;text-align:center">The extra quiz needs JavaScript. Please enable it and reload the page.</p></noscript>
  <script>window.EXTRA_META = ${json({ code: x.code, short: x.short })};</script>
  <script src="../../assets/extra.js"></script>
</body>
</html>
`);
}


/* the animated summary page of each lecture that has one (course.json "summary": the title word and the three lines
   on the computer's screen); its styles and code are shared (assets/summary.css, assets/summary.js), and what it
   shows comes from the lecture's summaryDeck, behind sign-in like the lecture */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function title(x) {
  const w = x.summary.word, cap = w[0] + w.slice(1).toLowerCase();
  /* the fourth letter arrives lying on its back, then stands up; the letters after it wait for it */
  const letters = w.split("").map((c, i) => `<span class="ch${i === 3 ? " flat" : ""}" style="--i:${i < 3 ? i : i === 3 ? 3 : i + 7}">${esc(c)}</span>`).join("");
  return `    <h1 class="title" aria-label="${esc(cap)}, Lecture ${x.code}">
      <span class="word" aria-hidden="true" style="--len:${w.length}">${letters}</span>
      <span class="sfx" aria-hidden="true"><i class="tdot"></i><span>${x.code}</span></span>
    </h1>`;
}
function screen(x) {
  return x.summary.screen.map((t, i) => `        <text class="screen-text" x="44" y="${92 + i * 28}" fill="#8cf5a8">${esc(t)}${i === 2 ? '<tspan class="blink">_</tspan>' : ""}</text>`).join("\n");
}
for (const x of L.filter((l) => l.summary)) {
  out.set(path.join(SUB, slug(x.code), "summary", "index.html"), `<!doctype html>
<html lang="en" data-loader="off">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Lecture ${x.code} summary — Forlab</title>
  <link rel="stylesheet" href="../../assets/summary.css">
</head>
<body>
  <header>
    <a class="brand" href="https://forlab.me" aria-label="Forlab home"><span class="logo">For<i>Lab</i>.</span></a>
    <span class="brand" aria-hidden="false"><i class="sep" aria-hidden="true"></i><span class="what">Lecture ${x.code} <small>summary</small></span><i class="rd" aria-hidden="true"></i></span>
    <a class="back" href="../"><span class="long">Back to the lecture</span><span class="short">Lecture</span></a>
  </header>

  <section class="hero" id="hero" aria-label="Lecture ${x.code} summary: ${esc(x.short)}">
    <div class="floor" aria-hidden="true"></div>

${title(x)}

    <!-- a stool with an abacus: counting before computers -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <defs>
          <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e6b77c"/><stop offset="1" stop-color="#c98f52"/></linearGradient>
          <linearGradient id="pinkf" x1="0" x2="1"><stop offset="0" stop-color="#ff9cc0"/><stop offset="1" stop-color="#f27aa6"/></linearGradient>
        </defs>
        <ellipse cx="110" cy="296" rx="96" ry="6" fill="rgba(60,40,10,.18)"/>
        <rect x="38" y="168" width="16" height="126" rx="4" fill="#c58a4c"/>
        <rect x="166" y="168" width="16" height="126" rx="4" fill="#c58a4c"/>
        <rect x="102" y="168" width="16" height="122" rx="4" fill="#b67d42"/>
        <rect x="46" y="236" width="128" height="10" rx="3" fill="#b67d42"/>
        <rect x="18" y="150" width="184" height="22" rx="8" fill="url(#wood)"/>
        <rect x="18" y="150" width="184" height="6" rx="3" fill="#f0c890"/>
        <!-- the abacus -->
        <rect x="36" y="140" width="10" height="12" rx="2" fill="#d9648e"/><rect x="174" y="140" width="10" height="12" rx="2" fill="#d9648e"/>
        <rect x="38" y="30" width="144" height="114" rx="10" fill="none" stroke="url(#pinkf)" stroke-width="12"/>
        <g stroke="#c9b8a6" stroke-width="3"><line x1="44" y1="58" x2="176" y2="58"/><line x1="44" y1="80" x2="176" y2="80"/><line x1="44" y1="102" x2="176" y2="102"/><line x1="44" y1="124" x2="176" y2="124"/></g>
        <g><circle cx="58" cy="58" r="8" fill="#ff4b2b"/><circle cx="76" cy="58" r="8" fill="#ff4b2b"/><circle cx="150" cy="58" r="8" fill="#fff4dc"/><circle cx="166" cy="58" r="8" fill="#fff4dc"/>
          <circle cx="58" cy="80" r="8" fill="#ffd166"/><circle cx="128" cy="80" r="8" fill="#ffd166"/><circle cx="146" cy="80" r="8" fill="#ffd166"/><circle cx="164" cy="80" r="8" fill="#ffd166"/>
          <circle cx="58" cy="102" r="8" fill="#fff4dc"/><circle cx="76" cy="102" r="8" fill="#fff4dc"/><circle cx="94" cy="102" r="8" fill="#fff4dc"/><circle cx="164" cy="102" r="8" fill="#12151f"/>
          <circle cx="58" cy="124" r="8" fill="#12151f"/><circle cx="146" cy="124" r="8" fill="#12151f"/><circle cx="164" cy="124" r="8" fill="#12151f"/></g>
      </svg>
    </div>

    <!-- the little computer that stands at the centre; its red light is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="case" x1="0" x2="1"><stop offset="0" stop-color="#f1ead8"/><stop offset=".7" stop-color="#e5dcc6"/><stop offset="1" stop-color="#d3c8ae"/></linearGradient>
          <linearGradient id="glass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#17303a"/><stop offset="1" stop-color="#0c1a20"/></linearGradient>
        </defs>
        <ellipse cx="100" cy="414" rx="70" ry="6" fill="rgba(40,30,10,.22)"/>
        <!-- legs and red feet -->
        <rect x="72" y="372" width="12" height="38" rx="5" fill="#2b2d36"/><rect x="116" y="372" width="12" height="38" rx="5" fill="#2b2d36"/>
        <ellipse cx="74" cy="410" rx="16" ry="7" fill="#e8331c"/><ellipse cx="126" cy="410" rx="16" ry="7" fill="#e8331c"/>
        <!-- the body -->
        <rect x="52" y="226" width="96" height="152" rx="14" fill="url(#case)"/>
        <rect x="52" y="226" width="96" height="10" rx="5" fill="#f7f1e3"/>
        <g stroke="#cbbfa3" stroke-width="3" stroke-linecap="round"><line x1="66" y1="330" x2="134" y2="330"/><line x1="66" y1="340" x2="134" y2="340"/><line x1="66" y1="350" x2="134" y2="350"/></g>
        <rect x="64" y="288" width="72" height="12" rx="3" fill="#cfc4aa"/>
        <circle id="led" cx="100" cy="258" r="8" fill="#ff4b2b"/>
        <circle cx="97" cy="255" r="2.5" fill="#ffb4a3"/>
        <!-- the neck and the screen -->
        <rect x="88" y="190" width="24" height="40" rx="4" fill="#d7cdb5"/>
        <rect x="14" y="36" width="172" height="160" rx="22" fill="url(#case)"/>
        <rect x="14" y="36" width="172" height="12" rx="6" fill="#f7f1e3"/>
        <rect x="30" y="54" width="140" height="118" rx="12" fill="url(#glass)"/>
${screen(x)}
        <rect x="30" y="54" width="140" height="22" rx="12" fill="rgba(255,255,255,.05)"/>
        <circle cx="166" cy="184" r="4" fill="#9a8f74"/>
      </svg>
    </div>

    <!-- an orange floor lamp -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <ellipse cx="104" cy="512" rx="44" ry="6" fill="rgba(60,30,10,.2)"/>
        <ellipse cx="104" cy="504" rx="38" ry="10" fill="#ff5a1f"/>
        <rect x="66" y="494" width="76" height="10" rx="5" fill="#ff5a1f"/>
        <path d="M104 496 V150 Q104 96 70 84" fill="none" stroke="#ff5a1f" stroke-width="7" stroke-linecap="round"/>
        <g transform="rotate(-28 64 86)"><path d="M36 64 L92 64 L118 128 L10 128 Z" fill="#ff6a2e"/><path d="M36 64 L92 64 L96 74 L32 74 Z" fill="#ff8a55"/><ellipse cx="64" cy="128" rx="54" ry="10" fill="#ffe7a6"/></g>
      </svg>
    </div>

    <div class="seed" id="seed" aria-hidden="true"></div>
    <a class="hint" href="#summary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>The summary</a>
    <div class="cover" aria-hidden="true"></div>
  </section>

  <main class="sum" id="summary">
    <p class="kicker reveal">Lecture ${x.code} · ${esc(x.short)}</p>
    <p class="intro reveal">The whole lecture in a few short stops, each one moving. Start at the top, or jump to one.</p>
    <nav class="jump reveal" id="jump" aria-label="Parts of the summary"></nav>
    <div id="content"><p class="gatebox">Loading the summary…</p></div>
  </main>
  <footer>Forlab · English for Computing (1904102)</footer>

  <script>window.SUMMARY_META = ${json({ code: x.code })};</script>
  <script src="../../assets/summary.js"></script>
</body>
</html>
`);
}

/* the lecture list, week by week */
const listFile = path.join(SUB, "index.html");
let list = fs.readFileSync(listFile, "utf8");
const START = "    <!-- lectures: built from course.json by tools/build-course.mjs; edit course.json, not this list -->\n", END = "    <!-- /lectures -->\n";
if (!list.includes(START) || !list.includes(END)) { console.error("subjects/1904102/index.html has lost its lectures markers"); process.exit(1); }
const weeks = [...new Set(L.map((x) => x.week))];
const rows = weeks.map((w) => `    <section class="week"><h2>Week ${w}</h2><div class="rows">\n` +
  L.filter((x) => x.week === w).map((x) => `      <div class="item"><a class="row" href="${slug(x.code)}/" data-code="${x.code}" data-req="${x.requiredSections}" data-summary="${x.summarySection}" data-quiz="${x.quizQuestions}"><span class="no">${x.code}</span><div><h3>${x.short}</h3><p>${x.blurb}</p></div><svg class="i go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a><div class="row-bar"></div></div>\n`).join("") +
  `    </div></section>\n`).join("\n");
list = list.slice(0, list.indexOf(START) + START.length) + rows + list.slice(list.indexOf(END));
list = list.replace(/<b id="oCount">0 of \d+<\/b>/, `<b id="oCount">0 of ${L.length}</b>`);
out.set(listFile, list);

/* the codes, where scripts need the whole list */
const codes = json(L.map((x) => x.code)).replace(/,/g, ", ");
function codesIn(file, name) {
  const f = path.join(root, file), s = fs.readFileSync(f, "utf8"), re = new RegExp(`var ${name} = \\[[^\\]]*\\]`);
  if (!re.test(s)) { console.error(`${file}: "var ${name} = [...]" not found`); process.exit(1); }
  out.set(f, s.replace(re, `var ${name} = ${codes}`));
}
codesIn("subjects/index.html", "CODES");
codesIn("subjects/1904102/assets/lecture/12-find.js", "LECTURE_CODES");

/* ---------------------------------------------------------------- write, or report */
const stale = [];
for (const [f, want] of out) {
  const now = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  if (now === want) continue;
  stale.push(path.relative(root, f) + (now === null ? " (new)" : ""));
  if (!check) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, want); }
}
/* lecture pages on disk that course.json no longer lists */
for (const d of fs.readdirSync(SUB)) if (/^lecture-\d+-\d+$/.test(d) && !L.some((x) => slug(x.code) === d)) console.warn(`note: ${d}/ is not in course.json (remove the folder if the lecture is gone)`);

if (check) {
  if (stale.length) { console.error("Out of date (run node tools/build-course.mjs):\n  " + stale.join("\n  ")); process.exit(1); }
  console.log(`Course pages match course.json (${L.length} lectures).`);
  execFileSync(process.execPath, [path.join(root, "tools/build-lecture.mjs"), "--check"], { stdio: "inherit" });
} else {
  console.log(stale.length ? "Written:\n  " + stale.join("\n  ") : `Already up to date (${L.length} lectures).`);
  execFileSync(process.execPath, [path.join(root, "tools/build-lecture.mjs")], { stdio: "inherit" });
}
