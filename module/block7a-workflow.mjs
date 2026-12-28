/**
 * Dreams & Shadows — Block 7a (0.8.0): Chapter 5's archetypes and their class
 * feats, the Foundry halves. The rules are in block7a.mjs (pure). Rulings:
 * docs/blocks/BLOCK7_AUDIT.md (Graham, 15 December 2026).
 *
 * Core seams used: 3.721.54's registerSupersededFeats (Language Master, Q3) and
 * an unconscious offer's `held` answer (Entity Control, Q6); the core's
 * archetype, class-skill-grant, feat-pick-bonus, damage-share, weapon
 * enhancement, check-reaction, skill-action and feat-automation registers.
 */
import {
  bookDegreeB7, eaveswalkerClimb, entityTempHP, ENTITY_CONTROL_SECONDS, ENTITY_TEMP_SECONDS, SHARED_REINS,
  whisperedDegree, whisperedApplies, MANIFESTATIONS, neverBreakResult, neverBreakOffered, turnTheWatchRows,
  bridgeReady, bridgeSeconds, vigilCapacity, vigilRange, standBetweenCap, dreamguardCost, LUCID_BONUS,
  stitchedState, stitchPlan, passSeamRefusal, leadThroughCount, SHADOW_SECONDS, shadowRange, shadowMove, gridFeet,
  shareCap, DRAW_OUT, MEMORY_SLIP, CASEWORK_ROWS, MIND_PALACE, PSYCHOMETRY
} from "./block7a.mjs";
import { BOOK_B7A } from "./block7a-text.mjs";
import { apCostOf } from "./block1-actions.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B7 = "b7a";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => String(i.name).trim().toLowerCase() === String(name).toLowerCase()) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;
const classBonusOf = (actor) => Number(actor?.system?.identity?.classBonus ?? 0) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B7) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B7, { ...state(actor), ...patch });
// Never the Detached Shadow, which is a token of the same actor (found live, 15 December).
const tokenOf = (actor) => actor?.token?.object ?? (actor?.getActiveTokens?.() ?? []).find((t) => !t.document?.getFlag?.("trg-dreams-and-shadows", "shadowOf")) ?? null;
const focusReady = (item) => Boolean(item) && Number(item.system?.usesValue ?? 0) > 0;
const spendFocus = async (item) => item?.update({ "system.usesValue": Math.max(0, Number(item.system?.usesValue ?? 0) - 1) });
const ranks = (actor, key) => Number(actor?.system?.skills?.[key]?.ranks ?? 0) || 0;
const feetBetween = (a, b) => {
  if (!a || !b) return Infinity;
  const g = Number(globalThis.canvas?.grid?.size ?? 100);
  const d = Number(globalThis.canvas?.scene?.grid?.distance ?? 5);
  // Where the token IS, by its stored source: while a move animates, Foundry 14
  // reports the animated position from both the placeable and the document's
  // `x`/`y` (found live, 15 December: the shadow moved 65 feet away did not
  // return, and one moved back to 25 feet was sent home).
  const at = (t) => { const d = t.document ?? t; return { x: d._source?.x ?? d.x, y: d._source?.y ?? d.y }; };
  return gridFeet(at(a), at(b), g, d);
};
const targetActor = () => globalThis.game?.user?.targets?.first?.()?.actor ?? null;
const targetToken = () => globalThis.game?.user?.targets?.first?.() ?? null;

/** One client acts for an actor: an active non-GM owner, else the first active GM. */
export function actsForB7(actor) {
  const users = Array.from(globalThis.game?.users ?? []);
  const player = users.find((u) => u.active && !u.isGM && actor?.testUserPermission?.(u, "OWNER"));
  const me = globalThis.game?.user;
  if (player) return player.id === me?.id;
  return Boolean(me?.isGM) && users.filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id))[0]?.id === me.id;
}

async function card(actor, title, lines, { gmOnly = false, ownersOnly = false, buttons = [] } = {}) {
  const users = Array.from(globalThis.game.users ?? []);
  const data = {
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div>`
      + (buttons.length ? `<div class="card-buttons">${buttons.map((b) => `<button type="button" data-ds7a="${esc(b.action)}" data-ds7a-data='${esc(JSON.stringify(b.data ?? {}))}'>${esc(b.label)}</button>`).join("")}</div>` : "")
      + "</div>",
    flags: { [MODULE_ID]: { b7a: true } }
  };
  if (gmOnly) data.whisper = users.filter((u) => u.isGM).map((u) => u.id);
  else if (ownersOnly) data.whisper = users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
  return ChatMessage.create(data);
}

function effect(key, { name, description = "", conditionals = [], changes = [], seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {} }) {
  const flagsSys = { conditionals, ...sys };
  if (seconds > 0 && Number.isFinite(seconds)) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes, flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
const ownEffects = (actor, key) => Array.from(actor?.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === key);
async function replaceEffect(actor, key, data) {
  const old = ownEffects(actor, key).map((e) => e.id);
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
  return data ? h().createEffectsOn(actor, [data]) : null;
}
const row = (label, scope, value, when, { type = "circumstance", auto = false, oneShot = false } = {}) => ({ kind: "modifier", value, type, label, scope, auto, when, ...(oneShot ? { oneShot: true } : {}) });

async function apSpend(actor, cost, label) {
  if (!globalThis.game?.combat?.started || !cost) return true;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (ap < cost) return warn(`${label}: ${cost} AP required.`);
  await actor.update({ "system.resources.ap.value": ap - cost });
  return true;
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
const skillMods = (actor, key) => actor.system?.skills?.[key]?.checkModifiers ?? [{ label: key, value: Number(actor.system?.skills?.[key]?.total ?? 0), type: "untyped" }];
const specialistKey = (actor, label) => {
  const list = actor?.system?.specialistSkills ?? {};
  const entry = Object.entries(list).find(([, v]) => String(v?.label ?? v?.name ?? "").toLowerCase() === label.toLowerCase());
  return entry ? entry[0] : null;
};
async function rollSkill(actor, key, label, dc, extra = []) {
  const spec = key.startsWith("specialist:") ? specialistKey(actor, key.slice(11)) : null;
  const subject = spec ? `specialist:${spec}` : key;
  const modifiers = spec ? [{ label: key.slice(11), value: Number(actor.system?.specialistSkills?.[spec]?.total ?? 0), type: "untyped" }] : skillMods(actor, key);
  return h().rollCheck({ actor, type: "skill", subject, label, dc, modifiers: [...modifiers, ...extra] });
}

/* ================================================================== */
/* Registrations' data                                                  */
/* ================================================================== */

const T = BOOK_B7A;
const granted = (key, name, skills, apCost, against, requiresFeat, traits) => ({
  key, name, skills, apCost: apCostOf(apCost), against, requiresFeat, traits, checkType: "skill", proficiency: "", minRank: 0, outcomesApplied: true
});
/** Check the Tail, Turn the Watch, Bridge Tongue, and Rapid Appraisal's 3 AP Check the Tail. */
export const ACTIONS_B7A = Object.freeze([
  { ...granted("dsCheckTheTail", "Check the Tail", ["perception", "senseMotive"], T.checkTheTail.action, "none", "Check the Tail", "Concentrate, Secret"),
    requirements: T.checkTheTail.requirements, description: T.checkTheTail.description, outcomes: { heroic: "", blunder: "", ...T.checkTheTail.outcomes } },
  { ...granted("dsCheckTheTailQuick", "Check the Tail (Rapid Appraisal, 3 AP)", ["perception", "senseMotive"], "3", "none", "Rapid Appraisal", "Concentrate, Secret"),
    requirements: `${T.checkTheTail.requirements} Rapid Appraisal: only creatures currently observing, following or monitoring you.`, description: T.checkTheTail.description, outcomes: { heroic: "", blunder: "", ...T.checkTheTail.outcomes } },
  { ...granted("dsTurnTheWatch", "Turn the Watch", ["deception"], T.turnTheWatch.action, "skillDC:perception", "Turn the Watch", "Concentrate, Secret"),
    requirements: T.turnTheWatch.requirements, description: T.turnTheWatch.description, outcomes: { heroic: "", blunder: "", ...T.turnTheWatch.outcomes } },
  { ...granted("dsBridgeTongue", "Bridge Tongue", ["linguistics"], T.bridgeTongue.action, "none", "Bridge Tongue", "Auditory, Concentrate, Linguistic"),
    requirements: T.bridgeTongue.requirements, description: T.bridgeTongue.description, outcomes: { heroic: "", blunder: "", ...T.bridgeTongue.outcomes } }
]);
export const ACTION_KEYS_B7A = Object.freeze(ACTIONS_B7A.map((a) => a.key));

/** Knife Fighter: +1 class AB and 2 precision with weapons of the knife group (TRG Prime registerWeaponEnhancement). */
export function knifeFighterEnhancement(weapon, actor) {
  if (!own(actor, "Knife Fighter")) return null;
  const groups = String(weapon?.system?.group ?? "").toLowerCase().split(/[,/]/).map((g) => g.trim());
  if (!groups.includes("knife") && !groups.includes("knives")) return null;
  return { label: "Knife Fighter", attack: 1, attackType: "class", precision: 2 };
}

/** Entity Possessed takes no archetype pick ("you may freely take another Archetype feat"). */
export const entityPossessedPicks = (actor) => (own(actor, "Entity Possessed") ? { label: "Entity Possessed (a free archetype)", archetype: 1 } : null);

/* ================================================================== */
/* Actions' results                                                     */
/* ================================================================== */

export async function onActionResolvedB7a({ actor, action, degree: rawDegree, resolvedDegree, targetActor: target } = {}) {
  const key = String(action?.key ?? "");
  if (!actor) return;
  const d = bookDegreeB7(resolvedDegree ?? rawDegree);
  const lines = [];
  if (key === "dsTurnTheWatch") {
    const plan = turnTheWatchRows(d, target?.uuid, target?.name);
    if (plan) {
      await replaceEffect(actor, `dsTurnTheWatch:${target.id}`, effect(`dsTurnTheWatch:${target.id}`, {
        name: `Turn the Watch (+2 vs ${target.name})`, seconds: plan.seconds,
        description: plan.oneOfThem ? `+2 circumstance to your next Stealth or Deception check against ${target.name}.` : `+2 circumstance to Stealth and Deception checks against ${target.name} for 10 minutes.`,
        conditionals: plan.rows
      }));
      lines.push(p(plan.oneOfThem ? `+2 circumstance to your next Stealth or Deception check against <strong>${esc(target.name)}</strong> (applied once; remove the effect after the first).` : `+2 circumstance to Stealth and Deception against <strong>${esc(target.name)}</strong> for 10 minutes.`));
    }
    if (["success", "critical"].includes(d) && own(actor, "Feed the Tail")) lines.push(p(`<strong>Feed the Tail:</strong> name the false conclusion the observer is fed. ${d === "critical" ? "They rationalise minor contradictions rather than abandon it." : "They hold it until clear evidence contradicts it."}`));
  }
  if (key === "dsCheckTheTail" || key === "dsCheckTheTailQuick") {
    if (["success", "critical"].includes(d) && own(actor, "Reverse Surveillance")) lines.push(p("<strong>Reverse Surveillance:</strong> target the observer and press Use on Reverse Surveillance to study it while it watches you."));
    if (key === "dsCheckTheTailQuick" && d === "critical") {
      lines.push(p(`<strong>Rapid Appraisal:</strong> +2 circumstance to Initiative against ${target ? esc(target.name) : "the identified observer"} for 10 minutes (tick it when Initiative is rolled).`));
      await replaceEffect(actor, "dsRapidAppraisal", effect("dsRapidAppraisal", {
        name: "Rapid Appraisal (+2 Initiative)", seconds: 600, description: "+2 circumstance to Initiative against the observer you identified.",
        conditionals: [row("Rapid Appraisal", "Initiative against the observer you identified", 2, { checkTypes: ["initiative"] })]
      }));
    }
  }
  if (key === "dsBridgeTongue") {
    const who = target ?? null;
    const last = who ? (state(actor).bridge ?? {})[who.uuid] : null;
    if (who && !bridgeReady(last, worldTime())) lines.push(p(`<em>${esc(who.name)} was affected by Bridge Tongue within the last 10 minutes: no effect (the book: at most once per 10 minutes).</em>`));
    else {
      if (who) await setState(actor, { bridge: { ...(state(actor).bridge ?? {}), [who.uuid]: worldTime() } });
      const secs = bridgeSeconds(d);
      if (secs) {
        await replaceEffect(actor, "dsBridgeTongue", effect("dsBridgeTongue", {
          name: `Bridge Tongue${who ? ` (${who.name})` : ""}`, seconds: secs,
          description: d === "critical" ? "A simple conversation for 10 minutes; both ignore up to −2 of language-barrier penalties on Diplomacy between you, and one ally you interpret for." : "Basic concept exchange for 1 minute; each ignores −1 of language-barrier penalties on Diplomacy against the other."
        }));
      }
      if (d === "failure" && who) {
        await replaceEffect(actor, `dsBridgeTongueMiss:${who.id}`, effect(`dsBridgeTongueMiss:${who.id}`, {
          name: `Bridge Tongue: miscommunication (${who.name})`, seconds: 600, description: `−2 circumstance to further Bridge Tongue attempts against ${who.name} for 10 minutes.`,
          conditionals: [row("Bridge Tongue (miscommunication)", `Bridge Tongue against ${who.name}`, -2, { actions: ["dsBridgeTongue"], targetUuids: [who.uuid] }, { auto: true })]
        }));
      }
    }
  }
  if (["pickLock", "disableADevice"].includes(key)) await afterLockwork(actor, action);
  if (key === "disguise" && own(actor, "Second Skin") && ownEffects(actor, "dsEstablishCover").length) lines.push(p("<strong>Second Skin:</strong> the Disguise for an identity you established takes 1 minute."));
  if (lines.length) await card(actor, action?.name ?? "Result", lines);
}

/* ---------------- Silent Ingress and Silent Breach ---------------- */

async function afterLockwork(actor, action) {
  const hidden = Boolean(actor.hasCondition?.("hidden") || actor.hasCondition?.("undetected"));
  if (!hidden) return;
  const lines = [];
  if (own(actor, "Silent Breach")) {
    const cost = Number(action?.apCost ?? action?.ap ?? 0);
    if (globalThis.game?.combat?.started && cost >= 2) {
      const ap = Number(actor.system?.resources?.ap?.value ?? 0);
      await actor.update({ "system.resources.ap.value": ap + 1 });
      lines.push(p("<strong>Silent Breach:</strong> 1 AP refunded (the action costs 1 less while you are Hidden)."));
    }
  }
  if (!own(actor, "Silent Ingress")) { if (lines.length) await card(actor, "Silent Breach", lines); return; }
  const mine = tokenOf(actor);
  const observers = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t !== mine && t.document.disposition !== mine?.document?.disposition && feetBetween(t, mine) <= 60);
  const check = await rollSkill(actor, "stealth", "Silent Ingress — Stealth", null);
  const total = Number(check?.outcome?.total ?? 0);
  const failedAgainst = observers.filter((t) => total < 10 + Number(t.actor.system?.skills?.perception?.total ?? 0));
  const critAgainstAll = observers.every((t) => total >= 20 + Number(t.actor.system?.skills?.perception?.total ?? 0));
  if (!observers.length) lines.push(p("No creature within 60 feet could notice you: you remain Hidden."));
  else if (!failedAgainst.length) {
    const noEvidence = critAgainstAll || Boolean(own(actor, "Silent Breach"));
    lines.push(p(`You remain <strong>Hidden</strong> from ${observers.map((t) => esc(t.name)).join(", ")}.${noEvidence ? ` You leave no obvious evidence of tampering${critAgainstAll ? "" : " (Silent Breach)"}.` : ""}`));
  } else {
    lines.push(p(`<strong>Observed</strong> by ${failedAgainst.map((t) => esc(t.name)).join(", ")} (their Perception DC beat your ${total}). Remove Hidden for them; the GM decides whether the work made an obvious sound (a Fumble).`));
  }
  await card(actor, "Silent Ingress", lines);
}

/* ================================================================== */
/* Check reactions                                                      */
/* ================================================================== */

let resolveDegreeFn = null;
async function resolveDegree() {
  if (!resolveDegreeFn) resolveDegreeFn = (await import(`/systems/${SYSTEM_ID}/module/dice/resolution.mjs`)).resolveDegree;
  return resolveDegreeFn;
}

export const B7A_CHECK_REACTIONS = Object.freeze({
  /** Never Break Character (Q4): a Deception check repairs a failed cover check. */
  "ds-never-break-character": {
    async after(ctx) {
      const item = own(ctx.actor, "Never Break Character");
      if (!item || !focusReady(item)) return null;
      if (!neverBreakOffered({ degree: ctx.degree, subject: ctx.subject, covered: ownEffects(ctx.actor, "dsEstablishCover").length > 0 })) return null;
      const out = await h().askReactor(ctx.actor, { title: "Never Break Character", content: "<p>Your cover slipped. Improvise (reaction, Focus): a Deception check against the scrutinising creature's Perception or Sense Motive DC?</p>", step: "ds-b7a-noop", data: {} });
      if (out?.answer !== "yes") return null;
      await spendFocus(item);
      const dc = Number(ctx.dc) || await askNumber("Never Break Character", "The scrutinising creature's Perception or Sense Motive DC");
      const check = await rollSkill(ctx.actor, "deception", "Never Break Character — Deception", dc || null);
      const d = bookDegreeB7(check?.outcome?.degree);
      const to = neverBreakResult(d);
      if (d === "fumble") await h().addPendingModifier?.(ctx.actor, { value: -2, type: "circumstance", label: "Never Break Character (Fumble)", scope: "your next check to maintain this cover against that creature", oneShot: true });
      const line = to ? `Never Break Character: the result is treated as a ${to === "success" ? "Success" : "Partial"}.`
        : d === "partial" ? "Never Break Character: the result stands, but the creature cannot determine your true identity from this mistake alone."
          : d === "fumble" ? "Never Break Character: the repair adds a contradiction; −2 circumstance to your next check to keep this cover against that creature." : "Never Break Character: the result applies normally.";
      return to ? { degree: to, label: "Never Break Character", line } : { line };
    }
  },
  /** Whispered Counsel: +2, read again against the same DC. */
  "ds-whispered-counsel": {
    async after(ctx) {
      const item = own(ctx.actor, "Whispered Counsel");
      if (!item || !focusReady(item)) return null;
      if (!whisperedApplies({ failed: ctx.failed, type: ctx.type, subject: ctx.subject, actionKey: ctx.check?.actionKey })) return null;
      if (!Number.isFinite(Number(ctx.dc))) return null;
      const out = await h().askReactor(ctx.actor, { title: "Whispered Counsel", content: "<p>Your entity offers a fragment of insight (reaction, Focus): +2 and the result read again?</p>", step: "ds-b7a-noop", data: {} });
      if (out?.answer !== "yes") return null;
      await spendFocus(item);
      const to = whisperedDegree({ total: ctx.total, dc: ctx.dc, resolveDegree: await resolveDegree() });
      const line = `Whispered Counsel: +2 (${Number(ctx.total)} → ${Number(ctx.total) + 2} against DC ${ctx.dc}). The GM may voice the entity's insight.`;
      return to && to !== String(ctx.degree?.key ?? ctx.degree) ? { degree: to, label: "Whispered Counsel", line } : { line };
    }
  }
});
export const B7A_REACTION_STEPS = Object.freeze({ "ds-b7a-noop": async () => true });

/* ================================================================== */
/* Entity Control (Q6), Shared Reins                                    */
/* ================================================================== */

export const ENTITY_CONTROL_OFFER = Object.freeze({
  applies: (ctx) => Boolean(own(ctx.actor, "Entity Control")) && !ownEffects(ctx.actor, "dsEntityControl").length,
  async offer(ctx) {
    const actor = ctx.actor;
    const out = await h().askReactor(actor, {
      title: "Entity Control", step: "ds-b7a-noop", data: {},
      content: `<p>You would fall and gain Dying. Let your entity take control (free action)? Temporary HP ${entityTempHP(levelOf(actor))}; no Dying; for 1 minute, Advantage on Will saves and your Class Bonus to DB and AB.</p>`
    });
    if (out?.answer !== "yes") return null;
    const temp = entityTempHP(levelOf(actor));
    const now = Number(actor.system?.resources?.hp?.temp ?? 0);
    await actor.update({ "system.resources.hp.temp": Math.max(now, temp) });
    const cb = classBonusOf(actor);
    await replaceEffect(actor, "dsEntityControl", effect("dsEntityControl", {
      name: "Entity Control", seconds: ENTITY_CONTROL_SECONDS, img: "icons/svg/mystery-man-black.svg",
      description: `Your entity controls you for 1 minute, by its own motivations (usually to keep you alive), with all your skills, spells and abilities. Advantage on Will saves; +${cb} (your Class Bonus) to DB and AB.`,
      changes: cb ? [{ key: "system.combat.defence.other", type: "add", mode: 2, value: String(cb), priority: 20 }] : [],
      conditionals: [
        { kind: "advantage", label: "Entity Control", scope: "Will saves", auto: true, when: { checkTypes: ["save"], subjects: ["will"] } },
        ...(cb ? [row("Entity Control", "Attacks (your Class Bonus)", cb, { checkTypes: ["attack"] }, { auto: true, type: "untyped" })] : [])
      ]
    }));
    await replaceEffect(actor, "dsEntityTempHP", effect("dsEntityTempHP", {
      name: "Entity's temporary HP", seconds: ENTITY_TEMP_SECONDS,
      description: "The entity's temporary HP last until spent or 1 hour passes; this effect ending removes what is left of them.", extra: { tempGranted: temp }
    }));
    return { held: true, label: "Entity Control", lines: [p(`<strong>Entity Control:</strong> ${temp} temporary HP; ${esc(actor.name)} does not gain Dying. For 1 minute the entity acts (the player plays it as the GM directs; nobody's permissions change).`)] };
  }
});

/** Shared Reins at the start of the possessed character's turn. */
async function sharedReins(actor) {
  if (!own(actor, "Shared Reins") || !ownEffects(actor, "dsEntityControl").length) return;
  if (state(actor).reinsLockedRound === globalThis.game?.combat?.round) return;
  const check = await h().rollCheck({ actor, type: "save", subject: "will", label: "Shared Reins — Will Save", dc: levelOf(actor) + 14,
    modifiers: actor.system?.combat?.saves?.will?.checkModifiers ?? [{ label: "Will", value: Number(actor.system?.combat?.saves?.will?.total ?? 0), type: "untyped" }] });
  const d = bookDegreeB7(check?.outcome?.degree);
  if (d === "fumble") await setState(actor, { reinsLockedRound: Number(globalThis.game?.combat?.round ?? 0) + 1 });
  await card(actor, "Shared Reins", [p(SHARED_REINS[d] ?? "")]);
}

export async function onCombatTurnB7a(combat, changes) {
  if (!("turn" in (changes ?? {})) && !("round" in (changes ?? {}))) return;
  const actor = combat?.combatant?.actor;
  if (!actor || !actsForB7(actor)) return;
  await sharedReins(actor);
}

/* ================================================================== */
/* Share the Burden (TRG Prime registerDamageShare)                     */
/* ================================================================== */

const sharing = new Set();
export async function shareTheBurden(actor, amount, ctx = {}) {
  if (!actor || !(amount > 0) || sharing.has(actor.id)) return null;
  const mine = tokenOf(actor);
  if (!mine) return null;
  const healers = Array.from(globalThis.canvas?.tokens?.placeables ?? [])
    .map((t) => t.actor).filter((a, i, all) => a && a.id !== actor.id && all.indexOf(a) === i)
    .filter((a) => focusReady(own(a, "Share the Burden")) && feetBetween(tokenOf(a), mine) <= 30)
    .filter((a) => tokenOf(a)?.document?.disposition === mine.document?.disposition)
    .filter((a) => !globalThis.game?.combat?.started || Number(a.system?.resources?.reactions?.value ?? 0) > 0);
  for (const healer of healers) {
    const take = shareCap(levelOf(healer), amount);
    if (!take) continue;
    const out = await h().askReactor(healer, { title: "Share the Burden", step: "ds-b7a-noop", data: {},
      content: `<p>${esc(actor.name)} takes ${amount} damage. Take ${take} of it yourself (reaction, Focus)? It keeps its type and cannot be reduced or passed on.</p>` });
    if (out?.answer !== "yes") continue;
    await spendFocus(own(healer, "Share the Burden"));
    if (globalThis.game?.combat?.started) await healer.update({ "system.resources.reactions.value": Math.max(0, Number(healer.system.resources.reactions.value) - 1) });
    sharing.add(healer.id);
    try {
      // "Cannot be reduced" (found live, 15 December: the healer's own defences took 4 of it).
      await h().applyTypedDamage(healer, { amount: take, type: (ctx.damageTypes ?? [])[0] ?? "untyped", ignoreDefences: true, sourceName: `Share the Burden (${actor.name})` });
    } finally { sharing.delete(healer.id); }
    await card(healer, "Share the Burden", [p(`${esc(healer.name)} takes <strong>${take}</strong> of ${esc(actor.name)}'s damage.`)]);
    return { taken: take };
  }
  return null;
}

/* ================================================================== */
/* Dream Vigil, Dreamguard, Stand Between                               */
/* ================================================================== */

const dream = () => import("./dreamscape-workflow.mjs");
const VIGIL = "dsDreamVigil";
const wardensOf = (actor) => ownEffects(actor, VIGIL).map((e) => e.getFlag(MODULE_ID, "warden")).filter(Boolean);

async function dreamVigil(actor) {
  const targets = Array.from(globalThis.game?.user?.targets ?? []).map((t) => t.actor).filter(Boolean);
  const cap = vigilCapacity(classBonusOf(actor), Boolean(own(actor, "Widened Vigil")));
  if (!targets.length) return warn(`Dream Vigil: target the willing creature${cap > 1 ? `s (up to ${cap})` : ""} you touch.`);
  if (targets.length > cap) return warn(`Dream Vigil: at most ${cap} creature${cap > 1 ? "s" : ""}.`);
  // A new Vigil ends the last one.
  for (const uuid of state(actor).vigil ?? []) {
    const old = await fromUuid(uuid).catch(() => null);
    if (old) for (const e of ownEffects(old, VIGIL).filter((x) => x.getFlag(MODULE_ID, "warden") === actor.uuid)) await e.delete().catch(() => null);
  }
  const seal = Boolean(own(actor, "Dream Seal"));
  for (const t of targets) {
    await h().createEffectsOn(t, [effect(VIGIL, {
      name: `Dream Vigil (${actor.name})`, img: "icons/svg/eye.svg",
      description: `${actor.name}'s psychic ward until their next daily preparation or a new Vigil. ${actor.name} knows if this creature enters a supernatural Dreamscape while sleeping within ${vigilRange(Boolean(own(actor, "Widened Vigil")))} feet.${seal ? " Dream Seal: +2 circumstance to saves against forced Intrusive Dreamscapes, dream invasion or a trapped consciousness." : ""}`,
      conditionals: seal ? [row("Dream Seal", "Saves against effects that force an Intrusive Dreamscape, invade your dreams or trap your consciousness", 2, { checkTypes: ["save"] })] : [],
      extra: { warden: actor.uuid }
    })]);
  }
  await setState(actor, { vigil: targets.map((t) => t.uuid) });
  await card(actor, "Dream Vigil", [p(`Warded: <strong>${targets.map((t) => esc(t.name)).join(", ")}</strong>, until your next daily preparation.`)]);
  return true;
}

/** A dreamer's state flag changed: Dream Vigil's warning, Lucid Instinct's offer. Run on the GM's client. */
export async function onDreamStateChanged(actor, before, after) {
  if (!after || before?.sceneId === after.sceneId) return;
  // Lucid Instinct: once per entry.
  if (!after.lucid && own(actor, "Lucid Instinct")) {
    await card(actor, "Lucid Instinct", [p("Something is wrong with this world: Test the Dream now, for 0 AP, with +2?")], { ownersOnly: true, buttons: [{ action: "freeTest", label: "Test the Dream (+2, 0 AP)", data: { actorUuid: actor.uuid, label: "Lucid Instinct" } }] });
  }
  // Dream Vigil: tell each warden in range.
  for (const wardenUuid of wardensOf(actor)) {
    const warden = await fromUuid(wardenUuid).catch(() => null);
    if (!warden) continue;
    const range = vigilRange(Boolean(own(warden, "Widened Vigil")));
    const body = after.bodyTokenUuid ? await fromUuid(after.bodyTokenUuid).catch(() => null) : tokenOf(actor)?.document;
    const far = feetBetween(tokenOf(warden), body?.object ?? body);
    if (far > range && Number.isFinite(far)) continue;
    await card(warden, "Dream Vigil", [p(`<strong>${esc(actor.name)}</strong>'s dream has become supernatural. Follow it?`)], { ownersOnly: true,
      buttons: [{ action: "followVigil", label: "Follow (Lucid)", data: { wardenUuid: warden.uuid, sceneId: after.sceneId } }] });
  }
}

async function followVigil({ wardenUuid, sceneId }) {
  const warden = await fromUuid(wardenUuid);
  const scene = globalThis.game?.scenes?.get(sceneId);
  if (!warden || !scene) return;
  const asleep = Boolean(warden.hasCondition?.("unconscious") || warden.hasCondition?.("asleep"));
  await (await dream()).enterDreamscape(warden, tokenOf(warden)?.document ?? null, scene, { entry: asleep ? "mental" : "projected", lucid: true, source: "Dream Vigil" });
}

/**
 * Before a dream form's damage lands: Stand Between, from a warden in the same
 * Dreamscape. Returns the damage left. Called by DREAM_ROUTE (dreamscape-workflow).
 */
export async function beforeDreamDamage(actor, amount, dreamState) {
  let left = Math.max(0, Math.trunc(Number(amount) || 0));
  for (const wardenUuid of wardensOf(actor)) {
    if (!left) break;
    const warden = await fromUuid(wardenUuid).catch(() => null);
    const item = own(warden, "Stand Between");
    const ws = warden?.getFlag?.(MODULE_ID, "dream");
    if (!item || !focusReady(item) || !ws || ws.sceneId !== dreamState?.sceneId || warden.id === actor.id) continue;
    const take = standBetweenCap(levelOf(warden), left);
    const out = await h().askReactor(warden, { title: "Stand Between", step: "ds-b7a-noop", data: {}, content: `<p>${esc(actor.name)} takes ${left} Dream HP damage. Take ${take} of it on your own dream form (reaction, Focus)?</p>` });
    if (out?.answer !== "yes") continue;
    await spendFocus(item);
    left -= take;
    await (await dream()).DREAM_ROUTE.damage(warden, take);
    await card(warden, "Stand Between", [p(`${esc(warden.name)} interposes: ${take} of the damage is theirs (mental, to their Dream HP).`)]);
  }
  return left;
}

/** A dream form would fall to 0 Dream HP: Dreamguard holds it at 1. True when held. */
export async function dreamguardHolds(actor, dreamState, profile) {
  for (const wardenUuid of wardensOf(actor)) {
    const warden = await fromUuid(wardenUuid).catch(() => null);
    const item = own(warden, "Dreamguard");
    const ws = warden?.getFlag?.(MODULE_ID, "dream");
    if (!item || !focusReady(item) || !ws || ws.sceneId !== dreamState?.sceneId || warden.id === actor.id) continue;
    const cost = dreamguardCost(profile?.level);
    const out = await h().askReactor(warden, { title: "Dreamguard", step: "ds-b7a-noop", data: {}, content: `<p>${esc(actor.name)}'s dream form is collapsing. Hold it at 1 Dream HP (reaction, Focus), taking ${cost} mental damage?</p>` });
    if (out?.answer !== "yes") continue;
    await spendFocus(item);
    if (ws.entry !== "physical") await (await dream()).DREAM_ROUTE.damage(warden, cost);
    else await h().applyTypedDamage(warden, { amount: cost, type: "mental", dr: null, naturalArmourDr: null, sourceName: "Dreamguard" });
    await card(warden, "Dreamguard", [p(`${esc(warden.name)} seizes ${esc(actor.name)}'s collapsing dream form: it stays at <strong>1 Dream HP</strong>. ${cost} mental damage to ${esc(warden.name)}.`)]);
    return true;
  }
  return false;
}

/* ================================================================== */
/* Dreamwalk, Lucid Guide, Borrowed Authority, the other dream feats    */
/* ================================================================== */

async function dreamwalk(actor) {
  const sleeper = targetActor();
  if (!sleeper) return warn("Dreamwalk: target the willing, sleeping creature you are touching.");
  const s = sleeper.getFlag(MODULE_ID, "dream");
  const scene = s?.sceneId ? globalThis.game.scenes.get(s.sceneId) : null;
  if (!scene) {
    await card(actor, "Dreamwalk (GM)", [p(`${esc(actor.name)} Dreamwalks into ${esc(sleeper.name)}'s ordinary dream: make it a <strong>Personal Dreamscape</strong> anchored to ${esc(sleeper.name)} (the Dreamscape panel), then ${esc(actor.name)} presses Dreamwalk again.`)], { gmOnly: true });
    return true;
  }
  const D = await dream();
  await D.enterDreamscape(actor, tokenOf(actor)?.document ?? null, scene, { entry: "projected", lucid: true, source: "Dreamwalk" });
  if (own(actor, "Shared Passage")) {
    const others = Array.from(globalThis.game.user.targets).map((t) => t.actor).filter((a) => a && a.id !== sleeper.id && a.id !== actor.id);
    if (others[0]) {
      await D.enterDreamscape(others[0], tokenOf(others[0])?.document ?? null, scene, { entry: "projected", lucid: false, source: `Shared Passage (${actor.name})` });
      await setState(actor, { passenger: others[0].uuid });
    }
  }
  await card(actor, "Dreamwalk", [p(`Into ${esc(sleeper.name)}'s dream by Projected Entry, Lucid. No Dream Authority; you cannot read what the Dreamscape does not manifest.`)]);
  return true;
}

async function lucidGuide(actor) {
  const t = targetActor();
  const ts = t?.getFlag(MODULE_ID, "dream");
  const mine = actor.getFlag(MODULE_ID, "dream");
  if (!t || !ts || !mine || ts.sceneId !== mine.sceneId) return warn("Lucid Guide: target a willing creature in your Dreamscape.");
  if (ts.lucid) return warn("Lucid Guide: it is already Lucid.");
  if ((ts.guidedBy ?? []).includes(actor.uuid)) return warn("Lucid Guide: not again on this creature in this Dreamscape until it stops being Lucid.");
  if (!await apSpend(actor, 1, "Lucid Guide")) return false;
  await (await dream()).asGM("patchState", { actorUuid: t.uuid, patch: { guidedBy: [...(ts.guidedBy ?? []), actor.uuid] } });
  await card(t, "Lucid Guide", [p(`${esc(actor.name)} teaches ${esc(t.name)} where to look: Test the Dream now, 0 AP, +2 (even after a Fumble).`)], { ownersOnly: true,
    buttons: [{ action: "freeTest", label: "Test the Dream (+2, 0 AP)", data: { actorUuid: t.uuid, label: "Lucid Guide", ignoreLock: true } }] });
  return true;
}

async function borrowedAuthority(actor) {
  const mine = actor.getFlag(MODULE_ID, "dream");
  const scene = mine?.sceneId ? globalThis.game.scenes.get(mine.sceneId) : null;
  if (!scene) return warn("Borrowed Authority: you must be within a Personal Dreamscape.");
  const D = await dream();
  const profile = D.profileOf(scene);
  if (profile?.type !== "personal") return warn("Borrowed Authority: only in a Personal Dreamscape.");
  await card(actor, "Borrowed Authority", [p(`${esc(actor.name)} asks the Dreamscape's conscious Anchor for Dream Authority. The Anchor spends 1 AP to grant it (or the GM, for an NPC Anchor).`)],
    { buttons: [{ action: "grantAuthority", label: "Grant (Anchor, 1 AP)", data: { actorUuid: actor.uuid, sceneId: scene.id } }, { action: "revokeAuthority", label: "Revoke", data: { actorUuid: actor.uuid, sceneId: scene.id } }] });
  return true;
}
async function setAuthority({ actorUuid, sceneId }, grant) {
  const scene = globalThis.game.scenes.get(sceneId);
  const actor = await fromUuid(actorUuid);
  if (!scene || !actor) return;
  const raw = foundry.utils.deepClone(scene.getFlag(MODULE_ID, "dreamscape") ?? {});
  const list = new Set(Array.isArray(raw.authority) ? raw.authority : []);
  if (grant) list.add(actor.uuid); else list.delete(actor.uuid);
  if (!globalThis.game.user.isGM) return warn("Borrowed Authority: the GM records the grant (ask them to press it).");
  await scene.setFlag(MODULE_ID, "dreamscape", { ...raw, authority: [...list], borrowedAuthority: grant ? actor.uuid : null });
  await card(actor, "Borrowed Authority", [p(grant ? `<strong>Dream Authority</strong> granted to ${esc(actor.name)} until the Anchor revokes it, either leaves, or the Dreamscape collapses.` : `Dream Authority withdrawn from ${esc(actor.name)}.`)]);
}

async function dreamscapeCartographer(actor) {
  const mine = actor.getFlag(MODULE_ID, "dream");
  const scene = mine?.sceneId ? globalThis.game.scenes.get(mine.sceneId) : null;
  if (!scene) return warn("Dreamscape Cartographer: map a Dreamscape you are in (10 minutes).");
  await replaceEffect(actor, `dsCartography:${scene.id}`, effect(`dsCartography:${scene.id}`, {
    name: `Dream map: ${scene.name}`, img: "icons/svg/book.svg",
    description: `Your map of ${scene.name}. +2 circumstance for you and creatures using it to retrace a route, recognise changed geography, locate a known Exit or navigate to a known Anchor or landmark there. A Dream Law or Fundamental alteration can make it wrong.`,
    conditionals: [row("Dream map", `Retracing a route, recognising changed geography, locating a known Exit or navigating to a known Anchor in ${scene.name}`, 2, { checkTypes: ["skill"] })]
  }));
  await card(actor, "Dreamscape Cartographer", [p(`You have mapped <strong>${esc(scene.name)}</strong>: +2 circumstance (tick it) for the four uses the feat names.`)]);
  return true;
}

async function readTheAnchor(actor) {
  const mine = actor.getFlag(MODULE_ID, "dream");
  const scene = mine?.sceneId ? globalThis.game.scenes.get(mine.sceneId) : null;
  if (!scene) return warn("Read the Anchor: you must be in a Dreamscape.");
  const D = await dream();
  const profile = D.profileOf(scene);
  const dc = profile ? (await import("./dreamscape.mjs")).dreamscapeDC(profile) : null;
  const skill = specialistKey(actor, "Dream Lore") ? "specialist:Dream Lore" : "occultism";
  const check = await rollSkill(actor, skill, "Read the Anchor", dc);
  const d = bookDegreeB7(check?.outcome?.degree);
  const say = { critical: "whether the subject is an Anchor, and whether it seems the only one sustaining the Dreamscape", success: "whether the subject is an Anchor", partial: "whether it seems unusually important to the Dreamscape (not why)", failure: "nothing reliable", fumble: "a plausible false conclusion, if you wish" }[d] ?? "";
  await card(actor, "Read the Anchor (GM)", [p(`${esc(actor.name)} studies a possible Anchor (${d}). Tell them ${say}.${profile?.anchor ? ` Recorded Anchor: <em>${esc(profile.anchor)}</em>.` : ""} Never how to destroy, remove or manipulate it.`)], { gmOnly: true });
  return true;
}

/* ================================================================== */
/* Seamwalker: Threshold Sense, Read the Seam, Stitch, Pass, Lead       */
/* ================================================================== */

const shadows = () => import("./shadows.mjs");
async function boundaries() {
  const { normaliseBoundary } = await shadows();
  return Array.from(globalThis.canvas?.scene?.regions ?? []).map((r) => ({ region: r, b: normaliseBoundary(r.getFlag(MODULE_ID, "boundary")) })).filter((x) => x.b);
}
const regionCentre = (region) => {
  const s = region.shapes?.[0] ?? {};
  if (Number.isFinite(s.x) && Number.isFinite(s.width)) return { x: s.x + s.width / 2, y: s.y + s.height / 2 };
  if (Array.isArray(s.points) && s.points.length) {
    const xs = s.points.filter((_, i) => i % 2 === 0); const ys = s.points.filter((_, i) => i % 2 === 1);
    return { x: xs.reduce((a, b) => a + b, 0) / xs.length, y: ys.reduce((a, b) => a + b, 0) / ys.length };
  }
  return { x: Number(s.x ?? 0), y: Number(s.y ?? 0) };
};
const compass = (from, to) => {
  const a = Math.atan2(Number(to.y) - Number(from.y), Number(to.x) - Number(from.x)) * 180 / Math.PI;
  const dirs = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  return dirs[((Math.round(a / 45) % 8) + 8) % 8];
};

async function thresholdSense(actor) {
  const me = tokenOf(actor);
  const list = (await boundaries()).filter((x) => x.b.state !== "latent");
  const lines = list.length ? list.map((x) => p(`An active boundary lies to the <strong>${compass({ x: me?.x ?? 0, y: me?.y ?? 0 }, regionCentre(x.region))}</strong>.`))
    : [p("You sense no active supernatural boundary here.")];
  lines.push(p("<em>Not its exact place, what lies beyond, or its state: Find the Seam or Read the Seam.</em>"));
  await card(actor, "Threshold Sense", lines, { ownersOnly: true });
  return true;
}

async function chooseBoundary(actor, title, maxFeet = Infinity) {
  const me = tokenOf(actor);
  const list = (await boundaries()).filter((x) => feetBetween(me, regionCentre(x.region)) <= maxFeet);
  if (!list.length) { warn(`${title}: no marked boundary ${Number.isFinite(maxFeet) ? `within ${maxFeet} feet` : "on this scene"}.`); return null; }
  if (list.length === 1) return list[0];
  const id = await h().chooseFromList(title, "Which boundary?", list.map((x) => [x.region.id, x.region.name || x.region.id]));
  return list.find((x) => x.region.id === id) ?? null;
}

async function readTheSeam(actor) {
  if (!await apSpend(actor, 1, "Read the Seam")) return false;
  const pick = await chooseBoundary(actor, "Read the Seam");
  if (!pick) return false;
  const { BOUNDARY_STATES, DIRECTIONS } = await shadows();
  const b = pick.b;
  await card(actor, "Read the Seam", [
    p(`<strong>${esc(pick.region.name || "Boundary")}</strong>: ${BOUNDARY_STATES[b.state].label}, ${b.stable ? "Stable" : "Unstable"}, ${DIRECTIONS[b.direction]}.`),
    ...(b.direction === "conditional" ? [p("Passage is conditional; the condition itself is not revealed.")] : [])
  ], { ownersOnly: true });
  return true;
}

async function stitchTheSeam(actor) {
  const pick = await chooseBoundary(actor, "Stitch the Seam", 10);
  if (!pick) return false;
  const dir = await h().chooseFromList("Stitch the Seam", "Before rolling", [["reinforce", "Reinforce (towards Latent)"], ["loosen", "Loosen (towards Breached)"]]);
  if (!dir) return false;
  const { boundaryDC } = await shadows();
  const dc = boundaryDC(pick.b) ?? await askNumber("Stitch the Seam", "The boundary's DC (the GM)");
  const check = await rollSkill(actor, "specialist:Threshold Lore", "Stitch the Seam — Threshold Lore", dc);
  const d = bookDegreeB7(check?.outcome?.degree);
  const plan = stitchPlan(d, dir);
  if (d === "fumble") { await card(actor, "Stitch the Seam (GM)", [p("The boundary reacts unpredictably: make it Unstable, or a brief planar disturbance.")], { gmOnly: true }); return true; }
  if (!plan) { await card(actor, "Stitch the Seam", [p("Nothing changes.")]); return true; }
  const raw = foundry.utils.deepClone(pick.region.getFlag(MODULE_ID, "boundary") ?? {});
  const patch = plan.shift ? { state: stitchedState(pick.b.state, dir) } : { stable: plan.stable };
  if (plan.shift && !patch.state) { await card(actor, "Stitch the Seam", [p(`It is already ${pick.b.state === "latent" ? "Latent" : "Breached"}: nothing further to do.`)]); return true; }
  const revert = { at: worldTime() + plan.seconds, to: plan.shift ? { state: pick.b.state } : { stable: pick.b.stable } };
  const write = async () => pick.region.setFlag(MODULE_ID, "boundary", { ...raw, ...patch, stitchRevert: revert });
  if (globalThis.game.user.isGM) await write();
  else await card(actor, "Stitch the Seam (GM)", [p(`Set ${esc(pick.region.name)}: ${esc(JSON.stringify(patch))} until world time ${revert.at}.`)], { gmOnly: true, buttons: [{ action: "applyStitch", label: "Apply", data: { regionUuid: pick.region.uuid, patch, revert } }] });
  await card(actor, "Stitch the Seam", [p(plan.shift ? `The boundary moves to <strong>${esc(patch.state)}</strong> for ${plan.seconds / 60} minutes.` : `It becomes <strong>${plan.stable ? "Stable" : "Unstable"}</strong> for 1 minute.`)]);
  return true;
}

/** World time: stitched boundaries revert; the Detached Shadow's minute ends. GM only. */
export async function onWorldTimeB7a() {
  if (!globalThis.game?.user?.isGM) return;
  const now = worldTime();
  for (const scene of globalThis.game.scenes ?? []) {
    for (const r of scene.regions ?? []) {
      const raw = r.getFlag(MODULE_ID, "boundary");
      if (raw?.stitchRevert && now >= Number(raw.stitchRevert.at)) {
        const { stitchRevert, ...rest } = raw;
        await r.setFlag(MODULE_ID, "boundary", { ...rest, ...stitchRevert.to });
        await r.unsetFlag(MODULE_ID, "boundary.stitchRevert").catch(() => null);
      }
    }
    const gone = (scene.tokens ?? []).filter((t) => t.getFlag(MODULE_ID, "shadowOf") && Number(t.getFlag(MODULE_ID, "shadowEnds")) <= now).map((t) => t.id);
    if (gone.length) await scene.deleteEmbeddedDocuments("Token", gone);
  }
}

async function passTheSeam(actor) {
  const pick = await chooseBoundary(actor, "Pass the Seam", 5);
  if (!pick) return false;
  const why = passSeamRefusal(pick.b.state);
  if (why) return warn(why);
  const item = own(actor, "Pass the Seam");
  if (!focusReady(item)) return warn("Pass the Seam: its Focus use is spent.");
  if (!await apSpend(actor, 2, "Pass the Seam")) return false;
  await spendFocus(item);
  const lead = own(actor, "Lead Through");
  const n = lead ? leadThroughCount(ranks(actor, "planes"), classBonusOf(actor)) : 0;
  const companions = n ? Array.from(globalThis.game.user.targets).map((t) => t.actor).filter((a) => a && a.id !== actor.id).slice(0, n) : [];
  const into = pick.b.kind === "dreamscape" ? "by <strong>Physical Entry</strong>: your body and equipment are really there" : "physically, into the corresponding Shadescape location";
  await card(actor, "Pass the Seam", [
    p(`${esc(actor.name)} crosses the Thin boundary <em>${esc(pick.region.name || "")}</em> as though it were Open, ${into}.${companions.length ? ` With: ${companions.map((c) => esc(c.name)).join(", ")} (Lead Through; same entry).` : ""}`),
    p("The boundary itself does not open. The GM moves the token(s) across (or the Region's own Teleport, where it has one).")
  ], { buttons: [{ action: "crossSeam", label: "Move across (GM)", data: { regionUuid: pick.region.uuid, actors: [actor.uuid, ...companions.map((c) => c.uuid)] } }] });
  return true;
}
async function crossSeam({ regionUuid, actors }) {
  if (!globalThis.game.user.isGM) return warn("Pass the Seam: the GM moves the tokens.");
  const region = await fromUuid(regionUuid);
  const tp = Array.from(region?.behaviors ?? []).find((b) => b.type === "teleportToken");
  const dest = tp?.system?.destination ? await fromUuid(tp.system.destination).catch(() => null) : null;
  if (!dest) return warn("Pass the Seam: this Region has no Teleport destination; move the tokens by hand.");
  const c = regionCentre(dest);
  const g = Number(dest.parent?.grid?.size ?? 100);
  for (const [i, uuid] of (actors ?? []).entries()) {
    const actor = await fromUuid(uuid);
    const t = tokenOf(actor)?.document;
    if (!t) continue;
    const data = { ...t.toObject(), x: c.x + (i % 3) * g - g, y: c.y + Math.floor(i / 3) * g - g / 2 };
    delete data._id;
    if (dest.parent?.id === t.parent?.id) await displaceToken(t, data.x, data.y);
    else { await dest.parent.createEmbeddedDocuments("Token", [data]); await t.delete(); }
  }
}

/* ================================================================== */
/* Shadebound: the Detached Shadow (Q8)                                 */
/* ================================================================== */

/**
 * A teleport, as Foundry 14 writes one: a displacement waypoint, which the
 * core's movement gate leaves to the Teleportation trait (the old `teleport`
 * option is deprecated; found live, 15 December).
 */
const displaceToken = (doc, x, y) => doc.update({ x, y }, { animate: false, movement: { [doc.id]: { method: "api", waypoints: [{ x, y, action: "displace" }] } } });
/** A Detached Shadow's token (TRG Prime registerNonCreatureTokens). */
export const isShadowToken = (doc) => Boolean(doc?.getFlag?.(MODULE_ID, "shadowOf"));
const shadowTokens = (actor) => Array.from(globalThis.canvas?.scene?.tokens ?? []).filter((t) => t.getFlag(MODULE_ID, "shadowOf") === actor.uuid);

async function shadowProjection(actor) {
  const item = own(actor, "Shadow Projection");
  const me = tokenOf(actor);
  if (!me) return warn("Shadow Projection: place your token first.");
  if (!focusReady(item)) return warn("Shadow Projection: its Focus use is spent.");
  if (!await apSpend(actor, 2, "Shadow Projection")) return false;
  await spendFocus(item);
  for (const t of shadowTokens(actor)) await t.delete();
  const base = me.document.toObject();
  delete base._id;
  const ends = worldTime() + SHADOW_SECONDS;
  const data = {
    ...base, name: `${actor.name}'s Shadow`, actorLink: false, alpha: 0.6, texture: { ...base.texture, tint: "#000000" },
    sight: { ...(base.sight ?? {}), enabled: true }, displayBars: 0, hidden: false,
    flags: { ...(base.flags ?? {}), [MODULE_ID]: { shadowOf: actor.uuid, shadowEnds: ends } }
  };
  const [made] = await canvas.scene.createEmbeddedDocuments("Token", [data]);
  const long = Boolean(own(actor, "Long Shadow"));
  await card(actor, "Shadow Projection", [
    p(`Your shadow detaches for 1 minute. Move it up to <strong>${shadowMove(actor.system?.combat?.movement?.land?.total ?? 25, false)} feet</strong> along connected surfaces now; afterwards, "Move your shadow" spends 1 AP for up to ${shadowMove(actor.system?.combat?.movement?.land?.total ?? 25, long)} feet.`),
    p(`It is not a creature: no HP, no attacks, no flanking, no line of effect. It returns beyond ${shadowRange(long)} feet, with no surface, or when the minute ends. Look through it by selecting its token.${own(actor, "Shadow Hand") ? " <strong>Shadow Hand:</strong> it may Interact with unattended objects of 1 Bulk or less, with your AP." : ""}`)
  ], { buttons: [{ action: "moveShadow", label: "Move your shadow (1 AP)", data: { actorUuid: actor.uuid } }, { action: "endShadow", label: "End it", data: { actorUuid: actor.uuid } }] });
  return Boolean(made);
}
async function moveShadow({ actorUuid }) {
  const actor = await fromUuid(actorUuid);
  if (!actor?.isOwner) return;
  if (!shadowTokens(actor).length) return warn("Your shadow is not detached.");
  if (!await apSpend(actor, 1, "Move your shadow")) return;
  await card(actor, "Detached Shadow", [p(`Move the shadow token up to ${shadowMove(actor.system?.combat?.movement?.land?.total ?? 25, Boolean(own(actor, "Long Shadow")))} feet (Concentrate).`)]);
}
async function endShadow({ actorUuid }) {
  const actor = await fromUuid(actorUuid);
  for (const t of shadowTokens(actor)) await t.delete();
}
/** A shadow token moved too far returns. GM only. */
export async function onTokenMovedB7a(doc, changes) {
  if (!globalThis.game?.user?.isGM || !("x" in changes || "y" in changes)) return;
  const ownerUuid = doc.getFlag?.(MODULE_ID, "shadowOf");
  const owners = ownerUuid ? [ownerUuid] : (doc.parent?.tokens ?? []).filter((t) => t.getFlag(MODULE_ID, "shadowOf") === doc.actor?.uuid).map(() => doc.actor?.uuid);
  for (const uuid of owners) {
    const actor = await fromUuid(uuid).catch(() => null);
    const me = tokenOf(actor);
    const range = shadowRange(Boolean(own(actor, "Long Shadow")));
    for (const s of shadowTokens(actor)) if (feetBetween(me, s.object ?? s) > range) { await s.delete(); await card(actor, "Detached Shadow", [p(`More than ${range} feet away: your shadow returns.`)]); }
  }
}
/** The shadow is not a creature: damage to it does nothing (TRG Prime registerDamageRoute). */
export const SHADOW_ROUTE = Object.freeze({
  claims: (actor, ctx) => {
    const t = ctx?.tokenUuid ? globalThis.fromUuidSync?.(ctx.tokenUuid) : null;
    return Boolean(t?.getFlag?.(MODULE_ID, "shadowOf"));
  },
  damage: async () => ({ newHP: null, case: "detached-shadow" }),
  heal: async () => 0,
  death: async () => ({ handled: true, line: "A Detached Shadow is not a creature." })
});

async function walkTheShadow(actor) {
  const s = shadowTokens(actor)[0];
  const me = tokenOf(actor);
  if (!s || !me) return warn("Walk the Shadow: your shadow is not detached.");
  if (feetBetween(me, s.object ?? s) > 60) return warn("Walk the Shadow: your Detached Shadow must be within 60 feet.");
  const item = own(actor, "Walk the Shadow");
  if (!focusReady(item)) return warn("Walk the Shadow: its Focus use is spent.");
  if (!await apSpend(actor, 2, "Walk the Shadow")) return false;
  await spendFocus(item);
  const g = Number(canvas.grid.size ?? 100);
  await displaceToken(me.document, s.x + g, s.y);
  await s.delete();
  await card(actor, "Walk the Shadow", [p("You collapse into your shadow and emerge beside it (move to the exact adjacent space if needed). No movement reactions; Shadow Projection ends.")]);
  return true;
}

/* ================================================================== */
/* Lay Healer                                                           */
/* ================================================================== */

async function senseInjury(actor) {
  const t = targetToken();
  const me = tokenOf(actor);
  if (!t?.actor) return warn("Sense Injury: target a studied creature within 60 feet.");
  if (feetBetween(me, t) > 60) return warn("Sense Injury: within 60 feet.");
  if (!await apSpend(actor, 1, "Sense Injury")) return false;
  const deep = Boolean(own(actor, "Deep Diagnosis"));
  const hp = t.actor.system?.resources?.hp ?? {};
  const conds = Array.from(t.actor.effects ?? []).filter((e) => !e.disabled && e.statuses?.size);
  const lines = [p(`<strong>${esc(t.name)}</strong>: ${Number(hp.value ?? 0)} HP${hp.max ? ` of ${hp.max}` : ""}.`)];
  lines.push(p(conds.length ? `Conditions: ${conds.map((e) => esc(deep ? e.name : e.name.replace(/\s+\d+$/, ""))).join(", ")}.` : "No conditions."));
  if (!deep) lines.push(p("<em>Curses and the like may need a counteract check (the GM's call).</em>"));
  else lines.push(p("<em>Deep Diagnosis: severities shown. Concentrating on the same creature for 1 minute gives the exact values.</em>"));
  await card(actor, "Sense Injury", lines, { ownersOnly: true });
  return true;
}

async function drawOutAffliction(actor) {
  const t = targetActor();
  if (!t) return warn("Draw Out Affliction: target the willing creature you touch.");
  const item = own(actor, "Draw Out Affliction");
  if (!focusReady(item)) return warn("Draw Out Affliction: its Focus use is spent.");
  // "One poison, disease, curse or Mental condition." The Mental conditions
  // are the core's (Graham's ruling, 15 December 2026: Confused, Controlled,
  // Dazed, Fixated, Fleeing, Frightened; core 3.721.56 carries the trait).
  // Any other condition (Bleeding, Weakened) is not offered.
  const afflictionLike = (e) => Boolean(e.flags?.[SYSTEM_ID]?.affliction) || /poison|disease|curse/i.test(e.name);
  const mental = (e) => Array.from(e.statuses ?? []).some((s) => h().conditionHasTrait?.(s, "mental"));
  const options = Array.from(t.effects ?? []).filter((e) => !e.disabled && (afflictionLike(e) || mental(e)))
    .map((e) => [e.id, e.name]);
  if (!options.length) return warn(`Draw Out Affliction: nothing on ${t.name} to draw out.`);
  const id = await h().chooseFromList("Draw Out Affliction", "The poison, disease, curse or Mental condition", options);
  const e = t.effects.get(id);
  if (!e) return false;
  if (!await apSpend(actor, 2, "Draw Out Affliction")) return false;
  await spendFocus(item);
  const dc = await askNumber("Draw Out Affliction", `${e.name}'s Level DC (the GM)`);
  const check = await h().rollCheck({ actor, type: "spellcraft", subject: "spellcraft", label: "Draw Out Affliction — Spellcraft", dc,
    modifiers: actor.system?.magic?.spellcraft?.checkModifiers ?? [{ label: "Spellcraft", value: Number(actor.system?.magic?.spellcraft?.total ?? 0), type: "untyped" }] });
  const d = bookDegreeB7(check?.outcome?.degree);
  const plan = DRAW_OUT[d] ?? {};
  const copy = e.toObject(); delete copy._id;
  const lines = [];
  if (plan.transfer || plan.exposed) { await actor.createEmbeddedDocuments("ActiveEffect", [copy]); lines.push(p(`${esc(e.name)} ${plan.exposed ? "also afflicts you" : "moves to you, at its current stage and remaining duration"}.`)); }
  if (plan.ends) { await e.delete(); lines.push(p(`${esc(e.name)} ends on ${esc(t.name)}${plan.transfer ? "" : " and does not transfer to you"}.`)); }
  if (plan.bonus) { await h().addPendingModifier?.(t, { value: 2, type: "circumstance", label: "Draw Out Affliction", scope: `${t.name}'s next save against ${e.name}`, oneShot: true }); lines.push(p(`+2 circumstance to ${esc(t.name)}'s next save against it.`)); }
  if (!lines.length) lines.push(p("Nothing happens."));
  await card(actor, "Draw Out Affliction", lines);
  return true;
}

/* ================================================================== */
/* Sleuth, Falseface, Counterwatcher, Eaveswalker, Entity, Mind          */
/* ================================================================== */

async function casework(actor) {
  const name = await askText("Casework", "Your Active Case (what are you investigating?)");
  if (!name) return false;
  await replaceEffect(actor, "dsCasework", effect("dsCasework", {
    name: `Active Case: ${name}`, img: "icons/svg/magnifying-glass.svg",
    description: `Active Case: ${name}. +2 circumstance (tick it) to Search and other Perception, Sense Motive, Track, Recall Knowledge and Investigation Lore checks that could genuinely advance it. Never supplies information that is not in the evidence.`,
    conditionals: [
      ...CASEWORK_ROWS.map(([s, scope]) => row("Casework", scope, 2, s.startsWith("specialist:") ? { checkTypes: ["skill"] } : { checkTypes: ["skill"], subjects: [s] })),
      row("Casework", "Recall Knowledge checks that could advance your Active Case", 2, { actions: ["recallKnowledge"] })
    ]
  }));
  await card(actor, "Casework", [p(`Active Case: <strong>${esc(name)}</strong>. Establishing another ends this one.`)]);
  return true;
}

async function gmQuestion(actor, title, skillKeys, table, ask = "The DC (the GM sets it)") {
  const item = own(actor, title);
  if (item?.system?.usesPerDay && !focusReady(item)) return warn(`${title}: its Focus use is spent; Refocus restores it.`);
  if (title === "Mind Palace" && !ownEffects(actor, "dsCasework").length) return warn("Mind Palace: you need an Active Case (Casework).");
  const skill = skillKeys.length > 1 ? await h().chooseFromList(title, "Skill", skillKeys.map((k) => [k, k.replace("specialist:", "")])) : skillKeys[0];
  if (!skill) return false;
  const dc = await askNumber(title, ask);
  if (item && item.system?.usesPerDay) await spendFocus(item);
  const check = await rollSkill(actor, skill, `${title}`, dc);
  const d = bookDegreeB7(check?.outcome?.degree);
  await card(actor, `${title} (GM)`, [p(`${esc(actor.name)}: ${d}. ${table[d] ?? ""}`)], { gmOnly: true });
  return true;
}

async function fallbackIdentity(actor, item) {
  const name = state(actor).fallback;
  if (!name) { const n = await askText("Fallback Identity", "Your fallback identity (chosen at daily preparation)"); if (!n) return false; await setState(actor, { fallback: n }); return true; }
  if (!focusReady(item)) return warn("Fallback Identity: its Focus use is spent; Refocus restores it.");
  await spendFocus(item);
  await card(actor, "Fallback Identity", [p(`Your cover is exposed, and you present <strong>${esc(name)}</strong>. The creature learns the first identity was false, but not your true identity, and does not recognise this one as another deception. Exposing it is resolved normally.`)]);
  return true;
}

async function reverseSurveillance(actor) {
  const t = targetActor();
  if (!t) return warn("Reverse Surveillance: target the observer your Check the Tail identified.");
  const subjects = [["perception", "Perception"], ["senseMotive", "Sense Motive"], ["stealth", "Stealth"]];
  await replaceEffect(actor, "dsReverseSurveillance", effect("dsReverseSurveillance", {
    name: `Reverse Surveillance (${t.name})`, description: `+2 circumstance to Perception, Sense Motive and Stealth to follow, observe or identify ${t.name} unnoticed; +2 on your first Recall Knowledge, Search or Sense Motive at its destination. Delete when it realises you have identified it.`,
    conditionals: subjects.map(([s, l]) => row("Reverse Surveillance", `${l} to follow, observe or identify ${t.name} unnoticed`, 2, { checkTypes: ["skill"], subjects: [s] }))
  }));
  await card(actor, "Reverse Surveillance", [p(`You let <strong>${esc(t.name)}</strong> keep watching while you study it.`)]);
  return true;
}

async function vanishingAscent(actor) {
  await h().armMove?.(actor, { maxFeet: 5, speedKey: "climb", provokes: true, note: "Vanishing Ascent: 5 feet with your Climb Speed" }, "Vanishing Ascent");
  await card(actor, "Vanishing Ascent", [p("Move up to 5 feet with your Climb Speed. If it carries you into cover, concealment or out of the creature's clear view, you stay Hidden without a new Hide check; otherwise you are Observed (the GM's call).")]);
  return true;
}

async function manifestedAspect(actor, item) {
  let pick = item.getFlag(MODULE_ID, "manifestation");
  if (!pick) {
    pick = await h().chooseFromList("Manifested Aspect", "Your manifestation (GM-approved)", Object.entries(MANIFESTATIONS));
    if (!pick) return false;
    await item.setFlag(MODULE_ID, "manifestation", pick);
    return true;
  }
  if (!focusReady(item)) return warn("Manifested Aspect: its Focus use is spent.");
  if (!await apSpend(actor, 2, "Manifested Aspect")) return false;
  await spendFocus(item);
  const changes = pick === "motion" ? [{ key: "system.combat.movement.land.base", type: "add", mode: 2, value: "10", priority: 20 }] : [];
  await replaceEffect(actor, `dsManifested:${pick}`, effect(`dsManifested:${pick}`, { name: `Manifested Aspect (${MANIFESTATIONS[pick].split(":")[0]})`, seconds: 60, description: `For 1 minute: ${MANIFESTATIONS[pick]}.`, changes }));
  if (pick === "form") {
    const [w] = await actor.createEmbeddedDocuments("Item", [{ name: "Predatory Form", type: "weapon", img: "icons/svg/claw.svg",
      system: { damage: "1d6", damageType: "slashing", traits: "Magical, Unarmed", natural: true, equipped: true, attackMode: "melee", group: "natural" },
      flags: { [MODULE_ID]: { manifestedUntil: worldTime() + 60 } } }]);
    if (w) await card(actor, "Manifested Aspect", [p("Predatory Form: a 1d6 Magical natural attack for 1 minute (set its damage type to the entity's; delete the weapon when the minute ends).")]);
  }
  await card(actor, "Manifested Aspect", [p(`The entity partially manifests for 1 minute: ${esc(MANIFESTATIONS[pick])}.${pick === "eyes" || pick === "flesh" ? " Note it on your senses or resistances for the minute." : ""}`)]);
  return true;
}

async function memorySlipTouch(actor, item) {
  const t = targetActor();
  if (!t) return warn("Memory-Slip Touch: target a creature within reach.");
  if (!focusReady(item)) return warn("Memory-Slip Touch: its Focus use is spent.");
  if (!await apSpend(actor, 1, "Memory-Slip Touch")) return false;
  await spendFocus(item);
  const ability = String(actor.system?.magic?.castingAbility ?? "charisma");
  const dc = 10 + Number(actor.system?.attributes?.[ability]?.total ?? 0);
  const save = await h().rollCheck({ actor: t, type: "save", subject: "will", label: "Memory-Slip Touch — Will Save", dc,
    modifiers: t.system?.combat?.saves?.will?.checkModifiers ?? [{ label: "Will", value: Number(t.system?.combat?.saves?.will?.total ?? 0), type: "untyped" }] });
  const d = bookDegreeB7(save?.outcome?.degree);
  if (d === "partial") await h().createEffectsOn(t, [effect("dsMemorySlip", { name: "Memory-Slip (uncertain)", seconds: 12,
    description: `−2 circumstance to Perception and Sense Motive to locate, recognise or remember ${actor.name}'s actions, until the end of its next turn.`,
    conditionals: [row("Memory-Slip", `Perception and Sense Motive about ${actor.name}`, -2, { checkTypes: ["skill"], subjects: ["perception", "senseMotive"], targetUuids: [actor.uuid] }, { auto: true })] })]);
  await card(actor, "Memory-Slip Touch", [
    p(`If ${esc(t.name)} was unwilling, an unarmed touch against its DB comes first (no damage). Will DC ${dc} (10 + your ${ability}).`),
    p(`<strong>${esc(t.name)}</strong>: ${MEMORY_SLIP[d] ?? ""}`),
    p("<em>It changes only memory of your presence; evidence remains. Refused on a creature you damaged in the last minute.</em>")
  ]);
  return true;
}

async function thresholdReadiness(actor) {
  await replaceEffect(actor, "dsThresholdReadiness", effect("dsThresholdReadiness", {
    name: "Threshold Readiness", seconds: 60, description: "+10 circumstance to Initiative for 1 minute after crossing a threshold; +2 DB until your first turn if combat begins at once.",
    conditionals: [row("Threshold Readiness", "Initiative within a minute of crossing", 10, { checkTypes: ["initiative"] }, { auto: true })],
    changes: globalThis.game?.combat?.started ? [] : [{ key: "system.combat.defence.circumstance", type: "add", mode: 2, value: "2", priority: 20 }]
  }));
  await card(actor, "Threshold Readiness", [p("+10 circumstance to Initiative for 1 minute; +2 DB until your first turn if combat begins at once (delete the effect after that turn).")]);
  return true;
}

/* ================================================================== */
/* Daily preparation: Dabbler, Mentalist, Dream Vigil, Fallback         */
/* ================================================================== */

/**
 * The archetypes that ask for something (1.0.2; Graham, 28 December 2026: the
 * Mentalist "is not allowing the character to pick a class skill or spells").
 * The class skill is the core's chooser, by the grant registered under the
 * feat's name. The cantrips are the core's archetype casting (TRG Prime
 * 3.721.109), as the Priest's: prepared on the Magic tab, cast with Spellcraft.
 */
export const CHOICE_ARCHETYPES = Object.freeze({
  "Dabbler": { flag: "dsDabblerSkill", cantrips: true },
  "Mentalist": { flag: "dsMentalistSkill", cantrips: true },
  "Misdirector": { flag: "dsMisdirectorSkill" },
  "Pathfinder": { flag: "dsPathfinderSkill" },
  "Shadow Ethereal": { flag: "dsShadowEtherealSkill" }
});
async function useArchetypeChoices(actor, item) {
  const spec = CHOICE_ARCHETYPES[item?.name];
  if (!spec) return false;
  await h().useClassSkillGrant(actor, item);
  if (spec.cantrips) await h().runArchetypeCasting(actor, item);
  return true;
}
/** createItem: asked when the feat is taken, on the client that took it. */
export async function onArchetypeTakenB7a(item, options, userId) {
  const actor = item?.parent;
  if (globalThis.game?.user?.id !== userId || actor?.documentName !== "Actor" || actor.type !== "character") return false;
  if (item.type !== "feat" || !Object.hasOwn(CHOICE_ARCHETYPES, item.name)) return false;
  return useArchetypeChoices(actor, item);
}

/**
 * PURE: the update that turns a cantrip prepared before 1.0.2 into the core's
 * own kind, or null. Those were marked innate with the ability "spellcraft",
 * which is none, so they were cast on ability + level.
 */
export function dailyCantripRepair(spell, feats = []) {
  const label = spell?.flags?.[MODULE_ID]?.dailyCantrip;
  if (spell?.type !== "spell" || !CHOICE_ARCHETYPES[label]?.cantrips) return null;
  const feat = Array.from(feats).find((i) => i.type === "feat" && i.name === label);
  if (!feat) return null;
  return {
    _id: spell.id, "system.innate": false, "system.prepared": true,
    [`flags.${MODULE_ID}.dailyCantrip`]: "", [`flags.${SYSTEM_ID}.castingAbilityOverride`]: "",
    [`flags.${SYSTEM_ID}.archetypeCantrip`]: { source: label.toLowerCase(), kind: "daily" },
    [`flags.${SYSTEM_ID}.grantedBy`]: { sourceId: feat.id, sourceName: feat.name, requested: spell.name }
  };
}
/** At ready, the acting Gamesmaster brings the older ones into step once. */
export async function repairDailyCantripsB7a() {
  const gm = globalThis.game?.users?.activeGM;
  if (!gm || gm.id !== globalThis.game.user?.id) return;
  for (const actor of globalThis.game.actors ?? []) {
    const items = Array.from(actor.items);
    const updates = items.map((i) => dailyCantripRepair(i, items)).filter(Boolean);
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  }
}

export async function onDailyPreparationB7a({ actor } = {}) {
  if (!actor || !actsForB7(actor)) return;
  // The cantrips are on the core's own daily preparation card, changed on the Magic tab. Dabbler's class skill is chosen again.
  const dabbler = Array.from(actor.items).find((i) => i.type === "feat" && i.name === "Dabbler");
  if (dabbler) await h().useClassSkillGrant(actor, dabbler);
  // Dream Vigil lasts until the warden's next daily preparation.
  for (const uuid of state(actor).vigil ?? []) {
    const t = await fromUuid(uuid).catch(() => null);
    if (t) for (const e of ownEffects(t, VIGIL).filter((x) => x.getFlag(MODULE_ID, "warden") === actor.uuid)) await e.delete().catch(() => null);
  }
  if (state(actor).vigil?.length) await setState(actor, { vigil: [] });
  if (own(actor, "Fallback Identity")) {
    const n = await askText("Fallback Identity", "Choose your fallback identity for today", state(actor).fallback ?? "");
    if (n) await setState(actor, { fallback: n });
  }
}

/* ================================================================== */
/* Abilities that change with the feats: Eaveswalker's climb, Darkvision */
/* ================================================================== */

/**
 * One sync at a time per actor: several feats created together each fire
 * the item hook, and two syncs running at once would each grant the climb
 * and the sight (found live, 15 December 2026).
 */
const syncChains = new Map();
export function syncB7a(actor) {
  if (!actor?.isOwner) return Promise.resolve();
  const key = actor.uuid;
  const next = (syncChains.get(key) ?? Promise.resolve()).then(() => syncB7aNow(actor)).catch((err) => console.error(`${MODULE_ID} | Block 7a sync`, err));
  syncChains.set(key, next);
  next.finally(() => { if (syncChains.get(key) === next) syncChains.delete(key); });
  return next;
}
async function syncB7aNow(actor) {
  if (!actor?.isOwner) return;
  const land = Number(actor.system?.combat?.movement?.land?.base ?? 0);
  const climbKey = "dsEaveswalkerClimb";
  const climbs = ownEffects(actor, climbKey);
  if (climbs.length > 1) await actor.deleteEmbeddedDocuments("ActiveEffect", climbs.slice(1).map((e) => e.id));
  if (own(actor, "Eaveswalker")) {
    const feet = eaveswalkerClimb(land, Boolean(own(actor, "Rooftop Runner")));
    const current = ownEffects(actor, climbKey)[0]?.changes?.[0]?.value;
    if (String(current) !== String(feet)) await replaceEffect(actor, climbKey, effect(climbKey, {
      name: `Eaveswalker: Climb Speed ${feet} feet`, description: own(actor, "Rooftop Runner") ? "Rooftop Runner: your Climb Speed equals your land Speed." : "Eaveswalker: a Climb Speed of half your land Speed.",
      changes: [{ key: "system.combat.movement.climb.base", type: "upgrade", mode: 4, value: String(feet), priority: 20 }]
    }));
  } else if (ownEffects(actor, climbKey).length) await replaceEffect(actor, climbKey, null);
  // Shadebound: Darkvision, or Perfect Darkvision if Darkvision is already yours.
  const sb = own(actor, "Shadebound");
  let granted = Array.from(actor.items).filter((i) => i.getFlag(MODULE_ID, "shadeboundSight"));
  if (granted.length > 1) {
    await actor.deleteEmbeddedDocuments("Item", granted.slice(1).map((i) => i.id));
    granted = granted.slice(0, 1);
  }
  if (sb && !granted.length) {
    const has = Array.from(actor.items).some((i) => i.type === "ability" && i.name === "Darkvision");
    const want = has ? "Perfect Darkvision" : "Darkvision";
    const pack = globalThis.game.packs.get("trg-prime.abilities");
    const entry = (await pack?.getIndex())?.find((e) => e.name === want);
    if (entry) {
      const data = (await pack.getDocument(entry._id)).toObject();
      delete data._id;
      data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { shadeboundSight: true } };
      await actor.createEmbeddedDocuments("Item", [data]);
    }
  } else if (!sb && granted.length) await actor.deleteEmbeddedDocuments("Item", granted.map((i) => i.id));
}
export async function onItemChangedB7a(item, options, userId) {
  const actor = item?.parent;
  if (!actor || actor.documentName !== "Actor" || globalThis.game?.user?.id !== userId) return;
  if (!["Eaveswalker", "Rooftop Runner", "Shadebound"].includes(item.name)) return;
  await syncB7a(actor);
}
/** Entity's temporary HP: what is left goes when the hour (or the effect) ends. */
export async function onEffectDeletedB7a(effectDoc) {
  const actor = effectDoc?.parent;
  if (!actor || actor.documentName !== "Actor" || effectDoc.getFlag?.(MODULE_ID, SOURCE_FLAG) !== "dsEntityTempHP" || !actsForB7(actor)) return;
  const granted = Number(effectDoc.getFlag(MODULE_ID, "tempGranted") ?? 0);
  const temp = Number(actor.system?.resources?.hp?.temp ?? 0);
  if (granted > 0 && temp > 0) await actor.update({ "system.resources.hp.temp": Math.max(0, temp - granted) });
}

/* ================================================================== */
/* Card buttons                                                         */
/* ================================================================== */

const BUTTONS = {
  freeTest: async ({ actorUuid, label, ignoreLock }) => (await dream()).freeTestTheDream(await fromUuid(actorUuid), { label, value: LUCID_BONUS, ignoreLock: Boolean(ignoreLock) }),
  followVigil, moveShadow, endShadow, crossSeam,
  grantAuthority: (data) => setAuthority(data, true),
  revokeAuthority: (data) => setAuthority(data, false),
  applyStitch: async ({ regionUuid, patch, revert }) => {
    if (!globalThis.game.user.isGM) return;
    const r = await fromUuid(regionUuid);
    const raw = foundry.utils.deepClone(r?.getFlag(MODULE_ID, "boundary") ?? {});
    await r?.setFlag(MODULE_ID, "boundary", { ...raw, ...patch, stitchRevert: revert });
  }
};
export function bindCardButtonsB7a(message, html) {
  if (!message?.getFlag?.(MODULE_ID, "b7a")) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  for (const b of root?.querySelectorAll?.("[data-ds7a]") ?? []) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const run = BUTTONS[b.dataset.ds7a];
      if (!run) return;
      try { await run(JSON.parse(b.dataset.ds7aData || "{}")); } catch (err) { console.warn("Dreams & Shadows | Block 7a button", err); }
    });
  }
}

/* ================================================================== */
/* Use buttons                                                          */
/* ================================================================== */

const use = (hint, fn) => ({ hint, use: fn });
export const B7A_AUTOMATIONS = Object.freeze({
  "dabbler": use("Choose today's class skill, and prepare today's cantrip from any tradition.", (a, i) => useArchetypeChoices(a, i)),
  "mentalist": use("Choose your class skill, and prepare today's two ethereal cantrips.", (a, i) => useArchetypeChoices(a, i)),
  "misdirector": use("Choose your class skill: Acrobatics or Deception.", (a, i) => useArchetypeChoices(a, i)),
  "pathfinder": use("Choose your class skill: Culture, Linguistics, Perception, Survival or Thievery.", (a, i) => useArchetypeChoices(a, i)),
  "shadow ethereal": use("Choose your class skill: Occultism or Stealth.", (a, i) => useArchetypeChoices(a, i)),
  "dreamwalk": use("10 minutes: enter a touched, willing sleeper's dream, Lucid (Projected Entry).", (a) => dreamwalk(a)),
  "dream vigil": use("10 minutes: ward the targeted willing creature(s) until your next daily preparation.", (a) => dreamVigil(a)),
  "threshold sense": use("Sense the direction of active supernatural boundaries on this scene.", (a) => thresholdSense(a)),
  "pass the seam": use("2 AP, Focus: cross an adjacent Thin boundary as though it were Open.", (a) => passTheSeam(a)),
  "shadow projection": use("2 AP, Focus: detach your shadow for 1 minute (a token you control).", (a) => shadowProjection(a)),
  "casework": use("10 minutes: name your Active Case (+2 tick rows while investigating it).", (a) => casework(a)),
  "sense injury": use("1 AP: the targeted studied creature's HP and conditions, whispered to you.", (a) => senseInjury(a)),
  "borrowed authority": use("Ask the Anchor of your Personal Dreamscape for Dream Authority.", (a) => borrowedAuthority(a)),
  "dreamscape cartographer": use("10 minutes: map the Dreamscape you are in (+2 tick rows there).", (a) => dreamscapeCartographer(a)),
  "lucid guide": use("1 AP: the targeted dreamer Tests the Dream at once, +2, 0 AP.", (a) => lucidGuide(a)),
  "read the anchor": use("1 minute: Dream Lore or Occultism; the GM answers.", (a) => readTheAnchor(a)),
  "read the seam": use("1 AP: a boundary's state, stability and direction.", (a) => readTheSeam(a)),
  "stitch the seam": use("1 minute: reinforce or loosen an adjacent boundary.", (a) => stitchTheSeam(a)),
  "threshold readiness": use("After crossing a threshold: +10 Initiative for 1 minute.", (a) => thresholdReadiness(a)),
  "walk the shadow": use("2 AP, Focus: step out beside your Detached Shadow.", (a) => walkTheShadow(a)),
  "manifested aspect": use("Choose your manifestation; then 2 AP, Focus: it manifests for 1 minute.", (a, i) => manifestedAspect(a, i)),
  "draw out affliction": use("2 AP, Focus: draw an affliction out of a willing creature you touch.", (a) => drawOutAffliction(a)),
  "mind palace": use("1 minute, Focus: reconstruct your Active Case's evidence (the GM answers).", (a) => gmQuestion(a, "Mind Palace", ["specialist:Investigation Lore"], MIND_PALACE)),
  "psychometric reading": use("1 minute, Focus: read an object's psychic impression (the GM answers).", (a) => gmQuestion(a, "Psychometric Reading", ["specialist:Investigation Lore", "occultism"], PSYCHOMETRY)),
  "fallback identity": use("Name your fallback identity; reaction, Focus: present it when exposed.", (a, i) => fallbackIdentity(a, i)),
  "reverse surveillance": use("Study the targeted observer while it keeps watching (+2 tick rows).", (a) => reverseSurveillance(a)),
  "vanishing ascent": use("Reaction: a 5-foot climb to stay Hidden.", (a) => vanishingAscent(a)),
  "memory-slip touch": use("1 AP, Focus: blur the targeted creature's memory of you.", (a, i) => memorySlipTouch(a, i))
});
