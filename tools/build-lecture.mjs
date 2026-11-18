/* Joins the lecture engine's parts (subjects/1904102/assets/lecture/*.js, in file-name order) into
   subjects/1904102/assets/lecture.js, the one file the lecture pages load.
   Edit the parts, then run:  node tools/build-lecture.mjs
   Check only (exit 1 if lecture.js is out of date):  node tools/build-lecture.mjs --check
   The parts are slices of one function, so they share its variables; a part on its own is not a script. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "subjects/1904102/assets/lecture");
const out = path.join(root, "subjects/1904102/assets/lecture.js");
const parts = fs.readdirSync(dir).filter((f) => /^\d\d-[\w-]+\.js$/.test(f)).sort();
const built = parts.map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("");
const now = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";

if (process.argv.includes("--check")) {
  if (built !== now) {
    console.error("lecture.js does not match its parts. Run: node tools/build-lecture.mjs");
    process.exit(1);
  }
  console.log(`lecture.js matches its ${parts.length} parts.`);
} else {
  try { new Function(built); } catch (err) { console.error("The joined engine does not parse: " + err.message); process.exit(1); }
  if (built !== now) fs.writeFileSync(out, built);
  console.log(`lecture.js ${built === now ? "already up to date" : "built"} from ${parts.length} parts.`);
}
