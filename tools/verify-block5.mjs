#!/usr/bin/env node
/**
 * verify-block5 — Dreams & Shadows Block 5: the Mindweaver, its Psychic
 * Awakenings, the Psychic Surge and Chapter 8's specialist spells (with the
 * Grimoire's Warp Space).
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped
 * class, abilities and spells to it; drives the pure rules (block5.mjs)
 * against the book's words and Graham's rulings of 13 December 2026 (Q1–Q12);
 * reads the workflow for where the rulings put things; registers the module
 * against a recording API.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const text = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
const SUPPLIED = read("docs/supplied/starting-wealth-2026-12-13.md");
const suppliedWealth = (heading) => Object.fromEntries([...SUPPLIED.split(heading)[1].split(/\n\n/)[0].matchAll(/^\| ([^|]+?) \| (-?\d+) \|$/gm)].map((m) => [m[1], m[2]]));
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b5-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block5.py")
  .replace("os.path.join(HERE, 'book-text-block5.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block5.json")), book);
equal("T2 twenty-five specialist spells, twenty surge rows, twenty Undying rows", [Object.keys(book.specialist.spells).length, book.surge.length, book.undyingTable.length], [25, 20, 20]);
equal("T3 the five Awakenings, in order", Object.keys(book.awakenings), ["Illuminated", "Outlander", "Sensitive", "Undying", "Wilder"]);
const { BLOCK5_TEXT_SOURCE } = await imp("tools/content/build-block5-text.mjs");
equal("T4 module/block5-text.mjs is the generated text", read("module/block5-text.mjs"), BLOCK5_TEXT_SOURCE);
const { SURGE_TEXT } = await imp("module/block5-text.mjs");
equal("T5 the surge rows are the book's", Object.entries(SURGE_TEXT).map(([n, t]) => [Number(n), t]), book.surge.map(([n, t]) => [n, String(t).trim()]));

/* C — the class */
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
const mw = docs("ds-classes").find((d) => d.name === "Mindweaver");
ok("C1 the Mindweaver is in ds-classes", Boolean(mw));
const DS = read("tools/inventory/ds.txt");
equal("C2 class skills as printed (a comma list)", mw.system.classSkills, "Culture, Deception, Diplomacy, Intimidate, Linguistics, Mental Focus, Meditation, Occultism, Power Manipulation");
ok("C2b the printed line", DS.includes("Culture, Deception, Diplomacy, Intimidate, Linguistics, Mental Focus, Meditation, Occultism and Power Manipulation."));
equal("C3 HP 6, skill points 4, Charisma, instinctive, two cantrips", [mw.system.hitPoints, mw.system.skillPoints, mw.system.magicalAbility, mw.system.cantripsKnown], [6, 4, "charisma", 2]);
const tableRows = book.Mindweaver.table.map((r, i) => [i + 1, ...r.map((c) => Number(String(c).replace(/[^\d]/g, "")))]);
equal("C4 the class table is the book's (V1.4: no bonus feats column)", mw.system.progression.map((r) => [r.level, r.bab, r.bdb, r.fortitude, r.reflex, r.will, r.casterLevel, r.pp, r.bsb]), tableRows);
equal("C4b a bonus feat at 5th, 10th, 15th and 20th (Graham, 28 December 2026)", mw.system.progression.map((r) => r.bonusFeats), [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4]);
ok("C4c the class says so, in its text and beside its feats", /5th level and every 5 levels thereafter/.test(mw.flags["trg-prime"].bonusFeatsNote) && mw.system.description.includes(mw.flags["trg-prime"].bonusFeatsNote) && /BONUS FEATS/.test(mw.system.description));
ok("C4d Undying's table leaves the bonus feats alone", docs("ds-abilities").find((d) => d.name === "Undying Training").flags["trg-prime"].progressionOverride.rows.every((r) => !("bonusFeats" in r)));
equal("C5 the supplied class wealth", String(mw.system.wealth), suppliedWealth("CLASS WEALTH").Mindweaver);
equal("C6 the repertoire schedule: one a level from 2nd, a swap every two from 3rd", mw.flags["trg-prime"].repertoire, { pickStep: 1, pickFrom: 2, swapStep: 2, swapFrom: 3 });
equal("C7 Charisma minimum +2", mw.flags["trg-prime"].minimumAbilities, { charisma: 2 });

/* A — the abilities */
const abilities = Object.fromEntries(docs("ds-abilities").filter((d) => d.system.sourceClass === "Mindweaver").map((d) => [d.name, d]));
equal("A1 sixteen Mindweaver abilities", Object.keys(abilities).sort(), ["Aberrant Shape", "Aura Vision", "Chaotic Thoughts", "Focused Recovery", "Illuminated", "Outlander", "Psychic Awakening", "Sensitive", "Silent Caster", "Third Eye", "Uncontrolled Repertoire", "Undying", "Undying Training", "Wild Psion", "Wild Specialist", "Wilder"]);
equal("A2 Psychic Awakening chooses one of the five", abilities["Psychic Awakening"].flags["trg-prime"].abilityChoices, ["Illuminated", "Outlander", "Sensitive", "Undying", "Wilder"]);
const skillOf = { Illuminated: ["Perception"], Outlander: ["Planes"], Sensitive: ["Sense Motive"], Undying: ["Acrobatics", "Athletics"], Wilder: ["Survival"] };
equal("A3 each Awakening's bonus class skill (Undying both, reading 3)", Object.fromEntries(Object.keys(skillOf).map((n) => [n, abilities[n].flags["trg-prime"].classSkills])), skillOf);
for (const n of ["Illuminated", "Outlander", "Sensitive", "Undying"]) {
  const a = book.awakenings[n];
  const want = [`1: ${a.specialistSpell.replace(/\s*\(PP \d+\)$/, "")}`, ...a.bonusSpells.flatMap(([l, names]) => names.map((x) => `${l}: ${x.replace(/\s*\(\d+\)$/, "")}`))];
  const got = String(abilities[n].system.grantedSpells).split(/,\s*/).map((s) => s.replace(/\s+/g, " ").trim());
  // Observe the Weave is Eldritch Arts' (noted, not granted, when that module is absent — the core skips a name it cannot find).
  equal(`A4 ${n}: the specialist spell at 1st and the bonus spells by level`, got, want.map((s) => s.replace(/Self-Healing/, "Self Healing")));
}
equal("A5 the Wilder grants no fixed spells (Uncontrolled Repertoire)", abilities.Wilder.system.grantedSpells ?? "", "");
equal("A6 each Awakening's unique ability", Object.fromEntries(["Illuminated", "Outlander", "Sensitive", "Undying", "Wilder"].map((n) => [n, abilities[n].system.grantedAbilities])),
  { Illuminated: "Third Eye", Outlander: "Aberrant Shape", Sensitive: "Aura Vision", Undying: "Undying Training", Wilder: "Chaotic Thoughts, Wild Psion, Wild Specialist, Uncontrolled Repertoire" });
const third = abilities["Third Eye"];
ok("A7 Third Eye: +1 class Perception and a switchable cannot-be-flanked (Q4)", third.effects.some((e) => e.changes.some((c) => c.key === "system.skills.perception.class" && c.value === "1"))
  && third.effects.some((e) => e.flags?.["trg-prime"]?.thirdEye && e.flags["trg-prime"].creatureAbility?.derives?.cannotBeFlanked === true && e.changes.length === 0));
ok("A8 Aura Vision: Detect Aura innate (Focus), Emotional Sense", abilities["Aura Vision"].flags["trg-prime"].grantInnate === true && /Detect Aura/.test(abilities["Aura Vision"].system.grantedSpells) && /Emotional Sense/.test(abilities["Aura Vision"].system.grantedAbilities));
const ut = abilities["Undying Training"].flags["trg-prime"];
equal("A9 Undying Training: martial weapons (D10)", ut.proficiencyGrant.weaponCategories, ["Martial"]);
equal("A10 the Undying table: BAB, BDB, PP and BSB as the Appendix (Caster Level untouched, Q1)", ut.progressionOverride.rows.map((r) => [r.level, r.bab, r.bdb, r.pp, r.bsb]),
  book.undyingTable.map((r, i) => [i + 1, r[0], r[1], r[6], r[7]]));
ok("A10b the override names no Caster Level column", ut.progressionOverride.rows.every((r) => !("casterLevel" in r)));
equal("A11 Undying's paid Charisma tick boxes (Q3, D9)", ut.conditionals.map((c) => [c.valueFrom, c.cost?.pp, c.auto, c.when.subjects]),
  [["charisma-strength", 1, false, ["athletics"]], ["charisma-dexterity", 1, false, ["acrobatics", "climbing", "stealth", "thievery"]]]);
equal("A12 Chaotic Thoughts: Advantage on saves against Mental effects", abilities["Chaotic Thoughts"].flags["trg-prime"].conditionals.map((c) => [c.kind, c.auto, c.when]), [["advantage", true, { checkTypes: ["save"], traits: ["mental"] }]]);
ok("A13 Silent Caster for Ethereal spells (Mind component)", JSON.stringify(abilities["Silent Caster"].flags["trg-prime"].mindComponent?.traditions) === "[\"ethereal\"]");
ok("A14 Focused Recovery: one Focus use a day", Number(abilities["Focused Recovery"].system.usesPerDay ?? 0) === 1 || /1/.test(String(abilities["Focused Recovery"].system.usesPerDay)));

/* S — the spells */
// RE-SCOPED AT 0.12.0: Block 9's Grimoire spells share the pack; Block 5's are the specialist spells and Warp Space.
const spells = Object.fromEntries(docs("ds-spells").filter((d) => !d.flags?.["trg-prime"]?.block9).map((d) => [d.name, d]));
const S = (n) => spells[n];
equal("S1 twenty-six spells: the twenty-five and Warp Space", Object.keys(spells).length, 26);
ok("S1b every specialist spell is in the pack", Object.keys(book.specialist.spells).every((n) => spells[n]) && Boolean(spells["Warp Space"]));
equal("S2 PP as printed", Object.fromEntries(Object.keys(spells).map((n) => [n, S(n).system.ppCost])), Object.fromEntries(Object.keys(spells).map((n) => [n, n === "Warp Space" ? book.warpSpace.pp : book.specialist.spells[n].pp])));
const quick = /\*\*MINDWEAVER\*\*\n([^\n]+)\n\*\*NIGHTBLADE\*\*\n([^\n]+)\n\*\*RACIAL\*\*\n([^\n]+)/.exec(DS);
const quickPP = Object.fromEntries([quick[1], quick[2], quick[3]].join("; ").split(/;\s*/).map((e) => /^(.+?) \((\d+)\)\.?$/.exec(e.trim())).filter(Boolean).map((m) => [m[1].replace(/ Of /g, " of "), Number(m[2])]));
equal("S2b the PP agrees with the book's quick reference", Object.fromEntries(Object.keys(quickPP).map((n) => [n, S(n)?.system.ppCost])), quickPP);
ok("S3 every specialist spell is marked specialist; Warp Space is not", Object.keys(book.specialist.spells).every((n) => S(n).system.specialist === true) && S("Warp Space").system.specialist === false && S("Warp Space").system.tradition === "ethereal");
const { AWAKENING_SPELLS, NIGHTBLADE_PP1, AWAKENING_NAMES } = await imp("module/block5.mjs");
const awakeningOfLine = (n) => AWAKENING_NAMES.find((a) => book.specialist.spells[n].traitsLine.split(/\s+/).includes(a.toUpperCase())) ?? "";
equal("S4 the Awakening spells (Q9): flagged, untagged, and the module's table agrees", Object.fromEntries(Object.keys(book.specialist.spells).filter(awakeningOfLine).map((n) => [n, [S(n).flags["trg-prime"].awakening, S(n).system.specialistClass, AWAKENING_SPELLS[n]]])),
  Object.fromEntries(Object.keys(book.specialist.spells).filter(awakeningOfLine).map((n) => [n, [awakeningOfLine(n), "", awakeningOfLine(n)]])));
equal("S4b the module's table names every Awakening spell and no other", Object.keys(AWAKENING_SPELLS).sort(), Object.keys(book.specialist.spells).filter(awakeningOfLine).sort());
const classOfLine = (n) => book.specialist.spells[n].traitsLine.split(/\s+/).filter((w) => ["MINDWEAVER", "NIGHTBLADE", "HEALER"].includes(w)).map((w) => w[0] + w.slice(1).toLowerCase());
equal("S5 class tags from the trait line (Awakening spells excepted)", Object.fromEntries(Object.keys(book.specialist.spells).filter((n) => !awakeningOfLine(n) && n !== "Malicious Shadow").map((n) => [n, S(n).system.specialistClass])),
  Object.fromEntries(Object.keys(book.specialist.spells).filter((n) => !awakeningOfLine(n) && n !== "Malicious Shadow").map((n) => [n, classOfLine(n).join(", ")])));
equal("S5b Transfer is the Healer's and the Mindweaver's; Echo of Lynxara is racial", [S("Transfer").system.specialistClass, S("Echo of Lynxara").system.specialistClass, S("Echo of Lynxara").flags["trg-prime"].racialSpecialist], ["Healer, Mindweaver", "", "Felinaris"]);
equal("S6 the Nightblade's PP 1 pick: the four printed at PP 1", [...NIGHTBLADE_PP1].sort(), Object.values(spells).filter((s) => s.system.specialistClass.split(", ").includes("Nightblade") && s.system.ppCost === 1).map((s) => s.name).sort());
ok("S6b Slither is PP 3, so not in the pick", S("Slither").system.ppCost === 3 && !NIGHTBLADE_PP1.includes("Slither"));
equal("S7 Malicious Shadow points at Eldritch Arts' spell, Hex removed, Nightblade (Q11)", S("Malicious Shadow").flags["trg-prime"].externalSpell, { module: "trg-eldritch-arts", name: "Malicious Shadow", removeTraits: ["Hex"], specialistClass: "Nightblade" });
ok("S7b the book says so", DS.includes("Use the Malicious Shadow hex published in Eldritch Arts, including its warping options. For a Nightblade it is a Specialist Spell rather than a hex; remove the Hex trait."));
const eff = (n, kind) => S(n).system.effects.filter((e) => e.kind === kind);
equal("S8 Body and Mind: one ability chosen at the cast (D12), +1 status", [eff("Body", "bonus")[0].chooseFrom, eff("Mind", "bonus")[0].chooseFrom, eff("Body", "bonus")[0].value, eff("Body", "bonus")[0].bonusType], ["physical", "mental", 1, "status"]);
equal("S8b their warps: touch, 1 minute, +1 (max 5), 30 feet, one more ability, 1 hour, emanation", S("Body").system.warps.map((w) => [w.ppCost, Object.keys(w.mods).sort().join("+")]),
  [[2, "rangeOverride+retargetSelfRows"], [2, "durationText"], [4, "bonusMax+bonusValue"], [4, "rangeOverride+retargetSelfRows"], [2, "choiceExtra"], [6, "durationText"], [8, "areaOverride+retargetSelfRows"]]);
equal("S9 Cerebral Blast: 5d10 mental, basic Will; pushed 10/20 and Prone on a failure", [S("Cerebral Blast").system.defence, S("Cerebral Blast").system.damage.formula, S("Cerebral Blast").system.damage.type, eff("Cerebral Blast", "forcedMove").map((e) => [e.feet, e.onSave]), eff("Cerebral Blast", "condition").map((e) => [e.condition, e.onSave])],
  ["Basic Will", "5d10", "mental", [[10, ["failure"]], [20, ["fumble"]]], [["prone", ["failure", "fumble"]]]]);
equal("S10 Enfeeble: Partial Minor, Failure Serious, Fumble Deadly Essence", eff("Enfeeble", "criticalInjury").map((e) => [e.onSave[0], e.severity, e.damageType]), [["partial", "minor", "essence"], ["failure", "serious", "essence"], ["fumble", "deadly", "essence"]]);
equal("S11 Psychic Crush: the Will ladder and its criticals, sustained", [eff("Psychic Crush", "saveLadder")[0].ladder, eff("Psychic Crush", "saveLadder")[0].criticalOn, S("Psychic Crush").system.sustained],
  [{ critical: "", success: "2d10", partial: "3d10", failure: "4d10", fumble: "5d10" }, { partial: "minor", failure: "serious", fumble: "serious" }, true]);
equal("S12 Mental Thrust: a 1 AP attack, 2d10 mental", [S("Mental Thrust").system.category, S("Mental Thrust").system.castAP, S("Mental Thrust").system.damage.formula, S("Mental Thrust").system.damage.type], ["attack", 1, "2d10", "mental"]);
equal("S13 Precognition: Charisma × 5 to Initiative (D13)", eff("Precognition", "bonus")[0].valueFrom, { ability: "charisma", times: 5 });
equal("S14 Durability: Base Natural DR 1, +1 a warp", [eff("Durability", "bonus")[0].slot, eff("Durability", "bonus")[0].value, S("Durability").system.warps[1].mods], ["naturalArmourBase", 1, { bonusValue: 1 }]);
equal("S15 Celerity: +10 feet, warped to +40", [eff("Celerity", "bonus")[0].slot, eff("Celerity", "bonus")[0].value, S("Celerity").system.warps[0].mods], ["speed", 10, { bonusValue: 10, bonusMax: 40 }]);
equal("S16 Warp Space: cold at the start of a turn (basic Fortitude), acid at the end (basic Reflex)", eff("Warp Space", "hazard").map((e) => [e.damage, e.damageType, e.save, e.on]), [["2d6", "cold", "fortitude", "startOfTurn"], ["2d6", "acid", "reflex", "endOfTurn"]]);
equal("S17 the summons name their creatures; the warps name the Greater and Major Shadow (Q12)", [S("Conjure Shadow").flags["trg-prime"].summon, S("Echo of Lynxara").flags["trg-prime"].summon, S("Conjure Shadow").system.warps.map((w) => w.mods.conjuredLabel ?? "")], [{ creature: "Shadow" }, { creature: "Lynxara" }, ["", "Greater Shadow", "Major Shadow"]]);
equal("S17b Transfer's warp adds 5", S("Transfer").system.warps[0].mods, { healBonus: 5 });
ok("S17c the workflow reads the warped creature and Transfer's bonus", /ctx\.warpMods\?\.conjuredLabel/.test(read("module/block5-workflow.mjs")) && /ctx\.warpMods\?\.healBonus/.test(read("module/block5-workflow.mjs")));
ok("S17d Focused Recovery reads the PP cast at and the PP paid", /totalPP: ctx\.castPP \?\? ctx\.ppSpent/.test(read("module/block5-workflow.mjs")) && /pp: Number\(ctx\.ppSpent \?\? ctx\.castPP \?\? 0\)/.test(read("module/block5-workflow.mjs")));
equal("S18 Echo of Lynxara's \"mind, somatic\" is somatic only", S("Echo of Lynxara").system.components, { somatic: true, verbal: false, material: false, focus: false });
ok("S18b printed so", book.specialist.spells["Echo of Lynxara"].lines.some((l) => /\(mind, somatic\)/.test(l)));
const warpCount = (lines) => { const at = lines.indexOf("WARPING OPTIONS"); return at < 0 ? 0 : lines.slice(at + 1).filter((l) => /^\*\*\+?(PP )?\d+/.test(l)).length; };
equal("S19 every printed warping option is on its spell", Object.fromEntries(Object.keys(spells).filter((n) => n !== "Malicious Shadow").map((n) => [n, S(n).system.warps.length])),
  Object.fromEntries(Object.keys(spells).filter((n) => n !== "Malicious Shadow").map((n) => [n, warpCount(n === "Warp Space" ? book.warpSpace.lines : book.specialist.spells[n].lines)])));
ok("S20 every description is the book's text", Object.keys(spells).every((n) => {
  const lines = n === "Warp Space" ? book.warpSpace.lines : book.specialist.spells[n].lines;
  const body = lines.find((l) => !/^\*\*/.test(l) && l !== "WARPING OPTIONS" && l.length > 40);
  return !body || text(S(n).system.description).includes(text(body.replace(/\*\*/g, "")).slice(0, 60));
}));

/* P — the pure rules */
const R = await imp("module/block5.mjs");
equal("P1 a Mindweaver spell: the class, and not an item, innate, ritual or stored release (Q6)", [R.mindweaverCast({ hasMindweaver: true }), R.mindweaverCast({ hasMindweaver: true, innate: true }), R.mindweaverCast({ hasMindweaver: true, itemCast: true }), R.mindweaverCast({ hasMindweaver: false }), R.mindweaverCast({ hasMindweaver: true, stored: true })], [true, false, false, false, false]);
equal("P2 Wild Psion: Chaos only, PP 2 or more after warps, a Mindweaver spell", [
  R.wildPsionReplaces({ hasWildPsion: true, trigger: "chaos", pp: 2, mindweaver: true }), R.wildPsionReplaces({ hasWildPsion: true, trigger: "chaos", pp: 1, mindweaver: true }),
  R.wildPsionReplaces({ hasWildPsion: true, trigger: "", pp: 4, mindweaver: true }), R.wildPsionReplaces({ hasWildPsion: true, trigger: "chaos", pp: 4, mindweaver: false }),
  R.wildPsionReplaces({ hasWildPsion: false, trigger: "chaos", pp: 4, mindweaver: true })], [true, false, false, false, false]);
equal("P3 the surge: one row; 20 rolls twice; a further 20 is one Resonance event", [R.surgeRows(7), R.surgeRows(20, [3, 9]), R.surgeRows(20, [20, 5]), R.surgeRows(0)],
  [{ rows: [7], resonance: false }, { rows: [3, 9], resonance: false }, { rows: [5], resonance: true }, { rows: [], resonance: false }]);
equal("P4 row 1's repeat ignores 1s", [R.repeatSurgeRow(1), R.repeatSurgeRow(14)], [null, 14]);
equal("P5 every row 1–19 is handled; 5, 6 and 12 are cards (Q6)", [Object.keys(R.SURGE_HANDLING).length, R.SURGE_HANDLING[5], R.SURGE_HANDLING[6], R.SURGE_HANDLING[12]], [19, "card", "card", "card"]);
equal("P6 row 9: even regains (to the maximum), odd loses (to 0)", [R.ppSwing(4, 3, 20), R.ppSwing(7, 3, 20), R.ppSwing(10, 15, 20)], [7, 0, 20]);
equal("P7 row 10: even heals, odd hurts", [R.hpSwing(12), R.hpSwing(5)], [{ heal: 12, damage: 0 }, { heal: 0, damage: 5 }]);
equal("P8 row 2: Self Healing's dice at the spell's PP", [R.selfHealingDice(1), R.selfHealingDice(2), R.selfHealingDice(5), R.selfHealingDice(8)], [0, 2, 3, 5]);
equal("P9 rows 18/19: +1d4 / −1d4 to a minimum of 0", [R.surgeCostDelta("costUp", 3), R.surgeCostDelta("costDown", 2), R.surgeCostDelta("x", 2)], [{ ppDelta: 3, floor: 0 }, { ppDelta: -2, floor: 0 }, null]);
equal("P10 the random tradition", [1, 10, 11, 16, 17, 19, 20, 21].map(R.traditionForRoll), ["ethereal", "ethereal", "arcane", "arcane", "verdant", "verdant", "divinity", null]);
equal("P10b as printed", book.awakenings.Wilder.randomTradition, [["1-10", "Ethereal"], ["11-16", "Arcane"], ["17-19", "Verdant"], ["20", "Divinity"]]);
equal("P11 Uncontrolled Repertoire's schedule is the book's", R.UNCONTROLLED_SCHEDULE.map(([l, pps]) => [l, pps]), book.awakenings.Wilder.bonusSpells.map(([l, xs]) => [l, xs.map((x) => Number(x.replace(/\D/g, "")))]));
equal("P11b what is owed", [R.uncontrolledOutstanding(1, []), R.uncontrolledOutstanding(3, [0, 2]), R.uncontrolledOutstanding(4, [2])], [[{ level: 1, pp: 0 }, { level: 1, pp: 2 }], [{ level: 3, pp: 4 }], [{ level: 1, pp: 0 }, { level: 3, pp: 4 }]]);
const idx = [{ name: "A", pp: 4, traditions: ["arcane"], source: "core" }, { name: "B", pp: 4, traditions: ["arcane", "ethereal"], source: "core" }, { name: "C", pp: 4, traditions: ["arcane"], source: "ea" }, { name: "D", pp: 4, traditions: ["arcane"], specialist: true, source: "core" }, { name: "E", pp: 2, traditions: ["arcane"], source: "core" }];
equal("P12 the draw: core, the tradition, exact PP, not specialist, not known (Q7)", R.uncontrolledCandidates(idx, { tradition: "arcane", pp: 4, known: ["a"] }).map((s) => s.name), ["B"]);
equal("P13 Wild Specialist: the core's PP 1 specialist spells (Q8)", R.wildSpecialistPool([{ name: "X", pp: 1, specialist: true, source: "core" }, { name: "Y", pp: 1, specialist: true, source: "ds" }, { name: "Z", pp: 2, specialist: true, source: "core" }]).map((s) => s.name), ["X"]);
equal("P14 Aberrant Shape: enter at 0, arm once PP return, disarm at 0 again (Q5)", [
  R.aberrantShapeChange({ hasAbility: true, ppBefore: 2, ppAfter: 0 }), R.aberrantShapeChange({ hasAbility: true, inShape: true, ppBefore: 0, ppAfter: 1 }),
  R.aberrantShapeChange({ hasAbility: true, inShape: true, armed: true, ppBefore: 1, ppAfter: 0 }), R.aberrantShapeChange({ hasAbility: true, inShape: true, armed: true, ppBefore: 1, ppAfter: 3 }),
  R.aberrantShapeChange({ hasAbility: false, ppBefore: 2, ppAfter: 0 }), R.aberrantShapeChange({ hasAbility: true, ppBefore: 0, ppAfter: 0 })], ["enter", "arm", "disarm", null, null, null]);
equal("P15 the shape refuses non-innate casting only", [R.aberrantRefusal({ inShape: true }) !== null, R.aberrantRefusal({ inShape: true, innate: true }), R.aberrantRefusal({ inShape: false })], [true, null, null]);
equal("P16 Third Eye: off while Unconscious or Stunned (Q4)", [R.thirdEyeWorks([]), R.thirdEyeWorks(["stunned"]), R.thirdEyeWorks(["unconscious"]), R.thirdEyeWorks(["prone"])], [true, false, false, true]);
const ct = (o) => R.chaoticThoughtsOffered({ hasAbility: true, type: "save", degree: "critical", traits: ["mental"], sourceIsOther: true, pp: 1, ...o });
equal("P17 Chaotic Thoughts: a Critical or Heroic Mental save against another's effect, 1 PP, once a round", [ct({}), ct({ degree: "heroic" }), ct({ degree: "success" }), ct({ traits: ["fear"] }), ct({ sourceIsOther: false }), ct({ usedThisRound: true }), ct({ pp: 0 }), ct({ reactionFree: false })],
  [true, true, false, false, false, false, false, false]);
equal("P18 Awakening spells open to their Awakening (Q9)", [R.awakeningOpens("Sensitive", ["Sensitive"]), R.awakeningOpens("Sensitive", ["Undying"]), R.awakeningOpens("", ["Sensitive"])], [true, false, false]);
const rec = { pp: 3, round: 4, turnIndex: 2, time: 100 };
equal("P19 Focused Recovery's window (reading 6)", [
  R.focusedRecoveryQualifies(rec, { inCombat: true, round: 4, myTurnIndex: 2 }), R.focusedRecoveryQualifies(rec, { inCombat: true, round: 5, myTurnIndex: 2 }),
  R.focusedRecoveryQualifies(rec, { inCombat: true, round: 5, myTurnIndex: 3 }), R.focusedRecoveryQualifies(rec, { inCombat: true, round: 6, myTurnIndex: 0 }),
  R.focusedRecoveryQualifies({ ...rec, round: null }, { time: 150 }), R.focusedRecoveryQualifies({ ...rec, round: null }, { time: 170 }), R.focusedRecoveryQualifies({ ...rec, pp: 1 }, { inCombat: true, round: 4 })],
  [true, true, false, false, true, false, false]);
equal("P19b a cast outside combat keeps its minute when a combat has started since (live, 14 Dec)", [R.focusedRecoveryQualifies({ pp: 2, round: null, turnIndex: null, time: 122 }, { inCombat: true, round: 2, time: 130 }), R.focusedRecoveryQualifies({ pp: 2, round: null, turnIndex: null, time: 122 }, { inCombat: true, round: 2, time: 190 })], [true, false]);
equal("P20 Focused Recovery's ladder", ["critical", "heroic", "success", "partial", "failure", "fumble", "blunder"].map((d) => R.focusedRecoveryResult(d, 7)),
  [{ regain: 3, damage: 0 }, { regain: 3, damage: 0 }, { regain: 1, damage: 0 }, { regain: 0, damage: 0 }, { regain: 0, damage: 0 }, { regain: 0, damage: 7 }, { regain: 0, damage: 7 }]);
equal("P21 a qualifying cast: Ethereal, PP 2+, a success", [R.qualifyingEtherealCast({ traditions: ["ethereal"], degree: "success", totalPP: 2 }), R.qualifyingEtherealCast({ traditions: ["arcane"], degree: "success", totalPP: 4 }), R.qualifyingEtherealCast({ traditions: ["ethereal"], degree: "partial", totalPP: 4 }), R.qualifyingEtherealCast({ traditions: ["ethereal"], degree: "critical", totalPP: 1 })], [true, false, false, false]);
equal("P22 Transfer: up to 20 (+5 a warp), no more than the damage", [R.transferAmount({ chosen: 20, damageTaken: 50 }), R.transferAmount({ chosen: 25, warpBonus: 5, damageTaken: 50 }), R.transferAmount({ chosen: 20, damageTaken: 8 }), R.transferAmount({ chosen: 30, damageTaken: 50 })], [20, 25, 8, 20]);
ok("P23 the Focused Recovery text is the book's", ["Regain PP equal to half the PP expended on the qualifying spell, rounded down.", "You take mental damage equal to the PP cost of the qualifying spell.", "You have successfully cast an Ethereal spell costing at least 2 PP since the beginning of your previous turn."].every((t) => DS.includes(t)));

/* W — the workflow, read */
const W = read("module/block5-workflow.mjs");
ok("W1 Wild Psion is a Resonance suppressor that rolls the surge after the card", /export async function wildPsionSuppressor/.test(W) && /Promise\.resolve\(\)\.then\(\(\) => psychicSurge/.test(W));
ok("W2 the Aberrant Shape refuses non-innate casting through the core's refusal", /aberrantRefusal\(\{ inShape: inShape\(ctx\.actor\), innate: Boolean\(ctx\.innate\) \}\)/.test(W));
ok("W3 the shape: +1 status Str/Dex/Con, Base DR 2, two tentacles on Spellcraft", /bonusChange\("system\.combat\.naturalArmourBase", 2, "natural"\)/.test(W) && /attackBase: "spellcraft"/.test(W) && /"Agile, Finesse"/.test(W) && /Aberrant Tentacle \(second\)/.test(W));
ok("W4 Third Eye switches only its awareness effect", /getFlag\?\.\(SYSTEM_ID, "thirdEye"\) && e\.disabled === works/.test(W));
ok("W5 Metamorphosis: Spellcraft to hit, Charisma to damage (D11)", /attackBase: "spellcraft", damageAbility: "charisma"/.test(W));
ok("W6 Wild Specialist replaces yesterday's spell", /wildSpecialist"\)\)\.map\(\(i\) => i\.id\)/.test(W) && /deleteEmbeddedDocuments\("Item", old\)/.test(W));
ok("W7 Uncontrolled Repertoire: the GM grants or draws again", /"ur-grant"/.test(W) && /"ur-draw"/.test(W) && /globalThis\.game\.user\.isGM/.test(W));
ok("W8 granted spells do not count against the repertoire (grantedBy, not repertoirePick)", /grantedBy/.test(W) && !/repertoirePick/.test(W));
ok("W9 Malicious Shadow becomes Eldritch Arts' spell only when that module is active", /game\.modules\.get\(ext\.module\)\?\.active/.test(W));
ok("W13 the tentacles and Metamorphosis' weapon are Unarmed, Brawling: proficient for every character (live, 14 Dec)", (W.match(/category: "Unarmed", group: "Brawling"/g) ?? []).length === 2 && !/category: "Natural"/.test(W));
ok("W14 the Nightblade's pick reads this module's spells pack, PP 1 Nightblade spells only (live, 14 Dec)", /game\.packs\.get\(`\$\{MODULE_ID\}\.ds-spells`\)/.test(W) && /NIGHTBLADE_PP1\.includes\(e\.name\) && !known\.has\(e\.name\)/.test(W) && !/h\(\)\.chooseSpell/.test(W));
ok("W15 row 13 names every skill: class bonuses from different sources stack (Graham, 14 Dec)", /const keys = Object\.keys\(actor\.system\?\.skills \?\? \{\}\);/.test(W) && !/!sk\?\.isClassSkill/.test(W));
ok("W11 row 15 applies Stunned 1 through the core's valued conditions (live, 14 Dec)", /applyConditionTagsTo\(actor, \[\{ key: "stunned", label: "Stunned", value: 1 \}\]\)/.test(W) && !/toggleStatusEffect/.test(W));
equal("W12 Wild Psion's reason has no full stop of its own (the core adds one; live, 14 Dec)", R.WILD_PSION_REASON.endsWith("."), false);
ok("W10 the entry script requires core 3.721.50 (3.721.53 from 0.7.0) and wires the hooks", /REQUIRED_SYSTEM = "3\.721\.(?:5[0-9]|6[0-9]|109)"/.test(read("scripts/dreams-and-shadows.mjs"))
  && ["trgPrimeSpellSettled", "trgPrimeTurnEnded", "updateCombat", "preUpdateActor", "updateActor", "createItem"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}"[^\\n]*B5|Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B5`).test(read("scripts/dreams-and-shadows.mjs"))));

/* G — registration against a recording API */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  const cls = Object.fromEntries(of("registerClass").map((c) => [c[1], c[2]]));
  const pr = cls.Mindweaver.proficiency;
  equal("G1 the Mindweaver: light armour, no shield, simple weapons, wealth 1", [pr.armourCategories, pr.shieldCategories, pr.weaponCategories, String(cls.Mindweaver.wealth)], [["Light"], [], ["Simple"], suppliedWealth("CLASS WEALTH").Mindweaver]);
  ok("G1b as printed", DS.includes("**PROFICIENCIES**\nYou are proficient with light armour. You are proficient with all simple weapons.\n**CLASS SKILLS**\nCulture, Deception"));
  equal("G2 Undying Training's +2 HP a level", of("registerPPGrant").filter((c) => c[1] === "Undying Training").map((c) => [c[2].perLevel, c[2].stat]), [[2, "hp"]]);
  equal("G3 Focused Recovery's action: Mental Focus, 1 AP, own Level DC, owners only", of("registerSkillActions").map((c) => c[1]).flat().filter((a) => a.key === "dsFocusedRecovery").map((a) => [a.skills, a.apCost, a.against, a.requiresFeat]), [[["mentalFocus"], "1", "selfLevelDC", "Focused Recovery"]]);
  // re-scoped at 0.10.0: Block 7c's Specialist Curiosity registers its own access beside Awakening's.
  equal("G4 the registers", ["registerSpecialistAccess", "registerResonanceSuppressor", "registerCastCostModifier", "registerCastRefusal"].map((n) => of(n).map((c) => c[1]).filter((k) => k !== "ds-specialist-curiosity")),
    [["ds-awakening-spells"], ["ds-wild-psion"], ["ds-psychic-surge"], ["ds-aberrant-shape"]]);
  ok("G5 Chaotic Thoughts is a check reaction (after)", of("registerCheckReaction").some((c) => c[1] === "ds-chaotic-thoughts" && typeof c[2].after === "function"));
  ok("G6b the Nightblade's Specialist Spells declares its class (core D15; the Warmage has the same name; live, 14 Dec)", of("registerFeatAutomation").some((c) => c[1] === "specialist spells" && c[2].sourceClass === "Nightblade"));
  ok("G6 the Use buttons", ["specialist spells", "uncontrolled repertoire", "aberrant shape"].every((n) => of("registerFeatAutomation").some((c) => c[1] === n && typeof c[2].use === "function")));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  // 0.6.1 (the compendium folder, 14 Dec 2026) needs nothing newer from the core.
  // 0.7.0 (Block 6) needs core 3.721.53.
  { const v = m.version; const min = m.relationships.systems[0].compatibility.minimum; ok("M1 0.6.0 or 0.6.1 on core 3.721.50 (0.7.0: 3.721.53), in both places", ((["0.6.0", "0.6.1"].includes(v) && min === "3.721.50") || (v === "0.7.0" && min === "3.721.53") || (v === "0.8.0" && min === "3.721.54") || (v === "0.8.1" && min === "3.721.56") || (["0.9.0", "0.9.1"].includes(v) && min === "3.721.57") || (v === "0.10.0" && min === "3.721.58") || (["0.11.0", "0.11.1", "0.12.0", "0.13.0"].includes(v) && min === "3.721.59") || (v === "0.14.0" && min === "3.721.63") || ((v === "0.15.0" && min === "3.721.64") || (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(v) && ["3.721.65", "3.721.109"].includes(min)))) && JSON.parse(read("package.json")).version === v); }
  equal("M2 the spells pack federates with the core's", m.packs.filter((p) => p.name === "ds-spells").map((p) => [p.type, p.flags["trg-prime"].extends]), [["Item", "spells"]]);
  ok("M3 the release notes and the changelog", fs.existsSync(path.join(ROOT, "docs/releases/0.6.0.md")) && /Mindweaver/.test(read("docs/releases/0.6.0.md")) && /## 0\.6\.0/.test(read("CHANGELOG.md")));
  ok("M4 the rulings are on record", /Graham's rulings — 13 December 2026/.test(read("docs/blocks/BLOCK5_AUDIT.md")));
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.log(`verify-block5: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block5: ${checks} checks — all green.`);
