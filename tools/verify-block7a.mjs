#!/usr/bin/env node
/**
 * verify-block7a — Dreams & Shadows Block 7a: Chapter 5's archetypes, the
 * abilities they grant, their class feats and Tongue of Parlay.
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped items
 * to it (with Graham's two rulings: Silent Ingress, Never Break Character's
 * order); checks the grants, readings and declarations; drives the pure rules
 * (block7a.mjs); reads the workflow's hooks into the Dreamscape, Block 1 and
 * Block 3; and registers the module against a recording API.
 *
 * Rulings: docs/blocks/BLOCK7_AUDIT.md (Graham, 15 December 2026).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { artFor } from "./content/art.mjs";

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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b7-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block7.py")
  .replace("os.path.join(HERE, 'book-text-block7.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt")))
  .replace("os.path.join(HERE, '..', '..', 'DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md')", JSON.stringify(path.join(ROOT, "DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block7.json")), book);
equal("T2 139 entries: 31 in the archetype section, 107 class, Tongue of Parlay", [book.order.length, book.order.filter((k) => book.entries[k].section === "archetype").length, book.order.filter((k) => book.entries[k].section === "class").length, book.order.filter((k) => book.entries[k].section === "general")], [139, 31, 107, ["Tongue of Parlay"]]);
{
  const { BLOCK7A_TEXT_SOURCE } = await imp("tools/content/build-block7a-text.mjs");
  equal("T3 module/block7a-text.mjs is the generator's output", read("module/block7a-text.mjs"), BLOCK7A_TEXT_SOURCE);
}

/* C — the content as shipped */
const C = await imp("tools/content/block7a.mjs");
const feats = docs("ds-feats");
const abilities = docs("ds-abilities");
const F = (n) => feats.find((d) => d.name === n);
const A = (n) => abilities.find((d) => d.name === n);
const archetypes = feats.filter((d) => d.system.category === "Archetype");
equal("C1 the 17 archetypes, as Archetype feats", archetypes.map((d) => d.name).sort(), [...C.ARCHETYPE_NAMES_B7].sort());
equal("C2 the 14 abilities they grant, as Archetype abilities", abilities.filter((d) => d.system.category === "Archetype").map((d) => d.name).sort(),
  ["Bridge Tongue", "Casework", "Check the Tail", "Dream Vigil", "Dreamguard", "Dreamwalk", "Entity Control", "Never Break Character", "Pass the Seam", "Sense Injury", "Shadow Projection", "Silent Ingress", "Threshold Sense", "Turn the Watch"]);
equal("C3 the 38 feats: 37 class feats and Tongue of Parlay", [C.FEATS_B7A.length, C.FEATS_B7A.filter((d) => d.system.category === "Class").length, F("Tongue of Parlay")?.system.category], [38, 37, "General"]);
// The pack builder gives each its icon (1.0.3).
const dressed = (doc) => ({ ...doc, img: artFor(doc) ?? doc.img });
const noKeys = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === "_key" ? undefined : x)));
const same = (doc, built) => Boolean(doc) && JSON.stringify(noKeys(doc)) === JSON.stringify(noKeys(dressed(built)));
ok("C4 the pack holds what the content builds", [...C.ARCHETYPES_B7, ...C.FEATS_B7A].every((d) => same(F(d.name), d)) && C.ABILITIES_B7A.every((d) => same(A(d.name), d)));
{
  const wrong = [];
  for (const key of C.KEYS_B7A) {
    const e = C.bookLines(key);
    const name = (C.RENAMES_B7[key] ?? key).replace(/\bThe\b/g, "the").replace(/\bOf\b/g, "of");
    const doc = F(name) ?? A(name);
    if (!doc) { wrong.push(`${key}: missing`); continue; }
    const body = text(doc.system.description);
    for (const l of e.lines) if (!body.includes(text(l.replace(/\*\*/g, "").replace(/^\*|\*$/g, "")))) { wrong.push(`${key}: "${l.slice(0, 40)}"`); break; }
    if (!/<em>(Applied|Granted|Asked|Use button|Offered|Said|By hand|This |Its |Named|Built|Dreamwalk asks|Pass the Seam asks|Sense Injury also|Check the Tail may|Shape|Use it|\w)/.test(doc.system.description.split("</p>").slice(-2).join(""))) wrong.push(`${key}: no Foundry line`);
  }
  equal("C5 every 7a entry carries every line of the book (as ruled) and a Foundry line", wrong, []);
}
{
  const ab = A("Silent Ingress"); const ea = text(F("Eaveswalker").system.description); const sbr = text(F("Silent Breach").system.description);
  ok("C6 Q2: the Eaveswalker's ability is Silent Ingress; no ability is called Ghost Entry; Silent Breach and Eaveswalker name it",
    Boolean(ab) && !A("Ghost Entry") && ea.includes("the Silent Ingress ability") && !ea.includes("the Ghost Entry ability") && sbr.includes("your Silent Ingress Stealth check") && !sbr.includes("Ghost Entry"));
  equal("C6b the book's own line, before the ruling", book.entries["Eaveswalker"].lines.some((l) => l.includes("the Ghost Entry ability")), true);
}
{
  const nb = text(A("Never Break Character").system.description);
  const at = (s) => nb.indexOf(s);
  ok("C7 Q4: Never Break Character's results in order, each the book's words", at("Critical Treat the triggering result as a Success.") > -1 && at("Critical Treat") < at("Success Treat the triggering result as a Partial instead of its original result.") && at("Success Treat") < at("Partial The original result remains, but the creature cannot immediately determine your true identity solely from that mistake.") && at("Partial The original") < at("Failure The triggering result applies normally."));
  ok("C7b and the jumble is gone", !nb.includes("instead of its original Partial"));
}
equal("C8 the progression lines, as the core reads them", archetypes.map((d) => [d.name, d.system.progressionRequirements]).filter(([n]) => ["Pathfinder", "Mentalist", "Nightmare Warden", "Entity Possessed"].includes(n)).sort(),
  [["Entity Possessed", "None, you may freely take another Archetype feat."], ["Mentalist", "Mental Focus +10 ranks"], ["Nightmare Warden", "Stealth +10 ranks"], ["Pathfinder", "Gained class skill +10 ranks"]]);
ok("C8b the descriptions keep the book's progression words", text(F("Pathfinder").system.description).includes("Progression Requirements chosen skill +10 ranks") && text(F("Mentalist").system.description).includes("Mental Focus skill 10 ranks"));
equal("C9 Language Master: \"Int 3+\" read as Int +3; +2 class Linguistics", [F("Language Master").system.prerequisites, F("Language Master").effects[0]?.changes], ["Linguistics 2 ranks, Int +3", [{ key: "system.skills.linguistics.class", mode: 0, value: "2", priority: 20 }]]);
equal("C10 the grants", ["Counterwatcher", "Dreamwalker", "Eaveswalker", "Entity Possessed", "Falseface", "Language Master", "Lay Healer", "Misdirector", "Nightmare Warden", "Pathfinder", "Seamwalker", "Shadebound", "Shadow Ethereal", "Sleuth"].map((n) => [n, F(n).system.grantedAbilities, F(n).system.grantedSpells, F(n).flags?.["trg-prime"]?.grantedSpecialistSkills ?? ""]), [
  ["Counterwatcher", "Check the Tail, Turn the Watch", "", ""], ["Dreamwalker", "Dreamwalk", "", "Dream Lore"], ["Eaveswalker", "Silent Ingress", "", ""],
  ["Entity Possessed", "Entity Control", "Prescience", ""], ["Falseface", "Never Break Character", "", ""], ["Language Master", "Bridge Tongue", "", ""],
  ["Lay Healer", "Sense Injury", "Transfer, Stabilise", ""], ["Misdirector", "Combat Glide", "", ""], ["Nightmare Warden", "Dream Vigil, Dreamguard", "", "Dream Lore"],
  ["Pathfinder", "Expedition Expertise", "", ""], ["Seamwalker", "Threshold Sense, Pass the Seam", "", "Threshold Lore"], ["Shadebound", "Shadow Projection", "", ""],
  ["Shadow Ethereal", "Shadow Bond", "", ""], ["Sleuth", "Casework", "", "Investigation Lore"]]);
equal("C11 Entity Possessed: Prescience innate, +1 Conviction", [F("Entity Possessed").flags["trg-prime"].grantInnate, F("Entity Possessed").flags["trg-prime"].convictionPool, F("Premonitory Instinct").flags["trg-prime"].grantInnate], [true, 1, true]);
ok("C12 every granted ability exists (here, Block 3's or Block 4's)", archetypes.every((d) => String(d.system.grantedAbilities).split(",").map((s) => s.trim()).filter(Boolean).every((n) => A(n))));
equal("C13 the archetype names a trait reads (hyphens, run-together words)", [/* RE-SCOPED AT 0.9.0: Block 7b builds it, with the hyphenated trait read */ F("Bleeding Precision")?.system.traits ?? "7b", F("Stand Between").system.traits, F("Dream Seal").system.traits, F("Draw Out Affliction").system.traits, F("Manifested Aspect").system.traits],
  ["Knife Fighter", "Dream, Focus, Mental, Nightmare Warden", "Dream, Ethereal, Nightmare Warden, Warding", "Ethereal, Focus, Healing, Lay Healer", "Entity Possessed, Focus"]);
equal("C14 tiers on the archetypes", ["Counterwatcher", "Dreamwalker", "Pathfinder", "Dabbler"].map((n) => F(n).system.traits), ["Expert", "Adept, Expert", "Expert, Martial", ""]);
ok("C15 Focus abilities and feats carry one use", ["Never Break Character", "Dreamguard", "Pass the Seam", "Shadow Projection"].every((n) => A(n).system.usesPerDay === "1") && ["Stand Between", "Walk the Shadow", "Manifested Aspect", "Whispered Counsel", "Draw Out Affliction", "Share the Burden", "Mind Palace", "Psychometric Reading", "Fallback Identity", "Memory-Slip Touch"].every((n) => F(n).system.usesPerDay === "1"));
ok("C16 the conditionals are ones the core reads", await (async () => {
  const CO = await core("module/conditionals.mjs");
  return feats.flatMap((d) => (d.flags?.["trg-prime"]?.conditionals ?? []).map((c) => [d.name, c])).filter(([n]) => C.FEATS_B7A.some((f) => f.name === n)).every(([n, c], i) => CO.normaliseConditional(c, { name: n }, i, {}));
})());
ok("C17 no duplicate names in the feats pack", new Set(feats.map((d) => d.name)).size === feats.length);

/* P — the pure rules */
const P = await imp("module/block7a.mjs");
const { resolveDegree } = await core("module/dice/resolution.mjs");
equal("P1 Eaveswalker: half the land Speed (to 5 feet); Rooftop Runner: all of it", [P.eaveswalkerClimb(30), P.eaveswalkerClimb(25), P.eaveswalkerClimb(35), P.eaveswalkerClimb(30, true)], [15, 10, 15, 30]);
equal("P2 Entity Control: level × 5 temporary HP, a minute, an hour", [P.entityTempHP(4), P.ENTITY_CONTROL_SECONDS, P.ENTITY_TEMP_SECONDS], [20, 60, 3600]);
equal("P3 Whispered Counsel: +2 against the same DC", [P.whisperedDegree({ total: 13, dc: 15, resolveDegree }), P.whisperedDegree({ total: 8, dc: 15, resolveDegree }), P.whisperedDegree({ total: 13, dc: null, resolveDegree })], [resolveDegree(0).key, resolveDegree(-5).key, null]);
equal("P3b on Recall Knowledge, Perception and Sense Motive failures only", [P.whisperedApplies({ failed: true, actionKey: "recallKnowledge" }), P.whisperedApplies({ failed: true, type: "skill", subject: "perception" }), P.whisperedApplies({ failed: true, type: "skill", subject: "stealth" }), P.whisperedApplies({ failed: false, type: "skill", subject: "perception" })], [true, true, false, false]);
equal("P4 Never Break Character (Q4): Critical→Success, Success→Partial, else stands", ["critical", "success", "partial", "failure", "fumble", "heroic"].map(P.neverBreakResult), ["success", "partial", null, null, null, "success"]);
equal("P4b offered on a failed cover check while covered", [P.neverBreakOffered({ degree: "failure", subject: "deception", covered: true }), P.neverBreakOffered({ degree: "fumble", subject: "deception", covered: true }), P.neverBreakOffered({ degree: "failure", subject: "deception", covered: false }), P.neverBreakOffered({ degree: "partial", subject: "deception", covered: true })], [true, true, false, false]);
{
  const s = P.turnTheWatchRows("success", "A.1", "Kel"); const pa = P.turnTheWatchRows("partial", "A.1");
  equal("P5 Turn the Watch: +2 to Stealth and Deception for 10 minutes; Partial, the next one", [s.seconds, s.rows.map((r) => [r.value, r.when.subjects[0], r.when.targetUuids[0], Boolean(r.oneShot)]), pa.seconds, pa.oneOfThem, P.turnTheWatchRows("failure", "A.1")],
    [600, [[2, "stealth", "A.1", false], [2, "deception", "A.1", false]], 0, true, null]);
}
equal("P6 Bridge Tongue: once per 10 minutes; 10 minutes or 1 minute", [P.bridgeReady(null, 0), P.bridgeReady(0, 599), P.bridgeReady(0, 600), P.bridgeSeconds("critical"), P.bridgeSeconds("success"), P.bridgeSeconds("partial")], [true, false, true, 600, 60, 0]);
equal("P7 Dream Vigil: one creature at 60 feet; Widened, Class Bonus (minimum 2) at 120", [P.vigilCapacity(3), P.vigilCapacity(1, true), P.vigilCapacity(4, true), P.vigilRange(), P.vigilRange(true)], [1, 2, 4, 60, 120]);
equal("P8 Stand Between: up to twice your level; Dreamguard: the Dreamscape's Level", [P.standBetweenCap(3, 10), P.standBetweenCap(3, 4), P.dreamguardCost(7)], [6, 4, 7]);
equal("P9 Dream Shaper: Subtle 0, Practical 0, Major 3, Fundamental 8", [0, 2, 5, 10].map((m) => P.shapedScaleModifier(m, 2)), [0, 0, 3, 8]);
equal("P10 Stitch the Seam: one state either way; durations", [P.stitchedState("thin", "reinforce"), P.stitchedState("thin", "loosen"), P.stitchedState("latent", "reinforce"), P.stitchedState("breached", "loosen"), P.stitchPlan("critical", "loosen"), P.stitchPlan("success"), P.stitchPlan("partial", "reinforce"), P.stitchPlan("failure")],
  ["latent", "open", null, null, { shift: true, seconds: 3600 }, { shift: true, seconds: 600 }, { shift: false, stable: true, seconds: 60 }, null]);
equal("P11 Pass the Seam: Thin only; Lead Through: one, or Class Bonus at Planes 10", [P.passSeamRefusal("thin"), Boolean(P.passSeamRefusal("latent")), Boolean(P.passSeamRefusal("open")), P.leadThroughCount(6, 4), P.leadThroughCount(9, 4), P.leadThroughCount(10, 4)], [null, true, true, 1, 1, 4]);
equal("P12 the Detached Shadow: 60 feet (Long: 120), Speed (Long: twice)", [P.shadowRange(), P.shadowRange(true), P.shadowMove(25), P.shadowMove(25, true), P.SHADOW_SECONDS], [60, 120, 25, 50, 60]);
equal("P13 grid distance: straight, and alternating diagonals", [P.gridFeet({ x: 0, y: 0 }, { x: 600, y: 0 }), P.gridFeet({ x: 0, y: 0 }, { x: 200, y: 200 }), P.gridFeet({ x: 0, y: 0 }, { x: 300, y: 300 })], [30, 15, 20]);
equal("P14 Share the Burden: up to your level", [P.shareCap(5, 12), P.shareCap(5, 3)], [5, 3]);
equal("P15 Draw Out Affliction's results", [P.DRAW_OUT.critical, P.DRAW_OUT.success, P.DRAW_OUT.fumble], [{ ends: true, transfer: false }, { ends: true, transfer: true }, { ends: false, exposed: true }]);
equal("P16 Memory-Slip: refused within a minute of damage", [P.memorySlipRefusal(null, 10), Boolean(P.memorySlipRefusal(0, 59)), P.memorySlipRefusal(0, 60)], [null, true, null]);

/* W — the workflow and its hooks */
const W = read("module/block7a-workflow.mjs");
const DW = read("module/dreamscape-workflow.mjs");
const DS = read("module/dreamscape.mjs");
ok("W1 Stand Between and Dreamguard on the dream form's damage", /const left = await B7\.beforeDreamDamage\(actor, amount, state\);/.test(DW) && /if \(out\.defeated && await B7\.dreamguardHolds\(actor, state, profile\)\) \{\s*await writeDreamHP\(actor, state, \{ hp: 1/.test(DW));
ok("W2 Dream Shaper: the scale's modifier less 2, minimum 0", /Math\.max\(0, scale\.modifier - Math\.max\(0, Math\.trunc\(Number\(scaleReduction\) \|\| 0\)\)\)/.test(DS) && /shapeDC\(profile, form\.scale, resistDCs, own\(actor, "Dream Shaper"\) \? 2 : 0\)/.test(DW));
{
  const { shapeDC } = await imp("module/dreamscape.mjs");
  const prof = { level: 5, dc: null, stability: "stable" };
  const plain = (k) => shapeDC(prof, k)?.modified; const shaped = (k) => shapeDC(prof, k, [], 2)?.modified;
  equal("W2b Dream Shaper through the real shapeDC", ["subtle", "practical", "major", "fundamental"].map((k) => shaped(k) - plain("subtle")), [0, 0, 3, 8]);
}
ok("W3 Oneiric Resolve on Wake Yourself and Nightmare Backlash", (DW.match(/if \(own\(actor, "Oneiric Resolve"\)\) modifiers\.push\(\{ label: "Oneiric Resolve", value: 2, type: "circumstance" \}\);/g) ?? []).length === 2);
ok("W4 Lucid Instinct and Lucid Guide: a free Test the Dream with +2", /export async function freeTestTheDream\(actor, \{ label = "", value = 2, ignoreLock = false \} = \{\}\)/.test(DW) && /if \(extra\?\.value\) modifiers\.push\(\{ label: extra\.label, value: extra\.value, type: extra\.type \?\? "circumstance" \}\);/.test(DW) && /freeTestTheDream\(await fromUuid\(actorUuid\), \{ label, value: LUCID_BONUS, ignoreLock: Boolean\(ignoreLock\) \}\)/.test(W));
const B1 = read("module/block1-automations.mjs");
ok("W5 Falseface and Supporting Papers on Establish Cover's card", /has\("Falseface"\)/.test(B1) && /has\("Supporting Papers"\)/.test(B1));
const B3 = read("module/block3-workflow.mjs");
ok("W6 a Pathfinder's Expedition Expertise is the chosen class skill alone", /if \(!explorer && own\(actor, "Pathfinder"\)\) \{[\s\S]{0,300}await item\.setFlag\(MODULE_ID, SKILLS_FLAG, \[pathSkill\]\);/.test(B3));
ok("W7 Entity Control holds at 0 (core 3.721.54) with temporary HP and the 1-minute effect", /return \{ held: true, label: "Entity Control"/.test(W) && /"system\.resources\.hp\.temp": Math\.max\(now, temp\)/.test(W) && /seconds: ENTITY_CONTROL_SECONDS/.test(W) && /kind: "advantage", label: "Entity Control", scope: "Will saves"/.test(W));
ok("W8 Share the Burden: a reaction (Focus), within 30 feet, never passed on again", /sharing\.has\(actor\.id\)/.test(W) && /feetBetween\(tokenOf\(a\), mine\) <= 30/.test(W) && /return \{ taken: take \};/.test(W) && /amount: take, type: [^\n]*ignoreDefences: true/.test(W));
{
  const M = await imp("module/block7a-workflow.mjs");
  const actor = { items: [{ name: "Knife Fighter" }] };
  equal("W9 Knife Fighter: +1 class AB and 2 precision with a knife, nothing with a sword", [M.knifeFighterEnhancement({ system: { group: "Knife" } }, actor), M.knifeFighterEnhancement({ system: { group: "Blade" } }, actor), M.knifeFighterEnhancement({ system: { group: "Knife" } }, { items: [] })],
    [{ label: "Knife Fighter", attack: 1, attackType: "class", precision: 2 }, null, null]);
  equal("W10 Entity Possessed's free archetype pick", [M.entityPossessedPicks({ items: [{ name: "Entity Possessed" }] }), M.entityPossessedPicks({ items: [] })], [{ label: "Entity Possessed (a free archetype)", archetype: 1 }, null]);
  equal("W11 the four actions: keys, skills, cost, the feat each needs", M.ACTIONS_B7A.map((a) => [a.key, a.skills.join("/"), a.apCost, a.requiresFeat]),
    [["dsCheckTheTail", "perception/senseMotive", "1 minute", "Check the Tail"], ["dsCheckTheTailQuick", "perception/senseMotive", "3", "Rapid Appraisal"], ["dsTurnTheWatch", "deception", "2", "Turn the Watch"], ["dsBridgeTongue", "linguistics", "1", "Bridge Tongue"]]); // re-scoped at 0.11.0: "N AP" is "N" to the core
  ok("W11b their result rows are the book's", M.ACTIONS_B7A.every((a) => ["critical", "success", "partial", "failure", "fumble"].every((d) => a.outcomes[d] && JSON.parse(read("tools/content/book-text-block7.json")).entries[{ dsBridgeTongue: "Bridge Tongue", dsTurnTheWatch: "Turn The Watch" }[a.key] ?? "Check The Tail"].lines.some((l) => l.endsWith(a.outcomes[d])))));
  ok("W12 the Detached Shadow is not a creature: damage does nothing", (await M.SHADOW_ROUTE.damage()).case === "detached-shadow");
  {
    // L1 (live, 15 December): feats created together sync one at a time, so the climb and the sight are granted once.
    const effects = [];
    const items = [{ name: "Eaveswalker", getFlag: () => null }, { name: "Shadebound", type: "feat", getFlag: () => null }];
    let creates = 0;
    const actor = {
      uuid: "Actor.L1", isOwner: true, effects, items,
      system: { combat: { movement: { land: { base: 30 } } } },
      createEmbeddedDocuments: async (kind, docs) => { creates += 1; await new Promise((r) => setTimeout(r, 5)); for (const d of docs) (kind === "Item" ? items : effects).push({ ...d, id: `x${creates}`, changes: d.changes ?? d.system?.changes, getFlag: (m, k) => d.flags?.[m]?.[k] }); return docs; },
      deleteEmbeddedDocuments: async () => []
    };
    const prev = globalThis.game;
    globalThis.game = { ...(prev ?? {}), trgPrime: { modules: { helpers: { createEffectsOn: (a, docs) => a.createEmbeddedDocuments("ActiveEffect", docs) } } }, packs: { get: () => ({ getIndex: async () => [{ name: "Darkvision", _id: "dv" }], getDocument: async () => ({ toObject: () => ({ name: "Darkvision", type: "ability", flags: {} }) }) }) } };
    try { await Promise.all([M.syncB7a(actor), M.syncB7a(actor), M.syncB7a(actor)]); } catch (e) { failures.push(`L1 threw — ${e.message}`); }
    globalThis.game = prev;
    equal("L1 three syncs at once: one climb, one Darkvision", [effects.length, items.filter((i) => i.name === "Darkvision").length], [1, 1]);
  }
  ok("L2 distances read the token's stored position (not the animating one), and a creature's own token is never its Detached Shadow", /const at = \(t\) => \{ const d = t\.document \?\? t; return \{ x: d\._source\?\.x \?\? d\.x, y: d\._source\?\.y \?\? d\.y \}; \};/.test(W) && /\.find\(\(t\) => !t\.document\?\.getFlag\?\.\("trg-dreams-and-shadows", "shadowOf"\)\)/.test(W));
  equal("L3 the Detached Shadow is not a creature to the core (moves freely, blocks and flanks nobody)", [M.isShadowToken({ getFlag: (m, k) => (m === "trg-dreams-and-shadows" && k === "shadowOf" ? "Actor.x" : undefined) }), M.isShadowToken({ getFlag: () => undefined }), /api\.registerNonCreatureTokens\?\.\("ds-detached-shadow", isShadowToken, moduleId\);/.test(read("module/registration.mjs"))], [true, false, true]);
  ok("L4 Draw Out Affliction offers a poison, disease or curse, or a Mental condition by the core's trait (Graham's ruling, 15 December 2026), and no other condition", /const mental = \(e\) => Array\.from\(e\.statuses \?\? \[\]\)\.some\(\(s\) => h\(\)\.conditionHasTrait\?\.\(s, "mental"\)\);/.test(W)
    && /filter\(\(e\) => !e\.disabled && \(afflictionLike\(e\) \|\| mental\(e\)\)\)/.test(W) && !/e\.statuses\?\.size\)\)/.test(W));
  const names = Object.keys(M.B7A_AUTOMATIONS);
  ok("W13 every Use button is named for a 7a feat or ability", names.every((n) => [...C.FEATS_B7A, ...C.ABILITIES_B7A, ...C.ARCHETYPE_NAMES_B7.map((name) => ({ name }))].some((d) => d.name.toLowerCase() === n)), names.filter((n) => ![...C.FEATS_B7A, ...C.ABILITIES_B7A, ...C.ARCHETYPE_NAMES_B7.map((name) => ({ name }))].some((d) => d.name.toLowerCase() === n)).join(", "));
}
const S = read("scripts/dreams-and-shadows.mjs");
ok("W14 the entry script requires core 3.721.54 (0.8.1: 3.721.56) and wires Block 7a's hooks", /REQUIRED_SYSTEM = "3\.721\.(?:5[4-9]|6[0-9]|109)"/.test(S)
  && ["trgPrimeActionResolved", "updateCombat", "trgPrimeDailyPreparation", "createItem", "deleteItem", "deleteActiveEffect", "updateWorldTime", "updateToken"].every((hk) => new RegExp(`Hooks\\.on\\("${hk}", \\([^)]*\\) => \\{ on[A-Za-z]*B7a`).test(S))
  && /onDreamStateChanged\(actor, \{ sceneId: before \}, now\)/.test(S) && /bindCardButtonsB7a\(message, html\)/.test(S));

/* G — registration against a recording API */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent, ARCHETYPES_B7A } = await imp("module/registration.mjs");
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  equal("G1 the 17 archetypes registered, with the classes and tiers five open", of("registerArchetype").map((c) => c[1]).filter((n) => C.ARCHETYPE_NAMES_B7.includes(n)).sort(), [...C.ARCHETYPE_NAMES_B7].sort());
  equal("G1b the five", Object.entries(ARCHETYPES_B7A).filter(([, s]) => s.classGrants).map(([n, s]) => [n, s.classGrants[0], s.tierGrants.join("/")]),
    [["Dabbler", "Dilettante", "Adept/Expert"], ["Mentalist", "Mindweaver", "Adept"], ["Misdirector", "Vexblade", "Expert"], ["Pathfinder", "Explorer", "Expert/Martial"], ["Shadow Ethereal", "Nightblade", "Adept/Expert"]]);
  equal("G2 the class-skill grants", of("registerClassSkillGrant").map((c) => [c[1].name, c[1].flag, c[1].options.length]).filter(([n]) => ["dabbler", "mentalist", "misdirector", "pathfinder", "shadow ethereal"].includes(n)),
    [["dabbler", "dsDabblerSkill", 26], ["mentalist", "dsMentalistSkill", 4], ["misdirector", "dsMisdirectorSkill", 2], ["pathfinder", "dsPathfinderSkill", 5], ["shadow ethereal", "dsShadowEtherealSkill", 2]]);
  // 1.0.2 (Graham, 28 December 2026): the archetypes that ask for a choice ask it.
  const casting = Object.fromEntries(of("registerArchetypeCasting").map((c) => [c[1], c[2]]));
  equal("G2b the cantrips are the core's archetype casting", Object.entries(casting).map(([n, s]) => [n, s.tradition, s.dailyCantrips]).sort(), [["Dabbler", "any", 1], ["Mentalist", "ethereal", 2]]);
  const B = await imp("module/block7a-workflow.mjs");
  const granted = of("registerClassSkillGrant").map((c) => c[1]);
  equal("G2c every archetype with a class skill to choose asks for it", Object.entries(B.CHOICE_ARCHETYPES).map(([n, s]) => [n.toLowerCase(), s.flag]).sort(), granted.map((x) => [x.name, x.flag]).sort());
  const before = [globalThis.game, globalThis.trgAsked]; const asked = [];
  globalThis.game = { user: { id: "me" }, trgPrime: { modules: { helpers: { useClassSkillGrant: async (a, i) => asked.push(`skill:${i.name}`), runArchetypeCasting: async (a, i) => asked.push(`cantrips:${i.name}`) } } } };
  const holder = { documentName: "Actor", type: "character", items: [] };
  const taken = (name, more = {}) => ({ type: "feat", name, parent: holder, ...more });
  for (const name of Object.keys(B.CHOICE_ARCHETYPES)) await B.B7A_AUTOMATIONS[name.toLowerCase()].use(holder, taken(name));
  equal("G2d each has a Use that asks it, and the two casters' cantrips", asked.splice(0).sort(), ["cantrips:Dabbler", "cantrips:Mentalist", ...Object.keys(B.CHOICE_ARCHETYPES).map((n) => `skill:${n}`)].sort());
  await B.onArchetypeTakenB7a(taken("Mentalist"), {}, "me");
  equal("G2e and it is asked when taken", asked.splice(0), ["skill:Mentalist", "cantrips:Mentalist"]);
  await B.onArchetypeTakenB7a(taken("Mentalist"), {}, "other"); await B.onArchetypeTakenB7a(taken("Sleuth"), {}, "me"); await B.onArchetypeTakenB7a(taken("Mentalist", { parent: { documentName: "Actor", type: "npc" } }), {}, "me");
  equal("G2f of the one who took it, for a character, and only these", asked, []);
  globalThis.game = before[0];
  ok("G2g the hook is wired", /createItem[^\n]*onArchetypeTakenB7a\(/.test(read("scripts/dreams-and-shadows.mjs")) && /ready[^\n]*repairDailyCantripsB7a\(/.test(read("scripts/dreams-and-shadows.mjs")));
  const old = { id: "s1", type: "spell", name: "Guidance", flags: { "trg-dreams-and-shadows": { dailyCantrip: "Mentalist" } } };
  const fix = B.dailyCantripRepair(old, [{ id: "f1", type: "feat", name: "Mentalist" }]);
  ok("G2h an older cantrip is no longer innate, and is the feat's", fix?.["system.innate"] === false && fix["flags.trg-prime.archetypeCantrip"].source === "mentalist" && fix["flags.trg-prime.grantedBy"].sourceId === "f1" && B.dailyCantripRepair(old, []) === null && B.dailyCantripRepair({ ...old, flags: {} }, []) === null);
  equal("G3 Language Master supersedes the core's (core 3.721.54)", of("registerSupersededFeats").map((c) => c[1]), [["Language Master"]]);
  ok("G4 Entity Possessed's free pick, Knife Fighter's weapon, Entity Control's offer, Share the Burden, the shadow's route",
    of("registerFeatPickBonus").some((c) => c[1] === "ds-entity-possessed") && of("registerWeaponEnhancement").some((c) => c[1] === "ds-knife-fighter")
    && of("registerUnconsciousOffer").some((c) => c[1] === "ds-entity-control" && typeof c[2].offer === "function" && typeof c[2].applies === "function")
    && of("registerDamageShare").some((c) => c[1] === "ds-share-the-burden") && of("registerDamageRoute").some((c) => c[1] === "ds-detached-shadow"));
  ok("G5 the actions and the reactions", of("registerSkillActions").some((c) => c[1].some((a) => a.key === "dsTurnTheWatch")) && ["ds-never-break-character", "ds-whispered-counsel"].every((k) => of("registerCheckReaction").some((c) => c[1] === k)));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.8.0 on core 3.721.54, 0.8.1 on 3.721.56 or 0.9.0 on 3.721.57, in both places", [["0.8.0", "3.721.54"], ["0.8.1", "3.721.56"], ["0.9.0", "3.721.57"], ["0.9.1", "3.721.57"], ["0.10.0", "3.721.58"], ["0.11.0", "3.721.59"], ["0.11.1", "3.721.59"], ["0.12.0", "3.721.59"], ["0.13.0", "3.721.59"], ["0.14.0", "3.721.63"], ["0.15.0", "3.721.64"], ["1.0.0-rc.1", "3.721.65"], ["1.0.0", "3.721.65"], ["1.0.1", "3.721.65"], ["1.0.3", "3.721.109"], ["1.0.10", "3.721.109"]].some(([v, c]) => m.version === v && m.relationships.systems[0].compatibility.minimum === c && JSON.parse(read("package.json")).version === v));
  ok("M3 0.8.1's notes and changelog (the Mental conditions)", /Mental/.test(read("docs/releases/0.8.1.md")) && /## 0\.8\.1/.test(read("CHANGELOG.md")));
  ok("M2 the release notes and the changelog", fs.existsSync(path.join(ROOT, "docs/releases/0.8.0.md")) && /archetype/i.test(read("docs/releases/0.8.0.md")) && /## 0\.8\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /Graham's rulings — 15 December 2026/.test(read("docs/blocks/BLOCK7_AUDIT.md")) && /Silent Ingress/.test(read("docs/blocks/BLOCK7_AUDIT.md")));
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.log(`verify-block7a: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block7a: ${checks} checks — all green.`);
