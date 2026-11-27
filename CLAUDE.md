# forlab-interactive (interactive.forlab.me)

The interactive lecture site for English for Computing (subject 1904102): the lecture engine, the lecture, extra-quiz
and summary pages, and `theme.js`. Static files, deployed by GitHub Pages on every push to `main`. The lecture
**content** and the API live in the sibling repository **forlab** (`../forlab`). Read `docs/ENGINE.md` for the engine,
and `../forlab/docs/ADDING-A-LECTURE.md` and `../forlab/docs/session/HANDOFF.md` before bigger work.
Adding a lecture, chapter or unit: follow that subject's playbook, `../forlab/docs/subjects/<id>/PLAYBOOK.md`
(the `add-lecture` skill in forlab), all of it, without being told; a new subject uses the `add-subject` skill there.

## The owner's rules

- **Ship every change:** PR into `main`, merge it yourself, confirm the deploy (the `ship` skill). Don't ask first.
- **No mistakes. Be fast.** Check in a real browser before shipping (the `check-lecture` skill), at phone widths too.
- **Curriculum only:** anything a student reads comes from the lecture (slides, lecturer's notes). Never invent
  facts, examples or terms. The content files are in forlab; the `curriculum-checker` agent there reviews them.
- **Every week looks unique, without being asked:** when you add a lecture from a new week, give that week its own
  summary scene and colours (`tools/summary-scenes.mjs` and `html[data-week]` in `engine/summary.css`), its own opening
  colours (`.op[data-week]` in `lecture.css`, and raise `WEEK_COLOURS` in `09-opening.js`), and give every lecture its
  own opening scene (`OPENINGS`). Never reuse or recolour an earlier week's design. Another subject (National Culture,
  3400100) never borrows English for Computing's designs: its scenes are `OPENINGS["<id>/<code>"]` and its colours
  `.op[data-subject="<id>"][data-week="<n>"]`. Check it in the browser next to the
  earlier weeks.
- **Secrets** live only in Azure app settings. Never put keys in code or chat.
- Write for students: plain, clear English in the UI, comments, commits and PRs.

## Build rules

- The lecture engine is shared by every subject and lives in `engine/`. `engine/lecture.js` is **built** from
  `engine/lecture/NN-*.js` (`node tools/build-lecture.mjs`).
  Edit the parts, never `lecture.js`. The parts are slices of one function: they share variables, and a `var` or
  `function` in one part is visible in all of them.
- Lecture pages, extra-quiz pages, summary pages and the lecture lists are built from each subject's
  `subjects/<id>/course.json` (`node tools/build-course.mjs`, which then rebuilds `lecture.js` too). English for
  Computing is `subjects/1904102/`.
- The engine never names a subject: it reads `window.FORLAB_SUBJECT` (id, name, store, lang, codes), which the build
  writes into every page. Use `S.id`, `S.name`, `"forlab:" + S.store + ":…"` and `XC` (XP keys), never `1904102`,
  `efc` or "English for Computing". See "One engine, many subjects" in `docs/ENGINE.md`.
- CI ("Built files match their sources") runs both with `--check`.
- The pages load `lecture.css`, `lecture.js`, `cliq.js`, `extra.*` and `summary.*` with `?v=<fingerprint>`, and
  `lecture.js` loads `tools.js` the same way, so browsers never keep an old copy. After changing any of them, run
  `node tools/build-course.mjs` (the hook does it after an edit; CI fails otherwise).
- The project hooks in `.claude/settings.json` rebuild automatically after an edit to a part or to `course.json`,
  refuse edits to `lecture.js`, and warn when `theme.js` stops matching `../forlab/theme.js`.
- `theme.js` must be **byte-identical** in both repositories (`cmp theme.js ../forlab/theme.js`). So must `ar-hints.js`
  (the AR Hints switch and the Arabic hints, loaded by theme.js) and `dictionary.js` (its terms; add new terms there). After changing
  either, raise the `?v=` number where theme.js loads `/ar-hints.js`. All Arabic text (hints, text boxes, the rest of the page) uses Thmanyah Sans only where the
  reader has it installed (its licence forbids serving it from the site), else IBM Plex Sans Arabic from `fonts/`.

## Traps learned the hard way

- **Arabic subjects** (`"lang": "ar"`) are drawn right to left: new interface text in the engine needs its Arabic in
  `engine/i18n-ar.js`, and new CSS uses logical properties (or an `html[dir="rtl"]` rule). See "Arabic subjects" in
  `docs/ENGINE.md`.
- `lecture.css` class names are global. Short names such as `.pop`, `.show` or `.type` are already used by other
  features: prefix new ones (`.bx-`, `.cl-`, `.st-`…).
- New blocks must use the theme tokens (`--surface`, `--sunk`, `--line`, `--ink`, `--muted`, `--accent`,
  `--accent-soft`, `--on-accent`) so they follow all five site themes and the reader's accent. Never use fixed dark panels or neon glows.
- `engine/tools.js` (notes, voice reader, `window.ForlabVoice`) loads **after** the page is built. Blocks must not
  need it at build time; listen for `forlab:voice-loaded`.
- Browsers allow sound only after a tap, click or key press on the page (Chrome and Edge sometimes earlier).
  Tutorials that play on scroll use `ForlabVoice.canPlay()` and fall back to "Tap to hear".
- The site draws its own text selection (`theme.js`, CSS Highlight API). Interactive blocks are
  `user-select: none` and are listed in the skip lists of `tools.js`.
- Main moves fast (other sessions merge often). Always branch from a fresh `origin/main`. Rebuild your change on top
  of main, never merge an old branch over newer work.
