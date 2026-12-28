#!/usr/bin/env node
/** mutate-block7a — each break of Block 7a's rules, content or wiring must fail verify-block7a. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block7a.mjs");
const W = path.join(ROOT, "module/block7a-workflow.mjs");
const C = path.join(ROOT, "tools/content/block7a.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
const DW = path.join(ROOT, "module/dreamscape-workflow.mjs");
const DS = path.join(ROOT, "module/dreamscape.mjs");
const B1 = path.join(ROOT, "module/block1-automations.mjs");
const B3 = path.join(ROOT, "module/block3-workflow.mjs");
const MUTATIONS = [
  [W, "any condition offered", "(afflictionLike(e) || mental(e))", "(afflictionLike(e) || e.statuses?.size)"],
  [W, "the Mental trait not asked", 'h().conditionHasTrait?.(s, "mental")', 'h().conditionHasTrait?.(s, "poison")'],
  [W, "every token a shadow", "export const isShadowToken = (doc) => Boolean(doc?.getFlag?.(MODULE_ID, \"shadowOf\"));", "export const isShadowToken = () => true;"],
  [W, "distance from the animating position", "return { x: d._source?.x ?? d.x, y: d._source?.y ?? d.y }; };", "return { x: d.x, y: d.y }; };"],
  [W, "the shadow counts as your token", ".find((t) => !t.document?.getFlag?.(\"trg-dreams-and-shadows\", \"shadowOf\"))", ".find(() => true)"],
  [W, "Share the Burden reduced by the healer's defences", "ignoreDefences: true, sourceName: `Share the Burden", "ignoreDefences: false, sourceName: `Share the Burden"],
  [W, "the sync is not serialised", "const next = (syncChains.get(key) ?? Promise.resolve()).then(() => syncB7aNow(actor))", "const next = syncB7aNow(actor)"],
  [R, "Eaveswalker climbs at full Speed", "return rooftop ? n : Math.floor(n / 2 / 5) * 5;", "return n;"],
  [R, "Entity Control: level × 4", "Math.max(0, int(level)) * 5;", "Math.max(0, int(level)) * 4;"],
  [R, "Whispered Counsel +3", "resolveDegree(Number(total) + 2 - Number(dc));", "resolveDegree(Number(total) + 3 - Number(dc));"],
  [R, "Whispered Counsel on any skill", "(norm(type) === \"skill\" && WHISPERED_SUBJECTS.map(norm).includes(norm(subject)))", "norm(type) === \"skill\""],
  [R, "Never Break: Success becomes Success", "({ critical: \"success\", success: \"partial\" }", "({ critical: \"success\", success: \"success\" }"],
  [R, "Never Break without a cover", "Boolean(covered) && [\"failure\", \"fumble\"]", "[\"failure\", \"fumble\"]"],
  [R, "Turn the Watch for an hour", "seconds: d === \"success\" ? 600 : 0", "seconds: d === \"success\" ? 3600 : 0"],
  [R, "Bridge Tongue every minute", "export const BRIDGE_LOCKOUT_SECONDS = 600;", "export const BRIDGE_LOCKOUT_SECONDS = 60;"],
  [R, "Widened Vigil without its minimum", "(widened ? Math.max(2, int(classBonus)) : 1)", "(widened ? int(classBonus) : 1)"],
  [R, "Stand Between: three times your level", "Math.min(int(damage), 2 * int(level))", "Math.min(int(damage), 3 * int(level))"],
  [R, "Dream Shaper below 0", "Math.max(0, int(modifier) - Math.max(0, int(reduction)))", "int(modifier) - Math.max(0, int(reduction))"],
  [R, "Stitch the Seam both ways at once", "const j = norm(direction) === \"reinforce\" ? i - 1 : i + 1;", "const j = i + 1;"],
  [R, "a stitch lasts 10 minutes on a Critical", "if (d === \"critical\") return { shift: true, seconds: 3600 };", "if (d === \"critical\") return { shift: true, seconds: 600 };"],
  [R, "Pass the Seam through an Open boundary", "(norm(state) === \"thin\" ? null", "([\"thin\", \"open\"].includes(norm(state)) ? null"],
  [R, "Lead Through at Planes 8", "(int(planesRanks) >= 10 ?", "(int(planesRanks) >= 8 ?"],
  [R, "Long Shadow without its range", "(long ? 120 : 60)", "(long ? 60 : 60)"],
  [R, "Share the Burden: all of it", "Math.max(0, Math.min(int(damage), int(level)))", "Math.max(0, int(damage))"],
  [R, "Draw Out: a Critical transfers", "critical: { ends: true, transfer: false },", "critical: { ends: true, transfer: true },"],
  [R, "Memory-Slip any time", "Number(now) - Number(lastDamagedAt) < 60 ?", "false ?"],
  [C, "Silent Ingress keeps the printed name", "\"Ghost Entry (ability)\": \"Silent Ingress\"", "\"Ghost Entry (ability)\": \"Ghost Entry\""],
  [C, "Silent Breach still says Ghost Entry", "l.replace(\"your Ghost Entry Stealth check\", \"your Silent Ingress Stealth check\")", "l"],
  [C, "Never Break printed out of order", "lines = [...lines.slice(0, at), ...NEVER_BREAK_ORDER, ...lines.slice(at + 3)];", ""],
  [C, "Pathfinder's progression unread", "\"chosen skill +10 ranks\": \"Gained class skill +10 ranks\",", ""],
  [C, "Language Master without its +2", "{ effects: [(id, n) => classSkillEffect(id, n, [\"Linguistics\"], 2)] }", "{}"],
  [C, "Entity Possessed without Conviction", "flags: { convictionPool: 1, grantInnate: true } }", "flags: { grantInnate: true } }"],
  [C, "Nightmare Warden without Dream Lore", "\"Granted: Dream Lore (specialist skill), Dream Vigil and Dreamguard.\", \"Its Progression Requirement is printed \\\"Stealth +10 ranks\\\" and built as printed (Graham, 15 December 2026).\"], { specialist: \"Dream Lore\" }", "\"Granted: Dream Lore (specialist skill), Dream Vigil and Dreamguard.\", \"Its Progression Requirement is printed \\\"Stealth +10 ranks\\\" and built as printed (Graham, 15 December 2026).\"], {}"],
  [C, "a hyphenated archetype trait unread", "\"NIGHTMARE-WARDEN\": [\"Nightmare Warden\"],", ""],
  [W, "Knife Fighter's precision 1", "attackType: \"class\", precision: 2 };", "attackType: \"class\", precision: 1 };"],
  [W, "Knife Fighter on every weapon", "if (!groups.includes(\"knife\") && !groups.includes(\"knives\")) return null;", ""],
  [W, "Entity Control does not hold", "return { held: true, label: \"Entity Control\"", "return { held: false, label: \"Entity Control\""],
  [W, "Share the Burden passed on again", "if (!actor || !(amount > 0) || sharing.has(actor.id)) return null;", "if (!actor || !(amount > 0)) return null;"],
  [W, "the shadow takes damage", "damage: async () => ({ newHP: null, case: \"detached-shadow\" }),", "damage: async () => ({ newHP: null, case: \"hit\" }),"],
  [W, "Lucid Guide without its bonus", "{ label, value: LUCID_BONUS, ignoreLock: Boolean(ignoreLock) }", "{ label, value: 0, ignoreLock: Boolean(ignoreLock) }"],
  [DW, "Stand Between unwired", "const left = await B7.beforeDreamDamage(actor, amount, state);", "const left = amount;"],
  [DW, "Dreamguard unwired", "if (out.defeated && await B7.dreamguardHolds(actor, state, profile)) {", "if (false) {"],
  [DW, "Dream Shaper unread", "shapeDC(profile, form.scale, resistDCs, own(actor, \"Dream Shaper\") ? 2 : 0)", "shapeDC(profile, form.scale, resistDCs)"],
  [DS, "Dream Shaper ignored", "const modified = dreamscapeDC(profile) + STABILITY[profile.stability] + scaleModifier;", "const modified = dreamscapeDC(profile) + STABILITY[profile.stability] + scale.modifier;"],
  [DW, "Oneiric Resolve off Wake Yourself", "  // BLOCK 7a (0.8.0): Oneiric Resolve's +2 on Wake Yourself in a Binding Dreamscape.\n  if (own(actor, \"Oneiric Resolve\")) modifiers.push({ label: \"Oneiric Resolve\", value: 2, type: \"circumstance\" });\n", ""],
  [DW, "a free test still costs AP", "actor, extra ? \"\" : \"1\");", "actor, \"1\");"],
  [B1, "Falseface not said", "if (has(\"Falseface\")) say(", "if (false) say("],
  [B3, "a Pathfinder picks two skills", "await item.setFlag(MODULE_ID, SKILLS_FLAG, [pathSkill]);", "await item.setFlag(MODULE_ID, SKILLS_FLAG, [pathSkill, pathSkill]);"],
  [G, "Language Master not superseded", "api.registerSupersededFeats?.([\"Language Master\"], moduleId);", ""],
  [G, "Entity Possessed takes a pick", "api.registerFeatPickBonus?.(\"ds-entity-possessed\", (actor) => entityPossessedPicks(actor), moduleId);", ""],
  [G, "Mentalist prepares no cantrips", "\"Mentalist\": { tradition: \"ethereal\"", "\"Mentalist \": { tradition: \"ethereal\""],
  [S, "nothing is asked when taken", "onArchetypeTakenB7a(item, options, userId).catch", "Promise.resolve().catch"],
  [G, "Mentalist opens no class", "\"Mentalist\": { classGrants: [\"Mindweaver\"], tierGrants: [\"Adept\"] }", "\"Mentalist\": {}"],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.53\";"],
  [S, "the dream-entry hook unwired", "onDreamStateChanged(actor, { sceneId: before }, now)", "void 0"]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block7a.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block7a: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block7a: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block7a: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
