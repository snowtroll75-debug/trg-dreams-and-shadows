#!/usr/bin/env node
/** mutate-block9b — each break of Block 9b's spells, rules, seams or wiring must fail verify-block9b. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block9b.mjs");
const W = path.join(ROOT, "module/block9b-workflow.mjs");
const D = path.join(ROOT, "module/dreamscape-workflow.mjs");
const SH = path.join(ROOT, "module/shadows-workflow.mjs");
const C = path.join(ROOT, "tools/content/block9b.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");

const MUTATIONS = [
  // R
  [R, "status bonuses summed", "if (value > 0 && (!best || value > best.value)) best =", "if (value > 0) best ="],
  [R, "the first-only bonus every time", "if (m?.on !== on || (m.first && firstDone)) continue;", "if (m?.on !== on) continue;"],
  [R, "a spent reroll offered again", "if (live(e) && r?.on === on && !r.spent) return", "if (live(e) && r?.on === on) return"],
  [R, "Eclipse's Partial blocks Resist Shaping", 'if (g === "partial") partial = true;', 'if (g === "partial") { partial = true; failure = true; }'],
  [R, "Eclipse's Fumble lets go", 'if (d === "failure" || d === "fumble") return "failure";', 'if (d === "failure") return "failure";'],
  [R, "Censer ignores without limit", "return Math.min(0, v + Math.max(0, int(ignores)));", "return 0;"],
  [R, "Dream Armour's points stack", "return Math.max(Math.max(0, int(currentTemp)), Math.max(0, int(granted)));", "return Math.max(0, int(currentTemp)) + Math.max(0, int(granted));"],
  [R, "Dream Armour takes everything when it ends", "return now - Math.min(now, Math.max(0, int(granted)));", "return 0;"],
  [R, "Dream Armour's warp ignored", 'export const armourGrant = (unlocks = []) => (unlocks.includes("dsArmourFour") ? 12 : 8);', "export const armourGrant = () => 8;"],
  [R, "Nightmare Rebuke's extra without Authority", "export const rebukeExtra = ({ nightmare = false, authority = false } = {}) => Boolean(nightmare && authority);", "export const rebukeExtra = ({ nightmare = false } = {}) => Boolean(nightmare);"],
  [R, "the extra die on a Success in full", 'if (d === "success") return 0.5;', 'if (d === "success") return 1;'],
  [R, "Citadel +2", "export const CITADEL_DC = 4;", "export const CITADEL_DC = 2;"],
  [R, "Dream Forge Major without the warp", 'export const forgeScales = (unlocks = []) => (unlocks.includes("dsForgeMajor") ? ["practical", "major"] : ["practical"]);', 'export const forgeScales = () => ["practical", "major"];'],
  [R, "the Grove allows combat", "allLucid: true, noCombat: true,", "allLucid: true,"],
  [R, "Oneiric Exchange leaves them in place", "return list.map((_, i) => list[(i + 1) % list.length]);", "return list;"],
  // C
  [C, "Candle's Aid bonus automatic", '2, { actions: ["aidAnother"] }, { auto: false })', '2, { actions: ["aidAnother"] }, { auto: true })'],
  [C, "Ink's bonus a status", '{ auto: false, oneShot: true, type: "item" })', '{ auto: false, oneShot: true })'],
  [C, "Seamlight on every check", '{ actions: ["dsFindTheSeam"] }, { auto: true, target: "self" })', '{ checkTypes: ["skill"] }, { auto: true, target: "self" })'],
  [C, "Nightmare Rebuke a d6", 'damage: { formula: "3d8", type: "mental" }', 'damage: { formula: "3d6", type: "mental" }'],
  [C, "Dream Armour's warp unnamed", '[{ unlocks: ["dsArmourFour"] }, { extraTargets: 1 }]', '[{}, { extraTargets: 1 }]'],
  [C, "Sever rolls no counteract", 'effects: [counteractRoll("the effect maintaining or creating the Dream Connection', 'effects: [note("the effect maintaining or creating the Dream Connection'],
  [C, "the block9b flag dropped", "flags: { block9b: true, ...(spec.flags ?? {}) }", "flags: { ...(spec.flags ?? {}) }"],
  // D (the dream seams)
  [D, "Test the Dream ignores the spells", '  modifiers.push(...spellMods(actor, "testTheDream", { firstDone: Boolean(state.testedOnce) }));\n', ""],
  [D, "Eclipse leaves Authority's +2", "const authorityBonus = authority && !eclipse.noAuthorityBonus;", "const authorityBonus = authority;"],
  [D, "Eclipse leaves Resist Shaping", "    if (eclipseOf(other.effects).noResist) continue;\n", ""],
  [D, "Citadel's DC unchanged", "skillDC(other.system?.skills?.mentalFocus?.total) + (citadel ? citadel.value : 0);", "skillDC(other.system?.skills?.mentalFocus?.total);"],
  [D, "Citadel's reroll for any resister", "for (const r of resisters.filter((x) => x.dc === dcs.dc))", "for (const r of resisters)"],
  [D, "Thread of Return never offered", "  if (failed(degree)) {\n    const used = await offerReroll(actor, \"wakeYourself\"", "  if (false) {\n    const used = await offerReroll(actor, \"wakeYourself\""],
  [D, "the backlash ignores Roots", '  modifiers.push(...spellMods(actor, "backlash"));\n', ""],
  [D, "the Covenant never holds", 'if (out.defeated && await (await import("./block9b-workflow.mjs")).covenantHolds(actor)) {', 'if (false) {'],
  [D, "Dream Forge charges 2 AP", 'await shapeTheDream(actor, state, profile, { ...opts, apCost: "" });', "await shapeTheDream(actor, state, profile, { ...opts });"],
  [SH, "Censer ignores nothing", "    const value = censeredPenalty(raw, ignores);\n", "    const value = raw;\n"],
  // W
  [W, "Dream Armour adds its points", "await D.setDreamTemp(t, armourTemp(s.temp, granted));", "await D.setDreamTemp(t, Number(s.temp) + granted);"],
  [W, "Dream Armour's points kept", "  await D.setDreamTemp(actor, armourEnds(s.temp, granted));\n", ""],
  [W, "Eclipse never ends", "  if (!holds && castId) {", "  if (false) {"],
  [W, "Eclipse's save every Sustain", "  if (round !== null && rec.lastRound === round) return;\n", ""],
  [W, "the extra die in full", "const amount = Math.floor(roll.total * rate);", "const amount = roll.total;"],
  [W, "Waking Bell skips Test the Dream", '      if (!D.stateOf(t).lucid) await D.testTheDreamFor(t, { label: "Waking Bell", bonus });\n', ""],
  [W, "the Covenant spends no Reaction", '  await h().spendReaction(actor, "Dreamward Covenant", { traits: "" });\n', ""],
  [W, "anyone opens the Grove", '    if (!game.user.isGM) return warn("Open the Grove: the GM opens it.");\n', ""],
  [W, "the Grove's entrants not Lucid", 'entry: "projected", lucid: true, source: "Grove Between Worlds"', 'entry: "projected", source: "Grove Between Worlds"'],
  [W, "any spell answered", '!spell?.getFlag?.(SYSTEM_ID, "block9b")) return;', ") return;"],
  [W, "Dream Armour on a physical entrant", '      if (!(await dreamFormed(t))) { lines.push(p(`${esc(t.name)} is not in a Dreamscape by Mental or Projected Entry: no effect.`)); continue; }\n      const s = D.stateOf(t);', "      const s = D.stateOf(t);"],
  [W, "the counteract dialog keeps your most PP", "      if (acting) acting.value = String(pp);\n", ""],
  // G and S
  [G, "the yes-step not registered", "  for (const [name, run] of Object.entries(B9B_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);\n", ""],
  [S, "the settle hook unwired", 'Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB9b(ctx).catch(b9b("a dream spell\'s cast")); });\n', ""]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block9b.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block9b: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (file === C) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block9b: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block9b: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
