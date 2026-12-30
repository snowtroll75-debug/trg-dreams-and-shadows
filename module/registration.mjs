/**
 * Dreams & Shadows — what the module registers with TRG Prime's
 * companion-module API. Data only, or functions from the block files;
 * checked against tools/content/block1.mjs by tools/verify-block1.mjs.
 */
import { registerContainers } from "./containers.mjs";
import { registerStandingDC } from "./casting-dc-rule.mjs";
import { ACTIONS, GRANTED_ACTIONS } from "./block1-actions.mjs";
import { B1_CHECK_REACTIONS, B1_REACTION_STEPS } from "./block1-automations.mjs";
import { DREAM_ACTIONS, DREAM_ROUTE, RESIST_STEP, dreamItemRefusal, registerGMOp } from "./dreamscape-workflow.mjs";
import { RISING_HOSTILITY, mentalInterference } from "./shadows-workflow.mjs";
import { B3_AUTOMATIONS, B3_REACTION_STEPS, B3_SKILL_SUBSTITUTIONS, CLASS_REGISTRATIONS_B3, artifactExpertPath } from "./block3-workflow.mjs";
import { B4_AUTOMATIONS, CLASS_REGISTRATIONS_B4, SILENT_CASTER_OPTION, dilettantePicks } from "./block4-workflow.mjs";
import {
  B5_AUTOMATIONS, CHAOTIC_THOUGHTS, CLASS_REGISTRATIONS_B5, FOCUSED_RECOVERY_ACTION, UNDYING_HP,
  aberrantCastRefusal, specialistAccessB5, surgeCostModifier, wildPsionSuppressor
} from "./block5-workflow.mjs";
import { B6_AUTOMATIONS, B6_CHECK_REACTIONS, B6_REACTION_STEPS, UMBRAL_OFFER, nineLivesOffer } from "./block6-workflow.mjs";
import { SKILL_SUBSTITUTIONS_B6 } from "./block6-data.mjs";
import {
  ACTIONS_B7A, B7A_AUTOMATIONS, B7A_CHECK_REACTIONS, B7A_REACTION_STEPS, ENTITY_CONTROL_OFFER, SHADOW_ROUTE, isShadowToken,
  entityPossessedPicks, knifeFighterEnhancement, shareTheBurden
} from "./block7a-workflow.mjs";
import {
  B7B_AUTOMATIONS, B7B_REACTION_STEPS, KNIFE_PARRY_OFFER, ONE_WITH_THE_KILL, PREDICTIVE_ALLY_OFFER, PREDICTIVE_OFFER,
  afflictionModifierB7b, strikeRiderB7b
} from "./block7b-workflow.mjs";
import {
  B7C_AUTOMATIONS, B7C_CHECK_REACTIONS, B7C_REACTION_STEPS, REBUTTAL_OFFER, REBUTTAL_ALLY_OFFER, SKILL_SUBSTITUTIONS_B7C, DEGREE_UPGRADES_B7C,
  LAY_FALSE_TRAIL, strikeRiderB7c, practisedAmateur, spellGateB7c, curiosityAccess, registerFlickTrapOp
} from "./block7c-workflow.mjs";
import { B9A_CHECK_REACTIONS, B9A_REACTION_STEPS } from "./block9a-workflow.mjs";
import { B9B_REACTION_STEPS, b9bSwap } from "./block9b-workflow.mjs";
import { registerExistingFeats } from "./existing-feats.mjs";
import { B8_AUTOMATIONS, SKILL_SUBSTITUTIONS_B8, strikeRiderB8 } from "./block8-workflow.mjs";
import { RUNES_B11, USES_B11, runeRegistration } from "./block11.mjs";
import { B11_CHECK_REACTIONS, B11_REACTION_STEPS, ECHO_SUNDER, secondaryOfferB11, strikeRiderB11, useB11 } from "./block11-workflow.mjs";

/** Racial and heritage Power Points per level (Somnari "+1"; Morasha "+0 to +1"). */
export const RACIAL_PP = Object.freeze({ Somnari: 1, Morasha: 1 });
/** Racial Hit Points per level (Korth "+2 per level racial modifier to HP"): the core's registerPPGrant, stat "hp". */
export const RACIAL_HP = Object.freeze({ Korth: 2 });
/** Languages Chapter 2 names that the core does not have (Mesnic, Wargle and Faechant are core). */
export const LANGUAGES = Object.freeze({
  Corven: { rarity: "uncommon", speakers: "Corveth" },
  Somnic: { rarity: "uncommon", speakers: "Somnari" }
});
/** "Use X instead of Y" (Chapter 5): Fine Mechanisms and Rumour Network. */
export const SKILL_SUBSTITUTIONS = Object.freeze({
  "Fine Mechanisms": [{ action: "pickLock", skill: "crafting" }, { action: "disableADevice", skill: "crafting" }],
  "Rumour Network": [{ action: "gatherInformation", skill: "deception" }]
});
/** BLOCK 7a (0.8.0): the archetypes (`registerArchetype`): the class and tiers five of them open. */
export const ARCHETYPES_B7A = Object.freeze({
  "Counterwatcher": {}, "Dabbler": { classGrants: ["Dilettante"], tierGrants: ["Adept", "Expert"] }, "Dreamwalker": {}, "Eaveswalker": {},
  "Entity Possessed": {}, "Falseface": {}, "Knife Fighter": {}, "Language Master": {}, "Lay Healer": {},
  "Mentalist": { classGrants: ["Mindweaver"], tierGrants: ["Adept"] }, "Misdirector": { classGrants: ["Vexblade"], tierGrants: ["Expert"] },
  "Nightmare Warden": {}, "Pathfinder": { classGrants: ["Explorer"], tierGrants: ["Expert", "Martial"] }, "Seamwalker": {}, "Shadebound": {},
  "Shadow Ethereal": { classGrants: ["Nightblade"], tierGrants: ["Adept", "Expert"] }, "Sleuth": {}
});
/** Cantrips prepared each day (`registerArchetypeCasting`, TRG Prime 3.721.109). */
export const ARCHETYPE_CASTING_B7A = Object.freeze({
  "Mentalist": { tradition: "ethereal", dailyCantrips: 2, printed: "Each day during your daily preparation you may prepare and cast any two cantrips from the ethereal spell list. You cast these spells using your Spellcraft bonus." },
  "Dabbler": { tradition: "any", dailyCantrips: 1, printed: "During your daily preparation, select one cantrip from any magical tradition. Until your next daily preparation, you may cast that cantrip using your Spellcraft bonus. The spell retains its normal magical tradition and traits." }
});
/** Class-skill choices (`registerClassSkillGrant`): Dabbler's is chosen again at each daily preparation. */
export const CORE_SKILL_KEYS = Object.freeze(["acrobatics", "arcana", "artistry", "athletics", "climbing", "crafting", "culture", "deception", "diplomacy", "handleAnimal",
  "intimidate", "linguistics", "medicine", "meditation", "mentalFocus", "nature", "occultism", "perception", "perform", "planes", "powerManipulation", "religion",
  "senseMotive", "stealth", "survival", "thievery"]);
export const CLASS_SKILL_GRANTS_B7A = Object.freeze([
  { name: "dabbler", flag: "dsDabblerSkill", label: "Dabbler", options: CORE_SKILL_KEYS },
  { name: "mentalist", flag: "dsMentalistSkill", label: "Mentalist", options: ["meditation", "mentalFocus", "occultism", "powerManipulation"] },
  { name: "misdirector", flag: "dsMisdirectorSkill", label: "Misdirector", options: ["acrobatics", "deception"] },
  { name: "pathfinder", flag: "dsPathfinderSkill", label: "Pathfinder", options: ["culture", "linguistics", "perception", "survival", "thievery"] },
  { name: "shadow ethereal", flag: "dsShadowEtherealSkill", label: "Shadow Ethereal", options: ["occultism", "stealth"] }
]);
/** The Dream trait (Chapter 1). */
// BLOCK 10 (0.14.0): Chapter 6's armour trait, Discreet (its rule is the armour's description, for the GM: audit F8).
export const TRAITS = Object.freeze(["Dream", "Discreet"]);

export function registerContent(api, moduleId) {
  if (!api || typeof api !== "object") throw new Error(`${moduleId}: TRG Prime module API missing`);
  api.registerSourcebook?.(moduleId, "Dreams & Shadows", moduleId);
  api.registerTraits?.([...TRAITS], moduleId);
  for (const [name, spec] of Object.entries(LANGUAGES)) api.registerLanguage(name, { ...spec }, moduleId);
  for (const [name, per] of Object.entries(RACIAL_PP)) api.registerRacialPP(name, per, moduleId);
  for (const [name, per] of Object.entries(RACIAL_HP)) api.registerPPGrant(name, { perLevel: per, stat: "hp", label: `${name} (racial Hit Points)`, types: ["heritage"] }, moduleId);
  for (const [name, entries] of Object.entries(SKILL_SUBSTITUTIONS)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e })), moduleId);
  // BLOCK 1 (0.1.0): Chapter 4's nine actions and the two granted ones. A copy each: the system keeps what it is given.
  api.registerSkillActions([...ACTIONS, ...GRANTED_ACTIONS].map((a) => ({ ...a, outcomes: { ...a.outcomes } })), moduleId);
  for (const [key, spec] of Object.entries(B1_CHECK_REACTIONS)) api.registerCheckReaction(key, spec, moduleId);
  for (const [name, run] of Object.entries(B1_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  // BLOCK 2a (0.2.0): the Dreamscape engine (Chapter 7), on core 3.721.46's seams.
  api.registerBasicActions?.(DREAM_ACTIONS.map((a) => ({ ...a })), moduleId);
  api.registerDamageRoute?.("ds-dream-form", DREAM_ROUTE, moduleId);
  api.registerItemUseRefusal?.("ds-dream-form", (actor, item) => dreamItemRefusal(actor, item), moduleId);
  api.registerReactionStep("ds-resist-shaping", RESIST_STEP, moduleId);
  // BLOCK 2b (0.3.0): Psychic Disturbances, on core 3.721.47's E1.
  api.registerCheckModifier?.("ds-mental-interference", (ctx) => mentalInterference(ctx), moduleId);
  api.registerPerilAutomation?.("ds-rising-hostility", RISING_HOSTILITY, moduleId);
  // BLOCK 3 (0.4.0): the Explorer and the Vexblade, on core 3.721.48's D5, E2 and E3. Mobile Strike, Danger Sense,
  // Obsessive Resolve and Veiled Strike's damage are declarations on the abilities themselves.
  for (const [name, spec] of Object.entries(CLASS_REGISTRATIONS_B3)) api.registerClass(name, { ...spec, proficiency: { ...spec.proficiency } }, moduleId);
  for (const [name, entries] of Object.entries(B3_SKILL_SUBSTITUTIONS)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e, modifier: { ...e.modifier } })), moduleId);
  api.registerItemReleasePath?.("ds-artifact-expert", (ctx) => artifactExpertPath(ctx), moduleId);
  for (const [name, entry] of Object.entries(B3_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  for (const [name, run] of Object.entries(B3_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  // BLOCK 4 (0.5.0): the Nightblade and the Dilettante, on core 3.721.49's D3, D4, D6 and E4. Eclectic Magic, Jack of
  // All Trades, Versatility, Shadow Bond, Shadow Attack and Silent Caster's verbal gates are declarations on the content.
  for (const [name, spec] of Object.entries(CLASS_REGISTRATIONS_B4)) api.registerClass(name, { ...spec, proficiency: { ...spec.proficiency } }, moduleId);
  api.registerCastOption?.("ds-silent-caster", SILENT_CASTER_OPTION, moduleId);
  api.registerFeatPickBonus?.("ds-dilettante-general", (actor) => dilettantePicks(actor), moduleId);
  for (const [name, entry] of Object.entries(B4_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // BLOCK 5 (0.6.0): the Mindweaver and its Awakenings, on core 3.721.50's D7, D9-D13 and E5. Undying's table, paid
  // Charisma tick boxes and martial weapons, Third Eye, Aura Vision and the bonus spells are declarations on the content.
  for (const [name, spec] of Object.entries(CLASS_REGISTRATIONS_B5)) api.registerClass(name, { ...spec, proficiency: { ...spec.proficiency } }, moduleId);
  api.registerPPGrant(UNDYING_HP.name, { perLevel: UNDYING_HP.perLevel, stat: "hp", label: "Undying Training (+2 HP per level)" }, moduleId);
  api.registerSkillActions([{ ...FOCUSED_RECOVERY_ACTION, outcomes: { ...FOCUSED_RECOVERY_ACTION.outcomes } }], moduleId);
  api.registerSpecialistAccess?.("ds-awakening-spells", (actor, spell) => specialistAccessB5(actor, spell), moduleId);
  api.registerResonanceSuppressor?.("ds-wild-psion", (ctx) => wildPsionSuppressor(ctx), moduleId);
  api.registerCastCostModifier?.("ds-psychic-surge", (ctx) => surgeCostModifier(ctx), moduleId);
  api.registerCastRefusal?.("ds-aberrant-shape", (ctx) => aberrantCastRefusal(ctx), moduleId);
  api.registerCheckReaction("ds-chaotic-thoughts", { after: (ctx) => CHAOTIC_THOUGHTS.after(ctx) }, moduleId);
  for (const [name, entry] of Object.entries(B5_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // BLOCK 6 (0.7.0): Chapter 5's racial feats, on core 3.721.53's C1-C9. Bonuses, falls, Study Target, Shadow Stance,
  // flanking, Conviction and the granted spells and natural attacks are declarations on the feats themselves.
  for (const [key, spec] of Object.entries(B6_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);
  for (const [name, run] of Object.entries(B6_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  api.registerDyingCheckOffer?.("ds-nine-lives", (ctx) => nineLivesOffer(ctx), moduleId);
  api.registerDefenceOffer?.("Umbral Interposition", { ...UMBRAL_OFFER }, moduleId);
  for (const [name, entries] of Object.entries(SKILL_SUBSTITUTIONS_B6)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e })), moduleId);
  for (const [name, entry] of Object.entries(B6_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // BLOCK 7a (0.8.0): Chapter 5's archetypes and their class feats, on core 3.721.54 (superseded feats; held at 0 HP).
  for (const [name, spec] of Object.entries(ARCHETYPES_B7A)) api.registerArchetype(name, { ...spec, classGrants: [...(spec.classGrants ?? [])], tierGrants: [...(spec.tierGrants ?? [])] }, moduleId);
  for (const [name, spec] of Object.entries(ARCHETYPE_CASTING_B7A)) api.registerArchetypeCasting?.(name, { ...spec }, moduleId);
  for (const grant of CLASS_SKILL_GRANTS_B7A) api.registerClassSkillGrant?.({ ...grant, options: [...grant.options] }, moduleId);
  api.registerSupersededFeats?.(["Language Master"], moduleId);
  api.registerFeatPickBonus?.("ds-entity-possessed", (actor) => entityPossessedPicks(actor), moduleId);
  api.registerSkillActions(ACTIONS_B7A.map((a) => ({ ...a, skills: [...a.skills], outcomes: { ...a.outcomes } })), moduleId);
  api.registerWeaponEnhancement?.("ds-knife-fighter", (weapon, actor) => knifeFighterEnhancement(weapon, actor), moduleId);
  api.registerUnconsciousOffer?.("ds-entity-control", { ...ENTITY_CONTROL_OFFER }, moduleId);
  api.registerDamageShare?.("ds-share-the-burden", (actor, amount, ctx) => shareTheBurden(actor, amount, ctx), moduleId);
  api.registerDamageRoute?.("ds-detached-shadow", { ...SHADOW_ROUTE }, moduleId);
  // Not a creature (core 3.721.54, found live 15 December): moves freely, blocks nobody, never threatens or flanks.
  api.registerNonCreatureTokens?.("ds-detached-shadow", isShadowToken, moduleId);
  for (const [key, spec] of Object.entries(B7A_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);
  for (const [name, run] of Object.entries(B7A_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  for (const [name, entry] of Object.entries(B7A_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // BLOCK 7b (0.9.0): the Assassin, Rogue, Knife Fighter, Mastermind and Ranger class feats, on core 3.721.57's strike
  // riders (S1), affliction modifiers (S3), Sense Weakness (S4) and Swift Pursuit's reach (S9). Rapid Assessment, Perfect
  // Read and Silent Hunt are declarations on the feats themselves.
  api.registerStrikeRider?.("ds-block7b", (ctx) => strikeRiderB7b(ctx), moduleId);
  api.registerAfflictionModifier?.("ds-block7b", (ctx) => afflictionModifierB7b(ctx), moduleId);
  api.registerCriticalReaction?.("ds-one-with-the-kill", { ...ONE_WITH_THE_KILL }, moduleId);
  api.registerDefenceOffer?.("Knife Parry", { ...KNIFE_PARRY_OFFER }, moduleId);
  api.registerDefenceOffer?.("Predictive Defence", { ...PREDICTIVE_OFFER }, moduleId);
  api.registerDefenceOffer?.("Predictive Defence (ally)", { ...PREDICTIVE_ALLY_OFFER }, moduleId);
  for (const [name, run] of Object.entries(B7B_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  for (const [name, entry] of Object.entries(B7B_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // BLOCK 7c (0.10.0): the Vexblade, Dilettante, Loremaster, Adventurer and Language Master class feats, and Venom in the
  // Shadow and False Trail, on core 3.721.58 (movement reactions denied, a lent feat, extra rest, a poison dose held).
  // Call of the Road, False Retreat, Cross-Disciplinary Recall, Encyclopaedic Mastery and Trick of the Trade are
  // declarations on the feats themselves.
  api.registerStrikeRider?.("ds-block7c", (ctx) => strikeRiderB7c(ctx), moduleId);
  for (const [key, spec] of Object.entries(B7C_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);
  api.registerCheckModifier?.("ds-practised-amateur", (ctx) => practisedAmateur(ctx), moduleId);
  registerStandingDC(api, "ds-block7c", (ctx) => spellGateB7c(ctx), moduleId);
  api.registerSpecialistAccess?.("ds-specialist-curiosity", (actor, spell) => curiosityAccess(actor, spell), moduleId);
  api.registerDefenceOffer?.("Scholar's Rebuttal", { ...REBUTTAL_OFFER }, moduleId);
  api.registerDefenceOffer?.("Scholar's Rebuttal (ally)", { ...REBUTTAL_ALLY_OFFER }, moduleId);
  for (const [name, entries] of Object.entries(SKILL_SUBSTITUTIONS_B7C)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e })), moduleId);
  for (const [name, entries] of Object.entries(DEGREE_UPGRADES_B7C)) api.registerDegreeUpgrades(name, entries.map((e) => ({ ...e })), moduleId);
  api.registerSkillActions([{ ...LAY_FALSE_TRAIL, skills: [...LAY_FALSE_TRAIL.skills], outcomes: { ...LAY_FALSE_TRAIL.outcomes } }], moduleId);
  for (const [name, run] of Object.entries(B7C_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  for (const [name, entry] of Object.entries(B7C_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  registerFlickTrapOp();
  // BLOCK 8 (0.11.0): the general feats, on core 3.721.59 (Poisoner's Hand's coat, Plant Object's automatic failure
  // and Under Their Nose). Eyes Behind You, Poisoner's Hand, Specialist Forgery, Tail the Mark and Under Their Nose are
  // declarations on the feats themselves; Plant Object's rule is on Block 1's action.
  api.registerStrikeRider?.("ds-block8", (ctx) => strikeRiderB8(ctx), moduleId);
  for (const [name, entries] of Object.entries(SKILL_SUBSTITUTIONS_B8)) api.registerSkillSubstitution(name, entries.map((e) => ({ ...e })), moduleId);
  for (const [name, entry] of Object.entries(B8_AUTOMATIONS)) api.registerFeatAutomation(name, entry, moduleId);
  // CHAPTER 5's "EXISTING FEATS" (0.11.1; Graham's text of 16 December 2026): the core racial, archetype and class
  // feats the book opens to its races and classes.
  registerExistingFeats(api, moduleId);
  // BLOCK 9a (0.12.0): the Grimoire's combat and general spells. Their rows are the core's; Refracted Moment's reroll
  // and Shadow Reprisal's reaction step are here, the rest answers the spell hooks (scripts/dreams-and-shadows.mjs).
  for (const [key, spec] of Object.entries(B9A_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);
  for (const [name, run] of Object.entries(B9A_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  // BLOCK 9b (0.13.0): the Grimoire's Dream, Shadescape and Disturbance spells. The dream actions read their effects
  // (dreamscape-workflow.mjs); the yes-step answers their offers (Citadel, Thread of Return, Dreamward Covenant);
  // Oneiric Exchange moves the dream forms on the GM's client.
  for (const [name, run] of Object.entries(B9B_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  registerGMOp("b9bSwap", b9bSwap);
  // BLOCK 11 (0.15.0): Chapter 9's magical items. The runes in the core's shape; the use buttons; the riders,
  // the secondary damage and the critical's reaction; Bastion of the Waking Self and the Brooch on the check.
  api.registerRunes(RUNES_B11.map(runeRegistration), moduleId);
  for (const [key, u] of Object.entries(USES_B11)) {
    api.registerItemAutomation(`dsB11:${key}`, { hint: `${u.label} (${u.activation}, ${u.frequency})`, use: (actor, item) => useB11(key, actor, item) }, moduleId);
  }
  api.registerStrikeRider?.("ds-block11", (ctx) => strikeRiderB11(ctx), moduleId);
  api.registerStrikeSecondaryOffer?.("ds-block11", (ctx) => secondaryOfferB11(ctx), moduleId);
  api.registerCriticalReaction?.("ds-echo-sunder", { ...ECHO_SUNDER }, moduleId);
  for (const [key, spec] of Object.entries(B11_CHECK_REACTIONS)) api.registerCheckReaction(key, { ...spec }, moduleId);
  for (const [name, run] of Object.entries(B11_REACTION_STEPS)) api.registerReactionStep(name, run, moduleId);
  // What holds things (TRG Prime 3.721.132).
  registerContainers(api, moduleId);
}
