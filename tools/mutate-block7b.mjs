#!/usr/bin/env node
/** mutate-block7b — each break of Block 7b's rules, content or wiring must fail verify-block7b. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block7b.mjs");
const W = path.join(ROOT, "module/block7b-workflow.mjs");
const C = path.join(ROOT, "tools/content/block7b.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
const B1 = path.join(ROOT, "module/block1-automations.mjs");
const B6 = path.join(ROOT, "module/block6-workflow.mjs");

const MUTATIONS = [
  // R — the rules
  [R, "a skill DC without the 10", "export const skillDC = (total) => 10 + int(total);", "export const skillDC = (total) => int(total);"],
  [R, "a Sneak Attack alone qualifies", "export const sneakOrMark = (ctx = {}) => Boolean(ctx.sneakAttack) || Boolean(ctx.deathMark);", "export const sneakOrMark = (ctx = {}) => Boolean(ctx.sneakAttack);"],
  [R, "once a round is every time", "export const freshThisRound = (used, roundKey) => !roundKey || used !== roundKey;", "export const freshThisRound = () => true;"],
  [R, "Blood Signature's precision every 2 ranks", "Math.floor(int(stealthRanks) / 3)", "Math.floor(int(stealthRanks) / 2)"],
  [R, "Blood Signature bleeds at 10 feet", "!alreadyBled && Number(feetThisTurn) > 10", "!alreadyBled && Number(feetThisTurn) >= 10"],
  [R, "Crippling Mark's Fumble is not Flat-Footed", "if (d === \"fumble\" || d === \"blunder\") return { slowed: true, flatFootedToYou: true };", ""],
  [R, "Silent Finish counts the unconscious", "Boolean(conscious) && !blinded && !sightBlocked", "!blinded && !sightBlocked"],
  [R, "Silent Finish counts the Blinded", "Boolean(conscious) && !blinded && !sightBlocked", "Boolean(conscious) && !sightBlocked"],
  [R, "Silent Finish sees through walls", "Boolean(conscious) && !blinded && !sightBlocked", "Boolean(conscious) && !blinded"],
  [R, "Silent Finish counts those who could not see", "const seen = (observers ?? []).filter((o) => o?.sees);", "const seen = observers ?? [];"],
  [W, "Silent Finish's DC from every hostile creature", "const dc = silentFinishDC(seers.map((t) => ({ sees: true, perception: total(t.actor, \"perception\") })));", "const dc = silentFinishDC(hostile.map((t) => ({ sees: true, perception: total(t.actor, \"perception\") })));"],
  [W, "Silent Finish never asks who could see", "const seers = likely.length ? await whoCouldSee(likely) : [];", "const seers = likely;"],
  [W, "Blood Signature offered at 0 HP", "  if (Number(t?.system?.resources?.hp?.value ?? 1) <= 0) return;\n", ""],
  [B1, "Goblin Defiance keyed by the advanced turn", "...endedTurnOf({ round: combat.round, turn: combat.turn, index: Array.from(combat.turns ?? []).findIndex((t) => t.id === combatant?.id) })", "round: combat.round, turn: combat.turn"],
  [B6, "Nightmare Hunter keyed by the advanced turn", "...endedTurnOf({ round: combat.round, turn: combat.turn, index: Array.from(combat.turns ?? []).findIndex((t) => t.id === combatant?.id) })", "round: combat.round, turn: combat.turn"],
  [R, "the ended turn is the advanced one", "return { round: i >= t ? Math.max(0, r - 1) : r, turn: i };", "return { round: r, turn: t };"],
  [R, "the ended turn never wraps the round", "round: i >= t ? Math.max(0, r - 1) : r", "round: r"],
  [W, "the turn's end keyed by the advanced turn", "const tk = c?.started ? `${c.id}:${ended.round}:${ended.turn}` : null;", "const tk = c?.started ? `${c.id}:${Number(c.round ?? 0)}:${Number(c.turn ?? 0)}` : null;"],
  [W, "Measured Stalker armed from the advanced round", "attackedMark: struck.includes(mark), round: ended.round });", "attackedMark: struck.includes(mark), round: Number(c?.round ?? 0) });"],
  [R, "Measured Stalker armed after one round", "armedRound: rounds >= 2 ? int(round) + 1 : 0", "armedRound: rounds >= 1 ? int(round) + 1 : 0"],
  [R, "Measured Stalker keeps counting a new mark", "const rounds = prev?.markUuid === markUuid ? int(prev.rounds) + 1 : 1;", "const rounds = int(prev?.rounds) + 1;"],
  [R, "One with the Kill: no step for an unprepared target", "  if (!flatFooted) d = OWK_ORDER[Math.min(OWK_ORDER.length - 1, OWK_ORDER.indexOf(d) + 1)];\n", ""],
  [R, "One with the Kill's Failure leaves HP", "case \"failure\": return { degree: d, raise: 2, zeroHP: true,", "case \"failure\": return { degree: d, raise: 2, zeroHP: false,"],
  [R, "One with the Kill's Fumble reads its own roll", "case \"fumble\": return { degree: d, raise: 0, zeroHP: false, injuryResult: 100,", "case \"fumble\": return { degree: d, raise: 0, zeroHP: false, injuryResult: null,"],
  [R, "Perfect Killing Angle's +3", "export const PERFECT_ANGLE = Object.freeze({ baseDamage: 2, precisionDice: 1 });", "export const PERFECT_ANGLE = Object.freeze({ baseDamage: 3, precisionDice: 1 });"],
  [R, "every delivery is an injury", "export const injuryDelivered = (item, delivery) => norm(delivery) === \"weapon\" || norm(item?.flags?.[\"trg-prime\"]?.poison?.delivery) === \"injury\";", "export const injuryDelivered = () => true;"],
  [R, "Bleeding Precision may be 0", "export const bleedingPrecision = (classBonus) => Math.max(1, int(classBonus));", "export const bleedingPrecision = (classBonus) => int(classBonus);"],
  [R, "Exploit Opening's 2d6 at BAB +11", "export const exploitOpeningDice = (bab) => (int(bab) >= 12 ? 2 : 1);", "export const exploitOpeningDice = (bab) => (int(bab) >= 11 ? 2 : 1);"],
  // W — the rider and the offers
  [W, "Armour Gap spent on a miss too", "spend: async (r) => { if (r.hits && ctx.roundKey) await setState(a, { armourGapRound: ctx.roundKey }); }", "spend: async () => { if (ctx.roundKey) await setState(a, { armourGapRound: ctx.roundKey }); }"],
  [W, "Killer's Patience at anyone", "st.killersPatience?.targetUuid === t.uuid && sneakOrMark(ctx)", "st.killersPatience && sneakOrMark(ctx)"],
  [W, "Killer's Patience never spent", "      spend: async () => setState(a, { killersPatience: null }) });", "      spend: async () => null });"],
  [W, "Perfect Killing Angle without being Hidden", "if (own(a, \"Perfect Killing Angle\") && ctx.hidden && sneakOrMark(ctx)) {", "if (own(a, \"Perfect Killing Angle\") && sneakOrMark(ctx)) {"],
  [W, "Perfect Killing Angle not asked", "if (!gate?.blocked && await confirm(\"Perfect Killing Angle\",", "if (!gate?.blocked && true || await confirm(\"Perfect Killing Angle\","],
  [W, "Exploit Opening on any creature", "if (own(a, \"Exploit Opening\") && senseWeaknessOn(a).has(t.uuid) && freshThisRound(st.exploitTurn, ctx.turnKey)) {", "if (own(a, \"Exploit Opening\") && freshThisRound(st.exploitTurn, ctx.turnKey)) {"],
  [W, "Stalker's Ambush without the method", "if (own(a, \"Stalker's Ambush\") && hunterMethod(a) === \"stalker\" && preyMatches(a, t)", "if (own(a, \"Stalker's Ambush\") && preyMatches(a, t)"],
  [W, "Stalker's Ambush not Hidden still Keen", "out.push(ctx.hidden ? { label: \"Stalker's Ambush\", keen: true", "out.push(true ? { label: \"Stalker's Ambush\", keen: true"],
  [W, "Blood Signature's allies gain nothing", "    out.push({ label: `Blood Signature (${by.name})`, baseDamage: 1 });", "    void 0;"],
  [W, "Toxin Marked's penalty lost", "    out.saveModifier -= 2;", ""],
  [W, "Marked for Poison on any creature", "own(source, \"Marked for Poison\") && deathMarkOf(source) === target?.uuid", "own(source, \"Marked for Poison\")"],
  [W, "Marked for Poison on a passed save", "if (initial && [\"failure\", \"fumble\", \"blunder\"].includes(d) && own(source, \"Marked for Poison\")", "if (initial && own(source, \"Marked for Poison\")"],
  [W, "Knife Parry against a ranged attack", "requires: (actor, item, event) => (event?.ranged ? \"Knife Parry answers a melee attack.\" : ", "requires: (actor, item, event) => ("],
  [W, "Predictive Defence on a shared weakness", "&& !e.flags[SYSTEM_ID].senseWeakness.shared);", ");"],
  [W, "Predictive Defence for an ally 30 feet away", "against: \"attack\", forAlly: true, protects: true, reachFeet: PREDICTIVE.allyFeet,", "against: \"attack\", forAlly: true, protects: true, reachFeet: 30,"],
  [W, "Crippling Mark's Slowed lasts the round", "{ endsAtTurnEndOf: { of: t.uuid, castTurn: coreTurnKey() } }", "{ endsAtTurnEndOf: { of: a.uuid, castTurn: \"\" } }"],
  [W, "One with the Kill: no immunity", "    await h().createEffectsOn(t, [effect(\"ds-owk-immune\",", "    void ([effect(\"ds-owk-immune\","],
  [W, "Exploit the Moment from your own Feint", "    if (String(victim.getFlag?.(SYSTEM_ID, \"flatFootedFrom\")?.uuid ?? \"\") === a.uuid) continue;\n", ""],
  [W, "Killer's Patience lasts for ever", "if (st.killersPatience && st.killersPatience.turnKey !== tk) await setState(actor, { killersPatience: null });", "void 0;"],
  [W, "Silent Finish never steps up", "  if (dark && d) d = stepUp(d);\n", ""],
  [W, "Chained Analysis chains itself", "if (!free && own(a, \"Chained Analysis\")", "if (own(a, \"Chained Analysis\")"],
  [W, "Countermeasure outlasts its Sense Weakness", "for (const k of [\"endsAtTurnStartOf\", \"endsAtTurnEndOf\", \"conditionExpiresRound\", \"spellEffect\", \"spellEffectEnd\"]) {", "for (const k of []) {"],
  [W, "Shared Weakness costs nothing", "  if (!await apSpend(a, 1, label)) return false;\n", ""],
  [W, "a Predictive miss leaves nothing", "      await h().createEffectsOn(m, [flatFootedToEffect(m, ctx.attacker, \"Predictive Defence\")]);", "      void 0;"],
  // C — the content
  [C, "Rapid Assessment declares nothing", "{ flags: { senseWeaknessObservation: { ...RAPID_ASSESSMENT } } }", "{}"],
  [C, "Perfect Read declares nothing", "{ flags: { senseWeaknessSuccessUntil: \"turnEnd\" } }", "{}"],
  [C, "Silent Hunt declares nothing", "{ flags: { swiftPursuitReach: { ...SILENT_HUNT_REACH } } }", "{}"],
  [C, "One with the Kill is not Focus", "(Graham, 15 December 2026: both are the table's 100 row, the Blunder said to be unmodified). It is then immune for 1 hour.\"], { usesPerDay: \"1\" }),", "(Graham, 15 December 2026: both are the table's 100 row, the Blunder said to be unmodified). It is then immune for 1 hour.\"]),"],
  [C, "Inside the Guard's +1 automatic", "label: \"Inside the Guard\", scope: \"Knife attacks against a creature using a larger melee weapon than you\", auto: false,", "label: \"Inside the Guard\", scope: \"Knife attacks against a creature using a larger melee weapon than you\", auto: true,"],
  [C, "the book's apostrophe kept", ".replace(/’/g, \"'\")", ""],
  // G and S — registration and the entry script
  [G, "no strike rider", "api.registerStrikeRider?.(\"ds-block7b\", (ctx) => strikeRiderB7b(ctx), moduleId);", ""],
  [G, "no affliction modifier", "api.registerAfflictionModifier?.(\"ds-block7b\", (ctx) => afflictionModifierB7b(ctx), moduleId);", ""],
  [G, "no One with the Kill", "api.registerCriticalReaction?.(\"ds-one-with-the-kill\", { ...ONE_WITH_THE_KILL }, moduleId);", ""],
  [G, "no Knife Parry", "api.registerDefenceOffer?.(\"Knife Parry\", { ...KNIFE_PARRY_OFFER }, moduleId);", ""],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.56\";"],
  [S, "the Strike hook unwired", "Hooks.on(\"trgPrimeStrikeResolved\", (ctx) => { onStrikeResolvedB7b(ctx)", "Hooks.on(\"trgPrimeStrikeResolvedX\", (ctx) => { onStrikeResolvedB7b(ctx)"],
  [S, "Sense Weakness's hook unwired", "Hooks.on(\"trgPrimeSenseWeakness\", (ctx) => { onSenseWeaknessB7b(ctx)", "Hooks.on(\"trgPrimeSenseWeaknessX\", (ctx) => { onSenseWeaknessB7b(ctx)"]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block7b.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block7b: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block7b: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block7b: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
