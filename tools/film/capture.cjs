/* Step 1 of the film: photograph the lecture page, in strips and piece by piece, into out/.
   Run it again whenever the unit's text changes (see README.md). */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'film.config.json'), 'utf8'));
const OUT = path.join(__dirname, 'out'); fs.rmSync(path.join(OUT, 'cap'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'cap'), { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.addInitScript((api) => { window.FORLAB_API = api; window.FORLAB_GUARD = false; window.FORLAB_GATE = false; window.FORLAB_LECTURES_FROM = api + '/debug/lectures/'; }, CFG.api);
  await p.goto(CFG.page, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  // scroll once to the bottom so every lazy picture loads, then back
  for (let y = 0; y < 50000; y += 800) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(60); }
  await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  await p.addStyleTag({ content: `.bar, .cin-hud, .scrim, #forlab-theme, [class*="theme-fab"], .cb-top, .toast-msg { display:none !important; } .rv { opacity:1 !important; transform:none !important; }` });
  await p.evaluate(() => { document.querySelectorAll('.rv').forEach(e => e.classList.add('in')); document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); });
  await p.waitForTimeout(1200);
  // the gear button of theme.js: hide whatever fixed element sits in the bottom corner
  await p.evaluate(() => { document.querySelectorAll('body *').forEach(e => { const s = getComputedStyle(e); if (s.position === 'fixed' && !e.closest('.cb')) e.style.setProperty('display', 'none', 'important'); }); });
  const segs = await p.evaluate(() => {
    const top = (s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; };
    const rg = top('.rg'), q = top('.sl-quote'), s2 = top('#s2 .scene-cover'), quiz = top('#quiz'), end = document.documentElement.scrollHeight;
    return [
      { name: 'board-hero-s1', y0: 0, y1: top('#s1 .sg')[1] + 120 },
      { name: 'rings', y0: rg[0] - 40, y1: rg[1] + 40 },
      { name: 'quote', y0: q[0] - 40, y1: q[1] + 50 },
      { name: 's2', y0: s2[0], y1: s2[1] },
      { name: 'quiz', y0: quiz[0] - 30, y1: end }
    ];
  });
  // the pieces that lift, by segment
  const PIECES = [
    ['tile-src', null],
    ['polaroid', '.cb-card'], ['herobtn', '.cb-enter'],
    ['opstage', 'main .hero .op-box'], ['chip', 'main .hero .cta .btn.ghost'], ['startbtn', 'main .hero .cta .btn:not(.ghost)'], ['aims', 'main .hero .outcomes'],
    ['stat', '#s1 .sg .sg-item'], ['radar', '.rg .rg-stage'], ['quote', '.sl-quote'], ['front', '#s2 .sc-front'], ['quizcard', '#quiz .qcard']
  ];
  const pieces = [];
  for (const [kind, sel] of PIECES) {
    if (!sel) continue;
    const rects = await p.evaluate((sel) => {
      /* a piece with a see-through background gets a panel in the colour it sits on when it floats up */
      const op = (c) => { const m = c.match(/[\d.]+/g); return m && (m.length < 4 || +m[3] > .85) ? [+m[0], +m[1], +m[2]] : null; };
      const backing = (e) => { if (op(getComputedStyle(e).backgroundColor)) return null;
        for (let a = e.parentElement; a; a = a.parentElement) { const c = op(getComputedStyle(a).backgroundColor); if (c) return c; } return [255, 255, 255]; };
      return [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect();
        return [r.left, r.top + scrollY, r.width, r.height, (e.innerText || '').trim().split(/\s+/).filter(Boolean).length, backing(e)]; });
    }, sel);
    rects.forEach((r, k) => { if (kind === 'quote' && k > 0) return; pieces.push({ kind, sel, k, x: r[0], y: r[1], w: r[2], h: r[3], words: r[4], backing: r[5] }); });
  }
  // keep pieces that fall inside a segment, and place them in strip coordinates
  let off = 0; const strip = [];
  for (const s of segs) { s.sy = off; off += s.y1 - s.y0; strip.push(s); }
  const inSeg = (pc) => strip.find(s => pc.y >= s.y0 && pc.y + pc.h <= s.y1);
  const kept = pieces.filter(pc => inSeg(pc)).map(pc => { const s = inSeg(pc); return { ...pc, sy: pc.y - s.y0 + s.sy }; });
  // each piece alone on a transparent ground, 28px padding
  const PAD = 28;
  await p.addStyleTag({ content: `html, body { background:transparent !important; }` });
  for (const [i, pc] of kept.entries()) {
    await p.evaluate(({ sel, k }) => { document.body.style.visibility = 'hidden'; document.querySelectorAll('[data-layer-on]').forEach(e => { e.style.visibility = ''; e.removeAttribute('data-layer-on'); }); const e = document.querySelectorAll(sel)[k]; e.style.visibility = 'visible'; e.setAttribute('data-layer-on', ''); }, pc);
    pc.file = `cap/piece-${i}.png`;
    await p.screenshot({ path: path.join(OUT, pc.file), fullPage: true, omitBackground: true, clip: { x: pc.x - PAD, y: pc.y - PAD, width: pc.w + 2 * PAD, height: pc.h + 2 * PAD } });
  }
  // the page with the pieces hidden
  await p.evaluate((kept) => { document.body.style.visibility = ''; document.querySelectorAll('[data-layer-on]').forEach(e => e.removeAttribute('data-layer-on')); kept.forEach(pc => { document.querySelectorAll(pc.sel)[pc.k].style.visibility = 'hidden'; }); }, kept);
  await p.addStyleTag({ content: `html, body { background:#f3eee2 !important; }` });
  for (const s of strip) { s.file = `cap/seg-${s.name}.png`; await p.screenshot({ path: path.join(OUT, s.file), fullPage: true, clip: { x: 0, y: s.y0, width: 1440, height: s.y1 - s.y0 } }); }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ width: 1440, height: off, pad: PAD, segs: strip, pieces: kept }, null, 1));
  console.log('strip height', off, 'pieces', kept.length, kept.map(k => k.kind).join(' '));
  await b.close();
})();
