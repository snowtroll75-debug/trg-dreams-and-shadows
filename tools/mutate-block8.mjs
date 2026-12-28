#!/usr/bin/env node
/** mutate-block8 — each break of Block 8's rules, content or wiring must fail verify-block8. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block8.mjs");
const W = path.join(ROOT, "module/block8-workflow.mjs");
const C = path.join(ROOT, "tools/content/block8.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
const B1 = path.join(ROOT, "module/block1-actions.mjs");

const MUTATIONS = [
  // R — the rules
  [R, "the degree object unread", "const key = norm(typeof raw === \"object\" && raw ? raw.key : raw);", "const key = norm(raw);"],
  [R, "a creature counted unacted in round 2", "  if (r > 1) return false;\n", ""],
  [R, "a creature that has acted counted unacted", "  return t > int(currentIndex);", "  return t >= int(currentIndex);"],
  [R, "a creature out of the combat counted unacted", "  if (t < 0) return false;\n", ""],
  [R, "Mingle still 2 AP", 'apCost: "1", bonus: 2', 'apCost: "2", bonus: 2'],
  [R, "Crowd Ghost's +2 added on a Critical", 'export const crowdGhostBonus = (degree) => (degree === "success" ? CROWD_GHOST.bonus : 0);', "export const crowdGhostBonus = (degree) => (succeeded(degree) ? CROWD_GHOST.bonus : 0);"],
  [R, "Eyes Behind You hears of every result", 'export const eyesBehindYouNotices = (degree) => degree === "partial";', "export const eyesBehindYouNotices = (degree) => Boolean(degree);"],
  [R, "Silent Hands when not Hidden", "  if (!hidden || !succeeded(degree)) return false;", "  if (!succeeded(degree)) return false;"],
  [R, "Silent Hands on a Partial", "  if (!hidden || !succeeded(degree)) return false;", "  if (!hidden || !degree) return false;"],
  [R, "Silent Hands rolled twice beside Silent Ingress", "  if (silentIngress && SILENT_INGRESS_ACTIONS.includes(String(actionKey))) return false;\n", ""],
  [R, "a tie loses Hidden", "const seenBy = observers.filter((o) => !(t >= 10 + int(o.perception)));", "const seenBy = observers.filter((o) => !(t > 10 + int(o.perception)));"],
  [R, "a non-poison read as one", '  if (!c || norm(c.kind) !== "poison") return "";', '  if (!c) return "";'],
  [R, "measured doses 1 Level lower", "deliveries: [\"injury\", \"contact\"], lower: 2,", "deliveries: [\"injury\", \"contact\"], lower: 1,"],
  [R, "a measured dose below Level 1", "export const measuredLevel = (level) => Math.max(1, int(level) - MEASURED_DOSE.lower);", "export const measuredLevel = (level) => Math.max(0, int(level) - MEASURED_DOSE.lower);"],
  [R, "Refined Toxin above your Level", "  return next <= int(characterLevel) ? next : null;", "  return next;"],
  [R, "Quiet Camp on Shelter", '  if (norm(chosen) === "security") return true;', "  return true;"],
  [R, "Quiet Camp on Prepared Expedition's Critical", '  return Boolean(preparedExpedition) && degree === "success";', "  return Boolean(preparedExpedition);"],
  [R, "a Movement action not counted", '  return list.includes("attack") || list.includes("movement");', '  return list.includes("attack");'],
  [R, "Unmoving Shadow when not Hidden", "  if (!hidden || !endedTurn) return false;", "  if (!endedTurn) return false;"],
  [R, "Unmoving Shadow after acting", "  return String(actedTurn) !== String(endedTurn);", "  return true;"],
  [R, "Universal Speaker for six", "allies: 5, feet: 60", "allies: 6, feet: 60"],
  // S — the rider and the attempt
  [W, "the rider against any creature", "  if (!uuids.includes(t.uuid) || !targetNotYetActed(t)) return null;", "  if (!targetNotYetActed(t)) return null;"],
  [W, "the rider after it has acted", "  if (!uuids.includes(t.uuid) || !targetNotYetActed(t)) return null;", "  if (!uuids.includes(t.uuid)) return null;"],
  [W, "Crowd Ghost's AP without the feat", '  if (action?.key === "dsMingle" && own(actor, "Crowd Ghost")) attempt.apCost = CROWD_GHOST.apCost;', '  if (action?.key === "dsMingle") attempt.apCost = CROWD_GHOST.apCost;'],
  // W — the workflow
  [W, "Ambush Position offered twice", "  if (state(actor).ambushCombat === c.id) return;\n", ""],
  [W, "Ambush Position's +2 against everyone", "when: { checkTypes: [\"attack\"], targetUuids: uuids }", "when: { checkTypes: [\"attack\"] }"],
  [W, "Ambush Position past the first turn", "...(combat() ? { endsAtTurnEndOf: { of: a.uuid, castTurn: \"\" } } : {})", "...({})"],
  [W, "the first Strike leaves the creature named", "  if (target) await ambushStruck(attacker, target);\n", ""],
  [W, "Crowd Ghost's bonus kept", "oneShot: true, actions: [...CROWD_GHOST.actions]", "actions: [...CROWD_GHOST.actions]"],
  [W, "Eyes Behind You told to the pursuer", "{ whisper: ownerIds(target) }", "{ whisper: ownerIds(actor) }"],
  [W, "observers at any range", "feetBetween(t, mine) <= 60", "feetBetween(t, mine) <= 600"],
  [W, "Ghost Entry when not Hidden", '  if (!hiddenNow(a)) return warn("Ghost Entry: you must be Hidden.");\n', ""],
  [W, "Measured Dose twice a day", '  if (state(a).measuredUsed) return warn("Measured Dose: once per daily preparation.");\n', ""],
  [W, "measured doses keep their price", "itemLevel: level, price: 0 }", "itemLevel: level }"],
  [W, "Refined Toxin without the confirmation", '  if (!await confirm("Refined Toxin", `<p>Did you personally prepare this dose of <strong>${esc(item.name)}</strong>?</p>`)) return false;\n', ""],
  [W, "Refined Toxin never restored", '    await item.update({ "system.itemLevel": Number(from.level), name: String(from.name ?? item.name), [`flags.${MODULE_ID}.-=refinedFrom`]: null });', "    /* kept */"],
  [W, "an Attack action not recorded", "  if (actor.isOwner && combat() && attackOrMovement(action?.traits)) await markActed(actor);\n", ""],
  [W, "a Strike not recorded", '  if (own(attacker, "Unmoving Shadow")) await markActed(attacker);\n', ""],
  [W, "losing Hidden keeps Unmoving Shadow", "  if (!ownEffects(actor, UNMOVING_KEY).length || hiddenNow(actor)) return;", "  return;"],
  [W, "Unmoving Shadow on the wrong DC", 'defenceDC: [{ dc: "skillDC:stealth", value: UNMOVING_SHADOW.dc,', 'defenceDC: [{ dc: "skillDC:perception", value: UNMOVING_SHADOW.dc,'],
  [W, "Break Contact spends no reaction", '    await a.update({ "system.resources.reactions.value": left - 1 });\n', ""],
  [W, "Universal Speaker for any number", "  if (allies.length > UNIVERSAL_SPEAKER.allies)", "  if (false)"],
  [W, "Universal Speaker every time", '  if (!(await spendUse(item, "Universal Speaker"))) return false;\n', ""],
  [W, "Specialist Forgery's card gone", 'key === "createForgery" && own(actor, "Specialist Forgery")', 'key === "createForgery" && false'],
  // C — the content
  [C, "Poisoner's Hand declares nothing", '    { flags: { poisonCoatAPDown: { by: 1, label: "Poisoner\'s Hand" } } }),\n', "),\n"],
  [C, "Under Their Nose for Pick Pocket", 'guardedAttemptRaise: { actions: ["dsPlantObject"], dc: 5,', 'guardedAttemptRaise: { actions: ["pickPocket"], dc: 5,'],
  [C, "Eyes Behind You against every action", ', when: { actions: ["dsShadowTarget"] } }] } }),', " }] } }),"],
  [C, "Specialist Forgery a tick-box", 'auto("Specialist Forgery", "Create Forgery", 2,', 'tick("Specialist Forgery", "Create Forgery", 2,'],
  [C, "the curly apostrophe left in a prerequisite", '.replace(/,$/, "").replace(/’/g, "\'");', '.replace(/,$/, "");'],
  [C, "Universal Speaker unlimited", '    { usesPerDay: "1" }),', "),"],
  // Block 1, registration and the entry script
  [B1, "Plant Object without its rule", "    guardedAutoFail: true, guardedAutoFailCite: PLANT_GUARDED_CITE })", "    guardedAutoFailCite: PLANT_GUARDED_CITE })"],
  [B1, "\"2 AP\" charged as nothing again", "  return m ? m[1] : printed;", "  return printed;"],
  [G, "Persuasive Linguist not registered", "  for (const [name, entries] of Object.entries(SKILL_SUBSTITUTIONS_B8)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e })), moduleId);\n", ""],
  [G, "the rider not registered", '  api.registerStrikeRider?.("ds-block8", (ctx) => strikeRiderB8(ctx), moduleId);\n', ""],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.58\";"],
  [S, "the turn's end unwired", 'Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB8(ctx).catch(b8("Unmoving Shadow")); });\n', ""],
  [S, "the card buttons unbound", 'Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB8(message, html));', ""]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), "--json"], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block8.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block8: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block8: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block8: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
