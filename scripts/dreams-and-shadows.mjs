/**
 * TRG Prime: Dreams & Shadows — entry point.
 *
 * The module adds content and declarations to TRG Prime through its
 * companion-module API. It has no attack, damage, casting or advancement
 * code of its own.
 */
import { registerContent } from "../module/registration.mjs";
import { onActionResolvedB1, onRepairResolvedB1, onDamageAppliedB1, onTurnEndedB1 } from "../module/block1-automations.mjs";
import { onCheckResolved, onWorldTime } from "../module/shadows-workflow.mjs";
import {
  listenSocket, onActionAttempt, onActionResolved, onDamageApplied, onEffectCreated, onPreUpdateItem, onTokenMoved, openPanel, followTheDream
} from "../module/dreamscape-workflow.mjs";
import { onStrikeResolvedB3, onTokenMovedB3, bindCardButtonsB3 } from "../module/block3-workflow.mjs";
import { onDailyPreparationB4 } from "../module/block4-workflow.mjs";
import {
  onActorUpdatedB5, onPreUpdateActorB5, onTurnEndedB5, onCombatUpdatedB5, onWorldTimeB5, syncThirdEye, focusedRecoveryAttempt,
  onActionResolvedB5, onSpellSettledB5, onDailyPreparationB5, bindCardButtonsB5, onItemCreatedB5
} from "../module/block5-workflow.mjs";
import {
  onInitiativeRolledB6, onCombatUpdatedB6, onTurnEndedB6, onItemChangedB6, onEffectDeletedB6, onCheckResolvedB6, onDailyPreparationB6
} from "../module/block6-workflow.mjs";
import {
  onActionResolvedB7a, onCombatTurnB7a, onDailyPreparationB7a, onItemChangedB7a, onEffectDeletedB7a, onWorldTimeB7a,
  onTokenMovedB7a, onDreamStateChanged, bindCardButtonsB7a, onArchetypeTakenB7a, repairDailyCantripsB7a
} from "../module/block7a-workflow.mjs";
import {
  onStrikeResolvedB7b, onTurnEndedB7b, onEffectCreatedB7b, onTokenMovedB7b, onCombatTurnB7b, onActorUpdatedB7b,
  onDamageAppliedB7b, onSenseWeaknessB7b
} from "../module/block7b-workflow.mjs";
import {
  onActionResolvedB7c, onActionAttemptB7c, onStrikeResolvedB7c, onDailyPreparationB7c, onInitiativeRolledB7c, onSpellCastB7c,
  onEffectDeletedB7c, bindCardButtonsB7c
} from "../module/block7c-workflow.mjs";
import {
  onInitiativeRolledB8, onActionAttemptB8, onActionResolvedB8, onStrikeResolvedB8, onTokenMovedB8, onTurnEndedB8,
  onDailyPreparationB8, onEffectDeletedB8, bindCardButtonsB8
} from "../module/block8-workflow.mjs";
import {
  onSpellSettledB9a, onSpellSustainedB9a, onTurnEndedB9a, onStrikeResolvedB9a, onEffectDeletedB9a, bindCardButtonsB9a
} from "../module/block9a-workflow.mjs";
import { onSpellSettledB9b, onSpellSustainedB9b, onEffectDeletedB9b, bindCardButtonsB9b } from "../module/block9b-workflow.mjs";
import { onActionResolvedB11, onSpellSettledB11 } from "../module/block11-workflow.mjs";

const MODULE_ID = "trg-dreams-and-shadows";
export const REQUIRED_SYSTEM = "3.721.109";

Hooks.on("trgPrime.registerContent", (api) => registerContent(api, MODULE_ID));

Hooks.once("ready", () => {
  listenSocket();
  const have = String(game.system?.version ?? "0");
  if (foundry.utils.isNewerVersion(REQUIRED_SYSTEM, have)) {
    ui.notifications.warn(`Dreams & Shadows needs TRG Prime ${REQUIRED_SYSTEM} or later (this world runs ${have}): the fall halving, the Fruga's Aid, the Dreamscapes, the Psychic Disturbances, the classes' abilities and the racial feats will not work.`, { permanent: true });
  }
});

// Block 1: Chapter 4's actions, Goblin Defiance, and Jury-Rig's repair.
const b1 = (what) => (err) => console.warn(`Dreams & Shadows | ${what}`, err);
Hooks.on("trgPrimeActionResolved", (ctx) => {
  onActionResolvedB1(ctx).catch(b1("action result"));
  onRepairResolvedB1(ctx).catch(b1("Jury-Rig repair"));
});
Hooks.on("trgPrimeDamageApplied", (ctx) => { onDamageAppliedB1(ctx).catch(b1("Goblin Defiance")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB1(ctx).catch(b1("Goblin Defiance's end")); });

// Block 2a: the Dreamscape engine (Chapter 7).
const b2 = (what) => (err) => console.warn(`Dreams & Shadows | ${what}`, err);
Hooks.on("trgPrimeActionAttempt", (attempt) => onActionAttempt(attempt));
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolved(ctx).catch(b2("Dreamscape action")); });
Hooks.on("trgPrimeDamageApplied", (ctx) => { onDamageApplied(ctx).catch(b2("the body struck")); });
Hooks.on("createActiveEffect", (effect) => { onEffectCreated(effect).catch(b2("dream-only condition")); });
Hooks.on("preUpdateItem", (item, changes) => onPreUpdateItem(item, changes));
Hooks.on("updateToken", (doc, changes) => { onTokenMoved(doc, changes).catch(b2("Dreamscape Exit")); });
Hooks.on("getSceneControlButtons", (controls) => {
  if (!game.user?.isGM) return;
  const tokens = controls?.tokens ?? (Array.isArray(controls) ? controls.find((c) => c.name === "token" || c.name === "tokens") : null);
  if (!tokens) return;
  const tool = { name: "dsDreamscapes", title: "Dreamscapes & Shadescape (Dreams & Shadows)", icon: "fa-solid fa-moon", button: true, order: 99, onChange: () => openPanel() };
  if (Array.isArray(tokens.tools)) tokens.tools.push(tool); else tokens.tools.dsDreamscapes = tool;
});
Hooks.on("renderChatMessageHTML", (message, html) => {
  for (const button of html.querySelectorAll?.("[data-ds-follow]") ?? []) {
    button.addEventListener("click", () => followTheDream(button.dataset.dsFollow, button.dataset.dsRegion).catch(b2("Follow the Dream")));
  }
});

// Block 2b: Psychic Disturbances (Chapter 7).
Hooks.on("trgPrimeCheckResolved", (ctx) => { onCheckResolved(ctx).catch(b2("The Other Thought")); });
Hooks.on("updateWorldTime", () => { onWorldTime().catch(b2("a Fading disturbance")); });

// Block 3: the Explorer and the Vexblade (Chapter 3).
const b3 = (what) => (err) => console.warn(`Dreams & Shadows | ${what}`, err);
Hooks.on("trgPrimeStrikeResolved", (ctx) => { onStrikeResolvedB3(ctx).catch(b3("after a Strike")); });
Hooks.on("updateToken", (doc, changes, options, userId) => { onTokenMovedB3(doc, changes, options, userId).catch(b3("Step of the Shadow")); });
Hooks.on("renderChatMessageHTML", (message, html) => { try { bindCardButtonsB3(message, html); } catch (err) { b3("card buttons")(err); } });

// Block 4: the Nightblade and the Dilettante (Chapter 3).
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB4(ctx).catch((err) => console.warn("Dreams & Shadows | Current Obsession", err)); });

// Block 5: the Mindweaver, its Psychic Awakenings and Chapter 8's specialist spells.
const b5 = (what) => (err) => console.warn(`Dreams & Shadows | ${what}`, err);
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB5(ctx).catch(b5("Wild Specialist")); });
Hooks.on("trgPrimeActionAttempt", (attempt) => focusedRecoveryAttempt(attempt));
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolvedB5(ctx).catch(b5("Focused Recovery")); });
Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB5(ctx).catch(b5("a settled spell")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB5(ctx).catch(b5("Aberrant Shape's end")); });
Hooks.on("updateCombat", (combat, changes) => { onCombatUpdatedB5(combat, changes).catch(b5("Psychic Surge repeat")); });
Hooks.on("updateWorldTime", () => { onWorldTimeB5().catch(b5("timed Block 5 items")); });
Hooks.on("preUpdateActor", (actor, changes, options) => { onPreUpdateActorB5(actor, changes, options); });
Hooks.on("updateActor", (actor, changes, options) => { onActorUpdatedB5(actor, changes, options).catch(b5("Aberrant Shape")); });
for (const hook of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) {
  Hooks.on(hook, (effect) => { const actor = effect?.parent; if (actor?.documentName === "Actor") syncThirdEye(actor).catch(b5("Third Eye")); });
}
Hooks.on("createItem", (item, options, userId) => { onItemCreatedB5(item, options, userId).catch(b5("Malicious Shadow")); });
Hooks.on("renderChatMessageHTML", (message, html) => { try { bindCardButtonsB5(html); } catch (err) { b5("card buttons")(err); } });

// BLOCK 6 (0.7.0): the racial feats.
const b6 = (what) => (err) => console.warn(`Dreams & Shadows | Block 6 (${what})`, err);
Hooks.on("trgPrimeInitiativeRolled", (ctx) => { onInitiativeRolledB6(ctx).catch(b6("Blackwing Omen")); });
Hooks.on("updateCombat", (combat, changes) => { onCombatUpdatedB6(combat, changes).catch(b6("Blackwing Omen's end")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB6(ctx).catch(b6("Nightmare Hunter's end")); });
Hooks.on("createItem", (item, options, userId) => { onItemChangedB6(item, options, userId).catch(b6("a feat that changes an ability")); });
Hooks.on("deleteItem", (item, options, userId) => { onItemChangedB6(item, options, userId).catch(b6("a feat that changes an ability")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB6(effect).catch(b6("Umbral Interposition")); });
Hooks.on("trgPrimeCheckResolved", (ctx) => { onCheckResolvedB6(ctx).catch(b6("Fortress of Self")); });
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB6(ctx).catch(b6("daily preparation")); });

// BLOCK 7a (0.8.0): the archetypes and their class feats.
const b7 = (what) => (err) => console.warn(`Dreams & Shadows | Block 7a (${what})`, err);
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolvedB7a(ctx).catch(b7("an action's result")); });
Hooks.on("updateCombat", (combat, changes) => { onCombatTurnB7a(combat, changes).catch(b7("Shared Reins")); });
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB7a(ctx).catch(b7("daily preparation")); });
Hooks.on("createItem", (item, options, userId) => { onItemChangedB7a(item, options, userId).catch(b7("Eaveswalker or Shadebound")); });
Hooks.on("createItem", (item, options, userId) => { onArchetypeTakenB7a(item, options, userId).catch(b7("an archetype's choices")); });
Hooks.once("ready", () => { repairDailyCantripsB7a().catch(b7("older daily cantrips")); });
Hooks.on("deleteItem", (item, options, userId) => { onItemChangedB7a(item, options, userId).catch(b7("Eaveswalker or Shadebound")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB7a(effect).catch(b7("Entity Control's temporary HP")); });
Hooks.on("updateWorldTime", () => { onWorldTimeB7a().catch(b7("world time")); });
Hooks.on("updateToken", (doc, changes) => { onTokenMovedB7a(doc, changes).catch(b7("the Detached Shadow")); });
Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB7a(message, html));

// BLOCK 7b (0.9.0): the Assassin, Rogue, Knife Fighter, Mastermind and Ranger class feats.
const b7b = (what) => (err) => console.warn(`Dreams & Shadows | Block 7b (${what})`, err);
Hooks.on("trgPrimeStrikeResolved", (ctx) => { onStrikeResolvedB7b(ctx).catch(b7b("after a Strike")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB7b(ctx).catch(b7b("Killer's Patience or Measured Stalker")); });
Hooks.on("createActiveEffect", (effect) => { onEffectCreatedB7b(effect).catch(b7b("Exploit the Moment or Blood Signature")); });
Hooks.on("updateToken", (doc, changes) => { onTokenMovedB7b(doc, changes).catch(b7b("Blood Signature's bleed")); });
Hooks.on("updateCombat", (combat, changes) => { onCombatTurnB7b(combat, changes).catch(b7b("Blood Signature's turn")); });
Hooks.on("updateActor", (actor, changes) => { onActorUpdatedB7b(actor, changes).catch(b7b("Blood Signature's end")); });
Hooks.on("trgPrimeDamageApplied", (ctx) => { onDamageAppliedB7b(ctx).catch(b7b("Silent Finish")); });
Hooks.on("trgPrimeSenseWeakness", (ctx) => { onSenseWeaknessB7b(ctx).catch(b7b("Sense Weakness")); });

// BLOCK 7c (0.10.0): the Vexblade, Dilettante, Loremaster, Adventurer and Language Master class feats.
const b7c = (what) => (err) => console.warn(`Dreams & Shadows | Block 7c (${what})`, err);
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolvedB7c(ctx).catch(b7c("an action's result")); });
Hooks.on("trgPrimeActionAttempt", (attempt) => { onActionAttemptB7c(attempt).catch(b7c("Recall Knowledge's skill")); });
Hooks.on("trgPrimeStrikeResolved", (ctx) => { onStrikeResolvedB7c(ctx).catch(b7c("after a Strike")); });
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB7c(ctx).catch(b7c("daily preparation")); });
Hooks.on("trgPrimeInitiativeRolled", (ctx) => { onInitiativeRolledB7c(ctx).catch(b7c("Delay Conflict")); });
Hooks.on("trgPrimeSpellCast", (ctx) => { onSpellCastB7c(ctx).catch(b7c("Eclectic Cadence")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB7c(effect).catch(b7c("Sudden Obsession's end")); });
Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB7c(message, html));
// Block 8 (0.11.0): the general feats.
const b8 = (what) => (err) => console.warn(`Dreams & Shadows | Block 8 (${what}) failed:`, err);
Hooks.on("trgPrimeInitiativeRolled", (ctx) => { onInitiativeRolledB8(ctx).catch(b8("Ambush Position")); });
Hooks.on("trgPrimeActionAttempt", (attempt) => { try { onActionAttemptB8(attempt); } catch (err) { b8("Crowd Ghost's AP")(err); } });
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolvedB8(ctx).catch(b8("an action's result")); });
Hooks.on("trgPrimeStrikeResolved", (ctx) => { onStrikeResolvedB8(ctx).catch(b8("after a Strike")); });
Hooks.on("updateToken", (doc, changes, options, userId) => { onTokenMovedB8(doc, changes, options, userId).catch(b8("Unmoving Shadow's move")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB8(ctx).catch(b8("Unmoving Shadow")); });
Hooks.on("trgPrimeDailyPreparation", (ctx) => { onDailyPreparationB8(ctx).catch(b8("daily preparation")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB8(effect).catch(b8("Unmoving Shadow's end")); });
Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB8(message, html));
// Block 9a (0.12.0): the Grimoire's combat and general spells.
const b9a = (what) => (err) => console.warn(`Dreams & Shadows | Block 9a (${what}) failed:`, err);
Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB9a(ctx).catch(b9a("a Grimoire spell's cast")); });
Hooks.on("trgPrimeSpellSustained", (ctx) => { onSpellSustainedB9a(ctx).catch(b9a("a Grimoire spell sustained")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB9a(ctx).catch(b9a("Shadow Pin's save")); });
Hooks.on("trgPrimeStrikeResolved", (ctx) => { onStrikeResolvedB9a(ctx).catch(b9a("Shadow Reprisal")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB9a(effect).catch(b9a("a Grimoire effect's end")); });
Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB9a(message, html));
// Block 9b (0.13.0): the Grimoire's Dream, Shadescape and Disturbance spells.
const b9b = (what) => (err) => console.warn(`Dreams & Shadows | Block 9b (${what}) failed:`, err);
Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB9b(ctx).catch(b9b("a dream spell's cast")); });
Hooks.on("trgPrimeSpellSustained", (ctx) => { onSpellSustainedB9b(ctx).catch(b9b("Eclipse of Authority sustained")); });
Hooks.on("deleteActiveEffect", (effect) => { onEffectDeletedB9b(effect).catch(b9b("Dream Armour's end")); });
Hooks.on("renderChatMessageHTML", (message, html) => bindCardButtonsB9b(message, html));
// A dreamer's entry: Dream Vigil's warning and Lucid Instinct's offer (the GM's client).
const lastDreamScene = new Map();
Hooks.on("updateActor", (actor, changes) => {
  if (!game.user.isGM || !foundry.utils.hasProperty(changes, "flags.trg-dreams-and-shadows.dream")) return;
  const now = actor.getFlag("trg-dreams-and-shadows", "dream");
  const before = lastDreamScene.get(actor.id) ?? null;
  lastDreamScene.set(actor.id, now?.sceneId ?? null);
  if (now?.sceneId && now.sceneId !== before) onDreamStateChanged(actor, { sceneId: before }, now).catch(b7("a dreamer's entry"));
});

// BLOCK 11 (0.15.0): Chapter 9's magical items — a Feint arms False Edge, a Parry arms Lucid Guard.
Hooks.on("trgPrimeActionResolved", (ctx) => { onActionResolvedB11(ctx).catch((err) => console.warn("Dreams & Shadows | Block 11 (an action's result)", err)); });
// BLOCK 11: the Potion of the Second Breath's 8 hours, marked when it is drunk.
Hooks.on("trgPrimeSpellSettled", (ctx) => { onSpellSettledB11(ctx).catch((err) => console.warn("Dreams & Shadows | Block 11 (a drink settled)", err)); });
