#!/usr/bin/env node
/** mutate-block7c — each break of Block 7c's rules, content or wiring must fail verify-block7c. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block7c.mjs");
const W = path.join(ROOT, "module/block7c-workflow.mjs");
const C = path.join(ROOT, "tools/content/block7c.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
const B3 = path.join(ROOT, "module/block3-workflow.mjs");
const DW = path.join(ROOT, "module/dreamscape-workflow.mjs");

const MUTATIONS = [
  // R — the rules
  [R, "the outcome's degree object unread", "const d = String((degree && typeof degree === \"object\" ? degree.key : degree) ?? \"\").toLowerCase();", "const d = String(degree ?? \"\").toLowerCase();"],
  [R, "Decoy Line's Critical only loses the first", 'if (d === "critical") return { deny: "all", db: 0 };', 'if (d === "critical") return { deny: "first", db: 0 };'],
  [R, "Decoy Line's Fumble costs nothing", 'if (d === "fumble") return { deny: null, db: -2 };', 'if (d === "fumble") return { deny: null, db: 0 };'],
  [R, "Confusing Defence's Critical is −2", 'return d === "critical" ? -3 : d === "success" ? -2 : 0;', 'return d === "critical" ? -2 : d === "success" ? -2 : 0;'],
  [R, "False Retreat's Step stays 5 feet", "export const glideStepFeet = (hasFalseRetreat) => (hasFalseRetreat ? 10 : 5);", "export const glideStepFeet = () => 5;"],
  [R, "Master of Misdirection every time", "export const misdirectionOffered = ({ degree = \"\", usedThisRound = false } = {}) => succeeded(degree) && !usedThisRound;", "export const misdirectionOffered = ({ degree = \"\" } = {}) => succeeded(degree);"],
  [R, "the Feint from any distance", "  if (melee && Number(distanceFeet) <= Number(reachFeet)) return true;", "  if (melee) return true;"],
  [R, "Vexing Throw past the first increment", 'return Boolean(vexingThrow && thrown && rangeBand === "first" && targetSees);', "return Boolean(vexingThrow && thrown && targetSees);"],
  [R, "a riposte with any weapon", "return Boolean(missed && melee && !noReactions && lightWeapon && Number(distanceFeet) <= Number(reachFeet));", "return Boolean(missed && melee && !noReactions && Number(distanceFeet) <= Number(reachFeet));"],
  [R, "Vein-Reading's dice never grow", "export const veinReadingDice = (level) => (Number(level) >= 18 ? 3 : Number(level) >= 10 ? 2 : 1);", "export const veinReadingDice = () => 1;"],
  [R, "Eclectic Cadence on the same tradition", "return Boolean(noted && open && t && n && t !== n);", "return Boolean(noted && open && t && n);"],
  [R, "Specialist Curiosity's PP cap ignored", "return !highMagic && Number(pp) <= Number(casterLevel);", "return !highMagic;"],
  [R, "Specialist Curiosity allows High Magic", "return !highMagic && Number(pp) <= Number(casterLevel);", "return Number(pp) <= Number(casterLevel);"],
  [R, "Sudden Obsession twice a day", '  if ((used ?? []).includes(k)) return { ok: false, reason: "that skill has already been a Sudden Obsession since your last daily preparation" };\n', ""],
  [R, "Sudden Obsession past the maximum", "  if (full && !(current ?? []).includes(suppress)) return", "  if (false && !(current ?? []).includes(suppress)) return"],
  [R, "Cantrip Collector's two of one tradition", "export const collectorPairValid = (a, b) => Boolean(a && b && String(a.tradition).toLowerCase() !== String(b.tradition).toLowerCase());", "export const collectorPairValid = (a, b) => Boolean(a && b);"],
  [R, "Flick-Traps never too many", "  return over > 0 ? sorted.slice(0, over) : [];", "  return [];"],
  [R, "Applied Scholarship's Critical is +1", 'export const appliedScholarshipBonus = (degree) => (bookDegree(degree) === "critical" ? 2 : succeeded(degree) ? 1 : 0);', "export const appliedScholarshipBonus = (degree) => (succeeded(degree) ? 1 : 0);"],
  [R, "Scholar's Rebuttal's Critical is +2", 'export const rebuttalBonus = (degree) => (bookDegree(degree) === "critical" ? 4 : succeeded(degree) ? 2 : 0);', "export const rebuttalBonus = (degree) => (succeeded(degree) ? 2 : 0);"],
  [R, "Echoes never tiring", "Number(now) - Number(lastAt) < 86400", "Number(now) - Number(lastAt) < 0"],
  [R, "Story for Every Battle even when worse", "return delta > 0 ? { skill, delta } : null;", "return { skill, delta };"],
  // W — the workflow
  [W, "Decoy Line's DC is the Level DC alone", "const dc = Math.max(h().levelDC(levelOf(foe)), skillDC(total(foe, \"senseMotive\")));", "const dc = h().levelDC(levelOf(foe));"],
  [W, "Decoy Line is free", '  if (!await apSpend(a, 1, "Decoy Line")) return false;\n', ""],
  [W, "the denial for any mover", "movementReactionsDenied: { moverUuid: mover.uuid, mode, label }", "movementReactionsDenied: { moverUuid: \"\", mode, label }"],
  [W, "Master of Misdirection's Step provokes", '    await h().avoidReactionsOnNextMove(a, "Master of Misdirection");\n', ""],
  [W, "Confusing Defence on any Feint", 'if (feintBy?.source === "False Opening" && own(actor, "Confusing Defence"))', 'if (own(actor, "Confusing Defence"))'],
  [W, "Confusing Defence against everyone", "when: { checkTypes: [\"attack\"], targetUuids: [actor.uuid] }", "when: { checkTypes: [\"attack\"] }"],
  [W, "the Feint marker read after an await", "  // Read before any await: Block 3 sets these only while its own Feint and Hide resolve.\n  const feintBy = actor.getFlag?.(MODULE_ID, \"feintBy\") ?? null;", "  await null;\n  const feintBy = actor.getFlag?.(MODULE_ID, \"feintBy\") ?? null;"],
  [W, "Slip-Blade Riposte's Step on a miss", "  if (hit) {\n    await h().armMove(actor, { maxFeet: 5,", "  if (true) {\n    await h().armMove(actor, { maxFeet: 5,"],
  [W, "the venom delivered on any hit", '(ctx.declaredPrecision ?? []).includes("Shadow Attack")', "true"],
  [W, "the venom delivered twice", "      await setState(attacker, { venom: null });\n", ""],
  [W, "the prediction shown to all", "], { gmOnly: true });", "]);"],
  [W, "anyone confirms the prediction", '    if (!globalThis.game.user.isGM) return warn("Vein-Reading Strike: the GM confirms the prediction.");\n', ""],
  [W, "Vein-Reading's rider never lapses", "  if (read.expires && worldTime() > read.expires && !combat()) return null;\n", ""],
  [W, "Borrowed Knack's feat counts for prerequisites", 'notPrerequisite: "Borrowed Knack", grantedBy:', "grantedBy:"],
  [W, "Borrowed Knack keeps yesterday's", '  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map((i) => i.id));\n', ""],
  [W, "Borrowed Knack offers any feat", "      if (gate && !gate(e)) continue;\n", ""],
  [W, "Sudden Obsession costs no Conviction", '  if (!(await h().spendConviction(a))) return warn("Sudden Obsession: 1 Conviction Point is needed.");\n', ""],
  [W, "Sudden Obsession never gives back", "  const back = s.suppressed && !now.includes(s.suppressed) ? [...now, s.suppressed] : now;", "  const back = now;"],
  [W, "Flick-Traps visible", "x, y, hidden: true, actorLink", "x, y, hidden: false, actorLink"],
  [W, "the old Flick-Trap stays armed", '    if (old) await old.update({ "system.gm.peril.state": "disabled" });\n', ""],
  [W, "Scholar's Rebuttal on any save", '      if (ctx.type !== "save" || !ctx.sourceUuid || !ctx.actor) return null;', '      if (!ctx.actor) return null;'],
  [W, "Scholar's Rebuttal from across the field", "feetBetween(t, saverToken) > 30", "feetBetween(t, saverToken) > 300"],
  [W, "Scholar's Rebuttal without a recall", '  return attacker && attacker in (state(actor).recalled ?? {}) ? null : "You have not successfully Recalled Knowledge about the attacker.";', "  return null;"],
  [W, "Practised Amateur on any skill", "  return obsessionsOf(ctx.actor).includes(subject) ? { ...PRACTISED_AMATEUR } : null;", "  return { ...PRACTISED_AMATEUR };"],
  [W, "Specialist Curiosity's +2 dropped", "  if (curious.map(norm).includes(norm(name))) rows.push({ label: CURIOSITY.label, value: -CURIOSITY.dcUp, type: \"untyped\", castingOnly: true });\n", ""],
  [W, "Eclectic Cadence never closes", "    const open = Boolean(noted) && (combat() ? Number(combat().round ?? 0) <= Number(noted.round ?? -9) + 1 : worldTime() - Number(noted.at ?? 0) <= 12);", "    const open = Boolean(noted);"],
  [W, "Story for Every Battle on any attack", '      if (ctx.type !== "attack" || !AID_ATTACKS.includes(String(ctx.check?.actionKey ?? "")) ||', '      if (ctx.type !== "attack" ||'],
  [W, "Battlefield Cant is free", '  if (!await apSpend(a, 1, "Battlefield Cant")) return false;\n', ""],
  [W, "Chorus Cant reaches only one", "  const chosen = chorus ? allies :", "  const chosen = false ? allies :"],
  [W, "Hold Fast lasts", 'CANT.hold.value, { oneAttack: true, clock })', "CANT.hold.value, { oneAttack: false, clock })"],
  [W, "Legend Marked any number of times", '  if (!(await spendUse(item, "Legend Marked"))) return false;\n', ""],
  [W, "Echoes never tiring here", "  if (tiring) await h().rollExhaustionCheck(a, { modifier: -2,", "  if (false) await h().rollExhaustionCheck(a, { modifier: -2,"],
  [W, "Delay Conflict at every Initiative", "  if (state(actor).delayCombat === c.id) return;\n", ""],
  [W, "annotations last past preparation", "  if (st.annotations?.length) patch.annotations = [];\n", ""],
  [W, "the venom never fades", "  if (st.venom) { patch.venom = null;", "  if (false) { patch.venom = null;"],
  [W, "Applied Scholarship lasts for ever", 'oneShot: true, checkTypes: ["skill", "specialist"], turns: 2', 'oneShot: false, checkTypes: ["skill", "specialist"], turns: 2'],
  // B3 — Block 3's changes
  [B3, "False Retreat ignored", 'const feet = glideStepFeet(Boolean(own(actor, "False Retreat")));', "const feet = glideStepFeet(false);"],
  [B3, "Veiled Strike's Feint unmeasured", "      if (reaches && veiledFeintOffered(", "      if (veiledFeintOffered("],
  [B3, "False Opening's Feint unmarked", '  await actor.setFlag(MODULE_ID, "feintBy", { source: "False Opening", attackerUuid: attacker.uuid });\n', ""],
  [B3, "Step of the Shadow's Hide unmarked", '  await actor.setFlag(MODULE_ID, "hideBy", "Step of the Shadow");\n', ""],
  [DW, "the GM's operation never registered", "  if (typeof fn === \"function\" && !GM_OPS[op]) GM_OPS[op] = fn;", "  void fn;"],
  // C — content
  [C, "Call of the Road's rest undeclared", 'restExtraHours: { per: 3, extra: 1, label: "Call of the Road" }', 'restExtraHours: { per: 4, extra: 1, label: "Call of the Road" }'],
  [C, "False Retreat's Hide on every check", '{ checkTypes: ["skill"], actions: ["hide"] })] } }),', '{ checkTypes: ["skill"] })] } }),'],
  [C, "Delay Conflict's prerequisite as printed", '"Tongue of Parley": "Tongue of Parlay"', '"Tongue of Parley": "Tongue of Parley"'],
  [C, "Treasure Nose any number of times", '    { usesPerDay: "1" }),\n  C("Trick Of The Trade"', '    {}),\n  C("Trick Of The Trade"'],
  // G, S — registration and hooks
  [G, "Practised Amateur not registered", '  api.registerCheckModifier?.("ds-practised-amateur", (ctx) => practisedAmateur(ctx), moduleId);\n', ""],
  [G, "the spell gate not registered", '  api.registerSpellCheckGate?.("ds-block7c", (ctx) => spellGateB7c(ctx), moduleId);\n', ""],
  [G, "Scholar's Rebuttal for allies not registered", '  api.registerDefenceOffer?.("Scholar\'s Rebuttal (ally)", { ...REBUTTAL_ALLY_OFFER }, moduleId);\n', ""],
  [G, "Lay False Trail not registered", "  api.registerSkillActions([{ ...LAY_FALSE_TRAIL, skills: [...LAY_FALSE_TRAIL.skills], outcomes: { ...LAY_FALSE_TRAIL.outcomes } }], moduleId);\n", ""],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.57\";"],
  [S, "the Initiative hook unwired", 'Hooks.on("trgPrimeInitiativeRolled", (ctx) => { onInitiativeRolledB7c(ctx).catch(b7c("Delay Conflict")); });\n', ""],
  [S, "the card buttons unbound", 'Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB7c(message, html));', ""]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block7c.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block7c: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block7c: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block7c: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
