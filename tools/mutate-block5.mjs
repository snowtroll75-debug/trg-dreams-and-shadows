#!/usr/bin/env node
/** mutate-block5 — each break of Block 5's rules, content or wiring must fail verify-block5. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block5.mjs");
const W = path.join(ROOT, "module/block5-workflow.mjs");
const C = path.join(ROOT, "tools/content/block5.mjs");
const SP = path.join(ROOT, "tools/content/block5-spells.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
const T = path.join(ROOT, "module/block5-text.mjs");
/** Content mutations rebuild the packs' source before the check. */
const MUTATIONS = [
  [C, "a Mindweaver bonus feat at the wrong level", "Object.freeze([5, 10, 15, 20])", "Object.freeze([4, 10, 15, 20])"],
  [C, "the bonus feats not said on the class", "      bonusFeatsNote: MINDWEAVER_BONUS_FEATS,\n", ""],
  [W, "row 13 skips skills already class skills", "const keys = Object.keys(actor.system?.skills ?? {});", "const keys = Object.entries(actor.system?.skills ?? {}).filter(([, sk]) => !sk?.isClassSkill).map(([k]) => k);"],
  [W, "the pick offers every spell in the pack", "index.filter((e) => NIGHTBLADE_PP1.includes(e.name) && !known.has(e.name))", "index.filter((e) => !known.has(e.name))"],
  [W, "the Nightblade's entry undeclared", "    sourceClass: \"Nightblade\",\n", ""],
  [R, "a record without a round read as round 0", "if (inCombat && record.round !== null && record.round !== undefined && Number.isFinite(Number(record.round))) {", "if (inCombat && Number.isFinite(Number(record.round))) {"],
  [W, "the tentacles non-proficient", "traits: \"Agile, Finesse\", attackMode: \"melee\", equipped: true, category: \"Unarmed\"", "traits: \"Agile, Finesse\", attackMode: \"melee\", equipped: true, category: \"Natural\""],
  [W, "row 15 toggles a status", "await h().applyConditionTagsTo(actor, [{ key: \"stunned\", label: \"Stunned\", value: 1 }]);", "await actor.toggleStatusEffect?.(\"stunned\", { active: true });"],
  [R, "the reason ends with a full stop", "replaces the Resonance event\";", "replaces the Resonance event.\";"],
  [R, "an innate spell is a Mindweaver spell", "return Boolean(hasMindweaver) && !innate && !itemCast", "return Boolean(hasMindweaver) && !itemCast"],
  [R, "an item cast is a Mindweaver spell", "&& !innate && !itemCast && !ritual", "&& !innate && !ritual"],
  [R, "Wild Psion on any Resonance", "&& trigger === \"chaos\" &&", "&&"],
  [R, "Wild Psion on PP 1", "Number(pp) >= 2", "Number(pp) >= 1"],
  [R, "Wild Psion for any caster", "&& Boolean(mindweaver);", ";"],
  [R, "row 20 never resolves the Resonance event", "const resonance = twice.includes(20);", "const resonance = false;"],
  [R, "row 1's repeat keeps 1s", "return n === 1 ? null : n;", "return n;"],
  [R, "row 9 inverted", "return r % 2 === 0 ? Math.min(max, now + r) : Math.max(0, now - r);", "return r % 2 === 1 ? Math.min(max, now + r) : Math.max(0, now - r);"],
  [R, "row 9 below 0", ": Math.max(0, now - r);", ": now - r;"],
  [R, "row 10 inverted", "return r % 2 === 0 ? { heal: r, damage: 0 } : { heal: 0, damage: r };", "return r % 2 === 0 ? { heal: 0, damage: r } : { heal: r, damage: 0 };"],
  [R, "Self Healing a die short", "return 2 + Math.floor((n - 2) / 2);", "return 1 + Math.floor((n - 2) / 2);"],
  [R, "row 19 raises the cost", "if (kind === \"costDown\") return { ppDelta: -r, floor: 0 };", "if (kind === \"costDown\") return { ppDelta: r, floor: 0 };"],
  [R, "Arcane from 10", "if (n >= 1 && n <= 10) return \"ethereal\";", "if (n >= 1 && n <= 9) return \"ethereal\";"],
  [R, "Divinity on 19", "if (n >= 17 && n <= 19) return \"verdant\";", "if (n >= 17 && n <= 18) return \"verdant\";"],
  [R, "the 1st-level PP 0 slot lost", "[1, [0, 2]], [3, [4]]", "[1, [2]], [3, [4]]"],
  [R, "draws from any module", "(index ?? []).filter((s) => s.source === \"core\" && !s.specialist && !s.highMagic", "(index ?? []).filter((s) => !s.specialist && !s.highMagic"],
  [R, "draws specialist spells", "s.source === \"core\" && !s.specialist && !s.highMagic", "s.source === \"core\" && !s.highMagic"],
  [R, "draws known spells", "\n    && !have.has(String(s.name).trim().toLowerCase()));", ");"],
  [R, "Wild Specialist from any book", "return (index ?? []).filter((s) => s.source === \"core\" && s.specialist && Number(s.pp) === 1);", "return (index ?? []).filter((s) => s.specialist && Number(s.pp) === 1);"],
  [R, "the shape never arms", "if (after >= 1 && !armed) return \"arm\";", "if (after >= 99 && !armed) return \"arm\";"],
  [R, "the shape ends at 0 PP", "if (after <= 0 && armed) return \"disarm\";", "if (after <= 0 && armed) return \"end\";"],
  [R, "the shape blocks innate spells", "return inShape && !innate ?", "return inShape ?"],
  [R, "Third Eye works while Stunned", "return !set.has(\"unconscious\") && !set.has(\"stunned\");", "return !set.has(\"unconscious\");"],
  [R, "Chaotic Thoughts on a Success", "if (![\"critical\", \"heroic\"].includes(String(degree))) return false;", "if (![\"critical\", \"heroic\", \"success\"].includes(String(degree))) return false;"],
  [R, "Chaotic Thoughts against its own effect", "|| !reactionFree || !sourceIsOther) return false;", "|| !reactionFree) return false;"],
  [R, "Chaotic Thoughts twice a round", "if (!hasAbility || type !== \"save\" || usedThisRound ||", "if (!hasAbility || type !== \"save\" ||"],
  [R, "Chaotic Thoughts on any save", "return (traits ?? []).map((t) => String(t).toLowerCase()).includes(\"mental\");", "return true;"],
  [R, "an Awakening spell opens to anyone", "return (actorAwakenings ?? []).some((x) => String(x).trim().toLowerCase() === a);", "return true;"],
  [R, "Focused Recovery from any earlier turn", "return r === round - 1 && Number(record.turnIndex) >= Number(myTurnIndex);", "return r === round - 1;"],
  [R, "Focused Recovery on PP 1", "if (!record || Number(record.pp) < 2) return false;", "if (!record) return false;"],
  [R, "Focused Recovery's Critical rounds up", "return { regain: Math.floor(cost / 2), damage: 0 };", "return { regain: Math.ceil(cost / 2), damage: 0 };"],
  [R, "Focused Recovery's Fumble harmless", "if (d === \"fumble\") return { regain: 0, damage: cost };", "if (d === \"fumble\") return { regain: 0, damage: 0 };"],
  [R, "Focused Recovery on any tradition", "&& (traditions ?? []).map((t) => String(t).toLowerCase()).includes(ETHEREAL);", ";"],
  [R, "Transfer past the target's damage", ", Math.max(0, Math.trunc(Number(damageTaken) || 0))));", "));"],
  [R, "Inner Voice for any Mindweaver", "\"Flood of Emotions\": \"Sensitive\", \"Inner Voice\": \"Sensitive\",", "\"Flood of Emotions\": \"Sensitive\","],
  [R, "Slither in the Nightblade's pick", "\"Shadow Spy\", \"Silent Combat\"]);", "\"Shadow Spy\", \"Silent Combat\", \"Slither\"]);"],
  [W, "Wild Psion rolls before the card", "Promise.resolve().then(() => psychicSurge(", "(() => psychicSurge("],
  [W, "the shape's DR is a status bonus", "bonusChange(\"system.combat.naturalArmourBase\", 2, \"natural\")", "bonusChange(\"system.combat.naturalArmourBase\", 2)"],
  [W, "one tentacle", "[{ ...tentacle }, { ...tentacle, name: \"Aberrant Tentacle (second)\" }]", "[{ ...tentacle }]"],
  [W, "the shape refuses innate casts too", "aberrantRefusal({ inShape: inShape(ctx.actor), innate: Boolean(ctx.innate) })", "aberrantRefusal({ inShape: inShape(ctx.actor), innate: false })"],
  [W, "Third Eye switches the Perception bonus too", "e.getFlag?.(SYSTEM_ID, \"thirdEye\") && e.disabled === works", "e.disabled === works"],
  [W, "Metamorphosis on Strength", "attackBase: \"spellcraft\", damageAbility: \"charisma\"", "attackBase: \"spellcraft\""],
  [W, "Wild Specialist keeps yesterday's spell", "  if (old.length) await actor.deleteEmbeddedDocuments(\"Item\", old);\n", ""],
  [W, "granted spells count as repertoire picks", "flags.${SYSTEM_ID}.grantedBy`, { sourceId: source.id", "flags.${SYSTEM_ID}.repertoirePick`, { sourceId: source.id"],
  [W, "Malicious Shadow swapped without Eldritch Arts", "if (!ext || !globalThis.game.modules.get(ext.module)?.active) return;", "if (!ext) return;"],
  [W, "the Mindweaver gets martial weapons", "weaponCategories: [\"Simple\"], weaponNames: [],\n      weaponRules: [],\n      deityWeapons: false\n    }\n  }\n});\n\n/** Undying", "weaponCategories: [\"Simple\", \"Martial\"], weaponNames: [],\n      weaponRules: [],\n      deityWeapons: false\n    }\n  }\n});\n\n/** Undying"],
  [W, "Undying +3 HP", "perLevel: 2 });", "perLevel: 3 });"],
  [W, "Focused Recovery against a fixed DC", "against: \"selfLevelDC\"", "against: \"none\""],
  [G, "no Wild Psion", "  api.registerResonanceSuppressor?.(\"ds-wild-psion\", (ctx) => wildPsionSuppressor(ctx), moduleId);\n", ""],
  [G, "no Aberrant Shape refusal", "  api.registerCastRefusal?.(\"ds-aberrant-shape\", (ctx) => aberrantCastRefusal(ctx), moduleId);\n", ""],
  [G, "no Awakening access", "  api.registerSpecialistAccess?.(\"ds-awakening-spells\", (actor, spell) => specialistAccessB5(actor, spell), moduleId);\n", ""],
  [G, "no surge cost", "  api.registerCastCostModifier?.(\"ds-psychic-surge\", (ctx) => surgeCostModifier(ctx), moduleId);\n", ""],
  [G, "no Chaotic Thoughts", "  api.registerCheckReaction(\"ds-chaotic-thoughts\", { after: (ctx) => CHAOTIC_THOUGHTS.after(ctx) }, moduleId);\n", ""],
  [G, "no Focused Recovery action", "  api.registerSkillActions([{ ...FOCUSED_RECOVERY_ACTION, outcomes: { ...FOCUSED_RECOVERY_ACTION.outcomes } }], moduleId);\n", ""],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.49\";"],
  [S, "no turn-end hook", "Hooks.on(\"trgPrimeTurnEnded\", (ctx) => { onTurnEndedB5(", "Hooks.on(\"trgPrimeTurnEndedX\", (ctx) => { onTurnEndedB5("],
  [T, "a surge row retyped", "Gain +2 status DR for 1d4 minutes.", "Gain +3 status DR for 1d4 minutes."],
  [C, "Undying's Caster Level replaced too", "({ level: i + 1, bab, bdb, pp, bsb })", "({ level: i + 1, bab, bdb, pp, bsb, casterLevel: bsb })"],
  [SP, "Body chooses a mental score", "specialistSpell(\"Body\", abilityBoost(\"physical\"))", "specialistSpell(\"Body\", abilityBoost(\"mental\"))"],
  [SP, "Precognition × 4", "valueFrom: { ability: \"charisma\", times: 5 }", "valueFrom: { ability: \"charisma\", times: 4 }"],
  [SP, "Cerebral Blast 4d10", "damage: { formula: \"5d10\", type: \"mental\", persistent: \"\" },", "damage: { formula: \"4d10\", type: \"mental\", persistent: \"\" },"],
  [SP, "Cerebral Blast not Prone", "{ kind: \"condition\", target: \"targets\", condition: \"prone\", onSave: [\"failure\", \"fumble\"] }", "{ kind: \"note\", text: \"Prone.\" }"],
  [SP, "Enfeeble's Fumble only Serious", "onSave: [\"fumble\"], damageType: \"essence\", severity: \"deadly\"", "onSave: [\"fumble\"], damageType: \"essence\", severity: \"serious\""],
  [SP, "Psychic Crush's Partial uncritical", "criticalOn: { partial: \"minor\", failure: \"serious\", fumble: \"serious\" }", "criticalOn: { failure: \"serious\", fumble: \"serious\" }"],
  [SP, "Mental Thrust 2 AP", "specialistSpell(\"Mental Thrust\", {\n    category: \"attack\",", "specialistSpell(\"Mental Thrust\", {\n    category: \"attack\", castAP: 2,"],
  [SP, "an Awakening spell tagged Mindweaver", "specialistClass: name === \"Warp Space\" || t.awakening ? \"\" : t.classes.join(\", \"),", "specialistClass: name === \"Warp Space\" ? \"\" : t.classes.join(\", \"),"],
  [SP, "Celerity's warp uncapped", "{ bonusValue: 10, bonusMax: 40 }", "{ bonusValue: 10 }"],
  [SP, "Warp Space's acid on Fortitude", "damageType: \"acid\", save: \"reflex\"", "damageType: \"acid\", save: \"fortitude\""],
  [SP, "the Greater Shadow on the wrong warp", "[{}, { conjuredLabel: \"Greater Shadow\" }, { conjuredLabel: \"Major Shadow\" }]", "[{}, { conjuredLabel: \"Major Shadow\" }, { conjuredLabel: \"Greater Shadow\" }]"],
  [W, "the warped Shadow ignored", "String(ctx.warpMods?.conjuredLabel ?? \"\").trim() || summon.creature", "summon.creature"],
  [W, "Focused Recovery records the price, not what was paid", "pp: Number(ctx.ppSpent ?? ctx.castPP ?? 0)", "pp: Number(ctx.castPP ?? 0)"],
  [SP, "Malicious Shadow keeps the Hex trait", "removeTraits: [\"Hex\"]", "removeTraits: []"]
];
const build = () => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs")], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block5.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block5: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (file === C || file === SP) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block5: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block5: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
