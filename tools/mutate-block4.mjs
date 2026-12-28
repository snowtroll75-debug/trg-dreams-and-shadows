#!/usr/bin/env node
/** mutate-block4 — each break of Block 4's rules, content or wiring must fail verify-block4. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block4.mjs");
const W = path.join(ROOT, "module/block4-workflow.mjs");
const C = path.join(ROOT, "tools/content/block4.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
/** Content mutations rebuild the packs' source before the check. */
const MUTATIONS = [
  [R, "Silent Caster while raging", "if (!hasSilentCaster || !verbal || itemCast || innate || fixated || raging) return false;", "if (!hasSilentCaster || !verbal || itemCast || innate || fixated) return false;"],
  [R, "Silent Caster while Fixated", "if (!hasSilentCaster || !verbal || itemCast || innate || fixated || raging) return false;", "if (!hasSilentCaster || !verbal || itemCast || innate || raging) return false;"],
  [R, "Silent Caster on an item cast", "|| itemCast || innate ||", "|| innate ||"],
  [R, "Silent Caster with no verbal component", "if (!hasSilentCaster || !verbal ||", "if (!hasSilentCaster ||"],
  [R, "Silent Caster on any tradition", "return words(spellTradition).includes(\"ethereal\");", "return true;"],
  [R, "Silent Caster's card is quiet about speech", "cast with a Mind component in place of its verbal component, without speech.", "cast with a Mind component."],
  [R, "two Obsessions at 9th", "(Number(level) >= 10 ? 2 : 1)", "(Number(level) >= 9 ? 2 : 1)"],
  [R, "no specialist skills", "for (const [key, s] of Object.entries(specialistSkills ?? {})) rows.push(", "for (const [key, s] of Object.entries({})) rows.push("],
  [R, "a chosen skill offered twice", "return rows.filter(([k]) => !exclude.includes(k))", "return rows.filter(() => true)"],
  [R, "the old Obsession kept", "return { ...adjust, exempt: [...new Set((keys ?? []).map(String).filter(Boolean))] };", "return { ...adjust, exempt: [...(adjust.exempt ?? []), ...keys] };"],
  [R, "the General picks per level, not running", "return Math.max(0, Math.trunc(Number(column[lv - 1]) || 0));", "return Math.max(0, Math.trunc(Number(column[lv - 1]) || 0) - Math.trunc(Number(column[lv - 2]) || 0));"],
  [W, "Silent Caster ignores Rage", "raging: Boolean(await h().isRaging?.(actor))", "raging: false"],
  [W, "Silent Caster changes the DC", "return { label: \"Silent Caster\", lines: [SILENT_CASTER_LINE] };", "return { label: \"Silent Caster\", castingDC: 2, lines: [SILENT_CASTER_LINE] };"],
  [W, "the Obsession not written to Jack of All Trades", "await jack.setFlag(SYSTEM_ID, \"classSkillBonusAdjust\", withObsession(adjust, chosen));\n", ""],
  [W, "the Use button asks again", "if (obsessionOf(item).length) {", "if (false) {"],
  [W, "not asked at daily preparation", "  await chooseObsession(actor, item);\n}", "}"],
  [W, "General picks for an NPC", "if (actor?.type !== \"character\") return null;\n  const cls", "const cls"],
  [W, "the Dilettante gets shields", "shieldCategories: [\"buckler\"], shieldNames: [],", "shieldCategories: [\"buckler\", \"light\"], shieldNames: [],"],
  [W, "the Nightblade loses martial weapons", "weaponCategories: [\"Simple\", \"Martial\"], weaponNames: [],\n      weaponRules: [],\n      deityWeapons: false\n    }\n  }\n});", "weaponCategories: [\"Simple\"], weaponNames: [],\n      weaponRules: [],\n      deityWeapons: false\n    }\n  }\n});"],
  [G, "no Silent Caster option", "  api.registerCastOption?.(\"ds-silent-caster\", SILENT_CASTER_OPTION, moduleId);\n", ""],
  [G, "no General picks", "  api.registerFeatPickBonus?.(\"ds-dilettante-general\", (actor) => dilettantePicks(actor), moduleId);\n", ""],
  [G, "no Block 4 classes", "  for (const [name, spec] of Object.entries(CLASS_REGISTRATIONS_B4))", "  for (const [name, spec] of Object.entries({}))"],
  [S, "no daily preparation hook", "Hooks.on(\"trgPrimeDailyPreparation\", (ctx) => { onDailyPreparationB4(", "Hooks.on(\"trgPrimeDailyPreparationX\", (ctx) => { onDailyPreparationB4("], // re-anchored at 0.6.0: Block 5 has its own
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.48\";"],
  [C, "Dilettante skill points 8", "    hitPoints: 8,\n    skillPoints: 6,", "    hitPoints: 8,\n    skillPoints: 8,"],
  [C, "the Dilettante's feats counted as class feats", "table: zeroBonusFeats(BOOK.Dilettante.table),", "table: BOOK.Dilettante.table,"],
  [C, "the Nightblade's wealth wrong", "wealth: wealthOf(CLASS_WEALTH, \"Nightblade\"),", "wealth: \"1\","],
  [C, "the Dilettante has a tradition", "    magicalTradition: \"\",", "    magicalTradition: \"arcane\","],
  [C, "High Magic allowed", "noHighMagic: true, perTradition: 4,", "noHighMagic: false, perTradition: 4,"],
  [C, "five a tradition", "noHighMagic: true, perTradition: 4,", "noHighMagic: true, perTradition: 5,"],
  [C, "first picks from one tradition", "distinctFirstPicks: true, distinctCantrips: true,", "distinctFirstPicks: false, distinctCantrips: true,"],
  [C, "the spell's own tradition ignored", "distinctCantrips: true, traditionPerSpell: true", "distinctCantrips: true, traditionPerSpell: false"],
  [C, "Jack of All Trades −2", "classSkillBonusAdjust: { value: -1, min: 0,", "classSkillBonusAdjust: { value: -2, min: 0,"],
  [C, "Jack of All Trades below +0", "classSkillBonusAdjust: { value: -1, min: 0,", "classSkillBonusAdjust: { value: -1, min: -1,"],
  [C, "Trained actions stay closed", "untrainedActions: \"*\"", "untrainedActions: \"\""],
  [C, "Jack of All Trades takes the compendium's list back", "      codexInherit: false", "      codexInherit: true"],
  [C, "Versatility +2", "flags: { convictionPool: 1 }", "flags: { convictionPool: 2 }"],
  [C, "Shadow Bond in Twilight", "export const DIM_OR_DARKER = Object.freeze([1, 2, 3, 4, 5]);", "export const DIM_OR_DARKER = Object.freeze([1, 2, 3, 4, 5, 6]);"],
  [C, "Shadow Bond a +2 Spell Adder", "spellAdder: 1,", "spellAdder: 2,"],
  [C, "the visible shadow automatic", "auto: false, when: { checkTypes: [\"spellcraft\"] }", "auto: true, when: { checkTypes: [\"spellcraft\"] }"],
  [C, "Shadow Attack every hit", "melee: true, ranged: \"first\", oncePerRound: true", "melee: true, ranged: \"first\", oncePerRound: false"],
  [C, "Shadow Attack at any range", "melee: true, ranged: \"first\",", "melee: true, ranged: \"any\","],
  [C, "Shadow Attack every 5 ranks", "from: 4, every: 4, max: 5", "from: 5, every: 5, max: 5"],
  [C, "the Nightblade's list as the book's sentence", "classSkills: classSkillList(section(\"Nightblade\", \"CLASS SKILLS\")),", "classSkills: section(\"Nightblade\", \"CLASS SKILLS\"),"],
  [C, "Silent Caster on any tradition (content)", "traditions: Object.freeze([\"ethereal\"])", "traditions: Object.freeze([])"]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs")], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block4.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block4: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (file === C) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block4: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block4: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
