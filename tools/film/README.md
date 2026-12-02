# The unit film

A 3D fly-over film of a lecture page (now: National Culture, unit 4). The camera glides down the page and
stops at the parts worth reading. Each part floats up to face the screen and stays long enough to read.
Then the camera rises, dives into the opening and ends on a title card. The film is drawn from the **live
page**, so after you change the unit's text, run it again and the film shows the new text.

## Make the film again (after changing the unit)

1. Change the text in `../forlab/content/3400100/lecture-4-1.js` as usual.
2. Start the two local servers (from the folder that holds both repositories):

   ```bash
   (cd forlab-interactive && python3 -m http.server 8765 --bind 127.0.0.1) &
   (cd forlab && env PORT=3999 VOICE_FAKE=1 node docs/session/dev/fake-api.mjs 3999) &
   ```

3. In `forlab-interactive/tools/film`:

   ```bash
   rm -rf out && node capture.cjs
   ```

   ```bash
   node render.cjs stills 3,13,24,64
   ```

   ```bash
   node render.cjs frames 60
   ```

   ```bash
   node render.cjs encode 60
   ```

   The film is `out/unit-film-60fps.mp4`. `node render.cjs info` prints its length and its reading stops.
   A stopped `frames` run continues where it left off. Delete `out/frames-60` after a text change.

## What you can change in `film.config.json`

- `closing`: the two lines on the end card (`line1`, `line2`), from the unit's own wording.
- `stops`: the parts the film stops at, in page order. The names are the parts `capture.cjs` photographs:
  `opstage` (the opening picture), `aims` (the aims list), `stat` (the numbers), `radar` (the levels diagram),
  `quote` (the first quote), `quizcard` (the quiz). Add `"seconds": 6` to a stop to fix its reading time, or
  `"shift": 0.3` to stop a little later.
- Reading time is `readBase + words × readPerWord` seconds, between `readMin` and `readMax`.
- `floatWidth` / `floatHeight`: the largest size, in pixels, that a floating part takes on screen.
- `fps`, `shutter` (motion blur) and `maxSubframes` (its quality).

`floor.webp` is the studio floor under the page. `out/` is not kept in git.
