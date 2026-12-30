#!/usr/bin/env node
/**
 * verify-block10 — Dreams & Shadows Block 10: Chapter 6, Gear.
 *
 * Holds the shipped weapons, armour, gear and poisons to the book's tables
 * and text (book-text-block10.json, cut by extract-book-block10.py), drives
 * the poison stage reader against every printed stage, and checks the packs,
 * the trait and the manifest.
 *
 * Audit and rulings: docs/blocks/BLOCK10_AUDIT.md (Graham, 16 December 2026).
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

const C = await imp("tools/content/block10.mjs");
const PS = await imp("tools/content/poison-stages.mjs");
const B = JSON.parse(read("tools/content/book-text-block10.json"));

/* C — the content as shipped */
equal("C1 11 weapons, 3 armours, 20 pieces of gear, 50 poisons", [B.weapons.length, B.armour.length, B.gear.length, B.poisons.length], [11, 3, 20, 50]);
{
  const packs = { "ds-weapons": C.WEAPONS_B10, "ds-armour": C.ARMOUR_B10, "ds-alchemical": C.POISONS_B10 };
  for (const [pack, built] of Object.entries(packs)) {
    const shipped = docs(pack);
    ok(`C2 ${pack} holds exactly what the content builds`, shipped.length === built.length && built.every((d) => shipped.some((s) => s._id === d._id && same(s, d))));
  }
  const gear = docs("ds-gear");
  ok("C2 ds-gear holds Block 1's Charted Route and the 20 pieces of gear", gear.length === 21 && C.GEAR_B10.every((d) => gear.some((s) => s._id === d._id && same(s, d))) && gear.some((s) => s.name === "Charted Route"));
}
{
  const bad = B.weapons.filter((w) => {
    const d = C.WEAPONS_B10.find((x) => x.name === w.name)?.system;
    return !d || d.damage !== w.damage || d.damageType !== w.damageType || d.fumbleDC !== w.fumbleDC || d.group !== w.group || d.category !== w.category
      || d.traits !== w.traits || d.itemLevel !== w.level || d.price !== C.gp(w.price) || d.weight !== C.pounds(w.weight) || d.size !== { T: "tiny", S: "small", M: "medium" }[w.size];
  });
  ok("C3 every weapon carries its printed row (damage, type, size, FDC, weight, group, category, traits, level, price)", !bad.length, bad.map((w) => w.name).join(", "));
  equal("C4 AR from the traits; a dart is thrown first", C.WEAPONS_B10.map((w) => [w.name, w.system.armourRending, w.system.attackMode]).filter(([, ar, mode]) => ar || mode !== "melee"), [["Stiletto", 1, "melee"], ["Climber's Pick", 1, "melee"], ["Throwing Needle", 0, "thrown"]]);
  { const d = C.WEAPONS_B10.find((w) => w.name === "Roosthook").system.description; // re-scoped at 1.0.0: Graham's text, 17 December 2026
    ok("C5 Q3: the Roosthook carries the text Graham supplied, not the Memory Staff's", d.includes("compact weapon of Corveth origin") && d.includes("opponent’s limbs") && d.includes("otherwise inaccessible locations.") && !/hardwood or metal-cored staff/.test(d), d.slice(0, 80)); }
  ok("C6 every other weapon's description is the book's", C.WEAPONS_B10.filter((w) => w.name !== "Roosthook").every((w) => w.system.description === `<p>${B.weapons.find((b) => b.name === w.name).description.join("</p>\n<p>")}</p>`));
  ok("C7 weights read ½ and ¼ as numbers", C.pounds("½ lb") === 0.5 && C.pounds("¼ lb") === 0.25 && C.pounds("2 lbs") === 2 && C.gp("1,135 gp") === 1135);
}
{
  const a = Object.fromEntries(C.ARMOUR_B10.map((d) => [d.name, d.system]));
  equal("C8 armour: category, DR, ACP, max Dex, HP, speed, weight, level, price, traits", Object.entries(a).map(([n, s]) => [n, s.category, s.dr, s.penalty, s.maxDexBonus, s.hp.max, s.speedPenalty, s.weight, s.itemLevel, s.price, s.traits]),
    [["Concealed Jack", "Light", 1, 0, 7, 20, 0, 8, 1, 125, "Discreet"], ["Scout Harness", "Light", 1, 0, 6, 25, 0, 9, 1, 140, "-"], ["Hidden Mail", "Medium", 3, -2, 5, 35, 0, 18, 2, 300, "Metal, Discreet"]]);
  ok("C9 the Discreet rule rides with the two Discreet armours, and only them", ["Concealed Jack", "Hidden Mail"].every((n) => a[n].description.includes("Discreet armour is constructed to resemble ordinary clothing")) && !a["Scout Harness"].description.includes("Discreet armour"));
  equal("C10 Hidden Mail is metal", a["Hidden Mail"].material, "Metal");
}
{
  const g = Object.fromEntries(C.GEAR_B10.map((d) => [d.name, d]));
  ok("C11 every piece of gear carries its printed size, level, price and weight, and the book's description", B.gear.every((b) => { const s = g[b.name]?.system; return s && s.itemSize === b.size && s.itemLevel === b.level && s.price === C.gp(b.price) && s.weight === C.pounds(b.weight) && s.description === `<p>${b.description.join("</p>\n<p>")}</p>`; }));
  equal("C12 F6: the Folding Grapnel is a grappling hook; the Trapmaker's Roll has 10 uses", [g["Folding Grapnel"].flags["trg-prime"].goodsUse, g["Trapmaker's Roll"].system.uses], ["grapplingHook", { value: 10, max: 10 }]);
  const rows = (d) => d.flags?.["trg-prime"]?.conditionals ?? [];
  const all = [...C.GEAR_B10, ...C.WEAPONS_B10, ...C.ARMOUR_B10].flatMap((d) => rows(d).map((r) => [d.name, r.value, r.type, JSON.stringify(r.when), r.auto]));
  equal("C13 F5: the kits' bonuses, ticked on the check", all, [
    ["Cartographer's Field Case", 1, "item", JSON.stringify({ actions: ["dsChartRoute"] }), false],
    ["Cipher Wheel", 2, "item", JSON.stringify({ checkTypes: ["skill"], subjects: ["linguistics"] }), false],
    ["Dream Analyst's Case", 2, "item", JSON.stringify({ actions: ["dsInterpretDream"] }), false],
    ["Forgery Case", 2, "item", JSON.stringify({ actions: ["createForgery"] }), false],
    ["Listening Cone", 2, "item", JSON.stringify({ checkTypes: ["skill"], subjects: ["perception"] }), false],
    ["Mirror Probe", -2, "circumstance", JSON.stringify({ checkTypes: ["skill"], subjects: ["perception"] }), false],
    ["Surveillance Kit", 2, "item", JSON.stringify({ actions: ["dsSurveillance"] }), false],
    ["Threshold Surveyor's Frame", 2, "item", JSON.stringify({ actions: ["dsFindTheSeam"] }), false],
    ["Climber's Pick", 1, "item", JSON.stringify({ actions: ["climb"] }), false],
    ["Scout Harness", 1, "item", JSON.stringify({ checkTypes: ["skill", "save"] }), false]
  ]);
}

/* P — the poisons */
{
  const byName = (n) => C.POISONS_B10.find((p) => p.name.toUpperCase() === n);
  const bad = B.poisons.filter((p) => {
    const d = byName(p.name);
    const s = d?.system;
    const delivery = /(INGESTED|INJURY|CONTACT|INHALED)/.exec(p.traits)[1].toLowerCase();
    return !d || s.itemLevel !== p.level || s.price !== C.gp(p.price) || s.uses !== 1 || s.weight !== 0
      || s.traits !== `Alchemical Consumable ${delivery[0].toUpperCase()}${delivery.slice(1)} Poison`
      || d.flags["trg-prime"].consumable.affliction.delivery !== delivery || d.flags["trg-prime"].alchemical.delivery !== delivery
      || d.flags["trg-prime"].consumable.hands !== Number(/held in (\d)/.exec(p.usage)[1])
      || s.description !== [...p.description, p.stages].join("\n\n");
  });
  ok("P1 every poison carries its printed level, price, delivery, hands and text (the stage line last, as the core's poisons print it)", !bad.length, bad.map((p) => p.name).join(", "));
  const acts = C.POISONS_B10.map((p) => [p.name, p.system.activation]);
  ok("P2 activation as printed, but Q4: Gravebell Resin is 1 AP", acts.every(([n, a]) => n === "Gravebell Resin" ? a === "Interact (1 AP)" : a === B.poisons.find((b) => b.name.toUpperCase() === n.toUpperCase()).activate) && B.poisons.find((b) => b.name === "GRAVEBELL RESIN").activate === "Interact (2 AP)");
  ok("P3 the reader's working note is not shipped, nor the reader's notes field", C.POISONS_B10.every((p) => p.flags["trg-prime"].consumable.affliction.stages.every((s) => !("unread" in s)) && !("notes" in p.flags["trg-prime"].consumable.affliction)));
  ok("P4 the Design Note is the book's to the reader, not Assassin's Eclipse's text", !byName("ASSASSIN'S ECLIPSE").system.description.includes("Design Note"));

  // Every printed stage, held to what the reader made of it.
  const problems = [];
  for (const p of B.poisons) {
    const aff = byName(p.name).flags["trg-prime"].consumable.affliction;
    const printed = [...p.stages.matchAll(/Stage (\d+) ([^;]+?)(?=; Stage|\.\s+[A-Z]|$)/g)].map((m) => m[2]);
    if (aff.stages.length !== printed.length) { problems.push(`${p.name}: ${aff.stages.length} stages for ${printed.length}`); continue; }
    if (aff.incubation !== /Incubation ([^;]+)/.exec(p.stages)[1] || aff.duration !== /Duration ([^;]+)/.exec(p.stages)[1]) problems.push(`${p.name}: incubation or duration`);
    printed.forEach((text, i) => {
      const s = aff.stages[i];
      const dmg = (/(\d*d\d+) poison damage/.exec(text) ?? [])[1] ?? "";
      if (s.damage !== dmg) problems.push(`${p.name} ${i + 1}: damage ${s.damage} for ${dmg}`);
      if (s.critical !== /poison critical/.test(text)) problems.push(`${p.name} ${i + 1}: critical`);
      if (!s.interval) problems.push(`${p.name} ${i + 1}: no interval`);
      for (const c of s.conditions) {
        const word = c.key === "flatFooted" ? "flat-footed" : c.key === "bleeding" ? "bleed damage" : c.key;
        if (!text.includes(word)) problems.push(`${p.name} ${i + 1}: ${c.key} not printed`);
        if (c.value !== undefined && typeof c.value === "number" && !new RegExp(`${word} ${c.value}\\b`).test(text)) problems.push(`${p.name} ${i + 1}: ${c.key} ${c.value}`);
      }
      const named = ["blinded", "confused", "dazed", "dazzled", "deafened", "fatigued", "flat-footed", "frightened", "paralyzed", "sickened", "slowed", "unconscious", "weakened"].filter((w) => new RegExp(`\\b${w}\\b`).test(text));
      const parsed = s.conditions.map((c) => (c.key === "flatFooted" ? "flat-footed" : c.key)).filter((k) => k !== "bleeding");
      const after = /after waking/.test(text) ? ["fatigued"] : [];
      const missing = named.filter((w) => !parsed.includes(w) && !after.includes(w));
      if (missing.length) problems.push(`${p.name} ${i + 1}: unread ${missing.join(", ")}`);
    });
  }
  ok("P5 every printed stage is read whole: its damage, its critical, every condition and its value, and an interval", !problems.length, problems.slice(0, 6).join("; "));

  const own = C.POISONS_B10.flatMap((p) => p.flags["trg-prime"].consumable.affliction.stages.map((s, i) => [p.name, i + 1, s.interval, s.conditions.filter((c) => c.duration).map((c) => `${c.key}:${c.duration}`)])).filter((r) => r[3].length);
  equal("P6 Q1 and F2: the conditions with their own durations (core 3.721.63), and F1/F3 the stage intervals beside them", own, [
    ["Assassin's Eclipse", 3, "1 round", ["paralyzed:1 round"]],
    ["Dream-Eater Distillate", 3, "1d6 rounds", ["unconscious:1d6 minutes"]],
    ["Dreamless Draught", 3, "1d6 hours", ["unconscious:2d6 hours"]],
    ["False Dawn Draught", 3, "1 minute", ["confused:1 round"]],
    ["False Moon Elixir", 2, "1 minute", ["confused:1 round"]],
    ["False Moon Elixir", 3, "1 minute", ["confused:1 round"]],
    ["Foxglove Mirage", 3, "1 minute", ["confused:1 round"]],
    ["Last Whisper", 3, "1d4 rounds", ["unconscious:1d6 rounds"]],
    ["Memory Moth Dust", 3, "1 round", ["confused:1 round"]],
    ["Mirror Wasp Venom", 2, "1 round", ["confused:1 round"]],
    ["Mirror Wasp Venom", 3, "1 round", ["confused:1 round"]],
    ["Night Tyrant Venom", 3, "1 round", ["paralyzed:1 round"]],
    ["Pale Judge Venom", 3, "1 round", ["paralyzed:1 round"]],
    ["Silkgrave Venom", 3, "1 round", ["paralyzed:1 round"]],
    ["Umber Scorpion Venom", 3, "1 round", ["paralyzed:1 round"]],
    ["Widow Queen Venom", 3, "1 round", ["paralyzed:1 round"]]
  ]);
  equal("P7 Q2: Black Lace Venom's bleed is Bleeding of a rolled die", byName("BLACK LACE VENOM").flags["trg-prime"].consumable.affliction.stages.map((s) => s.conditions), [[], [{ key: "bleeding", value: "1d4" }], [{ key: "bleeding", value: "1d6" }]]);
  equal("P8 F1: a dice bracket that ends a stage is its interval (Crow's Mercy)", byName("CROW'S MERCY").flags["trg-prime"].consumable.affliction.stages.map((s) => [s.interval, s.conditions]), [["1 hour", [{ key: "fatigued", value: 2 }]], ["1d4 hours", [{ key: "unconscious" }]], ["2d4 hours", [{ key: "unconscious" }]]]);
  equal("P9 F3: no closing bracket keeps the previous interval (Quietblood Oil 3)", byName("QUIETBLOOD OIL").flags["trg-prime"].consumable.affliction.stages[2].interval, "1 round");
}

/* R — the reader itself */
{
  equal("R1 the stage line and the sentences after it", PS.splitStageLine("Incubation 1 minute; Stage 1 unconscious (1d4 hours). Noise does not wake it"), { list: "Incubation 1 minute; Stage 1 unconscious (1d4 hours)", notes: "Noise does not wake it." });
  equal("R2 a stage read into damage, conditions, critical and interval", PS.readStage("6d6 poison damage, sickened 3, blinded and a poison critical (1 round)"), { effect: "6d6 poison damage, sickened 3, blinded and a poison critical", interval: "1 round", damage: "6d6", conditions: [{ key: "sickened", value: 3 }, { key: "blinded" }], critical: true, unread: [] });
  equal("R3 words no rule reads are left for the card", PS.readStage("unconscious (2d6 hours) and fatigued 2 after waking").unread, ["fatigued 2 after waking"]);
  ok("R4 F4: the sentences after the stages are kept in the description", ["Ordinary noise or jostling does not wake a creature rendered unconscious by Crow's Mercy", "does not count as natural sleep and does not by itself allow voluntary Dreamscape entry"].every((t) => C.POISONS_B10.some((p) => p.system.description.includes(t))));
}

/* M — trait, manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.14.0 on core 3.721.63 (0.15.0: 3.721.64), in both places", [["0.14.0", "3.721.63"], ["0.15.0", "3.721.64"], ["1.0.0-rc.1", "3.721.65"], ["1.0.0", "3.721.65"], ["1.0.1", "3.721.65"], ["1.0.3", "3.721.109"], ["1.0.10", "3.721.109"]].some(([v, c]) => m.version === v && m.relationships.systems[0].compatibility.minimum === c && JSON.parse(read("package.json")).version === v && m.download.includes(`/v${v}/`) && read("scripts/dreams-and-shadows.mjs").includes(`REQUIRED_SYSTEM = "${c}"`))); // re-scoped at 0.15.0
  equal("M2 the three new packs federate with the core's, and sit in the module's folder", ["ds-weapons", "ds-armour", "ds-alchemical"].map((n) => [n, m.packs.find((p) => p.name === n)?.flags?.["trg-prime"]?.extends, m.packFolders[0].packs.includes(n)]), [["ds-weapons", "weapons", true], ["ds-armour", "armour", true], ["ds-alchemical", "alchemical", true]]);
  ok("M3 F8: Discreet is registered as a trait", /export const TRAITS = Object\.freeze\(\["Dream", "Discreet"\]\);/.test(read("module/registration.mjs")));
  ok("M4 the rulings are on record", /Q1:\*\* "Core seam: own durations"/.test(read("docs/blocks/BLOCK10_AUDIT.md")) && /Q4:\*\* "1 AP like the others"/.test(read("docs/blocks/BLOCK10_AUDIT.md")));
  ok("M5 the release notes and the changelog", /Block 10/.test(read("docs/releases/0.14.0.md")) && /## 0\.14\.0/.test(read("CHANGELOG.md")));
}

if (failures.length) {
  console.log(`verify-block10: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block10: ${checks} checks — all green.`);
