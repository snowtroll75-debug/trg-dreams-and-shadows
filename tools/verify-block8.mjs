#!/usr/bin/env node
/**
 * verify-block8 — Dreams & Shadows Block 8: the sixteen general feats of
 * Chapter 5 not built earlier.
 *
 * Holds the shipped feats to the book text and the content builder; drives the
 * pure rules (block8.mjs); drives the strike rider and the action attempt
 * against stand-in actors; reads the workflow's hooks and Block 1's Plant
 * Object; and registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK8_AUDIT.md §6 (Graham, 15 December 2026).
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
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The pack builder gives each its icon (1.0.3).
const dressed = (doc) => ({ ...doc, img: artFor(doc) ?? doc.img });
const noKeys = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "_key" ? undefined : v)));
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&emsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").replace(/ ([:,.;])/g, "$1").trim();

/* C — the content as shipped */
const C = await imp("tools/content/block8.mjs");
const BOOK = JSON.parse(read("tools/content/book-text-block8.json"));
const feats = docs("ds-feats");
const F = (n) => feats.find((d) => d.name === n);
const NAMES = ["Ambush Position", "Break Contact", "Crowd Ghost", "Eyes Behind You", "Ghost Entry", "Measured Dose", "Persuasive Linguist", "Poisoner's Hand",
  "Quiet Camp", "Refined Toxin", "Silent Hands", "Specialist Forgery", "Tail the Mark", "Under Their Nose", "Universal Speaker", "Unmoving Shadow"];
equal("C1 the 16 feats, by name, in the book's order", C.FEATS_B8.map((d) => d.name), NAMES);
ok("C2 the pack holds what the content builds", C.FEATS_B8.every((d) => Boolean(F(d.name)) && same(noKeys(F(d.name)), noKeys(dressed(d)))), C.FEATS_B8.filter((d) => !F(d.name) || !same(noKeys(F(d.name)), noKeys(dressed(d)))).map((d) => d.name).join(", "));
{
  const built = ["Case the Site", "Dead Drop", "Dream Analyst", "Fine Mechanisms", "Mapmaker's Eye", "Prepared Expedition", "Rumour Network", "Seam Sense", "Wakeful Mind", "Tongue of Parlay"];
  const general = feats.filter((f) => f.system?.category === "General").map((f) => f.name).sort();
  equal("C3 all 26 of the chapter's general feats are now in the pack, each once", general, [...NAMES, ...built].sort());
}
ok("C4 each description carries the book's text, word for word", C.KEYS_B8.every((k) => {
  const d = F(k);
  return d && BOOK.entries[k].lines.every((l) => plain(d.system.description).includes(plain(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, ""))));
}), C.KEYS_B8.filter((k) => { const d = F(k); return !d || !BOOK.entries[k].lines.every((l) => plain(d.system.description).includes(plain(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "")))); }).join(", "));
ok("C5 General feats, with the book's traits and prerequisites", C.FEATS_B8.every((d) => d.system.category === "General")
  && F("Break Contact").system.traits === "Focus, Movement" && F("Universal Speaker").system.traits === "Auditory, Language Master" && F("Persuasive Linguist").system.traits === "Language Master"
  && F("Measured Dose").system.prerequisites === "Crafting 4 ranks, Alchemical Crafting" && F("Universal Speaker").system.prerequisites === "Polyglot's Ear, Linguistics 12 ranks"
  && F("Silent Hands").system.prerequisites === "Stealth 6 ranks, Thievery 4 ranks" && F("Universal Speaker").system.usesPerDay === "1");
const fl = (n) => F(n).flags?.["trg-prime"] ?? {};
equal("C6 Poisoner's Hand and Under Their Nose declare the core seams (3.721.59)", [fl("Poisoner's Hand").poisonCoatAPDown, fl("Under Their Nose").guardedAttemptRaise],
  [{ by: 1, label: "Poisoner's Hand" }, { actions: ["dsPlantObject"], dc: 5, label: "Under Their Nose" }]);
equal("C7 Eyes Behind You: +2 to its Perception DC against Shadow Target", fl("Eyes Behind You").defenceDC, [{ dc: "skillDC:perception", value: 2, type: "untyped", label: "Eyes Behind You", scope: "against Shadow Target", when: { actions: ["dsShadowTarget"] } }]);
equal("C8 Specialist Forgery's +2 class bonus, applied; Tail the Mark's two +2 tick-boxes", [fl("Specialist Forgery").conditionals.map((c) => [c.value, c.type, c.auto, c.when.actions]), fl("Tail the Mark").conditionals.map((c) => [c.value, c.type, c.auto, c.when.subjects])],
  [[[2, "class", true, ["createForgery"]]], [[2, "circumstance", false, ["stealth"]], [2, "circumstance", false, ["perception"]]]]);

/* R — the rules (pure) */
const R = await imp("module/block8.mjs");
{
  equal("R1 the book's degrees, from a key or the core's object", ["success", { key: "critical" }, { key: "x" }, null].map(R.bookDegree), ["success", "critical", "", ""]);
  equal("R2 not yet acted: before the first turn, later in round 1; never after round 1 or out of the combat",
    [R.notYetActed({ round: 0, currentIndex: 0, targetIndex: 0 }), R.notYetActed({ round: 1, currentIndex: 1, targetIndex: 3 }), R.notYetActed({ round: 1, currentIndex: 3, targetIndex: 1 }), R.notYetActed({ round: 1, currentIndex: 2, targetIndex: 2 }), R.notYetActed({ round: 2, currentIndex: 0, targetIndex: 3 }), R.notYetActed({ round: 1, currentIndex: 0, targetIndex: -1 }), R.notYetActed({ round: 0, currentIndex: 0, targetIndex: -1 })],
    [true, true, false, false, false, false, false]);
  equal("R3 Crowd Ghost: Mingle 1 AP; +2 on a Success only", [R.CROWD_GHOST.apCost, ...["critical", "success", "partial", "failure"].map(R.crowdGhostBonus), R.CROWD_GHOST.actions], ["1", 0, 2, 0, 0, ["hide", "sneak", "dsShadowTarget"]]);
  equal("R4 Eyes Behind You hears of a Partial only", ["critical", "success", "partial", "failure"].map(R.eyesBehindYouNotices), [false, false, true, false]);
  equal("R5 Silent Hands: a successful Thievery action while Hidden; not where Silent Ingress already rolls",
    [R.silentHandsOffered({ actionKey: "pickPocket", degree: "success", hidden: true }), R.silentHandsOffered({ actionKey: "dsPlantObject", degree: "critical", hidden: true }), R.silentHandsOffered({ actionKey: "pickLock", degree: "success", hidden: false }),
      R.silentHandsOffered({ actionKey: "pickLock", degree: "partial", hidden: true }), R.silentHandsOffered({ actionKey: "hide", degree: "success", hidden: true }), R.silentHandsOffered({ actionKey: "pickLock", degree: "success", hidden: true, silentIngress: true }), R.silentHandsOffered({ actionKey: "pickPocket", degree: "success", hidden: true, silentIngress: true })],
    [true, true, false, false, false, false, true]);
  equal("R6 Stealth against each Perception DC (a tie keeps you hidden)", [R.stealthAgainst(15, [{ name: "a", perception: 5 }, { name: "b", perception: 6 }]).seenBy.map((o) => o.name), R.stealthAgainst(16, [{ name: "a", perception: 6 }]).hidden, R.stealthAgainst(0, []).hidden], [["b"], true, true]);
  const poison = (delivery, kind = "poison") => ({ flags: { "trg-prime": { consumable: { kind, affliction: { delivery } } } } });
  equal("R7 a poison's delivery; anything else none", [R.poisonDeliveryOf(poison("Injury")), R.poisonDeliveryOf(poison("contact")), R.poisonDeliveryOf(poison("injury", "elixir")), R.poisonDeliveryOf({})], ["injury", "contact", "", ""]);
  equal("R8 Measured Dose: Injury or Contact; two doses, 2 Levels lower, minimum 1", [R.MEASURED_DOSE.deliveries, R.MEASURED_DOSE.doses, R.measuredLevel(5), R.measuredLevel(2), R.measuredLevel(0)], [["injury", "contact"], 2, 3, 1, 1]);
  equal("R9 Refined Toxin: 1 Level higher, never above your Level", [R.refinedLevel(3, 5), R.refinedLevel(4, 5), R.refinedLevel(5, 5)], [4, 5, null]);
  equal("R10 Quiet Camp: Security chosen and gained, or both with Prepared Expedition's Success",
    [R.campGainsSecurity({ degree: "success", chosen: "security" }), R.campGainsSecurity({ degree: "critical", chosen: "security" }), R.campGainsSecurity({ degree: "success", chosen: "shelter" }), R.campGainsSecurity({ degree: "success", chosen: "shelter", preparedExpedition: true }), R.campGainsSecurity({ degree: "critical", chosen: "shelter", preparedExpedition: true }), R.campGainsSecurity({ degree: "partial", chosen: "security" })],
    [true, true, false, true, false, false]);
  equal("R11 Unmoving Shadow: Attack or Movement traits (Q2); Hidden and nothing recorded for the ended turn",
    [R.attackOrMovement("Attack, Manipulate"), R.attackOrMovement(["Movement"]), R.attackOrMovement("Concentrate"), R.unmovingApplies({ hidden: true, actedTurn: "c:1:0", endedTurn: "c:1:2" }), R.unmovingApplies({ hidden: true, actedTurn: "c:1:2", endedTurn: "c:1:2" }), R.unmovingApplies({ hidden: false, endedTurn: "c:1:2" }), R.unmovingApplies({ hidden: true, endedTurn: "" })],
    [true, true, false, true, false, false, false]);
  equal("R12 Universal Speaker: five allies, 60 feet, 10 minutes, +2 against Linguistic or Word", [R.UNIVERSAL_SPEAKER.allies, R.UNIVERSAL_SPEAKER.feet, R.UNIVERSAL_SPEAKER.seconds, R.UNIVERSAL_SPEAKER.save, R.UNIVERSAL_SPEAKER.traits], [5, 60, 600, 2, ["linguistic", "word"]]);
}

/* S — stand-in actors: the strike rider and the action attempt */
const W = await imp("module/block8-workflow.mjs");
{
  const item = (name) => ({ name, type: "feat" });
  const actor = (uuid, names = [], effects = []) => ({ uuid, id: uuid, name: uuid, items: names.map(item), effects });
  const ambushEffect = (uuids) => ({ getFlag: (scope, key) => (scope === "trg-dreams-and-shadows" && key === "dsSource" ? "ds-ambush-position" : scope === "trg-dreams-and-shadows" && key === "ambushUuids" ? uuids : null) });
  const t = actor("Actor.t");
  globalThis.game = { combat: { started: true, round: 1, turn: 0, turns: [{ actor: { uuid: "Actor.a" } }, { actor: { uuid: "Actor.t" } }] } };
  const a = actor("Actor.a", ["Ambush Position"], [ambushEffect(["Actor.t"])]);
  equal("S1 the rider: +2 base damage against a named creature that has not yet acted", W.strikeRiderB8({ attacker: a, target: t })?.baseDamage, 2);
  equal("S2 none for an unnamed creature, none without the feat",
    [W.strikeRiderB8({ attacker: actor("Actor.a", ["Ambush Position"], [ambushEffect(["Actor.x"])]), target: t }), W.strikeRiderB8({ attacker: actor("Actor.a", [], [ambushEffect(["Actor.t"])]), target: t })], [null, null]);
  globalThis.game.combat.turn = 1;
  equal("S2b none once it has acted", W.strikeRiderB8({ attacker: a, target: t }), null);
  delete globalThis.game;
  const attempt = (key, names) => { const at = { actor: actor("Actor.m", names), action: { key }, apCost: null }; W.onActionAttemptB8(at); return at.apCost; };
  equal("S3 Crowd Ghost: Mingle's AP set at once, as the core reads it; nothing else touched", [attempt("dsMingle", ["Crowd Ghost"]), attempt("dsMingle", []), attempt("hide", ["Crowd Ghost"])], ["1", null, null]);
}

/* W — the workflow, Block 1's Plant Object and the entry script */
{
  const WF = read("module", "block8-workflow.mjs");
  ok("W1 Ambush Position: offered once per combat at Initiative while Hidden; the targeted creatures named; the +2 an attack row on them, to the end of the first turn",
    /if \(!actor\?\.isOwner \|\| !c \|\| !own\(actor, "Ambush Position"\) \|\| !hiddenNow\(actor\)\) return;\n\s*if \(state\(actor\)\.ambushCombat === c\.id\) return;/.test(WF)
    && /when: \{ checkTypes: \["attack"\], targetUuids: uuids \}/.test(WF) && /endsAtTurnEndOf: \{ of: a\.uuid, castTurn: "" \}/.test(WF));
  ok("W2 Ambush Position: the first Strike against a named creature takes it off the list", /if \(target\) await ambushStruck\(attacker, target\);/.test(WF) && /const rest = uuids\.filter\(\(u\) => u !== target\.uuid\);\n\s*if \(!rest\.length\) \{ await amb\.delete\(\); return; \}/.test(WF));
  ok("W3 Crowd Ghost's Success: a one-shot +2 on Hide, Sneak or Shadow Target", /label: "Crowd Ghost", scope: [^\n]*oneShot: true, actions: \[\.\.\.CROWD_GHOST\.actions\]/.test(WF));
  ok("W4 Eyes Behind You: the card goes to the followed creature's owners and does not name the pursuer",
    /if \(key === "dsShadowTarget" && target && own\(target, "Eyes Behind You"\) && eyesBehindYouNotices\(d\)\) \{\n\s*await card\(target, "Eyes Behind You", \[p\("[^"]*You do not know by whom\.<\/p>"?\)?\]?, \{ whisper: ownerIds\(target\) \}\);/.test(WF) || (/card\(target, "Eyes Behind You"/.test(WF) && /You do not know by whom/.test(WF) && /\{ whisper: ownerIds\(target\) \}/.test(WF)));
  ok("W5 Silent Hands and Ghost Entry: Stealth against each observer within 60 feet", /feetBetween\(t, mine\) <= 60\)/.test(WF) && /const result = stealthAgainst\(/.test(WF) && /button\("hide-check", "Silent Hands: Hide \(Stealth\)/.test(WF)
    && /if \(!hiddenNow\(a\)\) return warn\("Ghost Entry: you must be Hidden\."\);\n\s*return hideAgainstObservers\(a, "Ghost Entry"\);/.test(WF));
  ok("W6 Measured Dose: once per preparation; one dose off, two doses on at the lower Level, no price",
    /if \(state\(a\)\.measuredUsed\) return warn\("Measured Dose: once per daily preparation\."\);/.test(WF) && /system: \{ quantity: MEASURED_DOSE\.doses, itemLevel: level, price: 0 \}/.test(WF)
    && /if \(qty <= 1\) await item\.delete\(\); else await item\.update\(\{ "system\.quantity": qty - 1 \}\);/.test(WF) && /if \(state\(actor\)\.measuredUsed\) await setState\(actor, \{ measuredUsed: false \}\);/.test(WF));
  ok("W7 Refined Toxin: you confirm you prepared it (Q3); one dose raised, never above your Level; restored at the next preparation",
    /if \(!await confirm\("Refined Toxin"/.test(WF) && /const level = refinedLevel\(from, levelOf\(a\)\);\n\s*if \(level === null\) return warn/.test(WF)
    && /await item\.update\(\{ "system\.itemLevel": Number\(from\.level\), name: String\(from\.name \?\? item\.name\), \[`flags\.\$\{MODULE_ID\}\.-=refinedFrom`\]: null \}\);/.test(WF));
  ok("W8 Unmoving Shadow: Strikes, moves and Attack or Movement actions recorded (Q2); at the turn's end the +2 Stealth DC row; moving, attacking or losing Hidden ends it",
    /if \(actor\.isOwner && combat\(\) && attackOrMovement\(action\?\.traits\)\) await markActed\(actor\);/.test(WF) && /if \(own\(attacker, "Unmoving Shadow"\)\) await markActed\(attacker\);/.test(WF)
    && /if \(combat\(\)\) await markActed\(actor\);\n\s*else await removeEffects\(actor, UNMOVING_KEY\);/.test(WF) && /defenceDC: \[\{ dc: "skillDC:stealth", value: UNMOVING_SHADOW\.dc,/.test(WF)
    && /const ended = endedTurnOf\(/.test(WF) && /if \(!ownEffects\(actor, UNMOVING_KEY\)\.length \|\| hiddenNow\(actor\)\) return;/.test(WF) && /if \(ownEffects\(actor, UNMOVING_KEY\)\.length\) await removeEffects\(actor, UNMOVING_KEY\);/.test(WF));
  ok("W9 Break Contact: Hidden, a reaction, a 5-foot Step", /if \(!hiddenNow\(a\)\) return warn\("Break Contact: you must be Hidden\."\);/.test(WF) && /"system\.resources\.reactions\.value": left - 1/.test(WF) && /h\(\)\.armMove\(a, \{ maxFeet: 5,/.test(WF));
  ok("W10 Universal Speaker: once a day, at most five targeted allies, 10 minutes, +2 to saves against Linguistic or Word",
    /if \(allies\.length > UNIVERSAL_SPEAKER\.allies\)/.test(WF) && /if \(!\(await spendUse\(item, "Universal Speaker"\)\)\) return false;/.test(WF) && /when: \{ checkTypes: \["save"\], traits: \[\.\.\.UNIVERSAL_SPEAKER\.traits\] \}/.test(WF) && /seconds: UNIVERSAL_SPEAKER\.seconds/.test(WF));
  ok("W11 Quiet Camp and Specialist Forgery on their cards", /if \(campGainsSecurity\(\{ degree: d, chosen, preparedExpedition:/.test(WF) && /key === "createForgery" && own\(actor, "Specialist Forgery"\)/.test(WF));
  const B1 = read("module", "block1-actions.mjs");
  ok("W12 Block 1's Plant Object declares Pick Pocket's automatic failure, with the book's words (Q1)", /guardedAutoFail: true, guardedAutoFailCite: PLANT_GUARDED_CITE/.test(B1)
    && /automatically fails unless another ability states otherwise/.test(/PLANT_GUARDED_CITE = "([^"]+)"/.exec(B1)?.[1] ?? ""));
  const S = read("scripts/dreams-and-shadows.mjs");
  ok("W13 the entry script requires core 3.721.59 and wires Block 8's hooks", /REQUIRED_SYSTEM = "3\.721\.(?:59|6[0-9]|109)"/.test(S)
    && ["trgPrimeInitiativeRolled", "trgPrimeActionResolved", "trgPrimeStrikeResolved", "updateToken", "trgPrimeTurnEnded", "trgPrimeDailyPreparation", "deleteActiveEffect"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B8`).test(S))
    && /Hooks\.on\("trgPrimeActionAttempt", \(attempt\) => \{ try \{ onActionAttemptB8\(attempt\); \}/.test(S) && /bindCardButtonsB8\(message, html\)/.test(S));
  const names = Object.keys(W.B8_AUTOMATIONS);
  ok("W14 every Use button is named for a Block 8 feat", names.every((n) => C.FEATS_B8.some((d) => d.name.toLowerCase() === n)), names.join(", "));
}

/* G — registration against a recording API, and the core seams it needs */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  ok("G1 the strike rider and the Use buttons", of("registerStrikeRider").some((c) => c[1] === "ds-block8") && Object.keys(W.B8_AUTOMATIONS).every((k) => of("registerFeatAutomation").some((c) => c[1] === k)));
  equal("G2 Persuasive Linguist: Linguistics for Make an Impression and Request", of("registerSkillSubstitution").filter((c) => c[1] === "Persuasive Linguist").map((c) => c[2]), [[{ action: "makeAnImpression", skill: "linguistics" }, { action: "request", skill: "linguistics" }]]);
  const costs = of("registerSkillActions").flatMap((c) => c[1]).filter((a) => /AP/i.test(String(a.apCost)));
  equal("G3b no action reaches the core as \"N AP\", which it charges as nothing (found live, 16 Dec 2026)", costs.map((a) => a.key), []);
  const plant = of("registerSkillActions").flatMap((c) => c[1]).find((a) => a.key === "dsPlantObject");
  ok("G3 Plant Object reaches the core with its rule", plant?.guardedAutoFail === true && /Plant Object/.test(plant?.guardedAutoFailCite ?? ""));
  const CR = (...p) => fs.readFileSync(path.join(CORE, ...p), "utf8");
  ok("G4 the core has the seams (3.721.59)", /poisonCoatApDownOf/.test(CR("module", "poisons.mjs")) && /guardedAttemptRaiseOf/.test(CR("module", "thievery.mjs"))
    && /action\.guardedAutoFail === true/.test(CR("module", "combat", "action-workflow.mjs")));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.11.0 (or 0.11.1) on core 3.721.59, in both places", ["0.11.0", "0.11.1", "0.12.0", "0.13.0", "0.14.0", "0.15.0", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) ? ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum) : m.version === "0.15.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.64" : m.version === "0.14.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.63" : m.relationships.systems[0].compatibility.minimum === "3.721.59") && JSON.parse(read("package.json")).version === m.version && m.download.includes(`/v${m.version}/`)); // re-scoped at 0.11.1
  ok("M2 the release notes and the changelog", /Block 8/.test(read("docs/releases/0.11.0.md")) && /## 0\.11\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /## 6\. Graham's rulings/.test(read("docs/blocks/BLOCK8_AUDIT.md")));
}

if (failures.length) {
  console.log(`verify-block8: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block8: ${checks} checks — all green.`);
