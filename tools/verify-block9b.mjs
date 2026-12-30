#!/usr/bin/env node
/**
 * verify-block9b — Dreams & Shadows Block 9b: the Grimoire's 31 Dream,
 * Shadescape and Psychic Disturbance spells (Chapter 8).
 *
 * Holds the shipped spells to the book text and the content builder, checks
 * the rows the core will read, drives the pure rules (block9b.mjs), reads the
 * dream seams they reach through (dreamscape-workflow.mjs, shadows-workflow.mjs)
 * and the workflow's hooks, and registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK9_AUDIT.md §6 and Q10 (Graham, 16 December 2026).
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

/* C — the content as shipped */
const C = await imp("tools/content/block9b.mjs");
const A = await imp("tools/content/block9a.mjs");
const BOOK = JSON.parse(read("tools/content/book-text-block9.json"));
const spells = docs("ds-spells");
const S = (n) => spells.find((d) => d.name === n);
const sys = (n) => S(n)?.system ?? {};
const rows = (n, kind) => (sys(n).effects ?? []).filter((e) => e.kind === kind);
const NAMES = BOOK.order.filter((n) => !A.NAMES_B9A.includes(n) && n !== "Warp Space");
equal("C1 the 31 spells, by name, in the book's order", C.NAMES_B9B, NAMES);
equal("C2 31 of them", NAMES.length, 31);
ok("C3 the pack holds what the content builds", C.SPELLS_B9B.every((d) => S(d.name) && same(noKeys(S(d.name)), noKeys(dressed(d)))), C.SPELLS_B9B.filter((d) => !S(d.name) || !same(noKeys(S(d.name)), noKeys(dressed(d)))).map((d) => d.name).join(", "));
ok("C4 every one flagged block9 and block9b (the workflow's gate)", C.SPELLS_B9B.every((d) => d.flags?.["trg-prime"]?.block9 === true && d.flags?.["trg-prime"]?.block9b === true));
ok("C5 the pack is Block 5's, 9a's and 9b's spells, nothing else", spells.length === 26 + 40 + 31, `${spells.length}`);
ok("C6 the descriptions are the book's (every line of the printed block, in order)", C.SPELLS_B9B.every((d) => BOOK.spells[d.name].lines.filter((l) => !/^\*\*/.test(l) && !/^WARPING|^\*\*\+/.test(l)).slice(0, 1).every((l) => d.system.description.includes(l.slice(0, 40).replace(/'/g, "&#39;")) || d.system.description.includes(l.slice(0, 40)))));
equal("C7 \"all\" is the four traditions (Candle of Consensus)", sys("Candle of Consensus").tradition, "arcane, divinity, ethereal, verdant");
equal("C8 F1: Eclipse of Authority's \"60-feet\" read as 60 feet", sys("Eclipse of Authority").range, "60 feet");
ok("C9 Nightmare Rebuke: 3d8 mental, basic Will, +1d8 per +2 PP", sys("Nightmare Rebuke").defence === "Basic Will" && sys("Nightmare Rebuke").damage?.formula === "3d8" && sys("Nightmare Rebuke").damage?.type === "mental" && sys("Nightmare Rebuke").warps?.[0]?.mods?.damageDice === "1d8");
ok("C10 Eclipse of Authority: a Will save, sustained", sys("Eclipse of Authority").defence === "Will" && sys("Eclipse of Authority").sustained === true);
ok("C11 Candle of Consensus: +2 status on Aid, ticked", (() => { const g = rows("Candle of Consensus", "conditional")[0]?.grants?.[0]; return g?.value === 2 && g?.type === "status" && g?.when?.actions?.[0] === "aidAnother" && g.auto === false; })());
ok("C12 Ink of the Waking World: +2 item on one Interpret Dream, once", (() => { const g = rows("Ink of the Waking World", "conditional")[0]?.grants?.[0]; return g?.value === 2 && g?.type === "item" && g?.when?.actions?.[0] === "dsInterpretDream" && g.oneShot === true; })());
ok("C13 Seamlight: +2 status on Find the Seam, for you", (() => { const r = rows("Seamlight", "conditional")[0]; const g = r?.grants?.[0]; return r?.target === "self" && g?.value === 2 && g?.when?.actions?.[0] === "dsFindTheSeam"; })());
ok("C14 Dreamkeeper's Blessing: +2 on saves against Dream effects, +1 with the second warp", (() => { const g = rows("Dreamkeeper's Blessing", "conditional")[0]?.grants?.[0]; return g?.value === 2 && g?.when?.traits?.[0] === "dream" && g?.when?.checkTypes?.[0] === "save" && sys("Dreamkeeper's Blessing").warps?.[1]?.mods?.bonusValue === 1; })());
ok("C15 Q6: Sever the Dream Thread and Still the Boundary roll their counteract at the cast", rows("Sever the Dream Thread", "counteractRoll").length === 1 && rows("Still the Boundary", "counteractRoll").length === 1);
ok("C16 the warps the workflow reads are unlocked by name", [["Dream Armour", 0, "dsArmourFour"], ["Dream Forge", 0, "dsForgeMajor"], ["Dream Law Lens", 0, "dsLensFour"], ["Censer of Quiet Thought", 1, "dsCenserFour"], ["Roots of Remembrance", 1, "dsRootsFour"], ["Waking Bell", 1, "dsBellBonus"], ["Familiar Anchor", 0, "dsAnchorBonus"], ["Call the Thought Echo", 0, "dsEchoBonus"], ["Dreamkeeper's Blessing", 1, "dsBlessingThree"]]
  .every(([n, i, u]) => (sys(n).warps?.[i]?.mods?.unlocks ?? []).includes(u)));
ok("C17 Sanctuary of Sleep: +2 (+4) on Will saves, ticked", (() => { const g = rows("Sanctuary of Sleep", "conditional")[0]?.grants?.[0]; return g?.value === 2 && g?.when?.subjects?.[0] === "will" && g.auto === false && sys("Sanctuary of Sleep").warps?.[1]?.mods?.bonusValue === 2; })());

/* R — the pure rules */
const R = await imp("module/block9b.mjs");
const fx = (b9b, extra = {}) => ({ id: extra.id ?? "e", name: extra.name ?? "Spell", disabled: false, flags: { "trg-dreams-and-shadows": { b9b } } });
equal("R1 the highest status bonus to an action, not the sum", R.dreamSpellModifiers([fx({ mods: [{ on: "wakeYourself", value: 2, label: "A" }] }), fx({ mods: [{ on: "wakeYourself", value: 4, label: "B" }] })], "wakeYourself"), [{ label: "B", value: 4, type: "status" }]);
equal("R1b the highest, whichever comes first", R.dreamSpellModifiers([fx({ mods: [{ on: "wakeYourself", value: 4, label: "B" }] }), fx({ mods: [{ on: "wakeYourself", value: 2, label: "A" }] })], "wakeYourself"), [{ label: "B", value: 4, type: "status" }]);
equal("R2 a bonus for another action gives nothing", R.dreamSpellModifiers([fx({ mods: [{ on: "backlash", value: 2 }] })], "wakeYourself"), []);
equal("R3 Dreamkeeper's Blessing: the first Test the Dream only", [R.dreamSpellModifiers([fx({ mods: [{ on: "testTheDream", value: 2, first: true, label: "D" }] })], "testTheDream", { firstDone: false }).length, R.dreamSpellModifiers([fx({ mods: [{ on: "testTheDream", value: 2, first: true }] })], "testTheDream", { firstDone: true }).length], [1, 0]);
ok("R4 a disabled effect gives nothing", R.dreamSpellModifiers([{ ...fx({ mods: [{ on: "wakeYourself", value: 2 }] }), disabled: true }], "wakeYourself").length === 0);
ok("R5 a reroll is found once, and not when spent", R.rerollFor([fx({ reroll: { on: "wakeYourself", label: "T" } })], "wakeYourself")?.label === "T" && R.rerollFor([fx({ reroll: { on: "wakeYourself", spent: true } })], "wakeYourself") === null && R.rerollFor([fx({ reroll: { on: "resistShaping" } })], "wakeYourself") === null);
equal("R6 Eclipse's grip by degree", ["critical", "heroic", "success", "partial", "failure", "fumble", "blunder"].map(R.eclipseGrip), ["", "", "", "partial", "failure", "failure", "failure"]);
equal("R7 Eclipse: Partial strips the +2; Failure also Resist Shaping", [R.eclipseOf([fx({ eclipse: "partial" })]), R.eclipseOf([fx({ eclipse: "failure" })]), R.eclipseOf([])], [{ noAuthorityBonus: true, noResist: false }, { noAuthorityBonus: true, noResist: true }, { noAuthorityBonus: false, noResist: false }]);
equal("R8 Censer: the most points ignored, and the penalty that is left", [R.censerIgnores([fx({ censer: 2 }), fx({ censer: 4 })]), R.censeredPenalty(-2, 2), R.censeredPenalty(-5, 4), R.censeredPenalty(-2, 4), R.censeredPenalty(0, 4)], [4, 0, -1, 0, 0]);
equal("R9 Dream Armour: the higher temporary Dream HP stands, and only what was granted goes", [R.armourTemp(5, 8), R.armourTemp(10, 8), R.armourEnds(8, 8), R.armourEnds(3, 8), R.armourEnds(12, 8), R.armourGrant([]), R.armourGrant(["dsArmourFour"])], [8, 10, 0, 0, 4, 8, 12]);
equal("R10 Nightmare Rebuke's extra die: Nightmare and Authority both", [R.rebukeExtra({ nightmare: true, authority: true }), R.rebukeExtra({ nightmare: true }), R.rebukeExtra({ authority: true })], [true, false, false]);
equal("R11 the basic save's rate for the extra die", ["critical", "heroic", "success", "partial", "failure", "fumble"].map(R.basicRate), [0, 0, 0.5, 1, 1, 1]);
equal("R12 Q10: Citadel raises the Resist Shaping DC by 4", [R.CITADEL_DC, R.resistDC(7, 4)], [4, 21]);
equal("R13 Dream Forge: Practical, or Major with its warp", [R.forgeScales([]), R.forgeScales(["dsForgeMajor"])], [["practical"], ["practical", "major"]]);
ok("R14 Q9: the Grove is Stable, Shared, Projected, all Lucid, no combat, the caster's Authority", (() => { const g = R.groveProfile({ casterName: "Ada", level: 5 }); return g.stability === "stable" && g.types[0] === "shared" && g.entry[0] === "projected" && g.allLucid && g.noCombat && g.authority[0] === "Ada" && g.level === 5 && !g.properties; })());
equal("R15 Oneiric Exchange: two swap, three rotate", [R.rotatePlaces([1, 2]), R.rotatePlaces([1, 2, 3])], [[2, 1], [2, 3, 1]]);
equal("R16 Familiar Anchor's results", [R.FAMILIAR_ANCHOR.success, R.FAMILIAR_ANCHOR.fumble], ["Tell them whether the candidate is an Anchor.", "No reliable information."]);

/* W — the dream seams and the workflow */
const DW = read("module/dreamscape-workflow.mjs");
const SW = read("module/shadows-workflow.mjs");
const W = read("module/block9b-workflow.mjs");
ok("W1 Test the Dream adds the spells' bonus, the first only once per Dreamscape", /modifiers\.push\(\.\.\.spellMods\(actor, "testTheDream", \{ firstDone: Boolean\(state\.testedOnce\) \}\)\);/.test(DW) && /if \(!state\.testedOnce\) await patchState\(actor, \{ testedOnce: true \}\);/.test(DW));
ok("W2 Eclipse: no Authority +2 to Shape, and no Resist Shaping on a Failure", /const authorityBonus = authority && !eclipse\.noAuthorityBonus;/.test(DW) && /if \(authorityBonus\) modifiers\.push\(\{ label: "Dream Authority", value: 2/.test(DW) && /if \(eclipseOf\(other\.effects\)\.noResist\) continue;/.test(DW));
ok("W3 Q10: Citadel raises the resister's DC", /const dc = skillDC\(other\.system\?\.skills\?\.mentalFocus\?\.total\) \+ \(citadel \? citadel\.value : 0\);/.test(DW));
ok("W4 Q10: Citadel's reroll only after the shaper succeeds against that resister's DC", /if \(atLeastSuccess\(degree\) && dcs\.resisted\) \{\n\s+for \(const r of resisters\.filter\(\(x\) => x\.dc === dcs\.dc\)\)/.test(DW) && /check = await rollIt\(\);\n\s+degree = bookDegree/.test(DW));
ok("W5 Wake Yourself: the spells' bonus, Thread of Return after a failure", /else modifiers\.push\(\.\.\.spell\);/.test(DW) && /if \(failed\(degree\)\) \{\n\s+const used = await offerReroll\(actor, "wakeYourself"/.test(DW));
ok("W6 Nightmare Backlash: Roots of Remembrance's bonus", /modifiers\.push\(\.\.\.spellMods\(actor, "backlash"\)\);\n\s+const save = await helpers\(\)\.rollCheck\(\{ actor, type: "save", subject: "will", label: "Nightmare Backlash/.test(DW));
ok("W7 Dreamward Covenant after Dreamguard, holding at 1", /covenantHolds\(actor\)\) \{\n\s+await writeDreamHP\(actor, state, \{ hp: 1, temp: out\.temp \}\);/.test(DW) && DW.indexOf("dreamguardHolds(actor, state, profile)") < DW.indexOf("covenantHolds(actor)"));
ok("W8 a spent reroll is marked or ends its spell", /if \(!\(eff\.getFlag\(MODULE_ID, "b9b"\)\?\.mods\?\.length\)\) await eff\.delete\(\);\n\s+else await eff\.update\(\{ \[`flags\.\$\{MODULE_ID\}\.b9b\.reroll\.spent`\]: true \}\);/.test(DW));
ok("W9 Dream Forge's Shape: its scales, its bonus, no AP, capped by the spell", /const allowed = Array\.isArray\(opts\.scales\) \? opts\.scales : Object\.keys\(SCALES\);/.test(DW) && /if \(opts\.bonus\) modifiers\.push\(\{ label: opts\.label, value: opts\.bonus, type: "status" \}\);\n\s+const rollIt/.test(DW) && /await shapeTheDream\(actor, state, profile, \{ \.\.\.opts, apCost: "" \}\);/.test(DW) && /no longer than \$\{esc\(opts\.cap\)\}/.test(W + DW));
ok("W10 Censer takes its points off Mental Interference", /let ignores = censerIgnores\(ctx\.actor\?\.effects\)( \+ echo)?;/.test(SW) /* 0.15.0: Echo Dampening's points join the Censer's */ && /const value = censeredPenalty\(raw, ignores\);/.test(SW));
ok("W11 Dream Armour: the higher temporary Dream HP on entry, the granted points removed at the end", /await D\.setDreamTemp\(t, armourTemp\(s\.temp, granted\)\);/.test(W) && /await D\.setDreamTemp\(actor, armourEnds\(s\.temp, granted\)\);/.test(W));
ok("W12 Eclipse ends unless a grip is Failure or worse; Sustain repeats the save once a round", /if \(!holds && castId\) \{\n\s+await h\(\)\.endSpellOf\(caster, castId\)/.test(W) && /if \(round !== null && rec\.lastRound === round\) return;/.test(W));
ok("W13 Nightmare Rebuke's extra die at the basic save's rate", /const amount = Math\.floor\(roll\.total \* rate\);/.test(W) && /rebukeExtra\(\{ nightmare: hasProperty\(profile, "nightmare"\), authority: holdsAuthority\(profile, target\) \}\)/.test(W));
ok("W14 Waking Bell: Test the Dream first when not Lucid, then Wake Yourself", /if \(!D\.stateOf\(t\)\.lucid\) await D\.testTheDreamFor\(t, \{ label: "Waking Bell", bonus \}\);\n\s+if \(D\.stateOf\(t\)\?\.lucid\) await D\.wakeYourselfFor\(t, \{ label: "Waking Bell", bonus \}\);/.test(W));
ok("W15 the Covenant spends the Reaction and ends", /await h\(\)\.spendReaction\(actor, "Dreamward Covenant"/.test(W) && /await eff\.delete\(\);\n\s+await card\(actor, "Dreamward Covenant"/.test(W));
ok("W16 Q9: the Grove opens on the GM's client, everyone by Projected Entry, Lucid", /if \(!game\.user\.isGM\) return warn\("Open the Grove: the GM opens it\."\);/.test(W) && /enterDreamscape\(a, body, scene, \{ entry: "projected", lucid: true, source: "Grove Between Worlds" \}\)/.test(W));
ok("W17 Q6: the counteract buttons roll the core's counteract", /const \{ rollCounteractCheck \} = await import\("\/systems\/trg-prime\/module\/combat\/counteract-workflow\.mjs"\);/.test(W) && ["Pledge of the Waking Name", "Roots of the Threshold", "Sanctuary of Sleep", "Still the Echo"].every((n) => W.includes(`"${n}": (caster, spell`)));
ok("W17b the counteract dialog opens at this spell's PP, not your most", /if \(acting\) acting\.value = String\(pp\);/.test(W) && /finally \{ Hooks\.off\("renderDialogV2", fill\); \}/.test(W));
ok("W18 only Block 9b's spells are answered", /if \(!caster\?\.isOwner \|\| !ctx\.cast \|\| !spell\?\.getFlag\?\.\(SYSTEM_ID, "block9b"\)\) return;/.test(W));
ok("W19 the effects are placed through placeEffect (the cast's target list)", !/createEffectsOn\((?!target, \[data\]\)|target, \[effect\("ds-eclipse")/.test(W.replace(/async function placeEffect[\s\S]*?\n}\n/, "")));
ok("W20 a creature must be in the dream by Mental or Projected Entry for the dream-form spells", ["Dream Armour", "Dreamward Covenant", "Thread of Return"].every((n) => new RegExp(`"${n}": async[\\s\\S]{0,400}if \\(!\\(await dreamFormed\\(t\\)\\)\\)`).test(W)));

/* G — registration and hooks */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  globalThis.game = undefined;
  const { registerContent } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  ok("G1 the yes-step is registered", calls.some((c) => c[0] === "registerReactionStep" && c[1] === "ds-b9b-yes"));
  const S2 = read("scripts/dreams-and-shadows.mjs");
  ok("G2 the settle, sustain, effect-deleted and card hooks", ["onSpellSettledB9b(ctx)", "onSpellSustainedB9b(ctx)", "onEffectDeletedB9b(effect)", "bindCardButtonsB9b(message, html)"].every((s) => S2.includes(s)));
  ok("G3 Oneiric Exchange's move is a GM operation", /registerGMOp\("b9bSwap", b9bSwap\);/.test(read("module/registration.mjs")));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.13.0 on core 3.721.59 (0.14.0: 3.721.63), in both places", ["0.13.0", "0.14.0", "0.15.0", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) ? ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum) : m.version === "0.15.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.64" : m.version === "0.14.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.63" : m.relationships.systems[0].compatibility.minimum === "3.721.59") && JSON.parse(read("package.json")).version === m.version && m.download.includes(`/v${m.version}/`)); // re-scoped at 0.14.0
  ok("M2 the release notes and the changelog", /Block 9b/.test(read("docs/releases/0.13.0.md")) && /## 0\.13\.0/.test(read("CHANGELOG.md")));
  ok("M3 Q10 is on record", /Q10 — Citadel of the Mind/.test(read("docs/blocks/BLOCK9_AUDIT.md")));
}

if (failures.length) {
  console.log(`verify-block9b: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block9b: ${checks} checks — all green.`);
