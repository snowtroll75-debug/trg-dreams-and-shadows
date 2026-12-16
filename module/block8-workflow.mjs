/**
 * Dreams & Shadows — Block 8 (0.11.0): the general feats of Chapter 5; the
 * Foundry halves. The rules are in block8.mjs (pure). Audit and Graham's
 * rulings: docs/blocks/BLOCK8_AUDIT.md (15 December 2026).
 *
 * Core seams used (TRG Prime 3.721.59): coating a weapon for less (Poisoner's
 * Hand's declaration) and Plant Object's automatic failure with the ability
 * that changes it (Under Their Nose's declaration); both live on the feats and
 * on Block 1's Plant Object. And the core's strike riders, pending modifiers,
 * defence rows, skill substitutions, the action attempt's AP, turn clocks,
 * move arming and feat automations.
 */
import {
  bookDegree, succeeded, AMBUSH, notYetActed, CROWD_GHOST, crowdGhostBonus, eyesBehindYouNotices, silentHandsOffered,
  stealthAgainst, poisonDeliveryOf, MEASURED_DOSE, measuredLevel, refinedLevel, campGainsSecurity, UNMOVING_SHADOW,
  attackOrMovement, unmovingApplies, UNIVERSAL_SPEAKER
} from "./block8.mjs";
import { gridFeet } from "./block7a.mjs";
import { endedTurnOf } from "./block7b.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B8 = "b8";
const AMBUSH_KEY = "ds-ambush-position";
const UNMOVING_KEY = "ds-unmoving-shadow";
const SPEAKER_KEY = "ds-universal-speaker";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/’/g, "'");
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => norm(i.name) === norm(name)) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;
const total = (actor, key) => Number(actor?.system?.skills?.[key]?.total ?? 0) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B8) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B8, { ...state(actor), ...patch });
const combat = () => (globalThis.game?.combat?.started ? globalThis.game.combat : null);
/** The turn being taken now, in the shape the turn's end is read in (Block 7b's `${combat}:${round}:${turn}`). */
const turnNow = () => (combat() ? `${combat().id}:${Math.trunc(Number(combat().round) || 0)}:${Math.trunc(Number(combat().turn) || 0)}` : "");
const HIDDEN = ["hidden", "undetected", "unnoticed", "invisible"];
const hiddenNow = (actor) => HIDDEN.some((c) => actor?.hasCondition?.(c));
const tokenOf = (actor) => actor?.token?.object ?? (actor?.getActiveTokens?.() ?? []).find((t) => !t.document?.getFlag?.(MODULE_ID, "shadowOf")) ?? null;
const at = (t) => { const d = t?.document ?? t; return { x: d?._source?.x ?? d?.x, y: d?._source?.y ?? d?.y }; };
const feetBetween = (a, b) => (!a || !b ? Infinity
  : gridFeet(at(a), at(b), Number(globalThis.canvas?.grid?.size ?? 100), Number(globalThis.canvas?.scene?.grid?.distance ?? 5)));
const tokensOnScene = () => Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && !t.document?.getFlag?.(MODULE_ID, "shadowOf"));
const sameSide = (a, b) => Number(a?.document?.disposition ?? 0) === Number(b?.document?.disposition ?? 0);
const skillMods = (actor, key) => actor.system?.skills?.[key]?.checkModifiers ?? [{ label: key, value: total(actor, key), type: "untyped" }];
const actingGM = () => {
  const me = globalThis.game?.user;
  if (!me?.isGM) return false;
  const gms = Array.from(globalThis.game?.users ?? []).filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id));
  return gms[0]?.id === me.id;
};
const gmIds = () => Array.from(globalThis.game?.users ?? []).filter((u) => u.isGM).map((u) => u.id);
const ownerIds = (actor) => Array.from(globalThis.game?.users ?? []).filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);

async function card(actor, title, lines, { whisper = null } = {}) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`,
    flags: { [MODULE_ID]: { [B8]: true } },
    whisper: whisper ?? ownerIds(actor)
  });
}
const button = (kind, label, data = {}) => `<button type="button" data-ds8="${kind}" data-ds8-data='${esc(JSON.stringify(data))}' style="margin:2px 0">${esc(label)}</button>`;
function effect(key, { name, description = "", seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {} }) {
  const flagsSys = { ...sys };
  if (seconds > 0) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes: [], flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
const ownEffects = (actor, key) => Array.from(actor?.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === key);
async function removeEffects(actor, key) {
  const ids = ownEffects(actor, key).map((e) => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}
const choose = (title, label, options) => h().chooseFromList(title, label, options);
async function rollSkill(actor, key, label, dc = null) {
  return h().rollCheck({ actor, type: "skill", subject: key, label, dc, modifiers: skillMods(actor, key) });
}
async function spendUse(item, label) {
  const left = Number(h().itemUsesRemaining(item) ?? 0);
  if (left <= 0) return warn(`${label}: no use remains today.`);
  await item.update({ "system.usesValue": left - 1 });
  return true;
}
async function confirm(title, html) {
  return foundry.applications.api.DialogV2.confirm({ window: { title }, content: html, rejectClose: false }).catch(() => false);
}

/* ================================================================== */
/* Ambush Position                                                      */
/* ================================================================== */

export async function onInitiativeRolledB8({ actor, combat: c } = {}) {
  if (!actor?.isOwner || !c || !own(actor, "Ambush Position") || !hiddenNow(actor)) return;
  if (state(actor).ambushCombat === c.id) return;
  await setState(actor, { ambushCombat: c.id });
  await card(actor, "Ambush Position", [p("Combat begins while you are Hidden. Target the creatures you are Hidden from, then press the button: until the end of your first turn, your first Strike against each has +2 to the attack roll, and +2 base damage if it has not yet acted."),
    button("ambush", "Ambush Position: the targeted creatures", { actorUuid: actor.uuid })]);
}

async function ambushMark({ actorUuid }) {
  const a = await fromUuid(actorUuid);
  const targets = Array.from(globalThis.game?.user?.targets ?? []).filter((t) => t.actor && t.actor !== a);
  if (!targets.length) return warn("Ambush Position: target the creatures you are Hidden from first.");
  const uuids = targets.map((t) => t.actor.uuid);
  await removeEffects(a, AMBUSH_KEY);
  const row = { kind: "modifier", value: AMBUSH.attack, type: "circumstance", label: "Ambush Position", scope: "Your first Strike against a creature you were Hidden from as combat began", auto: true, when: { checkTypes: ["attack"], targetUuids: uuids } };
  // "Before the end of your first turn": the core's turn clock, stamped with no turn yet (it ends at the end of the first).
  await a.createEmbeddedDocuments("ActiveEffect", [effect(AMBUSH_KEY, {
    name: "Ambush Position", img: "icons/svg/target.svg", description: `+2 to the attack roll of your first Strike against ${targets.map((t) => t.name).join(", ")} before the end of your first turn.`,
    sys: { conditionals: [row], ...(combat() ? { endsAtTurnEndOf: { of: a.uuid, castTurn: "" } } : {}) }, extra: { ambushUuids: uuids, ambushNames: targets.map((t) => t.name) }
  })]);
  return card(a, "Ambush Position", [p(`Your first Strike against each of <strong>${targets.map((t) => esc(t.name)).join(", ")}</strong> before the end of your first turn: <strong>+2</strong> to the attack roll; <strong>+2 base damage</strong> if it has not yet acted.`)]);
}

const ambushOf = (actor) => ownEffects(actor, AMBUSH_KEY)[0] ?? null;

function targetNotYetActed(target) {
  const c = combat();
  if (!c) return false;
  const turns = Array.from(c.turns ?? []);
  const index = turns.findIndex((t) => t.actor?.uuid === target?.uuid || t.actorId === target?.id);
  return notYetActed({ round: c.round, currentIndex: c.turn, targetIndex: index });
}

/** The rider: +2 base damage against an unacted creature named by the ambush. */
export function strikeRiderB8(ctx = {}) {
  const a = ctx.attacker;
  const t = ctx.target;
  if (!a || !t || !own(a, "Ambush Position")) return null;
  const amb = ambushOf(a);
  const uuids = amb?.getFlag?.(MODULE_ID, "ambushUuids") ?? [];
  if (!uuids.includes(t.uuid) || !targetNotYetActed(t)) return null;
  return { label: "Ambush Position", baseDamage: AMBUSH.baseDamage, line: `Ambush Position: ${esc(t.name)} has not yet acted (+2 base damage).` };
}

/** After the first Strike against a named creature, it is no longer named. */
async function ambushStruck(attacker, target) {
  const amb = ambushOf(attacker);
  if (!amb) return;
  const uuids = amb.getFlag(MODULE_ID, "ambushUuids") ?? [];
  if (!uuids.includes(target.uuid)) return;
  const rest = uuids.filter((u) => u !== target.uuid);
  if (!rest.length) { await amb.delete(); return; }
  const rows = (amb.getFlag(SYSTEM_ID, "conditionals") ?? []).map((r) => (r.label === "Ambush Position" ? { ...r, when: { ...r.when, targetUuids: rest } } : r));
  await amb.update({ [`flags.${SYSTEM_ID}.conditionals`]: rows, [`flags.${MODULE_ID}.ambushUuids`]: rest });
}

/* ================================================================== */
/* Actions: Mingle, Shadow Target, Thievery, Secure Campsite, Forgery  */
/* ================================================================== */

/** Crowd Ghost: Mingle costs 1 AP. Synchronous: the core reads `apCost` as the hook returns. */
export function onActionAttemptB8(attempt = {}) {
  const { actor, action } = attempt;
  if (action?.key === "dsMingle" && own(actor, "Crowd Ghost")) attempt.apCost = CROWD_GHOST.apCost;
}

export async function onActionResolvedB8({ actor, action, degree: raw, resolvedDegree, targetActor: target, timeOption } = {}) {
  if (!actor) return;
  const key = String(action?.key ?? "");
  const d = bookDegree(resolvedDegree ?? raw);
  // Unmoving Shadow: an Attack or Movement action is recorded for the turn (Graham's Q2).
  if (actor.isOwner && combat() && attackOrMovement(action?.traits)) await markActed(actor);
  // Eyes Behind You: the one followed hears of it (the pursuer's client posts it, whispered to the target's owners).
  if (key === "dsShadowTarget" && target && own(target, "Eyes Behind You") && eyesBehindYouNotices(d)) {
    await card(target, "Eyes Behind You", [p("The rhythm of pursuit changes: <strong>you are being followed</strong>. You do not know by whom.")], { whisper: ownerIds(target) });
  }
  if (!actor.isOwner) return;
  const lines = [];
  if (key === "dsMingle" && own(actor, "Crowd Ghost") && crowdGhostBonus(d)) {
    const who = target?.name ?? "the observer";
    await h().addPendingModifier(actor, { value: crowdGhostBonus(d), type: "circumstance", label: "Crowd Ghost", scope: `Your next Hide, Sneak or Shadow Target against ${who} before you leave the crowd`, oneShot: true, actions: [...CROWD_GHOST.actions] });
    lines.push(p(`<strong>Crowd Ghost:</strong> +2 to your next Hide, Sneak or Shadow Target against ${esc(who)} before you leave the crowd.`));
  }
  if (silentHandsOffered({ actionKey: key, degree: d, hidden: hiddenNow(actor), silentIngress: Boolean(own(actor, "Silent Ingress")) }) && own(actor, "Silent Hands")) {
    lines.push(p("<strong>Silent Hands:</strong> the Thievery action does not reveal you by itself."), button("hide-check", "Silent Hands: Hide (Stealth) against those who could notice", { actorUuid: actor.uuid, label: "Silent Hands" }));
  }
  if (key === "dsSecureCampsite" && own(actor, "Quiet Camp")) {
    const chosen = String(timeOption?.key ?? timeOption ?? "");
    if (campGainsSecurity({ degree: d, chosen, preparedExpedition: Boolean(own(actor, "Prepared Expedition")) })) {
      lines.push(p("<strong>Quiet Camp:</strong> the campsite has Security, so creatures locating it by tracks, discarded material, light or other mundane signs treat the difficulty as <strong>one step higher</strong> while the group avoids conspicuous behaviour (the GM's). When you break camp, its Use button conceals the site."));
    }
  }
  if (key === "createForgery" && own(actor, "Specialist Forgery")) {
    lines.push(p("<strong>Specialist Forgery:</strong> +2 class bonus applied. With a genuine example of the same document from the same issuer, the forgery normally takes <strong>1 hour</strong> (an elaborate one may take longer, the GM's). Seals, magical marks and security features still need the materials."));
  }
  if (lines.length) await card(actor, action?.name ?? "Result", lines);
}

/* ================================================================== */
/* Hide against observers: Silent Hands and Ghost Entry                 */
/* ================================================================== */

async function hideAgainstObservers(actor, label) {
  const mine = tokenOf(actor);
  const observers = tokensOnScene().filter((t) => t !== mine && !sameSide(t, mine) && feetBetween(t, mine) <= 60);
  const check = await rollSkill(actor, "stealth", `${label} — Stealth`, null);
  const result = stealthAgainst(Number(check?.outcome?.total ?? check?.total ?? 0), observers.map((t) => ({ name: t.name, perception: total(t.actor, "perception") })));
  const lines = [];
  if (!observers.length) lines.push(p("No creature within 60 feet could notice you: you remain <strong>Hidden</strong>."));
  else if (result.hidden) lines.push(p(`You remain <strong>Hidden</strong> from ${observers.map((t) => esc(t.name)).join(", ")}.`));
  else lines.push(p(`<strong>Observed</strong> by ${result.seenBy.map((o) => esc(o.name)).join(", ")} (their Perception DC beat your check). Remove Hidden for them; the GM rules out any that could not notice.`));
  return card(actor, label, lines);
}

/* ================================================================== */
/* Daily preparation: Measured Dose, Refined Toxin                      */
/* ================================================================== */

const poisonsOf = (actor, deliveries = null) => Array.from(actor?.items ?? []).filter((i) => {
  const d = poisonDeliveryOf(i);
  return d && (!deliveries || deliveries.includes(d));
});

export async function onDailyPreparationB8({ actor } = {}) {
  if (!actor?.isOwner) return;
  // Refined Toxin's dose returns to its Level at the next preparation.
  const refined = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "refinedFrom"));
  for (const item of refined) {
    const from = item.getFlag(MODULE_ID, "refinedFrom");
    await item.update({ "system.itemLevel": Number(from.level), name: String(from.name ?? item.name), [`flags.${MODULE_ID}.-=refinedFrom`]: null });
  }
  if (refined.length) await card(actor, "Refined Toxin", [p(`${refined.map((i) => esc(i.name)).join(", ")}: back to its own Level.`)]);
  if (state(actor).measuredUsed) await setState(actor, { measuredUsed: false });
  if (own(actor, "Measured Dose") && poisonsOf(actor, MEASURED_DOSE.deliveries).length) {
    await card(actor, "Measured Dose", [p("You may dilute one dose of an Injury or Contact poison into two measured doses, each 2 Levels lower."), button("measured", "Measured Dose: dilute a dose", { actorUuid: actor.uuid })]);
  }
  if (own(actor, "Refined Toxin") && poisonsOf(actor).length) {
    await card(actor, "Refined Toxin", [p("You may refine one dose of poison you personally prepared: 1 Level higher for its saving throw until your next daily preparation."), button("refined", "Refined Toxin: refine a dose", { actorUuid: actor.uuid })]);
  }
}

/** One dose taken off a stack, as its own item (or the item itself when it is the last). */
async function oneDose(actor, item, patch) {
  const qty = Math.max(1, Math.trunc(Number(item.system?.quantity ?? 1)));
  if (qty <= 1) { await item.update(patch); return actor.items.get(item.id); }
  await item.update({ "system.quantity": qty - 1 });
  const data = item.toObject();
  delete data._id;
  data.system.quantity = 1;
  const [made] = await actor.createEmbeddedDocuments("Item", [foundry.utils.mergeObject(data, foundry.utils.expandObject(patch), { inplace: false })]);
  return made;
}

async function measuredDose({ actorUuid }) {
  const a = await fromUuid(actorUuid);
  if (state(a).measuredUsed) return warn("Measured Dose: once per daily preparation.");
  const options = poisonsOf(a, MEASURED_DOSE.deliveries);
  if (!options.length) return warn("Measured Dose: you carry no Injury or Contact poison.");
  const id = options.length === 1 ? options[0].id : await choose("Measured Dose", "Dilute which poison?", options.map((i) => [i.id, `${i.name} (Level ${Number(i.system?.itemLevel ?? 0)})`]));
  const item = a.items.get(id);
  if (!item) return false;
  const from = Number(item.system?.itemLevel ?? 0);
  const level = measuredLevel(from);
  const qty = Math.max(1, Math.trunc(Number(item.system?.quantity ?? 1)));
  const data = item.toObject();
  delete data._id;
  foundry.utils.mergeObject(data, {
    name: `${item.name} (measured)`, system: { quantity: MEASURED_DOSE.doses, itemLevel: level, price: 0 },
    flags: { [MODULE_ID]: { measuredFrom: { name: item.name, level: from } } }
  });
  if (qty <= 1) await item.delete(); else await item.update({ "system.quantity": qty - 1 });
  await a.createEmbeddedDocuments("Item", [data]);
  await setState(a, { measuredUsed: true });
  return card(a, "Measured Dose", [p(`One dose of <strong>${esc(item.name)}</strong> (Level ${from}) becomes <strong>two measured doses</strong> at Level ${level} for its saving throw. Its stages, incubation and duration are unchanged; they spoil when the original would have, and have no resale value.`)]);
}

async function refinedToxin({ actorUuid }) {
  const a = await fromUuid(actorUuid);
  if (Array.from(a.items ?? []).some((i) => i.getFlag?.(MODULE_ID, "refinedFrom"))) return warn("Refined Toxin: one dose until your next daily preparation.");
  const options = poisonsOf(a);
  if (!options.length) return warn("Refined Toxin: you carry no poison.");
  const id = options.length === 1 ? options[0].id : await choose("Refined Toxin", "Refine which dose?", options.map((i) => [i.id, `${i.name} (Level ${Number(i.system?.itemLevel ?? 0)})`]));
  const item = a.items.get(id);
  if (!item) return false;
  const from = Number(item.system?.itemLevel ?? 0);
  const level = refinedLevel(from, levelOf(a));
  if (level === null) return warn(`Refined Toxin: ${item.name} is Level ${from}; it cannot rise above your Level (${levelOf(a)}).`);
  // Graham's Q3: the core does not record who made a poison, so you confirm it.
  if (!await confirm("Refined Toxin", `<p>Did you personally prepare this dose of <strong>${esc(item.name)}</strong>?</p>`)) return false;
  const original = item.name;
  const made = await oneDose(a, item, { name: `${original} (refined)`, "system.itemLevel": level, [`flags.${MODULE_ID}.refinedFrom`]: { name: original, level: from } });
  return card(a, "Refined Toxin", [p(`One dose of <strong>${esc(original)}</strong>${made && made.id !== item.id ? " (now its own item)" : ""} is treated as Level <strong>${level}</strong> for its saving throw until your next daily preparation. Its damage, conditions, incubation, duration and stages do not change.`)]);
}

/* ================================================================== */
/* Unmoving Shadow                                                      */
/* ================================================================== */

async function markActed(actor) {
  const tk = turnNow();
  if (!tk) return;
  if (state(actor).actedTurn !== tk) await setState(actor, { actedTurn: tk });
  if (ownEffects(actor, UNMOVING_KEY).length) await removeEffects(actor, UNMOVING_KEY);
}

export async function onStrikeResolvedB8(ctx = {}) {
  const { attacker, target } = ctx;
  if (!attacker?.isOwner) return;
  if (target) await ambushStruck(attacker, target);
  if (own(attacker, "Unmoving Shadow")) await markActed(attacker);
}

export async function onTokenMovedB8(doc, changes, options, userId) {
  if (!("x" in (changes ?? {})) && !("y" in (changes ?? {}))) return;
  if (userId !== globalThis.game?.user?.id) return;
  const actor = doc?.actor;
  if (!actor?.isOwner || !own(actor, "Unmoving Shadow")) return;
  if (combat()) await markActed(actor);
  else await removeEffects(actor, UNMOVING_KEY);
}

export async function onTurnEndedB8({ actor, combatant, combat: c } = {}) {
  if (!actor || !actingGM() || !own(actor, "Unmoving Shadow")) return;
  const ended = endedTurnOf({ round: c?.round, turn: c?.turn, index: Array.from(c?.turns ?? []).findIndex((t) => t.id === combatant?.id) });
  const endedTurn = c?.started ? `${c.id}:${ended.round}:${ended.turn}` : "";
  const hidden = hiddenNow(actor);
  if (!unmovingApplies({ hidden, actedTurn: state(actor).actedTurn, endedTurn })) {
    if (!hidden) await removeEffects(actor, UNMOVING_KEY);
    return;
  }
  if (ownEffects(actor, UNMOVING_KEY).length) return;
  await h().createEffectsOn(actor, [effect(UNMOVING_KEY, {
    name: "Unmoving Shadow (+2 Stealth DC)", img: "icons/svg/mystery-man.svg",
    description: "Your Stealth DC is +2 against attempts to locate you. It ends when you move, attack or stop being Hidden.",
    sys: { defenceDC: [{ dc: "skillDC:stealth", value: UNMOVING_SHADOW.dc, type: "untyped", label: "Unmoving Shadow", scope: "against attempts to locate you" }] }
  })]);
  await card(actor, "Unmoving Shadow", [p("You end your turn Hidden and still: your <strong>Stealth DC is +2</strong> against attempts to locate you until you move, attack or stop being Hidden.")]);
}

/** Hidden ends: so does Unmoving Shadow. */
export async function onEffectDeletedB8(eff) {
  const actor = eff?.parent;
  if (!actor?.isOwner || !actingGM()) return;
  if (!ownEffects(actor, UNMOVING_KEY).length || hiddenNow(actor)) return;
  await removeEffects(actor, UNMOVING_KEY);
}

/* ================================================================== */
/* Use buttons                                                          */
/* ================================================================== */

async function breakContact(a) {
  if (!hiddenNow(a)) return warn("Break Contact: you must be Hidden.");
  if (combat()) {
    const left = Number(a.system?.resources?.reactions?.value ?? 0);
    if (left <= 0) return warn("Break Contact: no reaction left.");
    await a.update({ "system.resources.reactions.value": left - 1 });
  }
  await h().armMove(a, { maxFeet: 5, speedKey: "", provokes: false, note: "Break Contact: Step up to 5 feet." }, "Break Contact");
  return card(a, "Break Contact", [p("<strong>Step up to 5 feet</strong> now (your reaction). If the new space keeps suitable cover or concealment, you <strong>remain Hidden</strong> with no Hide check. If no such space was available, the reaction has no effect.")]);
}

async function ghostEntry(a) {
  if (!hiddenNow(a)) return warn("Ghost Entry: you must be Hidden.");
  return hideAgainstObservers(a, "Ghost Entry");
}

async function quietCamp(a) {
  const dc = 10 + total(a, "survival");
  return card(a, "Quiet Camp", [p(`10 minutes: you conceal the campsite. Its signs are covered as <strong>Cover Tracks</strong>: a creature tracking you from it must succeed at a Tracking check against your Tracking DC (<strong>${dc}</strong>, before any adjustment for a large group). The group need not travel at half Speed for it.`)]);
}

async function universalSpeaker(a, item) {
  const mine = tokenOf(a);
  const allies = Array.from(globalThis.game?.user?.targets ?? []).filter((t) => t.actor && t.actor !== a && (!mine || sameSide(t, mine)));
  if (allies.length > UNIVERSAL_SPEAKER.allies) return warn(`Universal Speaker: up to ${UNIVERSAL_SPEAKER.allies} allies (target them).`);
  if (!(await spendUse(item, "Universal Speaker"))) return false;
  const row = { kind: "modifier", value: UNIVERSAL_SPEAKER.save, type: "untyped", label: "Universal Speaker", scope: "Saves against Linguistic or Word effects", auto: true, when: { checkTypes: ["save"], traits: [...UNIVERSAL_SPEAKER.traits] } };
  const make = () => effect(SPEAKER_KEY, {
    name: "Universal Speaker", img: "icons/svg/sound.svg", seconds: UNIVERSAL_SPEAKER.seconds,
    description: "You understand and are understood by any creature with a language within 60 feet; +2 to saves against Linguistic or Word effects.", sys: { conditionals: [row] }
  });
  for (const who of [a, ...allies.map((t) => t.actor)]) await h().createEffectsOn(who, [make()]);
  return card(a, "Universal Speaker", [p(`For 10 minutes, you${allies.length ? ` and ${allies.map((t) => esc(t.name)).join(", ")}` : ""} understand and are understood by any creature with a language within 60 feet, as if you shared a tongue, and gain <strong>+2</strong> to saves against effects with the Linguistic or Word trait.`)]);
}

const use = (hint, fn) => ({ hint, use: fn });
export const B8_AUTOMATIONS = Object.freeze({
  "break contact": use("Reaction, while Hidden: Step up to 5 feet and remain Hidden if the space allows.", (a) => breakContact(a)),
  "ghost entry": use("While Hidden: open or close a door quietly (Stealth against those who could notice).", (a) => ghostEntry(a)),
  "quiet camp": use("10 minutes, breaking camp: conceal the campsite as Cover Tracks.", (a) => quietCamp(a)),
  "universal speaker": use("Once a day, 10 minutes: you and up to five targeted allies share every tongue within 60 feet.", (a, item) => universalSpeaker(a, item)),
  "measured dose": use("Dilute one Injury or Contact poison dose into two measured doses (once per preparation).", (a) => measuredDose({ actorUuid: a.uuid })),
  "refined toxin": use("Refine one dose you prepared: 1 Level higher until your next preparation.", (a) => refinedToxin({ actorUuid: a.uuid }))
});

/** Persuasive Linguist: Linguistics for Make an Impression and Request (core registerSkillSubstitution). */
export const SKILL_SUBSTITUTIONS_B8 = Object.freeze({
  "Persuasive Linguist": [{ action: "makeAnImpression", skill: "linguistics" }, { action: "request", skill: "linguistics" }]
});

/* ================================================================== */
/* Card buttons                                                         */
/* ================================================================== */

const BUTTONS = {
  "ambush": ambushMark,
  "hide-check": async ({ actorUuid, label }) => hideAgainstObservers(await fromUuid(actorUuid), label || "Silent Hands"),
  "measured": measuredDose,
  "refined": refinedToxin
};

export function bindCardButtonsB8(message, html) {
  if (!message?.getFlag?.(MODULE_ID, B8)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  for (const b of root?.querySelectorAll?.("[data-ds8]") ?? []) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const run = BUTTONS[b.dataset.ds8];
      if (!run) return;
      b.disabled = true;
      try {
        const data = JSON.parse(b.dataset.ds8Data || "{}");
        if (data.actorUuid) {
          const a = await fromUuid(data.actorUuid);
          if (!a?.isOwner) { b.disabled = false; return warn("That is for its owner to press."); }
        }
        const done = await run(data);
        if (done === false) b.disabled = false;
      } catch (err) { console.warn("Dreams & Shadows | Block 8 button", err); b.disabled = false; }
    });
  }
}
