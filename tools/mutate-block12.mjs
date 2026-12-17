#!/usr/bin/env node
/** mutate-block12 — each break of Block 12's Mobile Strike fix or its records must fail verify-block12. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = path.join(ROOT, "module/block3-workflow.mjs");
const MJ = path.join(ROOT, "module.json");
const CL = path.join(ROOT, "CHANGELOG.md");

const MUTATIONS = [
  [W, "the Explorer variant has no class (falls back like EoS's)", '    sourceClass: "Explorer",\n    passive: true,\n    hint: "Explorer: applied', '    passive: true,\n    hint: "Explorer: applied'],
  [W, "the wrong class", '    sourceClass: "Explorer",\n    passive: true,\n    hint: "Explorer: applied', '    sourceClass: "Carnivaleur",\n    passive: true,\n    hint: "Explorer: applied'],
  [W, "the entry removed", '  "mobile strike": {\n    sourceClass', '  "mobile strikeX": {\n    sourceClass'],
  [W, "pressing it spends AP", '    async use(actor) {\n      return card(actor, "Mobile Strike"', '    async use(actor) {\n      await actor.update?.({ "system.resources.ap.value": 0 });\n      return card(actor, "Mobile Strike"'],
  [W, "pressing it posts nothing", '      return card(actor, "Mobile Strike", [', '      return null && card(actor, "Mobile Strike", ['],
  [W, "not declared passive (a Use button on the sheet)", "    passive: true,\n", ""],
  [W, "the hint not automatic", 'hint: "Explorer: applied automatically.', 'hint: "Explorer: 2 AP.'],
  [MJ, "the version left at 0.15.0", '"version": "1.0.0-rc.1"', '"version": "0.15.0"'],
  [CL, "no changelog entry", "## 1.0.0-rc.1", "## 1.0.0"]
];
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block12.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block12: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
console.log(bad ? `mutate-block12: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block12: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
