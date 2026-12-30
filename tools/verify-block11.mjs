#!/usr/bin/env node
/**
 * verify-block11 — Dreams & Shadows Block 11: Chapter 9, Magical Items.
 *
 * Holds the shipped runes, specific items, wondrous items and consumables to the book
 * (book-text-block11.json, cut by extract-book-block11.py). Checks:
 *   - the runes' registration against their items;
 *   - every use button's frequency and activation against the printed Activate line;
 *   - the specific items' statistics, against base + Potency by the core's own rule;
 *   - the pure readings, driven;
 *   - the workflow's wiring into the core's seams and the Dreamscape engine.
 *
 * Audit and rulings: docs/blocks/BLOCK11_AUDIT.md (Graham, 16 December 2026).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
const noKeys = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "_key" ? undefined : v)));
const same = (a, b) => JSON.stringify(noKeys(a)) === JSON.stringify(noKeys(b));

const C = await imp("tools/content/block11.mjs");
const M = await imp("module/block11.mjs");
const B = JSON.parse(read("tools/content/book-text-block11.json"));
const plain = (s) => String(s ?? "").replace(/<[^>]+>/g, "");

/* A — the book, as extracted */
equal("A1 9 armour runes, 9 weapon runes, 4 specific armours and shields, 5 specific weapons, 20 wondrous items, 11 consumables",
  ["armourRunes", "weaponRunes", "specificArmour", "specificWeapons", "wondrous", "consumables"].map((k) => B[k].length), [9, 9, 4, 5, 20, 11]);
{
  const all = ["armourRunes", "weaponRunes", "specificArmour", "specificWeapons", "wondrous", "consumables"].flatMap((k) => B[k]);
  ok("A2 every entry has its level, price, usage and rules text", all.every((e) => e.level > 0 && e.price > 0 && e.usage && e.paragraphs.length >= 1), all.filter((e) => !(e.level > 0 && e.price > 0 && e.usage && e.paragraphs.length)).map((e) => e.name).join(", "));
  ok("A3 every specific item has its statistics line", [...B.specificArmour, ...B.specificWeapons].every((e) => /;/.test(e.stats) && /Traits /.test(e.stats)));
  ok("A4 the section introductions are kept apart", Object.keys(B.notes).length === 6 && /normal potency and additional rune restrictions/.test(B.notes.armourRunes));
}

/* C — the content as shipped */
{
  const packs = { "ds-runes": C.RUNE_ITEMS_B11, "ds-specific-items": C.SPECIFIC_ITEMS_B11, "ds-wondrous": C.WONDROUS_B11, "ds-consumables": C.CONSUMABLES_B11 };
  for (const [pack, built] of Object.entries(packs)) {
    const shipped = docs(pack);
    ok(`C1 ${pack} holds exactly what the content builds`, shipped.length === built.length && built.every((d) => shipped.some((s) => s._id === d._id && same(s, d))));
  }
  const book = new Map(["armourRunes", "weaponRunes", "specificArmour", "specificWeapons", "wondrous", "consumables"].flatMap((k) => B[k]).map((e) => [C.title(e.name), e]));
  const shipped = [...C.RUNE_ITEMS_B11, ...C.SPECIFIC_ITEMS_B11, ...C.WONDROUS_B11, ...C.CONSUMABLES_B11];
  ok("C2 every item's level and price are the book's", shipped.every((d) => book.get(d.name)?.level === d.system.itemLevel && book.get(d.name)?.price === d.system.price), shipped.filter((d) => !(book.get(d.name)?.level === d.system.itemLevel && book.get(d.name)?.price === d.system.price)).map((d) => d.name).join(", "));
  ok("C3 every printed sentence is on the item's card", shipped.every((d) => book.get(d.name).paragraphs.every((t) => plain(d.system.description).includes(t))));
  ok("C4 the italic line is on the card in italics", shipped.every((d) => !book.get(d.name).flavour || d.system.description.includes(`<em>${book.get(d.name).flavour}</em>`)));
  ok("C5 the Activate line is on the card", shipped.every((d) => !book.get(d.name).activate || plain(d.system.description).includes(`Activate ${book.get(d.name).activate}.`)));
  equal("C6 names", [C.title("THE ARCHIVIST'S LAST WORD"), C.title("MIRROR-BREAK WARD"), C.title("BELL OF THE EMPTY BED")], ["The Archivist's Last Word", "Mirror-Break Ward", "Bell of the Empty Bed"]);
  ok("C7 weights: ½ lb, ¼ lb and none", C.WONDROUS_B11.find((d) => d.name === "Bell of the Empty Bed").system.weight === 0.5 && C.CONSUMABLES_B11.find((d) => d.name === "Wax of the True Impression").system.weight === 0.25 && C.WONDROUS_B11.find((d) => d.name === "Bracelet of the Waking Pulse").system.weight === 0);
}

/* R — the runes */
{
  equal("R1 eighteen runes, keys unique", [M.RUNES_B11.length, new Set(M.RUNES_B11.map((r) => r.key)).size], [18, 18]);
  ok("R2 the rune items carry the registered key, and agree on level and price", C.RUNE_ITEMS_B11.every((d) => { const r = M.RUNES_B11.find((x) => x.key === d.flags["trg-prime"].rune.key); return r && r.name === d.name && r.level === d.system.itemLevel && r.price === d.system.price; }));
  ok("R3 Mirror-Break Ward goes on a shield; the other armour runes on armour; the weapon runes on a melee weapon",
    M.RUNES_B11.slice(0, 9).every((r) => JSON.stringify(r.on) === (r.key === "dsMirrorBreakWard" ? '["shield"]' : '["armour"]')) && M.RUNES_B11.slice(9).every((r) => r.on[0] === "weapon" && r.usage?.melee === true));
  ok("R4 Lucid Guard's usage names Parry", /Parry/.test(M.RUNES_B11.find((r) => r.key === "dsLucidGuard").usage.text));
  const freq = (r) => (/Frequency ([^;]+)$/.exec(r.activate ?? "") ?? [])[1] ?? "";
  ok("R5 every declared action's frequency is the printed one", M.RUNES_B11.filter((r) => r.declares?.action).every((r) => r.declares.action.frequency === freq(r)));
  equal("R6 the buttons: Borrowed Outline, Echo Dampening, Falling Feather, Mirror-Break Ward, Shadow Mooring", M.RUNES_B11.filter((r) => r.declares?.action).map((r) => [r.name, r.declares.action.apCost, r.declares.action.frequency]),
    [["Borrowed Outline", 0, "1/minute"], ["Echo Dampening", 1, "1/hour"], ["Falling Feather", 0, "1/hour"], ["Mirror-Break Ward", 1, "1/minute"], ["Shadow Mooring", 0, "1/minute"]]);
  ok("R7 Echo Dampening runs a minute; Mirror-Break Ward offers +2 circumstance, not pre-ticked", M.RUNES_B11.find((r) => r.key === "dsEchoDampening").declares.action.durationSeconds === 60
    && M.RUNES_B11.find((r) => r.key === "dsMirrorBreakWard").declares.action.effect.conditionals.every((c) => c.value === 2 && c.type === "circumstance" && c.auto === false));
  ok("R8 Seamfast +3 and Sleeping Sentinel +2 are resistance, offered", [["dsSeamfast", 3], ["dsSleepingSentinel", 2]].every(([k, v]) => M.RUNES_B11.find((r) => r.key === k).declares.conditionals.every((c) => c.value === v && c.type === "resistance" && c.auto === false)));
  const reg = M.runeRegistration(M.RUNES_B11.find((r) => r.key === "dsHollowResonance"));
  ok("R9 a registration keeps the usage and the note, and copies its declarations", reg.usage?.melee === true && /2d6 mental/.test(reg.note) && reg.declares !== M.RUNES_B11.find((r) => r.key === "dsHollowResonance").declares);
}

/* U — the use buttons, held to the printed Activate lines (Q2, Q3) */
{
  const items = [...C.SPECIFIC_ITEMS_B11, ...C.WONDROUS_B11];
  const uses = items.flatMap((d) => (d.flags["trg-prime"].wondrous?.abilities ?? []).filter((a) => a.kind === "use").map((a) => ({ d, a })));
  const book = (d) => [...B.specificArmour, ...B.specificWeapons, ...B.wondrous].find((e) => C.title(e.name) === d.name);
  equal("U1 21 use buttons", uses.length, 21);
  // The Coat prints its activation in its rules text: "once per hour you may change the visible colour … as a Command (1 AP) activation".
  const printed = (d) => book(d).activate || (/once per hour/.test(book(d).paragraphs.join(" ")) && /Command \(1 AP\) activation/.test(book(d).paragraphs.join(" ")) ? "Command (1 AP); Frequency 1/hour" : "");
  ok("U2 each button's frequency is the printed one", uses.every(({ d, a }) => printed(d).endsWith(`Frequency ${a.frequency}`)), uses.filter(({ d, a }) => !printed(d).endsWith(`Frequency ${a.frequency}`)).map(({ d }) => d.name).join(", "));
  ok("U3 each button's activation is the printed one", uses.every(({ d, a }) => printed(d).startsWith(a.activation)), uses.filter(({ d, a }) => !printed(d).startsWith(a.activation)).map(({ d }) => d.name).join(", "));
  ok("U4 each button runs a registered automation", uses.every(({ a }) => a.automation.startsWith("dsB11:") && M.USES_B11[a.automation.slice(6)]));
  ok("U5 Q2: a printed duration places a timed effect; its bonus is offered, never pre-ticked", Object.values(M.USES_B11).every((u) => !u.conditionals || (u.seconds > 0 && u.conditionals.every((c) => c.auto === false))));
  equal("U6 the printed durations", ["candlestandOfTheSecondWatch", "maskOfTheFamiliarStranger", "ropeOfTheRememberedClimb", "pendantOfTheReservedThought", "orreryOfTheFracturedWorlds", "huntsmansMoon", "dreamkeepersThimble"].map((k) => M.USES_B11[k].seconds), [28800, 3600, 3600, 28800, 600, 600, 86400]);
  ok("U7 Q3: the repositioning reactions are cards (no timed bonus)", ["ringOfTheQuietExit", "harnessOfTheLastLedge", "mailOfTheSecondWitness", "shieldOfTheUnyieldingImage", "theGutterKing"].every((k) => M.USES_B11[k].card && !M.USES_B11[k].conditionals));
  ok("U8 the Crown runs Shape the Dream, and works through Reflected Gear", M.USES_B11.crownOfTheUnwrittenLaw.shape === true && C.WONDROUS_B11.find((d) => d.name === "Crown of the Unwritten Law").flags["trg-dreams-and-shadows"]?.reflectedGear === true);
  ok("U9 the Lantern casts Lantern Across the Seam, 1/day, 2 AP", JSON.stringify(C.WONDROUS_B11.find((d) => d.name === "Lantern of the Far Threshold").flags["trg-prime"].wondrous.abilities.find((a) => a.kind === "spell")).includes('"spell":"Lantern Across the Seam","frequency":"daily"'));
  ok("U10 Huntsman's Moon and Rook's Debt designate", M.USES_B11.huntsmansMoon.designate === "huntsmansMoon" && M.USES_B11.rooksDebt.designate === "rooksDebt");
  ok("U11 the passive offers: Abacus +2, Compass +3, Gloves +2, Coat +2, Harness +1 item", [["Abacus of Impossible Distance", 2], ["Compass of the Familiar Sky", 3], ["Gloves of the Patient Mechanism", 2], ["Coat of the Unwritten Name", 2], ["Harness of the Last Ledge", 1]]
    .every(([n, v]) => (items.find((d) => d.name === n).flags["trg-prime"].conditionals ?? []).some((c) => c.value === v && c.auto === false)));
}

/* S — the specific items: base + Potency, by the core's rule (armour +5 HP and +1 DB a tier; shield +20 HP a tier) */
{
  const S = (n) => C.SPECIFIC_ITEMS_B11.find((d) => d.name === n);
  equal("S1 the printed HP is the base's plus Potency", [S("Coat of the Unwritten Name").system.hp.max, S("Harness of the Last Ledge").system.hp.max, S("Mail of the Second Witness").system.hp.max, S("Shield of the Unyielding Image").system.hp.max], [20 + 5, 25 + 5, 35 + 10, 12 + 40]);
  equal("S2 the shield's base DB is the printed 3 less Potency II", S("Shield of the Unyielding Image").system.defenceBonus, 1);
  equal("S3 Potency on each", C.SPECIFIC_ITEMS_B11.map((d) => d.system.runes), ["Potency I", "Potency I", "Potency II", "Potency II", "Potency I", "Potency I", "Potency I", "Potency I", "Potency I"]);
  ok("S4 the weapons keep their base's damage, group and Fumble DC", [["Huntsman's Moon", "1d8", "Sword", 8], ["Rook's Debt", "1d6", "Pick", 8], ["The Archivist's Last Word", "1d8", "Club", 10], ["The Gutter King", "1d6", "Axe", 10], ["Vesper's Thorn", "1d4", "Knife", 6]]
    .every(([n, dmg, g, f]) => S(n).system.damage === dmg && S(n).system.group === g && S(n).system.fumbleDC === f));
  ok("S5 the race weapons keep their race's trait", /Felinaris/.test(S("Huntsman's Moon").system.traits) && /Corveth/.test(S("Rook's Debt").system.traits) && /Somnari/.test(S("The Archivist's Last Word").system.traits) && /Goblin/.test(S("The Gutter King").system.traits));
  ok("S6 the Archivist's Last Word works through Reflected Gear", S("The Archivist's Last Word").flags["trg-dreams-and-shadows"]?.reflectedGear === true);
}

/* K — the consumables */
{
  const K = (n) => C.CONSUMABLES_B11.find((d) => d.name === n).flags["trg-prime"].consumable;
  equal("K1 the printed durations", ["Ash of the Known Road", "Draught of the Unfractured Mind", "Dust of the Second Shadow", "Glass of a Single Moment", "Phial of Lucid Glass", "Potion of the Second Breath", "Thread of the Last Door"].map((n) => K(n).effect.duration), ["1 hour", "10 minutes", "1 minute", "1 minute", "8 hours", "8 hours", "10 minutes"]);
  ok("K2 the one-check bonuses are spent by the check", ["Bead of the Returning Name", "Dust of the Second Shadow", "Glass of a Single Moment", "Phial of Lucid Glass", "Wax of the True Impression"].every((n) => JSON.stringify(K(n).effect).includes('"oneShot":true')));
  ok("K3 the Bead and the Thread work through Reflected Gear", ["Bead of the Returning Name", "Thread of the Last Door"].every((n) => C.CONSUMABLES_B11.find((d) => d.name === n).flags["trg-dreams-and-shadows"]?.reflectedGear === true));
  ok("K4 the Petal warns it is carried, not used; the Potion is read by the Backlash", /Carried, not used/.test(JSON.stringify(K("Petal of the Waking Star").effect)) && /Nightmare Backlash/.test(JSON.stringify(K("Potion of the Second Breath").effect)));
  equal("K5 activations without their triggers", [C.CONSUMABLES_B11.find((d) => d.name === "Bead of the Returning Name").system.activation, C.CONSUMABLES_B11.find((d) => d.name === "Petal of the Waking Star").system.activation], ["Engage (0 AP)", "0 AP"]);
}

/* P — the pure readings, driven */
{
  equal("P1 Backlash damage after the Bracelet and the Potion, never below 0", [M.backlashAfter(15, [7, 10]), M.backlashAfter(9, [4]), M.backlashAfter(5, [])], [0, 5, 5]);
  equal("P2 Q4: Bastion reads a Partial Will save in a Dreamscape, not Wake Yourself or Backlash",
    [M.bastionApplies({ type: "save", subject: "will", degree: "partial", inDreamscape: true, label: "Dream Law" }),
      M.bastionApplies({ type: "save", subject: "will", degree: "failure", inDreamscape: true }),
      M.bastionApplies({ type: "save", subject: "will", degree: "partial", inDreamscape: false }),
      M.bastionApplies({ type: "save", subject: "will", degree: "partial", inDreamscape: true, label: "Wake Yourself — Will Save (Binding)" }),
      M.bastionApplies({ type: "save", subject: "will", degree: "partial", inDreamscape: true, label: "Nightmare Backlash — Will Save" }),
      M.bastionApplies({ type: "save", subject: "fortitude", degree: "partial", inDreamscape: true })], [true, false, false, false, false, false]);
  equal("P3 the Brooch: a Fumble on a Mental or Concentrate skill check under Mental Static",
    [M.broochApplies({ type: "skill", degree: "fumble", traits: "Mental", underMentalStatic: true }), M.broochApplies({ type: "skill", degree: "blunder", traits: "Concentrate, Manipulate", underMentalStatic: true }),
      M.broochApplies({ type: "skill", degree: "failure", traits: "Mental", underMentalStatic: true }), M.broochApplies({ type: "skill", degree: "fumble", traits: "Mental", underMentalStatic: false }),
      M.broochApplies({ type: "cast", degree: "fumble", traits: "Mental", underMentalStatic: true })], [true, true, false, false, false]);
  equal("P4 the Petal keeps the better degree", [M.betterDegree("failure", "success"), M.betterDegree("partial", "fumble"), M.betterDegree("fumble", "blunder")], ["success", "partial", "fumble"]);
  equal("P5 the first each round", [M.freshThisRound("c:1", "c:2"), M.freshThisRound("c:2", "c:2"), M.freshThisRound(undefined, "")], [true, false, false]);
}

/* W — the wiring */
{
  const R = read("module/registration.mjs");
  ok("W1 the runes and the use buttons are registered", /api\.registerRunes\(RUNES_B11\.map\(runeRegistration\), moduleId\);/.test(R) && R.includes("api.registerItemAutomation(`dsB11:${key}`, {") && R.includes("use: (actor, item) => useB11(key, actor, item) }, moduleId);"));
  ok("W2 the rider, the secondary offer, the critical's reaction and the check reactions", ["registerStrikeRider?.(\"ds-block11\"", "registerStrikeSecondaryOffer?.(\"ds-block11\"", "registerCriticalReaction?.(\"ds-echo-sunder\"", "B11_CHECK_REACTIONS", "B11_REACTION_STEPS"].every((t) => R.includes(t)));
  ok("W3 the Reflected Gear refusal is given the item", /registerItemUseRefusal\?\.\("ds-dream-form", \(actor, item\) => dreamItemRefusal\(actor, item\), moduleId\);/.test(R));
  const D = read("module/dreamscape-workflow.mjs");
  ok("W4 an item that permits Reflected Gear is not refused", /if \(item\?\.flags\?\.\[MODULE_ID\]\?\.reflectedGear === true\) return "";/.test(D));
  ok("W5 Anchorstitch on the Projection save", /const anchor = await projectionModifiersB11\(actor\);/.test(D) && /\.\.\.\(projectionMods \? \{ modifiers: projectionMods \} : \{\}\)/.test(D));
  ok("W6 the Bracelet and the Potion reduce the Backlash's damage before it is applied", /const reduced = await backlashDamageB11\(actor, roll\.total\);/.test(D) && /if \(reduced\.amount > 0\) await helpers\(\)\.applyTypedDamage\(actor, \{ amount: reduced\.amount,/.test(D));
  ok("W7 the Petal on a failed Backlash save, the better result standing", /if \(failed\(degree\)\) \{\s*const petal = await petalOfferB11\(actor\);/.test(D) && /degree = bookDegree\(petal\.better\(degree, bookDegree\(again\?\.outcome\?\.degree\)\)\);/.test(D));
  ok("W8 the Crown allows a Fundamental change without Authority, and no Authority bonus", /const fundamental = authority \|\| opts\.fundamentalLaw === true;/.test(D) && /shapeRefusal\(profile, form\.scale, \{ authority: fundamental, lucid: state\.lucid \}\)/.test(D) && /const authorityBonus = authority && !eclipse\.noAuthorityBonus;/.test(D));
  ok("W9 the Archivist's Last Word resists a Fundamental change without Authority, and spends its hour", /SCALES\[form\.scale\]\?\.authorityOnly \? await archivistResistB11\(other\) : null;/.test(D) && /if \(archivist\) await archivist\.spend\(\);/.test(D));
  ok("W10 Echo Dampening's points join the Censer's, read off the rune switched on", /const echo = echoDampeningIgnoresB11\(ctx\.actor\);/.test(read("module/shadows-workflow.mjs")) && /let ignores = censerIgnores\(ctx\.actor\?\.effects\) \+ echo;/.test(read("module/shadows-workflow.mjs"))
    && /itemsOf\(actor\)\.some\(\(i\) => i\.flags\?\.\[SYSTEM_ID\]\?\.runeState\?\.dsEchoDampening === true\) \? ECHO_DAMPENING_IGNORES : 0/.test(read("module/block11-workflow.mjs")));
  const WF = read("module/block11-workflow.mjs");
  ok("W11 every frequency is the core's world clock, spent on the item", /h\(\)\.runeFrequencyAllows\(await h\(\)\.runeMarkersOf\(item\), key, frequency, worldTime\(\)\)/.test(WF) && /h\(\)\.runeUseUpdates\(await h\(\)\.runeMarkersOf\(item\), key, frequency, worldTime\(\)\)/.test(WF));
  ok("W12 Q4: Bastion is asked on a Partial, is offered, uses the Reaction, and makes the Partial a Success", /"ds-bastion": \{\s*\/\/[^\n]*\n\s*partial: true,/.test(WF) && /step: "ds-b11-reaction"/.test(WF) && /return \{ degree: "success", label: "Bastion of the Waking Self"/.test(WF));
  ok("W13 the Brooch's reroll stands", /return \{ reroll: true, label: BROOCH\.name/.test(WF));
  ok("W14 Hollow Resonance is a basic Will against level 8's DC; Severing level 17; Stilling Note level 6 Fortitude; Echo-Sunder level 10",
    /subject: "will", label: "Hollow Resonance — Will Save \(basic\)", dc: levelDC\(8\)/.test(WF) && /const dealt = Math\.floor\(rolled \* bs\.damageMultiplier\);/.test(WF) && !/basicSaveHit\(/.test(WF)
    && /subject: "will", label: "Severing the Echo — Will Save", dc: levelDC\(17\)/.test(WF) && /subject: "fortitude", label: "Stilling Note — Fortitude Save", dc: levelDC\(6\)/.test(WF) && /label: "Echo-Sunder — Will Save", dc: levelDC\(10\)/.test(WF));
  ok("W15 Shadow Reckoning ignores 5 DR; False Edge and Huntsman's Moon +2 base damage", /ignoreDR: 5/.test(WF) && /label: "False Edge", baseDamage: 2/.test(WF) && /label: "Huntsman's Moon", baseDamage: 2/.test(WF));
  ok("W17 the Potion's 8 hours are marked when it is drunk, and read by the Backlash", /if \(!actor\?\.isOwner \|\| spell\?\.name !== SECOND_BREATH\.name\) return;/.test(WF) && /spellEffectEnd: worldTime\(\) \+ SECOND_BREATH\.seconds/.test(WF) && M.SECOND_BREATH.seconds === 28800
    && /Hooks\.on\("trgPrimeSpellSettled", \(ctx\) => \{ onSpellSettledB11\(ctx\)/.test(read("scripts/dreams-and-shadows.mjs")));
  ok("W16 the Feint and the Parry are heard", /Hooks\.on\("trgPrimeActionResolved", \(ctx\) => \{ onActionResolvedB11\(ctx\)/.test(read("scripts/dreams-and-shadows.mjs")));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.15.0 on core 3.721.64, in both places (1.0.0-rc.1 too)", [["0.15.0", "3.721.64"], ["1.0.0-rc.1", "3.721.65"], ["1.0.0", "3.721.65"], ["1.0.1", "3.721.65"], ["1.0.3", "3.721.109"], ["1.0.10", "3.721.109"]].some(([v, c]) => m.version === v && m.relationships.systems[0].compatibility.minimum === c && read("scripts/dreams-and-shadows.mjs").includes(`REQUIRED_SYSTEM = "${c}"`)) && JSON.parse(read("package.json")).version === m.version && m.download.includes(`/v${m.version}/`));
  equal("M2 the four new packs federate with the core's, and sit in the module's folder", ["ds-runes", "ds-specific-items", "ds-wondrous", "ds-consumables"].map((n) => [n, m.packs.find((p) => p.name === n)?.flags?.["trg-prime"]?.extends, m.packFolders[0].packs.includes(n)]),
    [["ds-runes", "runes", true], ["ds-specific-items", "specific-items", true], ["ds-wondrous", "wondrous", true], ["ds-consumables", "consumables", true]]);
  ok("M3 the rulings are on record", ["Core seam 3.721.64", "Use places a timed tick", "Button + card, move by hand", "Offered on the save"].every((t) => read("docs/blocks/BLOCK11_AUDIT.md").includes(t)));
  ok("M4 the release notes and the changelog", /Block 11/.test(read("docs/releases/0.15.0.md")) && /## 0\.15\.0/.test(read("CHANGELOG.md")));
}

if (failures.length) {
  console.log(`verify-block11: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block11: ${checks} checks — all green.`);
