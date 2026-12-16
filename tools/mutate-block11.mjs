#!/usr/bin/env node
/** mutate-block11 — each break of Block 11's magical items, their tables or their wiring must fail verify-block11. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C = path.join(ROOT, "tools/content/block11.mjs");
const M = path.join(ROOT, "module/block11.mjs");
const W = path.join(ROOT, "module/block11-workflow.mjs");
const D = path.join(ROOT, "module/dreamscape-workflow.mjs");
const SW = path.join(ROOT, "module/shadows-workflow.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const F = path.join(ROOT, "tools/content/foundation.mjs");
const BUILDS = new Set([C, M, F]);

const MUTATIONS = [
  // C — the content
  [C, "the italic line left plain", "...(e.flavour ? [`<em>${e.flavour}</em>`] : [])", "...(e.flavour ? [e.flavour] : [])"],
  [C, "the Activate line left off the card", "  if (e.activate) head.push(`Activate ${e.activate}.`);\n", ""],
  [C, "a shield's DB taken as printed", "if (db !== null) system.defenceBonus = Math.max(1, db - potency);", "if (db !== null) system.defenceBonus = db;"],
  [C, "no Potency rune on the specific items", 'system.runes = potency ? `Potency ${ROMAN[potency - 1]}` : "";', 'system.runes = "";'],
  [C, "the printed HP ignored", "    if (hp !== null) system.hp = { value: hp, max: hp };\n", ""],
  [C, "the Crown refused through Reflected Gear", 'export const REFLECTED_GEAR_ITEMS = Object.freeze(["Crown of the Unwritten Law", ', "export const REFLECTED_GEAR_ITEMS = Object.freeze([", M],
  [C, "the Lantern given no spell", '  if (e.name === "LANTERN OF THE FAR THRESHOLD") abilities.push(LANTERN_SPELL);\n', ""],
  [C, "the Gloves' offer dropped", '  "GLOVES OF THE PATIENT MECHANISM": [mod(2, "status"', '  "GLOVES OF THE PATIENT MECHANISMX": [mod(2, "status"'],
  [C, "a one-check bonus kept after the check", 'const grant = (label, value, scope, when, { oneShot = false, bonusType = "status" } = {}) => ({ kind: "modifier", value, bonusType, label, scope, when, auto: false, oneShot });', 'const grant = (label, value, scope, when, { oneShot = false, bonusType = "status" } = {}) => ({ kind: "modifier", value, bonusType, label, scope, when, auto: false, oneShot: false });'],
  [C, "the Phial's eight hours lost", '  "PHIAL OF LUCID GLASS": { duration: "8 hours",', '  "PHIAL OF LUCID GLASS": { duration: "1 hour",'],
  [C, "the trigger left in the consumable's activation", 'activation: e.activate.replace(/; Trigger .*$/, ""),', "activation: e.activate,"],
  // M — the tables
  [M, "Echo Dampening 1/minute", 'label: "Echo Dampening", verb: "Contemplative", apCost: 1, frequency: "1/hour"', 'label: "Echo Dampening", verb: "Contemplative", apCost: 1, frequency: "1/minute"'],
  [M, "Seamfast a status bonus", '{ checkTypes: ["save"], traits: ["translocation"] }, "resistance")', '{ checkTypes: ["save"], traits: ["translocation"] }, "status")'],
  [M, "the Mask's bonus pre-ticked", 'const offered = (label, value, scope, when, type = "status") => ({ kind: "modifier", value, type, label, scope, auto: false, when });', 'const offered = (label, value, scope, when, type = "status") => ({ kind: "modifier", value, type, label, scope, auto: true, when });'],
  [M, "the Rope 1/day", 'ropeOfTheRememberedClimb: { label: "Remember the Route", activation: "Command (1 AP)", frequency: "1/hour"', 'ropeOfTheRememberedClimb: { label: "Remember the Route", activation: "Command (1 AP)", frequency: "1/day"'],
  [M, "Bastion on Wake Yourself", '  return !/wake yourself|nightmare backlash/i.test(String(label ?? ""));', '  return !/nightmare backlash/i.test(String(label ?? ""));'],
  [M, "Bastion on a Failure", '  if (String(degree) !== "partial") return false;\n', ""],
  [M, "the Brooch outside Mental Static", '  if (type !== "skill" || !underMentalStatic) return false;', '  if (type !== "skill") return false;'],
  [M, "the Backlash below 0", "  for (const r of reductions) left = Math.max(0, left - Math.max(0, Math.trunc(Number(r) || 0)));", "  for (const r of reductions) left = left - Math.max(0, Math.trunc(Number(r) || 0));"],
  [M, "the Petal keeps the second", "  return LADDER.indexOf(String(b)) > LADDER.indexOf(String(a)) ? String(b) : String(a);", "  return String(b);"],
  // W — the workflow
  [W, "Bastion makes a Failure", 'return { degree: "success", label: "Bastion of the Waking Self"', 'return { degree: "failure", label: "Bastion of the Waking Self"'],
  [W, "Shadow Reckoning ignores 2", "ignoreDR: 5,", "ignoreDR: 2,"],
  [W, "the Potion never marked", "  if (!actor?.isOwner || spell?.name !== SECOND_BREATH.name) return;", "  return;"],
  [W, "Bastion never told of a Partial", "    partial: true,\n    async after(ctx) {", "    async after(ctx) {"],
  [W, "Hollow Resonance against the wrong DC", 'label: "Hollow Resonance — Will Save (basic)", dc: levelDC(8)', 'label: "Hollow Resonance — Will Save (basic)", dc: levelDC(1)'],
  [W, "Hollow Resonance's save ignored", "    const dealt = Math.floor(rolled * bs.damageMultiplier);", "    const dealt = rolled;"],
  // D, SW, G — the engine and the registration
  [D, "Reflected Gear refuses the Crown", '  if (item?.flags?.[MODULE_ID]?.reflectedGear === true) return "";\n', ""],
  [D, "the Crown gives Authority's +2", "const authorityBonus = authority && !eclipse.noAuthorityBonus;", "const authorityBonus = fundamental && !eclipse.noAuthorityBonus;"],
  [D, "the Archivist's hour never spent", "      if (archivist) await archivist.spend();\n", ""],
  [D, "Backlash damage applied unreduced", "if (reduced.amount > 0) await helpers().applyTypedDamage(actor, { amount: reduced.amount,", "if (reduced.amount > 0) await helpers().applyTypedDamage(actor, { amount: roll.total,"],
  [SW, "Echo Dampening ignored", "let ignores = censerIgnores(ctx.actor?.effects) + echo;", "let ignores = censerIgnores(ctx.actor?.effects);"],
  [G, "the runes never registered", "  api.registerRunes(RUNES_B11.map(runeRegistration), moduleId);\n", ""],
  [F, "the wondrous pack empty", '  { name: "ds-wondrous", extends: "wondrous", docs: WONDROUS_B11 },', '  { name: "ds-wondrous", extends: "wondrous", docs: [] },']
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block11.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block11: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file0, name, from, to, override] of MUTATIONS) {
  const file = override ?? file0;
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (BUILDS.has(file)) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block11: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block11: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
