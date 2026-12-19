/* Builds every subject's pages from its course.json (subjects/<id>/course.json, one per subject).

     node tools/build-course.mjs           write the files
     node tools/build-course.mjs --check   change nothing; exit 1 if a file is out of date

   From each course.json it writes:
     - lecture-x-y/index.html and lecture-x-y/extra-quiz/index.html for every lecture (new ones are created)
     - lecture-x-y/summary/index.html for every lecture with a "summary" (its title word and screen lines)
     - the week-by-week list on subjects/<id>/index.html (between the "lectures" markers) and its "0 of N"
     - window.FORLAB_SUBJECT in every page: the subject's id, name, store, language and lecture codes, which the
       shared engine (engine/) reads instead of anything fixed to one subject
     - for 1904102, the lecture codes in subjects/index.html (progress on the subjects page)
   then rebuilds engine/lecture.js from its parts.
   course.json: { "subject": "<id>", "name": "…", "store"?: "s<id>", "lang"?: "en" | "ar", "lectures": [ … ] }
     store  where progress is kept (forlab:<store>:… and the account's progress.<store>). English for Computing
            keeps "efc"; every other subject uses "s<id>" (the default), which an account reset also clears.
     lang   "en" (the default) or "ar": an Arabic subject's pages are lang="ar" dir="rtl".
     period "week" (the default) or "unit": what the lectures are grouped by, in the list and on the pages.
   The lecture content itself is not here: it is in the forlab repository (content/<id>/), served by the API.
   Its checker (node tools/check-content.mjs there) gives the numbers course.json needs for each lecture. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { scene } from "./summary-scenes.mjs";
import { buildEngine, fingerprint } from "./build-lecture.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const out = new Map(); /* path → wanted content */
const SUBJECTS = fs.readdirSync(path.join(root, "subjects")).filter((d) => d !== "discrete-math" && fs.existsSync(path.join(root, "subjects", d, "course.json"))).sort();
const done = []; /* "1904102 (17 lectures)" */
for (const id of SUBJECTS) buildSubject(id);

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

function buildSubject(id) {
const SUB = path.join(root, "subjects", id);
const course = JSON.parse(fs.readFileSync(path.join(SUB, "course.json"), "utf8"));
const L = course.lectures;

/* ---------------------------------------------------------------- the subject */
const subjectProblems = [];
const where0 = `subjects/${id}/course.json`;
if (course.subject !== id) subjectProblems.push(`${where0}: "subject" must be "${id}" (the folder's name)`);
if (!/^\d{4,10}$/.test(id)) subjectProblems.push(`${where0}: the folder must be named by the course code (4 to 10 digits)`);
if (typeof course.name !== "string" || !course.name.trim()) subjectProblems.push(`${where0}: "name" is missing`);
const store = course.store === undefined ? (id === "1904102" ? "efc" : "s" + id) : course.store;
if (store !== (id === "1904102" ? "efc" : "s" + id)) subjectProblems.push(`${where0}: "store" must be "${id === "1904102" ? "efc" : "s" + id}" (an account reset clears forlab:s<id>:… only in that form)`);
const lang = course.lang === undefined ? "en" : course.lang;
if (lang !== "en" && lang !== "ar") subjectProblems.push(`${where0}: "lang" must be "en" or "ar"`);
if (!Array.isArray(L) || !L.length) subjectProblems.push(`${where0}: "lectures" is empty`);
if (subjectProblems.length) { console.error(subjectProblems.join("\n")); process.exit(1); }
/* what the shared engine reads from every page of this subject (engine/lecture/00-gate.js) */
const period = course.period === undefined ? "week" : course.period;
if (period !== "week" && period !== "unit") { console.error(`${where0}: "period" must be "week" or "unit"`); process.exit(1); }
const PERIOD = period === "unit" ? "Unit" : "Week";
const SUBJ = { id, name: course.name, store, lang, period, codes: L.map((x) => x.code) };
const ASSETS = path.join(root, "engine");
const V = {};
for (const f of ["lecture.css", "extra.css", "summary.css", "cliq.js", "extra.js", "summary.js", "i18n-ar.js"]) V[f] = fingerprint(fs.readFileSync(path.join(ASSETS, f), "utf8"));
V["lecture.js"] = fingerprint(buildEngine().built);
/* an Arabic subject also loads the Arabic words for the engine's own buttons and labels (engine/i18n-ar.js) */
const subjectScript = `  <script>window.FORLAB_SUBJECT = ${JSON.stringify(SUBJ).replace(/</g, "\\u003c")};</script>\n` +
  (lang === "ar" ? `  <script src="/engine/i18n-ar.js?v=${V["i18n-ar.js"]}"></script>\n` : "");
const htmlLang = `lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""} data-subject="${id}"`;
const NAME = esc(course.name);

/* ---------------------------------------------------------------- the catalogue must make sense */
const problems = [];
const seen = new Set();
L.forEach((x, i) => {
  const where = `${where0} lecture ${i + 1} (${x.code || "no code"})`;
  if (!/^\d+\.\d+$/.test(x.code || "")) problems.push(`${where}: code must look like 4.2`);
  if (seen.has(x.code)) problems.push(`${where}: the code is used twice`);
  seen.add(x.code);
  if (x.code && +x.code.split(".")[0] !== x.week) problems.push(`${where}: week ${x.week} does not match the code`);
  for (const k of ["short", "title", "blurb"]) if (typeof x[k] !== "string" || !x[k].trim()) problems.push(`${where}: "${k}" is missing`);
  for (const k of ["requiredSections", "summarySection", "quizQuestions"]) if (!Number.isInteger(x[k]) || x[k] < 1) problems.push(`${where}: "${k}" must be a whole number (see check-content.mjs in forlab)`);
  /* sections that used to be optional (see the lecture list): their old "o:<n>" records still count as read */
  if (x.wasOptional !== undefined && (!Array.isArray(x.wasOptional) || x.wasOptional.some((n) => !Number.isInteger(n) || n < 0))) problems.push(`${where}: "wasOptional" must be a list of section numbers`);
  /* how many sections were required before a change made more of them required, and until when: a lecture
     completed under the rules of its time stays completed (see "doneBefore" in the lecture list and 03-storage.js) */
  if (x.requiredBefore !== undefined) {
    const rb = x.requiredBefore;
    if (!Array.isArray(rb) || !rb.length || rb.some((r, k) => !r || !Number.isInteger(r.sections) || r.sections < 1 || r.sections >= x.requiredSections ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(r.until || "") || isNaN(Date.parse(r.until)) ||
        (k && (Date.parse(r.until) <= Date.parse(rb[k - 1].until) || r.sections <= rb[k - 1].sections))))
      problems.push(`${where}: "requiredBefore" must be a list of { sections, until: "YYYY-MM-DDTHH:MM:SSZ" }, oldest first, each with fewer sections than now and more than the one before`);
  }
  if (i && compare(L[i - 1].code, x.code) >= 0) problems.push(`${where}: lectures must be in order (after ${L[i - 1].code})`);
  if (x.summary !== undefined) {
    if (lang === "ar" ? !/^[\u0621-\u064A]{2,9}$/.test(x.summary.word || "") : !/^[A-Z]{4,9}$/.test(x.summary.word || "")) problems.push(`${where}: summary.word must be ${lang === "ar" ? "one Arabic word of 2 to 9 letters, without diacritics" : "4 to 9 capital letters"}`);
    if (!Array.isArray(x.summary.screen) || x.summary.screen.length !== 3 || x.summary.screen.some((t) => typeof t !== "string" || !t || t.length > 9)) problems.push(`${where}: summary.screen must be three short lines (up to 9 characters each)`);
  }
});
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
function compare(a, b) { const [a1, a2] = a.split(".").map(Number), [b1, b2] = b.split(".").map(Number); return a1 - b1 || a2 - b2; }

/* [[sections, until in ms], …] */
const reqBefore = (x) => x.requiredBefore.map((r) => [r.sections, Date.parse(r.until)]);
const slug = (code) => "lecture-" + code.replace(".", "-");
const json = (o) => JSON.stringify(o);

/* ---------------------------------------------------------------- the files */
const stripTags = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const FAVICONS = `  <meta name="theme-color" content="#ffffff">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="ForLab">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon.png">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">`;

/* the codes, where a script needs the whole list (the subjects page shows English for Computing's progress) */
const codes = json(L.map((x) => x.code)).replace(/,/g, ", ");
function codesIn(file, name) {
  const f = path.join(root, file), s = fs.readFileSync(f, "utf8"), re = new RegExp(`var ${name} = \\[[^\\]]*\\]`);
  if (!re.test(s)) { console.error(`${file}: "var ${name} = [...]" not found`); process.exit(1); }
  out.set(f, s.replace(re, `var ${name} = ${codes}`));
}
if (id === "1904102") codesIn("subjects/index.html", "CODES");

/* each page asks for its scripts and styles with ?v=<fingerprint>, so a browser loads a new copy as soon as one is
   published instead of an old one it kept */


for (const x of L) {
  const lecSlug = slug(x.code);
  // A unit can supply its own reading experience without loading it for other subjects.
  const readers = x.reader ? [].concat(x.reader) : [];
  const readerAsset = (reader, ext) => {
    const file = reader + "." + ext;
    return file + "?v=" + fingerprint(fs.readFileSync(path.join(SUB, lecSlug, file)));
  };
  const lecDesc = esc(`Lecture ${x.code} (${x.short}) — ${stripTags(x.blurb)} Interactive lecture on ForLab.`);
  out.set(path.join(SUB, lecSlug, "index.html"), `<!doctype html>
<html ${htmlLang} data-progress="${store}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="index, follow">
  <meta name="description" content="${lecDesc}">
  <link rel="canonical" href="https://interactive.forlab.me/subjects/${id}/${lecSlug}/">
${FAVICONS}
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Lecture ${x.code}: ${esc(x.short)} — ${NAME} — ForLab</title>
  <link rel="stylesheet" href="/engine/lecture.css?v=${V["lecture.css"]}">${readers.map(reader => `
  <link rel="stylesheet" href="${readerAsset(reader, "css")}">`).join('')}
</head>
<body>
  <div id="app"></div>
  <noscript><p style="padding:40px;text-align:center">This interactive lecture needs JavaScript. Please enable it and reload the page.</p></noscript>
${subjectScript}  <script>window.LECTURE_META = ${json(Object.assign({ code: x.code, week: x.week, short: x.short, title: x.title }, x.requiredBefore ? { requiredBefore: reqBefore(x) } : {}, x.study ? { study: x.study } : {}))};</script>
  <script src="/engine/cliq.js?v=${V["cliq.js"]}"></script>
${readers.map(reader => `  <script src="${readerAsset(reader, "js")}"></script>\n`).join('')}  <script src="/engine/lecture.js?v=${V["lecture.js"]}"></script>
</body>
</html>
`);
  out.set(path.join(SUB, lecSlug, "extra-quiz", "index.html"), `<!doctype html>
<html ${htmlLang} data-progress="${store}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="description" content="${esc(`Extra practice quiz for Lecture ${x.code} (${x.short}) — ${course.name} on ForLab.`)}">
  <link rel="canonical" href="https://interactive.forlab.me/subjects/${id}/${lecSlug}/extra-quiz/">
${FAVICONS}
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Extra quiz · Lecture ${x.code} — ForLab</title>
  <link rel="stylesheet" href="/engine/lecture.css?v=${V["lecture.css"]}">
  <link rel="stylesheet" href="/engine/extra.css?v=${V["extra.css"]}">
</head>
<body>
  <div id="app"></div>
  <noscript><p style="padding:40px;text-align:center">The extra quiz needs JavaScript. Please enable it and reload the page.</p></noscript>
${subjectScript}  <script>window.EXTRA_META = ${json({ code: x.code, short: x.short })};</script>
  <script src="/engine/cliq.js?v=${V["cliq.js"]}"></script>
  <script src="/engine/extra.js?v=${V["extra.js"]}"></script>
</body>
</html>
`);
}


/* the animated summary page of each lecture that has one (course.json "summary": the title word and the three short
   lines shown in the opening scene); the scene is the week's (tools/summary-scenes.mjs), its styles and code are
   shared (engine/summary.css, engine/summary.js), and what it shows comes from the lecture's summaryDeck, behind
   sign-in like the lecture */
function title(x) {
  /* Arabic letters join: the word arrives whole (lecture.css / summary.css, .word.ar-word), never as separate letters */
  if (lang === "ar") return `    <h1 class="title" aria-label="${esc(x.summary.word)}، المحاضرة ${x.code}">
      <span class="word ar-word" aria-hidden="true">${esc(x.summary.word)}</span>
      <span class="sfx" aria-hidden="true"><i class="tdot"></i><span>${x.code}</span></span>
    </h1>`;
  const w = x.summary.word, cap = w[0] + w.slice(1).toLowerCase();
  /* the fourth letter arrives lying on its back, then stands up; the letters after it wait for it */
  const letters = w.split("").map((c, i) => `<span class="ch${i === 3 ? " flat" : ""}" style="--i:${i < 3 ? i : i === 3 ? 3 : i + 7}">${esc(c)}</span>`).join("");
  return `    <h1 class="title" aria-label="${esc(cap)}, Lecture ${x.code}">
      <span class="word" aria-hidden="true" style="--len:${w.length}">${letters}</span>
      <span class="sfx" aria-hidden="true"><i class="tdot"></i><span>${x.code}</span></span>
    </h1>`;
}
/* the summary scenes (summary-scenes.mjs) are English for Computing's weeks: another subject gets summary pages only
   once it has scenes of its own there */
if (id !== "1904102" && L.some((l) => l.summary)) { console.error(`subjects/${id}/course.json: "summary" pages need this subject's own scenes in tools/summary-scenes.mjs first (the week scenes there belong to English for Computing)`); process.exit(1); }
for (const x of L.filter((l) => l.summary)) {
  /* each week has its own scene: its colours, the things on the floor and what drifts on the wall (summary-scenes.mjs) */
  const sc = scene(x.week, x.summary.screen);
  const lecSlug = slug(x.code);
  out.set(path.join(SUB, lecSlug, "summary", "index.html"), `<!doctype html>
<html ${htmlLang} data-loader="off" data-week="${sc.theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="description" content="${esc(`Visual summary of Lecture ${x.code} (${x.short}) — ${course.name} on ForLab.`)}">
  <link rel="canonical" href="https://interactive.forlab.me/subjects/${id}/${lecSlug}/summary/">
${FAVICONS}
  <link rel="stylesheet" href="/fonts/fonts.css">
  <script src="/theme.js"></script>
  <title>Lecture ${x.code} summary — ForLab</title>
  <link rel="stylesheet" href="/engine/summary.css?v=${V["summary.css"]}">
</head>
<body>
  <header>
    <a class="brand" href="https://forlab.me" aria-label="Forlab home"><span class="logo">For<i>Lab</i>.</span></a>
    <span class="brand" aria-hidden="false"><i class="sep" aria-hidden="true"></i><span class="what">Lecture ${x.code} <small>summary</small></span><i class="rd" aria-hidden="true"></i></span>
    <a class="back" href="../"><span class="long">Back to the lecture</span><span class="short">Lecture</span></a>
  </header>

  <section class="hero" id="hero" aria-label="Lecture ${x.code} summary: ${esc(x.short)}">
${sc.decor}
    <div class="floor" aria-hidden="true"></div>

${title(x)}

${sc.left}

${sc.center}

${sc.right}

    <div class="seed" id="seed" aria-hidden="true"></div>
    <a class="hint" href="#summary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>The summary</a>
    <div class="cover" aria-hidden="true"></div>
  </section>

  <main class="sum" id="summary">
    <p class="kicker reveal">Lecture ${x.code} · ${esc(x.short)}</p>
    <p class="intro reveal">The whole lecture in a few short stops, each one moving. Start at the top, or jump to one.</p>
    <nav class="jump reveal" id="jump" aria-label="Parts of the summary"></nav>
    <div id="content"><div class="sum-sk" aria-busy="true"><p class="fl-sk-sr" role="status">Loading the summary…</p><div aria-hidden="true"><div class="sum-sk-sec"><span class="fl-sk" style="width:140px;height:.7em"></span><span class="fl-sk sum-sk-h" style="width:72%"></span><span class="fl-sk sum-sk-h" style="width:44%"></span><div class="panel sum-sk-panel"><span class="fl-sk" style="width:96%"></span><span class="fl-sk" style="width:88%"></span><span class="fl-sk" style="width:64%"></span><span class="fl-sk sum-sk-box"></span></div></div><div class="sum-sk-sec"><span class="fl-sk" style="width:140px;height:.7em"></span><span class="fl-sk sum-sk-h" style="width:72%"></span><span class="fl-sk sum-sk-h" style="width:44%"></span><div class="panel sum-sk-panel"><span class="fl-sk" style="width:96%"></span><span class="fl-sk" style="width:88%"></span><span class="fl-sk" style="width:64%"></span><span class="fl-sk sum-sk-box"></span></div></div></div></div></div>
  </main>
  <footer>Forlab · ${NAME} (${id})</footer>

${subjectScript}  <script>window.SUMMARY_META = ${json({ code: x.code })};</script>
  <script src="/engine/cliq.js?v=${V["cliq.js"]}"></script>
  <script src="/engine/summary.js?v=${V["summary.js"]}"></script>
</body>
</html>
`);
}

/* the lecture list, week by week */
const listFile = path.join(SUB, "index.html");
let list = fs.readFileSync(listFile, "utf8");
const START = "    <!-- lectures: built from course.json by tools/build-course.mjs; edit course.json, not this list -->\n", END = "    <!-- /lectures -->\n";
if (!list.includes(START) || !list.includes(END)) { console.error(`subjects/${id}/index.html has lost its lectures markers`); process.exit(1); }
const weeks = [...new Set(L.map((x) => x.week))];
/* each week is a <details> card: open in the HTML (so the list works without the script), and the page's script
   folds every week but the one the student is working in. The summary line lists the week's lectures. */
const rowOf = (x) => `      <div class="item"><a class="row" href="${slug(x.code)}/" data-code="${x.code}" data-req="${x.requiredSections}" data-summary="${x.summarySection}" data-quiz="${x.quizQuestions}"${x.wasOptional ? ` data-was-opt="${x.wasOptional.join(",")}"` : ""}${x.requiredBefore ? ` data-req-before="${reqBefore(x).map((r) => r.join("@")).join(",")}"` : ""}><span class="no">${period === "unit" ? x.week : x.code}</span><div><h3>${x.short}</h3><p>${x.blurb}</p></div><svg class="i go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a><div class="row-bar"></div></div>\n`;
/* a subject taught in units has one page per unit: one card that lists the units, each opening straight away, with
   no week to unfold and no lecture code (the code stays in the link and the data, for progress and access) */
if (period === "unit") for (const w of weeks) if (L.filter((x) => x.week === w).length > 1) { console.error(`${where0}: unit ${w} has more than one page; a subject with "period": "unit" has one per unit`); process.exit(1); }
const rows = period === "unit" ? `    <div class="week units" id="units"><div class="rows">\n` + L.map(rowOf).join("") + `    </div></div>\n` : weeks.map((w) => `    <details class="week" id="week-${w}" data-week="${w}" open><summary class="wk-head"><span class="wk-no">${PERIOD} ${w}</span>` +
  `<span class="wk-titles">${L.filter((x) => x.week === w).map((x) => x.short).join(" · ")}</span><span class="wk-stat"></span>` +
  `<svg class="i wk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="rows">\n` +
  L.filter((x) => x.week === w).map(rowOf).join("") +
  `    </div></details>\n`).join("\n");
list = list.slice(0, list.indexOf(START) + START.length) + rows + list.slice(list.indexOf(END));
list = list.replace(/<b id="oCount">0 of \d+<\/b>/, `<b id="oCount">0 of ${L.length}</b>`);
/* the list page loads the shared engine's styles and CliQ, and reads the subject like every other page */
/* the subject's line, and the Arabic words' line under it on an Arabic subject's page: both are written anew */
const SUBJ_LINE = /^  <script>window\.FORLAB_SUBJECT = .*<\/script>\n(?:  <script src="\/engine\/i18n-ar\.js[^"]*"><\/script>\n)*/m;
if (!SUBJ_LINE.test(list)) { console.error(`subjects/${id}/index.html: add the line  <script>window.FORLAB_SUBJECT = {};</script>  in <head> (the build fills it in)`); process.exit(1); }
list = list.replace(SUBJ_LINE, subjectScript);
/* its language and direction, and where its progress is kept, as on the lecture pages */
list = list.replace(/<html[^>]*>/, `<html ${htmlLang} data-progress="${store}">`);
for (const [f, re] of [["lecture.css", /"(?:assets\/|\/engine\/)lecture\.css(?:\?v=\w+)?"/g], ["cliq.js", /"(?:assets\/|\/engine\/)cliq\.js(?:\?v=\w+)?"/g]]) list = list.replace(re, `"/engine/${f}?v=${V[f]}"`);
out.set(listFile, list);


/* lecture pages on disk that course.json no longer lists */
for (const d of fs.readdirSync(SUB)) if (/^lecture-\d+-\d+$/.test(d) && !L.some((x) => slug(x.code) === d)) console.warn(`note: subjects/${id}/${d}/ is not in course.json (remove the folder if the lecture is gone)`);
done.push(`${id} (${L.length} lecture${L.length === 1 ? "" : "s"})`);
}

/* ---------------------------------------------------------------- write, or report */
const stale = [];
for (const [f, want] of out) {
  const now = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  if (now === want) continue;
  stale.push(path.relative(root, f) + (now === null ? " (new)" : ""));
  if (!check) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, want); }
}

if (check) {
  if (stale.length) { console.error("Out of date (run node tools/build-course.mjs):\n  " + stale.join("\n  ")); process.exit(1); }
  console.log(`Course pages match course.json: ${done.join(", ")}.`);
  execFileSync(process.execPath, [path.join(root, "tools/build-lecture.mjs"), "--check"], { stdio: "inherit" });
} else {
  console.log(stale.length ? "Written:\n  " + stale.join("\n  ") : `Already up to date: ${done.join(", ")}.`);
  execFileSync(process.execPath, [path.join(root, "tools/build-lecture.mjs")], { stdio: "inherit" });
}
