/**
 * Dreams & Shadows — Block 7b (0.9.0): the Assassin, Rogue, Knife Fighter,
 * Mastermind and Ranger class feats of Chapter 5, the Foundry halves. The
 * rules are in block7b.mjs (pure). Rulings: docs/blocks/BLOCK7_AUDIT.md and
 * Graham's four of 15 December 2026 for 7b.
 *
 * Core seams used (TRG Prime 3.721.57): strike riders (S1), the Strike's
 * resolved announcement with Sneak Attack, Death Mark and Hidden, a known
 * critical's set result, affliction modifiers (S3), Sense Weakness's helpers,
 * hook and declarations (S4) and Swift Pursuit's declared reach (S9); and the
 * core's defence offers, critical reactions, reaction steps and feat
 * automations.
 */
import {
  skillDC, sneakOrMark, freshThisRound, armourGap, bloodSignaturePrecision, BLOOD_SIGNATURE_SECONDS, bloodSignatureBleeds,
  cripplingMarkResult, KILLERS_PATIENCE_DICE, endedTurnOf, measuredStalkerStep, oneWithTheKill, ONE_WITH_THE_KILL_IMMUNITY_SECONDS,
  PERFECT_ANGLE, RUTHLESS_RAISE, stepUp, bookDegreeB7b, isPoison, injuryDelivered, bleedingPrecision, isKnife,
  exploitOpeningDice, couldSee, silentFinishDC, CHAINED, DIRECT_RANGE, PREDICTIVE, STALKER_AMBUSH
} from "./block7b.mjs";
import { gridFeet } from "./block7a.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B7 = "b7b";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const norm = (s) => String(s ?? "").trim().toLowerCase();
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => norm(i.name) === norm(name)) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const classBonusOf = (actor) => Number(actor?.system?.identity?.classBonus ?? 0) || 0;
const ranks = (actor, key) => Number(actor?.system?.skills?.[key]?.ranks ?? 0) || 0;
const total = (actor, key) => Number(actor?.system?.skills?.[key]?.total ?? 0) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B7) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B7, { ...state(actor), ...patch });
const combat = () => (globalThis.game?.combat?.started ? globalThis.game.combat : null);
const roundKey = () => (combat() ? `${combat().id}:${Number(combat().round ?? 0)}` : null);
const turnKey = () => (combat() ? `${combat().id}:${Number(combat().round ?? 0)}:${Number(combat().turn ?? 0)}` : null);
const coreTurnKey = () => (combat() ? `${Math.trunc(Number(combat().round) || 0)}:${String(combat().combatant?.id ?? "")}` : "");
const focusReady = (item) => Boolean(item) && Number(item.system?.usesValue ?? 0) > 0;
const spendFocus = async (item) => item?.update({ "system.usesValue": Math.max(0, Number(item.system?.usesValue ?? 0) - 1) });
const HIDDEN = ["hidden", "undetected", "unnoticed", "invisible"];
const hiddenNow = (actor) => HIDDEN.some((c) => actor?.hasCondition?.(c));
const undetectedNow = (actor) => ["undetected", "unnoticed"].some((c) => actor?.hasCondition?.(c));
// Never the Detached Shadow (Block 7a), which is a token of the same actor.
const tokenOf = (actor) => actor?.token?.object ?? (actor?.getActiveTokens?.() ?? []).find((t) => !t.document?.getFlag?.(MODULE_ID, "shadowOf")) ?? null;
const at = (t) => { const d = t?.document ?? t; return { x: d?._source?.x ?? d?.x, y: d?._source?.y ?? d?.y }; };
const feetBetween = (a, b) => (!a || !b ? Infinity
  : gridFeet(at(a), at(b), Number(globalThis.canvas?.grid?.size ?? 100), Number(globalThis.canvas?.scene?.grid?.distance ?? 5)));
const targetToken = () => globalThis.game?.user?.targets?.first?.() ?? null;
const actingGM = () => {
  const me = globalThis.game?.user;
  if (!me?.isGM) return false;
  const gms = Array.from(globalThis.game?.users ?? []).filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id));
  return gms[0]?.id === me.id;
};

/** The creature this actor's Death Mark names ("" when none). */
export function deathMarkOf(actor) {
  for (const e of Array.from(actor?.appliedEffects ?? actor?.effects ?? [])) {
    if (e?.disabled) continue;
    const uuid = String(e?.flags?.[SYSTEM_ID]?.deathMark?.uuid ?? "").trim();
    if (uuid) return uuid;
  }
  return "";
}
/** The creatures flat-footed to this actor through Sense Weakness (core 3.721.57): its own, or one shared with it. */
export function senseWeaknessOn(actor) {
  const out = new Set();
  for (const e of Array.from(actor?.effects ?? [])) {
    if (e?.disabled) continue;
    const uuid = String(e?.flags?.[SYSTEM_ID]?.senseWeakness?.targetUuid ?? "").trim();
    if (uuid) out.add(uuid);
  }
  return out;
}
const ownSenseWeakness = (actor) => Array.from(actor?.effects ?? []).filter((e) => !e.disabled && e.flags?.[SYSTEM_ID]?.senseWeakness?.targetUuid && !e.flags[SYSTEM_ID].senseWeakness.shared);

async function card(actor, title, lines, { gmOnly = false, ownersOnly = false } = {}) {
  const users = Array.from(globalThis.game.users ?? []);
  const data = {
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`,
    flags: { [MODULE_ID]: { b7b: true } }
  };
  if (gmOnly) data.whisper = users.filter((u) => u.isGM).map((u) => u.id);
  else if (ownersOnly) data.whisper = users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
  return ChatMessage.create(data);
}
function effect(key, { name, description = "", changes = [], seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {} }) {
  const flagsSys = { ...sys };
  if (seconds > 0 && Number.isFinite(seconds)) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes, flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
async function confirm(title, html) {
  return foundry.applications.api.DialogV2.confirm({ window: { title }, content: html, rejectClose: false }).catch(() => false);
}
async function apSpend(actor, cost, label) {
  if (!combat() || !cost) return true;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (ap < cost) return warn(`${label}: ${cost} AP required.`);
  await actor.update({ "system.resources.ap.value": ap - cost });
  return true;
}
/** "Until the end of [whose] next turn", in the core's clock (3.707.2). */
const untilEndOfNextTurnOf = (actor) => (combat() ? { endsAtTurnEndOf: { of: actor.uuid, castTurn: coreTurnKey() } } : null);
/** A creature flat-footed to `holder`'s attacks only, by the core's declaration (3.721.9). */
function flatFootedToEffect(holder, target, label, { endOfThisTurn = false } = {}) {
  const sys = { flatFootedTargets: { targetUuids: [target.uuid], label } };
  let seconds = 0;
  if (combat()) {
    if (endOfThisTurn) sys.endsAtTurnEndOf = { of: holder.uuid, castTurn: "" };
    else Object.assign(sys, untilEndOfNextTurnOf(holder));
  } else seconds = 6;
  return effect(`ds-ff-${norm(label).replace(/[^a-z0-9]+/g, "-")}`, {
    name: `${label}: ${target.name} is Flat-Footed to you`, img: "icons/svg/falling.svg",
    description: `${target.name} is Flat-Footed against your attacks.`, seconds, sys
  });
}

/* ================================================================== */
/* Strike riders (core S1)                                              */
/* ================================================================== */

const preyMatches = (actor, target) => {
  const prey = actor?.flags?.[SYSTEM_ID]?.huntedPrey;
  if (!prey || !target) return false;
  const tok = target.token ?? null;
  if (prey.tokenId && tok) return prey.tokenId === tok.id;
  return Boolean(prey.actorId) && prey.actorId === target.id;
};
const hunterMethod = (actor) => norm(Array.from(actor?.items ?? []).find((i) => i.type === "ability" && norm(i.name) === "hunter's method")?.flags?.[SYSTEM_ID]?.hunterMethodChoice);
const signatureOn = (target) => Array.from(target?.effects ?? []).find((e) => !e.disabled && e.getFlag?.(MODULE_ID, "bloodSignature")) ?? null;

/** What Block 7b's feats add to one Strike. */
export async function strikeRiderB7b(ctx = {}) {
  const a = ctx.attacker;
  const t = ctx.target;
  if (!a || !t) return null;
  const out = [];
  const st = state(a);
  if (own(a, "Armour Gap") && sneakOrMark(ctx) && freshThisRound(st.armourGapRound, ctx.roundKey)) {
    out.push({ label: "Armour Gap", ignoreDR: armourGap(classBonusOf(a)), spend: async (r) => { if (r.hits && ctx.roundKey) await setState(a, { armourGapRound: ctx.roundKey }); } });
  }
  if (own(a, "Killer's Patience") && st.killersPatience?.targetUuid === t.uuid && sneakOrMark(ctx)) {
    out.push({ label: "Killer's Patience", advantage: true, precisionDice: KILLERS_PATIENCE_DICE, line: "Killer's Patience: Advantage and +2d6 precision; the designation is spent, hit or miss.",
      spend: async () => setState(a, { killersPatience: null }) });
  }
  const ms = st.measured;
  if (own(a, "Measured Stalker") && ctx.deathMark && ms?.armedRound && combat() && Number(combat().round) === Number(ms.armedRound)) {
    out.push({ label: "Measured Stalker", advantage: true, precisionDice: 1,
      line: `Measured Stalker: if this attack misses, you remain Hidden to ${esc(t.name)} (the core never reveals you; the GM keeps your detection state).`,
      spend: async () => setState(a, { measured: { markUuid: "", rounds: 0, armedRound: 0 } }) });
  }
  if (own(a, "Perfect Killing Angle") && ctx.hidden && sneakOrMark(ctx)) {
    const gate = await h().traitCheck?.(a, { traits: "Flourish" });
    if (!gate?.blocked && await confirm("Perfect Killing Angle", `<p>Declare a <strong>Perfect Killing Angle</strong> (Flourish) on this Strike against ${esc(t.name)}? +2 base damage, one more precision die, and Deadly on a Critical${ctx.deadly ? " (Deadly 2: already Deadly)" : ""}.</p>`)) {
      out.push({ label: "Perfect Killing Angle", baseDamage: PERFECT_ANGLE.baseDamage, precisionDice: PERFECT_ANGLE.precisionDice, deadly: true,
        spend: async () => h().recordTraitUsage?.(a, { traits: "Flourish" }) });
    }
  }
  if (own(a, "Ruthless Precision") && sneakOrMark(ctx)) out.push({ label: "Ruthless Precision", criticalResultUp: RUTHLESS_RAISE });
  if (own(a, "Exploit Opening") && senseWeaknessOn(a).has(t.uuid) && freshThisRound(st.exploitTurn, ctx.turnKey)) {
    out.push({ label: "Exploit Opening", precisionDice: exploitOpeningDice(a.system?.combat?.bab?.total),
      spend: async (r) => { if (r.hits && ctx.turnKey) await setState(a, { exploitTurn: ctx.turnKey }); } });
  }
  if (own(a, "Stalker's Ambush") && hunterMethod(a) === "stalker" && preyMatches(a, t) && freshThisRound(st.stalkerRound, ctx.roundKey)) {
    const burn = async () => { if (ctx.roundKey) await setState(a, { stalkerRound: ctx.roundKey }); };
    out.push(ctx.hidden ? { label: "Stalker's Ambush", keen: true, baseDamage: STALKER_AMBUSH.baseDamage, spend: burn } : { label: "Stalker's Ambush (not Hidden)", spend: burn });
  }
  const sig = signatureOn(t);
  const by = sig?.getFlag?.(MODULE_ID, "bloodSignature");
  if (by?.uuid === a.uuid) {
    const n = bloodSignaturePrecision(ranks(a, "stealth"));
    if (n > 0) out.push({ label: "Blood Signature", precision: n });
  } else if (by?.uuid && Number(tokenOf(a)?.document?.disposition ?? 0) === Number(by.disposition ?? NaN)) {
    out.push({ label: `Blood Signature (${by.name})`, baseDamage: 1 });
  }
  return out.length ? out : null;
}

/* ================================================================== */
/* After the Strike (the attacking client)                              */
/* ================================================================== */

export async function onStrikeResolvedB7b(ctx = {}) {
  const a = ctx.attacker;
  const t = ctx.target;
  if (!a || !t || !a.isOwner) return;
  const tk = turnKey();
  // What Killer's Patience and Measured Stalker need: who was struck this turn.
  if (tk && (own(a, "Killer's Patience") || own(a, "Measured Stalker"))) {
    const st = state(a);
    const struck = st.struckTurn === tk ? [...(st.struck ?? [])] : [];
    if (!struck.includes(t.uuid)) struck.push(t.uuid);
    await setState(a, { struckTurn: tk, struck });
  }
  // PREDICTIVE DEFENCE: the attack missed the creature it protected.
  await predictiveMiss(ctx);
  if (!ctx.hits) return;
  await oneWithTheKillZero(ctx);
  const mark = Boolean(ctx.deathMark);
  if (ctx.critical && mark && own(a, "Blood Signature")) await offerBloodSignature(a, t);
  if (ctx.sneakAttack && mark && own(a, "Crippling Mark")) await cripplingMark(a, t);
  if ((ctx.sneakAttack || mark) && own(a, "Predatory Opening") && freshThisRound(state(a).predatoryRound, roundKey())) {
    if (roundKey()) await setState(a, { predatoryRound: roundKey() });
    await h().createEffectsOn(a, [flatFootedToEffect(a, t, "Predatory Opening", { endOfThisTurn: true })]);
    await card(a, "Predatory Opening", [p(`${esc(t.name)} is <strong>Flat-Footed against you</strong> until the end of your current turn.`)]);
  }
  if (isKnife(ctx.weaponGroup) && ctx.targetFlatFooted && own(a, "Knife Fighter") && own(a, "Bleeding Precision") && freshThisRound(state(a).bleedTurn, tk) && !ctx.damageWithheld && !ctx.damageVoided) {
    if (tk) await setState(a, { bleedTurn: tk });
    const n = bleedingPrecision(classBonusOf(a));
    await h().applyConditionTagsTo(t, [{ key: "bleeding", label: "Bleeding", value: n }]);
    await card(a, "Bleeding Precision", [p(`The knife opens a deliberate wound: <strong>Bleeding ${n}</strong> on ${esc(t.name)}.`), p("<em>Only if Knife Fighter's precision damage reached it: a creature immune to precision damage takes no bleed (remove it by hand).</em>")]);
  }
  if (ctx.attackerHidden && (ctx.sneakAttack || mark) && own(a, "Unseen Execution") && Number(t.system?.resources?.hp?.value ?? 1) <= 0) {
    await card(a, "Unseen Execution", [p(`${esc(t.name)} is defeated. Creatures other than it do not automatically detect you because of this Strike: you keep the detection state you had before it (the core never reveals you; the GM keeps it).`), p("<em>It does not conceal the body, the wound, the sound of the fall or an obvious missile trajectory.</em>")]);
  }
}

async function offerBloodSignature(a, t) {
  // Not on a creature this hit has already reduced to 0 HP: the signature would end at once (Graham, 15 December 2026).
  if (Number(t?.system?.resources?.hp?.value ?? 1) <= 0) return;
  if (!await confirm("Blood Signature", `<p>Leave a <strong>Blood Signature</strong> on ${esc(t.name)}? It lasts 1 minute or until it is reduced to 0 HP. Only one at a time: any other you have left fades.</p>`)) return;
  const disposition = Number(tokenOf(a)?.document?.disposition ?? 0);
  await h().createEffectsOn(t, [effect("ds-blood-signature", {
    name: `Blood Signature (${a.name})`, img: "icons/svg/blood.svg", seconds: BLOOD_SIGNATURE_SECONDS,
    description: `${a.name}'s Blood Signature: +1 precision damage from ${a.name}'s attacks for every 3 Stealth ranks; 1d6 persistent bleed the first time it moves more than 10 feet on its turn; ${a.name}'s allies who strike it gain +1 circumstance to damage. Ends at 0 HP.`,
    extra: { bloodSignature: { uuid: a.uuid, name: a.name, disposition, markUuid: t.uuid, bled: false } }
  })]);
  await card(a, "Blood Signature", [p(`A whisper in blood: <strong>${esc(t.name)}</strong> carries your Blood Signature for 1 minute.`)]);
}

async function cripplingMark(a, t) {
  const dc = skillDC(total(a, "stealth"));
  const save = await h().rollCheck({ actor: t, type: "save", subject: "fortitude", label: `Crippling Mark — Fortitude (DC ${dc})`, dc });
  const result = cripplingMarkResult(save?.outcome?.degree?.key ?? save?.outcome?.degree);
  const lines = [p(`${esc(t.name)}'s Fortitude against your Stealth DC ${dc}: <strong>${esc(bookDegreeB7b(save?.outcome?.degree?.key ?? save?.outcome?.degree) || "—")}</strong>.`)];
  if (result.slowed) {
    await h().applyConditionTagsTo(t, [{ key: "slowed", label: "Slowed", value: 1 }], combat() ? { endsAtTurnEndOf: { of: t.uuid, castTurn: coreTurnKey() } } : {});
    lines.push(p(`<strong>Slowed 1</strong> until the end of its next turn.`));
  }
  if (result.flatFootedToYou) {
    await h().createEffectsOn(a, [flatFootedToEffect(a, t, "Crippling Mark")]);
    lines.push(p(`On the Fumble it is also <strong>Flat-Footed against you</strong> until the end of your next turn.`));
  }
  if (!result.slowed) lines.push(p("No effect."));
  await card(a, "Crippling Mark", lines);
}

/* ================================================================== */
/* One with the Kill (a known critical, core 3.721.22 and 3.721.57)      */
/* ================================================================== */

export const ONE_WITH_THE_KILL = Object.freeze({
  known: async ({ attacker: a, target: t } = {}) => {
    if (!a || !t || !a.isOwner) return null;
    const item = own(a, "One with the Kill");
    if (!item || deathMarkOf(a) !== t.uuid || !focusReady(item)) return null;
    if (Array.from(t.effects ?? []).some((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-owk-immune")) return null;
    if (!await confirm("One with the Kill", `<p>A critical against your Death Mark. Use <strong>One with the Kill</strong> (Focus)? ${esc(t.name)} makes a Fortitude save against your Stealth DC.</p>`)) return null;
    await spendFocus(item);
    const dc = skillDC(total(a, "stealth"));
    const save = await h().rollCheck({ actor: t, type: "save", subject: "fortitude", label: `One with the Kill — Fortitude (DC ${dc})`, dc });
    const ff = Boolean(t.hasCondition?.("flatFooted")) || hiddenNow(a)
      || Array.from(a.appliedEffects ?? a.effects ?? []).some((e) => !e.disabled && (e.flags?.[SYSTEM_ID]?.flatFootedTargets?.targetUuids ?? []).includes(t.uuid));
    const r = oneWithTheKill(save?.outcome?.degree?.key ?? save?.outcome?.degree, { flatFooted: ff });
    await h().createEffectsOn(t, [effect("ds-owk-immune", { name: "Immune to One with the Kill", img: "icons/svg/skull.svg", seconds: ONE_WITH_THE_KILL_IMMUNITY_SECONDS, description: "Immune to One with the Kill for 1 hour." })]);
    if (r.zeroHP) await setState(a, { owkZero: t.uuid });
    const said = `One with the Kill (${r.degree}${ff ? "" : "; not flat-footed, one step better for it"}): ${r.line}`;
    return { raise: r.raise, label: "One with the Kill", line: said, ...(r.injuryResult ? { injuryResult: r.injuryResult } : {}) };
  }
});
/** Its Failure: "instantly reduced to 0 HP, bypassing resistances and triggering the dying condition", once the Strike is done. */
export async function oneWithTheKillZero(ctx = {}) {
  const a = ctx.attacker;
  const t = ctx.target;
  if (!a?.isOwner || !t || state(a).owkZero !== t.uuid) return;
  await setState(a, { owkZero: null });
  const hp = Number(t.system?.resources?.hp?.value ?? 0) + Number(t.system?.resources?.hp?.temp ?? 0);
  if (hp > 0) await h().applyTypedDamage(t, { amount: hp, type: "untyped", ignoreDefences: true, isCritical: true, sourceName: a.name, sourceUuid: a.uuid });
}

/* ================================================================== */
/* Afflictions (core S3): Marked for Poison, Toxin Marked                */
/* ================================================================== */

export function afflictionModifierB7b({ target, item, source, delivery, initial, degree } = {}) {
  if (!source || !isPoison(item)) return null;
  const out = { label: "", saveModifier: 0, startingStageUp: 0, damagePerDie: 0 };
  const labels = [];
  if (own(source, "Toxin Marked")) {
    out.saveModifier -= 2;
    if (injuryDelivered(item, delivery)) out.damagePerDie += 1;
    labels.push("Toxin Marked");
  }
  const d = bookDegreeB7b(degree);
  if (initial && ["failure", "fumble", "blunder"].includes(d) && own(source, "Marked for Poison") && deathMarkOf(source) === target?.uuid) {
    out.startingStageUp += 1;
    labels.push("Marked for Poison");
  }
  if (!labels.length) return null;
  out.label = labels.join(", ");
  return out;
}

/* ================================================================== */
/* The turn's end (the acting GM): Killer's Patience, Measured Stalker   */
/* ================================================================== */

export async function onTurnEndedB7b({ actor, combatant, combat: c } = {}) {
  if (!actor || !actingGM()) return;
  // The turn that ENDED, not the one the combat has already advanced to (found live, 0.9.0).
  const ended = endedTurnOf({ round: c?.round, turn: c?.turn, index: Array.from(c?.turns ?? []).findIndex((t) => t.id === combatant?.id) });
  const tk = c?.started ? `${c.id}:${ended.round}:${ended.turn}` : null;
  const st = state(actor);
  const struck = st.struckTurn === tk ? (st.struck ?? []) : [];
  if (own(actor, "Measured Stalker")) {
    const mark = deathMarkOf(actor);
    const next = measuredStalkerStep(st.measured, { markUuid: mark, undetected: undetectedNow(actor), attackedMark: struck.includes(mark), round: ended.round });
    await setState(actor, { measured: next });
    if (next.armedRound && !st.measured?.armedRound) {
      await card(actor, "Measured Stalker", [p("You have observed your Death Mark undetected for 2 full rounds: your first attack against it next round has Advantage and one more precision die.")], { ownersOnly: true });
    }
  }
  if (own(actor, "Killer's Patience")) {
    // "before the end of your next turn": a designation from your last turn ends now.
    if (st.killersPatience && st.killersPatience.turnKey !== tk) await setState(actor, { killersPatience: null });
    if (!hiddenNow(actor)) return;
    const candidates = Array.from(c?.combatants ?? []).filter((cb) => cb.actor && cb.actor.uuid !== actor.uuid && !cb.defeated && !struck.includes(cb.actor.uuid)
      && Number(cb.token?.disposition ?? 0) !== Number(tokenOf(actor)?.document?.disposition ?? 0));
    if (!candidates.length) return;
    await h().askReactor(actor, {
      title: "Killer's Patience",
      content: `<p>${esc(actor.name)} ends the turn Hidden. Designate a creature for <strong>Killer's Patience</strong>? Your first qualifying Strike against it before the end of your next turn has Advantage and +2d6 precision.</p>`,
      step: "ds-killers-patience",
      data: { turnKey: tk, candidates: candidates.map((cb) => ({ uuid: cb.actor.uuid, name: cb.token?.name ?? cb.actor.name })) }
    });
  }
}
async function killersPatienceStep(actor, answer, data) {
  const list = data?.candidates ?? [];
  if (!list.length) return null;
  const uuid = list.length === 1 ? list[0].uuid : await h().chooseFromList("Killer's Patience", "Designate which creature?", list.map((c) => [c.uuid, c.name]));
  if (!uuid) return null;
  const name = list.find((c) => c.uuid === uuid)?.name ?? "the creature";
  await setState(actor, { killersPatience: { targetUuid: uuid, name, turnKey: data.turnKey ?? null } });
  await card(actor, "Killer's Patience", [p(`<strong>${esc(name)}</strong> is designated. Your first qualifying Strike against it before the end of your next turn has Advantage and +2d6 precision, hit or miss.`)], { ownersOnly: true });
  return true;
}

/* ================================================================== */
/* Exploit the Moment (a creature becomes Flat-Footed by another's act)  */
/* ================================================================== */

const agileOrFinesseMelee = (actor) => Array.from(actor?.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped
  && String(i.system?.attackMode ?? "melee") === "melee" && /\b(agile|finesse)\b/i.test(String(i.system?.traits ?? "")));
const reachOf = (actor) => (Array.from(actor?.items ?? []).some((i) => i.type === "weapon" && i.system?.equipped && /\breach\b/i.test(String(i.system?.traits ?? ""))) ? 10 : 5);

export async function onEffectCreatedB7b(effectDoc) {
  if (!actingGM()) return;
  // One Blood Signature at a time; a new Death Mark lets the old one fade.
  if (effectDoc?.getFlag?.(MODULE_ID, "bloodSignature")) await oneSignature(effectDoc);
  if (effectDoc?.flags?.[SYSTEM_ID]?.deathMark?.uuid) await onMarkChangedB7b(effectDoc);
  if (!combat()) return;
  const victim = effectDoc?.parent;
  if (!victim || victim.documentName !== "Actor" || !effectDoc.statuses?.has?.("flatFooted")) return;
  const victimToken = tokenOf(victim);
  for (const tok of Array.from(globalThis.canvas?.tokens?.placeables ?? [])) {
    const a = tok.actor;
    if (!a || a.uuid === victim.uuid || tok.document?.getFlag?.(MODULE_ID, "shadowOf")) continue;
    if (!own(a, "Exploit the Moment")) continue;
    if (Number(a.system?.resources?.reactions?.value ?? 0) <= 0) continue;
    if (Number(tok.document?.disposition ?? 0) === Number(victimToken?.document?.disposition ?? NaN)) continue;
    if (!agileOrFinesseMelee(a).length || feetBetween(tok, victimToken) > reachOf(a)) continue;
    // Another creature's action: not this actor's own Feint or Diversion (the core records who).
    if (String(victim.getFlag?.(SYSTEM_ID, "flatFootedFrom")?.uuid ?? "") === a.uuid) continue;
    h().askReactor(a, {
      title: "Exploit the Moment",
      content: `<p>${esc(victimToken?.name ?? victim.name)} has just become <strong>Flat-Footed</strong>. Reaction: a melee Strike against it with an Agile or Finesse weapon, at your current multiple attack penalty?</p>`,
      step: "ds-exploit-the-moment", data: { tokenUuid: victimToken?.document?.uuid ?? "" }
    }).catch(() => null);
  }
}
async function exploitTheMomentStep(actor, answer, data) {
  const doc = data?.tokenUuid ? await fromUuid(data.tokenUuid).catch(() => null) : null;
  const tok = doc?.object ?? null;
  if (!tok) return null;
  const weapons = agileOrFinesseMelee(actor);
  const id = weapons.length === 1 ? weapons[0].id : await h().chooseFromList("Exploit the Moment", "Strike with", weapons.map((w) => [w.id, w.name]));
  const weapon = actor.items.get(id);
  if (!weapon) return null;
  const refused = await h().reactionRefusal?.(actor);
  if (refused) return warn(`Exploit the Moment: ${refused}`);
  await h().spendReaction(actor, "Exploit the Moment");
  tok.setTarget(true, { releaseOthers: true, groupSelection: false });
  await h().rollWeaponAttack(actor, weapon, { apPaid: true, skipTargetPrompt: true });
  return true;
}

/* ================================================================== */
/* Blood Signature's bleed, fading and ending (the acting GM)            */
/* ================================================================== */

export async function onTokenMovedB7b(doc, changes) {
  if (!actingGM() || !combat() || (changes?.x === undefined && changes?.y === undefined)) return;
  const actor = doc?.actor;
  const sig = signatureOn(actor);
  if (!sig) return;
  if (combat().combatant?.tokenId !== doc.id) return;
  const flag = sig.getFlag(MODULE_ID, "bloodSignature");
  if (flag.bled) return;
  const tk = turnKey();
  const before = flag.turnKey === tk ? Number(flag.feet ?? 0) : 0;
  const from = { x: doc._source?.x ?? doc.x, y: doc._source?.y ?? doc.y };
  const last = flag.turnKey === tk && flag.last ? flag.last : null;
  const moved = last ? gridFeet(last, from, Number(globalThis.canvas?.grid?.size ?? 100), Number(globalThis.canvas?.scene?.grid?.distance ?? 5)) : 0;
  const feet = before + moved;
  if (bloodSignatureBleeds(feet, flag.bled)) {
    const roll = await new Roll("1d6").evaluate();
    await h().applyConditionTagsTo(actor, [{ key: "bleeding", label: "Bleeding", value: roll.total }]);
    await sig.setFlag(MODULE_ID, "bloodSignature", { ...flag, bled: true, turnKey: tk, feet, last: from });
    await card(actor, "Blood Signature", [p(`${esc(actor.name)} moves more than 10 feet on its turn: <strong>Bleeding ${roll.total}</strong> (1d6, persistent).`)]);
    return;
  }
  await sig.setFlag(MODULE_ID, "bloodSignature", { ...flag, turnKey: tk, feet, last: from });
}
/** Where the signature's carrier stood when its turn began: the first move is measured from there. */
export async function onCombatTurnB7b(c, changes) {
  if (!actingGM() || !("turn" in (changes ?? {}) || "round" in (changes ?? {}))) return;
  const doc = c?.combatant?.token;
  const sig = signatureOn(doc?.actor);
  if (!sig) return;
  const flag = sig.getFlag(MODULE_ID, "bloodSignature");
  await sig.setFlag(MODULE_ID, "bloodSignature", { ...flag, turnKey: turnKey(), feet: 0, last: { x: doc._source?.x ?? doc.x, y: doc._source?.y ?? doc.y } });
}
/** "…or until they are reduced to 0 HP." And "if you change your Death Mark, the old signature fades." */
export async function onActorUpdatedB7b(actor, changes) {
  if (!actingGM()) return;
  const hp = foundry.utils.getProperty(changes ?? {}, "system.resources.hp.value");
  if (hp !== undefined && Number(hp) <= 0) {
    const ids = Array.from(actor?.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, "bloodSignature")).map((e) => e.id);
    if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}
async function oneSignature(effectDoc) {
  const by = effectDoc.getFlag(MODULE_ID, "bloodSignature")?.uuid;
  for (const tok of Array.from(globalThis.canvas?.tokens?.placeables ?? [])) {
    const ids = Array.from(tok.actor?.effects ?? []).filter((e) => e.id !== effectDoc.id && e.getFlag?.(MODULE_ID, "bloodSignature")?.uuid === by).map((e) => e.id);
    if (ids.length) await tok.actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}
async function onMarkChangedB7b(effectDoc) {
  const holder = effectDoc?.parent;
  const newMark = String(effectDoc?.flags?.[SYSTEM_ID]?.deathMark?.uuid ?? "");
  if (!holder || !newMark) return;
  for (const tok of Array.from(globalThis.canvas?.tokens?.placeables ?? [])) {
    const ids = Array.from(tok.actor?.effects ?? []).filter((e) => {
      const f = e.getFlag?.(MODULE_ID, "bloodSignature");
      return f?.uuid === holder.uuid && f.markUuid !== newMark;
    }).map((e) => e.id);
    if (ids.length) await tok.actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/* ================================================================== */
/* Silent Finish (the Death Mark reduced to 0 HP)                        */
/* ================================================================== */

export async function onDamageAppliedB7b({ actor: victim, sourceUuid } = {}) {
  if (!actingGM() || !victim || !sourceUuid) return;
  if (Number(victim.system?.resources?.hp?.value ?? 1) > 0) return;
  const source = await fromUuid(sourceUuid).catch(() => null);
  const a = source?.documentName === "Actor" ? source : source?.actor ?? null;
  if (!a || !own(a, "Silent Finish") || deathMarkOf(a) !== victim.uuid) return;
  h().askReactor(a, {
    title: "Silent Finish",
    content: `<p>Your Death Mark, ${esc(victim.name)}, falls. A Stealth check to Hide at once (a free action), even in plain sight?</p>`,
    step: "ds-silent-finish", data: { victimUuid: victim.uuid }
  }).catch(() => null);
}
/** Does a wall block `from`'s sight of `to`? (No canvas, no walls: not blocked.) */
function sightBlocked(from, to) {
  if (!from?.center || !to?.center) return false;
  try {
    const backend = globalThis.CONFIG?.Canvas?.polygonBackends?.sight;
    return Boolean(backend?.testCollision?.(from.center, to.center, { mode: "any", type: "sight" }));
  } catch (_e) { return false; }
}
/** The creatures that could see you, ticked by the board and confirmed by whoever answers. */
async function whoCouldSee(tokens) {
  const rows = tokens.map((t, i) => `<label style="display:block"><input type="checkbox" name="s${i}" checked> ${esc(t.name ?? t.actor?.name ?? "a creature")}</label>`).join("");
  const picked = await foundry.applications.api.DialogV2.wait({
    window: { title: "Silent Finish" }, rejectClose: false,
    content: `<p>Which of these creatures could see you? (Conscious, not Blinded and in sight are ticked; untick any too far away or otherwise unable to see you.)</p>${rows}`,
    buttons: [{ action: "ok", label: "Hide", default: true, callback: (_e, button) => tokens.filter((_t, i) => button.form?.elements?.[`s${i}`]?.checked) }]
  }).catch(() => null);
  return Array.isArray(picked) ? picked : tokens;
}
async function silentFinishStep(actor) {
  const me = tokenOf(actor);
  const hostile = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t !== me && !t.document?.getFlag?.(MODULE_ID, "shadowOf")
    && Number(t.document?.disposition ?? 0) !== Number(me?.document?.disposition ?? 0));
  // ONLY THOSE WHO COULD SEE YOU (Graham, 15 December 2026): conscious, not Blinded, sight not walled off; then confirmed.
  const likely = hostile.filter((t) => couldSee({
    conscious: Number(t.actor.system?.resources?.hp?.value ?? 0) > 0 && !["unconscious", "dying", "dead"].some((c) => t.actor.hasCondition?.(c)),
    blinded: Boolean(t.actor.hasCondition?.("blinded")),
    sightBlocked: sightBlocked(t, me)
  }));
  const seers = likely.length ? await whoCouldSee(likely) : [];
  const dc = silentFinishDC(seers.map((t) => ({ sees: true, perception: total(t.actor, "perception") })));
  const dark = actor.hasCondition?.("invisible") ? true
    : await confirm("Silent Finish", "<p>Are you in an illumination of <strong>Shadowy Darkness or less</strong>? (One step higher if so.)</p>");
  const check = await h().rollCheck({ actor, type: "skill", subject: "stealth", label: `Silent Finish — Hide${dc ? ` (the highest Perception DC, ${dc})` : ""}`, dc,
    modifiers: actor.system?.skills?.stealth?.checkModifiers ?? [{ label: "Stealth", value: total(actor, "stealth"), type: "untyped" }] });
  let d = bookDegreeB7b(check?.outcome?.degree?.key ?? check?.outcome?.degree);
  if (dark && d) d = stepUp(d);
  const lines = [p(`Hide${dc ? ` against the highest Perception DC among those who could see you (${dc})` : ""}: <strong>${esc(d || "—")}</strong>${dark ? " (one step higher: invisible or in Shadowy Darkness or less)" : ""}.`)];
  if (["critical", "success"].includes(d)) {
    await actor.toggleStatusEffect?.("hidden", { active: true });
    lines.push(p("You are <strong>Hidden</strong>."));
  } else if (!dc) lines.push(p("<em>No observer was found: the GM rules.</em>"));
  else lines.push(p("You are not Hidden."));
  await card(actor, "Silent Finish", lines);
  return true;
}

/* ================================================================== */
/* Sense Weakness (core S4): Chained Analysis, Countermeasure, Perfect Read */
/* ================================================================== */

export async function onSenseWeaknessB7b({ actor: a, target, token, degree, free, effectId } = {}) {
  if (!a?.isOwner) return;
  const d = bookDegreeB7b(degree);
  const ok = ["critical", "success"].includes(d);
  if (!ok || !target) return;
  if (d === "critical" && own(a, "Perfect Read")) {
    await card(a, "Perfect Read", [p(`A Critical on ${esc(token?.name ?? target.name)}: ask the GM to reveal one of its lowest saving throw, one resistance, one weakness or one immunity, if the skill you used could learn it.`)], { ownersOnly: true });
  }
  if (own(a, "Countermeasure")) await countermeasure(a, target, token, effectId);
  if (!free && own(a, "Chained Analysis") && freshThisRound(state(a).chainRound, roundKey())) await chainedAnalysis(a, target, token);
}
async function countermeasure(a, target, token, effectId) {
  const what = await new Promise((resolve) => {
    foundry.applications.api.DialogV2.prompt({
      window: { title: "Countermeasure" }, rejectClose: false,
      content: `<div class="form-group"><label>The ability of ${esc(token?.name ?? target.name)} your Recall Knowledge revealed (a special attack, spell, natural weapon, reaction…)</label><input type="text" name="t" autofocus></div>`,
      ok: { label: "OK", callback: (e, b) => String(b.form.elements.t.value ?? "").trim() }
    }).then(resolve).catch(() => resolve(""));
  });
  if (!what) return;
  const sw = effectId ? a.effects.get(effectId) : null;
  const clock = {};
  for (const k of ["endsAtTurnStartOf", "endsAtTurnEndOf", "conditionExpiresRound", "spellEffect", "spellEffectEnd"]) {
    const v = sw?.flags?.[SYSTEM_ID]?.[k];
    if (v !== undefined && v !== null) clock[k] = v;
  }
  const name = token?.name ?? target.name;
  await h().createEffectsOn(a, [effect("ds-countermeasure", {
    name: `Countermeasure: ${name}'s ${what}`, img: "icons/svg/shield.svg",
    description: `+2 circumstance to DB and saving throws against ${name}'s ${what}, while the Sense Weakness lasts.`,
    sys: { ...clock, conditionals: [{ kind: "modifier", value: 2, type: "circumstance", label: "Countermeasure", scope: `Saves against ${name}'s ${what}`, auto: false, when: { checkTypes: ["save"], sourceUuids: [target.uuid] } }] }
  })]);
  await card(a, "Countermeasure", [p(`Against ${esc(name)}'s <strong>${esc(what)}</strong>: +2 circumstance to your saves (a tick-box on the save) while your Sense Weakness lasts.`),
    p(`<em>DB: +2 circumstance against that ability only — the GM adds it when that ability attacks you (the core's per-attack DB cannot tell one of its attacks from another). If the ability uses neither, no benefit.</em>`)]);
}
async function chainedAnalysis(a, target, token) {
  const me = tokenOf(a);
  const kind = norm(target.system?.details?.creatureType);
  const others = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t.actor.uuid !== target.uuid && t !== me && t.visible !== false
    && kind && norm(t.actor.system?.details?.creatureType) === kind && feetBetween(me, t) <= CHAINED.rangeFeet);
  if (!others.length) return;
  const id = await h().chooseFromList("Chained Analysis", `Free Sense Weakness (−2) on another ${esc(kind)} within 30 feet?`, [["", "— none —"], ...others.map((t) => [t.id, t.name])]);
  const next = others.find((t) => t.id === id);
  if (!next) return;
  if (roundKey()) await setState(a, { chainRound: roundKey() });
  await h().useSenseWeakness(a, { target: next, free: true, observationAP: CHAINED.observationAP,
    modifiers: [{ label: "Chained Analysis", value: CHAINED.modifier, type: "circumstance" }], label: "Chained Analysis" });
}

/* ================================================================== */
/* Shared Weakness and Direct the Kill (1 AP)                            */
/* ================================================================== */

async function shareWeakness(a, { all = false } = {}) {
  const label = all ? "Direct the Kill" : "Shared Weakness";
  const mine = ownSenseWeakness(a);
  if (!mine.length) return warn(`${label}: no creature is Flat-Footed to you through Sense Weakness.`);
  const pick = mine.length === 1 ? mine[0] : a.effects.get(await h().chooseFromList(label, "Which creature?", mine.map((e) => [e.id, e.flags[SYSTEM_ID].senseWeakness.targetName || e.name])));
  if (!pick) return false;
  const sw = pick.flags[SYSTEM_ID].senseWeakness;
  const me = tokenOf(a);
  const allies = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t !== me && !t.document?.getFlag?.(MODULE_ID, "shadowOf")
    && Number(t.document?.disposition ?? 0) === Number(me?.document?.disposition ?? 0) && feetBetween(me, t) <= DIRECT_RANGE && t.actor.uuid !== sw.targetUuid);
  if (!allies.length) return warn(`${label}: no ally within 30 feet.`);
  let chosen = allies;
  if (!all) {
    const id = allies.length === 1 ? allies[0].id : await h().chooseFromList(label, "Which ally (who can hear or clearly see you)?", allies.map((t) => [t.id, t.name]));
    chosen = allies.filter((t) => t.id === id);
    if (!chosen.length) return false;
  }
  if (!await apSpend(a, 1, label)) return false;
  for (const t of chosen) {
    const data = await h().senseWeaknessEffectData({ targetUuid: sw.targetUuid, targetName: sw.targetName, degree: "success", sharedBy: a.name,
      endsAtTurnStartOf: combat() ? a.uuid : "", inCombat: Boolean(combat()), holderUuid: t.actor.uuid, worldTime: worldTime() });
    data.flags[MODULE_ID] = { [SOURCE_FLAG]: "ds-shared-weakness" };
    await h().createEffectsOn(t.actor, [data]);
  }
  await card(a, label, [p(`${esc(sw.targetName)} is <strong>Flat-Footed</strong> against the attacks of ${chosen.map((t) => `<strong>${esc(t.name)}</strong>`).join(", ")} until the start of your next turn.`),
    p("<em>Only an ally who can hear or clearly see your instruction benefits: the GM removes it from one who cannot.</em>")]);
  return true;
}

/* ================================================================== */
/* Defence offers: Knife Parry, Predictive Defence                        */
/* ================================================================== */

const wieldsKnife = (actor) => Array.from(actor?.items ?? []).some((i) => i.type === "weapon" && i.system?.equipped && isKnife(i.system?.group));
const reactionLeft = (actor) => !combat() || Number(actor?.system?.resources?.reactions?.value ?? 0) > 0;
async function spendOwnReaction(actor) {
  if (!combat()) return;
  await actor.update({ "system.resources.reactions.value": Math.max(0, Number(actor.system?.resources?.reactions?.value ?? 0) - 1) });
}
function oneAttackDB(key, label, value, type, img) {
  return effect(key, { name: `${label} (+${value} vs one attack)`, img, description: `Reaction: +${value} ${type} to DB against this attack.`,
    changes: [{ key: `system.combat.defence.${type}`, type: "custom", mode: 0, value: String(value), priority: 20 }], sys: { oneAttack: true } });
}
export const KNIFE_PARRY_OFFER = Object.freeze({
  label: "Knife Parry",
  summary: "Reaction while wielding a knife: +2 circumstance to DB against this melee attack.",
  against: "weapon",
  requires: (actor, item, event) => (event?.ranged ? "Knife Parry answers a melee attack." : !wieldsKnife(actor) ? "You are not wielding a knife." : !reactionLeft(actor) ? "No reaction left." : null),
  use: async (actor, item) => {
    await h().createEffectsOn(actor, [oneAttackDB("ds-knife-parry", "Knife Parry", 2, "circumstance", item?.img ?? "icons/svg/sword.svg")]);
    await spendOwnReaction(actor);
    await card(actor, "Knife Parry", [p("Very little blade is needed to make another miss: <strong>+2 circumstance to DB</strong> against this attack.")]);
  }
});
const predictiveRequires = (actor, item, event) => {
  if (!reactionLeft(actor)) return "No reaction left.";
  const attacker = String(event?.attackerUuid ?? "");
  const mine = new Set(ownSenseWeakness(actor).map((e) => e.flags[SYSTEM_ID].senseWeakness.targetUuid));
  return attacker && mine.has(attacker) ? null : "The attacker is not under your Sense Weakness.";
};
async function predictiveUse(actor, item, attack, protectedActor) {
  const shielded = protectedActor ?? actor;
  await h().createEffectsOn(shielded, [oneAttackDB("ds-predictive-defence", "Predictive Defence", PREDICTIVE.dodge, "dodge", item?.img ?? "icons/svg/shield.svg")]);
  await spendOwnReaction(actor);
  await setState(actor, { predictive: { attackerUuid: String(attack?.attackerUuid ?? ""), protectedUuid: shielded.uuid, at: worldTime() } });
  await card(actor, "Predictive Defence", [p(`You read the attack before it comes: <strong>+2 dodge to DB</strong> for ${esc(shielded.name)} against it. If it misses, the attacker stays Flat-Footed against your attacks until the end of your next turn.`)]);
}
export const PREDICTIVE_OFFER = Object.freeze({
  label: "Predictive Defence",
  summary: "Reaction: +2 dodge to DB against an attack by a creature under your Sense Weakness; a miss leaves it Flat-Footed to you.",
  against: "attack",
  requires: predictiveRequires,
  use: async (actor, item, attack) => predictiveUse(actor, item, attack, null)
});
export const PREDICTIVE_ALLY_OFFER = Object.freeze({
  label: "Predictive Defence (for an ally)",
  summary: "Reaction: an ally within 10 feet you can see gains +2 dodge to DB against an attack by a creature under your Sense Weakness.",
  against: "attack", forAlly: true, protects: true, reachFeet: PREDICTIVE.allyFeet,
  find: (actor) => own(actor, "Predictive Defence"),
  requires: predictiveRequires,
  use: async (actor, item, attack) => predictiveUse(actor, item, attack, attack?.protectedUuid ? await fromUuid(attack.protectedUuid).then((d) => (d?.documentName === "Actor" ? d : d?.actor ?? null)).catch(() => null) : null)
});
async function predictiveMiss(ctx) {
  for (const tok of Array.from(globalThis.canvas?.tokens?.placeables ?? [])) {
    const m = tok.actor;
    const pd = m ? state(m).predictive : null;
    if (!pd || pd.attackerUuid !== ctx.attacker?.uuid || pd.protectedUuid !== ctx.target?.uuid || worldTime() - Number(pd.at ?? 0) > 6) continue;
    if (!m.isOwner) continue;
    await setState(m, { predictive: null });
    if (ctx.missed) {
      await h().createEffectsOn(m, [flatFootedToEffect(m, ctx.attacker, "Predictive Defence")]);
      await card(m, "Predictive Defence", [p(`The attack misses: ${esc(ctx.attacker.name)} is <strong>Flat-Footed against your attacks</strong> until the end of your next turn.`)]);
    }
  }
}

/* ================================================================== */
/* Registrations' data                                                   */
/* ================================================================== */

export const B7B_REACTION_STEPS = Object.freeze({
  "ds-killers-patience": killersPatienceStep,
  "ds-exploit-the-moment": exploitTheMomentStep,
  "ds-silent-finish": silentFinishStep
});
const use = (hint, fn) => ({ hint, use: fn });
export const B7B_AUTOMATIONS = Object.freeze({
  "shared weakness": use("1 AP: a creature Flat-Footed to you through Sense Weakness is Flat-Footed to one ally within 30 feet too.", (a) => shareWeakness(a)),
  "direct the kill": use("1 AP: …to every ally within 30 feet who can hear or see you.", (a) => shareWeakness(a, { all: true })),
  "killer's patience": use("At the end of your turn, Hidden: designate a creature (asked automatically; this button for the GM's turns).", async (a) => {
    const c = combat();
    if (!c) return warn("Killer's Patience: in combat only.");
    if (!hiddenNow(a)) return warn("Killer's Patience: you are not Hidden or Undetected.");
    const tk = turnKey();
    const st = state(a);
    const struck = st.struckTurn === tk ? (st.struck ?? []) : [];
    const candidates = Array.from(c.combatants ?? []).filter((cb) => cb.actor && cb.actor.uuid !== a.uuid && !cb.defeated && !struck.includes(cb.actor.uuid)
      && Number(cb.token?.disposition ?? 0) !== Number(tokenOf(a)?.document?.disposition ?? 0));
    return killersPatienceStep(a, "yes", { turnKey: tk, candidates: candidates.map((cb) => ({ uuid: cb.actor.uuid, name: cb.token?.name ?? cb.actor.name })) });
  })
});
