/**
 * Dreams & Shadows — Block 9a (0.12.0): the Grimoire's combat and general
 * spells; what their spell rows cannot carry. The rules are in block9a.mjs
 * (pure). Audit and Graham's rulings: docs/blocks/BLOCK9_AUDIT.md (§6).
 *
 * Every spell here is cast through the core as usual; this file answers the
 * core's hooks for it:
 *   trgPrimeSpellSettled   the cast's own extras: Choke's suffocation, the
 *                          noReactions of Dissonant Reflection, Explode Head's
 *                          death save, Astral Weapon's force, Returning Step's
 *                          anchor, Assimilate's stages, Refracted Moment's ward
 *   trgPrimeSpellSustained Animated Assault's damage, Choke's and Moonthread
 *                          Snare's repeated saves, Shadow Pin's extension
 *   trgPrimeTurnEnded      Shadow Pin's end-of-turn save
 *   trgPrimeStrikeResolved Shadow Reprisal's offer (Q7)
 *   deleteActiveEffect     Choke's air and Astral Weapon's damage type restored
 * A registered check reaction offers Refracted Moment's reroll (Q8).
 */
import {
  degreeOf, chokeResult, chokeImmobilises, moonthreadResult, shadowPinFreed, assaultSustainDice, dissonantNoReactions,
  EXPLODE_HEAD, explodeHeadKills, explodeHeadSaves, returningReach, reprisalOffered, REPRISAL, ASSIMILATE_STAGES
} from "./block9a.mjs";
import { gridFeet } from "./block7a.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B9 = "b9a";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const combat = () => (globalThis.game?.combat?.started ? globalThis.game.combat : null);
const coreTurnKey = () => (combat() ? `${Math.trunc(Number(combat().round) || 0)}:${String(combat().combatant?.id ?? "")}` : "");
const actorOf = (x) => x?.actor ?? x;
const tokenOf = (actor) => actor?.token?.object ?? (actor?.getActiveTokens?.() ?? []).find((t) => !t.document?.getFlag?.(MODULE_ID, "shadowOf")) ?? null;
const at = (t) => { const d = t?.document ?? t; return { x: d?._source?.x ?? d?.x, y: d?._source?.y ?? d?.y }; };
const feetBetween = (a, b) => (!a || !b ? Infinity
  : gridFeet(at(a), at(b), Number(globalThis.canvas?.grid?.size ?? 100), Number(globalThis.canvas?.scene?.grid?.distance ?? 5)));
const tokensOnScene = () => Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && !t.document?.getFlag?.(MODULE_ID, "shadowOf"));
const actingGM = () => {
  const me = globalThis.game?.user;
  if (!me?.isGM) return false;
  const gms = Array.from(globalThis.game?.users ?? []).filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id));
  return gms[0]?.id === me.id;
};
const ownerIds = (actor) => Array.from(globalThis.game?.users ?? []).filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
const saveMods = (actor, key) => actor.system?.combat?.saves?.[key]?.checkModifiers ?? [{ label: `${key} save`, value: Number(actor.system?.combat?.saves?.[key]?.total ?? 0), type: "untyped" }];

async function card(actor, title, lines, { whisper = null } = {}) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`,
    flags: { [MODULE_ID]: { [B9]: true } },
    whisper: whisper ?? ownerIds(actor)
  });
}
const button = (kind, label, data = {}) => `<button type="button" data-ds9="${kind}" data-ds9-data='${esc(JSON.stringify(data))}' style="margin:2px 0">${esc(label)}</button>`;

/** The core's record of this cast, so its effects are stamped with its id and leave with it. */
async function castEntryOf(caster, spellName) {
  const { getActiveSpells } = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const all = getActiveSpells(caster).filter((e) => e.name === spellName);
  return all[all.length - 1] ?? null;
}
/*
 * PLACE AN EFFECT AND TELL THE CORE WHERE IT WENT (found live, 16 Dec).
 * The core ends a spell by sweeping the creatures its own entry lists, and
 * it lists only those its own rows touched. A Choke whose ladder is damage
 * alone lists nobody, so ending the spell left the Choked effect (and the
 * suffocation) behind. Every effect this module stamps with a castId is
 * placed through here, which adds the creature to the entry's list.
 */
async function placeEffect(caster, target, data) {
  await h().createEffectsOn(target, [data]);
  const castId = data?.flags?.[SYSTEM_ID]?.castId;
  if (!castId || !target?.uuid || target === caster) return;
  const AS = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const entries = AS.getActiveSpells(caster);
  const entry = entries.find((e) => e.id === castId);
  if (!entry || (entry.targets ?? []).includes(target.uuid)) return;
  await AS.setActiveSpells(caster, entries.map((e) => e.id === castId ? { ...e, targets: [...(e.targets ?? []), target.uuid] } : e));
}
const records = (caster) => caster?.getFlag?.(MODULE_ID, B9) ?? {};
/*
 * A RECORD LIVES AS LONG AS ITS CAST (found live, 16 Dec). The core calls
 * no hook when a spell ends, so records of ended casts are pruned here,
 * each time a new one is saved, against the core's list of active casts.
 */
async function saveRecord(caster, castId, rec) {
  if (!castId) return;
  const { getActiveSpells } = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const live = new Set(getActiveSpells(caster).map((e) => e.id));
  const kept = Object.fromEntries(Object.entries(records(caster)).filter(([id]) => live.has(id)));
  await caster.unsetFlag(MODULE_ID, B9);
  await caster.setFlag(MODULE_ID, B9, { ...kept, [castId]: rec });
}
async function dropRecord(caster, castId) {
  const all = { ...records(caster) };
  if (!(castId in all)) return;
  delete all[castId];
  await caster.unsetFlag(MODULE_ID, B9);
  if (Object.keys(all).length) await caster.setFlag(MODULE_ID, B9, all);
}

function effect(key, { name, description = "", seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {}, castId = "" }) {
  const flagsSys = { ...sys, ...(castId ? { castId } : {}) };
  if (seconds > 0) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes: [], flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
const untilStartOf = (actor) => (combat() ? { sys: { endsAtTurnStartOf: actor.uuid }, seconds: 0 } : { sys: {}, seconds: 6 });
const untilEndOfNext = (actor) => (combat() ? { sys: { endsAtTurnEndOf: { of: actor.uuid, castTurn: coreTurnKey() } }, seconds: 0 } : { sys: {}, seconds: 12 });
async function rollSave(target, save, dc, label) {
  return h().rollCheck({ actor: target, type: "save", subject: save, label, dc, modifiers: saveMods(target, save) });
}
async function rollDice(formula) {
  const r = await new Roll(formula).evaluate();
  return Math.trunc(Number(r.total) || 0);
}

/* ================================================================== */
/* The cast settled                                                     */
/* ================================================================== */

export async function onSpellSettledB9a(ctx = {}) {
  const { actor: caster, spell } = ctx;
  if (!caster?.isOwner || !ctx.cast || !spell?.getFlag?.(SYSTEM_ID, "block9")) return;
  const run = SETTLED[spell.name];
  if (run) await run(caster, spell, ctx);
}

const unlocksOf = (ctx) => (Array.isArray(ctx.warpMods?.unlocks) ? ctx.warpMods.unlocks : []);
const resultsOf = (ctx) => Array.from(ctx.saveResults ?? []).map((r) => ({ target: actorOf(r.target), degree: degreeOf(r.degree) })).filter((r) => r.target);

const SETTLED = {
  "Choke": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const dc = Number(ctx.saveDC ?? 0) || 0;
    const targets = [];
    for (const { target, degree } of resultsOf(ctx)) {
      targets.push(target.uuid);
      await chokeTarget(caster, target, degree, { castId: entry?.id ?? "", immobilise: unlocksOf(ctx).includes("dsChokeImmobilise"), initial: true });
    }
    await saveRecord(caster, entry?.id, { spell: spell.name, dc, targets, unlocks: unlocksOf(ctx) });
  },
  "Dissonant Reflection": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    for (const { target, degree } of resultsOf(ctx)) {
      const span = dissonantNoReactions(degree);
      if (!span) continue;
      const clock = span === "startOfCasterTurn" ? untilStartOf(caster) : untilEndOfNext(caster);
      const tags = [];
      await placeEffect(caster, target, effect("ds-dissonant", { name: "Dissonant Reflection: no reactions", img: "icons/svg/mystery-man.svg", description: "It cannot use reactions.", seconds: clock.seconds, sys: { ...clock.sys, noReactions: true }, castId: entry?.id ?? "" }));
      if (unlocksOf(ctx).includes("dsDissonantDazed")) tags.push({ key: "dazed", label: "Dazed", value: 1 });
      if (tags.length) await h().applyConditionTagsTo(target, tags, { duration: span === "startOfCasterTurn" ? "1 round" : "until the end of your next turn" });
      await card(caster, "Dissonant Reflection", [p(`<strong>${esc(target.name)}</strong> cannot use reactions ${span === "startOfCasterTurn" ? "until the start of your next turn" : "until the end of your next turn"}${tags.length ? ", and is Dazed 1" : ""}.`)]);
    }
  },
  "Explode Head": async (caster, spell, ctx) => {
    const dc = Number(ctx.saveDC ?? 0) || 0;
    for (const { target, degree } of resultsOf(ctx)) {
      const dead = await h().isDead(target);
      if (!explodeHeadSaves({ hp: target.system?.resources?.hp?.value, dead, degree })) continue;
      const save = await rollSave(target, "fortitude", dc, "Explode Head — Fortitude");
      const d = degreeOf(save?.outcome?.degree);
      if (!explodeHeadKills(d)) { await card(caster, "Explode Head", [p(`<strong>${esc(target.name)}</strong> survives the pressure (${esc(d)}).`)]); continue; }
      await killOutright(target);
      const lines = [p(`<strong>${esc(target.name)}'s head explodes.</strong> It dies.`)];
      const here = tokenOf(target);
      for (const t of tokensOnScene().filter((x) => x.actor !== target && feetBetween(x, here) <= EXPLODE_HEAD.burstFeet)) {
        await h().rollCriticalInjury(caster, { targetActor: t.actor, damageType: EXPLODE_HEAD.burstType, severity: EXPLODE_HEAD.burstSeverity, attackBonus: dc });
        lines.push(p(`${esc(t.name)} suffers a Minor Piercing Critical.`));
      }
      await card(caster, "Explode Head", lines);
    }
  },
  "Astral Weapon": async (caster, spell, ctx) => {
    const missile = unlocksOf(ctx).includes("dsAstralMissile");
    const weapons = Array.from(caster.items ?? []).filter((i) => i.type === "weapon" && (missile || (i.system?.attackMode ?? "melee") === "melee"));
    if (!weapons.length) return card(caster, "Astral Weapon", [p("You hold no weapon the spell can transform.")]);
    const id = weapons.length === 1 ? weapons[0].id : await h().chooseFromList("Astral Weapon", "Which weapon becomes pure magical energy?", weapons.map((w) => [w.id, w.name]));
    const weapon = caster.items.get(id);
    if (!weapon) return null;
    const entry = await castEntryOf(caster, spell.name);
    const was = String(weapon.system?.damageType ?? "");
    await weapon.update({ "system.damageType": "force", [`flags.${MODULE_ID}.astralWeaponWas`]: was });
    const unsustained = /^1 minute$/i.test(String(ctx.warpMods?.durationText ?? ""));
    await caster.createEmbeddedDocuments("ActiveEffect", [effect("ds-astral-weapon", {
      name: `Astral Weapon (${weapon.name})`, img: "icons/svg/sword.svg", description: `${weapon.name} deals force damage.`,
      seconds: unsustained ? 60 : 0, castId: entry?.id ?? "", extra: { weaponId: weapon.id }
    })]);
    return card(caster, "Astral Weapon", [p(`<strong>${esc(weapon.name)}</strong> deals <strong>force</strong> damage while the spell lasts (it was ${esc(was || "untyped")}).`)]);
  },
  "Returning Step": async (caster, spell, ctx) => {
    const tok = tokenOf(caster);
    if (!tok) return card(caster, "Returning Step", [p("You have no token on the scene: the anchor could not be placed.")]);
    const entry = await castEntryOf(caster, spell.name);
    const reach = returningReach(unlocksOf(ctx));
    const anchor = { sceneId: tok.document.parent?.id, x: tok.document.x, y: tok.document.y, reach, unlocks: unlocksOf(ctx), castId: entry?.id ?? "" };
    await caster.createEmbeddedDocuments("ActiveEffect", [effect("ds-returning-step", {
      name: "Returning Step (anchor)", img: "icons/svg/clockwork.svg", description: `Return to the anchor within ${reach} feet with 1 AP (Concentrate).`,
      seconds: 600, castId: entry?.id ?? "", extra: { anchor }
    })]);
    return card(caster, "Returning Step", [p(`Your temporal anchor is set. Within <strong>${reach === 5280 ? "1 mile" : `${reach} feet`}</strong> of it, return with 1 AP (Concentrate); the spell then ends.`),
      button("return", "Return to the anchor (1 AP)", { actorUuid: caster.uuid })]);
  },
  "Assimilate": async (caster, spell, ctx) => {
    const target = actorOf(Array.from(ctx.saveResults ?? [])[0]?.target) ?? Array.from(globalThis.game?.user?.targets ?? [])[0]?.actor;
    const start = worldTime();
    const lines = ASSIMILATE_STAGES.map((s, i) => p(`<strong>Minute ${i + 1}</strong>${i ? "" : " (now)"}: ${esc(s)}`));
    lines.push(p(`<em>Q4: the GM applies each stage as it arrives (world time ${start}, then each minute). The spell ends if you succumb to a Mental effect, become Stunned or lose consciousness.</em>`));
    return card(caster, `Assimilate${target ? ` — ${target.name}` : ""}`, lines, { whisper: [...new Set([...ownerIds(caster), ...ownerIds(target)])] });
  },
  "Refracted Moment": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const save = unlocksOf(ctx).includes("dsRefractedWill") ? "will" : "reflex";
    const targets = Array.from(globalThis.game?.user?.targets ?? []).map((t) => t.actor).filter(Boolean);
    for (const t of (targets.length ? targets : [caster])) {
      await placeEffect(caster, t, effect("ds-refracted-moment", {
        name: `Refracted Moment (${save === "will" ? "Will" : "Reflex"})`, img: "icons/svg/clockwork.svg",
        description: `Once: after a ${save === "will" ? "Will" : "Reflex"} save, reroll with your reaction and take the better result.`,
        seconds: 60, castId: entry?.id ?? "", extra: { save }
      }));
    }
  },
  "Animated Assault": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    await saveRecord(caster, entry?.id, { spell: spell.name, dc: Number(ctx.saveDC ?? 0) || 0, targets: resultsOf(ctx).map((r) => r.target.uuid), castPP: Number(ctx.castPP ?? spell.system?.ppCost ?? 4) });
  },
  "Moonthread Snare": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const targets = resultsOf(ctx).filter((r) => !["heroic", "critical", "success"].includes(r.degree)).map((r) => r.target.uuid);
    if (!targets.length) return;
    await saveRecord(caster, entry?.id, { spell: spell.name, dc: Number(ctx.saveDC ?? 0) || 0, targets });
  },
  "Shadow Pin": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const pinned = resultsOf(ctx).filter((r) => ["failure", "fumble", "blunder"].includes(r.degree));
    if (!pinned.length) return;
    await saveRecord(caster, entry?.id, { spell: spell.name, dc: Number(ctx.saveDC ?? 0) || 0, targets: pinned.map((r) => r.target.uuid), fumbled: pinned.filter((r) => r.degree !== "failure").map((r) => r.target.uuid) });
  }
};

async function killOutright(target) {
  const { actorDeathState, reapDead } = await import("/systems/trg-prime/module/combat/death-state.mjs");
  await target.toggleStatusEffect("dying", { value: actorDeathState(target) + 1 });
  await reapDead(target, globalThis.game?.combat ?? null);
}

/* ---------------- Choke ---------------- */

async function chokeTarget(caster, target, degree, { castId = "", immobilise = false, initial = false } = {}) {
  const r = chokeResult(degree);
  const lines = [];
  if (r.ends && initial) { lines.push(p(`<strong>${esc(target.name)}</strong> is unaffected; the spell ends for it.`)); return card(caster, "Choke", lines); }
  if (!r.suffocates) return null;
  // The damage at the cast is the spell's own ladder; a Sustain's is rolled here.
  if (!initial && r.dice) {
    const amount = await rollDice(r.dice);
    await h().applyTypedDamage(target, { amount, type: "subdual", sourceName: "Choke", sourceUuid: caster.uuid });
    lines.push(p(`<strong>${esc(target.name)}</strong> takes <strong>${amount}</strong> subdual (${r.dice}).`));
  }
  const D = await import("/systems/trg-prime/module/drowning-workflow.mjs");
  if (!target.getFlag?.(SYSTEM_ID, "drowning")) await D.startHoldingBreath(target, { source: "Choke" });
  const state = target.getFlag?.(SYSTEM_ID, "drowning");
  if (state && r.airLost) await target.setFlag(SYSTEM_ID, "drowning", { ...state, air: Math.max(0, Number(state.air ?? 0) - r.airLost) });
  if (r.airLost) lines.push(p(`It loses <strong>${r.airLost}</strong> round${r.airLost === 1 ? "" : "s"} of air.`));
  if (!Array.from(target.effects ?? []).some((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-choked" && e.getFlag?.(SYSTEM_ID, "castId") === castId)) {
    await placeEffect(caster, target, effect("ds-choked", { name: "Choked", img: "icons/svg/silenced.svg", description: "Suffocating: it cannot complete verbal components.", sys: { castingRestriction: "verbal" }, castId, extra: { casterUuid: caster.uuid } }));
    lines.push(p("It begins to suffocate, and cannot complete verbal spell components while choked."));
  }
  if (chokeImmobilises(degree, immobilise)) {
    await h().applyConditionTagsTo(target, [{ key: "immobilised", label: "Immobilised" }], { duration: "1 round" });
    lines.push(p("It is Immobilised for 1 round."));
  }
  return lines.length ? card(caster, "Choke", lines) : null;
}

/* ================================================================== */
/* Sustained                                                            */
/* ================================================================== */

export async function onSpellSustainedB9a({ actor: caster, castId, spellName } = {}) {
  if (!caster?.isOwner) return;
  const rec = records(caster)[castId];
  if (!rec) return;
  const targets = (await Promise.all((rec.targets ?? []).map((u) => fromUuid(u).catch(() => null)))).map(actorOf).filter(Boolean);
  if (spellName === "Animated Assault") {
    const formula = assaultSustainDice(rec.castPP);
    const chosen = Array.from(globalThis.game?.user?.targets ?? []).map((t) => t.actor).filter(Boolean);
    const list = chosen.length ? chosen : targets;
    await card(caster, "Animated Assault (Sustained)", [p(`The objects strike again: <strong>${formula}</strong> bludgeoning, basic Reflex, DC ${rec.dc}, to ${list.length ? list.map((t) => esc(t.name)).join(", ") : "no creature (target those in the area)"}.`)]);
    for (const t of list) await h().basicSaveHit({ caster, target: t, save: "reflex", dc: rec.dc, label: "Animated Assault", formula, type: "bludgeoning" });
    return;
  }
  if (spellName === "Choke") {
    for (const t of targets) {
      const save = await rollSave(t, "fortitude", rec.dc, "Choke — Fortitude");
      await chokeTarget(caster, t, save?.outcome?.degree, { castId, immobilise: (rec.unlocks ?? []).includes("dsChokeImmobilise") });
    }
    return;
  }
  if (spellName === "Moonthread Snare") {
    for (const t of targets) {
      const save = await rollSave(t, "reflex", rec.dc, "Moonthread Snare — Reflex");
      await snare(caster, t, save?.outcome?.degree, castId);
    }
    return;
  }
  if (spellName === "Shadow Pin") {
    const lines = [];
    for (const t of targets) {
      const ids = Array.from(t.effects ?? []).filter((e) => e.getFlag?.(SYSTEM_ID, "castId") === castId).map((e) => e.id);
      if (!ids.length) continue;
      const clock = untilEndOfNext(caster);
      for (const id of ids) await t.effects.get(id)?.update({ [`flags.${SYSTEM_ID}.endsAtTurnEndOf`]: clock.sys.endsAtTurnEndOf ?? null });
      lines.push(p(`${esc(t.name)} stays pinned until the end of your next turn.`));
    }
    if (lines.length) await card(caster, "Shadow Pin (Sustained)", lines);
  }
}

async function snare(caster, target, degree, castId) {
  const r = moonthreadResult(degree);
  const old = Array.from(target.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-moonthread").map((e) => e.id);
  if (old.length) await target.deleteEmbeddedDocuments("ActiveEffect", old).catch(() => {});
  if (!r.speed) return card(caster, "Moonthread Snare", [p(`<strong>${esc(target.name)}</strong> slips the strands this round (${esc(degreeOf(degree))}).`)]);
  const clock = untilStartOf(caster);
  const { CHANGE_TYPE } = await import("/systems/trg-prime/module/effect-change-types.mjs");
  const data = effect("ds-moonthread", {
    name: `Moonthread Snare (${r.speed} ft${r.noStep ? ", no Step" : ""})`, img: "icons/svg/net.svg", description: `${r.speed} feet to land Speed${r.noStep ? "; it cannot Step" : ""}.`,
    seconds: clock.seconds, castId, sys: { ...clock.sys }, extra: { speed: r.speed }
  });
  data.changes = [{ key: "system.combat.movement.land.circumstance", type: CHANGE_TYPE.CUSTOM, value: String(r.speed) }];
  await placeEffect(caster, target, data);
  return card(caster, "Moonthread Snare", [p(`<strong>${esc(target.name)}</strong>: <strong>${r.speed} feet</strong> to its land Speed${r.noStep ? " and it cannot Step" : ""} until the start of your next turn (${esc(degreeOf(degree))}).`)]);
}

/* ================================================================== */
/* Shadow Pin: the end-of-turn save                                     */
/* ================================================================== */

export async function onTurnEndedB9a({ actor, combatant, combat: c } = {}) {
  if (!actor || !actingGM()) return;
  for (const caster of Array.from(globalThis.game?.actors ?? [])) {
    for (const [castId, rec] of Object.entries(records(caster))) {
      if (rec.spell !== "Shadow Pin" || !(rec.targets ?? []).includes(actor.uuid)) continue;
      if (!Array.from(actor.effects ?? []).some((e) => e.getFlag?.(SYSTEM_ID, "castId") === castId)) continue;
      const save = await rollSave(actor, "reflex", rec.dc, "Shadow Pin — Reflex");
      if (!shadowPinFreed(save?.outcome?.degree)) continue;
      const ids = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(SYSTEM_ID, "castId") === castId).map((e) => e.id);
      if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids).catch(() => {});
      await saveRecord(caster, castId, { ...rec, targets: rec.targets.filter((u) => u !== actor.uuid) });
      await card(actor, "Shadow Pin", [p(`<strong>${esc(actor.name)}</strong> tears its shadow free: the spell ends for it.`)]);
    }
  }
}

/* ================================================================== */
/* Shadow Reprisal (Q7)                                                 */
/* ================================================================== */

const knows = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.type === "spell" && i.name === name) ?? null;
const reactionLeft = (actor) => !combat() || Number(actor?.system?.resources?.reactions?.value ?? 0) > 0;

export async function onStrikeResolvedB9a(ctx = {}) {
  const { attacker, target } = ctx;
  if (!attacker || !target || !actingGM()) return;
  if (!ctx.hits || !ctx.melee || ctx.thrown) return;
  const attackerTok = tokenOf(attacker);
  const hitTok = tokenOf(target);
  const candidates = [];
  if (knows(target, "Shadow Reprisal")) candidates.push({ caster: target, ally: false });
  for (const t of tokensOnScene()) {
    if (t.actor === target || !knows(t.actor, "Shadow Reprisal")) continue;
    if (Number(t.document?.disposition) !== Number(hitTok?.document?.disposition)) continue;
    if (feetBetween(t, hitTok) > REPRISAL.feet) continue;
    candidates.push({ caster: t.actor, ally: true });
  }
  for (const { caster, ally } of candidates) {
    const distance = feetBetween(tokenOf(caster), attackerTok);
    if (!reprisalOffered({ hits: true, melee: true, distanceFeet: distance }) || !reactionLeft(caster) || await h().reactionRefusal(caster, "")) continue;
    const out = await h().askReactor(caster, {
      title: "Shadow Reprisal",
      content: `<p><strong>${esc(attacker.name)}</strong> hit ${ally ? `<strong>${esc(target.name)}</strong>` : "you"} with a melee Strike. Reaction: cast Shadow Reprisal at it${ally ? " (take the +4 PP warp for an ally)" : ""}?</p>`,
      step: "ds-shadow-reprisal", data: { casterUuid: caster.uuid, attackerTokenId: attackerTok?.id ?? "" }
    });
    if (out?.answer && out.answer !== "no") break;
  }
}
async function reprisalStep(reactor, answer, { casterUuid, attackerTokenId } = {}) {
  if (answer !== "yes") return null;
  const caster = casterUuid ? await fromUuid(casterUuid) : reactor;
  const spell = knows(caster, "Shadow Reprisal");
  if (!spell) return null;
  return h().castAsReaction(caster, spell, attackerTokenId ? [attackerTokenId] : []);
}
export const B9A_REACTION_STEPS = Object.freeze({
  "ds-shadow-reprisal": reprisalStep,
  "ds-refracted-moment-ok": async (reactor, answer) => (answer === "yes" ? true : null)
});

/* ================================================================== */
/* Refracted Moment's reroll (Q8)                                       */
/* ================================================================== */

export const B9A_CHECK_REACTIONS = Object.freeze({
  "ds-refracted-moment": {
    after: async (ctx) => {
      if (ctx.type !== "save" || !ctx.actor) return null;
      const ward = Array.from(ctx.actor.effects ?? []).find((e) => !e.disabled && e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-refracted-moment" && e.getFlag?.(MODULE_ID, "save") === String(ctx.subject ?? ""));
      if (!ward) return null;
      if (ctx.check?.bias === "advantage" || ctx.check?.rerolled) return null;
      if (!reactionLeft(ctx.actor) || await h().reactionRefusal(ctx.actor, "")) return null;
      const out = await h().askReactor(ctx.actor, {
        title: "Refracted Moment",
        content: `<p>Use your reaction to reroll this ${esc(ctx.subject)} save and take the better result?</p>`,
        step: "ds-refracted-moment-ok", data: {}
      });
      if (!out?.answer || out.answer === "no") return null;
      await h().spendReaction(ctx.actor, "Refracted Moment", { traits: "" });
      await ward.delete();
      return { reroll: true, keepBetter: true, label: "Refracted Moment", line: "Refracted Moment: rerolled; the better result stands." };
    }
  }
});

/* ================================================================== */
/* Effects ending: Choke's air, Astral Weapon's type                    */
/* ================================================================== */

export async function onEffectDeletedB9a(eff) {
  const actor = eff?.parent;
  if (!actor?.isOwner) return;
  const key = eff.getFlag?.(MODULE_ID, SOURCE_FLAG);
  if (key === "ds-choked") {
    if (!actingGM() && !actor.isOwner) return;
    const D = await import("/systems/trg-prime/module/drowning-workflow.mjs");
    await D.restoreAir(actor);
  }
  if (key === "ds-astral-weapon") {
    const weapon = actor.items?.get(eff.getFlag(MODULE_ID, "weaponId"));
    if (!weapon) return;
    const was = weapon.getFlag(MODULE_ID, "astralWeaponWas");
    if (was !== undefined) await weapon.update({ "system.damageType": was, [`flags.${MODULE_ID}.-=astralWeaponWas`]: null });
  }
}

/* ================================================================== */
/* Card buttons: Returning Step                                         */
/* ================================================================== */

const BUTTONS = {
  "return": async ({ actorUuid }) => {
    const a = await fromUuid(actorUuid);
    const eff = Array.from(a.effects ?? []).find((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-returning-step");
    if (!eff) return warn("Returning Step: the spell has ended.");
    const anchor = eff.getFlag(MODULE_ID, "anchor") ?? {};
    const tok = tokenOf(a);
    if (!tok || tok.document.parent?.id !== anchor.sceneId) return warn("Returning Step: you are not on the anchor's scene.");
    if (feetBetween(tok, { x: anchor.x, y: anchor.y }) > Number(anchor.reach ?? 500)) return warn(`Returning Step: you are more than ${anchor.reach} feet from the anchor.`);
    const occupied = tokensOnScene().some((t) => t !== tok && t.document.x === anchor.x && t.document.y === anchor.y);
    if (occupied) {
      await eff.delete();
      return card(a, "Returning Step", [p("The anchor space is occupied: the spell fails to transport you, and ends.")]);
    }
    if (combat()) {
      const ap = Number(a.system?.resources?.ap?.value ?? 0);
      if (ap < 1) return warn("Returning Step: 1 AP required.");
      await a.update({ "system.resources.ap.value": ap - 1 });
    }
    await tok.document.update({ x: anchor.x, y: anchor.y }, { teleport: true, animate: false, [MODULE_ID]: { returningStep: true } });
    const castId = eff.getFlag(SYSTEM_ID, "castId");
    if (castId) await h().endSpellOf(a, castId).catch(() => eff.delete());
    else await eff.delete();
    return card(a, "Returning Step", [p("You step back through time to your anchor; the spell ends.")]);
  }
};

export function bindCardButtonsB9a(message, html) {
  if (!message?.getFlag?.(MODULE_ID, B9)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  for (const b of root?.querySelectorAll?.("[data-ds9]") ?? []) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const run = BUTTONS[b.dataset.ds9];
      if (!run) return;
      b.disabled = true;
      try {
        const data = JSON.parse(b.dataset.ds9Data || "{}");
        if (data.actorUuid) {
          const a = await fromUuid(data.actorUuid);
          if (!a?.isOwner) { b.disabled = false; return warn("That is for its owner to press."); }
        }
        const done = await run(data);
        if (done === false) b.disabled = false;
      } catch (err) { console.warn("Dreams & Shadows | Block 9a button", err); b.disabled = false; }
    });
  }
}
