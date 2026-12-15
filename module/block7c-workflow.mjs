/**
 * Dreams & Shadows — Block 7c (0.10.0): the Vexblade, Dilettante, Loremaster,
 * Adventurer and Language Master class feats of Chapter 5, and Venom in the
 * Shadow and False Trail; the Foundry halves. The rules are in block7c.mjs
 * (pure). Rulings: docs/blocks/BLOCK7_AUDIT.md (§7, "Your recommendations for
 * all"; §9 for 7c).
 *
 * Core seams used (TRG Prime 3.721.58): movement reactions denied and a move
 * without reactions (S5), a lent feat (S7), extra rest (Q9, a declaration on
 * Call of the Road), a poison dose held and delivered later, the Strike's
 * declared precision and range band. And the core's defence offers, check
 * reactions, check modifiers, spell check gates, specialist access, strike
 * riders, degree upgrades, skill substitutions, pending modifiers, perils,
 * reaction steps and feat automations.
 */
import {
  bookDegree, succeeded, skillDC, decoyLineOutcome, DECOY_LINE, confusingDefencePenalty, misdirectionOffered,
  slipBladeOffered, isLightWeapon, veinReadingDice, VEIN_READING_ACTIONS, cadenceApplies, CADENCE, curiosityAllows, CURIOSITY,
  curiosityPicks, PRACTISED_AMATEUR, SUDDEN_OBSESSION, suddenObsessionPlan, collectorPairValid, FLICK_TRAP, flickTrapDC,
  flickTrapsOver, LOREMASTER_SKILLS, appliedScholarshipBonus, rebuttalBonus, subjectKey, isRecallOrResearch, ECHOES_RESULTS,
  echoesTiring, storyForBattle, AID_ATTACKS, CANT, CHORUS_FEET
} from "./block7c.mjs";
import { gridFeet } from "./block7a.mjs";
import { OBSESSION_FLAG } from "./block4-workflow.mjs";
import { asGM, registerGMOp } from "./dreamscape-workflow.mjs";
import { BOOK_B7C } from "./block7c-text.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B7 = "b7c";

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
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;
const classBonusOf = (actor) => Number(actor?.system?.identity?.classBonus ?? 0) || 0;
const total = (actor, key) => Number(actor?.system?.skills?.[key]?.total ?? 0) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B7) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B7, { ...state(actor), ...patch });
const combat = () => (globalThis.game?.combat?.started ? globalThis.game.combat : null);
const roundKey = () => (combat() ? `${combat().id}:${Number(combat().round ?? 0)}` : null);
const coreTurnKey = () => (combat() ? `${Math.trunc(Number(combat().round) || 0)}:${String(combat().combatant?.id ?? "")}` : "");
const tokenOf = (actor) => actor?.token?.object ?? (actor?.getActiveTokens?.() ?? []).find((t) => !t.document?.getFlag?.(MODULE_ID, "shadowOf")) ?? null;
const at = (t) => { const d = t?.document ?? t; return { x: d?._source?.x ?? d?.x, y: d?._source?.y ?? d?.y }; };
const feetBetween = (a, b) => (!a || !b ? Infinity
  : gridFeet(at(a), at(b), Number(globalThis.canvas?.grid?.size ?? 100), Number(globalThis.canvas?.scene?.grid?.distance ?? 5)));
const tokensOnScene = () => Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && !t.document?.getFlag?.(MODULE_ID, "shadowOf"));
const sameSide = (a, b) => Number(a?.document?.disposition ?? 0) === Number(b?.document?.disposition ?? 0);
const reactionLeft = (actor) => !combat() || Number(actor?.system?.resources?.reactions?.value ?? 0) > 0;
const skillMods = (actor, key) => actor.system?.skills?.[key]?.checkModifiers ?? [{ label: key, value: total(actor, key), type: "untyped" }];
const skillLabel = (actor, key) => String(actor?.system?.skills?.[key]?.label ?? key);
const actingGM = () => {
  const me = globalThis.game?.user;
  if (!me?.isGM) return false;
  const gms = Array.from(globalThis.game?.users ?? []).filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id));
  return gms[0]?.id === me.id;
};

async function card(actor, title, lines, { gmOnly = false, ownersOnly = true } = {}) {
  const users = Array.from(globalThis.game.users ?? []);
  const data = {
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`,
    flags: { [MODULE_ID]: { [B7]: true } }
  };
  if (gmOnly) data.whisper = users.filter((u) => u.isGM).map((u) => u.id);
  else if (ownersOnly) data.whisper = users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
  return ChatMessage.create(data);
}
const button = (kind, label, data = {}) => `<button type="button" data-ds7c="${kind}" data-ds7c-data='${esc(JSON.stringify(data))}' style="margin:2px 0">${esc(label)}</button>`;
function effect(key, { name, description = "", changes = [], seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {} }) {
  const flagsSys = { ...sys };
  if (seconds > 0 && Number.isFinite(seconds)) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes, flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
/** "Until the beginning of your next turn": the core's clock in combat; one round out of it. */
const untilStartOfNextTurn = (actor) => (combat() ? { sys: { endsAtTurnStartOf: actor.uuid }, seconds: 0 } : { sys: {}, seconds: 6 });
/** "Until the end of [its] next turn". */
const untilEndOfNextTurn = (actor) => (combat() ? { sys: { endsAtTurnEndOf: { of: actor.uuid, castTurn: coreTurnKey() } }, seconds: 0 } : { sys: {}, seconds: 12 });
async function apSpend(actor, cost, label) {
  if (!combat() || !cost) return true;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (ap < cost) return warn(`${label}: ${cost} AP required.`);
  await actor.update({ "system.resources.ap.value": ap - cost });
  return true;
}
async function spendOwnReaction(actor) {
  if (!combat()) return;
  await actor.update({ "system.resources.reactions.value": Math.max(0, Number(actor.system?.resources?.reactions?.value ?? 0) - 1) });
}
async function askNumber(title, label, value = "") {
  const out = await foundry.applications.api.DialogV2.prompt({
    window: { title }, rejectClose: false,
    content: `<div class="form-group"><label>${esc(label)}</label><input type="number" name="n" value="${esc(value)}" autofocus></div>`,
    ok: { label: "OK", callback: (e, b) => Number(b.form.elements.n.value) }
  }).catch(() => null);
  return Number.isFinite(out) ? out : null;
}
async function askText(title, label, value = "") {
  return foundry.applications.api.DialogV2.prompt({
    window: { title }, rejectClose: false,
    content: `<div class="form-group"><label>${esc(label)}</label><input type="text" name="t" value="${esc(value)}" autofocus></div>`,
    ok: { label: "OK", callback: (e, b) => String(b.form.elements.t.value ?? "").trim() }
  }).catch(() => "");
}
const choose = (title, label, options) => h().chooseFromList(title, label, options);
/** A once-a-day feat's use, spent (false when none is left). */
async function spendUse(item, label) {
  const left = Number(h().itemUsesRemaining(item) ?? 0);
  if (left <= 0) return warn(`${label}: no use remains today.`);
  await item.update({ "system.usesValue": left - 1 });
  return true;
}
async function rollSkill(actor, key, label, dc, extra = []) {
  return h().rollCheck({ actor, type: "skill", subject: key, label, dc, modifiers: [...skillMods(actor, key), ...extra] });
}
const degreeOf = (check) => bookDegree(check?.outcome?.degree ?? check?.degree);
const hostileTokens = (me) => tokensOnScene().filter((t) => t !== me && !sameSide(t, me) && t.actor);
const alliedTokens = (me) => tokensOnScene().filter((t) => t !== me && sameSide(t, me) && t.actor);
async function pickToken(title, label, tokens) {
  if (!tokens.length) return null;
  const id = tokens.length === 1 ? tokens[0].id : await choose(title, label, tokens.map((t) => [t.id, t.name]));
  return tokens.find((t) => t.id === id) ?? null;
}
function denialEffect(mover, mode, label) {
  const clock = untilStartOfNextTurn(mover);
  return effect(`ds-${norm(label).replace(/[^a-z0-9]+/g, "-")}`, {
    name: `${label}: no reactions to ${mover.name}'s movement${mode === "first" ? " (the first is lost)" : ""}`, img: "icons/svg/net.svg",
    description: mode === "first" ? `The first reaction it takes to ${mover.name}'s movement is lost without effect.` : `It cannot use reactions triggered by ${mover.name}'s movement.`,
    seconds: clock.seconds, sys: { ...clock.sys, movementReactionsDenied: { moverUuid: mover.uuid, mode, label } }
  });
}
function dbRowEffect(holder, key, label, value, { againstUuid = "", oneAttack = false, clock = null, img = "icons/svg/shield.svg" } = {}) {
  const c = clock ?? untilStartOfNextTurn(holder);
  const row = { dc: "defence", value, type: "circumstance", label };
  if (againstUuid) row.when = { sourceUuids: [againstUuid] };
  return effect(key, {
    name: `${label} (${value > 0 ? "+" : ""}${value} DB)`, img, description: `${value > 0 ? "+" : ""}${value} circumstance to DB${againstUuid ? " against that creature" : ""}.`,
    seconds: c.seconds, sys: { ...c.sys, defenceDC: [row], ...(oneAttack ? { oneAttack: true } : {}) }
  });
}

/* ================================================================== */
/* Actions' results: Feint, Hide, Recall Knowledge, Research              */
/* ================================================================== */

export async function onActionResolvedB7c({ actor, action, degree: raw, resolvedDegree, targetActor: target } = {}) {
  if (!actor?.isOwner) return;
  // Read before any await: Block 3 sets these only while its own Feint and Hide resolve.
  const feintBy = actor.getFlag?.(MODULE_ID, "feintBy") ?? null;
  const hideBy = actor.getFlag?.(MODULE_ID, "hideBy") ?? null;
  const key = String(action?.key ?? "");
  const d = bookDegree(resolvedDegree ?? raw);
  if (key === "feint") await afterFeint(actor, target, d, feintBy);
  if (key === "hide" && hideBy === "Step of the Shadow" && succeeded(d) && own(actor, "Unseen Angle")) {
    await card(actor, "Unseen Angle", [p("Step of the Shadow made you Hidden."), button("unseen-angle", "Unseen Angle: name the creature", { actorUuid: actor.uuid })]);
  }
  if (isRecallOrResearch(key)) await afterRecall(actor, key, target, d);
  if (key === "research" && own(actor, "Researcher’s Method")) await card(actor, "Researcher's Method", [p("Research takes <strong>half the time</strong> (at least 10 minutes). A Fumble with a credible source is a Failure (applied).")]);
  if (key === "createForgery" && own(actor, "Cipherwright")) await card(actor, "Cipherwright", [p("Create Forgery takes <strong>half the time</strong>; casual scrutiny of your fake takes <strong>−2</strong> (the GM adjusts the observer's check). A thorough examination opposes your Linguistics DC as normal.")]);
}

async function afterFeint(actor, target, d, feintBy) {
  if (!target) return;
  if (d === "critical" && own(actor, "Baited Guard")) {
    await card(actor, "Baited Guard", [p(`A Critical Feint: name one ally who can reach <strong>${esc(target.name)}</strong>. It is Flat-Footed against that ally's first Strike before the beginning of your next turn.`),
      p("<em>The core's Feint has already left it Flat-Footed to every attacker until the end of your next turn, so the ally's Strike sees it; nothing more is applied.</em>")]);
  }
  if (feintBy?.source === "False Opening" && own(actor, "Confusing Defence")) {
    const value = confusingDefencePenalty(d);
    if (value) {
      const clock = untilEndOfNextTurn(target);
      const row = { kind: "modifier", value, type: "circumstance", label: "Confusing Defence", scope: `Attacks against ${actor.name}`, auto: true, when: { checkTypes: ["attack"], targetUuids: [actor.uuid] } };
      await h().createEffectsOn(target, [effect("ds-confusing-defence", {
        name: `Confusing Defence (${value} to attacks against ${actor.name})`, img: "icons/svg/daze.svg",
        description: `${value} circumstance to attack rolls against ${actor.name} until the end of its next turn.`, seconds: clock.seconds, sys: { ...clock.sys, conditionals: [row] }
      })]);
      await card(actor, "Confusing Defence", [p(`<strong>${esc(target.name)}</strong> takes <strong>${value}</strong> circumstance to its attacks against you until the end of its next turn.`)]);
    }
  }
  if (own(actor, "Master Of Misdirection") || own(actor, "Master of Misdirection")) {
    const used = state(actor).misdirectionRound;
    if (misdirectionOffered({ degree: d, usedThisRound: Boolean(roundKey()) && used === roundKey() })) {
      await card(actor, "Master of Misdirection", [p(`Your Feint against <strong>${esc(target.name)}</strong> worked.${feintBy?.source === "False Opening" ? " Its attack has resolved." : ""}`),
        button("misdirection", "Step 5 feet (0 AP), no reactions", { actorUuid: actor.uuid })]);
    }
  }
}

async function afterRecall(actor, key, target, d) {
  const isRK = key === "recallKnowledge";
  if (!succeeded(d)) return;
  // Scholar's Rebuttal: what you have successfully Recalled Knowledge about, and with which skill.
  if (isRK && target && own(actor, "Scholar’s Rebuttal")) {
    const recalled = { ...(state(actor).recalled ?? {}) };
    recalled[target.uuid] = String(actor.getFlag?.(MODULE_ID, "lastRecallSkill") ?? "") || recalled[target.uuid] || "";
    await setState(actor, { recalled });
  }
  const lines = [];
  if (own(actor, "Annotated Memory")) lines.push(button("annotate", "Annotated Memory: record the subject (1 minute)", { actorUuid: actor.uuid }));
  if (isRK && own(actor, "Applied Scholarship")) lines.push(button("applied", `Applied Scholarship: +${d === "critical" ? 2 : 1} to the next check that uses it`, { actorUuid: actor.uuid, value: d === "critical" ? 2 : 1 }));
  if (d === "critical" && own(actor, "Hidden Connections")) lines.push(p("<strong>Hidden Connections:</strong> ask the GM one more question connected to the subject (a weakness or resistance, a motive, a connection, or a way past an obstacle). The GM answers truthfully from what the evidence holds."));
  if (lines.length) await card(actor, isRK ? "Recall Knowledge" : "Research", lines);
}
/** The skill a Recall Knowledge is rolled with (for Scholar's Rebuttal), noted as the check is made. */
export async function onActionAttemptB7c({ actor, action, invokedSkillKey } = {}) {
  if (action?.key !== "recallKnowledge" || !actor?.isOwner || !own(actor, "Scholar’s Rebuttal")) return;
  const skill = String(invokedSkillKey ?? action?.skills?.[0] ?? "");
  if (skill) await actor.setFlag(MODULE_ID, "lastRecallSkill", skill);
}

/* ================================================================== */
/* Strikes: Slip-Blade Riposte, Venom in the Shadow; Vein-Reading's rider */
/* ================================================================== */

export async function onStrikeResolvedB7c(ctx = {}) {
  const { attacker, target } = ctx;
  if (!attacker || !target) return;
  // VENOM IN THE SHADOW: a weapon Strike that dealt Shadow Attack damage discharges the stored dose.
  if (attacker.isOwner && ctx.hits && (ctx.declaredPrecision ?? []).includes("Shadow Attack")) {
    const stored = state(attacker).venom;
    if (stored?.data) {
      await setState(attacker, { venom: null });
      await h().deliverPoisonDose(attacker, stored, target, { label: "Venom in the Shadow" });
    }
  }
  // SLIP-BLADE RIPOSTE: the target answers a missed melee Strike.
  if (ctx.missed && own(target, "Slip-Blade Riposte") && actingGM()) {
    const light = Array.from(target.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped && (i.system?.attackMode ?? "melee") === "melee" && isLightWeapon(i.system?.traits));
    const reach = light.some((w) => /(^|[\s,;(])reach($|[\s,;)])/i.test(String(w.system?.traits ?? ""))) ? 10 : 5;
    const ok = slipBladeOffered({ missed: true, melee: Boolean(ctx.melee) && !ctx.thrown, noReactions: Boolean(ctx.noReactions), distanceFeet: feetBetween(tokenOf(attacker), tokenOf(target)), reachFeet: reach, lightWeapon: light.length > 0 });
    if (!ok || !reactionLeft(target) || await h().reactionRefusal(target, "")) return;
    h().askReactor(target, {
      title: "Slip-Blade Riposte",
      content: `<p><strong>${esc(attacker.name)}</strong> missed you. Reaction: Strike it with a Light weapon, and Step 5 feet if you hit?</p>`,
      step: "ds-slip-blade", data: { actorUuid: target.uuid, attackerUuid: attacker.uuid }
    });
  }
}
async function slipBladeStep(reactor, answer, { actorUuid, attackerUuid } = {}) {
  if (answer !== "yes") return null;
  const actor = actorUuid ? await fromUuid(actorUuid) : reactor;
  const foe = attackerUuid ? await fromUuid(attackerUuid) : null;
  if (!actor || !foe) return null;
  const light = Array.from(actor.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped && (i.system?.attackMode ?? "melee") === "melee" && isLightWeapon(i.system?.traits));
  const weapon = light.length === 1 ? light[0] : actor.items.get(await choose("Slip-Blade Riposte", "Which Light weapon?", light.map((w) => [w.id, w.name])));
  if (!weapon) return null;
  if (!(await h().spendReaction(actor, "Slip-Blade Riposte", { traits: "Attack" }))) return null;
  tokenOf(foe)?.setTarget?.(true, { releaseOthers: true });
  const result = await h().rollWeaponAttack(actor, weapon, { apPaid: true, skipTargetPrompt: true, isReaction: true, optionLabel: "Slip-Blade Riposte" });
  const hit = Boolean(result?.outcome?.hits ?? result?.hits);
  if (hit) {
    await h().armMove(actor, { maxFeet: 5, speedKey: "", provokes: false, note: "Slip-Blade Riposte: a 5-foot Step." }, "Slip-Blade Riposte");
    await card(actor, "Slip-Blade Riposte", [p("Your riposte hit: <strong>Step 5 feet</strong> now as part of the reaction.")]);
  }
  return true;
}

/** Vein-Reading Strike's precision, once the GM says the prediction came true (core strike riders). */
export function strikeRiderB7c(ctx = {}) {
  const a = ctx.attacker;
  const read = state(a).veinRead;
  if (!read || read.targetUuid !== ctx.target?.uuid) return null;
  if (read.expires && worldTime() > read.expires && !combat()) return null;
  if (combat() && read.round && Number(combat().round ?? 0) > read.round + 1) return null;
  return {
    label: "Vein-Reading Strike", precisionDice: veinReadingDice(levelOf(a)),
    spend: async ({ hits } = {}) => { if (hits && a.isOwner) await setState(a, { veinRead: null }); return Boolean(hits); }
  };
}

/* ================================================================== */
/* Check reactions: Story for Every Battle, Scholar's Rebuttal (saves)    */
/* ================================================================== */

export const B7C_CHECK_REACTIONS = Object.freeze({
  "ds-story-for-every-battle": {
    before: (ctx) => {
      if (ctx.type !== "attack" || !AID_ATTACKS.includes(String(ctx.check?.actionKey ?? "")) || !own(ctx.actor, "Story For Every Battle") && !own(ctx.actor, "Story for Every Battle")) return null;
      const swap = storyForBattle({ perform: total(ctx.actor, "perform"), diplomacy: total(ctx.actor, "diplomacy"), ab: Number(ctx.actor.system?.combat?.attack?.total ?? 0) });
      if (!swap) return null;
      return { label: "Story for Every Battle", modifiers: [{ label: `Story for Every Battle (${skillLabel(ctx.actor, swap.skill)} in place of AB)`, value: swap.delta, type: "untyped" }],
        line: `Story for Every Battle: ${esc(skillLabel(ctx.actor, swap.skill))} in place of your attack bonus.` };
    }
  },
  "ds-scholars-rebuttal": {
    before: async (ctx) => {
      if (ctx.type !== "save" || !ctx.sourceUuid || !ctx.actor) return null;
      const saverToken = ctx.token?.object ?? ctx.token ?? tokenOf(ctx.actor);
      for (const t of tokensOnScene()) {
        const lm = t.actor;
        if (!own(lm, "Scholar’s Rebuttal") || !reactionLeft(lm)) continue;
        if (!(ctx.sourceUuid in (state(lm).recalled ?? {}))) continue;
        if (lm.uuid !== ctx.actor.uuid && (!sameSide(t, saverToken) || feetBetween(t, saverToken) > 30)) continue;
        const out = await h().askReactor(lm, {
          title: "Scholar's Rebuttal",
          content: `<p>A creature you have Recalled Knowledge about forces <strong>${esc(ctx.actor.name)}</strong> to save. Reaction: a warning (Recall Knowledge against its Level DC) for +4/+2 to the save?</p>`,
          step: "ds-scholars-rebuttal", data: { actorUuid: lm.uuid, sourceUuid: ctx.sourceUuid, forName: ctx.actor.name }
        });
        const value = Number(out?.result ?? 0) || 0;
        if (out?.answer && out.answer !== "no") {
          return value ? { label: "Scholar's Rebuttal", modifiers: [{ label: "Scholar's Rebuttal", value, type: "circumstance" }], line: `Scholar's Rebuttal (${esc(lm.name)}): +${value} circumstance to this save.` } : null;
        }
      }
      return null;
    }
  }
});
/** The warning itself, on the Loremaster's client: the bonus it gives (0 when too late). */
async function rebuttalRoll(actor, sourceUuid) {
  const source = sourceUuid ? await fromUuid(sourceUuid) : null;
  const creature = source?.documentName === "Actor" ? source : source?.actor ?? null;
  if (!creature) return 0;
  const recalled = state(actor).recalled ?? {};
  let skill = String(recalled[sourceUuid] ?? "");
  if (!LOREMASTER_SKILLS.includes(skill) && !actor.system?.skills?.[skill]) {
    skill = await choose("Scholar's Rebuttal", "Recall Knowledge with which skill?", LOREMASTER_SKILLS.filter((k) => actor.system?.skills?.[k]).map((k) => [k, skillLabel(actor, k)]));
    if (!skill) return 0;
  }
  await spendOwnReaction(actor);
  const check = await rollSkill(actor, skill, `Scholar's Rebuttal — Recall Knowledge (${creature.name})`, h().levelDC(levelOf(creature)));
  const value = rebuttalBonus(degreeOf(check));
  await card(actor, "Scholar's Rebuttal", [p(value ? `The warning lands: <strong>+${value} circumstance</strong>.` : "Your warning arrives too late and has no effect.")]);
  return value;
}
async function rebuttalStep(reactor, answer, { actorUuid, sourceUuid } = {}) {
  if (answer !== "yes") return 0;
  const actor = actorUuid ? await fromUuid(actorUuid) : reactor;
  return actor ? rebuttalRoll(actor, sourceUuid) : 0;
}
const rebuttalRequires = (actor, item, event) => {
  if (!reactionLeft(actor)) return "No reaction left.";
  const attacker = String(event?.attackerUuid ?? "");
  return attacker && attacker in (state(actor).recalled ?? {}) ? null : "You have not successfully Recalled Knowledge about the attacker.";
};
async function rebuttalUse(actor, item, attack, protectedActor = null) {
  const value = await rebuttalRoll(actor, String(attack?.attackerUuid ?? ""));
  const holder = protectedActor ?? actor;
  if (value) await h().createEffectsOn(holder, [dbRowEffect(holder, "ds-scholars-rebuttal", "Scholar's Rebuttal", value, { oneAttack: true, clock: { sys: {}, seconds: 6 } })]);
}
export const REBUTTAL_OFFER = Object.freeze({
  label: "Scholar's Rebuttal",
  summary: "Reaction: Recall Knowledge against the attacker's Level DC for +4 (Critical) or +2 (Success) circumstance to DB against this attack.",
  against: "attack", find: (actor) => own(actor, "Scholar’s Rebuttal"), requires: rebuttalRequires, use: (actor, item, attack) => rebuttalUse(actor, item, attack)
});
export const REBUTTAL_ALLY_OFFER = Object.freeze({
  label: "Scholar's Rebuttal (for an ally)",
  summary: "Reaction: warn an ally within 30 feet: Recall Knowledge against the attacker's Level DC for +4/+2 circumstance to its DB against this attack.",
  against: "attack", forAlly: true, protects: true, reachFeet: 30, find: (actor) => own(actor, "Scholar’s Rebuttal"), requires: rebuttalRequires,
  use: async (actor, item, attack) => rebuttalUse(actor, item, attack, attack?.protectedUuid ? await fromUuid(attack.protectedUuid).then((d) => (d?.documentName === "Actor" ? d : d?.actor ?? null)).catch(() => null) : null)
});

/* ================================================================== */
/* Check modifiers, spell gates, specialist access (Dilettante)           */
/* ================================================================== */

const obsessionsOf = (actor) => {
  const item = own(actor, "Current Obsession");
  const v = item?.getFlag?.(MODULE_ID, OBSESSION_FLAG);
  return Array.isArray(v) ? v.map(String) : [];
};
/** Practised Amateur: +2 class with a Current Obsession skill (core registerCheckModifier). */
export function practisedAmateur(ctx = {}) {
  if (ctx.type !== "skill" && ctx.type !== "specialist") return null;
  if (!own(ctx.actor, "Practised Amateur")) return null;
  const subject = String(ctx.subject ?? "").replace(/^specialist:/, "");
  return obsessionsOf(ctx.actor).includes(subject) ? { ...PRACTISED_AMATEUR } : null;
}
const isDilettante = (actor) => Array.from(actor?.items ?? []).some((i) => i.type === "class" && i.name === "Dilettante");
const traditionOf = (spellData) => norm(spellData?.tradition ?? spellData?.system?.tradition ?? "");
/** Eclectic Cadence and Specialist Curiosity: rows on the casting check (core registerSpellCheckGate). */
export function spellGateB7c(ctx = {}) {
  const { actor } = ctx;
  if (!actor || ctx.innate || ctx.itemCast) return null;
  const rows = [];
  const lines = [];
  const name = String(ctx.spell?.name ?? "");
  const curious = state(actor).curiosity ?? [];
  if (curious.map(norm).includes(norm(name))) rows.push({ label: CURIOSITY.label, value: -CURIOSITY.dcUp, type: "untyped", castingOnly: true });
  if (own(actor, "Eclectic Cadence")) {
    const noted = state(actor).cadence ?? null;
    const open = Boolean(noted) && (combat() ? Number(combat().round ?? 0) <= Number(noted.round ?? -9) + 1 : worldTime() - Number(noted.at ?? 0) <= 12);
    if (cadenceApplies({ noted, tradition: traditionOf(ctx.spellData ?? ctx.spell?.system), open })) {
      rows.push({ label: `${CADENCE.label} (after ${noted.tradition})`, value: CADENCE.dcDown, type: "untyped", castingOnly: true });
      lines.push(`Eclectic Cadence: Casting DC −1 (a different tradition from ${esc(noted.tradition)}).`);
    }
  }
  return rows.length ? { modifiers: rows, lines } : null;
}
/** The noted tradition, after a successful Dilettante cast (or any cast, once a cadence has begun). */
export async function onSpellCastB7c({ actor, spell, spellData, degree, innate, itemCast } = {}) {
  if (!actor?.isOwner || innate || itemCast || !own(actor, "Eclectic Cadence") || !isDilettante(actor)) return;
  if (!succeeded(degree)) return;
  const tradition = traditionOf(spellData ?? spell?.system);
  if (!tradition) return;
  await setState(actor, { cadence: { tradition, round: combat() ? Number(combat().round ?? 0) : null, at: worldTime() } });
}
/** Specialist Curiosity: the spells chosen are opened (core registerSpecialistAccess). */
export const curiosityAccess = (actor, spell) => (state(actor).curiosity ?? []).map(norm).includes(norm(spell?.name));

/* ================================================================== */
/* Daily preparation                                                    */
/* ================================================================== */

export async function onDailyPreparationB7c({ actor } = {}) {
  if (!actor?.isOwner) return;
  const st = state(actor);
  const patch = {};
  // Annotated Memory's subjects and briefs end; Sudden Obsession's skills are free again; a stored venom fades.
  if (st.annotations?.length) patch.annotations = [];
  if (st.suddenUsed?.length) patch.suddenUsed = [];
  if (st.venom) { patch.venom = null; await card(actor, "Venom in the Shadow", [p(`The ${esc(st.venom.name)} in your Shadow Bond has faded.`)]); }
  if (Object.keys(patch).length) await setState(actor, patch);
  await removeEffects(actor, ["ds-annotated-memory", "ds-living-library"]);
  if (own(actor, "Borrowed Knack")) await borrowedKnack(actor);
  if (own(actor, "Living Library")) await livingLibraryPick(actor);
  if (own(actor, "Flexible Repertoire") && isDilettante(actor)) {
    await card(actor, "Flexible Repertoire", [p("You may exchange one Dilettante spell for another you can cast."), button("flexible", "Exchange a spell", { actorUuid: actor.uuid })]);
  }
}
async function removeEffects(actor, keys) {
  const ids = Array.from(actor.effects ?? []).filter((e) => keys.includes(e.getFlag?.(MODULE_ID, SOURCE_FLAG))).map((e) => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/** Borrowed Knack: a General feat whose prerequisites you meet, until the next preparation (core S7). */
async function borrowedKnack(actor) {
  const knack = own(actor, "Borrowed Knack");
  const old = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "borrowedKnack"));
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map((i) => i.id));
  const options = await generalFeatsMet(actor);
  if (!options.length) return card(actor, "Borrowed Knack", [p("No General feat you do not already have meets its prerequisites today.")]);
  const uuid = await choose("Borrowed Knack", "A General feat until your next daily preparation", options.map((o) => [o.uuid, o.name]));
  if (!uuid) return false;
  const doc = await fromUuid(uuid);
  if (!doc) return false;
  const data = doc.toObject();
  delete data._id;
  data.flags = { ...(data.flags ?? {}), [SYSTEM_ID]: { ...(data.flags?.[SYSTEM_ID] ?? {}), notPrerequisite: "Borrowed Knack", grantedBy: { sourceId: knack.id, name: "Borrowed Knack" } }, [MODULE_ID]: { ...(data.flags?.[MODULE_ID] ?? {}), borrowedKnack: true } };
  await actor.createEmbeddedDocuments("Item", [data]);
  return card(actor, "Borrowed Knack", [p(`<strong>${esc(doc.name)}</strong> until your next daily preparation. It counts as a prerequisite for nothing.`)]);
}
async function generalFeatsMet(actor) {
  const owned = new Set(Array.from(actor.items ?? []).map((i) => norm(i.name)));
  let gate = null;
  try {
    const { withPrerequisitesGate } = await import("/systems/trg-prime/module/picker-filters.mjs");
    // THE NAMES THE PICKER KNOWS (found live, 0.10.0): without them a feat named as a prerequisite passes open.
    const { knownPrerequisiteNames } = await import("/systems/trg-prime/module/picker-workflow.mjs");
    gate = withPrerequisitesGate(null, actor, "generalFeat", await knownPrerequisiteNames());
  } catch { gate = null; }
  const out = [];
  for (const pack of Array.from(globalThis.game?.packs ?? []).filter((pk) => pk.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["type", "system.category", "system.prerequisites", "system.traits"] });
    for (const e of index) {
      if (e.type !== "feat" || norm(e.system?.category) !== "general" || owned.has(norm(e.name))) continue;
      if (gate && !gate(e)) continue;
      out.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name });
    }
  }
  const seen = new Set();
  return out.filter((o) => (seen.has(norm(o.name)) ? false : seen.add(norm(o.name)))).sort((a, b) => a.name.localeCompare(b.name));
}

/** Living Library: one Lore with Advantage on Recall Knowledge and Research until the next preparation. */
async function livingLibraryPick(actor) {
  const lores = Object.entries(actor.system?.specialistSkills ?? {}).filter(([, v]) => /lore/i.test(String(v?.label ?? v?.name ?? "")));
  if (!lores.length) return false;
  const key = lores.length === 1 ? lores[0][0] : await choose("Living Library", "Advantage with which Lore until your next preparation?", lores.map(([k, v]) => [k, v.label ?? v.name ?? k]));
  if (!key) return false;
  const label = String(actor.system.specialistSkills[key]?.label ?? key);
  await actor.createEmbeddedDocuments("ActiveEffect", [effect("ds-living-library", {
    name: `Living Library: ${label}`, img: "icons/svg/book.svg", description: `Advantage on Recall Knowledge and Research with ${label} until your next daily preparation.`,
    sys: { conditionals: [{ kind: "advantage", label: `Living Library (${label})`, scope: `Recall Knowledge and Research with ${label}`, auto: false, when: { checkTypes: ["specialist"], subjects: [key] } }] }
  })]);
  return card(actor, "Living Library", [p(`Advantage on Recall Knowledge and Research with <strong>${esc(label)}</strong> until your next daily preparation.`)]);
}

/* ================================================================== */
/* Initiative: Delay Conflict                                           */
/* ================================================================== */

export async function onInitiativeRolledB7c({ actor, combat: c } = {}) {
  if (!actor?.isOwner || !own(actor, "Delay Conflict") || !c) return;
  if (state(actor).delayCombat === c.id) return;
  await setState(actor, { delayCombat: c.id });
  await card(actor, "Delay Conflict", [p("Violence is about to break out. Before the first turn, you may try to diffuse it: a Linguistics check against the DC the GM sets."),
    button("delay-conflict", "Delay Conflict: Linguistics", { actorUuid: actor.uuid })]);
}

/* ================================================================== */
/* Card buttons                                                         */
/* ================================================================== */

const BUTTONS = {
  "unseen-angle": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    const target = await pickToken("Unseen Angle", "Which creature did Step of the Shadow hide you from?", hostileTokens(tokenOf(a)));
    if (!target) return false;
    await h().addPendingModifier(a, { value: 2, type: "circumstance", label: "Unseen Angle", scope: `Your first Veiled Strike against ${target.name} before the end of your next turn`, oneShot: true, checkTypes: ["attack"], turns: 2 });
    const clock = untilEndOfNextTurn(a);
    const data = denialEffect(a, "all", "Unseen Angle");
    data.flags[SYSTEM_ID] = { ...data.flags[SYSTEM_ID], ...clock.sys };
    if (clock.seconds) Object.assign(data.flags[SYSTEM_ID], { spellEffect: true, spellEffectEnd: worldTime() + clock.seconds });
    await h().createEffectsOn(target.actor, [data]);
    return card(a, "Unseen Angle", [p(`Your first Veiled Strike against <strong>${esc(target.name)}</strong> before the end of your next turn: tick Unseen Angle's <strong>+2</strong>. It cannot use reactions triggered by your movement until then.`)]);
  },
  "misdirection": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    if (roundKey() && state(a).misdirectionRound === roundKey()) return warn("Master of Misdirection: once per round.");
    if (roundKey()) await setState(a, { misdirectionRound: roundKey() });
    await h().armMove(a, { maxFeet: 5, speedKey: "", provokes: false, note: "Master of Misdirection: a 5-foot Step that triggers no reactions." }, "Master of Misdirection");
    await h().avoidReactionsOnNextMove(a, "Master of Misdirection");
    return card(a, "Master of Misdirection", [p("<strong>Step 5 feet</strong> now (0 AP). The Step triggers no reactions.")]);
  },
  "annotate": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    const subject = await askText("Annotated Memory", "The exact subject (1 minute to record it)");
    if (!subject) return false;
    const list = (state(a).annotations ?? []).filter((s) => subjectKey(s) !== subjectKey(subject));
    await setState(a, { annotations: [...list, subject] });
    await a.createEmbeddedDocuments("ActiveEffect", [effect("ds-annotated-memory", {
      name: `Annotated Memory: ${subject}`, img: "icons/svg/book.svg", description: `+2 circumstance to Recall Knowledge and Research about ${subject} until your next daily preparation.`,
      sys: { conditionals: [{ kind: "modifier", value: 2, type: "circumstance", label: `Annotated Memory (${subject})`, scope: `Recall Knowledge or Research about ${subject}`, auto: false, when: { actions: ["recallKnowledge", "research"] } }] }
    })]);
    return card(a, "Annotated Memory", [p(`Recorded: <strong>${esc(subject)}</strong>. Until your next daily preparation, tick its +2 on Recall Knowledge or Research about it. Its Use button briefs an ally.`)]);
  },
  "applied": async ({ actorUuid, value }) => {
    const a = await fromUuid(actorUuid);
    const me = tokenOf(a);
    const near = [me, ...alliedTokens(me).filter((t) => feetBetween(me, t) <= 30)].filter(Boolean);
    const who = await pickToken("Applied Scholarship", "You, or an ally within 30 feet who can hear you", near);
    const target = who?.actor ?? a;
    await h().addPendingModifier(target, { value: Number(value) || 1, type: "circumstance", label: "Applied Scholarship", scope: "The next skill check that directly applies the information recalled (the GM rules), before the end of its next turn", oneShot: true, checkTypes: ["skill", "specialist"], turns: 2 });
    return card(a, "Applied Scholarship", [p(`<strong>${esc(target.name)}</strong>: +${Number(value) || 1} circumstance to its next skill check that applies what you recalled, before the end of its next turn.`)]);
  },
  "flexible": async ({ actorUuid }) => flexibleRepertoire(await fromUuid(actorUuid)),
  "delay-conflict": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    const dc = await askNumber("Delay Conflict", "The DC the GM sets for this situation");
    if (dc === null) return false;
    const check = await rollSkill(a, "linguistics", "Delay Conflict — Linguistics", dc);
    const d = degreeOf(check);
    const line = d === "critical" ? "<strong>Critical:</strong> hostility is delayed 1 round for those who can converse with you; you or one ally may make one Social skill check during it, at Advantage if you."
      : succeeded(d) ? "<strong>Success:</strong> hostility is delayed 1 round for those who can converse with you; you may make one Social skill check during the delay."
        : "<strong>No effect:</strong> violence breaks out as it was going to.";
    return card(a, "Delay Conflict", [p(line), p("<em>The GM runs the delay.</em>")]);
  },
  "vein-true": async ({ actorUuid, targetUuid, targetName, action }) => {
    if (!globalThis.game.user.isGM) return warn("Vein-Reading Strike: the GM confirms the prediction.");
    const a = await fromUuid(actorUuid);
    await setState(a, { veinRead: { targetUuid, round: combat() ? Number(combat().round ?? 0) : null, expires: worldTime() + 12 } });
    return card(a, "Vein-Reading Strike", [p(`The prediction came true (${esc(action)}): <strong>${esc(a.name)}</strong>'s first successful weapon Strike against <strong>${esc(targetName)}</strong> before the end of its next turn deals <strong>+${veinReadingDice(levelOf(a))}d6 precision</strong>.`),
      p("<em>If the action was directed against it, the creature's d20 checks against it in that action were at Disadvantage.</em>")], { ownersOnly: false });
  },
  "echoes-random": async () => {
    const i = Math.floor(Math.random() * ECHOES_RESULTS.length);
    return ChatMessage.create({ whisper: Array.from(globalThis.game.users ?? []).filter((u) => u.isGM).map((u) => u.id), content: `<p><strong>Echoes of the Forgotten</strong> (random): ${esc(ECHOES_RESULTS[i])}.</p>` });
  },
  "echoes-ward": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    const me = tokenOf(a);
    const party = [a, ...alliedTokens(me).map((t) => t.actor)];
    for (const x of party) {
      await h().createEffectsOn(x, [effect("ds-echoes-ward", { name: "Echoes of the Forgotten: ward (+1 saves)", img: "icons/svg/shield.svg", description: "+1 to saves in this area for 1 hour.", seconds: 3600,
        sys: { conditionals: [{ kind: "modifier", value: 1, type: "untyped", label: "Echoes of the Forgotten (ward)", scope: "Saves in this area", auto: true, when: { checkTypes: ["save"] } }] } })]);
    }
    return card(a, "Echoes of the Forgotten", [p(`A protective ward: <strong>+1 to saves</strong> in this area for 1 hour for ${party.map((x) => esc(x.name)).join(", ")}.`)]);
  }
};
export function bindCardButtonsB7c(message, html) {
  if (!message?.getFlag?.(MODULE_ID, B7)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  for (const b of root?.querySelectorAll?.("[data-ds7c]") ?? []) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const run = BUTTONS[b.dataset.ds7c];
      if (!run) return;
      b.disabled = true;
      try {
        const data = JSON.parse(b.dataset.ds7cData || "{}");
        if (data.actorUuid && b.dataset.ds7c !== "vein-true") {
          const a = await fromUuid(data.actorUuid);
          if (!a?.isOwner) { b.disabled = false; return warn("That is for its owner to press."); }
        }
        const done = await run(data);
        if (done === false) b.disabled = false;
      } catch (err) { console.warn("Dreams & Shadows | Block 7c button", err); b.disabled = false; }
    });
  }
}

/* ================================================================== */
/* Use buttons                                                          */
/* ================================================================== */

async function decoyLine(a) {
  const me = tokenOf(a);
  const options = hostileTokens(me).filter((t) => feetBetween(me, t) <= DECOY_LINE.rangeFeet);
  const target = await pickToken("Decoy Line", "Which creature within 30 feet that can see you?", options);
  if (!target) return warn("Decoy Line: no creature within 30 feet.");
  if (!await apSpend(a, 1, "Decoy Line")) return false;
  const foe = target.actor;
  const dc = Math.max(h().levelDC(levelOf(foe)), skillDC(total(foe, "senseMotive")));
  const check = await rollSkill(a, "deception", `Decoy Line — Deception (${target.name})`, dc);
  const d = degreeOf(check);
  const out = decoyLineOutcome(d);
  const lines = [];
  if (out.deny) {
    await h().createEffectsOn(foe, [denialEffect(a, out.deny, DECOY_LINE.label)]);
    lines.push(p(out.deny === "all" ? `<strong>${esc(target.name)}</strong> cannot use reactions triggered by your movement until the beginning of your next turn.` : `The first reaction <strong>${esc(target.name)}</strong> would use in response to your movement before the beginning of your next turn is lost without effect.`));
  } else if (out.db) {
    await a.createEmbeddedDocuments("ActiveEffect", [dbRowEffect(a, "ds-decoy-line", out.db > 0 ? "Decoy Line" : "Decoy Line (Fumble)", out.db, { againstUuid: foe.uuid })]);
    lines.push(p(out.db > 0 ? `<strong>+2 circumstance to DB</strong> against ${esc(target.name)} until the beginning of your next turn (against its reactions to your movement: the row is against that creature).` : `The target anticipates the trick: <strong>−2 circumstance to DB</strong> against ${esc(target.name)} until the beginning of your next turn.`));
  } else lines.push(p("The target is not deceived."));
  lines.push(p("<em>A mundane false perception, not an illusion.</em>"));
  return card(a, "Decoy Line", lines);
}

async function veinReading(a) {
  const me = tokenOf(a);
  const target = await pickToken("Vein-Reading Strike", "Which creature is beginning its turn?", hostileTokens(me));
  if (!target) return warn("Vein-Reading Strike: no creature to read.");
  const action = await choose("Vein-Reading Strike", "Your prediction (secret: only the GM sees it)", VEIN_READING_ACTIONS.map((x) => [x, x]));
  if (!action) return false;
  if (!(await h().spendReaction(a, "Vein-Reading Strike", { traits: "" }))) return false;
  const data = { actorUuid: a.uuid, targetUuid: target.actor.uuid, targetName: target.name, action };
  await card(a, "Vein-Reading Strike — prediction", [p(`<strong>${esc(a.name)}</strong> predicts that <strong>${esc(target.name)}</strong> will: <strong>${esc(action)}</strong>.`),
    p("<em>Do not show its controller until its next action is declared.</em>"), button("vein-true", "The prediction came true", data)], { gmOnly: true });
  return card(a, "Vein-Reading Strike", [p(`Your prediction about <strong>${esc(target.name)}</strong> is with the GM.`)]);
}

async function cantripCollector(a) {
  const cantrips = [];
  for (const pack of Array.from(globalThis.game?.packs ?? []).filter((pk) => pk.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["type", "system.ppCost", "system.tradition"] });
    for (const e of index) if (e.type === "spell" && Number(e.system?.ppCost ?? 1) === 0 && e.system?.tradition) cantrips.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name, tradition: String(e.system.tradition) });
  }
  const known = new Set(Array.from(a.items ?? []).filter((i) => i.type === "spell").map((i) => norm(i.name)));
  const opts = cantrips.filter((c) => !known.has(norm(c.name))).sort((x, y) => x.name.localeCompare(y.name));
  const first = await choose("Cantrip Collector", "First cantrip", opts.map((c) => [c.uuid, `${c.name} (${c.tradition})`]));
  const one = opts.find((c) => c.uuid === first);
  if (!one) return false;
  const second = await choose("Cantrip Collector", "Second cantrip (another tradition)", opts.filter((c) => collectorPairValid(one, c)).map((c) => [c.uuid, `${c.name} (${c.tradition})`]));
  const two = opts.find((c) => c.uuid === second);
  if (!two || !collectorPairValid(one, two)) return warn("Cantrip Collector: the two cantrips must be of different traditions.");
  const docs = await Promise.all([one, two].map((c) => fromUuid(c.uuid)));
  await a.createEmbeddedDocuments("Item", docs.filter(Boolean).map((d) => {
    const data = d.toObject();
    delete data._id;
    data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { ...(data.flags?.[MODULE_ID] ?? {}), cantripCollector: true, castingAbility: "charisma" } };
    return data;
  }));
  return card(a, "Cantrip Collector", [p(`Added as Dilettante cantrips (Charisma): <strong>${esc(one.name)}</strong> and <strong>${esc(two.name)}</strong>.`)]);
}

async function flexibleRepertoire(a) {
  if (!a) return false;
  const mine = Array.from(a.items ?? []).filter((i) => i.type === "spell" && Number(i.system?.ppCost ?? 0) > 0);
  const out = await choose("Flexible Repertoire", "Exchange which spell?", mine.map((s) => [s.id, `${s.name} (${s.system?.tradition ?? ""})`]));
  const old = a.items.get(out);
  if (!old) return false;
  const cl = Number(a.system?.magic?.casterLevelValue ?? a.system?.magic?.casterLevel ?? levelOf(a)) || 0;
  const pool = [];
  for (const pack of Array.from(globalThis.game?.packs ?? []).filter((pk) => pk.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["type", "system.ppCost", "system.tradition", "system.specialist", "system.specialistClass", "system.traits"] });
    for (const e of index) {
      if (e.type !== "spell" || !e.system?.tradition || e.system?.specialist || e.system?.specialistClass || /high magic/i.test(String(e.system?.traits ?? ""))) continue;
      const pp = Number(e.system?.ppCost ?? 0);
      if (pp > 0 && pp <= cl && !a.items.getName?.(e.name)) pool.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name, tradition: String(e.system.tradition), pp });
    }
  }
  const pick = await choose("Flexible Repertoire", "For which spell?", pool.sort((x, y) => x.name.localeCompare(y.name)).map((s) => [s.uuid, `${s.name} (${s.tradition}, ${s.pp} PP)`]));
  const doc = pick ? await fromUuid(pick) : null;
  if (!doc) return false;
  const traditions = Array.from(a.items ?? []).filter((i) => i.type === "spell" && i.id !== old.id && Number(i.system?.ppCost ?? 0) > 0).map((i) => norm(i.system?.tradition));
  if (traditions.filter((t) => t === norm(doc.system?.tradition)).length >= 4) return warn("Flexible Repertoire: Eclectic Magic allows at most four spells from one tradition.");
  const data = doc.toObject();
  delete data._id;
  await a.deleteEmbeddedDocuments("Item", [old.id]);
  await a.createEmbeddedDocuments("Item", [data]);
  return card(a, "Flexible Repertoire", [p(`<strong>${esc(old.name)}</strong> exchanged for <strong>${esc(doc.name)}</strong>.`)]);
}

async function specialistCuriosity(a) {
  const chosen = state(a).curiosity ?? [];
  const bsb = (Number(a.system?.magic?.bsb ?? 0) || 0) + (Number(a.system?.progression?.bsb ?? 0) || 0);
  if (chosen.length >= curiosityPicks(bsb)) return warn(`Specialist Curiosity: you have chosen ${chosen.join(", ")}${curiosityPicks(bsb) < 2 ? " (a second from BSB +9)" : ""}.`);
  const cl = Number(a.system?.magic?.casterLevelValue ?? a.system?.magic?.casterLevel ?? levelOf(a)) || 0;
  const pool = [];
  for (const pack of Array.from(globalThis.game?.packs ?? []).filter((pk) => pk.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["type", "system.ppCost", "system.tradition", "system.specialist", "system.specialistClass", "system.traits"] });
    for (const e of index) {
      if (e.type !== "spell" || !(e.system?.specialist || e.system?.specialistClass) || chosen.includes(e.name)) continue;
      if (curiosityAllows({ pp: e.system?.ppCost, casterLevel: cl, highMagic: /high magic/i.test(String(e.system?.traits ?? "")) })) pool.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name, pp: Number(e.system?.ppCost ?? 0), cls: e.system.specialistClass || e.system.tradition || "specialist" });
    }
  }
  const pick = await choose("Specialist Curiosity", "Which specialist spell?", pool.sort((x, y) => x.name.localeCompare(y.name)).map((s) => [s.uuid, `${s.name} (${s.cls}, ${s.pp} PP)`]));
  const doc = pick ? await fromUuid(pick) : null;
  if (!doc) return false;
  await setState(a, { curiosity: [...chosen, doc.name] });
  const data = doc.toObject();
  delete data._id;
  await a.createEmbeddedDocuments("Item", [data]);
  return card(a, "Specialist Curiosity", [p(`<strong>${esc(doc.name)}</strong> is added to your repertoire; every casting of it has its <strong>Casting DC +2</strong>.`)]);
}

async function suddenObsession(a) {
  const item = own(a, "Current Obsession");
  if (!item) return warn("Sudden Obsession: you have no Current Obsession.");
  const st = state(a);
  const current = obsessionsOf(a);
  const options = Object.entries(a.system?.skills ?? {}).map(([k, v]) => [k, String(v?.label ?? k)]).filter(([k]) => !current.includes(k) && !(st.suddenUsed ?? []).includes(k));
  const skill = await choose("Sudden Obsession", "Which skill, for 10 minutes?", options);
  if (!skill) return false;
  const max = levelOf(a) >= 10 ? 2 : 1;
  let plan = suddenObsessionPlan({ current, max, used: st.suddenUsed ?? [], skill });
  if (!plan.ok && plan.needsSuppress) {
    const suppress = await choose("Sudden Obsession", "Suppress which Current Obsession until it ends?", current.map((k) => [k, skillLabel(a, k)]));
    plan = suddenObsessionPlan({ current, max, used: st.suddenUsed ?? [], skill, suppress });
  }
  if (!plan.ok) return warn(`Sudden Obsession: ${plan.reason}.`);
  if (!await apSpend(a, 1, "Sudden Obsession")) return false;
  if (!(await h().spendConviction(a))) return warn("Sudden Obsession: 1 Conviction Point is needed.");
  await setObsessions(a, plan.next);
  await setState(a, { suddenUsed: [...(st.suddenUsed ?? []), skill], sudden: { skill, suppressed: plan.suppressed, previous: current } });
  await a.createEmbeddedDocuments("ActiveEffect", [effect("ds-sudden-obsession", { name: `Sudden Obsession: ${skillLabel(a, skill)}`, img: "icons/svg/eye.svg", description: `${skillLabel(a, skill)} is a Current Obsession for 10 minutes.`, seconds: SUDDEN_OBSESSION.seconds })]);
  return card(a, "Sudden Obsession", [p(`<strong>${esc(skillLabel(a, skill))}</strong> is a Current Obsession for 10 minutes${plan.suppressed ? `; ${esc(skillLabel(a, plan.suppressed))} is suppressed until then` : ""}.`)]);
}
async function setObsessions(a, keys) {
  const item = own(a, "Current Obsession");
  const jack = own(a, "Jack of All Trades");
  await item?.setFlag(MODULE_ID, OBSESSION_FLAG, keys);
  if (jack) {
    const adjust = jack.getFlag?.(SYSTEM_ID, "classSkillBonusAdjust") ?? {};
    await jack.setFlag(SYSTEM_ID, "classSkillBonusAdjust", { ...adjust, exempt: [...new Set(keys)] });
  }
}
/** Sudden Obsession ends: the suppressed skill returns. */
export async function onEffectDeletedB7c(effectDoc) {
  if (effectDoc?.getFlag?.(MODULE_ID, SOURCE_FLAG) !== "ds-sudden-obsession") return;
  const a = effectDoc.parent;
  if (!a?.isOwner) return;
  const s = state(a).sudden;
  if (!s) return;
  const now = obsessionsOf(a).filter((k) => k !== s.skill);
  const back = s.suppressed && !now.includes(s.suppressed) ? [...now, s.suppressed] : now;
  await setObsessions(a, back);
  await setState(a, { sudden: null });
  await card(a, "Sudden Obsession", [p(`It ends${s.suppressed ? `: ${esc(skillLabel(a, s.suppressed))} is your Current Obsession again` : ""}.`)]);
}

async function flickTrap(a) {
  const skill = await choose("Flick-Trap Improviser", "Make it with", [["crafting", "Crafting"], ["thievery", "Thievery"]].filter(([k]) => a.system?.skills?.[k]));
  if (!skill) return false;
  const kind = await choose("Flick-Trap Improviser", "Configuration", Object.entries(FLICK_TRAP).map(([k, v]) => [k, v.label]));
  if (!kind) return false;
  if (!await apSpend(a, 3, "Flick-Trap Improviser")) return false;
  const dc = flickTrapDC(total(a, skill));
  const me = tokenOf(a);
  const old = flickTrapsOver(state(a).traps ?? [], classBonusOf(a));
  const made = await asGM("flickTrap", { ownerUuid: a.uuid, ownerName: a.name, kind, dc, sceneId: globalThis.canvas?.scene?.id ?? "", x: me?.document?.x ?? 0, y: me?.document?.y ?? 0, disable: old.map((t) => t.actorId) });
  if (!made?.actorId) return warn("Flick-Trap Improviser: the GM must be connected to place the trap.");
  const keep = (state(a).traps ?? []).filter((t) => !old.some((o) => o.actorId === t.actorId));
  await setState(a, { traps: [...keep, { actorId: made.actorId, at: worldTime() }] });
  return card(a, "Flick-Trap Improviser", [p(`A <strong>${esc(FLICK_TRAP[kind].label)}</strong> (Trap DC ${dc}) is hidden in your space; move its token to the adjacent space if you mean that.`),
    ...(old.length ? [p(`<em>Your oldest trap${old.length > 1 ? "s are" : " is"} now too unstable to function.</em>`)] : [])]);
}
/** On the GM's client: the trap as a hidden peril (Graham's Q11). */
export async function flickTrapHere({ ownerName, kind, dc, sceneId, x, y, disable = [] } = {}) {
  const spec = FLICK_TRAP[kind];
  if (!spec) return null;
  for (const id of disable ?? []) {
    const old = globalThis.game.actors.get(id);
    if (old) await old.update({ "system.gm.peril.state": "disabled" });
  }
  // The peril's Effect, in the words its parser reads (core peril-effect.mjs): the save, its DC, the Failure's condition.
  const effectText = spec.save
    ? `The first creature crossing the trapped space attempts a Reflex save against DC ${dc}. On a Failure or worse, the creature ${kind === "tripwire" ? "falls Prone" : "becomes Immobilised"} and its movement ends.`
    : spec.text;
  const [actor] = await Actor.createDocuments([{
    name: `Flick-Trap (${spec.label}) — ${ownerName}`, type: "npc", img: "icons/svg/trap.svg",
    system: { gm: { peril: { enabled: true, detectionSkill: "perception", detectionDC: dc, disableDC: dc, disableSkills: "thievery", successes: 1, state: "armed",
      actionType: "simple", trigger: "The first creature crossing the trapped space (the GM presses Trigger).", effectText,
      reset: "None: a Flick-Trap works once." } } },
    flags: { [MODULE_ID]: { flickTrap: { kind, owner: ownerName } } }
  }]);
  const scene = globalThis.game.scenes.get(sceneId) ?? globalThis.canvas?.scene;
  if (actor && scene) await scene.createEmbeddedDocuments("Token", [{ actorId: actor.id, name: actor.name, x, y, hidden: true, actorLink: true, disposition: 0, texture: { src: "icons/svg/trap.svg" } }]);
  return { actorId: actor?.id ?? null };
}

async function annotatedBrief(a) {
  const subjects = state(a).annotations ?? [];
  if (!subjects.length) return warn("Annotated Memory: you have recorded no subject since your last daily preparation.");
  const subject = subjects.length === 1 ? subjects[0] : await choose("Annotated Memory", "Brief which subject (1 minute)?", subjects.map((s) => [s, s]));
  if (!subject) return false;
  const ally = await pickToken("Annotated Memory", "Which ally?", alliedTokens(tokenOf(a)));
  if (!ally) return warn("Annotated Memory: no ally to brief.");
  await h().addPendingModifier(ally.actor, { value: 2, type: "circumstance", label: `Annotated Memory (${subject})`, scope: `The next Recall Knowledge or Research about ${subject}, before its next daily preparation`, oneShot: true, actions: ["recallKnowledge", "research"] });
  return card(a, "Annotated Memory", [p(`<strong>${esc(ally.name)}</strong> is briefed on <strong>${esc(subject)}</strong>: +2 on its next applicable check.`)]);
}

async function livingLibraryAdd(a) {
  const st = state(a);
  if (st.libraryAdded) return livingLibraryPick(a);
  const names = [];
  for (let i = 1; i <= 3; i += 1) {
    const n = await askText("Living Library", `Lore specialist skill ${i} of 3 (e.g. "Dragon Lore")`);
    if (!n) break;
    names.push(/lore$/i.test(n) ? n : `${n} Lore`);
  }
  if (!names.length) return false;
  const skills = { ...(a.system?.specialistSkills ?? {}) };
  const { blankSpecialistSkill, slugifyKey } = await import("/systems/trg-prime/module/config.mjs");
  const patch = {};
  for (const n of names) {
    if (Object.values(skills).some((v) => norm(v?.label) === norm(n))) continue;
    const key = slugifyKey(n);
    patch[`system.specialistSkills.${key}`] = { ...blankSpecialistSkill("intelligence"), label: n };
    skills[key] = { label: n };
  }
  if (Object.keys(patch).length) await a.update(patch);
  await setState(a, { libraryAdded: names });
  return card(a, "Living Library", [p(`Added: <strong>${names.map(esc).join(", ")}</strong>. One of your Lores is chosen at each daily preparation for Advantage.`)]);
}

async function echoes(a) {
  const skill = await choose("Echoes of the Forgotten", "Examine with", [["culture", "Culture"], ["arcana", "Arcana"], ["religion", "Religion"]].filter(([k]) => a.system?.skills?.[k]));
  if (!skill) return false;
  const dc = await askNumber("Echoes of the Forgotten", "The DC the GM sets for the site's significance");
  if (dc === null) return false;
  const st = state(a);
  const tiring = echoesTiring(st.echoesAt ?? null, worldTime());
  await setState(a, { echoesAt: worldTime() });
  const check = await rollSkill(a, skill, `Echoes of the Forgotten — ${skillLabel(a, skill)}`, dc);
  const d = degreeOf(check);
  const lines = [];
  if (succeeded(d)) {
    lines.push(p("You glean one of these (the GM's choice, or a random roll):"), ...ECHOES_RESULTS.map((r) => p(`• ${esc(r)}`)), button("echoes-random", "Random (to the GM)"), button("echoes-ward", "The ward: +1 to saves for 1 hour", { actorUuid: a.uuid }));
    if (d === "critical") lines.push(p("<strong>Critical:</strong> you also learn a hidden truth or rumour the GM must honestly present (it may still be cryptic)."));
  } else lines.push(p("The site keeps its secrets."));
  lines.push(p("<em>Once per ancient site, ruin or relic.</em>"));
  await card(a, "Echoes of the Forgotten", lines);
  // "A Hard (DC +2) Exhaustion check": the +2 as a −2 on the check.
  if (tiring) await h().rollExhaustionCheck(a, { modifier: -2, activity: "Echoes of the Forgotten (a second time within 24 hours)" });
  return true;
}

async function legendInvoke(a, item) {
  if (!(await spendUse(item, "Legend Marked"))) return false;
  const choice = await choose("Invoke your Legend", "Narrate a past deed, and choose", [["surge", "Heroic Surge: regain half your maximum HP and stand up"], ["reputation", "Reputation Precedes You: a failed Diplomacy, Deception or Intimidation check succeeds"]]);
  if (!choice) return false;
  if (choice === "surge") {
    const heal = Math.floor(Number(a.system?.resources?.hp?.max ?? 0) / 2);
    await h().healActor(a, heal, { magical: false });
    if (a.hasCondition?.("prone")) await a.toggleStatusEffect("prone", { active: false });
    return card(a, "Legend Marked", [p(`<strong>Heroic Surge:</strong> ${esc(a.name)} regains ${heal} HP and stands up.`)]);
  }
  return card(a, "Legend Marked", [p("<strong>Reputation Precedes You:</strong> the failed Diplomacy, Deception or Intimidation check is turned into a Success.")]);
}

async function battlefieldCant(a) {
  const me = tokenOf(a);
  const chorus = Boolean(own(a, "Chorus Cant"));
  const allies = alliedTokens(me).filter((t) => !chorus || feetBetween(me, t) <= CHORUS_FEET);
  if (!allies.length) return warn("Battlefield Cant: no ally.");
  const chosen = chorus ? allies : [await pickToken("Battlefield Cant", "Which ally (line of sight and hearing)?", allies)].filter(Boolean);
  if (!chosen.length) return false;
  const kind = await choose("Battlefield Cant", "The command", Object.entries(CANT).map(([k, v]) => [k, `${v.label}: ${v.line}`]));
  if (!kind) return false;
  if (!await apSpend(a, 1, "Battlefield Cant")) return false;
  for (const t of chosen) {
    if (kind === "advance") await h().armMove(t.actor, { maxFeet: 5, speedKey: "", provokes: false, note: "Battlefield Cant (Advance): a 5-foot Step now, as a Free Action." }, "Battlefield Cant");
    if (kind === "strike") await h().addPendingModifier(t.actor, { value: CANT.strike.value, type: "circumstance", label: "Battlefield Cant (Strike True)", scope: "Its next attack, before the end of its next turn", oneShot: true, checkTypes: ["attack"], turns: 2, auto: true });
    if (kind === "hold") {
      const clock = untilEndOfNextTurn(t.actor);
      await h().createEffectsOn(t.actor, [dbRowEffect(t.actor, "ds-battlefield-cant", "Battlefield Cant (Hold Fast)", CANT.hold.value, { oneAttack: true, clock })]);
    }
  }
  return card(a, chorus ? "Battlefield Cant (Chorus Cant)" : "Battlefield Cant", [p(`<strong>${esc(CANT[kind].label)}</strong> for ${chosen.map((t) => `<strong>${esc(t.name)}</strong>`).join(", ")}: ${esc(CANT[kind].line)}.`)]);
}

async function counterCant(a) {
  const dc = await askNumber("Counter Cant", "The ability's DC (its user's skill DC; or its Spell DC −2 for a verbal composition)");
  if (dc === null) return false;
  if (!(await h().spendReaction(a, "Counter Cant", { traits: "Auditory, Linguistic" }))) return false;
  const check = await rollSkill(a, "linguistics", "Counter Cant — Linguistics", dc);
  const d = degreeOf(check);
  const line = d === "critical" ? "<strong>Critical:</strong> the effect is negated for one target in range (your choice)."
    : succeeded(d) ? "<strong>Success:</strong> the effect's DC or attack is reduced by 2, or its primary target gains +2 to its save (the GM chooses the sensible application)." : "<strong>No effect.</strong>";
  return card(a, "Counter Cant", [p(line), p("<em>The GM applies it.</em>")]);
}

async function polyglotsEar(a) {
  const dc = await askNumber("Polyglot's Ear", "The DC the GM sets for the language's complexity");
  if (dc === null) return false;
  const check = await rollSkill(a, "linguistics", "Polyglot's Ear — Linguistics", dc);
  const d = degreeOf(check);
  const line = d === "critical" ? "<strong>Critical:</strong> you can hold a simple conversation (limited vocabulary) for about 10 minutes."
    : succeeded(d) ? "<strong>Success:</strong> you can exchange basic concepts with that speaker for about 10 minutes." : "<strong>Failure:</strong> no comprehension; you may try again after 10 more minutes of listening.";
  return card(a, "Polyglot's Ear", [p(line)]);
}

async function silentSigns(a) {
  const ally = await pickToken("Silent Signs", "Which briefed ally (within 60 feet and line of sight)?", alliedTokens(tokenOf(a)).filter((t) => feetBetween(tokenOf(a), t) <= 60));
  if (!ally) return warn("Silent Signs: no ally within 60 feet.");
  await h().addPendingModifier(ally.actor, { value: 2, type: "circumstance", label: "Silent Signs", scope: "The appropriate check made immediately after following the command", oneShot: true, turns: 2 });
  const dc = skillDC(total(a, "linguistics"));
  return card(a, "Silent Signs", [p(`A silent command (10 words) to <strong>${esc(ally.name)}</strong>: +2 circumstance on its next appropriate check if it follows it.`),
    p(`<em>Observers: Perception DC ${dc} to notice a message, then Sense Motive DC ${dc} to infer it (the GM's).</em>`)]);
}

async function venomInTheShadow(a) {
  const poisons = Array.from(a.items ?? []).filter((i) => /injury/i.test(String(i.system?.traits ?? "")) && /poison/i.test(String(i.system?.traits ?? "")));
  if (!poisons.length) return warn("Venom in the Shadow: you carry no injury poison.");
  const item = poisons.length === 1 ? poisons[0] : a.items.get(await choose("Venom in the Shadow", "Feed which poison into your Shadow Bond?", poisons.map((i) => [i.id, i.name])));
  if (!item) return false;
  if (!await apSpend(a, 1, "Venom in the Shadow")) return false;
  const dose = await h().takePoisonDose(item);
  if (!dose) return warn(`Venom in the Shadow: ${item.name} is not an injury poison.`);
  const had = state(a).venom;
  await setState(a, { venom: dose });
  return card(a, "Venom in the Shadow", [p(`A dose of <strong>${esc(dose.name)}</strong> disappears into your bonded shadow${had ? ` (the ${esc(had.name)} stored there is lost)` : ""}. Your next Shadow Attack damage with a weapon Strike delivers it.`)]);
}

async function treasureNose(a, item) {
  if (!(await spendUse(item, "Treasure Nose"))) return false;
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: a }), whisper: Array.from(globalThis.game.users ?? []).filter((u) => u.isGM).map((u) => u.id),
    content: `<p><strong>Treasure Nose</strong> (${esc(a.name)}): is the object or area within 30 feet that they point to valuable in some way? Answer truthfully, though cryptically.</p>` });
  return card(a, "Treasure Nose", [p("Your question is with the GM.")]);
}

const use = (hint, fn) => ({ hint, use: fn });
export const B7C_AUTOMATIONS = Object.freeze({
  "decoy line": use("1 AP: Deception against a creature within 30 feet; its reactions to your movement are denied or lost.", (a) => decoyLine(a)),
  "vein-reading strike": use("Reaction, as a creature begins its turn: predict its action secretly to the GM.", (a) => veinReading(a)),
  "cantrip collector": use("Choose two cantrips of different traditions (again on a level-up, to exchange one).", (a) => cantripCollector(a)),
  "flexible repertoire": use("At daily preparation (or now): exchange one Dilettante spell.", (a) => flexibleRepertoire(a)),
  "specialist curiosity": use("Choose a specialist spell (PP no more than your Caster Level).", (a) => specialistCuriosity(a)),
  "sudden obsession": use("1 AP, 1 Conviction: a skill becomes a Current Obsession for 10 minutes.", (a) => suddenObsession(a)),
  "flick-trap improviser": use("3 AP: a crude hidden trap in your space (Tripwire, Snap-Snare or Noise).", (a) => flickTrap(a)),
  "annotated memory": use("1 minute: brief an ally on a recorded subject.", (a) => annotatedBrief(a)),
  "living library": use("Add your three Lore specialist skills (then: choose today's Lore).", (a) => livingLibraryAdd(a)),
  "echoes of the forgotten": use("10 minutes at an ancient site: Culture, Arcana or Religion.", (a) => echoes(a)),
  "legend marked": use("Once a day: Invoke your Legend.", (a, item) => legendInvoke(a, item)),
  "treasure nose": use("Once a day: ask the GM whether something within 30 feet is valuable.", (a, item) => treasureNose(a, item)),
  "battlefield cant": use("1 AP: Advance, Strike True or Hold Fast for an ally (every ally within 30 feet with Chorus Cant).", (a) => battlefieldCant(a)),
  "counter cant": use("Reaction: Linguistics against an Auditory or Linguistic ability you hear.", (a) => counterCant(a)),
  "polyglot's ear": use("1 minute: Linguistics to follow an unknown language.", (a) => polyglotsEar(a)),
  "silent signs": use("A silent command to a briefed ally (+2 on its next appropriate check).", (a) => silentSigns(a)),
  "venom in the shadow": use("1 AP: feed an injury poison dose into your Shadow Bond.", (a) => venomInTheShadow(a))
});

export const B7C_REACTION_STEPS = Object.freeze({
  "ds-slip-blade": slipBladeStep,
  "ds-scholars-rebuttal": rebuttalStep
});

/** Treasure Nose: Evaluate from Culture (core registerSkillSubstitution). */
export const SKILL_SUBSTITUTIONS_B7C = Object.freeze({ "Treasure Nose": [{ action: "evaluate", skill: "culture" }] });
/** Fumble → Failure (core registerDegreeUpgrades). */
export const DEGREE_UPGRADES_B7C = Object.freeze({
  "Encyclopaedic Mastery": [{ actionKey: "recallKnowledge", from: "fumble", to: "failure" }],
  "Researcher’s Method": [{ actionKey: "research", from: "fumble", to: "failure" }]
});

/** Lay False Trail (False Trail): the book's action, on Survival, with the book's five results (module/block7c-text.mjs). */
const LFT = BOOK_B7C.layFalseTrail;
export const LAY_FALSE_TRAIL = Object.freeze({
  key: "dsLayFalseTrail", name: "Lay False Trail", skills: ["survival"], apCost: LFT.action, against: "none", requiresFeat: "False Trail",
  traits: "Concentrate, Movement, Secret", checkType: "skill", proficiency: "", minRank: 0, outcomesApplied: true,
  requirements: LFT.requirements,
  description: `${LFT.description}\n\nRolled for the record: the tracker resolves its Track check against your Tracking DC, and the GM reads the result for it.`,
  outcomes: { heroic: "", blunder: "", ...LFT.outcomes }
});

/** The GM's half of Flick-Trap Improviser, over the module socket. */
export function registerFlickTrapOp() {
  registerGMOp("flickTrap", (data) => flickTrapHere(data));
}
