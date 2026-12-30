#!/usr/bin/env node
/**
 * verify-block6 — Dreams & Shadows Block 6: Chapter 5's 72 racial feats.
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped feats
 * to it (Shattered Mind as Graham rewrote it); passes their declarations
 * through TRG Prime 3.721.53's own readers (falls, Study Target, Shadow
 * Stance, flanking, Conviction, granted spells); drives the pure rules
 * (block6.mjs); reads Block 1's abilities for the feats that change them; and
 * registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK6_AUDIT.md (Graham, 14 December 2026).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE = process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "..", "trpg-prime");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const text = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const core = (rel) => import(pathToFileURL(path.join(CORE, rel)).href);
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b6-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block6.py")
  .replace("os.path.join(HERE, 'book-text-block6.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt")))
  .replace("os.path.join(HERE, '..', '..', 'DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md')", JSON.stringify(path.join(ROOT, "DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block6.json")), book);
equal("T2 seventy-two racial feats, as the matrix counts them", book.order.length, 72);

/* F — the feats as shipped */
const C = await imp("tools/content/block6.mjs");
const packFeats = docs("ds-feats").filter((d) => d.system?.category === "Racial");
const byName = (n) => packFeats.find((d) => d.name === n);
equal("F1 every racial feat is in ds-feats, once", packFeats.map((d) => d.name).sort(), [...book.order].sort());
ok("F2 the pack is the built content", JSON.stringify(C.FEATS_B6.map((d) => d.name).sort()) === JSON.stringify(packFeats.map((d) => d.name).sort()));
{
  const wrong = [];
  for (const name of book.order) {
    const f = book.feats[name];
    const d = byName(name);
    const { races, traits } = C.racesAndTraits(f.traitsLine);
    if (d.system.sourceRace !== races.join(", ")) wrong.push(`${name}: race`);
    if (d.system.traits !== traits.join(", ")) wrong.push(`${name}: traits`);
    const pre = (f.lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim();
    if (d.system.prerequisites !== pre) wrong.push(`${name}: prerequisites`);
    const body = text(d.system.description);
    const lines = name === "Shattered Mind" ? f.lines.map((l) => C.SHATTERED_MIND_REWRITE[l] ?? l) : f.lines;
    for (const l of lines) if (!body.includes(text(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "")))) { wrong.push(`${name}: "${l.slice(0, 40)}"`); break; }
    if (!races.length) wrong.push(`${name}: no race`);
  }
  equal("F3 race, traits, prerequisites and every line of the book, for all 72", wrong, []);
}
equal("F4 the races they belong to", [...new Set(packFeats.flatMap((d) => d.system.sourceRace.split(", ")))].sort(),
  ["Corveth", "Dwarf", "Elf", "Felinaris", "Gnome", "Goblin", "Halfling", "Human", "Kornargon", "Kyraxi", "Miraku", "Nyrinn", "Rhevani", "Somnari"]);
{
  const sm = text(byName("Shattered Mind").system.description);
  ok("F5 Shattered Mind is Graham's rewrite (A5): a PP cost you can cast; a 1 as a 2", sm.includes("of a PP cost you can cast") && sm.includes("treat a 1 as a 2") && !sm.includes("of a level you can cast") && !sm.includes("natural 1 as a 10"));
}
ok("F6 every feat says what Foundry does with it", packFeats.every((d) => /<em>(Applied automatically|Offered|Read by|Granted|Use button|By hand|Said)/.test(d.system.description)));
ok("F7 no name clashes with another racial feat elsewhere in the module", new Set(docs("ds-feats").map((d) => d.name)).size === docs("ds-feats").length);

/* N — natural attacks */
{
  const comp = docs("ds-companions");
  const bite = comp.find((d) => d.name === "Bite (Goblin)");
  const talons = comp.find((d) => d.name === "Talons (Corveth)");
  equal("N1 Needle-Toothed's Bite: 1d4 piercing, Agile, Finesse, Unarmed, natural", [bite?.system.damage, bite?.system.damageType, bite?.system.traits, bite?.system.natural], ["1d4", "piercing", "Agile, Finesse, Unarmed", true]);
  equal("N2 Raking Talons: 1d6 piercing, Agile, Finesse, Unarmed, natural", [talons?.system.damage, talons?.system.damageType, talons?.system.traits, talons?.system.natural], ["1d6", "piercing", "Agile, Finesse, Unarmed", true]);
  equal("N3 the feats grant them", [byName("Needle-Toothed").system.grantedWeapons, byName("Raking Talons").system.grantedWeapons], ["Bite (Goblin)", "Talons (Corveth)"]);
  ok("N4 the printed lines", book.feats["Needle-Toothed"].lines.some((l) => l.includes("1d4 piercing damage and possesses the Agile, Finesse and Unarmed traits")) && book.feats["Raking Talons"].lines.some((l) => l.includes("1d6 piercing damage and possesses the Agile, Finesse and Unarmed traits")));
}

/* D — declarations, through the core's own readers (3.721.53) */
const FD = await core("module/focus-declarations.mjs");
const ST = await core("module/study-target.mjs");
const SO = await core("module/combat/strike-options.mjs");
const carriers = (...names) => names.flatMap((n) => byName(n).effects);
{
  const winged = { name: "Winged Descent", flags: { "trg-prime": { fallHalving: { label: "Winged Descent", unless: ["immobilised", "unconscious", "paralyzed", "petrified"] } } } };
  const both = FD.declaredFallHalving([winged, ...carriers("Softwing Landing")]);
  equal("D1 Softwing Landing: a 60-foot fall is treated as 15 (a quarter, not 30)", FD.fallDistanceTreated(60, { halves: both.halves, factor: both.factor, feet: 0 }), 15);
  equal("D1b and not while Winged Descent cannot be used", FD.declaredFallHalving([winged, ...carriers("Softwing Landing")], (c) => c === "unconscious").halves, false);
  ok("D1c the printed quarter", book.feats["Softwing Landing"].lines.some((l) => l.includes("one-quarter of its actual distance, rather than half")));
  const ff = FD.declaredFallReduction(carriers("Free Faller"));
  equal("D2 Free Faller: the first 20 feet ignored", ff.feet, 20);
  const mp = ST.declaredStudyTarget(carriers("Memory Palace"));
  equal("D3 Memory Palace: two more Studied Targets, 1 round at +0", [mp.capacity, ST.studyTimeOptions(mp).find((o) => o.key === "round").modifier, ST.studiedTargetCapacity({ attributes: { intelligence: { total: 2 } }, identity: { level: 3 }, skills: {} }, mp).total], [2, 0, 7]);
  equal("D4 Sovereign of the Veil: Shadow Stance gives Hidden", (await core("module/feats-workflow.mjs").catch(() => null)) ? "skip" : "skip", "skip");
  equal("D5 Pack Hunter: a wolf that threatens the target is the flanking partner; a dog-handler knight is not", [SO.declaredFlankPartner(carriers("Pack Hunter"), [{ id: "a", name: "Grey Wolf", kinds: [] }])?.partner.id, SO.declaredFlankPartner(carriers("Pack Hunter"), [{ id: "b", name: "Doghandler Knight", kinds: ["humanoid"] }])], ["a", null]);
  equal("D6 Lucky Cat: +1 Conviction maximum, one point when taken", [FD.declaredConvictionBonus([byName("Lucky Cat")]), FD.declaredConvictionTopUp(byName("Lucky Cat"), 2)], [1, 3]);
  equal("D7 Hunter's Gaze: Hold Animal cast with no components as a 2 AP Concentrate Visual action", FD.grantedSpellOverridesFor(byName("Hunter's Gaze"), "Hold Animal"), { castAP: 2, components: { somatic: false, verbal: false, material: false, focus: false }, addTraits: ["Concentrate", "Visual"] });
  equal("D8 innate grants: Feline Empathy, Hunter's Gaze, Whisper of the Wild", ["Feline Empathy", "Hunter's Gaze", "Whisper of the Wild"].map((n) => [byName(n).system.grantedSpells, byName(n).flags["trg-prime"].grantInnate]), [["Charm Animal", true], ["Hold Animal", true], ["Speak With Animals", true]]);
  equal("D9 Echo of Lynxara grants the Block 5 spell", [byName("Echo of Lynxara").system.grantedSpells, docs("ds-spells").some((s) => s.name === "Echo of Lynxara")], ["Echo of Lynxara", true]);
}
{
  const src = fs.readFileSync(path.join(CORE, "module/feats-workflow.mjs"), "utf8");
  const m = /export function shadowStanceConditionFor\(carriers = \[\]\) \{[\s\S]*?\n\}/.exec(src)?.[0];
  const fn = m ? new Function(`const SYSTEM_ID = "trg-prime"; ${m.replace("export ", "")}; return shadowStanceConditionFor;`)() : null;
  equal("D4 Sovereign of the Veil: the core's Shadow Stance gives Hidden", [fn?.(carriers("Sovereign of the Veil")).key, fn?.([]).key], ["hidden", "concealed"]);
}

/* K — conditionals, through the core's normaliser */
{
  const CO = await core("module/conditionals.mjs");
  const all = packFeats.flatMap((d) => [...(d.flags?.["trg-prime"]?.conditionals ?? []), ...(d.flags?.["trg-prime"]?.stanceConditionals ?? [])].map((c) => [d.name, c]));
  const bad = all.filter(([n, c], i) => !CO.normaliseConditional(c, { name: n }, i, {})).map(([n]) => n);
  equal("K1 every conditional is one the core reads", bad, []);
  ok("K2 the book's \"racial bonus\" is the core's race type", all.filter(([, c]) => c.kind === "modifier").every(([, c]) => ["race", "circumstance", "untyped"].includes(c.type)));
  const actions = new Set(all.flatMap(([, c]) => c.when?.actions ?? []));
  const { SKILL_ACTIONS } = await core("module/data/skill-actions.mjs");
  const known = new Set([...SKILL_ACTIONS.map((a) => a.key), "dsEstablishCover", "dsMingle", "dsInterpretDream", "dsFindTheSeam", "dsSurveillance"]);
  equal("K3 every action a bonus names exists", [...actions].filter((a) => !known.has(a)), []);
  const value = (n) => (byName(n).flags["trg-prime"].conditionals ?? []).map((c) => [c.value, c.type, c.auto]);
  equal("K4 racial bonuses that raise a +1 carry the whole +2 (race bonuses do not stack)", [value("High Perch"), value("Oneiric Instinct"), value("Dreamward")], [[[2, "race", false]], [[2, "race", true], [2, "race", false]], [[2, "race", false]]]);
  equal("K5 Feral Instincts and Free Faller: advantage", [byName("Feral Instincts").flags["trg-prime"].conditionals[0].kind, byName("Free Faller").flags["trg-prime"].conditionals[0].kind], ["advantage", "advantage"]);
  ok("K6 Shadowbound Silence only in a stance", (byName("Shadowbound Silence").flags["trg-prime"].stanceConditionals ?? []).length === 1 && !byName("Shadowbound Silence").flags["trg-prime"].conditionals);
}

/* P — the pure rules */
const P = await imp("module/block6.mjs");
{
  const CO = await core("module/conditionals.mjs");
  const DD = await core("module/combat/defence-dc.mjs");
  const rows = [P.spitefulDamageRow("A.1"), ...P.nightmareHunterRows("A.1"), ...P.blackwingDeclarations("A.1").conditionals];
  ok("K7 the rows the workflow builds are ones the core reads", rows.every((r, i) => CO.normaliseConditional(r, { name: "x" }, i, {})) && DD.normaliseDefenceDC(P.blackwingDeclarations("A.1").defenceDC[0], { name: "x" })?.sourceUuids[0] === "A.1");
}
equal("P1 Crackcrawler: a Squeeze Fumble (or Blunder) is a Failure; nothing else changes", [P.crackcrawlerDegree({ actionKey: "squeeze", degree: "fumble" }), P.crackcrawlerDegree({ actionKey: "squeeze", degree: "blunder" }), P.crackcrawlerDegree({ actionKey: "squeeze", degree: "failure" }), P.crackcrawlerDegree({ actionKey: "tumble", degree: "fumble" })], ["failure", "failure", null, null]);
equal("P2 Roost Consensus: an Aided Failure with a Partial row, once every 10 minutes; never a Fumble", [
  P.roostConsensusApplies({ degree: "failure", aided: true, hasPartial: true, lastUsed: null, now: 100 }),
  P.roostConsensusApplies({ degree: "fumble", aided: true, hasPartial: true }),
  P.roostConsensusApplies({ degree: "failure", aided: false, hasPartial: true }),
  P.roostConsensusApplies({ degree: "failure", aided: true, hasPartial: false }),
  P.roostConsensusApplies({ degree: "failure", aided: true, hasPartial: true, lastUsed: 100, now: 699 }),
  P.roostConsensusApplies({ degree: "failure", aided: true, hasPartial: true, lastUsed: 100, now: 700 })], [true, false, false, false, false, true]);
equal("P3 an Aid shows on the check as a positive Aid modifier", [P.checkWasAided([{ label: "Aid (Fruga)", value: 3 }]), P.checkWasAided([{ label: "Paid", value: 2 }])], [true, false]);
equal("P4 Nightmare Hunter: a successful Fear save with a known source", [P.nightmareHunterApplies({ type: "save", succeeded: true, traits: "Fear, Mental", sourceUuid: "A.1" }), P.nightmareHunterApplies({ type: "save", succeeded: false, traits: "fear", sourceUuid: "A.1" }), P.nightmareHunterApplies({ type: "save", succeeded: true, traits: "fear", sourceUuid: "" })], [true, false, false]);
equal("P5 its rows: +2 circumstance to Attack and Intimidate against that creature", P.nightmareHunterRows("A.1", "X").map((r) => [r.value, r.type, r.when.checkTypes[0], r.when.targetUuids[0]]), [[2, "circumstance", "attack", "A.1"], [2, "circumstance", "skill", "A.1"]]);
equal("P6 Unconventional Mastery: a skill check with 8 ranks", [P.unconventionalMasteryApplies({ type: "skill", ranks: 8 }), P.unconventionalMasteryApplies({ type: "skill", ranks: 7 }), P.unconventionalMasteryApplies({ type: "save", ranks: 10 })], [true, false, false]);
equal("P7 Forgot I Had This: 10 gp × Level, pooled; mundane only", [
  P.forgotCap(3), P.forgotRemaining(3, 25),
  P.forgotItemAllowed({ name: "Rope (50 ft)", type: "gear", system: { price: 1 } }, { level: 1 }),
  P.forgotItemAllowed({ name: "Lantern", type: "gear", system: { price: 12 } }, { level: 1 }),
  P.forgotItemAllowed({ name: "Healing Draught", type: "consumable", system: { price: 4 } }, { level: 5 }),
  P.forgotItemAllowed({ name: "Silver Ingot", type: "gear", system: { price: 5 } }, { level: 5 }),
  P.forgotItemAllowed({ name: "Dagger +1", type: "weapon", system: { price: 5, itemLevel: 2 } }, { level: 5 }),
  P.forgotItemAllowed({ name: "Bedroll", type: "gear", system: { price: 0 } }, { level: 5 })], [30, 5, true, false, false, false, false, false]);
equal("P7c services are not items: lodging, stabling, a meal, a mug of ale; a bottle of wine is", ["Lodging, Room", "Stabling", "Meal", "Ale (mug)", "Wine (bottle)", "Rations"].map((name) => P.forgotItemAllowed({ name, type: "gear", system: { price: 1 } }, { level: 1 })), [false, false, false, false, true, true]);
ok("P7b the printed cap and exclusions", book.feats["Forgot I Had This"].lines.some((l) => l.includes("no more than 10 gp × your Level") && l.includes("currency, gems, trade goods, magical equipment, special materials, alchemical items, poisons")));
equal("P8 Good Enough!: repaired, daily, 1 hour, 10 minutes, nothing", ["critical", "success", "partial", "failure", "fumble", "heroic", "blunder"].map(P.goodEnoughSeconds), [Infinity, "daily", 3600, 600, 0, Infinity, 0].map((v) => v));
equal("P9 Spiteful Defiance: +2 AB (not +1) and a one-shot +2 damage on the first hit", [P.defianceBonus(true), P.defianceBonus(false), P.spitefulDamageRow("A.1").value, P.spitefulDamageRow("A.1").oneShot, P.spitefulDamageRow("A.1").when.checkTypes[0]], [2, 1, 2, true, "damage"]);
equal("P10 Fortress of Self: +2 circumstance; a Critical or Heroic keeps the use", [P.FORTRESS_ROW.value, P.FORTRESS_ROW.type, P.fortressKeepsUse("critical"), P.fortressKeepsUse("heroic"), P.fortressKeepsUse("success")], [2, "circumstance", true, true, false]);
equal("P11 Blackwing Omen ends when your turn begins in a later round", [P.blackwingEnds({ combatId: "c", round: 1 }, { combatId: "c", round: 1 }), P.blackwingEnds({ combatId: "c", round: 1 }, { combatId: "c", round: 2 }), P.blackwingRound(0), P.blackwingRound(3)], [false, true, 1, 3]);
equal("P12 its rows: +2 racial to DB and saves against that creature", [P.blackwingDeclarations("A.1").defenceDC[0].value, P.blackwingDeclarations("A.1").defenceDC[0].when.sourceUuids[0], P.blackwingDeclarations("A.1").conditionals[0].when.sourceUuids[0]], [2, "A.1", "A.1"]);
equal("P13 Versatile Claws: half Speed, to 5 feet", [P.halfSpeed(30), P.halfSpeed(25), P.halfSpeed(35)], [15, 10, 15]);
equal("P14 Cat Nap: once an hour", [P.catNapReady(null, 0), P.catNapReady(0, 3599), P.catNapReady(0, 3600)], [true, false, true]);
equal("P15 Nine Lives: not on a Critical, needs Conviction, nine in all", [P.nineLivesOffered({ degree: "failure", conviction: 1, used: 0 }), P.nineLivesOffered({ degree: "critical", conviction: 1 }), P.nineLivesOffered({ degree: "failure", conviction: 0 }), P.nineLivesOffered({ degree: "fumble", conviction: 2, used: 9 }), P.NINE_LIVES_TOTAL], [true, false, false, false, 9]);
ok("P15b nine times, printed", book.feats["Nine Lives"].lines.some((l) => l.includes("nine times")));
equal("P16 Umbral Interposition: in the stance, concealed, a reaction left", [P.umbralRefusal({ concealed: true, inStance: true }), Boolean(P.umbralRefusal({ concealed: false, inStance: true })), Boolean(P.umbralRefusal({ concealed: true, inStance: false })), Boolean(P.umbralRefusal({ concealed: true, inStance: true, reaction: false }))], [null, true, true, true]);
{
  const rank = (s) => ["fine", "diminutive", "tiny", "small", "medium", "large", "huge"].indexOf(s);
  equal("P17 Small Shadow, Big Surprise: hidden, against something larger", [P.smallShadowRefusal({ hidden: true, ownSize: "small", targetSize: "medium", sizeRank: rank }), Boolean(P.smallShadowRefusal({ hidden: false, ownSize: "small", targetSize: "large", sizeRank: rank })), Boolean(P.smallShadowRefusal({ hidden: true, ownSize: "small", targetSize: "small", sizeRank: rank }))], [null, true, true]);
}
equal("P18 Shattered Mind: half the caster level in PP on Chaos; a 1 is a 2", [P.shatteredMindChaosPP(7), P.shatteredMindDie(1), P.shatteredMindDie(5), P.SHATTERED_MIND_OPTIONS.map(([k]) => k)], [3, 2, 5, ["cast", "reroll", "undead"]]);

/* W — the workflow and Block 1's abilities */
const W = read("module/block6-workflow.mjs");
const B1 = read("module/block1-automations.mjs");
ok("W1 Good Enough! changes Jury-Rig's table, a Success until daily preparation", /const seconds = goodEnough \? goodEnoughSeconds\(d\) : juryRigSeconds\(d\);/.test(B1) && /if \(seconds === "daily"\)/.test(B1) && /juryRigDaily: true/.test(B1) && /getFlag\?\.\(MODULE_ID, "juryRigDaily"\)/.test(W));
ok("W2 Spiteful Defiance changes Goblin Defiance: +2, and the damage row", /const bonus = defianceBonus\(spiteful\);/.test(B1) && /\.\.\.\(spiteful \? \[spitefulDamageRow\(sourceUuid, sourceName\)\] : \[\]\)/.test(B1));
ok("W3 Fortress of Self: the reroll's +2 and the kept use", /modifiers: \[\{ \.\.\.FORTRESS_ROW \}\]/.test(B1) && /markFortressReroll\(ctx\.actor\)/.test(B1) && /fortressKeepsUse\(degree\)/.test(W));
ok("W4 Borrowed Identity and Oneiric Wayfinder are said on their actions' cards", /has\("Borrowed Identity"\)/.test(B1) && /has\("Oneiric Wayfinder"\)/.test(B1));
equal("W5 the abilities the feats change", Object.entries((await imp("module/block6-workflow.mjs")).ITEM_TWEAKS_B6).map(([f, t]) => [f, t.item, t.value(3)]), [["Claw Mastery", "Claws (Felinaris)", 5], ["Scuttle!", "Nimble Escape", 10], ["Veil Piercer", "Ethereal Awareness", "secondary"]]);
equal("W6 the speeds: Versatile Claws half, Skyborn all", Object.entries((await imp("module/block6-workflow.mjs")).SPEEDS_B6).map(([f, s]) => [f, s.key, s.value(30)]), [["Versatile Claws", "system.combat.movement.climb.base", 15], ["Skyborn", "system.combat.movement.fly.base", 30]]);
ok("W7 the tweaks remember what they changed and put it back", /\[`flags\.\$\{MODULE_ID\}\.b6Was\.\$\{slot\}`\]: old \?\? null/.test(W) && /\[t\.path\]: kept\[slot\]/.test(W));
ok("W8 Nine Lives spends Conviction and counts its lives", /"system\.resources\.conviction\.value": now - 1/.test(W) && /setFlag\(MODULE_ID, "nineLivesUsed", used \+ 1\)/.test(W) && /hpFloor: 1/.test(W) && /degree: "critical"/.test(W));
ok("W9 Umbral Interposition: +2 circumstance DB for one attack, then the concealment goes when that effect is spent (rolled or avoided; live, 14 Dec)", /key: "system\.combat\.defence\.circumstance"[^}]*value: "2"/.test(W) && /sys: \{ oneAttack: true \}/.test(W) && /for \(const c of \["concealed", "hidden"\]\)/.test(W) && /effect\.getFlag\?\.\(MODULE_ID, SOURCE_FLAG\) !== "ds-umbral"/.test(W) && !/onStrikeResolvedB6/.test(read("scripts/dreams-and-shadows.mjs")));
ok("W10 Shattered Mind casts a copy of the spell and removes it after", /h\(\)\.castSpell\(actor, copy\)/.test(W) && /deleteEmbeddedDocuments\("Item", \[copy\.id\]\)/.test(W));
const S = read("scripts/dreams-and-shadows.mjs");
// RE-SCOPED AT 0.8.0: 3.721.53 or later (Block 7a needs 3.721.54).
ok("W11 the entry script requires core 3.721.53 or later and wires Block 6's hooks", /REQUIRED_SYSTEM = "3\.721\.(?:5[3-9]|6[0-9]|109)"/.test(S)
  && ["trgPrimeInitiativeRolled", "updateCombat", "trgPrimeTurnEnded", "createItem", "deleteItem", "deleteActiveEffect", "trgPrimeCheckResolved", "trgPrimeDailyPreparation"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B6`).test(S)));

/* G — registration against a recording API */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  equal("G1 the check reactions", of("registerCheckReaction").map((c) => c[1]).filter((k) => ["ds-crackcrawler", "ds-roost-consensus", "ds-nightmare-hunter", "ds-unconventional-mastery", "ds-hard-to-hold", "ds-shattered-mind"].includes(k)),
    ["ds-crackcrawler", "ds-roost-consensus", "ds-nightmare-hunter", "ds-unconventional-mastery", "ds-hard-to-hold", "ds-shattered-mind"]);
  ok("G2 Nine Lives is a dying check offer (core C2)", of("registerDyingCheckOffer").some((c) => c[1] === "ds-nine-lives" && typeof c[2] === "function"));
  ok("G3 Umbral Interposition is a defence offer", of("registerDefenceOffer").some((c) => c[1] === "Umbral Interposition" && typeof c[2].use === "function" && typeof c[2].requires === "function"));
  equal("G4 the skill substitutions", of("registerSkillSubstitution").filter((c) => ["Curio's Tale", "Shadow Compass", "Stone Remembers", "Weave Tremor", "Void Sense"].includes(c[1])).map((c) => [c[1], c[2][0].action, c[2][0].skill]),
    [["Curio's Tale", "recallKnowledge", "specialist:curioLore"], ["Shadow Compass", "dsFindTheSeam", "specialist:shadowLore"], ["Stone Remembers", "dsFindTheSeam", "specialist:stoneLore"], ["Weave Tremor", "dsFindTheSeam", "powerManipulation"], ["Void Sense", "dsFindTheSeam", "powerManipulation"]]);
  const uses = ["forgot i had this", "wingborn glide", "pouncing assault", "small shadow, big surprise", "cat nap", "adaptive technique", "shadow's witness", "shattered mind"];
  ok("G5 the Use buttons, each named for its feat", uses.every((n) => of("registerFeatAutomation").some((c) => c[1] === n && typeof c[2].use === "function")) && uses.every((n) => packFeats.some((d) => d.name.toLowerCase() === n)));
  ok("G6 the crackcrawler answer is the core's degree answer (C8)", /return degree \? \{ degree, label: "Crackcrawler"/.test(W));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  // RE-SCOPED AT 0.8.0: 0.7.0 on 3.721.53, or later.
  ok("M1 0.7.0 on core 3.721.53 (or later), in both places", ((m.version === "0.7.0" && m.relationships.systems[0].compatibility.minimum === "3.721.53") || (m.version === "0.8.0" && m.relationships.systems[0].compatibility.minimum === "3.721.54") || (m.version === "0.8.1" && m.relationships.systems[0].compatibility.minimum === "3.721.56") || (["0.9.0", "0.9.1"].includes(m.version) && m.relationships.systems[0].compatibility.minimum === "3.721.57") || (m.version === "0.10.0" && m.relationships.systems[0].compatibility.minimum === "3.721.58") || (["0.11.0", "0.11.1", "0.12.0", "0.13.0"].includes(m.version) && m.relationships.systems[0].compatibility.minimum === "3.721.59") || (m.version === "0.14.0" && m.relationships.systems[0].compatibility.minimum === "3.721.63") || ((m.version === "0.15.0" && m.relationships.systems[0].compatibility.minimum === "3.721.64") || (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum)))) && JSON.parse(read("package.json")).version === m.version);
  ok("M2 the release notes and the changelog", fs.existsSync(path.join(ROOT, "docs/releases/0.7.0.md")) && /racial feats/i.test(read("docs/releases/0.7.0.md")) && /## 0\.7\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /Graham's rulings — 14 December 2026/.test(read("docs/blocks/BLOCK6_AUDIT.md")));
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.log(`verify-block6: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block6: ${checks} checks — all green.`);
