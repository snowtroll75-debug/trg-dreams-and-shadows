/**
 * Dreams & Shadows — Block 6 (0.7.0): the racial feats, Foundry halves.
 *
 * The decisions are in block6.mjs (pure). This file asks the players, writes
 * the effects and talks to TRG Prime 3.721.53's seams:
 *   C2  registerDyingCheckOffer      Nine Lives
 *   C8  a check reaction's `degree`  Crackcrawler, Roost Consensus
 *   C9  a reroll answer's modifiers  Fortress of Self (read by Block 1's Lucid Awakening)
 * and to the core's existing registers and hooks: check reactions, a defence
 * offer, feat Use buttons, trgPrimeInitiativeRolled, trgPrimeTurnEnded.
 *
 * Several feats change an ability the character already has (Claws +2, a
 * 10-foot Nimble Escape, a secondary Ethereal Awareness) or a speed worked out
 * from the Speed (Versatile Claws, Skyborn). Those are kept in step by
 * `syncB6`, run when a feat arrives or leaves and at daily preparation; what
 * it changes it records, so removing the feat puts the ability back.
 */
import { endedTurnOf } from "./block7b.mjs";
import {
  crackcrawlerDegree, roostConsensusApplies, checkWasAided, nightmareHunterApplies, nightmareHunterRows,
  unconventionalMasteryApplies, forgotItemAllowed, forgotRemaining, forgotCap, blackwingRound, blackwingEnds,
  blackwingDeclarations, halfSpeed, catNapReady, nineLivesOffered, NINE_LIVES_TOTAL, umbralRefusal, smallShadowRefusal,
  SHATTERED_MIND_OPTIONS, shatteredMindChaosPP, ROOST_SECONDS, CAT_NAP_SECONDS, fortressKeepsUse
} from "./block6.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const B6 = "b6";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const featOf = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.type === "feat" && i.name === name) ?? null;
const abilityOf = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.type === "ability" && i.name === name) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B6) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B6, { ...state(actor), ...patch });
const SIZES = Object.freeze(["fine", "diminutive", "tiny", "small", "medium", "large", "huge", "gargantuan", "colossal"]);
const sizeRank = (size) => SIZES.indexOf(String(size ?? "").trim().toLowerCase());
const tokenOf = (actor) => actor?.token?.object ?? actor?.getActiveTokens?.()[0] ?? null;

/** One client acts for an actor: an active non-GM owner, else the first active GM. */
export function actsForB6(actor) {
  const users = Array.from(globalThis.game?.users ?? []);
  const player = users.find((u) => u.active && !u.isGM && actor?.testUserPermission?.(u, "OWNER"));
  const me = globalThis.game?.user;
  if (player) return player.id === me?.id;
  return Boolean(me?.isGM) && users.filter((u) => u.active && u.isGM).sort((a, b) => a.id.localeCompare(b.id))[0]?.id === me.id;
}

async function card(actor, title, lines, { gmOnly = false } = {}) {
  const users = Array.from(globalThis.game.users ?? []);
  const whisper = users.filter((u) => u.isGM || (!gmOnly && actor?.testUserPermission?.(u, "OWNER"))).map((u) => u.id);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }), whisper,
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`
  });
}

function effectB6(key, { name, description = "", conditionals = [], changes = [], seconds = 0, img = "icons/svg/aura.svg", sys = {}, extra = {} }) {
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

/* ------------------------------------------------------------------ */
/* Check reactions                                                      */
/* ------------------------------------------------------------------ */

/** The core's skill action an action key names (core or module), for its outcome rows. */
async function actionDefinition(key) {
  try {
    const { SKILL_ACTIONS } = await import("/systems/trg-prime/module/data/skill-actions.mjs");
    return (SKILL_ACTIONS ?? []).find((a) => a.key === key) ?? null;
  } catch { return null; }
}

export const B6_CHECK_REACTIONS = Object.freeze({
  /** Crackcrawler: a Squeeze Fumble is a Failure. */
  "ds-crackcrawler": {
    async after(ctx) {
      if (!featOf(ctx.actor, "Crackcrawler")) return null;
      const degree = crackcrawlerDegree({ actionKey: ctx.check?.actionKey, degree: ctx.degree });
      return degree ? { degree, label: "Crackcrawler", line: "Crackcrawler: a Fumble on a Squeeze check is treated as a Failure." } : null;
    }
  },
  /** Roost Consensus: an Aided Failure may be a Partial, once every 10 minutes. */
  "ds-roost-consensus": {
    async after(ctx) {
      const item = featOf(ctx.actor, "Roost Consensus");
      if (!item || ctx.type !== "skill") return null;
      const action = ctx.check?.actionKey ? await actionDefinition(ctx.check.actionKey) : null;
      const hasPartial = Boolean(action?.outcomes?.partial ?? action?.outcomes?.Partial);
      const now = worldTime();
      if (!roostConsensusApplies({ degree: ctx.degree, aided: checkWasAided(ctx.check?.modifiers), hasPartial, lastUsed: state(ctx.actor).roostUsed ?? null, now })) return null;
      const out = await h().askReactor(ctx.actor, {
        title: "Roost Consensus",
        content: "<p>An Aided check came up a <strong>Failure</strong>. Treat it as a <strong>Partial</strong> instead (once every 10 minutes)?</p>",
        step: "ds-b6-noop", data: {}
      });
      if (out?.answer !== "yes") return null;
      await setState(ctx.actor, { roostUsed: now });
      return { degree: "partial", label: "Roost Consensus", line: "Roost Consensus: the help you were given turns the Failure into a Partial." };
    }
  },
  /** Nightmare Hunter: after a successful save against a perceived creature's Fear effect. */
  "ds-nightmare-hunter": {
    async after(ctx) {
      if (!featOf(ctx.actor, "Nightmare Hunter")) return null;
      const sourceUuid = String(ctx.sourceUuid || ctx.check?.sourceUuid || "").trim();
      if (!nightmareHunterApplies({ ...ctx, sourceUuid })) return null;
      const source = await globalThis.fromUuid(sourceUuid).catch(() => null);
      const sourceActor = source?.actor ?? (source?.documentName === "Actor" ? source : null);
      const name = sourceActor?.name ?? "that creature";
      const combat = globalThis.game?.combat;
      await replaceEffect(ctx.actor, "ds-nightmare-hunter", effectB6("ds-nightmare-hunter", {
        name: `Nightmare Hunter (+2 vs ${name})`, seconds: combat?.started ? 0 : 12,
        description: `Nightmare Hunter: +2 circumstance bonus to Attack and Intimidate checks against ${name} until the end of your next turn.`,
        conditionals: nightmareHunterRows(sourceActor?.uuid ?? sourceUuid, name),
        extra: { granted: combat?.started ? { combatId: combat.id, round: combat.round, turn: combat.turn } : null }
      }));
      return { line: `Nightmare Hunter: +2 circumstance to Attack and Intimidate checks against ${esc(name)} until the end of your next turn.` };
    }
  },
  /** Unconventional Mastery: a Focus reaction, +3 before the result, with 8 ranks. */
  "ds-unconventional-mastery": {
    async before(ctx) {
      const item = featOf(ctx.actor, "Unconventional Mastery");
      if (!item || Number(item.system?.usesValue ?? 0) <= 0) return null;
      const ranks = Number(ctx.actor?.system?.skills?.[ctx.subject]?.ranks ?? 0);
      if (!unconventionalMasteryApplies({ type: ctx.type, ranks })) return null;
      const out = await h().askReactor(ctx.actor, {
        title: "Unconventional Mastery",
        content: "<p>Use Unconventional Mastery (reaction, Focus) for <strong>+3 circumstance</strong> on this check? Describe the unconventional technique.</p>",
        step: "ds-b6-noop", data: {}
      });
      if (out?.answer !== "yes") return null;
      await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
      return { modifiers: [{ label: "Unconventional Mastery", value: 3, type: "circumstance" }], line: "Unconventional Mastery: +3 circumstance. Focus spent." };
    }
  },
  /** Hard to Hold: a successful Escape says the free Step. */
  "ds-hard-to-hold": {
    async after(ctx) {
      if (!featOf(ctx.actor, "Hard to Hold") || ctx.check?.actionKey !== "escape" || !ctx.succeeded) return null;
      return { line: "Hard to Hold: you may immediately Step 5 feet as a 0 AP action." };
    }
  },
  /** Shattered Mind's second option: reroll a failed Recall Knowledge (the day's use). */
  "ds-shattered-mind": {
    async after(ctx) {
      const item = featOf(ctx.actor, "Shattered Mind");
      if (!item || !ctx.failed || ctx.check?.actionKey !== "recallKnowledge" || Number(item.system?.usesValue ?? 0) <= 0) return null;
      const out = await h().askReactor(ctx.actor, {
        title: "Shattered Mind",
        content: "<p>Spend today's Shattered Mind to reroll this Recall Knowledge (a 1 counts as a 2)?</p>",
        step: "ds-b6-noop", data: {}
      });
      if (out?.answer !== "yes") return null;
      await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
      const pp = shatteredMindChaosPP(ctx.actor?.system?.magic?.casterLevelValue ?? 0);
      return { reroll: true, label: "Shattered Mind", line: `Shattered Mind: rerolled; a 1 on the die counts as a 2. On a Chaos result the use is not spent (the GM restores it) and you lose ${pp} PP.` };
    }
  }
});

export const B6_REACTION_STEPS = Object.freeze({ "ds-b6-noop": async () => true });

/* ------------------------------------------------------------------ */
/* Nine Lives: the dying check (core C2)                                */
/* ------------------------------------------------------------------ */

export async function nineLivesOffer({ actor, degree } = {}) {
  const item = featOf(actor, "Nine Lives");
  if (!item) return null;
  const used = Number(item.getFlag?.(MODULE_ID, "nineLivesUsed") ?? 0);
  const conviction = Number(actor.system?.resources?.conviction?.value ?? 0);
  if (!nineLivesOffered({ degree, conviction, used })) return null;
  return {
    label: "Nine Lives",
    question: `<p>Spend a <strong>Conviction point</strong> to treat it as a <strong>Critical</strong> and be restored to at least 1 HP? (${NINE_LIVES_TOTAL - used} of ${NINE_LIVES_TOTAL} lives left.)</p>`,
    async accept() {
      const now = Number(actor.system?.resources?.conviction?.value ?? 0);
      if (now <= 0) return null;
      await actor.update({ "system.resources.conviction.value": now - 1 });
      await item.setFlag(MODULE_ID, "nineLivesUsed", used + 1);
      return { degree: "critical", hpFloor: 1, line: `<strong>Nine Lives</strong> — a Conviction point spent; treated as a Critical. ${NINE_LIVES_TOTAL - used - 1} lives left.` };
    }
  };
}

/* ------------------------------------------------------------------ */
/* Umbral Interposition: a defence offer                                */
/* ------------------------------------------------------------------ */

const inShadowStance = (actor) => Array.from(actor?.effects ?? []).some((e) => !e.disabled && e.name === "Shadow Stance");
export const UMBRAL_OFFER = Object.freeze({
  label: "Umbral Interposition",
  summary: "Reaction while concealed by Shadow Stance: +2 circumstance to DB against this attack; then you lose the concealment.",
  against: "attack",
  requires: (actor) => umbralRefusal({
    concealed: Boolean(actor?.hasCondition?.("concealed") || actor?.hasCondition?.("hidden")),
    inStance: inShadowStance(actor),
    reaction: !globalThis.game?.combat?.started || Number(actor?.system?.resources?.reactions?.value ?? 0) > 0
  }),
  use: async (actor, item) => {
    await setState(actor, { umbralPending: false });
    await replaceEffect(actor, "ds-umbral", effectB6("ds-umbral", {
      name: "Umbral Interposition (+2 vs one attack)", img: item?.img ?? "icons/svg/shield.svg",
      description: "Reaction: +2 circumstance to DB against this attack. After it, Shadow Stance's concealment is lost until restored.",
      changes: [{ key: "system.combat.defence.circumstance", type: "custom", mode: 0, value: "2", priority: 20 }],
      sys: { oneAttack: true }
    }));
    await setState(actor, { umbralPending: true });
    if (globalThis.game?.combat?.started) {
      const reactions = Number(actor.system?.resources?.reactions?.value ?? 0);
      await actor.update({ "system.resources.reactions.value": Math.max(0, reactions - 1) });
    }
    await card(actor, "Umbral Interposition", [p("Your shadow thickens: <strong>+2 circumstance to DB</strong> against this attack. Afterwards the concealment from Shadow Stance is gone.")]);
  }
});

/**
 * After the attack: the concealment goes. Read from the +2 effect being spent
 * — the core spends a one-attack defence when the attack it answered is over,
 * rolled or avoided by the Hidden flat check — rather than from the Strike's
 * resolution, which an avoided attack never reaches (found in the live test,
 * 14 Dec 2026). With Sovereign of the Veil, the Step on a miss is said.
 */
export async function onEffectDeletedB6(effect) {
  const actor = effect?.parent;
  if (!actor || actor.documentName !== "Actor" || effect.getFlag?.(MODULE_ID, SOURCE_FLAG) !== "ds-umbral") return;
  if (!actsForB6(actor) || !state(actor).umbralPending) return;
  await setState(actor, { umbralPending: false });
  for (const c of ["concealed", "hidden"]) if (actor.hasCondition?.(c)) await actor.toggleStatusEffect(c, { active: false }).catch(() => null);
  const lines = [p("Umbral Interposition: the concealment from Shadow Stance is lost until it is restored.")];
  if (featOf(actor, "Sovereign of the Veil")) lines.push(p("<strong>Sovereign of the Veil:</strong> if the attack missed you, you may Step 5 feet as part of this reaction, into an unoccupied space."));
  await card(actor, "Umbral Interposition", lines);
}

/* ------------------------------------------------------------------ */
/* Blackwing Omen: at Initiative                                        */
/* ------------------------------------------------------------------ */

export async function onInitiativeRolledB6({ actor, combat } = {}) {
  if (!actor || !featOf(actor, "Blackwing Omen") || !actsForB6(actor)) return;
  const mine = tokenOf(actor);
  const others = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t !== mine && t.actor.id !== actor.id);
  if (!others.length) return;
  const id = await h().chooseFromList("Blackwing Omen", "The creature or danger you have perceived", others.map((t) => [t.id, t.name]));
  const token = others.find((t) => t.id === id);
  if (!token) return;
  const decl = blackwingDeclarations(token.actor.uuid, token.name);
  await replaceEffect(actor, "ds-blackwing", effectB6("ds-blackwing", {
    name: `Blackwing Omen (+2 vs ${token.name})`, img: "icons/creatures/birds/corvid-flying-wings-purple.webp",
    description: `Blackwing Omen: +2 racial bonus to DB and saving throws against ${token.name} until the beginning of your second turn.`,
    conditionals: decl.conditionals, sys: { defenceDC: decl.defenceDC },
    extra: { blackwing: { combatId: combat?.id ?? null, round: blackwingRound(combat?.round) } }
  }));
  await card(actor, "Blackwing Omen", [p(`+2 racial bonus to DB and saving throws against <strong>${esc(token.name)}</strong> until the beginning of your second turn.`)]);
}

/** A turn begins: Blackwing Omen ends at the start of the bearer's second turn. */
export async function onCombatUpdatedB6(combat, changes) {
  if (!("turn" in (changes ?? {})) && !("round" in (changes ?? {}))) return;
  const actor = combat?.combatant?.actor;
  if (!actor || !actsForB6(actor)) return;
  const turnStart = { combatId: combat.id, round: combat.round };
  const gone = ownEffects(actor, "ds-blackwing").filter((e) => blackwingEnds(e.getFlag(MODULE_ID, "blackwing"), turnStart)).map((e) => e.id);
  if (gone.length) await actor.deleteEmbeddedDocuments("ActiveEffect", gone);
}

/** A turn ends: Nightmare Hunter's "until the end of your next turn". */
export async function onTurnEndedB6({ actor, combatant, combat } = {}) {
  if (!actor || !actsForB6(actor)) return;
  // The turn that ENDED: the core fires this after the combat has advanced (found live, 0.9.0).
  const ended = combat ? { combatId: combat.id, ...endedTurnOf({ round: combat.round, turn: combat.turn, index: Array.from(combat.turns ?? []).findIndex((t) => t.id === combatant?.id) }) } : null;
  const gone = ownEffects(actor, "ds-nightmare-hunter").filter((e) => {
    const g = e.getFlag(MODULE_ID, "granted");
    if (!g || !ended || ended.combatId !== g.combatId) return true;
    return !(ended.round === g.round && ended.turn === g.turn);
  }).map((e) => e.id);
  if (gone.length) await actor.deleteEmbeddedDocuments("ActiveEffect", gone);
}

/* ------------------------------------------------------------------ */
/* Feats that change what the character already has                     */
/* ------------------------------------------------------------------ */

/**
 * What each feat changes on another item of the character's, as
 * `{ item: name, type, path, value(actor) }`. The old value is kept on the
 * changed item (`b6Was`) so removing the feat restores it.
 */
export const ITEM_TWEAKS_B6 = Object.freeze({
  "Claw Mastery": { item: "Claws (Felinaris)", type: "weapon", path: "system.baseDamage", value: (old) => Number(old || 0) + 2 },
  "Scuttle!": { item: "Nimble Escape", type: "ability", path: "flags.trg-prime.creatureAbility.reactionMove.feet", value: () => 10 },
  "Veil Piercer": { item: "Ethereal Awareness", type: "ability", path: "flags.trg-prime.creatureAbility.derives.sense.qualityAs", value: () => "secondary" }
});
/** Speeds a feat gives, worked out from the land Speed: `{ key, value(land) }`. */
export const SPEEDS_B6 = Object.freeze({
  "Versatile Claws": { key: "system.combat.movement.climb.base", label: "Climb Speed (half your Speed)", value: (land) => halfSpeed(land) },
  "Skyborn": { key: "system.combat.movement.fly.base", label: "Fly Speed (equal to your Speed)", value: (land) => Math.max(0, Math.floor(Number(land) || 0)) }
});

const getPath = (doc, path) => path.split(".").reduce((o, k) => o?.[k], doc);
/** The key a tweak's old value is kept under: the feat's name, letters only. */
export const tweakSlot = (featName) => String(featName).replace(/[^A-Za-z]+/g, "");

/** Keep the tweaks and speeds in step with the feats the character holds. */
export async function syncB6(actor) {
  if (!actor || actor.type === "npc" && !actor.isOwner) return;
  for (const [featName, t] of Object.entries(ITEM_TWEAKS_B6)) {
    const target = Array.from(actor.items ?? []).find((i) => i.type === t.type && i.name === t.item);
    if (!target) continue;
    const slot = tweakSlot(featName);
    const kept = target.getFlag?.(MODULE_ID, "b6Was") ?? {};
    const held = Boolean(featOf(actor, featName));
    if (held && !(slot in kept)) {
      const old = getPath(target, t.path);
      await target.update({ [t.path]: t.value(old), [`flags.${MODULE_ID}.b6Was.${slot}`]: old ?? null });
    } else if (!held && slot in kept) {
      await target.update({ [t.path]: kept[slot], [`flags.${MODULE_ID}.b6Was.-=${slot}`]: null });
    }
  }
  const land = Number(actor.system?.combat?.movement?.land?.base ?? actor.system?.combat?.movement?.land?.value ?? 0);
  for (const [featName, s] of Object.entries(SPEEDS_B6)) {
    const key = `ds-speed-${featName.toLowerCase().replace(/[^a-z]+/g, "-")}`;
    if (!featOf(actor, featName)) { if (ownEffects(actor, key).length) await replaceEffect(actor, key, null); continue; }
    const feet = s.value(land);
    const current = ownEffects(actor, key)[0]?.changes?.[0]?.value;
    if (String(current) === String(feet)) continue;
    await replaceEffect(actor, key, effectB6(key, {
      name: `${featName}: ${s.label}`, description: `${s.label}: ${feet} feet.`,
      changes: [{ key: s.key, type: "upgrade", mode: 4, value: String(feet), priority: 20 }]
    }));
  }
}

export async function onItemChangedB6(item, options, userId) {
  const actor = item?.parent;
  if (!actor || actor.documentName !== "Actor" || globalThis.game?.user?.id !== userId) return;
  if (item.type !== "feat" || !(item.name in ITEM_TWEAKS_B6 || item.name in SPEEDS_B6)) return;
  await syncB6(actor);
}

/* ------------------------------------------------------------------ */
/* Fortress of Self: Lucid Awakening kept on a Critical                  */
/* ------------------------------------------------------------------ */

/** Set by Block 1's Lucid Awakening when it rerolls with Fortress of Self. */
export async function markFortressReroll(actor) {
  await setState(actor, { fortressAt: worldTime() });
}
export async function onCheckResolvedB6({ actor, type, degree } = {}) {
  if (!actor || type !== "save") return;
  const at = state(actor).fortressAt;
  if (at === null || at === undefined) return;
  await setState(actor, { fortressAt: null });
  if (!fortressKeepsUse(degree) || !featOf(actor, "Fortress of Self")) return;
  const lucid = abilityOf(actor, "Lucid Awakening");
  if (!lucid) return;
  await lucid.update({ "system.usesValue": Math.max(1, Number(lucid.system?.usesValue ?? 0)) });
  await card(actor, "Fortress of Self", [p(`A <strong>${esc(degree)}</strong> on the reroll: Lucid Awakening is not expended.`)]);
}

/* ------------------------------------------------------------------ */
/* Daily preparation                                                    */
/* ------------------------------------------------------------------ */

export async function onDailyPreparationB6({ actor } = {}) {
  if (!actor) return;
  // Good Enough!'s Success: "functions normally until your next daily preparations".
  const daily = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, "juryRigDaily")).map((e) => e.id);
  if (daily.length) await actor.deleteEmbeddedDocuments("ActiveEffect", daily);
  if (state(actor).forgotSpent) await setState(actor, { forgotSpent: 0 });
  await syncB6(actor);
}

/* ------------------------------------------------------------------ */
/* Use buttons                                                          */
/* ------------------------------------------------------------------ */

const GEAR_PACKS = Object.freeze(["trg-prime.gear", "trg-prime.weapons", "trg-prime.armour", "trg-prime.shields", "trg-dreams-and-shadows.ds-gear"]);

async function forgotIHadThis(actor) {
  const level = levelOf(actor);
  const spent = Number(state(actor).forgotSpent ?? 0);
  const left = forgotRemaining(level, spent);
  if (left <= 0) return warn(`Forgot I Had This: ${forgotCap(level)} gp of items already produced since your last daily preparation.`);
  const candidates = [];
  for (const id of GEAR_PACKS) {
    const pack = globalThis.game?.packs?.get(id);
    if (!pack) continue;
    const index = await pack.getIndex({ fields: ["system.price", "system.itemLevel", "system.material", "system.category", "type"] });
    for (const e of index) if (forgotItemAllowed({ name: e.name, type: e.type, system: e.system ?? {} }, { level, spent })) candidates.push([`${id}|${e._id}`, `${e.name} (${e.system?.price} gp)`]);
  }
  if (!candidates.length) return warn("Forgot I Had This: nothing in the gear compendiums fits what is left today.");
  candidates.sort((a, b) => a[1].localeCompare(b[1]));
  const pick = await h().chooseFromList("Forgot I Had This", `A mundane item worth no more than ${left} gp (1 minute)`, candidates);
  if (!pick) return false;
  const [packId, docId] = String(pick).split("|");
  const doc = await globalThis.game.packs.get(packId)?.getDocument(docId);
  if (!doc) return false;
  const data = doc.toObject();
  delete data._id;
  await actor.createEmbeddedDocuments("Item", [data]);
  const price = Number(data.system?.price ?? 0);
  await setState(actor, { forgotSpent: spent + price });
  await card(actor, "Forgot I Had This", [p(`After a minute's rummaging: <strong>${esc(data.name)}</strong> (${price} gp). ${forgotRemaining(level, spent + price)} gp left until your next daily preparation.`), p("<em>The GM may rule that it would not fit in your pack.</em>")]);
  return true;
}

async function wingbornGlide(actor) {
  if (actor.hasCondition?.("encumbered")) return warn("Wingborn Glide: not while Encumbered.");
  const speed = Number(actor.system?.combat?.movement?.land?.base ?? 0);
  await h().armMove?.(actor, { maxFeet: speed, speedKey: "", provokes: true, note: "Glide: descend at least 5 feet for every 10 feet of horizontal movement" }, "Wingborn Glide");
  await card(actor, "Wingborn Glide", [p(`Glide up to <strong>${speed} feet</strong> horizontally, descending at least 5 feet for every 10. You cannot climb or hover. If you reach the ground, you land safely and take no falling damage.`)]);
  return true;
}

async function strikeWith(actor, { label, apCost, extraPrecisionDice = 0, leap = 0 }) {
  const weapons = Array.from(actor.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped !== false && String(i.system?.attackMode ?? "melee") === "melee");
  if (!weapons.length) return warn(`${label}: no melee weapon equipped.`);
  const id = weapons.length === 1 ? weapons[0].id : await h().chooseFromList(label, "Strike with", weapons.map((w) => [w.id, w.name]));
  const weapon = weapons.find((w) => w.id === id);
  if (!weapon) return false;
  const combat = globalThis.game?.combat?.started;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (combat && ap < apCost) return warn(`${label}: ${apCost} AP required.`);
  if (combat) await actor.update({ "system.resources.ap.value": ap - apCost });
  if (leap) await h().armMove?.(actor, { maxFeet: leap, speedKey: "", provokes: true, note: "Leap toward an enemy" }, label);
  await h().rollWeaponAttack(actor, weapon, { apPaid: true, optionLabel: label, extraPrecisionDice });
  return true;
}

async function smallShadow(actor) {
  const target = globalThis.game?.user?.targets?.first?.()?.actor ?? null;
  if (!target) return warn("Small Shadow, Big Surprise: target the creature first.");
  const why = smallShadowRefusal({
    hidden: Boolean(actor.hasCondition?.("hidden") || actor.hasCondition?.("undetected") || actor.hasCondition?.("unnoticed")),
    ownSize: actor.system?.identity?.size, targetSize: target.system?.identity?.size, sizeRank
  });
  if (why) return warn(why);
  return strikeWith(actor, { label: "Small Shadow, Big Surprise", apCost: 2, extraPrecisionDice: 1 });
}

async function catNap(actor, item) {
  const now = worldTime();
  if (!catNapReady(item.getFlag?.(MODULE_ID, "catNapAt") ?? null, now)) return warn("Cat Nap: once per hour.");
  const max = Number(actor.system?.resources?.hp?.max ?? 0);
  const heal = await h().naturalHealingHP(max, 1);
  await item.setFlag(MODULE_ID, "catNapAt", now);
  if (heal > 0) await h().healActor(actor, heal, { magical: false });
  await card(actor, "Cat Nap", [p(`Ten minutes' nap: <strong>${heal} HP</strong> restored, an hour's rest's healing. Advance the clock 10 minutes. Ready again in ${CAT_NAP_SECONDS / 60} minutes of game time.`)]);
  return true;
}

async function adaptiveTechnique(actor) {
  const skills = Object.entries(actor.system?.skills ?? {}).filter(([, s]) => Number(s?.ranks ?? 0) >= 1);
  if (!skills.length) return warn("Adaptive Technique: you need a skill with at least 1 rank.");
  const key = await h().chooseFromList("Adaptive Technique", "Skill (at least 1 rank)", skills.map(([k, s]) => [k, s.label ?? k]));
  if (!key) return false;
  const combat = globalThis.game?.combat?.started;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (combat && ap < 1) return warn("Adaptive Technique: 1 AP required.");
  if (combat) await actor.update({ "system.resources.ap.value": ap - 1 });
  await replaceEffect(actor, "ds-adaptive", effectB6("ds-adaptive", {
    name: "Adaptive Technique (+2)", seconds: 12,
    description: "Adaptive Technique: +2 circumstance bonus to your next check with the chosen skill, when attempting it in a materially different way, until the end of your next turn.",
    conditionals: [{ kind: "modifier", value: 2, type: "circumstance", label: "Adaptive Technique", scope: "Your next check with this skill, attempted a materially different way", auto: false, oneShot: true, when: { checkTypes: ["skill"], subjects: [key] } }]
  }));
  await card(actor, "Adaptive Technique", [p(`+2 circumstance on your next ${esc(key)} check attempted a materially different way, until the end of your next turn (tick it on the check).`)]);
  return true;
}

async function shadowsWitness(actor) {
  const combat = globalThis.game?.combat?.started;
  const ap = Number(actor.system?.resources?.ap?.value ?? 0);
  if (combat && ap < 1) return warn("Shadow's Witness: 1 AP required.");
  if (combat) await actor.update({ "system.resources.ap.value": ap - 1 });
  await replaceEffect(actor, "ds-shadows-witness", effectB6("ds-shadows-witness", {
    name: "Shadow's Witness (+2)", seconds: 6,
    description: "Shadow's Witness: +2 circumstance bonus to Perception checks to locate hidden creatures or objects within 30 feet that cast a physical shadow, until the beginning of your next turn.",
    conditionals: [{ kind: "modifier", value: 2, type: "circumstance", label: "Shadow's Witness", scope: "Perception checks to locate hidden creatures or objects within 30 feet that cast a shadow", auto: false, when: { checkTypes: ["skill"], subjects: ["perception"] } }]
  }));
  await card(actor, "Shadow's Witness", [p("+2 circumstance to Perception checks to find hidden things within 30 feet that cast a shadow, until the beginning of your next turn (tick it on the check).")]);
  return true;
}

async function shatteredMind(actor, item) {
  if (Number(item.system?.usesValue ?? 0) <= 0) return warn("Shattered Mind: already used today.");
  const option = await h().chooseFromList("Shattered Mind", "You remember…", SHATTERED_MIND_OPTIONS.filter(([k]) => k !== "reroll").map(([k, l]) => [k, l]));
  if (!option) return false;
  if (option === "undead") {
    await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
    await card(actor, "Shattered Mind", [p("You remember an undead creature within 60 feet: the GM tells you its name (if known), type and vulnerabilities.")]);
    return true;
  }
  const tradition = String(actor.system?.magic?.tradition ?? "").trim().toLowerCase();
  const maxPP = Number(actor.system?.magic?.casterLevelValue ?? 0) + 1;
  const pack = globalThis.game?.packs?.get("trg-prime.spells");
  if (!pack || !tradition) return warn("Shattered Mind: you have no magical tradition to remember a spell from.");
  const index = await pack.getIndex({ fields: ["system.tradition", "system.ppCost", "system.category"] });
  const options = index.filter((e) => String(e.system?.tradition ?? "").toLowerCase() === tradition && Number(e.system?.ppCost ?? 0) <= maxPP)
    .map((e) => [e._id, `${e.name} (PP ${e.system?.ppCost ?? 0})`]).sort((a, b) => a[1].localeCompare(b[1]));
  const id = await h().chooseFromList("Shattered Mind", `A ${tradition} spell of PP ${maxPP} or less`, options);
  if (!id) return false;
  const doc = await pack.getDocument(id);
  const data = doc.toObject();
  delete data._id;
  data.system.prepared = true;
  data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { shatteredMind: true } };
  const [copy] = await actor.createEmbeddedDocuments("Item", [data]);
  await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
  try { await h().castSpell(actor, copy); } finally { if (actor.items.get(copy.id)) await actor.deleteEmbeddedDocuments("Item", [copy.id]); }
  return true;
}

export const B6_AUTOMATIONS = Object.freeze({
  "forgot i had this": { hint: "1 minute: produce a mundane item worth up to 10 gp × your Level (the same total until daily preparation).", use: (actor) => forgotIHadThis(actor) },
  "wingborn glide": { hint: "1 AP: glide up to your Speed, descending 5 feet every 10; land safely.", use: (actor) => wingbornGlide(actor) },
  "pouncing assault": { hint: "1 AP: leap 20 feet toward an enemy and Strike.", use: (actor) => strikeWith(actor, { label: "Pouncing Assault", apCost: 1, leap: 20 }) },
  "small shadow, big surprise": { hint: "2 AP: Strike a larger creature you are hidden from, +1d6 precision.", use: (actor) => smallShadow(actor) },
  "cat nap": { hint: "Once an hour: a 10-minute nap that heals what an hour's rest heals.", use: (actor, item) => catNap(actor, item) },
  "adaptive technique": { hint: "1 AP: +2 circumstance on your next check with a skill, tried a different way.", use: (actor) => adaptiveTechnique(actor) },
  "shadow's witness": { hint: "1 AP: +2 circumstance to Perception against shadow-casting hidden things within 30 feet.", use: (actor) => shadowsWitness(actor) },
  "shattered mind": { hint: "Once a day: cast a spell of your tradition you can cast, or remember an undead. (The Recall Knowledge reroll is offered on the check.)", use: (actor, item) => shatteredMind(actor, item) }
});

export const ROOST_COOLDOWN = ROOST_SECONDS;
