# The lecture site

The lecture content (sections, quizzes, extra quizzes) is in the **forlab** repository, served by the API to signed-in students only. This repository draws it.

To add a lecture, follow `docs/ADDING-A-LECTURE.md` in forlab. It covers both repositories and lists every block type.

## What is where

| Path | What it is |
|---|---|
| `subjects/1904102/course.json` | **the lecture list**: code, week, titles, blurb and three numbers per lecture. Everything that lists lectures is built from it. |
| `subjects/1904102/lecture-x-y/index.html` | a lecture page (built) |
| `subjects/1904102/lecture-x-y/extra-quiz/index.html` | its extra quiz (built) |
| `subjects/1904102/index.html` | the lecture list page; the rows between the `lectures` markers are built |
| `subjects/1904102/assets/lecture/*.js` | **the lecture engine**, one part per feature (below) |
| `subjects/1904102/assets/lecture.js` | the engine as the pages load it (built from the parts) |
| `subjects/1904102/assets/lecture.css` | its styles, one section per feature |
| `subjects/1904102/assets/extra.js`, `extra.css` | the extra-quiz game |
| `subjects/1904102/assets/tools.js` | the reader's notes and voice |
| `theme.js` | shared with forlab.me: account, top bar, text protection, pull-to-refresh. Keep it identical in both repositories. |
| `tools/build-course.mjs` | builds the pages, the list rows and the lecture codes from `course.json`, then the engine |
| `tools/build-lecture.mjs` | joins the engine's parts into `lecture.js` |

After any change to `course.json` or to an engine part, run:

```bash
node tools/build-course.mjs
```

The workflow `.github/workflows/lecture-engine.yml` fails if a built file is out of date. Never edit a built file by hand.

## The engine's parts

The parts are slices of one function, joined in file-name order, so they share their variables. A part on its own is not a script.

| Part | What it does |
|---|---|
| `00-gate.js` | who may read; fetching the lecture from the API |
| `01-trace-sign-in.js` | sign-in for the owner's trace tool |
| `02-marks.js` | the hidden reader marks |
| `03-storage.js` | progress: sections read, practice, quiz record |
| `04-icons.js` | the SVG icons (`svg("name")`) and emoji |
| `05-helpers.js` | `h(tag, class, html)`, `add(parent, …children)`, `each`, `stagger`, `button`, `bullets`, `esc` |
| `06-blocks-text.js` | text and practice blocks: `p sub list chips cards stats table callout toasts code reveal pick type` |
| `07-blocks-diagrams.js` | diagrams: `flow pipe builder chat reading layers unit gui bits clock gib` |
| `08-blocks-animations.js` | animated and interactive blocks: `surgery explode sort steps roles describe licence desktop installer`, and the `flip` and `stepper` helpers |
| `08-blocks-simulations.js` | simulations: `ramsim bars convert morph glossary` (`morph` also has `skin: "screens"`) |
| `09-build.js` | the page: hero, contents, sections, trace tool |
| `10-quiz.js` | the final quiz: draws each attempt from the bank |
| `11-note-popover.js` | the `[[words::note]]` popovers |
| `12-find.js` | Find on the page and across lectures |
| `13-progress.js` | progress bar, contents, scroll reveal, start-up |
| `14-landing.js` | landing on `#sN` and keeping the place on refresh |

## Adding a new kind of animation or graphic

1. **Write the block** in `07-blocks-diagrams.js` (a picture) or `08-blocks-simulations.js` (something to play with). A block is a function that gets its content object `b` and returns one element:

   ```js
   /* ---- a short line: what it shows, and in which lecture (5.1) */
   B.orbit = function (b) {
     var w = h("div", "orbit rv");                 // rv: fades in when scrolled to
     add(w, h("h4", null, b.title || "Try it"));
     var stage = h("div", "orbit-stage");
     add(w, stage);
     /* play once, when it first comes into view */
     w.dataset.inview = "play";
     w._play = function () {
       if (reduce) { stage.classList.add("end"); return; }   // reduced motion: show the end state at once
       stage.classList.add("go");
     };
     return w;
   };
   ```

   - Build elements with `h()` and `add()`, and icons with `svg("name")`.
   - Content text can hold HTML and `[[words::note]]`; `h()` handles both.
   - Animate with CSS classes (`transform`, `opacity`), not with timers that move things every frame.
   - Respect `reduce`: if the reader asked for less motion, show the final state.
   - Give it a role and an `aria-label`, and make every control a `button()` so it works with the keyboard.
   - If it is practice, count each answer: `record(id, ok)`. The `pick`, `type` and `reveal` blocks show how.

2. **Style it** in `lecture.css`, in a new section at the end: `/* ---------- orbit (5.1) ---------- */`. Use the colour variables (`var(--ink)`, `var(--accent)`, `var(--muted)`, `var(--line)`), so it works in dark mode. Check it at phone width (375 px) too.

3. **Build and check:**

   ```bash
   node tools/build-course.mjs
   ```

   Then, in forlab:

   ```bash
   node tools/check-content.mjs
   ```

   The checker reads the block names from these parts, so it accepts `{ t: "orbit", … }` once the block exists here.

4. **Document it:** add a row to the block table in forlab's `docs/ADDING-A-LECTURE.md`.

Find on other lectures reads every text field of a block from the content (`collect` in `12-find.js`), so a new block needs nothing extra for it.
