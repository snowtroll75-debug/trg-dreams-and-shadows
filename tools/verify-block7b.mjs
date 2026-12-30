#!/usr/bin/env node
/**
 * verify-block7b — Dreams & Shadows Block 7b: Chapter 5's Assassin, Rogue,
 * Knife Fighter, Mastermind and Ranger class feats.
 *
 * Holds the shipped feats to the book text and the content builder; drives the
 * pure rules (block7b.mjs); drives the strike rider, the affliction modifier
 * and the defence offers against stand-in actors; reads the workflow's hooks;
 * and registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK7_AUDIT.md §7 and §8 (Graham, 15 December 2026).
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
/** A pack document without its LevelDB keys, as 7a compares (the build adds `_key`). */
// The pack builder gives each its icon (1.0.3).
const dressed = (doc) => ({ ...doc, img: artFor(doc) ?? doc.img });
const noKeys = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "_key" ? undefined : v)));
const samePacked = (doc, built) => Boolean(doc) && same(noKeys(doc), noKeys(dressed(built)));

/* C — the content as shipped */
const C = await imp("tools/content/block7b.mjs");
const BOOK = JSON.parse(read("tools/content/book-text-block7.json"));
const feats = docs("ds-feats");
const F = (n) => feats.find((d) => d.name === n);
const NAMES = ["Armour Gap", "Blood Signature", "Crippling Mark", "Exploit the Moment", "Killer's Patience", "Marked for Poison", "Measured Stalker", "One with the Kill", "Perfect Killing Angle", "Predatory Opening", "Ruthless Precision", "Silent Finish", "Toxin Marked", "Unseen Execution",
  "Bleeding Precision", "Inside the Guard", "Knife Parry",
  "Chained Analysis", "Countermeasure", "Direct the Kill", "Exploit Opening", "Perfect Read", "Predictive Defence", "Rapid Assessment", "Shared Weakness",
  "Silent Hunt", "Stalker's Ambush"];
equal("C1 the 27 class feats, by name", C.FEATS_B7B.map((d) => d.name), NAMES);
ok("C2 the pack holds what the content builds", C.FEATS_B7B.every((d) => samePacked(F(d.name), d)), C.FEATS_B7B.filter((d) => !samePacked(F(d.name), d)).map((d) => d.name).join(", "));
ok("C3 every one is a Class feat with the book's traits and prerequisites", C.FEATS_B7B.every((d) => d.system.category === "Class")
  && same(F("Armour Gap").system.traits, "Assassin, Rogue") && same(F("Knife Parry").system.traits, "Defence, Knife Fighter") && same(F("Silent Hunt").system.traits, "Movement, Ranger")
  && F("Armour Gap").system.prerequisites === "Level 6, Sneak Attack or Death Mark" && F("Perfect Read").system.prerequisites === "Any Mastermind prerequisite skill 14 ranks, Rapid Assessment, Countermeasure");
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
ok("C4 each description carries the book's text, word for word", C.KEYS_B7B.every((k) => {
  const d = F(C.nameOfB7b(k));
  return d && BOOK.entries[k].lines.filter((l) => !l.startsWith("**Progression")).every((l) => plain(d.system.description).includes(plain(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "").replace(/^- /, ""))));
}));
ok("C5 Silent Hunt keeps Graham's name; the book prints Silent Pursuit", Boolean(F("Silent Hunt")) && !F("Silent Pursuit") && /printed "Silent Pursuit"/.test(plain(F("Silent Hunt").system.description)));
equal("C6 One with the Kill is a Focus feat, once a day", [F("One with the Kill").system.usesPerDay, F("One with the Kill").system.traits], ["1", "Assassin, Focus"]);
equal("C7 the declarations the core reads (3.721.57)", [F("Rapid Assessment").flags["trg-prime"].senseWeaknessObservation, F("Perfect Read").flags["trg-prime"].senseWeaknessSuccessUntil, F("Silent Hunt").flags["trg-prime"].swiftPursuitReach.halfAt, F("Silent Hunt").flags["trg-prime"].swiftPursuitReach.fullAt],
  [{ one: 2, two: 4, label: "Rapid Assessment" }, "turnEnd", 8, 13]);
{
  const CO = await core("module/conditionals.mjs");
  const rows = F("Inside the Guard").flags["trg-prime"].conditionals;
  const n = CO.normaliseConditional(rows[0], { name: "Inside the Guard" }, 0, {});
  ok("C8 Inside the Guard's +1 is a tick-box on knife attacks the core reads", rows.length === 1 && n && !rows[0].auto && same(rows[0].when, { checkTypes: ["attack"], attackGroups: ["knife"] }));
}
ok("C9 every feat says what Foundry does with it", C.FEATS_B7B.every((d) => /<em>/.test(d.system.description)));

/* P — the pure rules */
const P = await imp("module/block7b.mjs");
equal("P1 a skill DC is 10 + the total; the book's degrees", [P.skillDC(7), P.bookDegreeB7b("heroic"), P.bookDegreeB7b("blunder"), P.bookDegreeB7b("chaos")], [17, "critical", "blunder", "blunder"]);
equal("P2 Sneak Attack or Death Mark; once a round", [P.sneakOrMark({ sneakAttack: true }), P.sneakOrMark({ deathMark: true }), P.sneakOrMark({}), P.freshThisRound("c:2", "c:3"), P.freshThisRound("c:3", "c:3"), P.freshThisRound("c:3", null)], [true, true, false, true, false, true]);
equal("P3 Armour Gap: the Class Bonus; Blood Signature: 1 a 3 Stealth ranks, bleeding past 10 feet once", [P.armourGap(4), P.bloodSignaturePrecision(11), P.bloodSignatureBleeds(10), P.bloodSignatureBleeds(15), P.bloodSignatureBleeds(15, true)], [4, 3, false, true, false]);
equal("P4 Crippling Mark: Slowed on a Failure; and Flat-Footed to you on a Fumble", ["success", "failure", "fumble", "blunder"].map((d) => P.cripplingMarkResult(d)),
  [{ slowed: false, flatFootedToYou: false }, { slowed: true, flatFootedToYou: false }, { slowed: true, flatFootedToYou: true }, { slowed: true, flatFootedToYou: true }]);
{
  let s = {};
  const seen = [];
  for (const r of [1, 2]) { s = P.measuredStalkerStep(s, { markUuid: "m", undetected: true, round: r }); seen.push(s.armedRound); }
  const broken = P.measuredStalkerStep(s, { markUuid: "m", undetected: false, round: 3 });
  const attacked = P.measuredStalkerStep(s, { markUuid: "m", undetected: true, attackedMark: true, round: 3 });
  const newMark = P.measuredStalkerStep(s, { markUuid: "n", undetected: true, round: 3 });
  equal("P5 Measured Stalker: two full rounds arm the next round; seen, attacking or a new mark start again", [seen, broken.rounds, attacked.rounds, newMark.rounds, newMark.armedRound], [[0, 3], 0, 0, 1, 0]);
}
{
  // Found live (0.9.0): the core fires trgPrimeTurnEnded after the combat has advanced.
  const two = [P.endedTurnOf({ round: 1, turn: 1, index: 0 }), P.endedTurnOf({ round: 2, turn: 0, index: 1 }), P.endedTurnOf({ round: 3, turn: 0, index: 0 }), P.endedTurnOf({ round: 4, turn: 2, index: -1 })];
  equal("P5b the turn that ENDED: same round before the new turn, the round before when it wrapped", two, [{ round: 1, turn: 0 }, { round: 1, turn: 1 }, { round: 2, turn: 0 }, { round: 4, turn: 2 }]);
  const wf = read("module", "block7b-workflow.mjs");
  const body = wf.slice(wf.indexOf("export async function onTurnEndedB7b"), wf.indexOf("async function killersPatienceStep"));
  ok("P5c the turn's end keys Killer's Patience and Measured Stalker by the ended turn", /endedTurnOf\(\{ round: c\?\.round, turn: c\?\.turn, index: Array\.from\(c\?\.turns \?\? \[\]\)\.findIndex\(\(t\) => t\.id === combatant\?\.id\) \}\)/.test(body)
    && /\$\{c\.id\}:\$\{ended\.round\}:\$\{ended\.turn\}/.test(body) && /round: ended\.round \}\);/.test(body) && !/c\.round \?\? 0\)\}:/.test(body));
}
{
  // 0.9.1 (Graham, 15 December 2026): Silent Finish counts only creatures that could see you.
  equal("P5d Silent Finish: only creatures that could see you set the DC", [P.couldSee({}), P.couldSee({ conscious: false }), P.couldSee({ blinded: true }), P.couldSee({ sightBlocked: true }),
    P.silentFinishDC([{ sees: true, perception: 12 }, { sees: false, perception: 22 }, { sees: true, perception: 5 }]), P.silentFinishDC([{ sees: false, perception: 22 }]), P.silentFinishDC([])], [true, false, false, false, 22, null, null]);
  const wf = read("module", "block7b-workflow.mjs");
  const sf = wf.slice(wf.indexOf("async function silentFinishStep"), wf.indexOf("async function silentFinishStep") + 1600);
  ok("P5e …the step ticks them by the board, confirms them, and reads the DC from those alone", /const likely = hostile\.filter\(\(t\) => couldSee\(/.test(sf) && /sightBlocked: sightBlocked\(t, me\)/.test(sf) && /await whoCouldSee\(likely\)/.test(sf) && /silentFinishDC\(seers\.map/.test(sf) && !/Math\.max\(\.\.\.observers/.test(wf));
  ok("P5f Blood Signature is not offered on a creature already at 0 HP", /async function offerBloodSignature\(a, t\) \{\n[^\n]*\n  if \(Number\(t\?\.system\?\.resources\?\.hp\?\.value \?\? 1\) <= 0\) return;/.test(wf));
  const b1 = read("module", "block1-automations.mjs"); const b6 = read("module", "block6-workflow.mjs");
  const keyed = (src, fn) => { const body = src.slice(src.indexOf(`export async function ${fn}(`)); return /\.\.\.endedTurnOf\(\{ round: combat\.round, turn: combat\.turn, index: Array\.from\(combat\.turns \?\? \[\]\)\.findIndex\(\(t\) => t\.id === combatant\?\.id\) \}\)/.test(body.slice(0, 700)); };
  ok("P5g Goblin Defiance and Nightmare Hunter read the turn that ended (gained on your own turn, kept to your next)", keyed(b1, "onTurnEndedB1") && keyed(b6, "onTurnEndedB6") && /import \{ endedTurnOf \} from "\.\/block7b\.mjs";/.test(b1) && /import \{ endedTurnOf \} from "\.\/block7b\.mjs";/.test(b6));
}
equal("P6 One with the Kill, by the target's degree (Graham: Fumble and Blunder read row 100)", ["critical", "success", "partial", "failure", "fumble", "blunder"].map((d) => { const r = P.oneWithTheKill(d); return [r.raise, r.zeroHP, r.injuryResult]; }),
  [[0, false, null], [1, false, null], [2, false, null], [2, true, null], [0, false, 100], [0, false, 100]]);
equal("P7 …one step better for a target not flat-footed to it, and the Blunder said unmodified", [P.oneWithTheKill("failure", { flatFooted: false }).degree, P.oneWithTheKill("critical", { flatFooted: false }).degree, P.oneWithTheKill("blunder", { flatFooted: false }).degree, /unmodified 100/.test(P.oneWithTheKill("blunder").line), /modified 100/.test(P.oneWithTheKill("fumble").line)],
  ["partial", "critical", "fumble", true, true]);
equal("P8 Perfect Killing Angle, Ruthless Precision, Silent Finish's step", [P.PERFECT_ANGLE, P.RUTHLESS_RAISE, P.stepUp("partial"), P.stepUp("critical"), P.stepUp("fumble")], [{ baseDamage: 2, precisionDice: 1 }, 5, "success", "critical", "failure"]);
equal("P9 a poison, and one delivered by injury or a weapon", [P.isPoison({ system: { traits: "Poison, Injury" } }), P.isPoison({ system: { traits: "Disease" } }), P.injuryDelivered({ flags: { "trg-prime": { poison: { delivery: "injury" } } } }, "applied"), P.injuryDelivered({}, "weapon"), P.injuryDelivered({}, "applied")], [true, false, true, true, false]);
equal("P10 Bleeding Precision: the Class Bonus, minimum 1; knives; Exploit Opening's dice", [P.bleedingPrecision(0), P.bleedingPrecision(3), P.isKnife("Knife"), P.isKnife("light blade"), P.exploitOpeningDice(11), P.exploitOpeningDice(12)], [1, 3, true, false, 1, 2]);

/* R — the strike rider, against stand-in actors */
const store = new Map();
const flagHost = (o) => Object.assign(o, {
  getFlag(m, k) { return store.get(`${o.uuid}:${m}:${k}`) ?? o.flags?.[m]?.[k]; },
  async setFlag(m, k, v) { store.set(`${o.uuid}:${m}:${k}`, v); return o; }
});
const item = (name, extra = {}) => ({ name, type: "feat", ...extra });
const effectOf = (flags) => ({ disabled: false, flags, getFlag(m, k) { return flags?.[m]?.[k]; } });
globalThis.game = { combat: { started: true, id: "c", round: 3, turn: 1, combatant: { id: "cb" } }, user: {}, users: [],
  trgPrime: { modules: { helpers: { traitCheck: async () => ({ blocked: false }), recordTraitUsage: async () => true } } } };
let confirmed = true;
globalThis.foundry = { applications: { api: { DialogV2: { confirm: async () => confirmed } } } };
const W = await imp("module/block7b-workflow.mjs");
const target = flagHost({ uuid: "Scene.s.Token.t.Actor.orc", id: "orc", name: "Orc", effects: [], items: [], token: { id: "t" } });
const assassin = (names, extra = {}) => flagHost({ uuid: "Actor.a" + Math.random(), name: "Vel", items: names.map((n) => item(n)), effects: [], flags: {},
  system: { identity: { classBonus: 3 }, skills: { stealth: { ranks: 9, total: 15 } }, combat: { bab: { total: 12 } }, resources: { reactions: { value: 1 } } }, ...extra });
const ctxOf = (a, more = {}) => ({ attacker: a, target, sneakAttack: false, deathMark: false, hidden: false, roundKey: "c:3", turnKey: "c:3:1", deadly: false, ...more });
const ride = async (a, more) => (await W.strikeRiderB7b(ctxOf(a, more))) ?? [];
{
  const a = assassin(["Armour Gap"]);
  const r = await ride(a, { sneakAttack: true });
  ok("R1 Armour Gap ignores the Class Bonus of DR on a Sneak Attack or Death Mark Strike, once a round on a hit",
    r[0]?.ignoreDR === 3 && (await ride(a)).length === 0 && await (async () => { await r[0].spend({ hits: false }); const again = await ride(a, { deathMark: true }); await again[0].spend({ hits: true }); return (await ride(a, { sneakAttack: true })).length === 0; })());
}
{
  const a = assassin(["Killer's Patience"]);
  await a.setFlag("trg-dreams-and-shadows", "b7b", { killersPatience: { targetUuid: target.uuid } });
  const r = await ride(a, { sneakAttack: true });
  const other = flagHost({ uuid: "Actor.other", name: "Other", effects: [], items: [] });
  ok("R2 Killer's Patience: Advantage and +2d6 on a qualifying Strike at the designated creature, spent hit or miss",
    ((await W.strikeRiderB7b({ ...ctxOf(a, { sneakAttack: true }), target: other })) ?? []).length === 0
    && r[0]?.advantage === true && r[0].precisionDice === 2 && (await ride(a)).length === 0 && await (async () => { await r[0].spend({ hits: false }); return (await ride(a, { sneakAttack: true })).length === 0; })());
}
{
  const a = assassin(["Measured Stalker"]);
  await a.setFlag("trg-dreams-and-shadows", "b7b", { measured: { markUuid: target.uuid, rounds: 2, armedRound: 3 } });
  const r = await ride(a, { deathMark: true });
  ok("R3 Measured Stalker: armed this round, the first attack at the mark has Advantage and one more die, and says you stay Hidden",
    r[0]?.advantage && r[0].precisionDice === 1 && /remain Hidden/.test(r[0].line) && (await ride(a, { sneakAttack: true })).length === 0);
}
{
  const a = assassin(["Perfect Killing Angle"]);
  confirmed = true;
  const r = await ride(a, { hidden: true, sneakAttack: true });
  confirmed = false;
  const declined = await ride(a, { hidden: true, sneakAttack: true });
  confirmed = true;
  ok("R4 Perfect Killing Angle, declared while Hidden: +2 base damage, one more die, Deadly; asked, and nothing when declined or not Hidden",
    r[0]?.baseDamage === 2 && r[0].precisionDice === 1 && r[0].deadly === true && declined.length === 0 && (await ride(a, { sneakAttack: true })).length === 0);
}
{
  const a = assassin(["Ruthless Precision"]);
  equal("R5 Ruthless Precision raises a qualifying critical's result by 5", [(await ride(a, { deathMark: true }))[0]?.criticalResultUp, (await ride(a)).length], [5, 0]);
}
{
  const a = assassin(["Exploit Opening"]);
  a.effects = [effectOf({ "trg-prime": { senseWeakness: { targetUuid: target.uuid } } })];
  const r = await ride(a);
  ok("R6 Exploit Opening: 2d6 at BAB +12 on a creature flat-footed to you through Sense Weakness, once a turn on a hit",
    r[0]?.precisionDice === 2 && await (async () => { await r[0].spend({ hits: true }); return (await ride(a)).length === 0; })());
  const b = assassin(["Exploit Opening"]);
  ok("R6b …and nothing on a creature that is not", (await ride(b)).length === 0);
}
{
  const a = assassin(["Stalker's Ambush"], {});
  a.items.push({ name: "Hunter's Method", type: "ability", flags: { "trg-prime": { hunterMethodChoice: "stalker" } } });
  a.flags = { "trg-prime": { huntedPrey: { tokenId: "t", actorId: "orc" } } };
  const hidden = await ride(a, { hidden: true });
  const seen = await ride(a, { hidden: false });
  const noMethod = assassin(["Stalker's Ambush"]);
  noMethod.flags = a.flags;
  ok("R7 Stalker's Ambush: Keen and +2 on the first Strike at the prey while Hidden, with Stalker Hunter; a first Strike not Hidden spends it too",
    (await ride(noMethod, { hidden: true })).length === 0 && hidden[0]?.keen === true && hidden[0].baseDamage === 2 && seen.length === 1 && !seen[0].keen && typeof seen[0].spend === "function");
}
{
  const a = assassin([]);
  target.effects = [effectOf({ "trg-dreams-and-shadows": { bloodSignature: { uuid: a.uuid, name: "Vel", disposition: 1 } } })];
  const mine = await ride(a);
  const ally = flagHost({ uuid: "Actor.ally", name: "Kess", items: [], effects: [], system: { skills: {} }, token: { object: { document: { disposition: 1 } } } });
  const foe = flagHost({ uuid: "Actor.foe", name: "Gob", items: [], effects: [], system: { skills: {} }, token: { object: { document: { disposition: -1 } } } });
  equal("R8 Blood Signature: its maker's precision (+1 a 3 Stealth ranks), its maker's allies' +1, nobody else's", [mine[0]?.precision, (await ride(ally))[0]?.baseDamage, (await ride(foe)).length], [3, 1, 0]);
  target.effects = [];
}

/* A — the affliction modifier */
{
  const src = assassin(["Toxin Marked", "Marked for Poison"]);
  src.effects = [effectOf({ "trg-prime": { deathMark: { uuid: target.uuid } } })];
  const poison = { system: { traits: "Poison" }, flags: { "trg-prime": { poison: { delivery: "injury" } } } };
  const a1 = W.afflictionModifierB7b({ target, item: poison, source: src, delivery: "applied", initial: true, degree: "failure" });
  const a2 = W.afflictionModifierB7b({ target, item: { system: { traits: "Poison" }, flags: { "trg-prime": { poison: { delivery: "ingested" } } } }, source: src, delivery: "applied", initial: false });
  const a3 = W.afflictionModifierB7b({ target: flagHost({ uuid: "Actor.other", effects: [] }), item: poison, source: src, delivery: "weapon", initial: true, degree: "fumble" });
  const a4 = W.afflictionModifierB7b({ target, item: poison, source: src, delivery: "applied", initial: true, degree: "success" });
  equal("A1 Toxin Marked's −2 and +1 a die (injury or weapon); Marked for Poison's stage on the mark's failed exposure only",
    [[a1.saveModifier, a1.damagePerDie, a1.startingStageUp], [a2.saveModifier, a2.damagePerDie, a2.startingStageUp], [a3.startingStageUp, a3.damagePerDie], a4.startingStageUp], [[-2, 1, 1], [-2, 0, 0], [0, 1], 0]);
  equal("A2 a disease, or nobody's poison, is left alone", [W.afflictionModifierB7b({ target, item: { system: { traits: "Disease" } }, source: src }), W.afflictionModifierB7b({ target, item: poison, source: null })], [null, null]);
}

/* D — the defence offers */
{
  const knifer = assassin(["Knife Parry"]);
  knifer.items.push({ type: "weapon", name: "Dagger", system: { equipped: true, group: "Knife" } });
  const bare = assassin(["Knife Parry"]);
  equal("D1 Knife Parry: a melee attack, a knife in hand", [W.KNIFE_PARRY_OFFER.requires(knifer, null, { ranged: false }), Boolean(W.KNIFE_PARRY_OFFER.requires(knifer, null, { ranged: true })), Boolean(W.KNIFE_PARRY_OFFER.requires(bare, null, { ranged: false }))], [null, true, true]);
  const mm = assassin(["Predictive Defence"]);
  mm.effects = [effectOf({ "trg-prime": { senseWeakness: { targetUuid: "Actor.foe" } } }), effectOf({ "trg-prime": { senseWeakness: { targetUuid: "Actor.shared", shared: true } } })];
  equal("D2 Predictive Defence: an attacker under your own Sense Weakness (not one shared with you)", [W.PREDICTIVE_OFFER.requires(mm, null, { attackerUuid: "Actor.foe" }), Boolean(W.PREDICTIVE_OFFER.requires(mm, null, { attackerUuid: "Actor.shared" }))], [null, true]);
  equal("D3 …and for an ally within 10 feet, protecting without stepping in", [W.PREDICTIVE_ALLY_OFFER.forAlly, W.PREDICTIVE_ALLY_OFFER.protects, W.PREDICTIVE_ALLY_OFFER.reachFeet, W.PREDICTIVE_ALLY_OFFER.against], [true, true, 10, "attack"]);
  ok("D4 One with the Kill is a known-critical offer", typeof W.ONE_WITH_THE_KILL.known === "function");
}

/* W — the workflow's wiring */
{
  const WF = read("module/block7b-workflow.mjs");
  ok("W1 after a hit: Blood Signature on a critical at the mark, Crippling Mark on Sneak Attack at it, Predatory Opening once a round, Bleeding Precision once a turn",
    /if \(ctx\.critical && mark && own\(a, "Blood Signature"\)\) await offerBloodSignature\(a, t\);/.test(WF) && /if \(ctx\.sneakAttack && mark && own\(a, "Crippling Mark"\)\) await cripplingMark\(a, t\);/.test(WF)
    && /own\(a, "Predatory Opening"\) && freshThisRound\(state\(a\)\.predatoryRound, roundKey\(\)\)/.test(WF) && /own\(a, "Bleeding Precision"\) && freshThisRound\(state\(a\)\.bleedTurn, tk\)/.test(WF));
  ok("W2 Crippling Mark: Slowed 1 to the end of the target's next turn; Flat-Footed to you to the end of yours",
    /\[\{ key: "slowed", label: "Slowed", value: 1 \}\], combat\(\) \? \{ endsAtTurnEndOf: \{ of: t\.uuid, castTurn: coreTurnKey\(\) \} \}/.test(WF) && /flatFootedToEffect\(a, t, "Crippling Mark"\)/.test(WF));
  ok("W3 One with the Kill: Focus, the hour's immunity, a set result, and 0 HP after the Strike on a Failure",
    /await spendFocus\(item\);/.test(WF) && /await h\(\)\.createEffectsOn\(t, \[effect\("ds-owk-immune", \{[^\n]*seconds: ONE_WITH_THE_KILL_IMMUNITY_SECONDS/.test(WF) && /\.\.\.\(r\.injuryResult \? \{ injuryResult: r\.injuryResult \} : \{\}\)/.test(WF)
    && /await h\(\)\.applyTypedDamage\(t, \{ amount: hp, type: "untyped", ignoreDefences: true, isCritical: true/.test(WF) && /await oneWithTheKillZero\(ctx\);/.test(WF));
  ok("W4 Exploit the Moment: a creature that becomes Flat-Footed, an enemy in reach, a reaction left, not your own Feint",
    /effectDoc\.statuses\?\.has\?\.\("flatFooted"\)/.test(WF) && /feetBetween\(tok, victimToken\) > reachOf\(a\)/.test(WF) && /victim\.getFlag\?\.\(SYSTEM_ID, "flatFootedFrom"\)\?\.uuid \?\? ""\) === a\.uuid/.test(WF)
    && /await h\(\)\.spendReaction\(actor, "Exploit the Moment"\);/.test(WF));
  ok("W5 Killer's Patience: offered at a Hidden turn's end, for a creature not struck this turn; last turn's designation ends",
    /if \(st\.killersPatience && st\.killersPatience\.turnKey !== tk\) await setState\(actor, \{ killersPatience: null \}\);/.test(WF) && /if \(!hiddenNow\(actor\)\) return;/.test(WF) && /!struck\.includes\(cb\.actor\.uuid\)/.test(WF));
  ok("W6 Blood Signature: one at a time, fading with a new mark, ending at 0 HP, and bleeding once past 10 feet on its turn",
    /async function oneSignature\(effectDoc\)/.test(WF) && /f\?\.uuid === holder\.uuid && f\.markUuid !== newMark/.test(WF) && /if \(hp !== undefined && Number\(hp\) <= 0\)/.test(WF) && /if \(bloodSignatureBleeds\(feet, flag\.bled\)\) \{/.test(WF));
  ok("W7 Silent Finish: offered when the mark falls; Hide against the highest Perception DC; one step higher in deep darkness or invisible",
    /deathMarkOf\(a\) !== victim\.uuid/.test(WF) && /const dc = silentFinishDC\(seers\.map\(\(t\) => \(\{ sees: true, perception: total\(t\.actor, "perception"\) \}\)\)\);/.test(WF) && /\? Math\.max\(\.\.\.seen\.map\(\(o\) => skillDC\(o\.perception\)\)\) : null/.test(read("module", "block7b.mjs")) && /if \(dark && d\) d = stepUp\(d\);/.test(WF));
  ok("W8 Sense Weakness's hook: Perfect Read's card, Countermeasure, Chained Analysis once a round (never from a free use)",
    /if \(d === "critical" && own\(a, "Perfect Read"\)\)/.test(WF) && /if \(!free && own\(a, "Chained Analysis"\) && freshThisRound\(state\(a\)\.chainRound, roundKey\(\)\)\)/.test(WF)
    && /h\(\)\.useSenseWeakness\(a, \{ target: next, free: true, observationAP: CHAINED\.observationAP/.test(WF));
  ok("W9 Countermeasure lasts as long as its Sense Weakness: the same clock", /for \(const k of \["endsAtTurnStartOf", "endsAtTurnEndOf", "conditionExpiresRound", "spellEffect", "spellEffectEnd"\]\)/.test(WF));
  ok("W10 Shared Weakness and Direct the Kill: 1 AP, the core's Sense Weakness shape, to the start of your next turn",
    /if \(!await apSpend\(a, 1, label\)\) return false;/.test(WF) && /await h\(\)\.senseWeaknessEffectData\(\{ targetUuid: sw\.targetUuid, targetName: sw\.targetName, degree: "success", sharedBy: a\.name,\s*endsAtTurnStartOf: combat\(\) \? a\.uuid : ""/.test(WF));
  ok("W11 Predictive Defence's miss leaves the attacker Flat-Footed to you", /if \(ctx\.missed\) \{\n\s*await h\(\)\.createEffectsOn\(m, \[flatFootedToEffect\(m, ctx\.attacker, "Predictive Defence"\)\]\);/.test(WF));
  const S = read("scripts/dreams-and-shadows.mjs");
  ok("W12 the entry script requires core 3.721.57 and wires Block 7b's hooks", /REQUIRED_SYSTEM = "3\.721\.(?:5[7-9]|6[0-9]|109)"/.test(S)
    && ["trgPrimeStrikeResolved", "trgPrimeTurnEnded", "createActiveEffect", "updateToken", "updateCombat", "updateActor", "trgPrimeDamageApplied", "trgPrimeSenseWeakness"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B7b`).test(S)));
  const names = Object.keys(W.B7B_AUTOMATIONS);
  ok("W13 every Use button is named for a 7b feat", names.every((n) => C.FEATS_B7B.some((d) => d.name.toLowerCase() === n)), names.join(", "));
}

/* G — registration against a recording API, and the core seams it needs */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  ok("G1 a strike rider, an affliction modifier and One with the Kill's known offer", of("registerStrikeRider").some((c) => c[1] === "ds-block7b" && typeof c[2] === "function")
    && of("registerAfflictionModifier").some((c) => c[1] === "ds-block7b") && of("registerCriticalReaction").some((c) => c[1] === "ds-one-with-the-kill" && typeof c[2].known === "function"));
  equal("G2 the three defence offers", of("registerDefenceOffer").map((c) => c[1]).filter((n) => ["Knife Parry", "Predictive Defence", "Predictive Defence (ally)"].includes(n)), ["Knife Parry", "Predictive Defence", "Predictive Defence (ally)"]);
  equal("G3 the reaction steps and Use buttons", [of("registerReactionStep").map((c) => c[1]).filter((n) => /^ds-(killers-patience|exploit-the-moment|silent-finish)$/.test(n)), of("registerFeatAutomation").map((c) => c[1]).filter((n) => ["shared weakness", "direct the kill", "killer's patience"].includes(n))],
    [["ds-killers-patience", "ds-exploit-the-moment", "ds-silent-finish"], ["shared weakness", "direct the kill", "killer's patience"]]);
  const API = await core("module/module-api.mjs");
  const MW = fs.readFileSync(path.join(CORE, "module", "module-api-workflow.mjs"), "utf8");
  ok("G4 the core has the seams (3.721.57)", typeof API.registerStrikeRider === "function" && typeof API.registerAfflictionModifier === "function"
    && ["useSenseWeakness:", "senseWeaknessTargets:", "senseWeaknessEffectData:"].every((k) => MW.includes(k)));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.9.1 on core 3.721.57 (0.10.0 on 3.721.58), in both places", [["0.9.1", "3.721.57"], ["0.10.0", "3.721.58"], ["0.11.0", "3.721.59"], ["0.11.1", "3.721.59"], ["0.12.0", "3.721.59"], ["0.13.0", "3.721.59"], ["0.14.0", "3.721.63"], ["0.15.0", "3.721.64"], ["1.0.0-rc.1", "3.721.65"], ["1.0.0", "3.721.65"], ["1.0.1", "3.721.65"], ["1.0.3", "3.721.109"], ["1.0.10", "3.721.109"]].some(([v, c]) => m.version === v && m.relationships.systems[0].compatibility.minimum === c && JSON.parse(read("package.json")).version === v));
  ok("M3 0.9.1's notes and changelog", /Silent Finish/.test(read("docs/releases/0.9.1.md")) && /## 0\.9\.1/.test(read("CHANGELOG.md")));
  ok("M2 the release notes and the changelog", /Block 7b/.test(read("docs/releases/0.9.0.md")) && /## 0\.9\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /## 8\. Block 7b — Graham's rulings, 15 December 2026/.test(read("docs/blocks/BLOCK7_AUDIT.md")) && /Per attacker/.test(read("docs/blocks/BLOCK7_AUDIT.md")));
}

if (failures.length) {
  console.log(`verify-block7b: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block7b: ${checks} checks — all green.`);
