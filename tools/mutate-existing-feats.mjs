#!/usr/bin/env node
/** mutate-existing-feats — each break of Chapter 5's existing-feat lists or their registration must fail verify-existing-feats. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const E = path.join(ROOT, "module/existing-feats.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const SRC = path.join(ROOT, "docs/sources/existing-feats-2026-12-16.md");
const MUTATIONS = [
  [E, "the misprint kept", '"Master of Aid", "Polyglot Savant",', '"Master of Aid", "Polygot Savant",'],
  [E, "Small Folk Rider for every Goblin", 'Object.freeze({ name: "Small Folk Rider", heritages: Object.freeze(["Rukkar"]) })', '"Small Folk Rider"'],
  [E, "a racial feat dropped", '"Pack Instinct", ', ""],
  [E, "a racial feat added", '"Shadowy Guise"]', '"Shadowy Guise", "Darkened Veil"]'],
  [E, "Vanguard for every class", 'Nightblade: Object.freeze(["Mastermind"]),', 'Nightblade: Object.freeze(["Mastermind", "Vanguard"]),'],
  [E, "the Vexblade without Vanguard", 'Vexblade: Object.freeze(["Mastermind", "Vanguard"])', 'Vexblade: Object.freeze(["Mastermind"])'],
  [E, "the Mindweaver given class feats", "export const EXISTING_CLASS_FEATS = Object.freeze({\n", "export const EXISTING_CLASS_FEATS = Object.freeze({\n  Mindweaver: Object.freeze([\"Combat Awareness\"]),\n"],
  [E, "a class feat misnamed", '"Twin Parry", "Twin Riposte"]', '"Twin Parry", "Twin Ripost"]'],
  [E, "the Explorer's Mobile Shot dropped", '"Guarded Move", "Mobile Shot", ', '"Guarded Move", '],
  [E, "the races not registered", '    api.registerFeatAccess?.("race", race,', '    void ("race", race,'],
  [E, "the heritage lost in registration", '{ name: f.name, heritages: [...f.heritages] }', 'f.name'],
  [E, "the archetypes not registered", 'api.registerFeatAccess?.("archetype", cls, [...names], moduleId);', "void names;"],
  [E, "the class feats registered as race", 'api.registerFeatAccess?.("class", cls, [...feats], moduleId);', 'api.registerFeatAccess?.("race", cls, [...feats], moduleId);'],
  [G, "nothing registered", "  registerExistingFeats(api, moduleId);\n", ""],
  [SRC, "the source text changed under the JSON", "Ferocious Charge, Graceful Step", "Ferocious Charge, Feline Grace"]
];
const env = { ...process.env };
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-existing-feats.mjs")], { stdio: "pipe", env }); return true; } catch { return false; } };
const JSONF = path.join(ROOT, "tools/content/existing-feats.json");
const jsonBefore = fs.readFileSync(JSONF, "utf8");
if (!run()) { console.log("mutate-existing-feats: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { survived = run(); } finally { fs.writeFileSync(file, original); fs.writeFileSync(JSONF, jsonBefore); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
console.log(bad ? `mutate-existing-feats: ${bad} of ${MUTATIONS.length} not caught` : `mutate-existing-feats: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
