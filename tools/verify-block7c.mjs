#!/usr/bin/env node
/**
 * verify-block7c — Dreams & Shadows Block 7c: Chapter 5's Vexblade,
 * Dilettante, Loremaster, Adventurer and Language Master class feats, and
 * Venom in the Shadow and False Trail (Block 7a's, not built there).
 *
 * Holds the shipped feats to the book text and the content builder; drives the
 * pure rules (block7c.mjs); drives the check modifier, the spell gate, the
 * strike rider and the check reactions against stand-in actors; reads the
 * workflow's hooks and Block 3's changes; and registers the module against a
 * recording API.
 *
 * Rulings: docs/blocks/BLOCK7_AUDIT.md §7 and §9 (Graham, 15 December 2026).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { artFor } from "./content/art.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE = process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "..", "trpg-prime");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const core = (rel) => import(pathToFileURL(path.join(CORE, rel)).href);
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The pack builder gives each its icon (1.0.3).
const dressed = (doc) => ({ ...doc, img: artFor(doc) ?? doc.img });
const noKeys = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "_key" ? undefined : v)));
const samePacked = (doc, built) => Boolean(doc) && same(noKeys(doc), noKeys(dressed(built)));
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&emsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").replace(/ ([:,.;])/g, "$1").trim();

/* C — the content as shipped */
const C = await imp("tools/content/block7c.mjs");
const BOOK = JSON.parse(read("tools/content/book-text-block7.json"));
const feats = docs("ds-feats");
const F = (n) => feats.find((d) => d.name === n);
const NAMES = ["Baited Guard", "Confusing Defence", "Decoy Line", "Distant Feint", "False Retreat", "Master of Misdirection", "Slip-Blade Riposte", "Unseen Angle", "Vexing Throw", "Vein-Reading Strike",
  "Borrowed Knack", "Cantrip Collector", "Eclectic Cadence", "Flexible Repertoire", "Practised Amateur", "Specialist Curiosity", "Sudden Obsession", "Flick-Trap Improviser",
  "Annotated Memory", "Applied Scholarship", "Cross-Disciplinary Recall", "Encyclopaedic Mastery", "Hidden Connections", "Living Library", "Researcher's Method", "Scholar's Rebuttal",
  "Call of the Road", "Echoes of the Forgotten", "Legend Marked", "Story for Every Scar", "Story for Every Battle", "Treasure Nose", "Trick of the Trade",
  "Battlefield Cant", "Chorus Cant", "Cipherwright", "Counter Cant", "Delay Conflict", "Polyglot's Ear", "Silent Signs",
  "Venom in the Shadow", "False Trail"];
equal("C1 the 42 feats, by name", C.FEATS_B7C.map((d) => d.name), NAMES);
ok("C2 the pack holds what the content builds", C.FEATS_B7C.every((d) => samePacked(F(d.name), d)), C.FEATS_B7C.filter((d) => !samePacked(F(d.name), d)).map((d) => d.name).join(", "));
const K7A = (await imp("tools/content/block7a.mjs")).KEYS_B7A;
const K7B = (await imp("tools/content/block7b.mjs")).KEYS_B7B;
const unbuilt = Object.keys(BOOK.entries).filter((k) => ![...K7A, ...K7B, ...C.KEYS_B7C].includes(k) && !K7A.includes(k.replace(" (ability)", "")));
ok("C3 every book entry of Block 7 is now built (7a, 7b and 7c), Lay False Trail as an action", unbuilt.length === 0 && C.KEYS_B7C.includes("Lay False Trail"), unbuilt.join(", "));
ok("C4 each description carries the book's text, word for word", C.KEYS_B7C.filter((k) => k !== "Lay False Trail").every((k) => {
  const d = F(C.nameOfB7c(k));
  return d && BOOK.entries[k].lines.every((l) => plain(d.system.description).includes(plain(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "").replace(/^- /, "").replace(/^> /, ""))));
}), C.KEYS_B7C.filter((k) => k !== "Lay False Trail").filter((k) => { const d = F(C.nameOfB7c(k)); return !d || !BOOK.entries[k].lines.every((l) => plain(d.system.description).includes(plain(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "").replace(/^- /, "").replace(/^> /, "")))); }).join(", "));
ok("C5 Class feats, with the book's traits and prerequisites; Delay Conflict needs Tongue of Parlay (Q1)", C.FEATS_B7C.every((d) => d.system.category === "Class")
  && F("Decoy Line").system.traits === "Concentrate, Focus, Mental, Vexblade, Visual" && F("Battlefield Cant").system.traits === "Auditory, Language Master, Linguistic"
  && F("Delay Conflict").system.prerequisites === "Tongue of Parlay" && /Tongue of Parlay/.test(F("Delay Conflict").system.prerequisites));
const fl = (n) => F(n).flags?.["trg-prime"] ?? {};
equal("C6 Call of the Road declares its extra rest and its +2 on Sense Direction and Subsist", [fl("Call of the Road").restExtraHours, fl("Call of the Road").conditionals?.[0]?.value, fl("Call of the Road").conditionals?.[0]?.when?.actions, fl("Call of the Road").conditionals?.[0]?.auto],
  [{ per: 3, extra: 1, label: "Call of the Road" }, 2, ["senseDirection", "subsist"], true]);
equal("C7 the tick-box rows: False Retreat's Hide, Cross-Disciplinary's −2, Encyclopaedic Mastery's and Trick of the Trade's Advantage",
  [fl("False Retreat").conditionals[0].when.actions, fl("Cross-Disciplinary Recall").conditionals[0].value, fl("Encyclopaedic Mastery").conditionals[0].kind, fl("Trick of the Trade").conditionals[0].when.actions, [fl("False Retreat"), fl("Cross-Disciplinary Recall"), fl("Encyclopaedic Mastery"), fl("Trick of the Trade")].every((f) => f.conditionals[0].auto === false)],
  [["hide"], -2, "advantage", ["aidAnother"], true]);
equal("C8 once a day: Legend Marked and Treasure Nose", [F("Legend Marked").system.usesPerDay, F("Treasure Nose").system.usesPerDay], ["1", "1"]);

/* T — the runtime book text */
{
  const { BLOCK7C_TEXT_SOURCE } = await imp("tools/content/build-block7c-text.mjs");
  ok("T1 module/block7c-text.mjs is the book's, as generated", BLOCK7C_TEXT_SOURCE === read("module", "block7c-text.mjs"));
}

/* P — the pure rules */
const P = await imp("module/block7c.mjs");
equal("P1 Decoy Line: all denied, the first lost, +2 DB, nothing, −2 DB", ["critical", "success", "partial", "failure", "fumble", "heroic", "blunder"].map((d) => P.decoyLineOutcome(d)),
  [{ deny: "all", db: 0 }, { deny: "first", db: 0 }, { deny: null, db: 2 }, { deny: null, db: 0 }, { deny: null, db: -2 }, { deny: "all", db: 0 }, { deny: null, db: -2 }]);
equal("P1b a check's outcome degree is an object: its key is read (found live)", [P.bookDegree({ key: "blunder", label: "Blunder" }), P.bookDegree({ key: "success" }), P.bookDegree("heroic")], ["fumble", "success", "critical"]);
equal("P2 Confusing Defence: −3, −2, nothing", ["critical", "success", "partial", "failure"].map(P.confusingDefencePenalty), [-3, -2, 0, 0]);
equal("P3 False Retreat's Step; Master of Misdirection once a round on a Success or better", [P.glideStepFeet(true), P.glideStepFeet(false), P.misdirectionOffered({ degree: "success" }), P.misdirectionOffered({ degree: "partial" }), P.misdirectionOffered({ degree: "critical", usedThisRound: true })], [10, 5, true, false, false]);
equal("P4 Veiled Strike's Feint: in melee reach; or thrown, first increment, seen, with Vexing Throw",
  [P.veiledFeintReaches({ melee: true, distanceFeet: 5 }), P.veiledFeintReaches({ melee: true, distanceFeet: 10 }), P.veiledFeintReaches({ thrown: true, rangeBand: "first", vexingThrow: true }), P.veiledFeintReaches({ thrown: true, rangeBand: "first" }), P.veiledFeintReaches({ thrown: true, rangeBand: "second", vexingThrow: true }), P.veiledFeintReaches({ thrown: true, rangeBand: "first", vexingThrow: true, targetSees: false })],
  [true, false, true, false, false, false]);
equal("P5 Slip-Blade Riposte: a missed melee Strike in reach, a Light (Agile) weapon, reactions allowed",
  [P.slipBladeOffered({ missed: true, melee: true, distanceFeet: 5, lightWeapon: true }), P.slipBladeOffered({ missed: true, melee: true, distanceFeet: 5, lightWeapon: false }), P.slipBladeOffered({ missed: true, melee: false, distanceFeet: 5, lightWeapon: true }), P.slipBladeOffered({ missed: true, melee: true, distanceFeet: 5, lightWeapon: true, noReactions: true }), P.isLightWeapon("Agile, Finesse"), P.isLightWeapon("Finesse, Reach")],
  [true, false, false, false, true, false]);
equal("P6 Vein-Reading Strike: 1d6, 2d6 at 10th, 3d6 at 18th", [1, 9, 10, 17, 18].map(P.veinReadingDice), [1, 1, 2, 2, 3]);
equal("P7 Eclectic Cadence: a different tradition, inside the window", [P.cadenceApplies({ noted: { tradition: "arcane" }, tradition: "divinity", open: true }), P.cadenceApplies({ noted: { tradition: "arcane" }, tradition: "arcane", open: true }), P.cadenceApplies({ noted: { tradition: "arcane" }, tradition: "divinity", open: false }), P.cadenceApplies({ noted: null, tradition: "divinity", open: true })], [true, false, false, false]);
equal("P8 Specialist Curiosity: PP no more than Caster Level, never High Magic; a second at BSB +9", [P.curiosityAllows({ pp: 4, casterLevel: 4 }), P.curiosityAllows({ pp: 5, casterLevel: 4 }), P.curiosityAllows({ pp: 1, casterLevel: 4, highMagic: true }), P.curiosityPicks(8), P.curiosityPicks(9)], [true, false, false, 1, 2]);
{
  const a = P.suddenObsessionPlan({ current: ["stealth"], max: 1, used: [], skill: "arcana" });
  const b = P.suddenObsessionPlan({ current: ["stealth"], max: 1, used: [], skill: "arcana", suppress: "stealth" });
  const c = P.suddenObsessionPlan({ current: ["stealth"], max: 2, used: [], skill: "arcana" });
  const d = P.suddenObsessionPlan({ current: [], max: 1, used: ["arcana"], skill: "arcana" });
  equal("P9 Sudden Obsession: at the maximum, suppress one; under it, add; a skill once per preparation", [a.ok, a.needsSuppress, b.next, b.suppressed, c.next, d.ok], [false, true, ["arcana"], "stealth", ["stealth", "arcana"], false]);
}
equal("P10 Cantrip Collector: two traditions", [P.collectorPairValid({ tradition: "arcane" }, { tradition: "Verdant" }), P.collectorPairValid({ tradition: "arcane" }, { tradition: "Arcane" })], [true, false]);
equal("P11 Flick-Trap: the skill's DC; the oldest past Class Bonus", [P.flickTrapDC(12), P.flickTrapsOver([{ actorId: "a", at: 1 }, { actorId: "b", at: 5 }], 2).map((t) => t.actorId), P.flickTrapsOver([{ actorId: "a", at: 9 }], 2), P.flickTrapsOver([], 0)], [22, ["a"], [], []]);
equal("P12 Applied Scholarship +1/+2; Scholar's Rebuttal +2/+4", [P.appliedScholarshipBonus("critical"), P.appliedScholarshipBonus("success"), P.appliedScholarshipBonus("partial"), P.rebuttalBonus("critical"), P.rebuttalBonus("success"), P.rebuttalBonus("failure")], [2, 1, 0, 4, 2, 0]);
equal("P13 Echoes: four results; tiring within 24 hours", [P.ECHOES_RESULTS.length, P.echoesTiring(0, 86399), P.echoesTiring(0, 86400), P.echoesTiring(null, 5)], [4, true, false, false]);
equal("P14 Story for Every Battle: the better of Perform and Diplomacy, when it beats AB", [P.storyForBattle({ perform: 14, diplomacy: 9, ab: 10 }), P.storyForBattle({ perform: 5, diplomacy: 12, ab: 10 }), P.storyForBattle({ perform: 8, diplomacy: 9, ab: 10 })], [{ skill: "perform", delta: 4 }, { skill: "diplomacy", delta: 2 }, null]);

/* D — the Foundry halves against stand-ins */
const W = await imp("module/block7c-workflow.mjs");
{
  const item = (name, flags = {}) => ({ name, type: "feat", flags, getFlag: (m, k) => flags?.[m]?.[k] });
  const obs = item("Current Obsession", { "trg-dreams-and-shadows": { obsessionSkills: ["stealth"] } });
  const actor = (names, extra = {}) => ({ items: [...names.map((n) => item(n)), obs], getFlag: () => ({}), ...extra });
  equal("D1 Practised Amateur: +2 class on a Current Obsession skill only", [W.practisedAmateur({ actor: actor(["Practised Amateur"]), type: "skill", subject: "stealth" }), W.practisedAmateur({ actor: actor(["Practised Amateur"]), type: "skill", subject: "arcana" }), W.practisedAmateur({ actor: actor([]), type: "skill", subject: "stealth" })],
    [{ value: 2, type: "class", label: "Practised Amateur" }, null, null]);
  const st = (s) => ({ getFlag: (m, k) => (k === "b7c" ? s : undefined) });
  const caster = { ...actor(["Eclectic Cadence"]), ...st({ cadence: { tradition: "arcane", round: null, at: 0 }, curiosity: ["Mind Spike"] }) };
  globalThis.game = { time: { worldTime: 6 }, combat: null };
  const gate = W.spellGateB7c({ actor: caster, spell: { name: "Mind Spike" }, spellData: { tradition: "divinity" } });
  equal("D2 the casting check: Specialist Curiosity −2 (DC +2) and Eclectic Cadence +1 (DC −1), casting only", gate?.modifiers?.map((r) => [r.value, r.castingOnly]), [[-2, true], [1, true]]);
  globalThis.game = { time: { worldTime: 60 }, combat: null };
  equal("D3 …the cadence closes after its window; an innate cast is not asked", [W.spellGateB7c({ actor: caster, spell: { name: "Fire Bolt" }, spellData: { tradition: "divinity" } }), W.spellGateB7c({ actor: caster, spell: { name: "Mind Spike" }, innate: true })], [null, null]);
  const reader = { items: [], getFlag: (m, k) => (k === "b7c" ? { veinRead: { targetUuid: "Actor.t", round: null, expires: 100 } } : undefined), system: { identity: { level: 12 } }, isOwner: true };
  globalThis.game = { time: { worldTime: 70 }, combat: null };
  const rider = W.strikeRiderB7c({ attacker: reader, target: { uuid: "Actor.t" } });
  equal("D4 Vein-Reading's rider: its creature, its dice, until it lapses", [rider?.label, rider?.precisionDice, W.strikeRiderB7c({ attacker: reader, target: { uuid: "Actor.x" } })], ["Vein-Reading Strike", 2, null]);
  globalThis.game = { time: { worldTime: 200 }, combat: null };
  equal("D5 …and after it lapses, nothing", W.strikeRiderB7c({ attacker: reader, target: { uuid: "Actor.t" } }), null);
  const story = W.B7C_CHECK_REACTIONS["ds-story-for-every-battle"].before;
  const bard = { items: [item("Story for Every Battle")], system: { skills: { perform: { total: 15, label: "Perform" }, diplomacy: { total: 7 } }, combat: { attack: { total: 9 } } } };
  equal("D6 Story for Every Battle on Aid Offensive, not on a Strike", [story({ type: "attack", check: { actionKey: "aidOffensive" }, actor: bard })?.modifiers?.[0]?.value, story({ type: "attack", check: { actionKey: "" }, actor: bard })], [6, null]);
  const lm = { items: [item("Scholar’s Rebuttal")], getFlag: (m, k) => (k === "b7c" ? { recalled: { "Actor.o": "arcana" } } : undefined), system: { resources: { reactions: { value: 1 } } } };
  equal("D7 Scholar's Rebuttal is offered only against a creature recalled", [W.REBUTTAL_OFFER.requires(lm, null, { attackerUuid: "Actor.o" }), typeof W.REBUTTAL_OFFER.requires(lm, null, { attackerUuid: "Actor.z" })], [null, "string"]);
  ok("D8 the ally offer protects within 30 feet", W.REBUTTAL_ALLY_OFFER.forAlly === true && W.REBUTTAL_ALLY_OFFER.protects === true && W.REBUTTAL_ALLY_OFFER.reachFeet === 30);
  delete globalThis.game;
}

/* W — the workflow's wiring, read */
const WF = read("module", "block7c-workflow.mjs");
const B3 = read("module", "block3-workflow.mjs");
{
  ok("W1 Decoy Line: 1 AP, Deception against the higher of Level DC and Sense Motive DC; the creature's denial, or your DB row",
    /if \(!await apSpend\(a, 1, "Decoy Line"\)\) return false;/.test(WF) && /const dc = Math\.max\(h\(\)\.levelDC\(levelOf\(foe\)\), skillDC\(total\(foe, "senseMotive"\)\)\);/.test(WF)
    && /await h\(\)\.createEffectsOn\(foe, \[denialEffect\(a, out\.deny, DECOY_LINE\.label\)\]\);/.test(WF) && /dbRowEffect\(a, "ds-decoy-line", [^\n]*\{ againstUuid: foe\.uuid \}\)/.test(WF));
  ok("W2 the denial is the core's declaration, until the beginning of your next turn", /movementReactionsDenied: \{ moverUuid: mover\.uuid, mode, label \}/.test(WF) && /const untilStartOfNextTurn = \(actor\) => \(combat\(\) \? \{ sys: \{ endsAtTurnStartOf: actor\.uuid \}, seconds: 0 \}/.test(WF));
  ok("W3 Master of Misdirection: once a round, a 5-foot Step that triggers no reactions", /await h\(\)\.armMove\(a, \{ maxFeet: 5, speedKey: "", provokes: false,/.test(WF) && /await h\(\)\.avoidReactionsOnNextMove\(a, "Master of Misdirection"\);/.test(WF) && /if \(roundKey\(\)\) await setState\(a, \{ misdirectionRound: roundKey\(\) \}\);/.test(WF));
  ok("W4 Confusing Defence: only False Opening's Feint, on the creature, to its attacks against you", /if \(feintBy\?\.source === "False Opening" && own\(actor, "Confusing Defence"\)\)/.test(WF) && /when: \{ checkTypes: \["attack"\], targetUuids: \[actor\.uuid\] \}/.test(WF));
  ok("W5 Block 3 marks its Feint and its Hide, and the result reads them before any await",
    /await actor\.setFlag\(MODULE_ID, "feintBy", \{ source: "False Opening", attackerUuid: attacker\.uuid \}\);/.test(B3) && /await actor\.setFlag\(MODULE_ID, "hideBy", "Step of the Shadow"\);/.test(B3)
    && /if \(!actor\?\.isOwner\) return;\n  \/\/ Read before any await[^\n]*\n  const feintBy = actor\.getFlag\?\.\(MODULE_ID, "feintBy"\) \?\? null;\n  const hideBy = actor\.getFlag\?\.\(MODULE_ID, "hideBy"\) \?\? null;/.test(WF));
  ok("W6 Block 3: False Retreat's 10-foot Glide; Veiled Strike's Feint measured, Vexing Throw's thrown Strike", /const feet = glideStepFeet\(Boolean\(own\(actor, "False Retreat"\)\)\);/.test(B3)
    && /const reaches = veiledFeintReaches\(\{ melee: Boolean\(ctx\.melee\) && !ctx\.thrown, thrown: Boolean\(ctx\.thrown\), distanceFeet, reachFeet,\s*rangeBand: String\(ctx\.rangeBand \?\? ""\), vexingThrow: Boolean\(own\(attacker, "Vexing Throw"\)\) \}\);/.test(B3) && /if \(reaches && veiledFeintOffered\(/.test(B3));
  ok("W7 Slip-Blade Riposte: asked of the target by the acting GM; the reaction, the Strike, the Step on a hit",
    /if \(ctx\.missed && own\(target, "Slip-Blade Riposte"\) && actingGM\(\)\)/.test(WF) && /step: "ds-slip-blade"/.test(WF) && /await h\(\)\.spendReaction\(actor, "Slip-Blade Riposte", \{ traits: "Attack" \}\)/.test(WF)
    && /if \(hit\) \{\n\s*await h\(\)\.armMove\(actor, \{ maxFeet: 5,/.test(WF));
  ok("W8 Venom in the Shadow: one dose taken by the core; delivered on a Strike that dealt Shadow Attack, then gone",
    /const dose = await h\(\)\.takePoisonDose\(item\);/.test(WF) && /if \(attacker\.isOwner && ctx\.hits && \(ctx\.declaredPrecision \?\? \[\]\)\.includes\("Shadow Attack"\)\)/.test(WF)
    && /await setState\(attacker, \{ venom: null \}\);\n\s*await h\(\)\.deliverPoisonDose\(attacker, stored, target, \{ label: "Venom in the Shadow" \}\);/.test(WF));
  ok("W9 Vein-Reading Strike: the prediction whispered to the GM only; the GM's button arms the rider", /\], \{ gmOnly: true \}\);/.test(WF) && /if \(!globalThis\.game\.user\.isGM\) return warn\("Vein-Reading Strike: the GM confirms the prediction\."\);/.test(WF)
    && /await setState\(a, \{ veinRead: \{ targetUuid,/.test(WF));
  ok("W10 Borrowed Knack: the old one removed; a General feat met, marked lent (core S7) and free (granted by the feat)",
    /if \(old\.length\) await actor\.deleteEmbeddedDocuments\("Item", old\.map\(\(i\) => i\.id\)\);/.test(WF) && /notPrerequisite: "Borrowed Knack", grantedBy: \{ sourceId: knack\.id, name: "Borrowed Knack" \}/.test(WF)
    && /withPrerequisitesGate\(null, actor, "generalFeat", await knownPrerequisiteNames\(\)\)/.test(WF) && /if \(gate && !gate\(e\)\) continue;/.test(WF) && /norm\(e\.system\?\.category\) !== "general"/.test(WF));
  ok("W11 Sudden Obsession: 1 AP and 1 Conviction; the Jack exemption follows; its end restores the suppressed skill",
    /if \(!await apSpend\(a, 1, "Sudden Obsession"\)\) return false;\n\s*if \(!\(await h\(\)\.spendConviction\(a\)\)\)/.test(WF) && /await jack\.setFlag\(SYSTEM_ID, "classSkillBonusAdjust", \{ \.\.\.adjust, exempt: \[\.\.\.new Set\(keys\)\] \}\);/.test(WF)
    && /const back = s\.suppressed && !now\.includes\(s\.suppressed\) \? \[\.\.\.now, s\.suppressed\] : now;/.test(WF));
  ok("W12 Flick-Trap: 3 AP; a hidden peril through the GM, Trap DC its skill's DC, Thievery to disable; the oldest disabled past Class Bonus",
    /if \(!await apSpend\(a, 3, "Flick-Trap Improviser"\)\) return false;/.test(WF) && /const made = await asGM\("flickTrap",/.test(WF) && /peril: \{ enabled: true, detectionSkill: "perception", detectionDC: dc, disableDC: dc, disableSkills: "thievery"/.test(WF)
    && /hidden: true/.test(WF) && /await old\.update\(\{ "system\.gm\.peril\.state": "disabled" \}\);/.test(WF) && /registerGMOp\("flickTrap", \(data\) => flickTrapHere\(data\)\);/.test(WF)
    && /export function registerGMOp\(op, fn\) \{\n  if \(typeof fn === "function" && !GM_OPS\[op\]\) GM_OPS\[op\] = fn;\n\}/.test(read("module", "dreamscape-workflow.mjs")));
  ok("W13 Scholar's Rebuttal: what was recalled, by whom, with which skill; the save's asking and its +4/+2",
    /recalled\[target\.uuid\] = String\(actor\.getFlag\?\.\(MODULE_ID, "lastRecallSkill"\)/.test(WF) && /if \(ctx\.type !== "save" \|\| !ctx\.sourceUuid \|\| !ctx\.actor\) return null;/.test(WF)
    && /feetBetween\(t, saverToken\) > 30\)\) continue;/.test(WF) && /const value = rebuttalBonus\(degreeOf\(check\)\);/.test(WF));
  ok("W14 Annotated Memory and Applied Scholarship on the card; their rows, one-shot for the briefed and the chosen",
    /button\("annotate", "Annotated Memory: record the subject \(1 minute\)"/.test(WF) && /label: "Applied Scholarship", scope: [^\n]*oneShot: true, checkTypes: \["skill", "specialist"\], turns: 2/.test(WF)
    && /label: `Annotated Memory \(\$\{subject\}\)`, scope: [^\n]*oneShot: true, actions: \["recallKnowledge", "research"\]/.test(WF));
  ok("W15 daily preparation: annotations, Sudden Obsession and the venom end; Borrowed Knack, Living Library and Flexible Repertoire asked",
    /if \(st\.annotations\?\.length\) patch\.annotations = \[\];/.test(WF) && /if \(st\.suddenUsed\?\.length\) patch\.suddenUsed = \[\];/.test(WF) && /if \(st\.venom\) \{ patch\.venom = null;/.test(WF)
    && /if \(own\(actor, "Borrowed Knack"\)\) await borrowedKnack\(actor\);/.test(WF) && /if \(own\(actor, "Living Library"\)\) await livingLibraryPick\(actor\);/.test(WF));
  ok("W16 Battlefield Cant: 1 AP; Chorus Cant takes every ally within 30 feet; Advance a Step, Strike True a pending +1, Hold Fast a one-attack +1 DB",
    /if \(!await apSpend\(a, 1, "Battlefield Cant"\)\) return false;/.test(WF) && /const chosen = chorus \? allies :/.test(WF) && /if \(kind === "advance"\) await h\(\)\.armMove\(t\.actor, \{ maxFeet: 5,/.test(WF)
    && /dbRowEffect\(t\.actor, "ds-battlefield-cant", "Battlefield Cant \(Hold Fast\)", CANT\.hold\.value, \{ oneAttack: true, clock \}\)/.test(WF));
  ok("W17 once a day spends a use", /async function spendUse\(item, label\)/.test(WF) && /if \(!\(await spendUse\(item, "Legend Marked"\)\)\) return false;/.test(WF) && /if \(!\(await spendUse\(item, "Treasure Nose"\)\)\) return false;/.test(WF));
  ok("W18 Echoes: a second use within 24 hours asks the Hard Exhaustion check", /if \(tiring\) await h\(\)\.rollExhaustionCheck\(a, \{ modifier: -2,/.test(WF));
  ok("W19 Delay Conflict: offered once per combat at Initiative", /if \(state\(actor\)\.delayCombat === c\.id\) return;\n\s*await setState\(actor, \{ delayCombat: c\.id \}\);/.test(WF));
  const S = read("scripts/dreams-and-shadows.mjs");
  ok("W20 the entry script requires core 3.721.58 and wires Block 7c's hooks", /REQUIRED_SYSTEM = "3\.721\.(?:5[89]|6[0-9]|109)"/.test(S)
    && ["trgPrimeActionResolved", "trgPrimeActionAttempt", "trgPrimeStrikeResolved", "trgPrimeDailyPreparation", "trgPrimeInitiativeRolled", "trgPrimeSpellCast", "deleteActiveEffect"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B7c`).test(S))
    && /Hooks\.on\("renderChatMessageHTML", \(message, html\) => bindCardButtonsB7c\(message, html\)\);/.test(S));
  const names = Object.keys(W.B7C_AUTOMATIONS);
  ok("W21 every Use button is named for a 7c feat", names.every((n) => C.FEATS_B7C.some((d) => d.name.toLowerCase() === n)), names.filter((n) => !C.FEATS_B7C.some((d) => d.name.toLowerCase() === n)).join(", "));
  ok("W22 Lay False Trail: the book's action on Survival, for False Trail", W.LAY_FALSE_TRAIL.skills[0] === "survival" && W.LAY_FALSE_TRAIL.requiresFeat === "False Trail" && W.LAY_FALSE_TRAIL.apCost === "10 minutes" && /Tracking DC/.test(W.LAY_FALSE_TRAIL.description) && W.LAY_FALSE_TRAIL.outcomes.fumble.startsWith("The tracker becomes convinced"));
}

/* G — registration against a recording API, and the core seams it needs */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  ok("G1 the strike rider, the check modifier, the spell gate and the specialist access", of("registerStrikeRider").some((c) => c[1] === "ds-block7c") && of("registerCheckModifier").some((c) => c[1] === "ds-practised-amateur")
    && of("registerCastingDCRule").some((c) => c[1] === "ds-block7c") && of("registerSpecialistAccess").some((c) => c[1] === "ds-specialist-curiosity"));
  equal("G2 the check reactions and defence offers", [of("registerCheckReaction").map((c) => c[1]).filter((k) => /story-for-every-battle|scholars-rebuttal/.test(k)), of("registerDefenceOffer").map((c) => c[1]).filter((n) => /Scholar/.test(n))],
    [["ds-story-for-every-battle", "ds-scholars-rebuttal"], ["Scholar's Rebuttal", "Scholar's Rebuttal (ally)"]]);
  equal("G3 Treasure Nose's Evaluate; the two Fumbles that are Failures", [of("registerSkillSubstitution").filter((c) => c[1] === "Treasure Nose").map((c) => c[2]), of("registerDegreeUpgrades").filter((c) => /Encyclopaedic|Researcher/.test(c[1])).map((c) => c[2][0].actionKey)],
    [[[{ action: "evaluate", skill: "culture" }]], ["recallKnowledge", "research"]]);
  ok("G4 Lay False Trail, the reaction steps and the Use buttons", of("registerSkillActions").some((c) => c[1].some((a) => a.key === "dsLayFalseTrail")) && ["ds-slip-blade", "ds-scholars-rebuttal"].every((k) => of("registerReactionStep").some((c) => c[1] === k))
    && Object.keys(W.B7C_AUTOMATIONS).every((k) => of("registerFeatAutomation").some((c) => c[1] === k)));
  const MW = fs.readFileSync(path.join(CORE, "module", "module-api-workflow.mjs"), "utf8");
  const OPP = fs.readFileSync(path.join(CORE, "module", "combat", "opportunity.mjs"), "utf8");
  ok("G5 the core has the seams (3.721.58)", ["avoidReactionsOnNextMove:", "takePoisonDose:", "deliverPoisonDose:"].every((k) => MW.includes(k)) && /movementReactionsDenied|denialAgainst/.test(OPP)
    && /restExtraHours/.test(fs.readFileSync(path.join(CORE, "module", "rest", "rest-rate.mjs"), "utf8")) && /notPrerequisite/.test(fs.readFileSync(path.join(CORE, "module", "picker-filters.mjs"), "utf8")));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.10.0 on core 3.721.58 (0.11.0 on 3.721.59), in both places", [["0.10.0", "3.721.58"], ["0.11.0", "3.721.59"], ["0.11.1", "3.721.59"], ["0.12.0", "3.721.59"], ["0.13.0", "3.721.59"], ["0.14.0", "3.721.63"], ["0.15.0", "3.721.64"], ["1.0.0-rc.1", "3.721.65"], ["1.0.0", "3.721.65"], ["1.0.1", "3.721.65"], ["1.0.3", "3.721.109"], ["1.0.10", "3.721.109"]].some(([v, c]) => m.version === v && m.relationships.systems[0].compatibility.minimum === c && JSON.parse(read("package.json")).version === v)); // re-scoped at 0.11.0
  ok("M2 the release notes and the changelog", /Block 7c/.test(read("docs/releases/0.10.0.md")) && /## 0\.10\.0/.test(read("CHANGELOG.md")));
  ok("M3 the readings are on record", /## 9\. Block 7c/.test(read("docs/blocks/BLOCK7_AUDIT.md")));
}

if (failures.length) {
  console.log(`verify-block7c: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block7c: ${checks} checks — all green.`);
