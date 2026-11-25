/* Joins the lecture engine's parts (subjects/1904102/assets/lecture/*.js, in file-name order) into
   subjects/1904102/assets/lecture.js, the one file the lecture pages load.
   Edit the parts, then run:  node tools/build-lecture.mjs
   Check only (exit 1 if lecture.js is out of date):  node tools/build-lecture.mjs --check
   The parts are slices of one function, so they share its variables; a part on its own is not a script.
   "__TOOLS_V__" in a part becomes a short fingerprint of assets/tools.js, so the pages load the newest tools.js
   (tools.js?v=…) instead of an old copy a browser kept. After changing tools.js, run this again. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "subjects/1904102/assets/lecture");
const out = path.join(root, "subjects/1904102/assets/lecture.js");

/* a short fingerprint of some text: it changes whenever the text changes */
export function fingerprint(text) { return crypto.createHash("sha1").update(text).digest("hex").slice(0, 10); }

/* the engine as it would be built; overrides: { "12-find.js": "new text" } for parts about to change */
export function buildEngine(overrides = {}) {
  const parts = fs.readdirSync(dir).filter((f) => /^\d\d-[\w-]+\.js$/.test(f)).sort();
  const tools = fs.readFileSync(path.join(root, "subjects/1904102/assets/tools.js"), "utf8");
  const built = parts.map((f) => (f in overrides ? overrides[f] : fs.readFileSync(path.join(dir, f), "utf8"))).join("")
    .split("__TOOLS_V__").join(fingerprint(tools));
  return { parts, built };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { parts, built } = buildEngine();
  const now = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";
  if (process.argv.includes("--check")) {
    if (built !== now) {
      console.error("lecture.js does not match its parts (or tools.js changed). Run: node tools/build-lecture.mjs");
      process.exit(1);
    }
    console.log(`lecture.js matches its ${parts.length} parts.`);
  } else {
    try { new Function(built); } catch (err) { console.error("The joined engine does not parse: " + err.message); process.exit(1); }
    if (built !== now) fs.writeFileSync(out, built);
    console.log(`lecture.js ${built === now ? "already up to date" : "built"} from ${parts.length} parts.`);
  }
}
