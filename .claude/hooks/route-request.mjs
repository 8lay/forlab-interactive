#!/usr/bin/env node
/* UserPromptSubmit hook: when a message asks to add a lecture, chapter, unit, week or subject (or sends slides or a
   PDF), it puts the list of subjects and their playbooks into the conversation, so the subject's standing rules are
   followed without the owner giving them again. The list is read from docs/subjects/ every time, so a new playbook
   is known as soon as it is written. Identical in forlab and forlab-interactive. Never blocks a message. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let input = "";
try { input = fs.readFileSync(0, "utf8"); } catch {}
let prompt = "";
try { prompt = String(JSON.parse(input).prompt || ""); } catch { process.exit(0); }

const ask = /\b(add|adding|new|create|make|upload|build|start|put)\b|أضف|اضف|ضيف|إضافة|اضافة|جديد|جديدة|نزّل|نزل/i;
const thing = /\b(lectures?|chapters?|units?|weeks?|subjects?|courses?|lessons?|slides?|modules?)\b|محاضر|وحد|فصل|ماد|درس|مقرر/i;
const file = /\.(pdf|pptx?|docx?)\b/i;
if (!((ask.test(prompt) && thing.test(prompt)) || file.test(prompt))) process.exit(0);

/* the playbooks live in forlab: this repository, or ../forlab beside forlab-interactive */
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = [here, path.join(here, "..", "forlab"), path.join(here, "forlab")].find((d) => fs.existsSync(path.join(d, "docs", "subjects")));
if (!base) process.exit(0);
const docs = path.join(base, "docs", "subjects");
const site = [path.join(base, "..", "forlab-interactive"), here].find((d) => fs.existsSync(path.join(d, "subjects")));

const rows = [], missing = [];
for (const id of fs.readdirSync(docs).filter((d) => /^\d+$/.test(d)).sort()) {
  const pb = path.join(docs, id, "PLAYBOOK.md");
  if (!fs.existsSync(pb)) { missing.push(id); continue; }
  const title = (fs.readFileSync(pb, "utf8").match(/^#\s+(.+)$/m) || [, id])[1];
  rows.push(`- ${id}: ${title} -> forlab/docs/subjects/${id}/PLAYBOOK.md`);
}
if (site) for (const d of fs.readdirSync(path.join(site, "subjects"))) {
  if (/^\d+$/.test(d) && fs.existsSync(path.join(site, "subjects", d, "course.json")) && !fs.existsSync(path.join(docs, d, "PLAYBOOK.md")) && !missing.includes(d)) missing.push(d);
}

const text = [
  "Subject playbooks (the owner's standing rules; follow them without being told and without asking first):",
  ...rows,
  missing.length ? `- No playbook yet for: ${missing.join(", ")}. Write one from forlab/docs/subjects/_template/ before adding to it.` : "",
  "Adding a lecture, chapter or unit: use the add-lecture skill and follow that subject's PLAYBOOK.md completely (through review and shipping both repositories).",
  "Adding a new subject: use the add-subject skill (it writes the subject's playbook first).",
  "A new standing rule from the owner (always / never / from now on) goes into that subject's playbook in the same change."
].filter(Boolean).join("\n");

process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: text } }));
