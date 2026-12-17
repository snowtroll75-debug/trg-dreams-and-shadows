#!/usr/bin/env node
/**
 * verify-block3 — Dreams & Shadows Block 3: the Explorer and the Vexblade
 * (Chapter 3).
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped
 * classes and abilities to it; drives the pure rules (block3.mjs) against the
 * book's words and Graham's rulings of 12 December 2026; reads the workflow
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

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b3-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block3.py")
  .replace("os.path.join(HERE, 'book-text-block3.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block3.json")), book);
equal("T2 the abilities, in the book's order", [book.Explorer.order, book.Vexblade.order], [
  ["Artifact Expert", "Mobile Strike", "Obsessive Resolve", "Expedition Expertise", "Danger Sense"],
  ["Combat Glide", "Veiled Strike", "Step of the Shadow", "False Opening"]]);
equal("T3 twenty rows each", [book.Explorer.table.length, book.Vexblade.table.length], [20, 20]);
equal("T4 the book's own summary names the same features", [
  /\| Explorer\s+\| Expert\/Martial; non-caster\s+\| Artifact Expert; Mobile Strike; Obsessive Resolve; Expedition Expertise \(second skill at 10th\); Danger Sense/.test(read("tools/inventory/ds.txt")),
  /\| Vexblade\s+\| Expert; non-caster\s+\| Combat Glide; Veiled Strike; Step of the Shadow; False Opening/.test(read("tools/inventory/ds.txt"))], [true, true]);

/* C — the classes */
const B = await import(pathToFileURL(path.join(ROOT, "tools/content/builders.mjs")).href);
const docs = (pack) => fs.readdirSync(path.join(ROOT, "packs-source", pack)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(read("packs-source", pack, f)));
// Block 3's two classes; later blocks add their own (re-scoped at 0.5.0).
const B3 = ["Explorer", "Vexblade"];
const classes = Object.fromEntries(docs("ds-classes").filter((d) => B3.includes(d.name)).map((d) => [d.name, d]));
const abilities = Object.fromEntries(docs("ds-abilities").filter((d) => B3.includes(d.system.sourceClass)).map((d) => [d.name, d]));
equal("C1 two classes, nine abilities", [Object.keys(classes).sort(), Object.keys(abilities).length], [["Explorer", "Vexblade"], 9]);
for (const [name, spec] of Object.entries({
  Explorer: { hp: 8, sp: 8, feats: "1: Favoured Terrain, 1: Use Magic Device", first: [1, 1, 3, 6, 3, 1], last: [20, 20, 22, 25, 22, 6], bonusAt: [4, 8, 12, 16, 20] },
  Vexblade: { hp: 8, sp: 6, feats: "1: Weapon Finesse", first: [1, 1, 0, 3, 0, 1], last: [20, 20, 19, 22, 19, 10], bonusAt: [3, 5, 7, 9, 11, 13, 15, 17, 19] }
})) {
  const c = classes[name]; const s = c.system; const b = book[name];
  const sec = (h) => plain(b.sections[h].filter((l) => l !== "#").join(" "));
  equal(`C2 ${name}: type, key abilities and proficiencies as printed`, [plain(s.classType), plain(s.keyAbilityScores), plain(s.proficiencies)], [sec("CLASS TYPE"), sec("KEY ABILITY SCORES"), sec("PROFICIENCIES")]);
  // THE CLASS SKILLS AS A LIST THE CORE READS (0.5.0, found live 13 Dec): the core splits on commas only, so the
  // book's "…Stealth, Survival and Thievery." lost its last two skills. Same names, in order; the sentence stays in the description.
  equal(`C2b ${name}: the class skills, every one the book names, as a comma list`, s.classSkills.split(", "), sec("CLASS SKILLS").replace(/\.$/, "").split(/, | and /));
  ok(`C2c ${name}: each is a skill, and the book's sentence is on the sheet`, s.classSkills.split(", ").every((n) => B.SKILL_KEYS[n.toLowerCase()]) && text(s.description).includes(sec("CLASS SKILLS")));
  equal(`C3 ${name}: Hit Points and skill points`, [s.hitPoints, s.skillPoints, sec("HIT POINTS"), sec("SKILL POINTS")], [spec.hp, spec.sp, `${spec.hp} + Con per level`, `${spec.sp} + Int per level`]);
  equal(`C4 ${name}: the granted feats`, s.grantedFeats, spec.feats);
  ok(`C4b ${name}: and they are the feats the book names`, spec.feats.split(", ").every((f) => sec("BONUS FEATS").includes(f.slice(3))));
  const row = (r) => [r.bab, r.bdb, r.fortitude, r.reflex, r.will, r.bonusFeats];
  equal(`C5 ${name}: the table's first and last rows`, [row(s.progression[0]), row(s.progression[19])], [spec.first, spec.last]);
  equal(`C6 ${name}: every row is the book's`, s.progression.map(row), b.table);
  ok(`C7 ${name}: BAB and BDB are the level, no casting`, s.progression.every((r) => r.bab === r.level && r.bdb === r.level && r.casterLevel === 0 && r.pp === 0 && r.bsb === 0));
  equal(`C8 ${name}: a bonus feat where the text says`, s.progression.filter((r, i) => i > 0 && r.bonusFeats > s.progression[i - 1].bonusFeats).map((r) => r.level), spec.bonusAt);
  equal(`C9 ${name}: every ability, at 1st level (no level is printed)`, s.classAbilities, b.order.map((n) => `1: ${n}`).join(", "));
  equal(`C10 ${name}: Dexterity +2 is the minimum`, [c.flags["trg-prime"].minimumAbilities, /Dexterity \(min \+2\)/.test(sec("KEY ABILITY SCORES"))], [{ dexterity: 2 }, true]);
  equal(`C11 ${name}: the wealth Graham supplied (13 Dec), not the book`, [s.wealth, /wealth/i.test(JSON.stringify(b.sections))], [suppliedWealth("CLASS WEALTH")[name], false]); // re-pinned at 0.6.0
  ok(`C12 ${name}: the description carries the book's`, b.sections.DESCRIPTION.every((l) => text(s.description).includes(plain(l))) && text(s.description).includes(sec("BONUS FEATS")) && text(s.description).includes(sec("MAGICAL TRADITION")));
}

/* A — the abilities */
for (const cls of ["Explorer", "Vexblade"]) {
  for (const name of book[cls].order) {
    const a = abilities[name]; const b = book[cls].abilities[name];
    ok(`A1 ${name}: the book's text, whole`, b.text.every((l) => text(a.system.description).includes(plain(l))), name);
    equal(`A2 ${name}: its class and level`, [a.system.sourceClass, a.system.level, a.flags["trg-prime"].classAbility], [cls, 1, { class: cls, level: 1 }]);
    const traits = b.traitsLine.split(" ").filter(Boolean).map((t) => t[0] + t.slice(1).toLowerCase()).join(", ");
    equal(`A3 ${name}: its traits as printed`, a.system.traits, traits);
    equal(`A4 ${name}: a Focus ability holds one use, ready`, [a.system.usesPerDay, a.system.usesValue], /FOCUS/.test(b.traitsLine) ? ["1", 1] : ["", 0]);
  }
}
equal("A5 the three Focus abilities", Object.values(abilities).filter((a) => /Focus/.test(a.system.traits)).map((a) => a.name).sort(), ["Combat Glide", "False Opening", "Step of the Shadow"]);
equal("A6 Mobile Strike is declared: 10 feet", abilities["Mobile Strike"].flags["trg-prime"].flatFootedAfterStride, { feet: 10, label: "Mobile Strike" });
ok("A6b as printed", /If you Stride at least 10 feet before making a melee Strike, the target is treated as Flat-Footed against the first melee Strike/.test(book.Explorer.abilities["Mobile Strike"].text.join(" ")));
equal("A7 Obsessive Resolve: +1 Conviction", [abilities["Obsessive Resolve"].flags["trg-prime"].convictionPool, /Increase both your Conviction Pool and your maximum Conviction Points by 1/.test(book.Explorer.abilities["Obsessive Resolve"].text.join(" "))], [1, true]);
equal("A8 Danger Sense is declared: 1 AP, no Attack", abilities["Danger Sense"].flags["trg-prime"].surpriseRoundBonusAP, { value: 1, label: "Danger Sense", notAttack: true });
ok("A8b as printed", /you gain 1 bonus AP that may be used only during the Surprise Round/.test(book.Explorer.abilities["Danger Sense"].text.join(" ")) && /cannot be used to pay for an action possessing the Attack trait/.test(book.Explorer.abilities["Danger Sense"].text.join(" ")));
{
  const e = abilities["Veiled Strike"].effects;
  equal("A9 Veiled Strike's damage is one transferred rider", [e.length, e[0]?.transfer, e[0]?.flags["trg-prime"].strikeDamageRider], [1, true, { flatFrom: "dexterity+classBonus", precision: true, targetFlatFooted: true, oncePerRound: true, label: "Veiled Strike" }]);
  ok("A9b as printed", /Once per round, when you successfully Strike a Flat-Footed creature, you deal additional precision damage equal to your Dexterity modifier \+ your Class Bonus/.test(book.Vexblade.abilities["Veiled Strike"].text.join(" ")));
}
ok("A10 only those four carry a core declaration", Object.values(abilities).filter((a) => Object.keys(a.flags["trg-prime"]).some((k) => k !== "classAbility") || a.effects.length).map((a) => a.name).sort().join() === "Danger Sense,Mobile Strike,Obsessive Resolve,Veiled Strike");

/* R — the pure rules */
const R = await import(pathToFileURL(path.join(ROOT, "module/block3.mjs")).href);
{
  const ee = book.Explorer.abilities["Expedition Expertise"].text.join(" ");
  ok("R1 Expedition Expertise's five skills, as printed", /Select one of the following skills: Culture, Linguistics, Perception, Survival or Thievery\./.test(ee) && Object.values(R.EXPEDITION_SKILLS).join() === "Culture,Linguistics,Perception,Survival,Thievery");
  equal("R2 one skill, a second at 10th", [R.expeditionPicks(1), R.expeditionPicks(9), R.expeditionPicks(10), /At 10th level, select a second skill/.test(ee)], [1, 1, 2, true]);
  const base = { type: "skill", subject: "survival", degree: "failure", dc: 15, level: 5, skills: ["survival"] };
  equal("R3 a Failure against a DC no greater than the Level DC", [R.expeditionApplies(base), R.expeditionApplies({ ...base, dc: 16 })], [true, false]);
  equal("R4 never a Fumble, a Blunder, a Chaos result or a better degree", ["fumble", "blunder", "partial", "success"].map((degree) => R.expeditionApplies({ ...base, degree })).concat(R.expeditionApplies({ ...base, chaos: true })), [false, false, false, false, false]);
  equal("R5 only the chosen skill, only a skill check, only with a DC", [R.expeditionApplies({ ...base, subject: "culture" }), R.expeditionApplies({ ...base, type: "save" }), R.expeditionApplies({ ...base, dc: null }), R.expeditionApplies({ ...base, skills: [] })], [false, false, false, false]);
  ok("R5b as printed", /your check produces a Failure against a DC no greater than your Level DC, treat the result as a Partial instead\. This ability cannot improve a Fumble, Blunder or Chaos result\./.test(ee));
}
{
  const ae = book.Explorer.abilities["Artifact Expert"].text.join(" ");
  equal("R6 Identify Power with Culture, Very Hard (DC +5)", [R.ARTIFACT_IDENTIFY.action, R.ARTIFACT_IDENTIFY.skill, R.ARTIFACT_IDENTIFY.modifier.value, /Very Hard \(DC \+5\) Culture check to Identify Power on a magical item regardless of its tradition/.test(ae)], ["identifyPower", "culture", -5, true]);
  equal("R7 Linguistics on the tradition skill's own terms", R.artifactReleaseOption({ hasArtifactExpert: true, spellPPCost: 3, skillRanks: { linguistics: 3 }, hasUseMagicDevice: true }), { key: "ds-artifact-expert", label: "Linguistics (Artifact Expert)", skill: "linguistics", difficulty: "hard", dcAdjustment: 2, available: true, reason: "" });
  equal("R8 the other requirements still hold", [
    R.artifactReleaseOption({ hasArtifactExpert: true, spellPPCost: 3, skillRanks: { linguistics: 2 }, hasUseMagicDevice: true }).available,
    R.artifactReleaseOption({ hasArtifactExpert: true, spellPPCost: 3, skillRanks: { linguistics: 3 }, hasUseMagicDevice: false }).available,
    /your Linguistics ranks \(2\) are below the spell's 3 PP/.test(R.artifactReleaseOption({ hasArtifactExpert: true, spellPPCost: 3, skillRanks: { linguistics: 2 }, hasUseMagicDevice: true }).reason),
    /You must still meet any other requirements for activating the item/.test(ae)], [false, false, true, true]);
  equal("R9 nothing without the ability", R.artifactReleaseOption({ spellPPCost: 1, skillRanks: { linguistics: 9 }, hasUseMagicDevice: true }), null);
}
equal("R10 Combat Glide: a melee or thrown hit, with Focus", [
  R.combatGlideOffered({ hits: true, melee: true, focusReady: true }), R.combatGlideOffered({ hits: true, thrown: true, focusReady: true }),
  R.combatGlideOffered({ hits: true, focusReady: true }), R.combatGlideOffered({ hits: false, melee: true, focusReady: true }), R.combatGlideOffered({ hits: true, melee: true, focusReady: false })], [true, true, false, false, false]);
ok("R10b as printed", /You successfully hit a creature with a melee or thrown weapon Strike\./.test(book.Vexblade.abilities["Combat Glide"].text.join(" ")) && /you may immediately Step 5 feet/.test(book.Vexblade.abilities["Combat Glide"].text.join(" ")));
equal("R11 Veiled Strike's Feint: that hit, after 10 feet", [
  R.veiledFeintOffered({ hits: true, targetFlatFooted: true, movedFeet: 10 }), R.veiledFeintOffered({ hits: true, targetFlatFooted: true, movedFeet: 5 }),
  R.veiledFeintOffered({ hits: true, targetFlatFooted: false, movedFeet: 30 }), R.veiledFeintOffered({ hits: false, targetFlatFooted: true, movedFeet: 30 }),
  R.veiledFeintOffered({ hits: true, targetFlatFooted: true, movedFeet: 30, usedThisRound: true })], [true, false, false, false, false]);
ok("R11b as printed", /If you moved at least 10 feet before making that Strike, you may immediately attempt a Feint \(Deception\) action against the struck creature as a 0 AP action/.test(book.Vexblade.abilities["Veiled Strike"].text.join(" ")));
equal("R12 once per round", [R.sameRound({ combatId: "c", round: 2 }, { combatId: "c", round: 2 }), R.sameRound({ combatId: "c", round: 2 }, { combatId: "c", round: 3 }), R.sameRound({ combatId: "c", round: 2 }, { combatId: "d", round: 2 }), R.sameRound(null, { combatId: "c", round: 2 }), R.sameRound({ combatId: "c", round: 2 }, null)], [true, false, false, false, false]);
{
  const base = { missed: true, melee: true, distanceFeet: 5, reachFeet: 5, focusReady: true };
  equal("R13 False Opening: a melee miss by a creature in reach", [R.falseOpeningOffered(base), R.falseOpeningOffered({ ...base, missed: false }), R.falseOpeningOffered({ ...base, melee: false }), R.falseOpeningOffered({ ...base, distanceFeet: 10 }), R.falseOpeningOffered({ ...base, distanceFeet: 10, reachFeet: 10 }), R.falseOpeningOffered({ ...base, focusReady: false }), R.falseOpeningOffered({ ...base, noReactions: true })], [true, false, false, false, true, false, false]);
  ok("R13b as printed", /A creature within your melee reach fails a melee Strike against you\./.test(book.Vexblade.abilities["False Opening"].text.join(" ")) && /Immediately attempt Feint against the triggering creature/.test(book.Vexblade.abilities["False Opening"].text.join(" ")) && /\*\*Action\*\* R;/.test(book.Vexblade.abilities["False Opening"].text.join(" ")));
  equal("R14 reach: 10 feet with a Reach weapon", [R.reachFeetOf([{ traits: "Finesse" }]), R.reachFeetOf([{ traits: "Two-Handed, Reach" }]), R.reachFeetOf([]), R.reachFeetOf([{ traits: "Far-Reaching" }])], [5, 10, 5, 5]);
}
equal("R15 Step of the Shadow: after a move on your turn, with Focus", [R.stepOfShadowOffered({ ownTurn: true, moved: true, focusReady: true }), R.stepOfShadowOffered({ ownTurn: false, moved: true, focusReady: true }), R.stepOfShadowOffered({ ownTurn: true, moved: true, focusReady: false }), R.stepOfShadowOffered({ ownTurn: true, moved: false, focusReady: true })], [true, false, false, false]);
ok("R15b as printed", /You complete an action with the Movement trait/.test(book.Vexblade.abilities["Step of the Shadow"].text.join(" ")) && /attempt a Hide \(Stealth\) action/.test(book.Vexblade.abilities["Step of the Shadow"].text.join(" ")) && /\*\*Action\*\* 0 AP;/.test(book.Vexblade.abilities["Step of the Shadow"].text.join(" ")));

/* W — the workflow */
{
  const w = read("module/block3-workflow.mjs");
  ok("W1 a free action is the core's own, at 0 AP", /h\(\)\.resolveAction\(actor, \{ \.\.\.action, apCost: "0", variantNote: note \}\)/.test(w));
  ok("W2 Combat Glide spends Focus and arms a 5-foot move that provokes nothing (10 feet with Block 7c's False Retreat)", /await spendFocus\(item\);\s*(?:\/\/[^\n]*\n\s*)?const feet = glideStepFeet\(Boolean\(own\(actor, "False Retreat"\)\)\);\s*await h\(\)\.armMove\(actor, \{ maxFeet: feet, speedKey: "", provokes: false,/.test(w));
  ok("W3 Veiled Strike marks its round on the hit the damage went to", /if \(ctx\.hits && ctx\.targetFlatFooted && !usedThisRound\) \{[\s\S]{0,160}await attacker\.setFlag\(MODULE_ID, "veiledRound", round\);/.test(w));
  ok("W4 and counts any movement this turn for the Feint (Q4)", /veiledFeintOffered\(\{ hits: true, targetFlatFooted: true, movedFeet: await movedFeetThisTurn\(attacker\) \}\)/.test(w) && /h\(\)\.movementThisTurn\(actor\)\)\?\.feet/.test(w));
  ok("W5 the Veiled Feint is at the struck creature, at no cost", /freeAction\(actor, "feint", "Veiled Strike: a 0 AP Feint against the creature you struck\.", target\)/.test(w));
  ok("W6 False Opening asks the Vexblade, never when it cannot react", /if \(await h\(\)\.reactionRefusal\(target, "Focus"\)\) return;\s*await h\(\)\.askReactor\(target, \{\s*title: "False Opening",[\s\S]{0,260}step: "ds-false-opening",/.test(w));
  ok("W7 its step spends the reaction, then the Focus use, then Feints at the attacker", /if \(!\(await h\(\)\.spendReaction\(actor, "False Opening", \{ traits: "Focus" \}\)\)\) return null;\s*await spendFocus\(item\);\s*(?:\/\/[^\n]*\n\s*await actor\.setFlag\(MODULE_ID, "feintBy", \{ source: "False Opening", attackerUuid: attacker\.uuid \}\);\s*try \{\s*)?await freeAction\(actor, "feint",[^\n]*, attacker\);/.test(w) && /if \(answer !== "yes"\) return null;/.test(w));
  ok("W8 Step of the Shadow: the mover's own client, once a turn, a card with the button (Q5)", /if \(userId !== globalThis\.game\?\.user\?\.id\) return;/.test(w) && /await actor\.setFlag\(MODULE_ID, "shadowOffered", turn\);/.test(w) && /button\("shadow", "Step of the Shadow: Hide \(0 AP, Focus\)"\)/.test(w));
  ok("W9 pressing it spends Focus and Hides at no AP", /await spendFocus\(item\);\s*(?:\/\/[^\n]*\n\s*await actor\.setFlag\(MODULE_ID, "hideBy", "Step of the Shadow"\);\s*try \{\s*)?await freeAction\(actor, "hide", "Step of the Shadow:/.test(w));
  ok("W10 Expedition Expertise: a button on the card, for an owner, once (Q3)", /if \(!actor\?\.isOwner \|\| !item\) return null;/.test(w) && /message\.getFlag\?\.\(MODULE_ID, "expeditionUsed"\)\) return null;/.test(w) && /b\.textContent = "Expedition Expertise: treat as a Partial";/.test(w));
  ok("W11 it reads the card's own degree, DC and Chaos", /expeditionApplies\(\{ type: check\.type, subject: cc\.subject, degree: check\.degree, chaos: Boolean\(check\.chaos\), dc: check\.dc, level: levelOf\(actor\), skills: expeditionSkillsOf\(item\) \}\)/.test(w));
  ok("W12 the skills are chosen on the ability, as many as the level gives", /const picks = expeditionPicks\(levelOf\(actor\)\);/.test(w) && /await item\.setFlag\(MODULE_ID, SKILLS_FLAG, chosen\);/.test(w));
  ok("W13 a spent button stays spent", /\(offer\.used \?\? \[\]\)\.includes\(kind\)\) \{ el\.disabled = true; continue; \}/.test(w));
  ok("W14 no damage, attack or AP code of its own", !/applyTypedDamage|rollWeaponAttack|resources\.ap|system\.resources/.test(w));
  const s = read("scripts/dreams-and-shadows.mjs");
  ok("W15 the hooks", /Hooks\.on\("trgPrimeStrikeResolved", \(ctx\) => \{ onStrikeResolvedB3\(ctx\)/.test(s) && /Hooks\.on\("updateToken", \(doc, changes, options, userId\) => \{ onTokenMovedB3\(doc, changes, options, userId\)/.test(s) && /bindCardButtonsB3\(message, html\)/.test(s));
}

/* G — registration */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module/registration.mjs")).href);
  registerContent(api, "trg-dreams-and-shadows");
  const of = (n) => calls.filter((c) => c[0] === n);
  const cls = Object.fromEntries(of("registerClass").map((c) => [c[1], c[2]]));
  equal("G1 both classes", Object.keys(cls).filter((n) => B3.includes(n)).sort(), ["Explorer", "Vexblade"]);
  equal("G2 Explorer: light armour and shields, simple and martial weapons", [cls.Explorer.proficiency.armourCategories, cls.Explorer.proficiency.shieldCategories, cls.Explorer.proficiency.weaponCategories, cls.Explorer.proficiency.weaponRules], [["Light"], ["buckler", "light", "heavy"], ["Simple", "Martial"], []]);
  equal("G3 Vexblade: light armour, no shield, simple, finesse and thrown weapons", [cls.Vexblade.proficiency.armourCategories, cls.Vexblade.proficiency.shieldCategories, cls.Vexblade.proficiency.weaponCategories, cls.Vexblade.proficiency.weaponRules.map((r) => [r.kind, r.value])], [["Light"], [], ["Simple"], [["trait", "Finesse"], ["trait", "Thrown"]]]);
  ok("G3b as printed", plain(book.Explorer.sections.PROFICIENCIES.join(" ")) === "You are proficient with light armour and shields. You are proficient with all simple and martial weapons." && plain(book.Vexblade.sections.PROFICIENCIES.join(" ")) === "You are proficient with light armour, simple weapons, finesse weapons and thrown weapons.");
  equal("G4 the supplied wealth is registered", [String(cls.Explorer.wealth), String(cls.Vexblade.wealth)], [suppliedWealth("CLASS WEALTH").Explorer, suppliedWealth("CLASS WEALTH").Vexblade]); // re-pinned at 0.6.0
  const sub = of("registerSkillSubstitution").find((c) => c[1] === "Artifact Expert");
  equal("G5 Artifact Expert's Identify Power", sub?.[2], [{ action: "identifyPower", skill: "culture", modifier: { label: "Artifact Expert: Very Hard (DC +5)", value: -5, type: "untyped" } }]);
  const rel = of("registerItemReleasePath");
  equal("G6 and its release path (core E2)", rel.map((c) => c[1]), ["ds-artifact-expert"]);
  equal("G7 which answers only for its holder", [rel[0][2]({ actor: { items: [] }, spellPPCost: 1, skillRanks: { linguistics: 5 }, hasUseMagicDevice: true }), rel[0][2]({ actor: { items: [{ name: "Artifact Expert", type: "ability", system: {} }] }, spellPPCost: 1, skillRanks: { linguistics: 5 }, hasUseMagicDevice: true })?.available], [null, true]);
  equal("G8 the Use handlers", of("registerFeatAutomation").map((c) => c[1]).filter((n) => ["expedition expertise", "step of the shadow"].includes(n)).sort(), ["expedition expertise", "step of the shadow"]);
  ok("G8b Step of the Shadow spends its own Focus use", of("registerFeatAutomation").find((c) => c[1] === "step of the shadow")[2].ownsFocusUse === true);
  ok("G9 False Opening's step", of("registerReactionStep").some((c) => c[1] === "ds-false-opening" && typeof c[2] === "function"));
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  const num = (x) => String(x).split("-")[0].split(".").map(Number).reduce((t, n) => t * 10000 + n, 0); // a pre-release (1.0.0-rc.1) counts as its release (re-scoped at 1.0.0-rc.1)
  ok("M1 the version and the core, at least Block 3's", num(m.version) >= num("0.4.0") && num(m.relationships.systems[0].compatibility.minimum) >= num("3.721.48") && m.relationships.systems[0].compatibility.minimum === /REQUIRED_SYSTEM = "([^"]+)"/.exec(read("scripts/dreams-and-shadows.mjs"))?.[1] && JSON.parse(read("package.json")).version === m.version); // re-scoped at 0.5.0
  equal("M2 the new classes pack; the abilities join ds-abilities", [m.packs.filter((p) => p.name === "ds-classes").map((p) => [p.type, p.flags["trg-prime"].extends]), m.packs.some((p) => /class-abilities/.test(p.name))], [[["Item", "classes"]], false]);
  ok("M3 the release notes and the changelog", /Explorer/.test(read("docs/releases/0.4.0.md")) && /## 0\.4\.0/.test(read("CHANGELOG.md")));
  ok("M4 the rulings are on record", /Q2 Stride only/.test(read("docs/blocks/BLOCK3_AUDIT.md")));
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.log(`verify-block3: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-block3: ${checks} checks — all green.`);
