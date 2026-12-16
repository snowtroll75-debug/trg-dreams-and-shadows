/**
 * Dreams & Shadows — Block 11 (0.15.0): Chapter 9's magical items, the Foundry side.
 * The tables are in block11.mjs.
 *
 *   useB11                  the use buttons on wondrous and specific items (registerItemAutomation):
 *                           a timed offer (Q2), a card (Q3), a designation, the Crown's Shape the Dream
 *   strikeRiderB11          before a Strike's roll: Shadow Reckoning, False Edge, Huntsman's Moon
 *   secondaryOfferB11       after a hit: Dreamseam, Hollow Resonance, Severing the Echo, Stilling Note,
 *                           Fractured Tell, Vesper's Thorn
 *   ECHO_SUNDER             after a Critical Injury's roll
 *   B11_CHECK_REACTIONS     Bastion of the Waking Self (Graham's Q4) and the Brooch
 *   onActionResolvedB11     a Feint arms False Edge; a Parry arms Lucid Guard
 *   the Dreamscape engine   reads the exports at the end (Anchorstitch, the Bracelet, the Potion,
 *                           the Petal, the Archivist's Last Word, the Crown, Echo Dampening)
 *
 * Every frequency is the core's world-time clock (3.721.64; Graham's Q1), kept on the item that carries
 * the rune or the ability, as the core keeps its own runes'.
 */
import {
  MODULE_ID, B11_FLAG, USES_B11, ANCHORSTITCH, BRACELET, SECOND_BREATH, PETAL, BROOCH, ARCHIVIST,
  ECHO_DAMPENING_IGNORES, backlashAfter, bastionApplies, broochApplies, betterDegree, freshThisRound
} from "./block11.mjs";
import { stateOf, shapeTheDreamFor } from "./dreamscape-workflow.mjs";
import { disturbancesAround } from "./shadows-workflow.mjs";
import { interferenceFor } from "./shadows.mjs";

const SYSTEM_ID = "trg-prime";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const worldTime = () => Number(globalThis.game?.time?.worldTime ?? 0);
function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const itemsOf = (actor) => Array.from(actor?.items ?? []);
const named = (actor, name) => itemsOf(actor).find((i) => i.name === name) ?? null;
/** Equipped, and invested where the item is Invested (the core's own reading of "invested and worn or held"). */
const inUse = (item) => Boolean(item?.system?.equipped) && (Boolean(item?.system?.invested) || !/\binvested\b/i.test(String(item?.system?.traits ?? "")));
const state = (actor) => actor?.getFlag?.(MODULE_ID, B11_FLAG) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B11_FLAG, { ...state(actor), ...patch });
const combat = () => globalThis.game?.combat ?? null;
const roundKey = () => (combat()?.started ? `${combat().id}:${combat().round}` : "");
const turnKey = () => (combat()?.started ? `${combat().id}:${combat().round}:${combat().turn}` : "");

async function card(actor, title, lines) {
  if (!lines.length) return null;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-card"><h3 style="margin:0 0 4px">${esc(title)}</h3>${lines.join("")}</div>`
  });
}
async function confirm(title, html) {
  return foundry.applications.api.DialogV2.confirm({ window: { title }, content: html, rejectClose: false }).catch(() => false);
}
/** The rune with this key on this item, if it counts now (the core's reading: equipped, usage allowed). */
async function runeOn(item, key, actor) {
  if (!item) return null;
  const runes = await h().activeRunesOn(item, itemsOf(actor));
  return (runes ?? []).find((r) => r.key === key) ?? null;
}
/** The first of the actor's items carrying an active rune with this key. */
async function runeAnywhere(actor, key) {
  for (const item of itemsOf(actor)) {
    if (!["armour", "shield", "weapon"].includes(item.type)) continue;
    const r = await runeOn(item, key, actor);
    if (r) return { item, rune: r };
  }
  return null;
}
/** Is this frequency ready on this item, and spend it (the core's world clock; 3.721.64 knows 1/hour). */
async function ready(item, key, frequency) {
  return h().runeFrequencyAllows(await h().runeMarkersOf(item), key, frequency, worldTime());
}
async function spend(item, key, frequency) {
  const updates = await h().runeUseUpdates(await h().runeMarkersOf(item), key, frequency, worldTime());
  for (const [flag, value] of Object.entries(updates ?? {})) await item.setFlag(SYSTEM_ID, flag, value);
}
const levelDC = (level) => Number(h().levelDC(Number(level) || 0));
const dreamState = (actor) => stateOf(actor);

/* ------------------------------------------------------------------ */
/* The use buttons (Q2, Q3)                                              */
/* ------------------------------------------------------------------ */

/** The single targeted token, or null with a warning. */
function oneTarget(label) {
  const targets = Array.from(game.user?.targets ?? []);
  if (targets.length !== 1) { ui.notifications.warn(`${label}: target the one creature first.`); return null; }
  return targets[0];
}

/**
 * One use. Returns false when it did not run (the core then leaves the frequency unspent).
 * @param {string} key a USES_B11 key
 */
export async function useB11(key, actor, item) {
  const u = USES_B11[key];
  if (!u || !actor) return false;
  const lines = [p(esc(u.card))];
  if (u.shape) {
    // The Crown: Shape the Dream, Fundamental, on a Dream Law, without Dream Authority (AP paid by the core).
    const ran = await shapeTheDreamFor(actor, { label: item.name, fundamentalLaw: true, cap: "1 minute" });
    return ran !== false;
  }
  if (u.designate) {
    const token = oneTarget(`${item.name} — ${u.label}`);
    if (!token) return false;
    const mark = { uuid: token.actor?.uuid ?? "", name: token.name, itemId: item.id, until: worldTime() + Number(u.seconds || 0), round: "" };
    await setState(actor, { [u.designate]: mark });
    lines.push(p(`<strong>${esc(token.name)}</strong> is designated.`));
  }
  if (u.seconds) {
    const now = worldTime();
    await actor.createEmbeddedDocuments("ActiveEffect", [{
      name: `${item.name} — ${u.label}`, img: item.img || "icons/svg/aura.svg", origin: item.uuid, changes: [],
      flags: {
        [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: now + Number(u.seconds), ...(u.conditionals?.length ? { conditionals: structuredClone(u.conditionals) } : {}) },
        [MODULE_ID]: { [B11_FLAG]: { key } }
      }
    }]);
    const span = u.seconds >= 3600 ? `${Math.round(u.seconds / 3600)} hour${u.seconds >= 7200 ? "s" : ""}` : u.seconds >= 60 ? `${Math.round(u.seconds / 60)} minute${u.seconds >= 120 ? "s" : ""}` : "this round and the next";
    lines.push(p(`<em>On your sheet for ${span}${u.conditionals?.length ? ": the bonus is offered on the check" : ""}.</em>`));
  }
  await card(actor, `${item.name} — ${u.label}`, lines);
  return true;
}

/* ------------------------------------------------------------------ */
/* Before a Strike's roll (core registerStrikeRider)                     */
/* ------------------------------------------------------------------ */

/** Who was Hidden from whom as the Strike was rolled (Vesper's Thorn reads it after the hit). */
const hiddenAtStrike = new Map();

export async function strikeRiderB11(ctx = {}) {
  const a = ctx.attacker, t = ctx.target, w = ctx.weapon;
  if (!a || !t || !w) return null;
  hiddenAtStrike.set(`${a.uuid}|${t.uuid}`, Boolean(ctx.hidden));
  const out = [];
  // SHADOW RECKONING: "before rolling a Strike against a creature casting a discernible shadow … ignores 5 points of armour DR".
  if (ctx.melee && await runeOn(w, "dsShadowReckoning", a) && await ready(w, "dsShadowReckoning", "1/minute")
    && await confirm("Shadow Reckoning", `<p>${esc(t.name)} casts a discernible shadow? This Strike ignores <strong>5 points</strong> of its armour DR (natural armour included), beside the weapon's AR. 1/minute.</p>`)) {
    out.push({ label: "Shadow Reckoning", ignoreDR: 5, line: "Shadow Reckoning: 5 points of armour DR ignored on this Strike.", spend: async () => spend(w, "dsShadowReckoning", "1/minute") });
  }
  // FALSE EDGE: the next Strike with this weapon against the Feinted creature before the end of your turn, +2 base damage, spent hit or miss.
  const fe = state(a).falseEdge;
  if (fe && fe.weaponId === w.id && fe.targetUuid === t.uuid && fe.turnKey === turnKey()) {
    out.push({ label: "False Edge", baseDamage: 2, line: "False Edge: +2 base damage after the Feint (spent on this Strike).", spend: async () => setState(a, { falseEdge: null }) });
  }
  // HUNTSMAN'S MOON: for 10 minutes, the first successful Strike each round against the marked creature, +2 base damage.
  const hm = state(a).huntsmansMoon;
  if (hm && hm.itemId === w.id && hm.uuid === t.uuid && Number(hm.until) > worldTime() && (!combat()?.started || freshThisRound(hm.round, roundKey()))) {
    out.push({ label: "Huntsman's Moon", baseDamage: 2, spend: async (r) => { if (r?.hits && roundKey()) await setState(a, { huntsmansMoon: { ...hm, round: roundKey() } }); } });
  }
  return out.length ? out : null;
}

/* ------------------------------------------------------------------ */
/* After a hit (core registerStrikeSecondaryOffer)                        */
/* ------------------------------------------------------------------ */

/** A creature in the Dreamscape that is not a dreamer, an intruder or a projection: the Dream Echo the book means is the table's call. */
const isNative = (actor) => !dreamState(actor);

export async function secondaryOfferB11(ctx = {}) {
  const a = ctx.attacker, t = ctx.target, w = ctx.weapon;
  if (!a || !t || !w || !a.isOwner) return null;
  const packets = [];
  const lines = [];
  const lucid = Boolean(dreamState(a)?.lucid);

  // DREAMSEAM: the first successful Strike each round against a Dream Echo while Lucid, +1d6 mental.
  if (ctx.melee && lucid && isNative(t) && await runeOn(w, "dsDreamseam", a) && freshThisRound(state(a).dreamseamRound, roundKey() || `t${worldTime()}`)
    && await confirm("Dreamseam", `<p>Is ${esc(t.name)} a <strong>Dream Echo</strong>? Your first hit each round on one deals +1d6 mental (secondary; no separate Critical Injury).</p>`)) {
    packets.push({ dice: "1d6", type: "mental", label: "Dreamseam" });
    if (roundKey()) await setState(a, { dreamseamRound: roundKey() });
  }
  // VESPER'S THORN: Hidden from the target immediately before the attack, +2d6 mental, 1/minute.
  const hidden = hiddenAtStrike.get(`${a.uuid}|${t.uuid}`);
  hiddenAtStrike.delete(`${a.uuid}|${t.uuid}`);
  if (w.name === "Vesper's Thorn" && inUse(w) && hidden && await ready(w, "dsVespersThorn", "1/minute")
    && await confirm("Vesper's Thorn", `<p>You were Hidden from ${esc(t.name)} before the attack: +2d6 mental (secondary; no separate Critical Injury). 1/minute. The attack reveals you normally.</p>`)) {
    packets.push({ dice: "2d6", type: "mental", label: "Vesper's Thorn" });
    await spend(w, "dsVespersThorn", "1/minute");
  }
  // HOLLOW RESONANCE: 2d6 mental, basic Will against the rune's Level DC, 1/minute.
  const hollow = ctx.melee ? await runeOn(w, "dsHollowResonance", a) : null;
  if (hollow && await ready(w, "dsHollowResonance", "1/minute")
    && await confirm("Hollow Resonance", `<p>Ring ${esc(t.name)} with Hollow Resonance? 2d6 mental, basic Will (DC ${levelDC(8)}). 1/minute.</p>`)) {
    await spend(w, "dsHollowResonance", "1/minute");
    // A basic Will save, read by the core's own ladder; "this damage does not cause a separate Critical Injury",
    // so the save's critical is not rolled (found in the live drive: the core's basicSaveHit rolls one).
    const save = await h().rollCheck({ actor: t, type: "save", subject: "will", label: "Hollow Resonance — Will Save (basic)", dc: levelDC(8) });
    const { basicSavingThrow } = await import("/systems/trg-prime/module/dice/resolution.mjs");
    const bs = basicSavingThrow(String(save?.outcome?.degree?.key ?? "failure"), save?.outcome?.margin ?? null);
    const rolled = (await new Roll("2d6").evaluate()).total;
    const dealt = Math.floor(rolled * bs.damageMultiplier);
    if (dealt > 0) await h().applyTypedDamage(t, { amount: dealt, type: "mental", sourceName: `${w.name} (Hollow Resonance)` });
    lines.push(p(`<strong>Hollow Resonance:</strong> ${esc(t.name)} ${esc(save?.outcome?.degree?.label ?? "")} — ${dealt} mental (2d6 = ${rolled}${bs.damageMultiplier !== 1 ? ` × ${bs.damageMultiplier}` : ""}). No separate Critical Injury.`));
  }
  // SEVERING THE ECHO: a Dream Echo struck while Lucid makes a Will save; Failure +4d10 mental and no HP regained.
  if (ctx.melee && lucid && isNative(t) && await runeOn(w, "dsSeveringTheEcho", a) && await ready(w, "dsSeveringTheEcho", "1/minute")
    && await confirm("Severing the Echo", `<p>Is ${esc(t.name)} a <strong>Dream Echo</strong>? Its Will save (DC ${levelDC(17)}): Failure, +4d10 mental and no HP regained until your next turn; Fumble, none for 1 minute. 1/minute.</p>`)) {
    await spend(w, "dsSeveringTheEcho", "1/minute");
    const save = await h().rollCheck({ actor: t, type: "save", subject: "will", label: "Severing the Echo — Will Save", dc: levelDC(17) });
    const d = String(save?.outcome?.degree?.key ?? "");
    if (["failure", "fumble", "blunder"].includes(d)) {
      packets.push({ dice: "4d10", type: "mental", label: "Severing the Echo" });
      const seconds = ["fumble", "blunder"].includes(d) ? 60 : 6;
      await h().createEffectsOn(t, [{ name: "Severing the Echo: cannot regain HP", img: "icons/svg/downgrade.svg", changes: [],
        flags: { [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: worldTime() + seconds } }, description: "Cannot regain HP (Severing the Echo). It does not sever an Anchor or destroy an Echo that would reform." }]);
      lines.push(p(`<strong>Severing the Echo:</strong> ${esc(t.name)} cannot regain HP ${seconds === 60 ? "for 1 minute" : "until the start of your next turn"}.`));
    } else lines.push(p("<strong>Severing the Echo:</strong> no additional effect."));
  }
  // STILLING NOTE: damage dealt; Fortitude against the rune's Level DC; Failure or worse, no Auditory actions until your next turn. 1/hour.
  if (Number(ctx.damageTaken) > 0 && ctx.melee && await runeOn(w, "dsStillingNote", a) && await ready(w, "dsStillingNote", "1/hour")
    && await confirm("Stilling Note", `<p>Still ${esc(t.name)}'s voice? Its Fortitude save (DC ${levelDC(6)}); on a Failure or worse it cannot use Auditory actions until the start of your next turn. 1/hour.</p>`)) {
    await spend(w, "dsStillingNote", "1/hour");
    const save = await h().rollCheck({ actor: t, type: "save", subject: "fortitude", label: "Stilling Note — Fortitude Save", dc: levelDC(6) });
    if (["failure", "fumble", "blunder"].includes(String(save?.outcome?.degree?.key ?? ""))) {
      await h().createEffectsOn(t, [{ name: "Stilling Note: no Auditory actions", img: "icons/svg/silenced.svg", changes: [],
        flags: { [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: worldTime() + 6 } }, description: "Cannot use actions with the Auditory trait until the start of the striker's next turn. Other creatures, ambient sound and the weapon are not silenced." }]);
      lines.push(p(`<strong>Stilling Note:</strong> ${esc(t.name)} cannot use Auditory actions until the start of your next turn.`));
    } else lines.push(p("<strong>Stilling Note:</strong> the save holds."));
  }
  // FRACTURED TELL: a melee hit on a creature that disbelieved one of your illusions in the last minute; −2 on its next Sense Motive against your Feint.
  if (ctx.melee && await runeOn(w, "dsFracturedTell", a) && await ready(w, "dsFracturedTell", "1/minute")
    && await confirm("Fractured Tell", `<p>Has ${esc(t.name)} successfully disbelieved one of your illusions in the last minute? Its next Sense Motive against your Feint before the end of your next turn takes −2 circumstance. 1/minute.</p>`)) {
    await spend(w, "dsFracturedTell", "1/minute");
    await h().createEffectsOn(t, [{ name: "Fractured Tell", img: "icons/svg/daze.svg", changes: [],
      flags: { [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: worldTime() + 12,
        conditionals: [{ kind: "modifier", value: -2, type: "circumstance", label: "Fractured Tell", scope: `Sense Motive against ${a.name}'s Feint, before the end of their next turn`, auto: false, oneShot: true, when: { checkTypes: ["skill"], subjects: ["senseMotive"] } }] } } }]);
    lines.push(p(`<strong>Fractured Tell:</strong> −2 circumstance on ${esc(t.name)}'s next Sense Motive against your Feint (offered on its check).`));
  }
  if (!packets.length && !lines.length) return null;
  return { packets, line: lines.join("") };
}

/* ------------------------------------------------------------------ */
/* After a Critical Injury's roll (core registerCriticalReaction)          */
/* ------------------------------------------------------------------ */

export const ECHO_SUNDER = {
  async after(ctx = {}) {
    const a = ctx.attacker, t = ctx.target, w = ctx.weapon;
    if (!a?.isOwner || !t || !w || !(await runeOn(w, "dsEchoSunder", a)) || !(await ready(w, "dsEchoSunder", "1/minute"))) return null;
    if (!await confirm("Echo-Sunder", `<p>Is ${esc(t.name)} sustaining a spell with the Mental trait? Spend your Reaction: its Will save (DC ${levelDC(10)}); on a Failure or worse it cannot Sustain that spell until the end of its next turn. 1/minute.</p>`)) return null;
    if ((await h().spendReaction(a, "Echo-Sunder", { traits: "Concentrate" })) === false) return null;
    await spend(w, "dsEchoSunder", "1/minute");
    const save = await h().rollCheck({ actor: t, type: "save", subject: "will", label: "Echo-Sunder — Will Save", dc: levelDC(10) });
    if (["failure", "fumble", "blunder"].includes(String(save?.outcome?.degree?.key ?? ""))) {
      await h().createEffectsOn(t, [{ name: "Echo-Sunder: cannot Sustain", img: "icons/svg/downgrade.svg", changes: [],
        flags: { [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: worldTime() + 12 } }, description: "Cannot Sustain one sustained Mental spell (its choice if it has several) until the end of its next turn; the normal consequences of failing to sustain apply." }]);
      await card(a, "Echo-Sunder", [p(`${esc(t.name)} cannot Sustain its Mental spell until the end of its next turn.`)]);
    } else await card(a, "Echo-Sunder", [p(`${esc(t.name)}'s save holds.`)]);
    return null;
  }
};

/* ------------------------------------------------------------------ */
/* Check reactions: Bastion (Q4) and the Brooch                           */
/* ------------------------------------------------------------------ */

const underMentalStatic = (actor, ctx) => disturbancesAround(actor)
  .some(({ profile }) => profile.types.includes("Mental Static") && interferenceFor(profile, ctx) < 0);

export const B11_CHECK_REACTIONS = Object.freeze({
  /** Bastion of the Waking Self: a Partial on a Will save in a Dreamscape, treated as a Success (Reaction, 1/hour). */
  "ds-bastion": {
    // A Partial is put only to a reaction that asks for it (core 3.721.64).
    partial: true,
    async after(ctx) {
      if (!bastionApplies({ type: ctx.type, subject: ctx.subject, degree: ctx.degree, inDreamscape: Boolean(dreamState(ctx.actor)), label: ctx.label })) return null;
      const found = await runeAnywhere(ctx.actor, "dsBastionOfTheWakingSelf");
      if (!found || !(await ready(found.item, "dsBastionOfTheWakingSelf", "1/hour"))) return null;
      const out = await h().askReactor(ctx.actor, {
        title: "Bastion of the Waking Self",
        content: "<p>Your Will save came out <strong>Partial</strong>. If it is against a Dream Law or an effect with the Mental trait, spend your Reaction to treat it as a <strong>Success</strong> (1/hour)?</p>",
        step: "ds-b11-reaction", data: { label: "Bastion of the Waking Self" }
      });
      if (out?.answer !== "yes" || out.result === false) return null;
      await spend(found.item, "dsBastionOfTheWakingSelf", "1/hour");
      // The core's card already says "Bastion of the Waking Self: Partial is treated as Success" (found in the live drive: a second line repeated it).
      return { degree: "success", label: "Bastion of the Waking Self" };
    }
  },
  /** The Brooch of the Unfinished Sentence: a Fumble under Mental Static's penalty, rerolled (the new result stands). */
  "ds-brooch": {
    async after(ctx) {
      const item = named(ctx.actor, BROOCH.name);
      if (!item || !inUse(item)) return null;
      if (!broochApplies({ type: ctx.type, degree: ctx.degree, traits: ctx.traits ?? ctx.check?.traits, underMentalStatic: underMentalStatic(ctx.actor, ctx) })) return null;
      if (!(await ready(item, BROOCH.key, BROOCH.frequency))) return null;
      const out = await h().askReactor(ctx.actor, {
        title: BROOCH.name,
        content: "<p>You Fumbled a Mental or Concentrate check under Mental Static's penalty. Spend your Reaction to reroll it? You must use the new result; the penalty still applies.</p>",
        step: "ds-b11-reaction", data: { label: BROOCH.name }
      });
      if (out?.answer !== "yes" || out.result === false) return null;
      await spend(item, BROOCH.key, BROOCH.frequency);
      return { reroll: true, label: BROOCH.name, line: `${BROOCH.name}: rerolled; the new result stands.` };
    }
  }
});

/** The reaction step: spend the Reaction where the reactor's player answered. */
export const B11_REACTION_STEPS = Object.freeze({
  "ds-b11-reaction": async (reactor, answer, { label = "" } = {}) => {
    const ok = await h().spendReaction(reactor, label || "Reaction", {});
    return ok !== false;
  }
});

/* ------------------------------------------------------------------ */
/* After an action: False Edge and Lucid Guard                           */
/* ------------------------------------------------------------------ */

const succeeded = (d) => ["success", "critical", "heroic"].includes(String(d ?? ""));

export async function onActionResolvedB11({ actor, action, degree: raw, resolvedDegree, targetActor: target } = {}) {
  if (!actor?.isOwner) return;
  const key = String(action?.key ?? "");
  const d = String(resolvedDegree?.key ?? resolvedDegree ?? raw?.key ?? raw ?? "");
  // FALSE EDGE: after a successful Feint, the next Strike with the weapon against that creature before the end of your turn.
  if (key === "feint" && succeeded(d) && target) {
    for (const w of itemsOf(actor).filter((i) => i.type === "weapon" && i.system?.equipped)) {
      if (!(await runeOn(w, "dsFalseEdge", actor)) || !(await ready(w, "dsFalseEdge", "1/minute"))) continue;
      if (!await confirm("False Edge", `<p>Your Feint against ${esc(target.name)} succeeded. Arm <strong>False Edge</strong> on ${esc(w.name)}: your next Strike with it against them before the end of your turn has +2 base damage (spent hit or miss). 1/minute.</p>`)) break;
      await spend(w, "dsFalseEdge", "1/minute");
      await setState(actor, { falseEdge: { weaponId: w.id, targetUuid: target.uuid, turnKey: turnKey() } });
      await card(actor, "False Edge", [p(`Armed on ${esc(w.name)} against ${esc(target.name)} until the end of your turn.`)]);
      break;
    }
  }
  // LUCID GUARD: while Lucid, after the weapon's Parry, +2 circumstance to the next Will save against a creature in that Dreamscape.
  if (/parry/i.test(key) && dreamState(actor)?.lucid) {
    for (const w of itemsOf(actor).filter((i) => i.type === "weapon" && i.system?.equipped && /\bparry\b/i.test(String(i.system?.traits ?? "")))) {
      if (!(await runeOn(w, "dsLucidGuard", actor))) continue;
      await h().addPendingModifier(actor, { value: 2, type: "circumstance", label: "Lucid Guard", scope: "Your next Will save against an effect originating from a creature in this Dreamscape, before the beginning of your next turn", oneShot: true, turns: 1 });
      await card(actor, "Lucid Guard", [p("+2 circumstance on your next Will save against an effect from a creature in this Dreamscape before your next turn (offered on the save).")]);
      break;
    }
  }
}

/* ------------------------------------------------------------------ */
/* What the Dreamscape engine reads (dreamscape-workflow.mjs)             */
/* ------------------------------------------------------------------ */

/** Anchorstitch: the Projection save's +2 resistance, from the armour the body wears. */
export async function projectionModifiersB11(actor) {
  return (await runeAnywhere(actor, "dsAnchorstitch")) ? [{ label: ANCHORSTITCH.label, value: ANCHORSTITCH.value, type: ANCHORSTITCH.type }] : [];
}

/**
 * Nightmare Backlash's damage, after the Bracelet (−2d6, 1/day, invested and worn before entry) and the
 * Potion of the Second Breath (−10, once, then it ends). Returns the damage and the card's lines.
 */
export async function backlashDamageB11(actor, amount) {
  const lines = [];
  const reductions = [];
  const bracelet = named(actor, BRACELET.name);
  if (bracelet && inUse(bracelet) && await ready(bracelet, BRACELET.key, BRACELET.frequency)) {
    const roll = await new Roll(BRACELET.formula).evaluate();
    reductions.push(roll.total);
    await spend(bracelet, BRACELET.key, BRACELET.frequency);
    lines.push(p(`<strong>${BRACELET.name}:</strong> −${roll.total} (2d6), once today.`));
  }
  const potion = Array.from(actor?.effects ?? []).find((e) => String(e.name ?? "").startsWith(SECOND_BREATH.name));
  if (potion) {
    reductions.push(SECOND_BREATH.reduce);
    await potion.delete();
    lines.push(p(`<strong>${SECOND_BREATH.name}:</strong> −${SECOND_BREATH.reduce}; the effect ends.`));
  }
  return { amount: backlashAfter(amount, reductions), lines };
}

/**
 * THE POTION OF THE SECOND BREATH, DRUNK (found in the live drive): the core's consumable carries only
 * its printed note, which places nothing, so the 8 hours are marked here when the drink settles.
 * `backlashDamageB11` reads the mark and ends it.
 */
export async function onSpellSettledB11({ actor, spell } = {}) {
  if (!actor?.isOwner || spell?.name !== SECOND_BREATH.name) return;
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: SECOND_BREATH.name, img: "icons/svg/heal.svg", changes: [],
    flags: { [SYSTEM_ID]: { spellEffect: true, spellEffectEnd: worldTime() + SECOND_BREATH.seconds }, [MODULE_ID]: { [B11_FLAG]: { key: "secondBreath" } } },
    description: "The first Nightmare Backlash in these 8 hours deals 10 less mental damage (minimum 0); the effect then ends."
  }]);
}

/** The Petal of the Waking Star: a failed Backlash save may be rerolled, the better result standing; the petal is spent. */
export async function petalOfferB11(actor) {
  const petal = itemsOf(actor).find((i) => i.name === PETAL.name && Number(i.system?.quantity ?? 1) > 0);
  if (!petal) return null;
  const out = await h().askReactor(actor, { title: PETAL.name, content: "<p>You failed the Nightmare Backlash save. Crush the Petal of the Waking Star to reroll it and keep the better result?</p>", step: "ds-b6-noop", data: {} });
  if (out?.answer !== "yes") return null;
  const qty = Number(petal.system?.quantity ?? 1);
  if (qty > 1) await petal.update({ "system.quantity": qty - 1 }); else await petal.delete();
  return { label: PETAL.name, better: betterDegree };
}

/** The Archivist's Last Word: Resist Shaping without Dream Authority against a Fundamental alteration (Reaction, 1/hour). */
export async function archivistResistB11(other) {
  const staff = named(other, ARCHIVIST.name);
  if (!staff || !inUse(staff) || !dreamState(other)?.lucid) return null;
  if (!(await ready(staff, ARCHIVIST.key, ARCHIVIST.frequency))) return null;
  return { item: staff, spend: () => spend(staff, ARCHIVIST.key, ARCHIVIST.frequency) };
}

/**
 * Echo Dampening's minute: points of a disturbance's circumstance penalty ignored. The core keeps a declared
 * rune action's minute as the rune switched on (`runeState`) on the armour that carries it (found in the live
 * drive: not an effect on the actor).
 */
export function echoDampeningIgnoresB11(actor) {
  return itemsOf(actor).some((i) => i.flags?.[SYSTEM_ID]?.runeState?.dsEchoDampening === true) ? ECHO_DAMPENING_IGNORES : 0;
}
