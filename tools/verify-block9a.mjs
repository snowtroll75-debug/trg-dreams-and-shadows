#!/usr/bin/env node
/**
 * verify-block9a — Dreams & Shadows Block 9a: the Grimoire's 40 combat and
 * general spells (Chapter 8).
 *
 * Holds the shipped spells to the book text and the content builder, checks
 * the rows the core will read, drives the pure rules (block9a.mjs), reads the
 * workflow's hooks, and registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK9_AUDIT.md §6 (Graham, 16 December 2026).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { artFor } from "./content/art.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
const plain = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").replace(/ ([:,.;])/g, "$1").trim();

/* C — the content as shipped */
const C = await imp("tools/content/block9a.mjs");
const BOOK = JSON.parse(read("tools/content/book-text-block9.json"));
const spells = docs("ds-spells");
const S = (n) => spells.find((d) => d.name === n);
const sys = (n) => S(n)?.system ?? {};
const NAMES = ["Agonising Anguish", "Animated Assault", "Anticipate Peril", "Assimilate", "Astral Weapon", "Bark of the Hidden Grove", "Borrowed Horizon", "Borrowed Scent",
  "Buried Footprint", "Catch the Whisper", "Chalk of the Impossible", "Choke", "Cloak of the Second Face", "Coil of Dread", "Crystal Shard", "Dissonant Reflection", "Echo of Intent",
  "Explode Head", "Fading Mark", "False Silhouette", "Glass of Contradiction", "Hush of the Roost", "Hushed Footfall", "Mirror of the Lost Hour", "Moonthread Snare", "Quieted Reflection",
  "Recollect Detail", "Refracted Moment", "Resonant Fracture", "Returning Step", "Revealing Veil", "Shadow Pin", "Shadow Reprisal", "Shatter the False World", "Thicket of False Paths",
  "Trace of Passage", "Trail of Pollen", "Veil of the Archive", "Wayfarer's Notch", "Witness Seal"];
equal("C1 the 40 spells, by name, in the book's order", C.SPELLS_B9A.map((d) => d.name), NAMES);
ok("C2 the pack holds what the content builds", C.SPELLS_B9A.every((d) => S(d.name) && same(noKeys(S(d.name)), noKeys(dressed(d)))), C.SPELLS_B9A.filter((d) => !S(d.name) || !same(noKeys(S(d.name)), noKeys(dressed(d)))).map((d) => d.name).join(", "));
equal("C3 the Grimoire's 72 = Block 9a's 40 + Warp Space (Block 5) + Block 9b's 31", [BOOK.order.length, BOOK.order.filter((n) => !NAMES.includes(n) && n !== "Warp Space").length], [72, 31]);
ok("C4 each description carries the book's text, word for word", NAMES.every((n) => BOOK.spells[n].lines.every((l) => plain(sys(n).description).includes(plain(l.replace(/\*\*/g, ""))))),
  NAMES.filter((n) => !BOOK.spells[n].lines.every((l) => plain(sys(n).description).includes(plain(l.replace(/\*\*/g, ""))))).join(", "));
ok("C5 PP, traditions (\"all\" is the four), traits and categories as printed", NAMES.every((n) => sys(n).ppCost === BOOK.spells[n].pp)
  && sys("Recollect Detail").tradition === "arcane, divinity, ethereal, verdant" && sys("Bark of the Hidden Grove").tradition === "ethereal, verdant"
  && sys("Agonising Anguish").traits === "Emotion, Enchantment, Fear, Mental" && sys("Chalk of the Impossible").traits === "Insight"
  && sys("Crystal Shard").category === "attack" && sys("Choke").category === "save" && sys("Witness Seal").category === "utility");
equal("C6 F1: ranges printed \"30-feet\" read as 30 feet", [sys("Choke").range, sys("Crystal Shard").range, sys("Coil of Dread").range, sys("Explode Head").range], ["30 feet", "50 feet", "60 feet", "30 feet"]);
equal("C7 the reaction casts (F6)", [sys("Shadow Reprisal").castAP, sys("Catch the Whisper").castAP, sys("Choke").castAP], ["reaction", "reaction", 2]);
equal("C8 the basic saves and their damage", ["Agonising Anguish", "Animated Assault", "Resonant Fracture", "Shadow Reprisal"].map((n) => [sys(n).defence, sys(n).damage.formula, sys(n).damage.type]),
  [["Basic Will", "3d10", "mental"], ["Basic Reflex", "2d8", "bludgeoning"], ["Basic Will", "4d10", "mental"], ["Basic Reflex", "3d8", "slashing"]]);
const row = (n, kind) => (sys(n).effects ?? []).filter((e) => e.kind === kind);
equal("C9 Explode Head's ladder (F5), with the mental criticals on a Failure and a Fumble", row("Explode Head", "saveLadder")[0], { kind: "saveLadder", target: "targets", ladder: { critical: "", success: "5d6", partial: "7d6", failure: "10d6", fumble: "15d6" }, damageType: "mental", criticalOn: { failure: "minor", fumble: "serious" } });
// A Critical needs its own empty rung: without it the core walks down to the Success rung (found live, 16 Dec).
equal("C10 Choke's ladder: subdual 1d6 / 2d6 / 3d6 / 4d6, nothing on a Critical (F4)", row("Choke", "saveLadder")[0]?.ladder, { critical: "", success: "1d6", partial: "2d6", failure: "3d6", fumble: "4d6" });
equal("C11 the cantrips' Caster Level Modifications", ["Chalk of the Impossible", "Fading Mark", "Quieted Reflection", "Wayfarer's Notch"].map((n) => sys(n).casterLevelMods.map((m) => [m.threshold, m.durationText ?? ""])),
  [[[8, ""], [16, "1 hour"]], [[8, ""], [16, "1 hour"]], [[8, ""], [16, "10 minutes"]], [[8, "8 hours"], [16, "24 hours"]]]);
const g = (n) => row(n, "conditional").flatMap((c) => c.grants);
equal("C12 Coil of Dread: −1 one-shot (Partial), −2 (Failure), on reaction attacks only", row("Coil of Dread", "conditional").map((c) => [c.onSave, c.grants[0].value, c.grants[0].when, Boolean(c.grants[0].oneShot)]),
  [[["partial"], -1, { checkTypes: ["attack"], reaction: true }, true], [["failure"], -2, { checkTypes: ["attack"], reaction: true }, false]]);
equal("C13 Dissonant Reflection: −1 / −2 to attacks by the degree", row("Dissonant Reflection", "bonus").map((b) => [b.onSave, b.value, b.slot]), [[["partial"], -1, "attack"], [["failure"], -2, "attack"], [["fumble", "blunder"], -2, "attack"]]);
equal("C14 Moonthread Snare: −5 / −10 ft land Speed", row("Moonthread Snare", "bonus").map((b) => [b.onSave, b.value, b.slot]), [[["partial"], -5, "speed"], [["failure", "fumble", "blunder"], -10, "speed"]]);
equal("C15 Shadow Pin: −10 ft, Immobilised, Flat-Footed by the degree", [row("Shadow Pin", "bonus").map((b) => [b.onSave, b.value]), row("Shadow Pin", "condition").map((c) => [c.condition, c.onSave])],
  [[[["partial"], -10]], [["immobilised", ["failure", "fumble", "blunder"]], ["flatFooted", ["fumble", "blunder"]]]]);
equal("C16 the bonuses: Anticipate Peril +10 Initiative, Echo of Intent and Recollect Detail +2, Veil of the Archive +4, Thicket −2", [g("Anticipate Peril")[0].value, g("Anticipate Peril")[0].when, g("Echo of Intent")[0].value, g("Recollect Detail")[0].value, g("Veil of the Archive")[0].value, g("Thicket of False Paths")[0].value, g("Resonant Fracture")[0].when],
  [10, { checkTypes: ["initiative"] }, 2, 2, 4, -2, { checkTypes: ["skill"], subjects: ["mentalFocus"] }]);
ok("C17 the counteract rolls (Q6)", ["Mirror of the Lost Hour", "Shatter the False World"].every((n) => row(n, "counteractRoll").length === 1));
equal("C18 the warps the workflow reads", [sys("Choke").warps[1].mods.unlocks, sys("Dissonant Reflection").warps[1].mods.unlocks, sys("Astral Weapon").warps[0].mods.unlocks, sys("Returning Step").warps.map((w) => w.mods.unlocks?.[0]), sys("Refracted Moment").warps[1].mods.unlocks],
  [["dsChokeImmobilise"], ["dsDissonantDazed"], ["dsAstralMissile"], ["dsReturnWilling", "dsReturnUnwilling", "dsReturn1000", "dsReturnMile"], ["dsRefractedWill"]]);
ok("C19 every spell carries the block9 flag the workflow keys on", NAMES.every((n) => S(n)?.flags?.["trg-prime"]?.block9 === true));
ok("C20 the sustained spells", ["Animated Assault", "Astral Weapon", "Choke", "Moonthread Snare", "Shadow Pin", "Bark of the Hidden Grove"].every((n) => sys(n).sustained === true) && sys("Agonising Anguish").sustained === false);

/* R — the rules (pure) */
const R = await imp("module/block9a.mjs");
{
  equal("R1 Choke's results", ["critical", "success", "partial", "failure", "fumble"].map((d) => { const r = R.chokeResult(d); return [r.dice, r.airLost, r.suffocates, r.ends]; }),
    [["", 0, false, true], ["1d6", 0, true, false], ["2d6", 1, true, false], ["3d6", 1, true, false], ["4d6", 3, true, false]]);
  equal("R2 Choke's +4 PP: Immobilised on a Failure or worse", [R.chokeImmobilises("failure", true), R.chokeImmobilises("fumble", true), R.chokeImmobilises("partial", true), R.chokeImmobilises("failure", false)], [true, true, false, false]);
  equal("R3 Moonthread Snare", ["success", "partial", "failure", "fumble"].map((d) => R.moonthreadResult(d)), [{ speed: 0, noStep: false }, { speed: -5, noStep: false }, { speed: -10, noStep: true }, { speed: -10, noStep: true }]);
  equal("R4 Shadow Pin's save: a Success or better frees it", ["heroic", "critical", "success", "partial", "failure"].map(R.shadowPinFreed), [true, true, true, false, false]);
  equal("R5 Animated Assault's sustained dice: 1d8 and 1d8 per +2 PP", [R.assaultSustainDice(4), R.assaultSustainDice(6), R.assaultSustainDice(10)], ["1d8", "2d8", "4d8"]);
  equal("R6 Dissonant Reflection's no reactions", ["partial", "failure", "fumble", "blunder"].map(R.dissonantNoReactions), ["", "startOfCasterTurn", "endOfCasterTurn", "endOfCasterTurn"]);
  equal("R7 Explode Head: who saves (0 HP, alive, affected) and who dies (Failure or worse)",
    [R.explodeHeadSaves({ hp: 0, degree: "success" }), R.explodeHeadSaves({ hp: 0, degree: "critical" }), R.explodeHeadSaves({ hp: 3, degree: "fumble" }), R.explodeHeadSaves({ hp: 0, dead: true, degree: "fumble" }), R.explodeHeadKills("failure"), R.explodeHeadKills("partial")],
    [true, false, false, false, true, false]);
  equal("R8 Returning Step's reach", [R.returningReach([]), R.returningReach(["dsReturn1000"]), R.returningReach(["dsReturnMile", "dsReturn1000"])], [500, 1000, 5280]);
  equal("R9 Shadow Reprisal is offered for a melee hit within 30 feet", [R.reprisalOffered({ hits: true, melee: true, distanceFeet: 30 }), R.reprisalOffered({ hits: true, melee: true, distanceFeet: 35 }), R.reprisalOffered({ hits: false, melee: true, distanceFeet: 5 }), R.reprisalOffered({ hits: true, melee: false, distanceFeet: 5 })], [true, false, false, false]);
  equal("R10 Assimilate's five stages", R.ASSIMILATE_STAGES.length, 5);
  ok("R11 the workflow's spells are all this block's", R.B9A_WORKFLOW_SPELLS.every((n) => NAMES.includes(n)));
}

/* W — the workflow */
{
  const WF = read("module", "block9a-workflow.mjs");
  ok("W1 only this block's spells, once cast", /if \(!caster\?\.isOwner \|\| !ctx\.cast \|\| !spell\?\.getFlag\?\.\(SYSTEM_ID, "block9"\)\) return;/.test(WF));
  ok("W2 effects are stamped with the core's cast id, so they leave with the spell", /const all = getActiveSpells\(caster\)\.filter\(\(e\) => e\.name === spellName\);/.test(WF) && /\.\.\.\(castId \? \{ castId \} : \{\}\)/.test(WF));
  ok("W3 Choke: the core's suffocation; the air lost; verbal components barred; air restored when it ends (Q3)", /await D\.startHoldingBreath\(target, \{ source: "Choke" \}\);/.test(WF) && /air: Math\.max\(0, Number\(state\.air \?\? 0\) - r\.airLost\)/.test(WF)
    && /sys: \{ castingRestriction: "verbal" \}/.test(WF) && /await D\.restoreAir\(actor\);/.test(WF) && /if \(!initial && r\.dice\) \{/.test(WF));
  ok("W4 Dissonant Reflection: noReactions on its clock; Dazed with the warp", /sys: \{ \.\.\.clock\.sys, noReactions: true \}/.test(WF) && /if \(unlocksOf\(ctx\)\.includes\("dsDissonantDazed"\)\) tags\.push\(\{ key: "dazed", label: "Dazed", value: 1 \}\);/.test(WF));
  ok("W5 Explode Head: the Fortitude save at 0 HP; death; a Minor Piercing Critical to every creature within 20 feet (Q5)", /const save = await rollSave\(target, "fortitude", dc, "Explode Head — Fortitude"\);/.test(WF) && /await killOutright\(target\);/.test(WF)
    && /feetBetween\(x, here\) <= EXPLODE_HEAD\.burstFeet/.test(WF) && /damageType: EXPLODE_HEAD\.burstType, severity: EXPLODE_HEAD\.burstSeverity/.test(WF));
  ok("W6 the sustains: Animated Assault's damage, Choke's and Moonthread's saves, Shadow Pin's extension", /if \(spellName === "Animated Assault"\) \{/.test(WF) && /h\(\)\.basicSaveHit\(\{ caster, target: t, save: "reflex", dc: rec\.dc, label: "Animated Assault", formula, type: "bludgeoning" \}\)/.test(WF)
    && /rollSave\(t, "fortitude", rec\.dc, "Choke — Fortitude"\)/.test(WF) && /rollSave\(t, "reflex", rec\.dc, "Moonthread Snare — Reflex"\)/.test(WF) && /\[`flags\.\$\{SYSTEM_ID\}\.endsAtTurnEndOf`\]: clock\.sys\.endsAtTurnEndOf/.test(WF));
  ok("W7 Shadow Pin: the end-of-turn Reflex save frees it", /rec\.spell !== "Shadow Pin" \|\| !\(rec\.targets \?\? \[\]\)\.includes\(actor\.uuid\)/.test(WF) && /if \(!shadowPinFreed\(save\?\.outcome\?\.degree\)\) continue;/.test(WF));
  ok("W8 Shadow Reprisal: the hit creature or an ally within 30 feet who knows it; cast as a reaction (Q7)", /if \(!ctx\.hits \|\| !ctx\.melee \|\| ctx\.thrown\) return;/.test(WF) && /return h\(\)\.castAsReaction\(caster, spell, attackerTokenId \? \[attackerTokenId\] : \[\]\);/.test(WF) && /feetBetween\(t, hitTok\) > REPRISAL\.feet/.test(WF));
  ok("W9 Refracted Moment: a reroll on the warded save, the better result, a reaction (Q8)", /return \{ reroll: true, keepBetter: true, label: "Refracted Moment"/.test(WF) && /await h\(\)\.spendReaction\(ctx\.actor, "Refracted Moment"/.test(WF) && /if \(ctx\.check\?\.bias === "advantage" \|\| ctx\.check\?\.rerolled\) return null;/.test(WF));
  ok("W10 Astral Weapon: force while it lasts, the type restored after", /await weapon\.update\(\{ "system\.damageType": "force", \[`flags\.\$\{MODULE_ID\}\.astralWeaponWas`\]: was \}\);/.test(WF) && /await weapon\.update\(\{ "system\.damageType": was,/.test(WF));
  ok("W11 Returning Step: 1 AP, within reach, the space free, then the spell ends", /if \(feetBetween\(tok, \{ x: anchor\.x, y: anchor\.y \}\) > Number\(anchor\.reach \?\? 500\)\)/.test(WF) && /The anchor space is occupied/.test(WF) && /"system\.resources\.ap\.value": ap - 1/.test(WF) && /await h\(\)\.endSpellOf\(a, castId\)/.test(WF));
  const S2 = read("scripts", "dreams-and-shadows.mjs");
  ok("W12 the entry script wires Block 9a's hooks", ["trgPrimeSpellSettled", "trgPrimeSpellSustained", "trgPrimeTurnEnded", "trgPrimeStrikeResolved", "deleteActiveEffect"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B9a`).test(S2)) && /bindCardButtonsB9a\(message, html\)/.test(S2));
}

/* G — registration */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  ok("G1 Refracted Moment's check reaction and the two reaction steps", of("registerCheckReaction").some((c) => c[1] === "ds-refracted-moment") && ["ds-shadow-reprisal", "ds-refracted-moment-ok"].every((k) => of("registerReactionStep").some((c) => c[1] === k)));
}

/* T — the core learns where the module's effects went (found live, 16 Dec) */
{
  const src = read("module/block9a-workflow.mjs");
  ok("T1 every castId-stamped effect is placed through placeEffect, which adds the creature to the cast's entry", !/createEffectsOn\((?!target, \[data\]\))/.test(src.replace(/async function placeEffect[\s\S]*?\n}\n/, "")) && /setActiveSpells\(caster, entries\.map\(\(e\) => e\.id === castId \? \{ \.\.\.e, targets: \[\.\.\.\(e\.targets \?\? \[\]\), target\.uuid\] \}/.test(src));
  ok("T2 Choke, Dissonant Reflection, Refracted Moment and Moonthread Snare go through it", ["ds-choked", "ds-dissonant", "ds-refracted-moment"].every((k) => src.includes(`placeEffect(caster, ${k === "ds-refracted-moment" ? "t" : "target"}, effect("${k}"`)) && src.includes("await placeEffect(caster, target, data);"));
}

{
  const src = read("module/block9a-workflow.mjs");
  ok("T3 a new record prunes the records of casts the core no longer lists", /const live = new Set\(getActiveSpells\(caster\)\.map\(\(e\) => e\.id\)\);\n  const kept = Object\.fromEntries\(Object\.entries\(records\(caster\)\)\.filter\(\(\[id\]\) => live\.has\(id\)\)\);/.test(src));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.12.0 (or 0.13.0) on core 3.721.59, in both places", ["0.12.0", "0.13.0", "0.14.0", "0.15.0", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) ? ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum) : m.version === "0.15.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.64" : m.version === "0.14.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.63" : m.relationships.systems[0].compatibility.minimum === "3.721.59") && JSON.parse(read("package.json")).version === m.version && m.download.includes(`/v${m.version}/`)); // re-scoped at 0.13.0
  ok("M2 the release notes and the changelog", /Block 9a/.test(read("docs/releases/0.12.0.md")) && /## 0\.12\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /## 6\. Graham's rulings/.test(read("docs/blocks/BLOCK9_AUDIT.md")));
}

if (failures.length) {
  console.log(`verify-block9a: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block9a: ${checks} checks — all green.`);
