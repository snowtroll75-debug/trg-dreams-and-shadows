#!/usr/bin/env node
/** mutate-block9a — each break of Block 9a's spells, rules or wiring must fail verify-block9a. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block9a.mjs");
const W = path.join(ROOT, "module/block9a-workflow.mjs");
const C = path.join(ROOT, "tools/content/block9a.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");

const MUTATIONS = [
  // R
  [R, "Choke's Critical affects it", 'if (d === "heroic" || d === "critical") return { dice: "", airLost: 0, suffocates: false, ends: true };', 'if (d === "heroic") return { dice: "", airLost: 0, suffocates: false, ends: true };'],
  [R, "Choke's Fumble loses one round of air", 'return { dice: "4d6", airLost: 3, suffocates: true, ends: false };', 'return { dice: "4d6", airLost: 1, suffocates: true, ends: false };'],
  [R, "Choke's Partial loses no air", 'if (d === "partial") return { dice: "2d6", airLost: 1,', 'if (d === "partial") return { dice: "2d6", airLost: 0,'],
  [R, "Choke immobilises without the warp", "export const chokeImmobilises = (raw, unlocked) => Boolean(unlocked) && atLeastFailure(degreeOf(raw));", "export const chokeImmobilises = (raw) => atLeastFailure(degreeOf(raw));"],
  [R, "Moonthread's Failure allows Step", "if (atLeastFailure(d)) return { speed: -10, noStep: true };", "if (atLeastFailure(d)) return { speed: -10, noStep: false };"],
  [R, "Shadow Pin freed on a Partial", 'export const shadowPinFreed = (raw) => atLeastSuccess(degreeOf(raw));', 'export const shadowPinFreed = (raw) => degreeOf(raw) !== "failure";'],
  [R, "Animated Assault's sustain ignores the warps", "  return `${1 + warps}d8`;", "  return \"1d8\";"],
  [R, "Dissonant's Fumble only to your next turn's start", 'if (d === "fumble" || d === "blunder") return "endOfCasterTurn";', 'if (d === "fumble" || d === "blunder") return "startOfCasterTurn";'],
  [R, "Explode Head's death save on a Critical", 'if (dead || d === "critical" || d === "heroic") return false;', 'if (dead) return false;'],
  [R, "Explode Head kills on a Partial", "export const explodeHeadKills = (raw) => atLeastFailure(degreeOf(raw));", "export const explodeHeadKills = (raw) => degreeOf(raw) !== \"success\";"],
  [R, "Returning Step's mile ignored", '  if (u.has("dsReturnMile")) return 5280;\n', ""],
  [R, "Shadow Reprisal at any range", "return Boolean(hits) && Boolean(melee) && Number(distanceFeet) <= REPRISAL.feet;", "return Boolean(hits) && Boolean(melee);"],
  // C
  [C, "\"all\" is not the four traditions", '  if (raw === "all") return TRADITIONS.join(", ");\n', ""],
  [C, "the 30-feet ranges kept", 'const feet = (s) => String(s ?? "").replace(/(\\d+)-feet\\b/g, "$1 feet").replace(/\\.$/, "");', 'const feet = (s) => String(s ?? "");'],
  [C, "Explode Head's Fumble critical lost", 'criticalOn: { failure: "minor", fumble: "serious" }', 'criticalOn: { failure: "minor" }'],
  [C, "Choke's ladder doubled", 'ladder: { critical: "", success: "1d6", partial: "2d6", failure: "3d6", fumble: "4d6" }, damageType: "subdual"', 'ladder: { critical: "", success: "2d6", partial: "2d6", failure: "3d6", fumble: "4d6" }, damageType: "subdual"'],
  [C, "Coil's penalty on every attack", '{ checkTypes: ["attack"], reaction: true }, { oneShot: true }),', '{ checkTypes: ["attack"] }, { oneShot: true }),'],
  [C, "Anticipate Peril +5", 'grant("Anticipate Peril", "your next Initiative roll", 10,', 'grant("Anticipate Peril", "your next Initiative roll", 5,'],
  [C, "Shadow Reprisal a 2 AP cast", '    castAP: "reaction", defence: "Basic Reflex", damage: { formula: "3d8", type: "slashing" },', '    defence: "Basic Reflex", damage: { formula: "3d8", type: "slashing" },'],
  [C, "the cantrips lose their CL durations", '{ 16: "1 hour" } }),\n  S("Choke"', '{} }),\n  S("Choke"'],
  [C, "Choke's Critical takes the Success rung", 'ladder: { critical: "", success: "1d6", partial: "2d6"', 'ladder: { success: "1d6", partial: "2d6"'],
  [C, "Explode Head's Critical takes 5d6", 'ladder: { critical: "", success: "5d6"', 'ladder: { success: "5d6"'],
  [C, "the block9 flag dropped", "flags: { block9: true, ...(spec.flags ?? {}) }", "flags: { ...(spec.flags ?? {}) }"],
  // W
  [W, "the cast's entry never learns the target", "targets: [...(e.targets ?? []), target.uuid] } : e", "targets: [...(e.targets ?? [])] } : e"],
  [W, "Choke's effect placed behind the core's back", 'await placeEffect(caster, target, effect("ds-choked"', 'await h().createEffectsOn(target, effect("ds-choked"'],
  [W, "records of ended casts kept forever", ".filter(([id]) => live.has(id))", ".filter(([id]) => id)"],
  [W, "any spell answered", '!spell?.getFlag?.(SYSTEM_ID, "block9")) return;', ") return;"],
  [W, "Choke's air never comes back", "    await D.restoreAir(actor);\n", ""],
  [W, "Choke allows verbal components", 'sys: { castingRestriction: "verbal" }', "sys: {}"],
  [W, "Choke's cast damage dealt twice", "if (!initial && r.dice) {", "if (r.dice) {"],
  [W, "Dissonant reactions allowed", "sys: { ...clock.sys, noReactions: true }", "sys: { ...clock.sys }"],
  [W, "Explode Head's burst at any range", "feetBetween(x, here) <= EXPLODE_HEAD.burstFeet", "feetBetween(x, here) <= 9999"],
  [W, "Explode Head never kills", "      await killOutright(target);\n", ""],
  [W, "Animated Assault's sustain unanswered", '  if (spellName === "Animated Assault") {', '  if (spellName === "Animated Assault (never)") {'],
  [W, "Shadow Pin's save never frees", "      if (!shadowPinFreed(save?.outcome?.degree)) continue;", "      continue;"],
  [W, "Shadow Reprisal on a ranged hit", "if (!ctx.hits || !ctx.melee || ctx.thrown) return;", "if (!ctx.hits) return;"],
  [W, "Refracted keeps the second roll", "return { reroll: true, keepBetter: true, label: \"Refracted Moment\"", "return { reroll: true, label: \"Refracted Moment\""],
  [W, "Refracted on an advantaged save", '      if (ctx.check?.bias === "advantage" || ctx.check?.rerolled) return null;\n', ""],
  [W, "Astral Weapon's type never restored", '    if (was !== undefined) await weapon.update({ "system.damageType": was,', '    if (false) await weapon.update({ "system.damageType": was,'],
  [W, "Returning Step beyond reach", "if (feetBetween(tok, { x: anchor.x, y: anchor.y }) > Number(anchor.reach ?? 500))", "if (false)"],
  // G and S
  [G, "Refracted Moment not registered", "  for (const [key, spec] of Object.entries(B9A_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);\n", ""],
  [S, "the settle hook unwired", 'Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB9a(ctx).catch(b9a("a Grimoire spell\'s cast")); });\n', ""],
  [S, "the sustain hook unwired", 'Hooks.on("trgPrimeSpellSustained", (ctx) => { onSpellSustainedB9a(ctx).catch(b9a("a Grimoire spell sustained")); });\n', ""]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block9a.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block9a: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block9a: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block9a: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
