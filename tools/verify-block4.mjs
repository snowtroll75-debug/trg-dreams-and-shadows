#!/usr/bin/env node
/**
 * verify-block4 — Dreams & Shadows Block 4: the Nightblade and the Dilettante
 * (Chapter 3).
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped
 * classes and abilities to it; drives the pure rules (block4.mjs) against the
 * book's words and Graham's rulings of 13 December 2026; reads the workflow
 * for where the rulings put things; registers the module against a recording
 * API.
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
const SUPPLIED = read("docs/supplied/starting-wealth-2026-12-13.md");
const suppliedWealth = (heading) => Object.fromEntries([...SUPPLIED.split(heading)[1].split(/\n\n/)[0].matchAll(/^\| ([^|]+?) \| (-?\d+) \|$/gm)].map((m) => [m[1], m[2]]));
const text = (html) => String(html).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
const plain = (s) => String(s).replace(/\*\*/g, "").replace(/<\/?sup>/g, "").replace(/\s+/g, " ").trim();
const DS = read("tools/inventory/ds.txt");

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b4-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block4.py")
  .replace("os.path.join(HERE, 'book-text-block4.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block4.json")), book);
equal("T2 the abilities, in the book's order", [book.Dilettante.order, book.Nightblade.order], [
  ["Jack of All Trades", "Current Obsession", "Versatility"],
  ["Shadow Bond", "Silent Caster", "Shadow Attack", "Specialist Spells"]]);
equal("T3 twenty rows each, nine columns", [book.Dilettante.table.length, book.Nightblade.table.length, book.Dilettante.table[0].length, book.Nightblade.table[0].length], [20, 20, 9, 9]);
ok("T4 the Nightblade's text stops before the Mindweaver", !/MINDWEAVER|Mindweaver/.test(JSON.stringify(book.Nightblade)));
ok("T5 the book's own summary names the Dilettante's features", /\| Dilettante \| Adept\/Expert\/Martial; eclectic semi-instinctive \| Jack of All Trades; Current Obsession \(second at 10th\); Versatility; Eclectic Magic/.test(DS));

/* C — the classes */
const B = await import(pathToFileURL(path.join(ROOT, "tools/content/builders.mjs")).href);
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
const B4 = ["Dilettante", "Nightblade"];
const classes = Object.fromEntries(docs("ds-classes").filter((d) => B4.includes(d.name)).map((d) => [d.name, d]));
const abilities = Object.fromEntries(docs("ds-abilities").filter((d) => B4.includes(d.system.sourceClass)).map((d) => [d.name, d]));
equal("C1 two classes, seven abilities; four classes in the pack", [Object.keys(classes).sort(), Object.keys(abilities).length, docs("ds-classes").length >= 4], [B4, 7, true]); // re-scoped at 0.6.0: the Mindweaver joins
const sec = (cls, h) => plain(book[cls].sections[h].filter((l) => l !== "#").join(" "));
for (const [name, spec] of Object.entries({
  Dilettante: { hp: 8, sp: 6, skills: "All", tradition: "", first: [0, 0, 3, 3, 3, 0, 1, 1, 0], last: [15, 15, 22, 22, 22, 0, 10, 20, 10] },
  Nightblade: { hp: 8, sp: 8, skills: null, tradition: "ethereal", first: [0, 0, 0, 6, 6, 0, 1, 2, 0], last: [15, 15, 19, 25, 25, 4, 15, 40, 15] }
})) {
  const c = classes[name]; const s = c.system;
  equal(`C2 ${name}: type, key abilities and proficiencies as printed`, [plain(s.classType), plain(s.keyAbilityScores), plain(s.proficiencies)], [sec(name, "CLASS TYPE"), sec(name, "KEY ABILITY SCORES"), sec(name, "PROFICIENCIES")]);
  equal(`C3 ${name}: Hit Points and skill points`, [s.hitPoints, s.skillPoints, sec(name, "HIT POINTS"), sec(name, "SKILL POINTS")], [spec.hp, spec.sp, `${spec.hp} + Con per level`, `${spec.sp} + Int per level`]);
  equal(`C4 ${name}: class skills, as a comma list the core reads`, s.classSkills.split(", "), spec.skills ? [spec.skills] : sec(name, "CLASS SKILLS").replace(/\.$/, "").split(/, | and /));
  ok(`C4b ${name}: each is a skill, and the book's sentence is on the sheet`, (spec.skills === "All" || s.classSkills.split(", ").every((n) => B.SKILL_KEYS[n.toLowerCase()])) && text(s.description).includes(sec(name, "CLASS SKILLS")));
  const row = (r) => [r.bab, r.bdb, r.fortitude, r.reflex, r.will, r.bonusFeats, r.casterLevel, r.pp, r.bsb];
  equal(`C5 ${name}: the table's first and last rows`, [row(s.progression[0]), row(s.progression[19])], [spec.first, spec.last]);
  equal(`C6 ${name}: a caster on Charisma, instinctive, two cantrips`, [s.magicalTradition, s.magicalAbility, s.casterStyle, s.cantripsKnown], [spec.tradition, "charisma", "instinctive", 2]);
  equal(`C7 ${name}: every ability at 1st level`, s.classAbilities, book[name].order.map((n) => `1: ${n}`).join(", "));
  equal(`C8 ${name}: Charisma +2 is the minimum`, [c.flags["trg-prime"].minimumAbilities, /Charisma \(min \+2\)/.test(sec(name, "KEY ABILITY SCORES"))], [{ charisma: 2 }, true]);
  equal(`C9 ${name}: the wealth Graham supplied (13 Dec), not the book`, [s.wealth, Object.keys(book[name].sections).some((h) => /WEALTH/.test(h))], [suppliedWealth("CLASS WEALTH")[name], false]); // re-pinned at 0.6.0
  ok(`C10 ${name}: the description carries the book's, and how to exchange a cantrip`, book[name].sections.DESCRIPTION.every((l) => text(s.description).includes(plain(l))) && text(s.description).includes(sec(name, "CANTRIPS")) && /remove it from the sheet and choose again/.test(text(s.description)));
}
{
  const d = classes.Dilettante;
  const col = book.Dilettante.table.map((r) => r[5]);
  equal("C11 the Dilettante's bonus feats are General: its class column is zero, the book's column a flag", [d.system.progression.every((r) => r.bonusFeats === 0), d.flags["trg-prime"].generalBonusFeats], [true, col]);
  equal("C12 a General feat at 1st, 3rd and every 3 levels", col.map((v, i) => (i === 0 ? v : v - col[i - 1])).map((v, i) => (v ? i + 1 : 0)).filter(Boolean), [1, 3, 6, 9, 12, 15, 18]);
  ok("C12b as printed", sec("Dilettante", "BONUS FEATS") === "At 1st level, you gain one additional General Feat. At 3rd level and every 3 levels thereafter, you gain one additional General Feat.");
  equal("C13 Eclectic Magic (core D3)", d.flags["trg-prime"].classMagic, { traditions: "any", noHighMagic: true, perTradition: 4, distinctFirstPicks: true, distinctCantrips: true, traditionPerSpell: true });
  ok("C13b as printed", /You may never know more than four Dilettante spells from the same magical tradition \(excluding cantrips\)\. You cannot select High Magic spells or Specialist Spells through Eclectic Magic/.test(DS) && /select two PP 2 spells from two different magical traditions/.test(sec("Dilettante", "ECLECTIC MAGIC")) && /select two cantrips from two different magical traditions/.test(sec("Dilettante", "CANTRIPS")));
  equal("C14 the Nightblade's bonus feats are class feats, at 5th and every 5", classes.Nightblade.system.progression.filter((r, i, a) => i > 0 && r.bonusFeats > a[i - 1].bonusFeats).map((r) => r.level), [5, 10, 15, 20]);
}

/* A — the abilities */
for (const cls of B4) {
  for (const name of book[cls].order) {
    const a = abilities[name]; const b = book[cls].abilities[name];
    ok(`A1 ${name}: the book's text, whole`, b.text.every((l) => text(a.system.description).includes(plain(l))), name);
    equal(`A2 ${name}: its class and level`, [a.system.sourceClass, a.system.level, a.flags["trg-prime"].classAbility], [cls, 1, { class: cls, level: 1 }]);
  }
}
const fl = (n) => abilities[n].flags["trg-prime"];
equal("A3 Jack of All Trades (core D4): −1, never below +0, every Trained action; its copy keeps its own exempt list", [fl("Jack of All Trades").classSkillBonusAdjust, fl("Jack of All Trades").untrainedActions, fl("Jack of All Trades").codexInherit], [{ value: -1, min: 0, exempt: [], label: "Jack of All Trades" }, "*", false]);
ok("A3b as printed", /reduce that Class Bonus by 1, to a minimum of \+0\. This reduction applies only to skill checks/.test(DS) && /You may attempt skill actions that normally require you to be trained even if you possess no ranks/.test(DS));
equal("A4 Versatility: +1 Conviction", [fl("Versatility").convictionPool, /Increase both your Conviction Pool and your maximum Conviction Points by 1/.test(book.Dilettante.abilities.Versatility.text.join(" "))], [1, true]);
{
  const sb = fl("Shadow Bond");
  equal("A5 Shadow Bond: a +1 Spell Adder", [sb.spellAdder, /Your bonded shadow functions as a \+1 Spell Adder/.test(book.Nightblade.abilities["Shadow Bond"].text.join(" "))], [1, true]);
  equal("A6 its +1: automatic in Dim Light or darker, a tickbox for a visible shadow (Q6)", sb.conditionals.map((c) => [c.value, c.type, c.auto, c.when.checkTypes, c.when.lightLevels ?? null]), [[1, "circumstance", true, ["spellcraft"], [1, 2, 3, 4, 5]], [1, "circumstance", false, ["spellcraft"], null]]);
  ok("A6b as printed", /when your shadow is clearly visible on a surface, or when you are standing in Dim Light or Darkness, you gain a \+1-circumstance bonus to Spellcraft/.test(book.Nightblade.abilities["Shadow Bond"].text.join(" ")));
}
equal("A7 Shadow Attack (core E4): 1d6, +1d6 at every 4 Stealth ranks to five more, once a round", fl("Shadow Attack").precisionDice, { label: "Shadow Attack", base: 1, perRanks: { skill: "stealth", from: 4, every: 4, max: 5 }, melee: true, ranged: "first", oncePerRound: true });
ok("A7b as printed", /Once per round, when you Strike a creature that is Flanked or Flat-Footed with a melee weapon, or with a ranged weapon while the target is within the weapon's first range category, you deal an additional 1d6 precision damage\. The additional damage increases by 1d6 when your Stealth skill reaches 4 r/.test(book.Nightblade.abilities["Shadow Attack"].text.join(" ")));
equal("A8 Silent Caster (core D6): a Mind component for an Ethereal spell's verbal one", fl("Silent Caster").mindComponent, { label: "Silent Caster", traditions: ["ethereal"] });
ok("A8b as printed", /When casting an Ethereal spell, you may replace its verbal component with a Mind component\./.test(book.Nightblade.abilities["Silent Caster"].text.join(" ")) && /You cannot use a Mind component while you are unable to perform actio/.test(book.Nightblade.abilities["Silent Caster"].text.join(" ")));
ok("A9 only those carry a core declaration", Object.values(abilities).filter((a) => Object.keys(a.flags["trg-prime"]).some((k) => k !== "classAbility")).map((a) => a.name).sort().join() === "Jack of All Trades,Shadow Attack,Shadow Bond,Silent Caster,Versatility");
ok("A10 Specialist Spells offers the PP 1 pick", /Use: choose your PP 1 Nightblade Specialist Spell/.test(text(abilities["Specialist Spells"].system.description))); // re-pinned at 0.6.0: the spells arrived

/* R — the pure rules */
const R = await import(pathToFileURL(path.join(ROOT, "module/block4.mjs")).href);
{
  const base = { hasSilentCaster: true, spellTradition: "Ethereal", verbal: true };
  equal("R1 Silent Caster: an Ethereal spell with a verbal component, cast by the Nightblade (Q7)", [
    R.silentCasterOffered(base), R.silentCasterOffered({ ...base, spellTradition: "Arcane, Ethereal" }), R.silentCasterOffered({ ...base, spellTradition: "Arcane" }),
    R.silentCasterOffered({ ...base, verbal: false }), R.silentCasterOffered({ ...base, itemCast: true }), R.silentCasterOffered({ ...base, innate: true }), R.silentCasterOffered({ ...base, hasSilentCaster: false })],
  [true, true, false, false, false, false, false]);
  equal("R2 never while Concentrate or Mental actions are barred", [R.silentCasterOffered({ ...base, fixated: true }), R.silentCasterOffered({ ...base, raging: true })], [false, false]);
  ok("R3 the card says it was cast without speech", /without speech/.test(R.SILENT_CASTER_LINE) && /Mind component in place of verbal/.test(R.SILENT_CASTER_LABEL));
}
equal("R4 Current Obsession: one skill, two at 10th", [R.obsessionPicks(1), R.obsessionPicks(9), R.obsessionPicks(10), /At 10th level, you may maintain two Current Obsessions at the same time/.test(book.Dilettante.abilities["Current Obsession"].text.join(" "))], [1, 1, 2, true]);
equal("R5 any skill, specialist skills included (Q3), the chosen one not offered twice", R.obsessionOptions({ stealth: { label: "Stealth" }, athletics: { label: "Athletics" } }, { loreSea: { label: "Lore (Sea)" } }, ["athletics"]), [["loreSea", "Lore (Sea)"], ["stealth", "Stealth"]]);
equal("R6 the choice is Jack of All Trades' exempt list, the rest of it unchanged", R.withObsession({ value: -1, min: 0, exempt: ["old"], label: "Jack of All Trades" }, ["stealth", "stealth", "loreSea"]), { value: -1, min: 0, exempt: ["stealth", "loreSea"], label: "Jack of All Trades" });
equal("R7 the Dilettante's General picks: the column's running total at the level", [0, 1, 2, 3, 6, 20, 25].map((lv) => R.dilettanteGeneralPicks([1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7], lv)), [0, 1, 1, 2, 3, 7, 7]);

/* W — the workflow */
{
  const w = read("module/block4-workflow.mjs");
  ok("W1 Silent Caster asks the core whether Concentrate or Mental actions are barred", /fixated: Boolean\(actor\?\.hasCondition\?\.\("fixated"\)\),\s*raging: Boolean\(await h\(\)\.isRaging\?\.\(actor\)\)/.test(w));
  ok("W2 its option adds a card line and nothing to the DC or AP", /async apply\(\) \{\s*return \{ label: "Silent Caster", lines: \[SILENT_CASTER_LINE\] \};\s*\}/.test(w));
  ok("W3 daily preparation asks again, for the owner (Q8)", /export async function onDailyPreparationB4\(\{ actor \} = \{\}\) \{\s*if \(!actor\?\.isOwner\) return;\s*const item = own\(actor, "Current Obsession"\);\s*if \(!item\) return;\s*await chooseObsession\(actor, item\);/.test(w));
  ok("W4 the choice lands on Jack of All Trades' adjustment, and on the ability", /await jack\.setFlag\(SYSTEM_ID, "classSkillBonusAdjust", withObsession\(adjust, chosen\)\);\s*await item\.setFlag\(MODULE_ID, OBSESSION_FLAG, chosen\);/.test(w));
  ok("W5 the Use button only while none is chosen (Q8)", /if \(obsessionOf\(item\)\.length\) \{[\s\S]{0,160}return false;\s*\}\s*return chooseObsession\(actor, item\);/.test(w));
  ok("W6 as many skills as the level gives", /const picks = obsessionPicks\(levelOf\(actor\)\);/.test(w));
  ok("W7 General picks only for a Dilettante character, from its class's column", /if \(actor\?\.type !== "character"\) return null;\s*const cls = Array\.from\(actor\?\.items \?\? \[\]\)\.find\(\(i\) => i\.type === "class" && i\.name === "Dilettante"\);/.test(w) && /dilettanteGeneralPicks\(cls\.flags\?\.\[SYSTEM_ID\]\?\.generalBonusFeats \?\? \[\], levelOf\(actor\)\)/.test(w));
  ok("W8 no damage, attack, AP or casting code of its own", !/applyTypedDamage|rollWeaponAttack|resources\.ap|system\.resources|castSpell/.test(w));
  const s = read("scripts/dreams-and-shadows.mjs");
  ok("W9 the hook", /Hooks\.on\("trgPrimeDailyPreparation", \(ctx\) => \{ onDailyPreparationB4\(ctx\)/.test(s));
}

/* G — registration */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module/registration.mjs")).href);
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  const cls = Object.fromEntries(of("registerClass").map((c) => [c[1], c[2]]));
  equal("G1 all four classes", Object.keys(cls).filter((n) => n !== "Mindweaver").sort(), ["Dilettante", "Explorer", "Nightblade", "Vexblade"]); // re-scoped at 0.6.0
  const pr = (n) => [cls[n].proficiency.armourCategories, cls[n].proficiency.shieldCategories, cls[n].proficiency.weaponCategories, cls[n].proficiency.weaponRules];
  equal("G2 Dilettante: light armour, bucklers, simple weapons", pr("Dilettante"), [["Light"], ["buckler"], ["Simple"], []]);
  equal("G3 Nightblade: light armour, no shield, simple and martial weapons", pr("Nightblade"), [["Light"], [], ["Simple", "Martial"], []]);
  ok("G3b as printed", sec("Dilettante", "PROFICIENCIES") === "You are proficient with light armour and bucklers. You are proficient with all simple weapons." && sec("Nightblade", "PROFICIENCIES") === "You are proficient with light armour. You are proficient with all simple and martial weapons.");
  equal("G4 the supplied wealth is registered", [String(cls.Dilettante.wealth), String(cls.Nightblade.wealth)], [suppliedWealth("CLASS WEALTH").Dilettante, suppliedWealth("CLASS WEALTH").Nightblade]); // re-pinned at 0.6.0
  const opt = of("registerCastOption").find((c) => c[1] === "ds-silent-caster");
  ok("G5 Silent Caster's cast option", typeof opt?.[2]?.offer === "function" && typeof opt?.[2]?.apply === "function");
  const nb = { items: [{ name: "Silent Caster", type: "ability", system: {} }], hasCondition: () => false };
  globalThis.game = { trgPrime: { modules: { helpers: { isRaging: async () => false } } } };
  const ask = async (o) => (await opt[2].offer({ actor: nb, spellData: { tradition: "Ethereal", components: { verbal: true } }, ...o }))?.label ?? null;
  equal("G6 which offers itself only on an Ethereal, verbal, non-item cast", [await ask({}), await ask({ spellData: { tradition: "Divine", components: { verbal: true } } }), await ask({ itemCast: true }), await ask({ actor: { items: [] } })], ["Silent Caster: Mind component in place of verbal", null, null, null]);
  globalThis.game.trgPrime.modules.helpers.isRaging = async () => true;
  equal("G6b nor while raging", await ask({}), null);
  delete globalThis.game;
  const picks = of("registerFeatPickBonus").find((c) => c[1] === "ds-dilettante-general")?.[2];
  const dil = (level, type = "character") => ({ type, system: { identity: { level } }, items: [{ type: "class", name: "Dilettante", flags: { "trg-prime": { generalBonusFeats: classes.Dilettante.flags["trg-prime"].generalBonusFeats } } }] });
  equal("G7 the Dilettante's General picks", [picks(dil(1)), picks(dil(3)), picks(dil(1, "npc")), picks({ type: "character", system: { identity: { level: 5 } }, items: [] })], [{ label: "Dilettante bonus feats (General)", general: 1 }, { label: "Dilettante bonus feats (General)", general: 2 }, null, null]);
  equal("G8 Current Obsession's Use handler", of("registerFeatAutomation").map((c) => c[1]).filter((n) => n === "current obsession"), ["current obsession"]);
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  const num = (x) => String(x).split("-")[0].split(".").map(Number).reduce((t, n) => t * 10000 + n, 0); // a pre-release (1.0.0-rc.1) counts as its release (re-scoped at 1.0.0-rc.1)
  equal("M1 the version and the core", [num(m.version) >= num("0.5.0"), num(m.relationships.systems[0].compatibility.minimum) >= num("3.721.49"), m.relationships.systems[0].compatibility.minimum === /REQUIRED_SYSTEM = "([^"]+)"/.exec(read("scripts/dreams-and-shadows.mjs"))?.[1], JSON.parse(read("package.json")).version === m.version], [true, true, true, true]); // re-scoped at 0.6.0
  ok("M2 the release notes and the changelog", /Nightblade/.test(read("docs/releases/0.5.0.md")) && /## 0\.5\.0/.test(read("CHANGELOG.md")));
  ok("M3 the rulings are on record", /Q8\*\* Current Obsession is asked at daily preparation/.test(read("docs/blocks/BLOCK4_AUDIT.md")));
  ok("M4 the core dependencies name D6", /D6/.test(read("DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md")) && /3\.721\.49/.test(read("DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md")));
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.log(`verify-block4: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-block4: ${checks} checks — all green.`);
