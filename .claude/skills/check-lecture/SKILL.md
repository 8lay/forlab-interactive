---
name: check-lecture
description: Check a lecture of interactive.forlab.me in a real browser before shipping. It loads the lecture page at five widths (1280 to 320px), in several site themes and with reduced motion, then its extra quiz and summary page, and reports page errors, sideways scrolling, elements wider than the screen and empty interactive stages, with screenshots. Use after changing the lecture engine, lecture.css, a lecture's content or course.json, and before opening a PR.
---

# Check a lecture in the browser

The owner's rule is "no mistakes": verify with a real browser before shipping. This skill runs the standard check.

## 1. Start the two local servers (once per session)

Run each with `run_in_background` (a backgrounded `&` or `nohup` is refused). The fake API lives in the forlab
repository, which must sit next to this one (`../forlab`, with `npm install` done there).

```bash
cd <this repo> && python3 -m http.server 8765 --bind 127.0.0.1
cd ../forlab && env PORT=3999 VOICE_FAKE=1 node docs/session/dev/fake-api.mjs 3999
```

The pages are pointed at them by an init script (the check script does this for you):
`window.FORLAB_API = 'http://localhost:3999'; window.FORLAB_GUARD = false; window.FORLAB_GATE = false;
window.FORLAB_LECTURES_FROM = 'http://localhost:3999/debug/lectures/'`. The fake API serves the lecture content
straight from `../forlab/content/`, so content edits show on reload.

## 2. Run the check

```bash
node .claude/skills/check-lecture/scripts/check-lecture.cjs 4-2 <scratchpad>/check-4-2
```

The argument is the lecture code with a dash (`4-2` for Lecture 4.2). For another subject, set `SUBJECT`
(`SUBJECT=3400100 node .claude/skills/check-lecture/scripts/check-lecture.cjs 4-1 <out>`); the summary page is checked
only where the lecture has one. Playwright and Chromium must already be installed. Exit code 0 means every view is clean;
each `PROBLEM` line names the width, theme and what is wrong. Look at the screenshots it saves, not only the
verdict.

## 3. Go further for what you changed

The script covers the common failures. For the part you changed, write a focused Playwright check too:
click through every step of a tutorial, type into its inputs, try a wrong input, switch themes. Things that have
caught out earlier work:

- Playwright's own `page.evaluate` calls count as user gestures in Chromium, so `navigator.userActivation` is
  already true. To test "before the first tap", stub `navigator.userActivation` in an init script.
- `tools.js` (notes, voice) loads after the page is built: blocks must not need `window.ForlabVoice` at build time.
- Content protection (`theme.js`) is off when `FORLAB_GUARD` is false. Selection and copy behaviour must be
  tested with it on (leave `FORLAB_GUARD` unset).
- Class names are global: check `lecture.css` before using a short class such as `.pop` or `.show`.
