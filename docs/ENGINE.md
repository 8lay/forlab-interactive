# The lecture site

The lecture content (sections, quizzes, extra quizzes) is in the **forlab** repository, served by the API to signed-in students only. This repository draws it.

To add a lecture, follow `docs/ADDING-A-LECTURE.md` in forlab. It covers both repositories and lists every block type.

## What is where

| Path | What it is |
|---|---|
| `subjects/<id>/course.json` | **one subject**: its id (the course code), name, language and the lecture list (code, week, titles, blurb and three numbers per lecture). Everything that lists its lectures is built from it. English for Computing is `subjects/1904102/`. |
| `subjects/<id>/lecture-x-y/index.html` | a lecture page (built) |
| `subjects/<id>/lecture-x-y/extra-quiz/index.html` | its extra quiz (built) |
| `subjects/<id>/index.html` | the subject's lecture list page; the rows between the `lectures` markers and its `FORLAB_SUBJECT` line are built |
| `engine/lecture/*.js` | **the lecture engine**, shared by every subject, one part per feature (below) |
| `engine/lecture.js` | the engine as the pages load it (built from the parts) |
| `engine/lecture.css` | its styles, one section per feature |
| `engine/extra.js`, `extra.css` | the extra-quiz game |
| `engine/summary.js`, `summary.css` | the animated summary pages |
| `engine/tools.js` | the reader's notes and voice |
| `engine/cliq.js` | the CliQ payment card |
| `subjects/1904102/assets/` | short stubs that load `/engine/` for pages a browser saved before the move (delete from 10 December 2026) |
| `theme.js` | shared with forlab.me: account, top bar, text protection, pull-to-refresh. Keep it identical in both repositories. |
| `tools/build-course.mjs` | builds every subject's pages, list rows and `FORLAB_SUBJECT` from its `course.json`, then the engine |
| `tools/build-lecture.mjs` | joins the engine's parts into `lecture.js` |

## One engine, many subjects

Every page carries `window.FORLAB_SUBJECT = { id, name, store, lang, codes }`, written by `tools/build-course.mjs`
from the subject's `course.json`. The engine reads the subject from there and from nowhere else:

- `id`: the course code. The API serves the lectures at `/api/lectures/<id>/<code>`; payments use it too.
- `name`: shown in the breadcrumb, the gate and the hero.
- `store`: where progress is kept, `forlab:<store>:…` in the browser and `progress.<store>` on the account.
  English for Computing keeps `efc` (nobody loses progress); every other subject is `s<id>`, which an account reset
  also clears (`isProgressKey` in `theme.js`).
- `lang`: `en`, or `ar` for an Arabic subject (its pages are `lang="ar" dir="rtl"`).
- `codes`: the subject's lectures, for Find.

XP is one record for the whole site (`forlab:efc:xp:state`). Its keys name the lecture as `XC`: the plain code
(`4.2`) for English for Computing, and `<id>/4.2` for every other subject, so two subjects' Lecture 4.2 never
share an XP key. A page built before the move has no `FORLAB_SUBJECT`: the engine then assumes English for Computing.

**Adding a subject:** make `subjects/<id>/course.json` (`"subject": "<id>"`, `"name"`, optional `"lang": "ar"`),
copy `subjects/1904102/index.html` as its list page and change its text (keep the `FORLAB_SUBJECT` line and the
`lectures` markers), add its content to `content/<id>/` in forlab, then run `node tools/build-course.mjs`.

**Each subject looks like itself.** A lecture of another subject has an opening only with its own
`OPENINGS["<id>/<code>"]` scene (09-opening.js), and its colours are `.op[data-subject="<id>"][data-week="<n>"]` in
`lecture.css`; it never borrows English for Computing's scenes, week colours or summary scenes. `"period": "unit"` in
`course.json` makes a subject of units (National Culture): one page per unit (the build refuses two), listed as one card
of units that open straight away (no week to unfold), and named "Unit 4" everywhere a student reads it (title, crumb,
opening, the Arabic words: `unitWords` in `i18n-ar.js` turns المحاضرة 4.1 into الوحدة 4). The code (4.1) stays in the
links, the progress keys and the paywall. The "Show lecture instructions" switch appears only in a lecture with
instructions ("What to do" callouts, or optional sections other than the Summary); without it everything shows. Check a lecture of another subject with
`SUBJECT=<id> node .claude/skills/check-lecture/scripts/check-lecture.cjs 4-1`.

## Arabic subjects

A subject with `"lang": "ar"` in its `course.json` is drawn right to left, without changing how its Arabic is written:

- **Pages:** `lang="ar" dir="rtl"`, and `engine/i18n-ar.js` loads before the engine. That file puts Arabic in place
  of the engine's own English words (buttons, labels, messages, page titles, aria-labels), only where the whole text
  of a node is one of its entries, so the lecture's own text is never touched. **New interface text in the engine
  needs its Arabic there** (`W` for fixed words, `P` for words with a number or a name). On localhost, every English
  word still on an Arabic page is listed in `window.FORLAB_I18N_MISSING`.
- **Dialogs** (`ForlabUI.confirm` in theme.js) are out of the observer's reach: `ask()` in `11-note-popover.js`, the
  list page and `extra.js` pass their words through `ForlabI18n.t()` first. Do the same for any new dialog.
- **Layout:** grid and flex turn round by themselves. What is placed with `left` / `right` is turned round in the
  `html[dir="rtl"]` blocks at the end of `lecture.css` and `extra.css`. In new CSS prefer logical properties
  (`inset-inline-start`, `margin-inline-start`, `padding-inline-end`, `text-align:start`), or add an RTL rule.
  Arrows: `NEXT_ARROW` / `BACK_ARROW` (00-gate.js, extra.js) point the right way.
- **Letters:** no letter spacing, no made-up italic or bold (`font-synthesis:none`; italics are drawn upright and a
  little bolder), Arabic weights 300 to 700 in `fonts/` (declared by `ar-hints.js`, Thmanyah Sans first where installed),
  more line height. Never split an Arabic word into letters (a summary title word is written whole).
- **Not on Arabic pages:** the voice reader (its voices and text rules are English), AR Hints (no switch, no hints;
  the Arabic font still loads), the terminal look of the `type` block (a plain question and answer box instead, which
  ignores diacritics and the أ/إ/آ/ا, ة/ه, ى/ي differences), and English for Computing's opening scenes, week
  colours and summary scenes: a lecture of another subject has an opening only with its own `OPENINGS["<id>/<code>"]`,
  and the build refuses summary pages until the subject has its own scenes in `tools/summary-scenes.mjs`.
- **Quiz keys:** A to D also work by their place on the keyboard (`e.code`), so an Arabic layout works too.

**Testing an Arabic page** (nothing of this is committed): forlab has an Arabic test lecture in
`docs/session/dev/ar-fixture/9000001/`. Start the fake API with `FAKE_EXTRA_CONTENT=docs/session/dev/ar-fixture`, make
a copy of this repository outside it, add `subjects/9000001/course.json` (`"lang": "ar"`, one lecture 1.1 with 3
required sections, summary section 3, 3 quiz questions) and a copy of `subjects/1904102/index.html` there, run
`node tools/build-course.mjs` in the copy and serve it. Open `/subjects/9000001/lecture-1-1/`.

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
| `06-blocks-text.js` | text and practice blocks: `p sub list chips cards stats table callout toasts code reveal pick type`. A `reveal` with 5 or more short prompts (28 characters or less) is drawn as a grid of tiles; tiles marked 🔊 say their answer as they open (`say` overrides what is said) |
| `07-blocks-diagrams.js` | diagrams: `flow pipe builder chat reading layers unit gui clock gib` |
| `08-blocks-bytes.js` | one byte, lit up: `bits` (switches, lamps and a bus; binary, decimal, hex and octal), `bytelens` (one byte as a number, a character, a colour value and part of an address) and `units` (a staircase of units from a bit to a terabyte) |
| `08-blocks-conversions.js` | the conversion lab: `convlab` (binary ↔ decimal ↔ hex, explained one step at a time in the lecture's words) |
| `08-blocks-animations.js` | animated and interactive blocks: `surgery explode sort steps roles describe licence desktop installer`, and the `flip` and `stepper` helpers (a stepper given `narr(k)` speaks each step through `window.ForlabVoice` from `tools.js`) |
| `08-blocks-numlab.js` | number-systems lab: `wild` (numbers as they appear in a style sheet, a router label, a terminal, a textbook or code: guess the system, then the allowed digits light up and a live tool opens — a colour mixer, chmod permission switches, bytes to text, a hex expansion) `placewalk` (place value step by step: positions, place values, digit × place value, sum; plays by itself once), `utf8` (type text and see the UTF-8 bytes of each character), `race` (a download race: Mbps ÷ 8 = MB/s) and `colstep` (column addition and subtraction in base 2, 8, 10 or 16, one column at a time, with carry and borrow said in words, a practice mode and a decimal check) |
| `08-blocks-video.js` | a lecture video: `video` (16:9, its own controls, no download or picture-in-picture, no right-click, paused behind a black cover when the tab is hidden or loses focus, a drifting watermark with the reader's name) |
| `08-blocks-simulations.js` | simulations: `ramsim bars convert morph glossary` (`morph` also has `skin: "screens"`) |
| `08-blocks-ai.js` | week 7's AI labs: `trainlab learntypes spamlab applab coderun balance trustwheel`, and the small helpers the `vx-` blocks share (box, live line, tabs, stage) |
| `08-blocks-reading.js` | week 9, reading technical texts: `gazelab readlens scanrace docpage semver clues mainidea parse` |
| `08-blocks-process.js` | week 10, processes and procedures: `packetflow timewords safetysigns ssdlab sketchpad` |
| `09-build.js` | the page: hero, contents, sections, trace tool |
| `09-opening.js` | the lecture's opening: its title sequence on a stage above the title (below) |
| `10-quiz.js` | the final quiz: draws each attempt from the bank |
| `11-note-popover.js` | the `[[words::note]]` popovers |
| `12-find.js` | Find on the page and across lectures |
| `13-progress.js` | progress bar, contents, scroll reveal, start-up |
| `14-landing.js` | landing on `#sN` and keeping the place on refresh |

## A week's own look

`build()` (09-build.js) puts the lecture's week on the page: `<html data-subject="…" data-week="…">`. A week can then
change the whole lecture page in `lecture.css` under `html[data-subject="<id>"][data-week="<n>"]`. Every English for
Computing lecture uses `html[data-subject="1904102"][data-week]` for its "playground" look: white cards and choices with a 2px outline and a solid edge
below that moves down when pressed, a bright green main button with a dark label, sky blue for what is selected,
green number keys and mono labels with a dot over each section. It keeps the site's fonts. Such a look changes the
theme tokens (`--paper`, `--surface`, `--accent`, `--r`…), never fixed colours on surfaces, so a site theme the
reader picks still replaces its colours.

## The opening

Every lecture opens with a title sequence of its own, about three seconds long, on a stage above its title, in its
week's colours (the summary pages' colours). It starts from a point of light in the dark; an iris opens from it while
the camera pulls back, the scene builds itself out of the lecture's own `words` (up to 8, from its content file), and
the lecture's number arrives last. The title then rises in word by word, and the introduction, the facts and the
buttons follow.

| Lecture | Scene | What happens |
|---|---|---|
| 1.1 | `screen` | a laptop's cursor; the interface bursts out of the screen; the number is typed on it |
| 1.2 | `keys` | keycaps rain onto a keyboard; a prefix and its root (`re + boot`) slide together into one word |
| 1.3 | `badges` | name badges swing in on lanyards; speech bubbles type; skills are stuck on as stickers |
| 2.1 | `board` | a motherboard powers up; the parts drop into their sockets; the debug display shows the number |
| 2.2 | `blueprint` | a blueprint draws itself; lines run to what each part does; it is stamped with the number |
| 2.3 | `flaps` | a split-flap board flips through letters to the lecture's words |
| 3.1 | `stack` | the layers of software stack up; a crack is patched; up to date |
| 3.2 | `gui` | a Settings window opens; a pointer ticks a checkbox and turns on Dark mode; a dialog box |
| 3.3 | `install` | a box opens; its files fly to a laptop; 0 to 100%; installed, with confetti |
| 4.1 | `binary` | ones and zeros rain; bits roll and lock into a binary number under its place values |
| 4.2 | `byte` | eight bit tiles roll to one byte; bit, nibble and byte brackets; `0x41 = 65 = A`; a speed gauge and a Unicode code point with its character |
| 6.1 | `shield` | a shield with the CIA triangle guards a database; the threat's packets bounce off; a crack is patched |
| 6.2 | `phish` | an email hangs on a hook with red flags; a bug crawls; a padlock turns words into ciphertext |
| 6.3 | `respond` | a warning inside a ring of six response steps that fills step by step |
| 7.1 | `neurons` | labelled data goes into a neural network, light runs through its layers and a prediction comes out |
| 7.2 | `vision` | an eye opens and scans; every word it finds is caught in a detection box |
| 7.3 | `scales` | a pair of scales, benefits on one side, limitations and risks on the other: it swings, then balances |
| 9.1 | `gaze` | the look falls on a page of text in the shape of an F, line by line |
| 9.2 | `docs` | a documentation page opens like a browser window, with books, a README and questions around it |
| 9.3 | `pinboard` | a detective's board: the main idea in the middle, red thread to every clue around it |
| 10.1 | `conveyor` | the words travel along a conveyor as crates, stage by stage |
| 10.2 | `signs` | four safety signs swing from a rail, highest risk first; the parts of a procedure stand below |

- **Choosing a scene:** `OPENINGS` in `09-opening.js` names each lecture's scene. A lecture that is not there gets its
  week's (`WEEK_OPENING`: `screen`, `flaps`, `install`, `binary`), so a new lecture always has an opening.
- **Every week its own colours:** the stage takes its week's colours from `.op[data-week="N"]` in `lecture.css`
  (weeks 1–7, 9 and 10 so far; there was no week 8 lecture; `WEEK_COLOURS` in `09-opening.js` says how many weeks have them). A new week gets new colours and
  every new lecture its own scene, without being asked: never reuse an earlier week's look.
- **Words:** a scene gives a word its special look or place only when the word fits one of its patterns (in `badges` a
  job title becomes a badge; in `keys` `re + boot` becomes one key; in `binary` `1011₂` becomes bits and `#FF0000` a
  colour swatch). Any other word gets the scene's plain look, so a scene works with any lecture's words. Only the
  lecture's own words, its code and "Lecture" are written on the stage.
- **Canvas:** a scene is drawn on 800 × 320 units that scale with the stage (1em = 10 units). On a phone the stage is
  taller than that shape, so the sides are cut: keep what matters between x = 120 and x = 680.
- **Motion:** base styles are the finished scene; the animations (`lecture.css`, "the opening") bring it in under
  `.op.play`. With less motion the finished scene is simply there, still.
- **When it plays:** once the fonts are in, the loading screen has gone and the stage is on screen. It pauses while
  scrolled away; the button on the stage plays it again.
- **Hidden from:** screen readers (the title below says the same), Find and the voice.
- **Test:** `docs/session/dev/opening-test.js` in forlab.

To give a lecture a scene of its own, write a function `SC.name = function (W, code) { … }` beside the others
(`W.take(/pattern/)` takes a word that fits, `W.rest()` gives the others), add its styles to the opening's section of
`lecture.css`, and name it in `OPENINGS`.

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
