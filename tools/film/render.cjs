/* Step 2 of the film: draw it, frame by frame, and join the frames into an MP4. See README.md.
     node render.cjs info                       how long the film is, and its reading stops
     node render.cjs stills 0,3.5,12            single pictures at these seconds, into out/stills/
     node render.cjs frames 30 [from] [to]      every frame at 30 fps (from/to in seconds), into out/frames-30/
     node render.cjs encode 30                  out/frames-30/ to out/unit-film-30fps.mp4
   Frames already drawn are kept, so a stopped run picks up where it left off. */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const OUT = path.join(__dirname, 'out'), URL = process.env.FILM_URL || 'http://127.0.0.1:8765/tools/film/film.html';
const [cmd, a1, a2, a3] = process.argv.slice(2);
async function open() {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 1152 } });
  p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto(URL, { waitUntil: 'load' });
  const info = await p.evaluate(() => window.ready);
  return { b, p, info };
}
(async () => {
  if (cmd === 'encode') {
    const fps = +a1 || 60, dir = path.join(OUT, `frames-${fps}`), file = path.join(OUT, `unit-film-${fps}fps.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: 'inherit' });
    console.log('wrote', file); return;
  }
  const { b, p, info } = await open();
  if (cmd === 'info') console.log(JSON.stringify(info, null, 1));
  if (cmd === 'stills') {
    fs.mkdirSync(path.join(OUT, 'stills'), { recursive: true });
    for (const t of a1.split(',').map(Number)) { const n = await p.evaluate(t => window.seek(t, { maxSub: 1 }), t);
      await p.screenshot({ path: path.join(OUT, 'stills', `t-${t.toFixed(2)}.png`) }); console.log('still', t, 'story', (await p.evaluate(t => window.storyOf(t), t)).toFixed(2)); }
  }
  if (cmd === 'frames') {
    const fps = +a1 || 60, dir = path.join(OUT, `frames-${fps}`); fs.mkdirSync(dir, { recursive: true });
    const total = Math.ceil(info.duration * fps), f0 = Math.floor((+a2 || 0) * fps), f1 = Math.min(total, a3 ? Math.ceil(+a3 * fps) : total);
    const opt = { fps, maxSub: fps < 60 ? 1 : undefined }, t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      const file = path.join(dir, `f${String(f).padStart(5, '0')}.png`); if (fs.existsSync(file)) continue;
      const n = await p.evaluate(([T, o]) => window.seek(T, o), [f / fps, opt]);
      await p.screenshot({ path: file + '.tmp.png' }); fs.renameSync(file + '.tmp.png', file);
      if (f % 30 === 0) console.log(`frame ${f}/${total}  sub-frames ${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    console.log('frames done', f0, f1, 'of', total);
  }
  await b.close();
})();
