#!/usr/bin/env node
/** mutate-block3 — each break of Block 3's rules, content or wiring must fail verify-block3. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block3.mjs");
const W = path.join(ROOT, "module/block3-workflow.mjs");
const C = path.join(ROOT, "tools/content/block3.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
/** Content mutations rebuild the packs' source before the check. */
const MUTATIONS = [
  [R, "a second skill at 9th", "(Number(level) >= 10 ? 2 : 1)", "(Number(level) >= 9 ? 2 : 1)"],
  [R, "a Fumble improved", "if (type !== \"skill\" || degree !== \"failure\" || chaos) return false;", "if (type !== \"skill\" || ![\"failure\", \"fumble\"].includes(degree) || chaos) return false;"],
  [R, "a Chaos result improved", "degree !== \"failure\" || chaos) return false;", "degree !== \"failure\") return false;"],
  [R, "any skill counts", "if (!(skills ?? []).includes(String(subject ?? \"\"))) return false;", ""],
  [R, "a DC above the Level DC", "n <= Number(level) + 10;", "n <= Number(level) + 11;"],
  [R, "no DC is a low DC", "return dc !== null && dc !== undefined && Number.isFinite(n) &&", "return"],
  [R, "Culture at Hard", "value: -5, type: \"untyped\"", "value: -2, type: \"untyped\""],
  [R, "Linguistics for anyone", "if (!hasArtifactExpert) return null;", ""],
  [R, "Linguistics without the ranks", "if (ranks < pp) reasons.push(", "if (false) reasons.push("],
  [R, "Linguistics without Use Magic Device", "if (!hasUseMagicDevice) reasons.push(", "if (false) reasons.push("],
  [R, "Linguistics easier than the tradition skill", "difficulty: \"hard\", dcAdjustment: 2,", "difficulty: \"medium\", dcAdjustment: 0,"],
  [R, "Combat Glide on a missile hit", "Boolean(hits && (melee || thrown) && focusReady)", "Boolean(hits && focusReady)"],
  [R, "Combat Glide on a miss", "Boolean(hits && (melee || thrown) && focusReady)", "Boolean((melee || thrown) && focusReady)"],
  [R, "Combat Glide without Focus", "Boolean(hits && (melee || thrown) && focusReady)", "Boolean(hits && (melee || thrown))"],
  [R, "the Feint after 5 feet", "Number(movedFeet) >= 10", "Number(movedFeet) >= 5"],
  [R, "the Feint against anyone", "Boolean(hits && targetFlatFooted && !usedThisRound", "Boolean(hits && !usedThisRound"],
  [R, "the Feint twice a round", "Boolean(hits && targetFlatFooted && !usedThisRound", "Boolean(hits && targetFlatFooted"],
  [R, "a round's marker outlives it", "marker.combatId === round.combatId && marker.round === round.round", "marker.combatId === round.combatId"],
  [R, "False Opening on a hit", "Boolean(missed && melee && !noReactions", "Boolean(melee && !noReactions"],
  [R, "False Opening against a ranged miss", "Boolean(missed && melee && !noReactions", "Boolean(missed && !noReactions"],
  [R, "False Opening where reactions are forbidden", "Boolean(missed && melee && !noReactions", "Boolean(missed && melee"],
  [R, "False Opening beyond reach", "&& focusReady && Number(distanceFeet) <= Number(reachFeet));", "&& focusReady);"],
  [R, "every weapon reaches", "? 10 : 5;", "? 10 : 10;"],
  [R, "Step of the Shadow off turn", "Boolean(ownTurn && moved && focusReady)", "Boolean(moved && focusReady)"],
  [W, "a free action costs AP", "{ ...action, apCost: \"0\", variantNote: note }", "{ ...action, variantNote: note }"],
  [W, "Combat Glide keeps its Focus", "  await spendFocus(item);\n  // FALSE RETREAT", "  // FALSE RETREAT"], // re-anchored at 0.10.0 (False Retreat's comment follows)
  [W, "Combat Glide provokes", "maxFeet: feet, speedKey: \"\", provokes: false,", "maxFeet: feet, speedKey: \"\", provokes: true,"], // re-anchored at 0.10.0
  [W, "Veiled Strike's round never marked", "      if (round) await attacker.setFlag(MODULE_ID, \"veiledRound\", round);\n", ""],
  [W, "the Feint's movement not read", "movedFeet: await movedFeetThisTurn(attacker) }", "movedFeet: 10 }"],
  [W, "the Veiled Feint at no one", "\"Veiled Strike: a 0 AP Feint against the creature you struck.\", target)", "\"Veiled Strike: a 0 AP Feint against the creature you struck.\")"],
  [W, "False Opening asked of a creature that cannot react", "  if (await h().reactionRefusal(target, \"Focus\")) return;\n", ""],
  [W, "False Opening keeps the reaction", "  if (!(await h().spendReaction(actor, \"False Opening\", { traits: \"Focus\" }))) return null;\n", ""],
  [W, "False Opening on a no", "  if (answer !== \"yes\") return null;\n", ""],
  [W, "Step of the Shadow offered on another client", "  if (userId !== globalThis.game?.user?.id) return;\n", ""],
  [W, "Step of the Shadow offered at every drag", "  await actor.setFlag(MODULE_ID, \"shadowOffered\", turn);\n", ""],
  [W, "Step of the Shadow keeps its Focus", "  await spendFocus(item);\n  // WHICH HIDE THIS IS", "  // WHICH HIDE THIS IS"], // re-anchored at 0.10.0
  [W, "Expedition Expertise for a non-owner", "if (!actor?.isOwner || !item) return null;", "if (!item) return null;"],
  [W, "Expedition Expertise twice on a card", "|| message.getFlag?.(MODULE_ID, \"expeditionUsed\")) return null;", ") return null;"],
  [W, "Expedition Expertise ignores Chaos", "chaos: Boolean(check.chaos), dc: check.dc,", "chaos: false, dc: check.dc,"],
  [W, "one skill at every level", "const picks = expeditionPicks(levelOf(actor));", "const picks = 1;"],
  [W, "a spent button works again", "|| (offer.used ?? []).includes(kind)) { el.disabled = true; continue; }", ") { el.disabled = true; continue; }"],
  [W, "the Vexblade gets shields", "      shieldCategories: [], shieldNames: [],\n      weaponCategories: [\"Simple\"],", "      shieldCategories: [\"buckler\"], shieldNames: [],\n      weaponCategories: [\"Simple\"],"],
  [W, "the Vexblade loses thrown weapons", ",\n        { kind: \"trait\", value: \"Thrown\", why: \"any weapon that has the thrown trait\" }", ""],
  [W, "the Explorer gets tower shields", "shieldCategories: [\"buckler\", \"light\", \"heavy\"]", "shieldCategories: [\"buckler\", \"light\", \"heavy\", \"tower\"]"],
  [W, "the Explorer loses martial weapons", "weaponCategories: [\"Simple\", \"Martial\"]", "weaponCategories: [\"Simple\"]"],
  [G, "the classes not registered", "  for (const [name, spec] of Object.entries(CLASS_REGISTRATIONS_B3)) api.registerClass(name, { ...spec, proficiency: { ...spec.proficiency } }, moduleId);\n", ""],
  [G, "no release path", "  api.registerItemReleasePath?.(\"ds-artifact-expert\", (ctx) => artifactExpertPath(ctx), moduleId);\n", ""],
  [G, "no Identify Power", "  for (const [name, entries] of Object.entries(B3_SKILL_SUBSTITUTIONS)) api.registerSkillSubstitution(", "  for (const [name, entries] of Object.entries({})) api.registerSkillSubstitution("],
  [G, "no False Opening step", "  for (const [name, run] of Object.entries(B3_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);\n", ""],
  [S, "the Strike hook unbound", "Hooks.on(\"trgPrimeStrikeResolved\", (ctx) => { onStrikeResolvedB3(ctx)", "Hooks.on(\"trgPrimeStrikeResolvedX\", (ctx) => { onStrikeResolvedB3(ctx)"],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.47\";"],
  [C, "the Explorer's list as the book's sentence", "classSkills: classSkillList(section(\"Explorer\", \"CLASS SKILLS\")),", "classSkills: section(\"Explorer\", \"CLASS SKILLS\"),"],
  [C, "Explorer HP 10", "    hitPoints: 8,\n    skillPoints: 8,", "    hitPoints: 10,\n    skillPoints: 8,"],
  [C, "Vexblade skill points 8", "    hitPoints: 8,\n    skillPoints: 6,", "    hitPoints: 8,\n    skillPoints: 8,"],
  [C, "Use Magic Device not granted", "\"1: Favoured Terrain, 1: Use Magic Device\"", "\"1: Favoured Terrain\""],
  [C, "the Explorer's wealth wrong", "wealth: wealthOf(CLASS_WEALTH, \"Explorer\"),", "wealth: \"1\","],
  [C, "an ability at an invented level", ".map((n) => `1: ${n}`)", ".map((n, i) => `${i + 1}: ${n}`)"],
  [C, "the minimum Dexterity dropped", "      minimumAbilities: { dexterity: 2 }\n    }\n  })\n];", "      minimumAbilities: {}\n    }\n  })\n];"],
  [C, "Mobile Strike at 5 feet", "flatFootedAfterStride: { feet: 10,", "flatFootedAfterStride: { feet: 5,"],
  [C, "Danger Sense buys an Attack", "label: \"Danger Sense\", notAttack: true }", "label: \"Danger Sense\", notAttack: false }"],
  [C, "Danger Sense gives 2 AP", "surpriseRoundBonusAP: { value: 1,", "surpriseRoundBonusAP: { value: 2,"],
  [C, "Obsessive Resolve +2", "flags: { convictionPool: 1 }", "flags: { convictionPool: 2 }"],
  [C, "Veiled Strike every hit", "targetFlatFooted: true, oncePerRound: true,", "targetFlatFooted: true, oncePerRound: false,"],
  [C, "Veiled Strike against anyone", "precision: true, targetFlatFooted: true,", "precision: true, targetFlatFooted: false,"],
  [C, "Veiled Strike not precision", "flatFrom: \"dexterity+classBonus\", precision: true,", "flatFrom: \"dexterity+classBonus\", precision: false,"],
  [C, "Veiled Strike adds Strength", "flatFrom: \"dexterity+classBonus\"", "flatFrom: \"strength+classBonus\""],
  [C, "a Focus ability with no use", "traits: traitsOf(\"Vexblade\", \"False Opening\"), usesPerDay: \"1\",", "traits: traitsOf(\"Vexblade\", \"False Opening\"),"],
  [C, "the table's casting columns filled", "table.map((r) => [...r, 0, 0, 0])", "table.map((r) => [...r, 1, 0, 0])"]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs")], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block3.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block3: verify fails on an unmodified tree"); process.exit(2); }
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
console.log(bad ? `mutate-block3: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block3: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
