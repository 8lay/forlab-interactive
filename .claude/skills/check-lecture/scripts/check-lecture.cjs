// Checks one lecture in a real browser (Playwright): the lecture page at desktop, tablet and phone widths, in several
// site themes and with reduced motion, then its extra quiz and summary pages. For each view it reports page errors,
// sideways scrolling, elements wider than the screen, and empty interactive stages, and saves a screenshot.
//
//   node check-lecture.cjs 4-2 [out-dir]
//   SUBJECT=3400100 node check-lecture.cjs 4-1 [out-dir]     (another subject; English for Computing by default)
//
// Needs the two local servers (see SKILL.md): this repository on http://127.0.0.1:8765 and forlab's fake API on
// http://localhost:3999. Exit code 1 if any view has a problem.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const code = process.argv[2];
if (!/^\d+-\d+$/.test(code || '')) { console.error('Usage: node check-lecture.cjs 4-2 [out-dir]'); process.exit(2); }
const out = path.resolve(process.argv[3] || 'lecture-check-' + code);
fs.mkdirSync(out, { recursive: true });
const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const API = process.env.FORLAB_API || 'http://localhost:3999';
const SUBJECT = process.env.SUBJECT || '1904102';
const BASE = `${SITE}/subjects/${SUBJECT}/lecture-${code}/`;
const VIEWS = [
  [1280, 860, null, 'no-preference'],
  [768, 1024, 'midnight', 'no-preference'],
  [390, 844, null, 'no-preference'],
  [343, 740, 'dark', 'no-preference'],
  [320, 640, 'sepia', 'reduce']
];
const init = ([api, pref]) => {
  try { if (pref) localStorage.setItem('forlab_theme', pref); } catch (e) { /* storage blocked */ }
  window.FORLAB_API = api; window.FORLAB_GUARD = false; window.FORLAB_GATE = false;
  window.FORLAB_LECTURES_FROM = api + '/debug/lectures/';
};

(async () => {
  const b = await chromium.launch();
  let problems = 0;
  for (const [w, h, theme, motion] of VIEWS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: motion });
    await ctx.addInitScript(init, [API, theme ? JSON.stringify({ theme, accent: '', size: 'normal' }) : null]);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(BASE, { waitUntil: 'load' });
    await p.waitForSelector('main .scene', { timeout: 20000 });
    await p.evaluate(() => { const l = document.getElementById('forlab-loader'); if (l) l.style.display = 'none'; });
    /* .scene-art clips its picture, which is drawn a little larger for the parallax; the paper story's stage (.pp-stage) clips the sheets waiting
       along its line, and the film strip (.cin-reel) and the paper story's dates (.pp-dots) scroll sideways */
    /* scroll through, so every block that starts when it comes into view has started */
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += h * 0.7) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      /* cinema units tilt parts in 3D as they scroll by; measure them flat (a tilt only ever draws them narrower) */
      document.querySelectorAll('.fly').forEach((e) => { e.style.transform = ''; });
      const cw = document.documentElement.clientWidth, wide = [];
      document.querySelectorAll('main *').forEach((e) => {
        const q = e.getBoundingClientRect();
        if (q.width && q.right > cw + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.op, .tbl-wrap, .table-wrap, .scene-art, .pp-stage, .cin-reel, .pp-dots, [style*="overflow"]')) wide.push((e.className || e.tagName) + ' → ' + Math.round(q.right) + 'px');
      });
      const stages = [...document.querySelectorAll('.cl-stage, .st-stage')].filter((s) => !s.textContent.trim()).length;
      return { sideways: document.documentElement.scrollWidth - cw, wide: wide.slice(0, 6), emptyStages: stages, sections: document.querySelectorAll('main .scene').length };
    });
    const tag = `${w}px ${theme || 'default theme'}${motion === 'reduce' ? ', reduced motion' : ''}`;
    const bad = r.sideways > 0 || r.wide.length || r.emptyStages || errs.length;
    if (bad) problems++;
    console.log(`${bad ? 'PROBLEM' : 'ok     '} ${tag}: ${r.sections} sections` +
      (r.sideways > 0 ? ` | scrolls sideways by ${r.sideways}px` : '') + (r.wide.length ? ` | too wide: ${r.wide.join(', ')}` : '') +
      (r.emptyStages ? ` | ${r.emptyStages} empty stages` : '') + (errs.length ? ` | errors: ${errs.join(' | ')}` : ''));
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `lecture-${w}.png`) });
    await ctx.close();
  }
  /* the extra quiz and the summary page */
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(init, [API, null]);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  /* the summary page only where the lecture has one (built from course.json "summary") */
  const hasSummary = fs.existsSync(path.join(__dirname, '../../../../subjects', SUBJECT, 'lecture-' + code, 'summary', 'index.html'));
  for (const sub of hasSummary ? ['extra-quiz/', 'summary/'] : ['extra-quiz/']) {
    const res = await p.goto(BASE + sub, { waitUntil: 'load' });
    await p.waitForTimeout(3500);
    const text = await p.evaluate(() => document.body.innerText.trim().length);
    const bad = !res || !res.ok() || text < 100;
    if (bad) problems++;
    console.log(`${bad ? 'PROBLEM' : 'ok     '} ${sub}: HTTP ${res ? res.status() : '?'}, ${text} characters of text`);
    await p.screenshot({ path: path.join(out, sub.replace('/', '') + '.png') });
  }
  if (errs.length) { problems++; console.log('PROBLEM subpages: ' + errs.join(' | ')); }
  await b.close();
  console.log(problems ? `${problems} problem view(s). Screenshots: ${out}` : `All views clean. Screenshots: ${out}`);
  process.exit(problems ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
