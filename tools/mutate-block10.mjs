#!/usr/bin/env node
/** mutate-block10 — each break of Block 10's gear, poisons, reader or wiring must fail verify-block10. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C = path.join(ROOT, "tools/content/block10.mjs");
const PS = path.join(ROOT, "tools/content/poison-stages.mjs");
const F = path.join(ROOT, "tools/content/foundation.mjs");
const G = path.join(ROOT, "module/registration.mjs");

const MUTATIONS = [
  // C — the content
  [C, "½ lb read as nothing", '  if (/^½/.test(t)) return 0.5;\n', ""],
  [C, "the Roosthook given the Memory Staff's text", "export const SUPPLIED_DESCRIPTION = Object.freeze({\n  Roosthook:", "export const SUPPLIED_DESCRIPTION = Object.freeze({\n  RoosthookX:"],
  [C, "AR never read", 'const arOf = (traits) => Number((/\\bAR (\\d+)/.exec(traits) ?? [])[1] ?? 0);', "const arOf = () => 0;"],
  [C, "the needle a melee weapon", '  if (w.group === "Dart") doc.system.attackMode = "thrown";\n', ""],
  [C, "the Discreet rule on every armour", "...(/Discreet/.test(a.traits) ? BOOK_B10.discreet : [])", "...BOOK_B10.discreet"],
  [C, "the kits' bonuses automatic", "conditional({ kind: \"modifier\", value, type, label, scope, auto: false, when, ...extra })", "conditional({ kind: \"modifier\", value, type, label, scope, auto: true, when, ...extra })"],
  [C, "the Mirror Probe a bonus", 'mod(-2, "circumstance", "Mirror Probe"', 'mod(2, "circumstance", "Mirror Probe"'],
  [C, "the Forgery Case on every check", '{ actions: ["createForgery"] }', '{ checkTypes: ["skill"] }'],
  [C, "the grapnel not a grappling hook", 'const GEAR_FLAGS = { "Folding Grapnel": { goodsUse: "grapplingHook" } };', "const GEAR_FLAGS = {};"],
  [C, "the Trapmaker's Roll without uses", "const GEAR_USES = { \"Trapmaker's Roll\": 10 };", "const GEAR_USES = {};"],
  [C, "Gravebell Resin 2 AP as printed", 'export const ACTIVATION_RULINGS = Object.freeze({ "GRAVEBELL RESIN": "Interact (1 AP)" });', "export const ACTIVATION_RULINGS = Object.freeze({});"],
  [C, "injury poisons held in one hand", 'const hands = Number((/held in (\\d)/.exec(p.usage) ?? [])[1] ?? 1);', "const hands = 1;"],
  [C, "the stage line left off the card", "description: [...p.description, p.stages].join(\"\\n\\n\"),", "description: p.description.join(\"\\n\\n\"),"],
  [C, "the reader's note shipped", "  rest.stages = rest.stages.map(({ unread, ...stage }) => stage);\n", ""],
  // PS — the reader
  [PS, "F3: a missing interval left empty", "      const interval = s.interval || previous;", "      const interval = s.interval;"],
  [PS, "F2: a condition's own bracket dropped", "      if (m[3]) c.duration = m[3].trim();\n", ""],
  [PS, "Q2: bleed read as poison damage", '    if ((m = /^(\\d*d\\d+) bleed damage$/i.exec(part))) { out.conditions.push({ key: "bleeding", value: m[1] }); continue; }\n', ""],
  [PS, "the poison critical missed", "    if (/^(a )?poison critical$/i.test(part)) { out.critical = true; continue; }\n", ""],
  [PS, "flat-footed not known", '"flat-footed": "flatFooted", ', ""],
  [PS, "F4: the sentences after the stages read as a stage", "  const cut = /\\)?\\.\\s+(?=[A-Z])/.exec(text);", "  const cut = null;"],
  // F and G — packs and trait
  [F, "the armour pack empty", '  { name: "ds-armour", extends: "armour", docs: ARMOUR_B10 },', '  { name: "ds-armour", extends: "armour", docs: [] },'],
  [G, "Discreet not registered", 'export const TRAITS = Object.freeze(["Dream", "Discreet"]);', 'export const TRAITS = Object.freeze(["Dream"]);']
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block10.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block10: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (file !== G) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block10: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block10: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
