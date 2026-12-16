#!/usr/bin/env node
/**
 * verify-block1 — Dreams & Shadows Block 1 (0.1.0).
 *
 * Holds the built packs (packs-source/) against the book (a FRESH run of
 * extract-book-block1.py into a temporary file), drives the pure rules in
 * module/block1-automations.mjs, and runs registerContent against a stand-in
 * API to see that every registration lands. Exits non-zero on any failure.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { KEYS_B8 as BLOCK8_GENERAL } from "./content/block8.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, actual, expected) => ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);

/* The book, extracted afresh. */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b1-"));
const script = fs.readFileSync(path.join(ROOT, "tools/content/extract-book-block1.py"), "utf8")
  .replace("os.path.join(HERE, 'book-text-block1.json')", `${JSON.stringify(path.join(tmp, "book.json"))}`)
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt")));
fs.writeFileSync(path.join(tmp, "x.py"), script);
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
const SUPPLIED = fs.readFileSync(path.join(ROOT, "docs/supplied/starting-wealth-2026-12-13.md"), "utf8");
const suppliedWealth = (heading) => Object.fromEntries([...SUPPLIED.split(heading)[1].split(/\n\n/)[0].matchAll(/^\| ([^|]+?) \| (-?\d+) \|$/gm)].map((m) => [m[1], m[2]]));
const shipped = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/content/book-text-block1.json"), "utf8"));
equal("A0 the shipped book text is a fresh extraction", shipped, book);

const pack = (name) => fs.readdirSync(path.join(ROOT, "packs-source", name)).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "packs-source", name, f), "utf8")));
const races = pack("ds-races"), heritages = pack("ds-heritages"), abilities = pack("ds-abilities"),
  backgrounds = pack("ds-backgrounds"), feats = pack("ds-feats"), companions = pack("ds-companions"), gearPack = pack("ds-gear");
const all = [...races, ...heritages, ...abilities, ...backgrounds, ...feats, ...companions, ...gearPack];
const byName = (list, n) => list.find((d) => d.name === n);
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const bookPlain = (s) => String(s).replace(/\*\*/g, "").replace(/(^|[^*])\*([^*]+)\*/g, "$1$2").replace(/\s+/g, " ").trim();

/* A — what Block 1 holds */
equal("A1 four races", races.map((r) => r.name).sort(), ["Corveth", "Felinaris", "Goblin", "Somnari"]);
equal("A2 twenty heritages, each to its race", heritages.map((h) => `${h.system.sourceRace}:${h.name}`).sort(), Object.entries(book.heritages).map(([n, h]) => `${h.race}:${n}`).sort());
equal("A3 nine backgrounds", backgrounds.map((b) => b.name).sort(), Object.keys(book.backgrounds).sort());
// RE-SCOPED AT 0.7.0: Block 6 adds Chapter 5's racial feats to the same pack; the General feats are the backgrounds'.
// RE-SCOPED AT 0.8.0: Block 7a's archetype, class and general feats share the pack; the backgrounds' are the source-less General ones Block 1 made.
// RE-SCOPED AT 0.11.0: Block 8's sixteen general feats share the pack too.
equal("A4 the nine feats the backgrounds grant", feats.filter((f) => f.system?.category === "General" && f.name !== "Tongue of Parlay" && !BLOCK8_GENERAL.includes(f.name)).map((f) => f.name).sort(), [...new Set(Object.values(book.backgrounds).map((b) => b.feat))].sort());
for (const [name, b] of Object.entries(book.backgrounds)) {
  const bg = byName(backgrounds, name);
  equal(`A5 ${name}: feat, skills, specialist as printed`, [bg?.system.grantedFeats, bg?.system.skillBonuses, bg?.system.specialistSkill], [b.feat, b.skills, b.specialist]);
  // THE WEALTH GRAHAM SUPPLIED (13 Dec 2026); the builder's old default of 1 was not printed anywhere (0.6.0).
  equal(`A5b ${name}: the supplied wealth`, bg?.system.wealth, suppliedWealth("BACKGROUND WEALTH")[name]);
}
const coreAbilities = new Set(["Darkvision", "Nightvision"]);
for (const doc of [...races, ...heritages]) {
  for (const n of String(doc.system.racialAbilities ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    ok(`A6 ${doc.name}'s "${n}" is a module ability or a core one`, Boolean(byName(abilities, n)) || coreAbilities.has(n));
  }
}
// RE-SCOPED AT 0.8.0: Block 7a's archetype abilities (category Archetype) are verify-block7a's.
equal("A7 every racial ability is granted by a race or heritage (a class's are verify-block3's)", abilities.filter((a) => !a.system.sourceClass && a.system.category !== "Archetype").map((a) => a.name).filter((n) => ![...races, ...heritages].some((d) => String(d.system.racialAbilities).split(",").map((s) => s.trim()).includes(n))), []);

/* B — the book's words */
for (const [name, r] of Object.entries(book.races)) {
  const d = plain(byName(races, name)?.system.description ?? "");
  for (const line of [...r.intro, ...r.mechanics]) ok(`B1 ${name} carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}
for (const [name, h] of Object.entries(book.heritages)) {
  const d = plain(byName(heritages, name)?.system.description ?? "");
  for (const line of h.text) ok(`B2 ${name} carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}
for (const [name, lines] of Object.entries(book.abilities)) {
  const d = plain(byName(abilities, name)?.system.description ?? "");
  for (const line of lines) ok(`B3 ${name} carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}
for (const [raceName, r] of Object.entries(book.races)) for (const [name, lines] of Object.entries(r.abilities)) {
  if (coreAbilities.has(name)) continue;
  const d = plain(byName(abilities, name)?.system.description ?? "");
  for (const line of lines) ok(`B4 ${name} (${raceName}) carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}
for (const [name, lines] of Object.entries(book.feats)) {
  const d = plain(byName(feats, name)?.system.description ?? "");
  for (const line of lines) ok(`B5 ${name} carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}
for (const [name, b] of Object.entries(book.backgrounds)) {
  const d = plain(byName(backgrounds, name)?.system.description ?? "");
  for (const line of b.text) ok(`B6 ${name} carries "${bookPlain(line).slice(0, 40)}…"`, d.includes(bookPlain(line)));
}

/* C — shape */
const ids = new Set();
for (const doc of all) {
  ok(`C1 ${doc.name}: a 16-character id`, /^[A-Za-z0-9]{16}$/.test(doc._id));
  ok(`C2 ${doc.name}: id unique`, !ids.has(doc._id)); ids.add(doc._id);
  equal(`C3 ${doc.name}: LevelDB key`, doc._key, `!items!${doc._id}`);
  for (const e of doc.effects ?? []) {
    for (const c of e.changes ?? []) ok(`C4 ${doc.name}: no bare land-speed key (core migration: it discards status bonuses)`, c.key !== "system.combat.movement.land");
  }
  for (const c of doc.flags?.["trg-prime"]?.conditionals ?? []) {
    ok(`C5 ${doc.name}: a conditional's type is a core bonus type ("race", not "racial")`, c.kind !== "modifier" || ["race", "circumstance", "status", "item", "class", "untyped"].includes(c.type), c.type);
  }
}
ok("C6 the sources are Dreams & Shadows", all.filter((d) => d.type !== "weapon" && d.type !== "gear").every((d) => d.system.source === "Dreams & Shadows"));

/* D — the numbers */
const changes = (doc) => (doc?.effects ?? []).flatMap((e) => e.changes ?? []);
const val = (doc, key) => changes(doc).filter((c) => c.key === key).map((c) => Number(c.value));
equal("D1 Goblin: racial effect Con +1, Dex +1, Int −1, Cha +1 (the printed line less Small's Str −1, Dex +1)", ["strength", "constitution", "dexterity", "intelligence", "charisma"].map((a) => val(byName(races, "Goblin"), `system.attributes.${a}.racial`).reduce((x, y) => x + y, 0)), [0, 1, 1, -1, 1]);
equal("D2 Goblin: Small, Speed 20", [changes(byName(races, "Goblin")).find((c) => c.key === "system.identity.size")?.value, changes(byName(races, "Goblin")).find((c) => c.key === "system.combat.movement.land.base")?.value], ["small", "20"]);
equal("D3 Gharvok: Strength +1 (Q1)", val(byName(heritages, "Gharvok"), "system.attributes.strength.racial"), [1]);
equal("D4 Idyiva: Speed +5 and Charisma +1", [val(byName(heritages, "Idyiva"), "system.combat.movement.land.base"), val(byName(heritages, "Idyiva"), "system.attributes.charisma.racial")], [[5], [1]]);
equal("D5 Felinaris Speed 30; Corveth and Somnari 25", ["Felinaris", "Corveth", "Somnari"].map((n) => changes(byName(races, n)).find((c) => c.key === "system.combat.movement.land.base")?.value), ["30", "25", "25"]);
equal("D6 Korth Base DR 1; Moned climb 15", [changes(byName(heritages, "Korth")).find((c) => c.key === "system.combat.naturalArmourBase.natural")?.value, changes(byName(heritages, "Moned")).find((c) => c.key === "system.combat.movement.climb.base")?.value], ["1", "15"]);
ok("D7 Saline: Cold Resistance and +2 Survival", changes(byName(heritages, "Saline")).some((c) => c.key === "system.combat.resistances" && /cold/.test(c.value)) && val(byName(heritages, "Saline"), "system.skills.survival.racial")[0] === 2);
const cond = (doc) => doc?.flags?.["trg-prime"]?.conditionals ?? [];
equal("D8 Corax: +10 racial to Initiative, automatic", cond(byName(heritages, "Corax")).map((c) => [c.value, c.type, c.auto, c.when.checkTypes]), [[10, "race", true, ["initiative"]]]);
ok("D9 Oneiric Mind: +1 Will against Dream, Mental, Sleep, automatic", cond(byName(abilities, "Oneiric Mind")).some((c) => c.value === 1 && c.auto && JSON.stringify(c.when.traits) === JSON.stringify(["dream", "mental", "sleep"])));
ok("D10 Naruun +2 and Gharvok +1 against Fear, automatic", cond(byName(heritages, "Naruun")).some((c) => c.value === 2 && c.auto && c.when.traits?.includes("fear")) && cond(byName(heritages, "Gharvok")).some((c) => c.value === 1 && c.auto && c.when.traits?.includes("fear")));
const declared = (doc, flag) => (doc?.effects ?? []).map((e) => e.flags?.["trg-prime"]?.[flag]).find(Boolean);
equal("D11 Morasha: +1 racial spell save DC through the core channel", declared(byName(heritages, "Morasha"), "spellDCBonus"), { label: "Morasha", value: 1, type: "race" });
equal("D12 Fruga: the recipient's Aid boost (seam E3)", declared(byName(heritages, "Fruga"), "aidReceivedBoost"), { label: "Fruga", value: 1 });
equal("D13 Winged Descent and Cat's Landing halve a fall (seam E1); wings not while helpless", [byName(abilities, "Winged Descent")?.flags["trg-prime"].fallHalving, byName(abilities, "Cat's Landing")?.flags["trg-prime"].fallHalving], [{ label: "Winged Descent", unless: ["immobilised", "unconscious", "paralyzed", "petrified"] }, { label: "Cat's Landing" }]);
equal("D14 Cat's Landing opens Catfall untrained", byName(abilities, "Cat's Landing")?.flags["trg-prime"].untrainedActions, ["catfall"]);
equal("D15 Nimble Escape is the core's adjacent reaction move", byName(abilities, "Nimble Escape")?.flags["trg-prime"].creatureAbility.reactionMove, { trigger: "adjacent", feet: 5, speedKey: "land", label: "Nimble Escape (Step)" });
equal("D16 Emotional Sense and Ethereal Awareness are tertiary senses (Q3: the core's range)", ["Emotional Sense", "Ethereal Awareness"].map((n) => byName(abilities, n)?.flags["trg-prime"].creatureAbility.derives.sense.category), ["tertiary", "tertiary"]);
// RE-SCOPED AT 0.7.0: Block 6's Bite and Talons join the pack; the claws are found by name.
const claws = () => companions.find((c) => c.name === "Claws (Felinaris)") ?? {};
equal("D17 Felinaris grants the claws: 1d6 slashing, FDC 5", [byName(races, "Felinaris")?.system.grantedWeapons, claws().name, claws().system.damage, claws().system.damageType, claws().system.fumbleDC, claws().system.natural], ["Claws (Felinaris)", "Claws (Felinaris)", "1d6", "slashing", 5, true]);
equal("D18 Focus abilities arrive with their one use", ["Goblin Defiance", "Lucid Awakening"].map((n) => byName(abilities, n)?.system.usesValue), [1, 1]);
equal("D19 Mimicry is a tick on the core's Bluff (+2), and the Corvi's +1 beside it", [cond(byName(abilities, "Mimicry")).map((c) => [c.value, c.auto, c.when.actions]), cond(byName(heritages, "Corvi")).filter((c) => c.when.actions?.includes("bluff")).map((c) => c.value)], [[[2, false, ["bluff"]]], [1]]);

/* E — the pure rules */
const auto = await import(path.join(ROOT, "module/block1-automations.mjs"));
equal("E1 Heroic reads the Critical, Blunder the Fumble", ["heroic", "blunder", "success"].map(auto.bookDegree), ["critical", "fumble", "success"]);
equal("E2 Establish Cover: +4 / +2 / nothing", ["critical", "heroic", "success", "partial", "failure"].map(auto.coverBonus), [4, 4, 2, 0, 0]);
equal("E3 Secure Campsite: chosen one on a Success, both on a Critical or with Prepared Expedition", [auto.campsiteBenefits("success", "security"), auto.campsiteBenefits("critical", "shelter"), auto.campsiteBenefits("success", "shelter", { preparedExpedition: true }), auto.campsiteBenefits("partial", "shelter", { preparedExpedition: true })], [["security"], ["shelter", "security"], ["shelter", "security"], []]);
equal("E4 Chart Route: +2, a Critical with Mapmaker's Eye +3, a Partial no bonus", [auto.routeBonus("success"), auto.routeBonus("critical"), auto.routeBonus("critical", { mapmakersEye: true }), auto.routeBonus("partial")], [2, 2, 3, 0]);
equal("E5 Jury-Rig: Critical for good, 1 hour, 10 minutes, nothing", ["critical", "success", "partial", "failure", "fumble"].map(auto.juryRigSeconds), [Infinity, 3600, 600, 0, 0]);
equal("E6 Goblin Defiance: only a larger creature's damage", [auto.defianceApplies({ ownSize: "small", sourceSize: "medium", damage: 3 }), auto.defianceApplies({ ownSize: "small", sourceSize: "small", damage: 3 }), auto.defianceApplies({ ownSize: "small", sourceSize: "large", damage: 0 }), auto.defianceApplies({ ownSize: "small", sourceSize: "", damage: 3 })], [true, false, false, false]);
equal("E7 Lucid Awakening: a failed save against Dream or Sleep", [auto.lucidAwakeningApplies({ type: "save", failed: true, traits: ["Sleep", "Mental"] }), auto.lucidAwakeningApplies({ type: "save", failed: true, traits: "mental" }), auto.lucidAwakeningApplies({ type: "save", failed: false, traits: ["dream"] }), auto.lucidAwakeningApplies({ type: "skill", failed: true, traits: ["dream"] })], [true, false, false, false]);
equal("E8 Naruun: one creature's key; none without a source; a Fear save only", [auto.naruunKey("Actor.x"), auto.naruunKey(""), auto.isFearSave({ type: "save", traits: ["Fear", "Mental"] }), auto.isFearSave({ type: "save", traits: ["mental"] }), auto.NARUUN_SECONDS], ["fear:Actor_x", null, true, false, 600]);
equal("E8b Naruun's key holds no dot, which a flag would expand into nested objects", [auto.naruunKey("Scene.a.Token.b.Actor.c").includes("."), auto.naruunKey("Scene.a.Token.b.Actor.c")], [false, "fear:Scene_a_Token_b_Actor_c"]);
equal("E9 Goblin Defiance ends at the end of the Goblin's NEXT turn, not the one it was gained in", [auto.defianceEnds({ combatId: "c", round: 2, turn: 1 }, { combatId: "c", round: 2, turn: 1 }), auto.defianceEnds({ combatId: "c", round: 2, turn: 1 }, { combatId: "c", round: 3, turn: 1 }), auto.defianceEnds(null, null)], [false, true, true]);
equal("E10 a Focus ability is ready with a use left", [auto.focusReady({ system: { usesValue: 1 } }), auto.focusReady({ system: { usesValue: 0 } }), auto.focusReady(null)], [true, false, false]);

/* F — the actions */
const { ACTIONS, GRANTED_ACTIONS, ACTION_KEYS } = await import(path.join(ROOT, "module/block1-actions.mjs"));
equal("F1 Chapter 4's nine actions and the two granted", ACTION_KEYS, ["dsEstablishCover", "dsMingle", "dsInterpretDream", "dsFindTheSeam", "dsSurveillance", "dsShadowTarget", "dsSecureCampsite", "dsChartRoute", "dsPlantObject", "dsJuryRig", "dsDeadDrop"]);
ok("F2 Chapter 4: every one is a Trained action (the core's 1-rank gate)", ACTIONS.every((a) => a.proficiency === "trained" && !a.minRank)); // re-pinned at 0.5.0: minRank 1 gated nothing
for (const a of ACTIONS) {
  const k = Object.keys(book.actions).find((x) => book.actions[x].name === a.name);
  for (const d of ["critical", "success", "partial", "failure", "fumble"]) equal(`F3 ${a.name} ${d}: the book's row`, a.outcomes[d], bookPlain(book.actions[k].outcomes[d]));
  // RE-SCOPED AT 0.11.0: the book's "N AP" reaches the core as "N", the only form its AP parser charges (Block 8 live test).
  equal(`F4 ${a.name}: the book's cost`, a.apCost, bookPlain(book.actions[k].meta.find((m) => m.startsWith("**Action**")).replace("**Action**", "")).replace(/^(\d+) AP$/, "$1"));
}
equal("F5 the granted actions are gated by their feature", GRANTED_ACTIONS.map((a) => a.requiresFeat), ["Jury-Rig", "Dead Drop"]);
equal("F6 Dream Lore may stand in for Occultism (Interpret Dream, Find the Seam)", ACTIONS.filter((a) => a.specialistSkills).map((a) => a.key), ["dsInterpretDream", "dsFindTheSeam"]);
equal("F7 the ladders: an hour's Surveillance +2, a closed pouch −5, the campsite's choice", [ACTIONS.find((a) => a.key === "dsSurveillance").timeLadder.options.map((o) => o.modifier), ACTIONS.find((a) => a.key === "dsPlantObject").timeLadder.options.map((o) => o.modifier), ACTIONS.find((a) => a.key === "dsSecureCampsite").timeLadder.options.map((o) => o.key)], [[0, 2], [0, -5], ["shelter", "security"]]);
// The generated text module is current.
const before = fs.readFileSync(path.join(ROOT, "module/block1-text.mjs"), "utf8");
execFileSync("node", [path.join(ROOT, "tools/content/build-block1-text.mjs")], { stdio: "pipe" });
equal("F8 module/block1-text.mjs is what the book builds", fs.readFileSync(path.join(ROOT, "module/block1-text.mjs"), "utf8"), before);

/* G — registration against a stand-in API */
const calls = [];
const api = new Proxy({}, { get: (t, k) => (...args) => { calls.push([k, ...args]); return true; } });
const { registerContent } = await import(path.join(ROOT, "module/registration.mjs"));
registerContent(api, "trg-dreams-and-shadows");
const called = (k) => calls.filter((c) => c[0] === k);
equal("G1 the sourcebook", called("registerSourcebook").map((c) => c[2]), ["Dreams & Shadows"]);
equal("G2 the Dream trait (and, from Block 10, Discreet)", called("registerTraits").map((c) => c[1]), [["Dream", "Discreet"]]); // re-scoped at 0.14.0
equal("G3 Corven and Somnic", called("registerLanguage").map((c) => c[1]).sort(), ["Corven", "Somnic"]);
equal("G4 Somnari and Morasha +1 PP per level", called("registerRacialPP").map((c) => [c[1], c[2]]), [["Somnari", 1], ["Morasha", 1]]);
equal("G5 Korth +2 HP per level through registerPPGrant (Q4: no new core register needed)", called("registerPPGrant").filter((c) => c[1] === "Korth").map((c) => [c[1], c[2].perLevel, c[2].stat, c[2].types]), [["Korth", 2, "hp", ["heritage"]]]); // re-scoped at 0.6.0: Undying Training joins
equal("G6 the skill substitutions (Block 1's; later blocks add their own)", called("registerSkillSubstitution").map((c) => c[1]).slice(0, 2), ["Fine Mechanisms", "Rumour Network"]);
equal("G7 eleven actions in one call", called("registerSkillActions").slice(0, 1).map((c) => c[1].length), [11]); // re-scoped at 0.6.0: Focused Recovery is Block 5's own call
equal("G8 the check reactions and their steps", [called("registerCheckReaction").map((c) => c[1]).slice(0, 2), called("registerReactionStep").map((c) => c[1]).slice(0, 3)], [["ds-lucid-awakening", "ds-naruun"], ["ds-goblin-defiance", "ds-lucid-awakening-spend", "ds-resist-shaping"]]);

/* G9–G11 — the reaction steps, called as the core calls them (0.1.1).
 * The core runs a step as `run(actor, answer, data)` (reactions/
 * reaction-ask-workflow.mjs runStep). 0.1.0's steps read `data` from the
 * first argument, so an accepted Goblin Defiance or Lucid Awakening did
 * nothing; this harness had called them with `data` alone and passed. */
{
  const corePath = path.join(process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "../trpg-prime"), "module/reactions/reaction-ask-workflow.mjs");
  if (fs.existsSync(corePath)) equal("G9 the core still calls a step as run(actor, answer, data)", /await run\(actor, answer, data\)/.test(fs.readFileSync(corePath, "utf8")), true);
  const makeActor = (name) => {
    const updates = [], effects = [];
    const item = { name, type: "ability", system: { usesValue: 1 }, async update(d) { updates.push(d); this.system.usesValue = d["system.usesValue"]; } };
    return { updates, effects, actor: { uuid: "Actor.x", name: "Tester", items: [item], effects: [], async deleteEmbeddedDocuments() {} } };
  };
  const saved = { fromUuid: globalThis.fromUuid, game: globalThis.game, ChatMessage: globalThis.ChatMessage };
  const lucid = makeActor("Lucid Awakening");
  globalThis.fromUuid = async (u) => (u === "Actor.x" ? lucid.actor : null);
  const out = await auto.B1_REACTION_STEPS["ds-lucid-awakening-spend"](lucid.actor, "yes", { actorUuid: "Actor.x" });
  equal("G10 Lucid Awakening's step spends the Focus use when called as the core calls it", [out, lucid.actor.items[0].system.usesValue], [true, 0]);
  const gob = makeActor("Goblin Defiance");
  const posted = [];
  globalThis.fromUuid = async (u) => (u === "Actor.x" ? gob.actor : null);
  globalThis.game = { combat: null, time: { worldTime: 0 }, trgPrime: { modules: { helpers: { createEffectsOn: async (a, list) => { gob.effects.push(...list); return list; } } } } };
  globalThis.ChatMessage = { getSpeaker: () => ({}), getWhisperRecipients: () => [], create: async (d) => posted.push(d) };
  const g = await auto.B1_REACTION_STEPS["ds-goblin-defiance"](gob.actor, "yes", { actorUuid: "Actor.x", sourceUuid: "Actor.big", sourceName: "Ogre" });
  equal("G11 Goblin Defiance's step spends the use, lays the +1 and posts its card when called as the core calls it", [g, gob.actor.items[0].system.usesValue, gob.effects.map((e) => e.name), posted.length], [true, 0, ["Goblin Defiance (+1 AB vs Ogre)"], 1]);
  Object.assign(globalThis, saved);
}

/* G12–G13 — Naruun's after-reaction, with the core's after-context (0.1.1).
 * The after-context carries the check, not `sourceUuid`
 * (reactions/reactions-workflow.mjs checkReactionsAfter). */
{
  const corePath = path.join(process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "../trpg-prime"), "module/reactions/reactions-workflow.mjs");
  if (fs.existsSync(corePath)) equal("G12 the core's after-context still carries the check itself", /const ctx = \{\s*check, actor: check\.actor/.test(fs.readFileSync(corePath, "utf8")), true);
  const granted = [];
  const saved = globalThis.game;
  globalThis.game = { trgPrime: { modules: { helpers: { grantTemporaryImmunity: async (a, key, s) => granted.push([key, s]) } } } };
  const actor = { items: [{ name: "Naruun", type: "heritage", system: {} }] };
  await auto.B1_CHECK_REACTIONS["ds-naruun"].after({ type: "save", traits: "Emotion, Fear", succeeded: true, actor, check: { sourceUuid: "Actor.kharon" } });
  equal("G13 Naruun records ten minutes' immunity to that creature from the after-context's check", granted, [["fear:Actor_kharon", 600]]);
  globalThis.game = saved;
}

/* G14 — the card's degree, not the raw roll's (0.1.1) */
{
  const src = fs.readFileSync(path.join(ROOT, "module/block1-automations.mjs"), "utf8");
  const heads = [...src.matchAll(/export async function (onActionResolvedB1|onRepairResolvedB1)\(\{([^}]*)\}[^]*?\n  const degree = resolvedDegree \?\? rawDegree;/g)].map((m) => m[1]);
  equal("G14 both action handlers read resolvedDegree before the raw degree", heads, ["onActionResolvedB1", "onRepairResolvedB1"]);
}

/* H — the manifest */
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "module.json"), "utf8"));
const entry = fs.readFileSync(path.join(ROOT, "scripts/dreams-and-shadows.mjs"), "utf8");
{
  // At least 3.721.42 (Block 1's seams), the same in both places; later blocks raise it.
  const v = (x) => String(x ?? "").split(".").map(Number);
  const atLeast = (x, y) => { const a = v(x), b = v(y); for (let i = 0; i < 3; i++) { if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0); } return true; };
  const min = manifest.relationships.systems[0].compatibility.minimum, req = /REQUIRED_SYSTEM = "([^"]+)"/.exec(entry)?.[1];
  ok("H1 the core it needs, in the manifest and the entry point", min === req && atLeast(min, "3.721.42"), `${min} / ${req}`);
}
equal("H2 every Item pack federates with its core pack", manifest.packs.filter((p) => (p.type ?? "Item") === "Item").map((p) => [p.name, p.flags["trg-prime"].extends]).filter(([n]) => n !== "ds-classes" && n !== "ds-spells"), [["ds-races", "races"], ["ds-heritages", "heritages"], ["ds-abilities", "abilities"], ["ds-backgrounds", "backgrounds"], ["ds-feats", "feats"], ["ds-companions", "companions"], ["ds-weapons", "weapons"], ["ds-armour", "armour"], ["ds-alchemical", "alchemical"], ["ds-runes", "runes"], ["ds-specific-items", "specific-items"], ["ds-wondrous", "wondrous"], ["ds-consumables", "consumables"], ["ds-gear", "gear"]]); // Block 10's three packs added at 0.14.0; Block 11's four at 0.15.0

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.log(`verify-block1: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exitCode = 1; }
else console.log(`verify-block1: ${checks} checks — all green.`);
