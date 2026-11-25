#!/usr/bin/env node
/* Claude Code hook (PostToolUse on Edit / MultiEdit / Write): keeps built files in step with their sources, and
   theme.js the same in both repositories.
     subjects/<s>/assets/lecture/NN-*.js  → node tools/build-lecture.mjs   (lecture.js; CI checks it)
     subjects/<s>/course.json             → node tools/build-course.mjs    (lecture pages, lists, lecture.js)
     subjects/<s>/assets/*.css, tools.js… → node tools/build-course.mjs    (the ?v= fingerprints in the pages)
     theme.js                             → compared with ../forlab/theme.js, which must be byte-identical
   A failure exits with code 2, so Claude sees the message and fixes it. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let input = {};
try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { process.exit(0); }
const target = input.tool_input && (input.tool_input.file_path || input.tool_input.path);
if (!target) process.exit(0);
const file = path.resolve(root, target);
const rel = path.relative(root, file).split(path.sep).join("/");

function run(script) {
  try {
    execFileSync(process.execPath, [path.join(root, script)], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    return null;
  } catch (error) {
    return `${script} failed after editing ${rel}:\n${String(error.stdout || "")}${String(error.stderr || "")}`.trim();
  }
}

let problem = null;
if (/^subjects\/[^/]+\/assets\/lecture\/\d\d-[\w-]+\.js$/.test(rel)) problem = run("tools/build-lecture.mjs");
else if (/^subjects\/[^/]+\/course\.json$/.test(rel)) problem = run("tools/build-course.mjs");
/* the pages load these with ?v=<fingerprint> (and lecture.js loads tools.js the same way): refresh the fingerprints */
else if (/^subjects\/[^/]+\/assets\/(tools|cliq|extra|summary)\.js$|^subjects\/[^/]+\/assets\/[\w-]+\.css$/.test(rel)) problem = run("tools/build-course.mjs");
else if (rel === "theme.js") {
  const other = path.resolve(root, "../forlab/theme.js");
  if (fs.existsSync(other) && !fs.readFileSync(other).equals(fs.readFileSync(file))) {
    problem = "theme.js now differs from ../forlab/theme.js. The two copies must be byte-identical: " +
      "make the same change there (or copy this file over) and ship both repositories.";
  }
}
if (problem) { process.stderr.write(problem + "\n"); process.exit(2); }
process.exit(0);
