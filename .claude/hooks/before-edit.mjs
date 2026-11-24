#!/usr/bin/env node
/* Claude Code hook (PreToolUse on Edit / MultiEdit / Write): refuses an edit to a file that is built from other files,
   and says which file to change instead. Exit code 2 blocks the edit and shows the message to Claude. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let input = {};
try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { process.exit(0); }
const target = input.tool_input && (input.tool_input.file_path || input.tool_input.path);
if (!target) process.exit(0);
const rel = path.relative(root, path.resolve(root, target)).split(path.sep).join("/");

if (/^subjects\/[^/]+\/assets\/lecture\.js$/.test(rel)) {
  process.stderr.write(
    `${rel} is built from its parts in ${rel.replace(/lecture\.js$/, "lecture/")}NN-*.js (node tools/build-lecture.mjs; CI checks it). ` +
    "Edit the part instead: lecture.js is rebuilt automatically after the edit.\n");
  process.exit(2);
}
process.exit(0);
