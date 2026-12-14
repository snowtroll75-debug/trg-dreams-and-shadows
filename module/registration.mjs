/**
 * Dreams & Shadows — what the module registers with TRG Prime's
 * companion-module API. Data only, or functions from the block files;
 * checked against tools/content/block1.mjs by tools/verify-block1.mjs.
 */
import { ACTIONS, GRANTED_ACTIONS } from "./block1-actions.mjs";
import { B1_CHECK_REACTIONS, B1_REACTION_STEPS } from "./block1-automations.mjs";
import { DREAM_ACTIONS, DREAM_ROUTE, RESIST_STEP, dreamItemRefusal } from "./dreamscape-workflow.mjs";
import { RISING_HOSTILITY, mentalInterference } from "./shadows-workflow.mjs";
import { B3_AUTOMATIONS, B3_REACTION_STEPS, B3_SKILL_SUBSTITUTIONS, CLASS_REGISTRATIONS_B3, artifactExpertPath } from "./block3-workflow.mjs";
import { B4_AUTOMATIONS, CLASS_REGISTRATIONS_B4, SILENT_CASTER_OPTION, dilettantePicks } from "./block4-workflow.mjs";
import {
  B5_AUTOMATIONS, CHAOTIC_THOUGHTS, CLASS_REGISTRATIONS_B5, FOCUSED_RECOVERY_ACTION, UNDYING_HP,
  aberrantCastRefusal, specialistAccessB5, surgeCostModifier, wildPsionSuppressor
} from "./block5-workflow.mjs";
import { B6_AUTOMATIONS, B6_CHECK_REACTIONS, B6_REACTION_STEPS, UMBRAL_OFFER, nineLivesOffer } from "./block6-workflow.mjs";
import { SKILL_SUBSTITUTIONS_B6 } from "./block6-data.mjs";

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
/** The Dream trait (Chapter 1). */
export const TRAITS = Object.freeze(["Dream"]);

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
  api.registerItemUseRefusal?.("ds-dream-form", (actor) => dreamItemRefusal(actor), moduleId);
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
}
