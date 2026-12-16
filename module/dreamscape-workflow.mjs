/**
 * Dreams & Shadows — Block 2a: the Dreamscape engine (Chapter 7), the
 * Foundry side. The rules are in dreamscape.mjs; the book's text in
 * block2a-text.mjs. Core 3.721.46's seams carry it:
 *   - registerDamageRoute: a blow, heal or Death critical meant for a dream
 *     token is answered here, on Dream HP, before temporary HP;
 *   - registerItemUseRefusal: a dream form uses no consumable, charged item or
 *     limited-use activation (Q7);
 *   - shownWhen: the Dream actions are on the sheet only in a Dreamscape;
 *   - flags["trg-prime"].restDenied: Dream Defeat or Backlash costs the rest (Q6).
 *
 * THE DREAM FORM (Graham's Q1): a linked token of the character on the
 * Dreamscape's scene. The character's flag `trg-dreams-and-shadows.dream`
 * holds { sceneId, tokenUuid, bodyTokenUuid, entry, hp, max, temp, lucid,
 * projectionDC, locks }. One actor, so what tells the dream from the body is
 * the TOKEN a blow is for (the core works it out on the applying client).
 *
 * Tokens are created and deleted on the GM's client (a player may not):
 * `asGM` runs an operation there through the module socket.
 */
import {
  MODULE_ID, SCENE_FLAG, STATE_FLAG, FORM_FLAG, DREAM_MADE_FLAG, SCALES, STABILITY,
  normaliseProfile, dreamscapeDC, hasProperty, holdsAuthority, shapeDC, shapeRefusal, shapeDuration,
  skillDC, dreamHPAtEntry, dreamDamage, dreamHeal, backlashPlan, bookDegree, projectionHolds, wakeOutcome,
  lawsRevealed, nextLaws, showsTest, showsLucid, showsWake, dreamOnlyEffects
} from "./dreamscape.mjs";
import { BOOK_B2A } from "./block2a-text.mjs";
import { dreamSpellModifiers, dreamSpellBonus, rerollFor, eclipseOf, atLeastSuccess, failed, CITADEL_DC } from "./block9b.mjs";
// BLOCK 11 (0.15.0): Chapter 9's items that the Dreamscape's own rolls read.
import { projectionModifiersB11, backlashDamageB11, petalOfferB11, archivistResistB11 } from "./block11-workflow.mjs";

const SYSTEM_ID = "trg-prime";
const SOCKET = `module.${MODULE_ID}`;
const KEEP_FLAG = "keep";

/* ------------------------------------------------------------------ */
/* Small helpers                                                         */
/* ------------------------------------------------------------------ */

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const worldTime = () => Number(globalThis.game?.time?.worldTime ?? 0);
function helpers() {
  const h = globalThis.game?.trgPrime?.modules?.helpers;
  if (!h) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return h;
}
const isActiveGM = () => Boolean(game.user?.isGM && (!game.users?.activeGM || game.users.activeGM === game.user));

export function stateOf(actor) {
  const s = actor?.getFlag?.(MODULE_ID, STATE_FLAG);
  return s && typeof s === "object" && s.sceneId ? s : null;
}
export function profileOf(scene) {
  return normaliseProfile(scene?.getFlag?.(MODULE_ID, SCENE_FLAG) ?? null);
}
const sceneOf = (state) => (state ? game.scenes?.get(state.sceneId) ?? null : null);
const profileFor = (actor) => profileOf(sceneOf(stateOf(actor)));
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => String(i.name).trim().toLowerCase() === name.toLowerCase()) ?? null;

async function card(actor, title, lines, { whisperGM = false, whisperOwners = false } = {}) {
  if (!lines.length) return null;
  const data = {
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header>${lines.join("")}</div>`
  };
  if (whisperGM) data.whisper = ChatMessage.getWhisperRecipients("GM").map((u) => u.id);
  if (whisperOwners) {
    const owners = game.users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
    data.whisper = owners;
  }
  return ChatMessage.create(data);
}

async function setState(actor, next) {
  if (next) return actor.setFlag(MODULE_ID, STATE_FLAG, next);
  return actor.unsetFlag(MODULE_ID, STATE_FLAG);
}
async function patchState(actor, patch) {
  const s = stateOf(actor);
  if (!s) return null;
  const next = { ...s, ...patch };
  if (actor.isOwner) await setState(actor, next);
  else await asGM("patchState", { actorUuid: actor.uuid, patch });
  return next;
}

/** The end of "your next turn": the round after this one, or six seconds out of combat. */
function untilNextTurnEnd() {
  const c = game.combat;
  return c?.started ? { combatId: c.id, round: Number(c.round) + 1 } : { at: worldTime() + 6 };
}
function lockHolds(lock) {
  if (!lock) return false;
  if (lock.combatId) {
    const c = game.combats?.get(lock.combatId);
    return Boolean(c?.started && Number(c.round) <= Number(lock.round));
  }
  return worldTime() < Number(lock.at ?? 0);
}

/* ------------------------------------------------------------------ */
/* The GM's operations, over the socket                                  */
/* ------------------------------------------------------------------ */

const pending = new Map();
const GM_OPS = {
  enter: async ({ tokenUuid, actorUuid, sceneId, entry, lucid, projectionDC, source }) => {
    const token = tokenUuid ? await fromUuid(tokenUuid) : null;
    const actor = token?.actor ?? (actorUuid ? await fromUuid(actorUuid) : null);
    return enterDreamscapeHere(actor, token, game.scenes.get(sceneId), { entry, lucid, projectionDC, source });
  },
  leave: async ({ actorUuid, reason, defeat }) => leaveDreamscapeHere(await fromUuid(actorUuid), { reason, defeat }),
  move: async ({ actorUuid, sceneId, critical }) => moveDreamFormHere(await fromUuid(actorUuid), game.scenes.get(sceneId), { critical }),
  patchState: async ({ actorUuid, patch }) => {
    const actor = await fromUuid(actorUuid);
    const s = stateOf(actor);
    if (s) await setState(actor, { ...s, ...patch });
    return true;
  },
  discoverLaws: async ({ sceneId, indices, actorId }) => {
    const scene = game.scenes.get(sceneId);
    const raw = foundry.utils.deepClone(scene?.getFlag(MODULE_ID, SCENE_FLAG) ?? null);
    const profile = normaliseProfile(raw);
    if (!profile) return false;
    for (const i of indices) if (profile.laws[i] && !profile.laws[i].discoveredBy.includes(actorId)) profile.laws[i].discoveredBy.push(actorId);
    await scene.setFlag(MODULE_ID, SCENE_FLAG, { ...raw, laws: profile.laws });
    return true;
  }
};

/** Another block's operation for the GM's client (Block 7c's Flick-Trap Improviser). */
export function registerGMOp(op, fn) {
  if (typeof fn === "function" && !GM_OPS[op]) GM_OPS[op] = fn;
}

export async function asGM(op, data) {
  if (game.user.isGM) return GM_OPS[op](data);
  if (!game.users.activeGM) {
    ui.notifications.warn("Dreams & Shadows: the GM must be connected for this.");
    return null;
  }
  const id = foundry.utils.randomID();
  return new Promise((resolve) => {
    pending.set(id, resolve);
    game.socket.emit(SOCKET, { op, data, id, from: game.user.id });
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); resolve(null); } }, 15000);
  });
}

export function listenSocket() {
  game.socket.on(SOCKET, async (msg) => {
    if (msg?.reply) {
      if (msg.to !== game.user.id) return;
      const done = pending.get(msg.id);
      if (done) { pending.delete(msg.id); done(msg.result ?? null); }
      return;
    }
    if (!isActiveGM() || !GM_OPS[msg?.op]) return;
    let result = null;
    try { result = await GM_OPS[msg.op](msg.data ?? {}); } catch (err) { console.error(`Dreams & Shadows | ${msg.op}`, err); }
    game.socket.emit(SOCKET, { reply: true, id: msg.id, to: msg.from, result: result === undefined ? null : JSON.parse(JSON.stringify(result ?? null)) });
  });
}

/* ------------------------------------------------------------------ */
/* Entering, leaving, moving                                             */
/* ------------------------------------------------------------------ */

function dreamTokenName(actor, state) {
  return `${actor.name} (Dream ${state.hp}/${state.max}${state.temp ? ` +${state.temp}` : ""})`;
}

function entryPoint(scene, index) {
  const d = scene.dimensions;
  const g = Number(scene.grid?.size ?? 100);
  return { x: Math.round(d.sceneX + d.sceneWidth / 2 - g / 2 + (index % 4) * g), y: Math.round(d.sceneY + d.sceneHeight / 2 - g / 2 + Math.floor(index / 4) * g) };
}

/**
 * ENTER (GM). Mental or Projected: a linked dream token on the Dreamscape's
 * scene, Dream HP from the body, Lucid at once for Dream Awareness or a
 * Dreamscape whose participants "count as Lucid". Physical: the token itself
 * crosses, and its consequences are real.
 */
async function enterDreamscapeHere(actor, bodyToken, scene, { entry = "mental", lucid = undefined, projectionDC = null, source = "" } = {}) {
  const profile = profileOf(scene);
  if (!actor || !profile) return { refused: "That scene is not a Dreamscape." };
  if (stateOf(actor)) return { refused: `${actor.name} is already in a Dreamscape.` };
  if (profile.entry.length && !profile.entry.includes(entry)) return { refused: `${profile.name} cannot be entered by ${entry} entry.` };
  const index = scene.tokens.size;
  const at = entryPoint(scene, index);
  const base = (bodyToken ?? actor.prototypeToken).toObject();
  delete base._id;
  const autoLucid = profile.allLucid || Boolean(own(actor, "Dream Awareness"));
  const lines = [];

  if (entry === "physical") {
    const [made] = await scene.createEmbeddedDocuments("Token", [{ ...base, ...at, actorLink: true, flags: { ...(base.flags ?? {}), [MODULE_ID]: { [FORM_FLAG]: { actorUuid: actor.uuid, physical: true } } } }]);
    const from = bodyToken ? { sceneId: bodyToken.parent?.id ?? null, x: bodyToken.x, y: bodyToken.y } : null;
    if (bodyToken) await bodyToken.delete();
    await setState(actor, { sceneId: scene.id, tokenUuid: made.uuid, entry, lucid: lucid ?? autoLucid, from, source, locks: {} });
    lines.push(p(`<strong>Physical Entry</strong> into <em>${esc(profile.name)}</em>: ${esc(actor.name)} and everything carried cross the boundary. Damage, expended equipment and death are real.`));
  } else {
    const state = { sceneId: scene.id, entry, ...dreamHPAtEntry(actor.system?.resources?.hp), lucid: lucid ?? autoLucid, bodyTokenUuid: bodyToken?.uuid ?? "", projectionDC: projectionDC ?? null, source, locks: {}, enteredAt: worldTime() };
    const [made] = await scene.createEmbeddedDocuments("Token", [{
      ...base, ...at, actorLink: true, name: dreamTokenName(actor, state),
      flags: { ...(base.flags ?? {}), [MODULE_ID]: { [FORM_FLAG]: { actorUuid: actor.uuid } } }
    }]);
    state.tokenUuid = made.uuid;
    await setState(actor, state);
    if (entry === "projected") {
      await actor.createEmbeddedDocuments("ActiveEffect", [{
        name: "Projecting", img: "icons/svg/daze.svg",
        description: "Projected Entry: the physical body is Unaware of its surroundings and cannot take normal actions while the projection is maintained, and is Flat-Footed. If the body takes damage, a Level-based Will save keeps the projection (Success or better). Ends when the projection does.",
        flags: { [MODULE_ID]: { [KEEP_FLAG]: true, projecting: true } }
      }]);
      // Q5, confirmed by Graham on 12 December 2026 knowing the cost: the body
      // is Flat-Footed. With a linked dream form (Q1) the condition is on the
      // character, so the dream form is Flat-Footed too. Laid after the dream
      // state exists, so it is marked as the dream's and ends with the
      // projection; one the character already had is left as it was.
      await helpers().applyConditionTagsTo(actor, [{ key: "flatFooted", label: "Flat-Footed" }]);
    }
    if (entry === "projected") lines.push(p("<strong>Projecting:</strong> the body is Unaware and cannot take normal actions, and is <strong>Flat-Footed</strong> (shared with the dream form, as one linked character) until the projection ends."));
    lines.push(p(`<strong>${entry === "projected" ? "Projected" : "Mental"} Entry</strong> into <em>${esc(profile.name)}</em> (Level ${profile.level}, DC ${dreamscapeDC(profile)}, ${esc(profile.stability)}). A dream form appears with <strong>${state.hp}/${state.max} Dream HP</strong>${state.temp ? ` and ${state.temp} Dream Temporary HP` : ""}; the body stays behind.`));
    if (state.lucid) lines.push(p(profile.allLucid ? "Everyone here counts as <strong>Lucid</strong>." : own(actor, "Dream Awareness") ? "<strong>Dream Awareness:</strong> Lucid at once." : "<strong>Lucid</strong> on entering (the entering effect says so)."));
    else lines.push(p("Not Lucid: <em>Test the Dream</em> (Actions tab) to question it."));
  }
  await card(actor, `Enters ${profile.name}`, lines);
  return { ok: true };
}

/** LEAVE (GM): the dream form goes, dream-only conditions end, Dream HP cease to exist. */
async function leaveDreamscapeHere(actor, { reason = "", defeat = false } = {}) {
  const state = stateOf(actor);
  if (!actor || !state) return false;
  const profile = profileOf(sceneOf(state));
  const token = state.tokenUuid ? await fromUuid(state.tokenUuid) : null;
  if (state.entry === "physical") {
    // Only a collapse expels a physical entrant; the profile says where it goes.
    if (token) await token.delete();
    await setState(actor, null);
    await card(actor, `Leaves ${profile?.name ?? "the Dreamscape"}`, [p(esc(reason || "Physical entrant removed.")), profile?.collapse ? p(`<strong>Collapse:</strong> ${esc(profile.collapse)}`) : ""].filter(Boolean), { whisperGM: true });
    return true;
  }
  if (token) await token.delete();
  const dreamMade = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, DREAM_MADE_FLAG)).map((e) => e.id);
  const projecting = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, "projecting")).map((e) => e.id);
  if (dreamMade.length || projecting.length) await actor.deleteEmbeddedDocuments("ActiveEffect", [...dreamMade, ...projecting]);
  await setState(actor, null);
  const lines = [p(esc(reason || "The dream form is gone."))];
  if (dreamMade.length) lines.push(p(`Conditions made only in the dream end (${dreamMade.length}).`));
  if (defeat) {
    lines.push(p("<strong>Dream Defeat:</strong> no Dying; expelled from the Dreamscape. Physical HP are unchanged."));
    if (state.entry === "mental") await denyRest(actor, "Dream Defeat during this sleep");
    if (hasProperty(profile, "nightmare")) await nightmareBacklash(actor, profile, lines);
    if (profile?.wakingConsequence) lines.push(p(`<strong>Waking consequence:</strong> ${esc(profile.wakingConsequence)}`));
  }
  await card(actor, defeat ? "Dream Defeat" : `Leaves ${profile?.name ?? "the Dreamscape"}`, lines);
  return true;
}

/** MOVE (GM): through a Dream Connection into another Dreamscape, Dream HP kept, Lucidity lost unless kept. */
async function moveDreamFormHere(actor, scene, { critical = false } = {}) {
  const state = stateOf(actor);
  const profile = profileOf(scene);
  if (!state || !profile || state.entry === "physical") return false;
  const old = state.tokenUuid ? await fromUuid(state.tokenUuid) : null;
  const base = (old ?? actor.prototypeToken).toObject();
  delete base._id;
  const lucid = profile.allLucid || Boolean(own(actor, "Dream Awareness"));
  const next = { ...state, sceneId: scene.id, lucid, locks: {} };
  const [made] = await scene.createEmbeddedDocuments("Token", [{ ...base, ...entryPoint(scene, scene.tokens.size), name: dreamTokenName(actor, next) }]);
  if (old) await old.delete();
  await setState(actor, { ...next, tokenUuid: made.uuid });
  await card(actor, `Follows into ${profile.name}`, [p(`The dream form arrives in <em>${esc(profile.name)}</em> with its Dream HP.${critical ? " It knows the destination's nature before it fully manifests." : ""}${lucid ? "" : " Not Lucid here."}`)]);
  return true;
}

export async function enterDreamscape(actor, bodyToken, scene, options = {}) {
  const out = await asGM("enter", { tokenUuid: bodyToken?.uuid ?? "", actorUuid: actor?.uuid ?? "", sceneId: scene?.id, ...options });
  if (out?.refused) ui.notifications.warn(out.refused);
  return out;
}
export const leaveDreamscape = (actor, options = {}) => asGM("leave", { actorUuid: actor.uuid, ...options });

async function denyRest(actor, reason) {
  // One sleep, one lost rest: Dream Defeat and its Backlash share it.
  if (Array.from(actor.effects ?? []).some((e) => e.flags?.[SYSTEM_ID]?.restDenied)) return;
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: "No Rest Benefit", img: "icons/svg/sleep.svg",
    description: `${reason}: "A creature suffering Dream Defeat or Nightmare Backlash does not receive the benefits of the sleep during which the event occurred." Spent by the next rest.`,
    flags: { [SYSTEM_ID]: { restDenied: reason }, [MODULE_ID]: { [KEEP_FLAG]: true } }
  }]);
}

/* ------------------------------------------------------------------ */
/* Nightmare Backlash                                                    */
/* ------------------------------------------------------------------ */

async function nightmareBacklash(actor, profile, lines) {
  const dc = dreamscapeDC(profile);
  const modifiers = [...(actor.system?.combat?.saves?.will?.checkModifiers ?? [{ label: "Will save", value: Number(actor.system?.combat?.saves?.will?.total ?? 0), type: "untyped" }])];
  if (own(actor, "Wakeful Mind")) modifiers.push({ label: "Wakeful Mind", value: 2, type: "circumstance" });
  // BLOCK 7a (0.8.0): Oneiric Resolve's +2 against Nightmare Backlash.
  if (own(actor, "Oneiric Resolve")) modifiers.push({ label: "Oneiric Resolve", value: 2, type: "circumstance" });
  // BLOCK 9b: Roots of Remembrance, "to any Nightmare Backlash saving throw arising from that defeat".
  modifiers.push(...spellMods(actor, "backlash"));
  const save = await helpers().rollCheck({ actor, type: "save", subject: "will", label: "Nightmare Backlash — Will Save", dc, modifiers });
  let degree = bookDegree(save?.outcome?.degree);
  // BLOCK 11: the Petal of the Waking Star — a failed save rerolled, the better of the two standing.
  if (failed(degree)) {
    const petal = await petalOfferB11(actor);
    if (petal) {
      const again = await helpers().rollCheck({ actor, type: "save", subject: "will", label: `Nightmare Backlash — Will Save (${petal.label})`, dc, modifiers });
      const was = degree;
      degree = bookDegree(petal.better(degree, bookDegree(again?.outcome?.degree)));
      lines.push(p(`<strong>${esc(petal.label)}:</strong> rerolled; the better result stands (${esc(was)} → ${esc(degree)}). The petal is spent.`));
    }
  }
  const plan = backlashPlan(degree, profile.level);
  lines.push(p(`<strong>Nightmare Backlash</strong> (Will DC ${dc}): ${esc(BOOK_B2A.ladders.nightmareBacklash.outcomes[degree] ?? degree)}`));
  if (!plan) return;
  if (plan.formula) {
    const roll = await new Roll(plan.formula).evaluate();
    // BLOCK 11: the Bracelet of the Waking Pulse (−2d6, 1/day) and the Potion of the Second Breath (−10, once).
    const reduced = await backlashDamageB11(actor, roll.total);
    lines.push(...reduced.lines);
    if (reduced.amount > 0) await helpers().applyTypedDamage(actor, { amount: reduced.amount, type: "mental", dr: null, naturalArmourDr: null, sourceName: `${profile.name} (Nightmare Backlash)` });
    lines.push(p(`${reduced.amount} mental damage (${esc(plan.formula)}${reduced.amount !== roll.total ? `, ${roll.total} rolled` : ""}), genuine damage to the waking creature. No Critical Injury.`));
  }
  const tags = [];
  if (plan.frightened) tags.push({ key: "frightened", label: "Frightened", value: plan.frightened });
  if (plan.fatigued) tags.push({ key: "fatigued", label: "Fatigued", value: Number(actor.getConditionValue?.("fatigued") ?? 0) + plan.fatigued });
  if (tags.length) await helpers().applyConditionTagsTo(actor, tags);
  if (degree !== "critical") await denyRest(actor, "Nightmare Backlash during this sleep");
}

/* ------------------------------------------------------------------ */
/* The damage route (core 3.721.46, seams D1 and D2)                      */
/* ------------------------------------------------------------------ */

const claimsToken = (actor, ctx) => {
  const s = stateOf(actor);
  return Boolean(s && s.entry !== "physical" && ctx?.tokenUuid && ctx.tokenUuid === s.tokenUuid);
};

async function writeDreamHP(actor, state, patch) {
  const next = { ...state, ...patch };
  await setState(actor, next);
  const token = next.tokenUuid ? await fromUuid(next.tokenUuid) : null;
  if (token?.isOwner) await token.update({ name: dreamTokenName(actor, next) });
  return next;
}

export const DREAM_ROUTE = {
  claims: (actor, ctx) => claimsToken(actor, ctx),
  async damage(actor, amount) {
    const state = stateOf(actor);
    const profile = profileFor(actor);
    if (profile?.noCombat) {
      await card(actor, "No dream combat", [p(`${esc(profile.name)} does not use dream combat or Dream HP: the blow does nothing.`)]);
      return { newHP: state.hp, case: "dream-no-combat" };
    }
    // BLOCK 7a (0.8.0): a Nightmare Warden may Stand Between (before) or hold the form with Dreamguard (at 0).
    const B7 = await import("./block7a-workflow.mjs");
    const left = await B7.beforeDreamDamage(actor, amount, state);
    const out = dreamDamage(state, left);
    if (out.defeated && await B7.dreamguardHolds(actor, state, profile)) {
      await writeDreamHP(actor, state, { hp: 1, temp: out.temp });
      return { newHP: 1, case: "dream-hit" };
    }
    // BLOCK 9b: Dreamward Covenant — a Reaction to stay at 1 Dream HP; the spell then ends for this creature.
    if (out.defeated && await (await import("./block9b-workflow.mjs")).covenantHolds(actor)) {
      await writeDreamHP(actor, state, { hp: 1, temp: out.temp });
      return { newHP: 1, case: "dream-hit" };
    }
    await writeDreamHP(actor, state, { hp: out.hp, temp: out.temp });
    if (out.defeated) await leaveDreamscape(actor, { defeat: true, reason: `${actor.name}'s dream form falls to 0 Dream HP.` });
    return { newHP: out.hp, case: out.defeated ? "dream-defeat" : "dream-hit" };
  },
  async heal(actor, amount) {
    const state = stateOf(actor);
    const out = dreamHeal(state, amount);
    await writeDreamHP(actor, state, { hp: out.hp });
    return out.healed;
  },
  async death(actor) {
    const state = stateOf(actor);
    await writeDreamHP(actor, state, { hp: 0, temp: 0 });
    await leaveDreamscape(actor, { defeat: true, reason: `An effect would kill ${actor.name}'s dream form outright: 0 Dream HP instead.` });
    return { handled: true, line: `<strong>${esc(actor.name)}'s dream form</strong> is reduced to 0 Dream HP and suffers Dream Defeat instead of dying.` };
  }
};

/** Q7: "consumables, charged items, limited-use activations … cannot be used". */
export function dreamItemRefusal(actor, item = null) {
  const s = stateOf(actor);
  if (!s || s.entry === "physical") return "";
  // BLOCK 11 (0.15.0): "An entry that explicitly permits an activation through Reflected Gear is an exception;
  // using it expends the actual item or its real use" (Chapter 9) — the Crown, the Bead, the Thread, the Archivist's Last Word.
  if (item?.flags?.[MODULE_ID]?.reflectedGear === true) return "";
  return "a dream form's Reflected Gear does not duplicate consumables, charged items or limited-use activations (Chapter 7)";
}

/* ------------------------------------------------------------------ */
/* What happens to the body, and to the dream's leftovers                */
/* ------------------------------------------------------------------ */

/** The body was struck: at 0 HP the connection ends; a projection must hold (Will save). */
export async function onDamageApplied({ actor, amount, tokenUuid, routed }) {
  const state = stateOf(actor);
  if (!state || state.entry === "physical" || !(amount > 0) || routed) return;
  // The core's own answer to "which token" (3.721.46), not a fresh guess.
  if (tokenUuid && tokenUuid === state.tokenUuid) return;
  const hp = Number(actor.system?.resources?.hp?.value ?? 0);
  if (hp <= 0) {
    await leaveDreamscape(actor, { reason: `${actor.name}'s body falls to 0 HP: the dream connection ends at once, and the normal Death & Dying rules apply.` });
    return;
  }
  if (state.entry !== "projected") return;
  const profile = profileFor(actor);
  const dc = Number(state.projectionDC ?? dreamscapeDC(profile));
  // BLOCK 11: Anchorstitch's +2 resistance, from the armour the body wears.
  const anchor = await projectionModifiersB11(actor);
  const projectionMods = anchor.length ? [...(actor.system?.combat?.saves?.will?.checkModifiers ?? [{ label: "Will save", value: Number(actor.system?.combat?.saves?.will?.total ?? 0), type: "untyped" }]), ...anchor] : undefined;
  const save = await helpers().rollCheck({ actor, type: "save", subject: "will", label: "Projection — Will Save (the body is struck)", dc, ...(projectionMods ? { modifiers: projectionMods } : {}) });
  const degree = bookDegree(save?.outcome?.degree);
  if (projectionHolds(degree)) await card(actor, "Projection held", [p(`The body is struck; the projection is maintained (Will DC ${dc}).`)]);
  else await leaveDreamscape(actor, { reason: `The body is struck and the projection ends (Will DC ${dc}, ${degree}).` });
}

/** Effects made while dreaming are the dream's (unless kept), and end on leaving. */
export async function onEffectCreated(effect) {
  if (!isActiveGM()) return;
  const actor = effect?.parent;
  if (!(actor instanceof Actor)) return;
  const state = stateOf(actor);
  if (!dreamOnlyEffects(state) || effect.getFlag(MODULE_ID, KEEP_FLAG)) return;
  await effect.setFlag(MODULE_ID, DREAM_MADE_FLAG, true);
}

/** "Ordinary ammunition … is not deducted": nothing a dream form spends leaves the real stack. */
export function onPreUpdateItem(item, changes) {
  const actor = item?.parent;
  const state = stateOf(actor);
  if (!dreamOnlyEffects(state)) return true;
  const next = foundry.utils.getProperty(changes, "system.quantity");
  if (next === undefined) return true;
  const before = Number(item.system?.quantity ?? 0);
  if (Number(next) < before) {
    ui.notifications.info(`${item.name}: a dream form's Reflected Gear is not deducted from the real stack.`);
    return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* The actions                                                           */
/* ------------------------------------------------------------------ */

const outcomeLine = (key, degree) => p(`<strong>${esc(degree)}:</strong> ${esc(BOOK_B2A.actions[key].outcomes[degree] ?? "")}`);

/** Refuse before anything is spent: the action's requirements. */
export function onActionAttempt(attempt) {
  const key = String(attempt?.action?.key ?? "");
  if (!DREAM_ACTION_KEYS.includes(key)) return true;
  const actor = attempt.actor;
  const state = stateOf(actor);
  const profile = profileFor(actor);
  const refuse = (why) => { ui.notifications.warn(`${attempt.action.name}: ${why}.`); return false; };
  if (!state || !profile) return refuse("you are not in a Dreamscape");
  if (key === "dsTestTheDream") {
    if (state.lucid) return refuse("you are already Lucid");
    if (lockHolds(state.locks?.test)) return refuse("your mind rationalised the contradictions; you cannot Test the Dream again yet");
  } else if (!state.lucid) return refuse("you are not Lucid (Test the Dream first)");
  if (key === "dsShapeTheDream" && profile.noShaping) return refuse(`${profile.name} does not permit Shape the Dream`);
  if (key === "dsShapeTheDream" && lockHolds(state.locks?.shape)) return refuse("the Dreamscape twisted your last intention; you cannot Shape the Dream until the end of your next turn");
  if (key === "dsWakeYourself") {
    if (state.entry === "physical") return refuse("you entered physically; only an Exit takes you out");
    if (lockHolds(state.locks?.wake)) return refuse("the Dreamscape drew you deeper; you cannot Wake Yourself until the end of your next turn");
  }
  return true;
}

export async function onActionResolved({ actor, action, noCheck } = {}) {
  const key = String(action?.key ?? "");
  if (!noCheck || !DREAM_ACTION_KEYS.includes(key)) return;
  const state = stateOf(actor);
  const profile = profileFor(actor);
  if (!state || !profile) return;
  if (key === "dsTestTheDream") return testTheDream(actor, state, profile);
  if (key === "dsShapeTheDream") return shapeTheDream(actor, state, profile);
  if (key === "dsDiscernDreamLaw") return discernDreamLaw(actor, state, profile);
  if (key === "dsWakeYourself") return wakeYourself(actor, state, profile);
}

/**
 * The action's dialog. The core has already posted the action's card and
 * charged its AP when the button was pressed; closing the dialog without
 * rolling gives the AP back (core refundActionCost) and says so.
 */
async function ask(title, content, actor = null, apCost = "") {
  const form = await foundry.applications.api.DialogV2.prompt({
    window: { title }, content, rejectClose: false,
    ok: { label: "Roll", callback: (event, button) => Object.fromEntries(new FormData(button.form).entries()) }
  });
  if (!form && actor) {
    try {
      const { refundActionCost } = await import(`/systems/${SYSTEM_ID}/module/combat/action-points-workflow.mjs`);
      await refundActionCost(actor, apCost);
    } catch (err) { console.warn("Dreams & Shadows | AP refund", err); }
    ui.notifications.info(`${title} cancelled${apCost ? `: its ${apCost} AP are refunded` : ""}.`);
  }
  return form;
}

async function testTheDream(actor, state, profile, extra = null) {
  const form = await ask(extra ? `Test the Dream (${extra.label})` : "Test the Dream", `<p>Mental Focus against the Dreamscape DC (${dreamscapeDC(profile)}).${extra ? ` <strong>${esc(extra.label)}:</strong> 0 AP${extra.value ? `, +${extra.value}` : ""}.` : ""}</p>
    <label style="display:block"><input type="checkbox" name="told"> A creature I trust told me I am dreaming, or I witnessed something that contradicts my memories (+2 circumstance)</label>`, actor, extra ? "" : "1");
  if (!form) return;
  const modifiers = skillModifiers(actor, "mentalFocus");
  if (form.told) modifiers.push({ label: "Told or contradicted", value: 2, type: "circumstance" });
  if (extra?.value) modifiers.push({ label: extra.label, value: extra.value, type: extra.type ?? "circumstance" });
  // BLOCK 9b: Dreamkeeper's Blessing (the first Test the Dream in each Dreamscape) and any other spell's bonus.
  modifiers.push(...spellMods(actor, "testTheDream", { firstDone: Boolean(state.testedOnce) }));
  const check = await helpers().rollCheck({ actor, type: "skill", subject: "mentalFocus", label: "Test the Dream — Mental Focus", dc: dreamscapeDC(profile), modifiers });
  const degree = bookDegree(check?.outcome?.degree);
  if (!state.testedOnce) await patchState(actor, { testedOnce: true });
  const lines = [outcomeLine("testTheDream", degree)];
  if (degree === "critical" || degree === "success") {
    await patchState(actor, { lucid: true });
    lines.push(p("<strong>Lucid</strong> until you leave this Dreamscape."));
    if (degree === "critical") lines.push(p("The GM tells you one immediately relevant peculiarity of the Dreamscape."));
  } else if (degree === "partial") {
    await helpers().addPendingModifier(actor, { value: 2, type: "circumstance", label: "Test the Dream (Partial)", scope: "your next Test the Dream before the end of your next turn", oneShot: true });
    lines.push(p("+2 circumstance on your next Test the Dream: ticked on that check."));
  } else if (degree === "fumble") {
    const wakeful = Boolean(own(actor, "Wakeful Mind"));
    await patchState(actor, { locks: { ...(state.locks ?? {}), test: wakeful ? untilNextTurnEnd() : { at: worldTime() + 60 } } });
    lines.push(p(wakeful ? "<strong>Wakeful Mind:</strong> you may Test the Dream again after the end of your next turn." : "No Test the Dream for 1 minute, unless something dramatically changes."));
  }
  await card(actor, "Test the Dream", lines);
}

/**
 * BLOCK 7a (0.8.0): a Test the Dream for 0 AP with a bonus — Lucid Instinct on
 * entering, Lucid Guide (which also allows it after a Fumble's lockout).
 */
export async function freeTestTheDream(actor, { label = "", value = 2, ignoreLock = false } = {}) {
  const state = stateOf(actor);
  const profile = profileFor(actor);
  if (!state || !profile) return ui.notifications.warn("Test the Dream: you are not in a Dreamscape.");
  if (state.lucid) return ui.notifications.warn("Test the Dream: you are already Lucid.");
  if (!ignoreLock && lockHolds(state.locks?.test)) return ui.notifications.warn("Test the Dream: you cannot Test the Dream again yet.");
  return testTheDream(actor, state, profile, { label, value });
}

/*
 * BLOCK 9b (0.13.0): the Grimoire's dream spells reach these actions through
 * Active Effects flagged `b9b` (see block9b.mjs): a status bonus, a once-only
 * reroll, Eclipse of Authority's grip. `spellMods` adds the bonus to a roll;
 * `offerReroll` asks the creature (on its owner's client) whether to spend
 * the reroll, and spends it.
 */
const spellMods = (actor, on, opts) => dreamSpellModifiers(actor?.effects, on, opts);
async function offerReroll(asker, on, question) {
  const r = rerollFor(asker?.effects, on);
  if (!r) return null;
  const out = await helpers().askReactor(asker, { title: r.label, content: `<p>${question}</p>`, step: "ds-b9b-yes", data: {} });
  if (out?.answer !== "yes") return null;
  const eff = asker.effects.get(r.effectId);
  if (eff) {
    // A spell whose whole point was the reroll (Thread of Return) ends with it; one that also gives a bonus
    // (Citadel of the Mind) stays, its reroll marked spent.
    if (!(eff.getFlag(MODULE_ID, "b9b")?.mods?.length)) await eff.delete();
    else await eff.update({ [`flags.${MODULE_ID}.b9b.reroll.spent`]: true });
  }
  return r;
}

function skillModifiers(actor, key) {
  const skill = actor.system?.skills?.[key];
  return [...(skill?.checkModifiers ?? [{ label: skill?.label ?? key, value: Number(skill?.total ?? 0), type: "untyped" }])];
}

async function shapeTheDream(actor, state, profile, opts = {}) {
  const authority = holdsAuthority(profile, actor);
  // BLOCK 11: the Crown of the Unwritten Law — one Fundamental alteration of a Dream Law without Authority
  // (no Authority bonus unless held; at most 1 minute even on a Critical).
  const fundamental = authority || opts.fundamentalLaw === true;
  // BLOCK 9b: Eclipse of Authority takes Authority's +2 away (Authority itself stays).
  const eclipse = eclipseOf(actor.effects);
  const authorityBonus = authority && !eclipse.noAuthorityBonus;
  // BLOCK 9b: Dream Forge allows only the scales it names (Practical, or Major with its warp).
  const allowed = Array.isArray(opts.scales) ? opts.scales : Object.keys(SCALES);
  const first = allowed.find((k) => SCALES[k]) ?? "subtle";
  const options = Object.entries(SCALES).filter(([k]) => allowed.includes(k)).map(([k, s]) => `<label style="display:block"><input type="radio" name="scale" value="${k}" ${k === first ? "checked" : ""} ${s.authorityOnly && !fundamental ? "disabled" : ""}> <strong>${s.label} (+${s.modifier})</strong>${s.authorityOnly && !fundamental ? " — Dream Authority only" : s.authorityOnly && !authority ? " — a Dream Law only (the Crown)" : ""}</label>`).join("");
  const title = opts.label ? `Shape the Dream (${opts.label})` : "Shape the Dream";
  const form = await ask(title, `<p>Dreamscape DC ${dreamscapeDC(profile)}, ${esc(profile.stability)} (${STABILITY[profile.stability] >= 0 ? "+" : ""}${STABILITY[profile.stability]}).${authorityBonus ? " You hold <strong>Dream Authority</strong> (+2 circumstance)." : authority ? " You hold Dream Authority, but <strong>Eclipse of Authority</strong> denies its +2." : ""}${opts.bonus ? ` <strong>${esc(opts.label)}:</strong> +${opts.bonus} status.` : ""}</p>${options}
    <label style="display:block;margin-top:6px">The change you describe<input type="text" name="change" style="width:100%"></label>`, actor, opts.apCost ?? "2");
  if (!form) return;
  const why = shapeRefusal(profile, form.scale, { authority: fundamental, lucid: state.lucid });
  if (why) { ui.notifications.warn(`Shape the Dream: ${why}.`); return; }

  // RESIST SHAPING, before the roll: every other creature here with Authority.
  const resistDCs = [];
  const resistLines = [];
  const resisters = [];
  for (const other of dreamersIn(state.sceneId)) {
    if (other === actor || !stateOf(other)?.lucid) continue;
    // BLOCK 11: The Archivist's Last Word — Resist Shaping a Fundamental alteration without Authority (Reaction, 1/hour).
    const archivist = !holdsAuthority(profile, other) && SCALES[form.scale]?.authorityOnly ? await archivistResistB11(other) : null;
    if (!holdsAuthority(profile, other) && !archivist) continue;
    // BLOCK 9b: Eclipse of Authority (Failure or worse): no Resist Shaping until the caster's next turn.
    if (eclipseOf(other.effects).noResist) continue;
    const out = await helpers().askReactor(other, {
      title: archivist ? "Resist Shaping (The Archivist's Last Word)" : "Resist Shaping",
      content: `<p>${esc(actor.name)} attempts to Shape the Dream (${esc(SCALES[form.scale].label)}${form.change ? `: ${esc(form.change)}` : ""}). Spend your Reaction to Resist Shaping? Their DC becomes the higher of the modified Dreamscape DC or your Mental Focus DC.${archivist ? " <strong>The Archivist's Last Word</strong> lets you resist without Dream Authority (1/hour); it gives no Authority for any other purpose." : ""}</p>`,
      step: "ds-resist-shaping", data: { actorUuid: other.uuid }
    });
    if (out?.answer && out.answer !== "no" && out.result !== false) {
      if (archivist) await archivist.spend();
      // BLOCK 9b, Q10: Citadel of the Mind raises this resister's DC by 4.
      const citadel = dreamSpellBonus(other.effects, "resistShaping");
      const dc = skillDC(other.system?.skills?.mentalFocus?.total) + (citadel ? citadel.value : 0);
      resistDCs.push(dc);
      resisters.push({ actor: other, dc });
      resistLines.push(`${esc(other.name)} resists (Mental Focus DC ${dc}${citadel ? `, ${esc(citadel.label)} +${citadel.value}` : ""})`);
    }
  }
  // BLOCK 7a (0.8.0): Dream Shaper reduces the scale's modifier by 2 (minimum 0).
  const dcs = shapeDC(profile, form.scale, resistDCs, own(actor, "Dream Shaper") ? 2 : 0);
  const modifiers = skillModifiers(actor, "mentalFocus");
  if (authorityBonus) modifiers.push({ label: "Dream Authority", value: 2, type: "circumstance" });
  if (own(actor, "Aelun")) modifiers.push({ label: "Aelun", value: 1, type: "racial" });
  if (opts.bonus) modifiers.push({ label: opts.label, value: opts.bonus, type: "status" });
  const rollIt = () => helpers().rollCheck({ actor, type: "skill", subject: "mentalFocus", label: `${title} — ${SCALES[form.scale].label}`, dc: dcs.dc, modifiers });
  let check = await rollIt();
  let degree = bookDegree(check?.outcome?.degree);
  const lines = [];
  // BLOCK 9b, Q10: the resister whose DC held the line may, once, make a successful shaper reroll.
  if (atLeastSuccess(degree) && dcs.resisted) {
    for (const r of resisters.filter((x) => x.dc === dcs.dc)) {
      const used = await offerReroll(r.actor, "resistShaping", `${esc(actor.name)} succeeds at Shape the Dream against your Resist Shaping (DC ${r.dc}). Use Citadel of the Mind to make them reroll? They must use the new result.`);
      if (!used) continue;
      check = await rollIt();
      degree = bookDegree(check?.outcome?.degree);
      lines.push(p(`<strong>${esc(used.label)}</strong> (${esc(r.actor.name)}): the shaper rerolls and must use the new result.`));
      break;
    }
  }
  if (form.change) lines.push(p(`<em>${esc(form.change)}</em>`));
  lines.push(p(`DC ${dcs.dc}: Dreamscape ${dreamscapeDC(profile)}, Stability ${STABILITY[profile.stability]}, ${SCALES[form.scale].label} +${SCALES[form.scale].modifier}${dcs.resisted ? `; resisted (${resistLines.join(", ")})` : ""}.`));
  lines.push(outcomeLine("shapeTheDream", degree));
  const lasts = shapeDuration(degree);
  if (lasts) lines.push(p(`<strong>Lasts:</strong> ${esc(lasts)}${opts.cap ? `, but no longer than ${esc(opts.cap)}` : ""}. The GM makes the change on the map.`));
  if (degree === "fumble") await patchState(actor, { locks: { ...(state.locks ?? {}), shape: untilNextTurnEnd() } });
  await card(actor, title, lines);
}

async function discernDreamLaw(actor, state, profile, opts = {}) {
  const specialists = Object.entries(actor.system?.specialistSkills ?? {}).map(([k, s]) => ({ key: k, label: s?.label ?? k, total: Number(s?.total ?? 0), mods: s?.checkModifiers }));
  const options = [`<option value="occultism">Occultism</option>`, ...specialists.map((s) => `<option value="specialist:${esc(s.key)}" ${/dream/i.test(s.label) ? "selected" : ""}>${esc(s.label)}</option>`)].join("");
  const form = await ask(opts.label ? `Discern Dream Law (${opts.label})` : "Discern Dream Law", `<p>${opts.label ? `<strong>${esc(opts.label)}:</strong> at once, without the minute or the observation, +${opts.bonus} status.` : "After at least 1 minute observing:"} Occultism or Dream Lore against the Dreamscape DC (${dreamscapeDC(profile)}).</p><label>Skill <select name="skill">${options}</select></label>`, actor, "");
  if (!form) return;
  const spec = String(form.skill).startsWith("specialist:") ? specialists.find((s) => `specialist:${s.key}` === form.skill) : null;
  const modifiers = spec ? [...(spec.mods ?? [{ label: spec.label, value: spec.total, type: "untyped" }])] : skillModifiers(actor, "occultism");
  if (own(actor, "Dream Awareness")) modifiers.push({ label: "Dream Awareness", value: 1, type: "racial" });
  if (opts.bonus) modifiers.push({ label: opts.label, value: opts.bonus, type: "status" });
  const check = await helpers().rollCheck({ actor, type: spec ? "specialist" : "skill", subject: spec ? spec.key : "occultism", label: `Discern Dream Law — ${spec ? spec.label : "Occultism"}`, dc: dreamscapeDC(profile), modifiers });
  const degree = bookDegree(check?.outcome?.degree);
  const indices = nextLaws(profile, actor.id, lawsRevealed(degree));
  await card(actor, "Discern Dream Law", [outcomeLine("discernDreamLaw", degree)]);
  if (indices.length) {
    await asGM("discoverLaws", { sceneId: state.sceneId, indices, actorId: actor.id });
    await card(actor, "Dream Laws discerned", indices.map((i) => p(`<strong>Law:</strong> ${esc(profile.laws[i].text)}`)).concat(degree === "critical" ? [p("+2 circumstance to your next check to exploit or resist one of these Laws (the GM rules which check).")] : []), { whisperOwners: true });
  } else if (["critical", "success"].includes(degree)) {
    await card(actor, "Dream Laws", [p("You have discerned every Law recorded for this Dreamscape.")], { whisperOwners: true });
  } else if (degree === "partial" || degree === "fumble") {
    await card(actor, "Discern Dream Law (GM)", [p(degree === "partial" ? "Give a meaningful clue to a Law." : "They draw the wrong conclusion: give a plausible but incorrect interpretation.")], { whisperGM: true });
  }
}

async function wakeYourself(actor, state, profile, opts = {}) {
  if (!hasProperty(profile, "binding")) {
    await leaveDreamscape(actor, { reason: "Wake Yourself: in an ordinary Dreamscape, you withdraw automatically." });
    return;
  }
  const modifiers = [...(actor.system?.combat?.saves?.will?.checkModifiers ?? [{ label: "Will save", value: Number(actor.system?.combat?.saves?.will?.total ?? 0), type: "untyped" }])];
  if (own(actor, "Wakeful Mind")) modifiers.push({ label: "Wakeful Mind", value: 2, type: "circumstance" });
  // BLOCK 7a (0.8.0): Oneiric Resolve's +2 on Wake Yourself in a Binding Dreamscape.
  if (own(actor, "Oneiric Resolve")) modifiers.push({ label: "Oneiric Resolve", value: 2, type: "circumstance" });
  // BLOCK 9b: Roots of Remembrance's bonus, and Waking Bell's with its warp (status: the higher counts).
  const spell = spellMods(actor, "wakeYourself");
  if (opts.bonus && !(spell[0]?.value >= opts.bonus)) modifiers.push({ label: opts.label, value: opts.bonus, type: "status" });
  else modifiers.push(...spell);
  const label = `Wake Yourself${opts.label ? ` (${opts.label})` : ""} — Will Save (Binding)`;
  let check = await helpers().rollCheck({ actor, type: "save", subject: "will", label, dc: dreamscapeDC(profile), modifiers });
  let degree = bookDegree(check?.outcome?.degree);
  const extra = [];
  // BLOCK 9b: Thread of Return — once, after a failed Wake Yourself, reroll and use the new result.
  if (failed(degree)) {
    const used = await offerReroll(actor, "wakeYourself", "Your Wake Yourself save failed. Use Thread of Return to reroll it? You must use the new result.");
    if (used) {
      check = await helpers().rollCheck({ actor, type: "save", subject: "will", label: `${label} — ${used.label}`, dc: dreamscapeDC(profile), modifiers });
      degree = bookDegree(check?.outcome?.degree);
      extra.push(p(`<strong>${esc(used.label)}:</strong> rerolled; the new result stands. The spell ends.`));
    }
  }
  const out = wakeOutcome(profile, degree);
  await card(actor, "Wake Yourself", [...extra, outcomeLine("wakeYourself", degree)]);
  if (out.escapes) return leaveDreamscape(actor, { reason: "Wake Yourself: you escape the Dreamscape." });
  if (out.retryBonus) await helpers().addPendingModifier(actor, { value: 2, type: "circumstance", label: "Wake Yourself (Partial)", scope: "your next Wake Yourself save before the end of your next turn", oneShot: true });
  if (out.lockedOut) await patchState(actor, { locks: { ...(state.locks ?? {}), wake: untilNextTurnEnd() } });
}

/*
 * BLOCK 9b (0.13.0): the dream actions a spell performs "as part of casting"
 * or "at once", for no AP (Dream Forge, Dream Law Lens, Waking Bell). Each
 * refuses as the action itself would, and returns false when it cannot run.
 */
export async function testTheDreamFor(actor, { label = "", bonus = 0 } = {}) {
  const state = stateOf(actor), profile = profileFor(actor);
  if (!state || !profile || state.lucid) return false;
  if (lockHolds(state.locks?.test)) return warnFalse(`${label}: ${actor.name} cannot Test the Dream again yet.`);
  await testTheDream(actor, state, profile, { label, value: bonus, type: "status" });
  return true;
}
export async function shapeTheDreamFor(actor, opts = {}) {
  const state = stateOf(actor), profile = profileFor(actor);
  if (!state || !profile) return warnFalse(`${opts.label}: you are not in a Dreamscape.`);
  if (!state.lucid) return warnFalse(`${opts.label}: you are not Lucid.`);
  if (lockHolds(state.locks?.shape)) return warnFalse(`${opts.label}: you cannot Shape the Dream until the end of your next turn.`);
  await shapeTheDream(actor, state, profile, { ...opts, apCost: "" });
  return true;
}
export async function discernDreamLawFor(actor, opts = {}) {
  const state = stateOf(actor), profile = profileFor(actor);
  if (!state || !profile) return warnFalse(`${opts.label}: you are not in a Dreamscape.`);
  if (!state.lucid) return warnFalse(`${opts.label}: you are not Lucid.`);
  await discernDreamLaw(actor, state, profile, opts);
  return true;
}
export async function wakeYourselfFor(actor, opts = {}) {
  const state = stateOf(actor), profile = profileFor(actor);
  if (!state || !profile || state.entry === "physical" || !state.lucid) return false;
  if (lockHolds(state.locks?.wake)) return warnFalse(`${opts.label}: ${actor.name} cannot attempt Wake Yourself again yet.`);
  await wakeYourself(actor, state, profile, opts);
  return true;
}
/** Dream Armour: temporary Dream HP on the dream form (the higher stands), and their end. */
export async function setDreamTemp(actor, temp) {
  const state = stateOf(actor);
  if (!state || state.entry === "physical") return false;
  if (actor.isOwner) await writeDreamHP(actor, state, { temp: Math.max(0, Math.trunc(Number(temp) || 0)) });
  else await asGM("patchState", { actorUuid: actor.uuid, patch: { temp: Math.max(0, Math.trunc(Number(temp) || 0)) } });
  return true;
}
export { profileFor as dreamProfileOf };
const warnFalse = (text) => { ui.notifications?.warn(text); return false; };

export const RESIST_STEP = async (reactor) => {
  const ok = await helpers().spendReaction(reactor, "Resist Shaping", { traits: "Concentrate, Mental" });
  return ok !== false;
};

/** Every actor dreaming in this scene. */
export function dreamersIn(sceneId) {
  return game.actors.filter((a) => stateOf(a)?.sceneId === sceneId);
}

/* ------------------------------------------------------------------ */
/* The action definitions (registered as basic actions)                  */
/* ------------------------------------------------------------------ */

const def = (key, bookKey, apCost, shownWhen) => {
  const b = BOOK_B2A.actions[bookKey];
  return {
    key, name: b.name, apCost, checkType: "none", traits: b.traits,
    requirements: b.requirements, description: b.description,
    shownWhen: (actor) => shownWhen(stateOf(actor))
  };
};
export const DREAM_ACTIONS = Object.freeze([
  def("dsTestTheDream", "testTheDream", "1", showsTest),
  def("dsShapeTheDream", "shapeTheDream", "2", showsLucid),
  def("dsDiscernDreamLaw", "discernDreamLaw", "1 minute", showsLucid),
  def("dsWakeYourself", "wakeYourself", "1", showsWake)
]);
export const DREAM_ACTION_KEYS = Object.freeze(DREAM_ACTIONS.map((a) => a.key));

/* ------------------------------------------------------------------ */
/* Exits (Q3) and Follow the Dream                                       */
/* ------------------------------------------------------------------ */

function regionsAt(tokenDoc) {
  const scene = tokenDoc.parent;
  const g = Number(scene?.grid?.size ?? 100);
  const point = { x: tokenDoc.x + (tokenDoc.width * g) / 2, y: tokenDoc.y + (tokenDoc.height * g) / 2, elevation: Number(tokenDoc.elevation ?? 0) };
  return (scene?.regions ?? []).filter((r) => {
    if (!r.getFlag(MODULE_ID, "exit")) return false;
    if (tokenDoc.regions?.has?.(r)) return true;
    try { return Boolean(r.testPoint?.(point, point.elevation) ?? r.object?.testPoint?.(point, point.elevation)); } catch { return false; }
  });
}

export async function onTokenMoved(tokenDoc, changes) {
  if (!isActiveGM() || !("x" in changes || "y" in changes)) return;
  const form = tokenDoc.getFlag(MODULE_ID, FORM_FLAG);
  if (!form || form.physical) return;
  const actor = tokenDoc.actor;
  const state = stateOf(actor);
  if (!state || state.tokenUuid !== tokenDoc.uuid) return;
  await new Promise((r) => setTimeout(r, 300));
  const [region] = regionsAt(tokenDoc);
  if (!region) return;
  const exit = region.getFlag(MODULE_ID, "exit");
  const dest = exit.destination ? game.scenes.get(exit.destination) : null;
  if (exit.kind === "connection" && dest && profileOf(dest)) {
    await offerFollow(actor, state, region, exit);
    await moveDreamFormHere(actor, dest);
  } else {
    await leaveDreamscapeHere(actor, { reason: `${actor.name} leaves through ${region.name || "an Exit"}.` });
  }
}

async function offerFollow(leaver, state, region, exit) {
  for (const other of dreamersIn(state.sceneId)) {
    const s = stateOf(other);
    if (other === leaver || !s?.lucid || s.entry === "physical") continue;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: other }),
      whisper: game.users.filter((u) => u.isGM || other.testUserPermission(u, "OWNER")).map((u) => u.id),
      content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(other.name)}</span><h3>Follow the Dream</h3></div></header>${p(`${esc(leaver.name)} leaves through <em>${esc(region.name || "a Dream Connection")}</em>. Reaction: Dream Lore or Occultism against the connection's DC (${Number(exit.dc) || dreamscapeDC(profileOf(sceneOf(state)))}).`)}<button type="button" data-ds-follow="${other.uuid}" data-ds-region="${region.uuid}">Follow the Dream</button></div>`
    });
  }
}

export async function followTheDream(actorUuid, regionUuid) {
  const actor = await fromUuid(actorUuid);
  const region = await fromUuid(regionUuid);
  const state = stateOf(actor);
  const exit = region?.getFlag(MODULE_ID, "exit");
  if (!actor?.isOwner || !state?.lucid || !exit) return;
  const ok = await helpers().spendReaction(actor, "Follow the Dream", { traits: "Concentrate, Dream, Mental" });
  if (ok === false) return;
  const specialists = Object.entries(actor.system?.specialistSkills ?? {});
  const lore = specialists.find(([, s]) => /dream lore/i.test(String(s?.label ?? "")));
  const dc = Number(exit.dc) || dreamscapeDC(profileOf(sceneOf(state)));
  const modifiers = lore ? [...(lore[1].checkModifiers ?? [{ label: lore[1].label, value: Number(lore[1].total ?? 0), type: "untyped" }])] : skillModifiers(actor, "occultism");
  if (own(actor, "Dream Awareness")) modifiers.push({ label: "Dream Awareness", value: 1, type: "racial" });
  const check = await helpers().rollCheck({ actor, type: lore ? "specialist" : "skill", subject: lore ? lore[0] : "occultism", label: `Follow the Dream — ${lore ? lore[1].label : "Occultism"}`, dc, modifiers });
  const degree = bookDegree(check?.outcome?.degree);
  await card(actor, "Follow the Dream", [outcomeLine("followTheDream", degree)]);
  if (["critical", "success", "partial"].includes(degree) && exit.destination) {
    await asGM("move", { actorUuid: actor.uuid, sceneId: exit.destination, critical: degree === "critical" });
    if (degree === "partial") await helpers().applyConditionTagsTo(actor, [{ key: "dazed", label: "Dazed", value: 1 }]);
  }
  if (degree === "fumble") await card(actor, "Follow the Dream (GM)", [p("Diverted into another connected Dreamscape or Dream Route at the GM's discretion.")], { whisperGM: true });
}

/* ------------------------------------------------------------------ */
/* The GM's panel                                                        */
/* ------------------------------------------------------------------ */

const PRESETS = {
  sharedDream: { name: "Shared Dream (Somnari)", types: ["shared"], entry: ["mental"], allLucid: true, noAuthority: true, noShaping: true, noCombat: true, stability: "stable" },
  astralConclave: { name: "Astral Conclave", types: ["shared"], entry: ["mental"], noAuthority: true, noShaping: true, noCombat: true, stability: "stable" }
};

export async function openPanel() {
  if (!game.user.isGM) return;
  const scenes = game.scenes.filter((s) => profileOf(s));
  const dreamers = game.actors.filter((a) => stateOf(a));
  const sel = canvas.tokens?.controlled ?? [];
  const sceneOpts = scenes.map((s) => `<option value="${s.id}">${esc(profileOf(s).name)} — ${esc(s.name)}</option>`).join("");
  const dreamerRows = dreamers.map((a) => {
    const s = stateOf(a);
    return `<li><label><input type="checkbox" name="dreamer" value="${a.uuid}"> ${esc(a.name)} — ${esc(profileOf(sceneOf(s))?.name ?? "?")}, ${esc(s.entry)}${s.entry === "physical" ? "" : `, ${s.hp}/${s.max} Dream HP`}${s.lucid ? ", Lucid" : ""}</label></li>`;
  }).join("") || "<li><em>Nobody is dreaming.</em></li>";
  const SW = await import("./shadows-workflow.mjs");
  const disturbanceRows = SW.sceneDisturbances(canvas.scene).map(({ peril, profile }) =>
    `<li><label><input type="checkbox" name="disturbance" value="${peril.uuid}"> ${esc(peril.name)} — ${esc(profile.types.join(", ") || "disturbance")}, ${esc(profile.persistence)}${profile.fadingEndsAt !== null ? " (fading)" : ""}, ${esc(peril.system?.gm?.peril?.state ?? "armed")}</label></li>`).join("") || "<li><em>No Psychic Disturbance on this scene.</em></li>";
  const html = `
    <p><strong>This scene:</strong> ${profileOf(canvas.scene) ? `a Dreamscape, <em>${esc(profileOf(canvas.scene).name)}</em>` : "not a Dreamscape"}.</p>
    <fieldset><legend>Enter (${sel.length} token${sel.length === 1 ? "" : "s"} selected)</legend>
      <label>Dreamscape <select name="scene">${sceneOpts}</select></label>
      <label><input type="radio" name="entry" value="mental" checked> Mental</label>
      <label><input type="radio" name="entry" value="projected"> Projected</label>
      <label><input type="radio" name="entry" value="physical"> Physical</label>
      <label>Projection DC (blank: the Dreamscape's) <input type="number" name="projectionDC" style="width:5em"></label>
    </fieldset>
    <fieldset><legend>In a Dreamscape</legend><ul style="list-style:none;padding:0;margin:0">${dreamerRows}</ul></fieldset>
    <fieldset><legend>Shadescape &amp; disturbances (this scene${canvas.scene?.getFlag(MODULE_ID, "shadescape") ? ": a Shadescape location" : ""})</legend>
      <ul style="list-style:none;padding:0;margin:0">${disturbanceRows}</ul></fieldset>`;
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: "Dreamscapes & Shadescape" }, position: { width: 640 }, content: html, rejectClose: false,
    // Nine buttons: in rows of three, not one squeezed row (0.3.0 live test).
    render: (event, dialog) => {
      const footer = (dialog.element ?? event?.target?.element)?.querySelector?.(".form-footer, footer");
      if (footer) Object.assign(footer.style, { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px" });
    },
    buttons: [
      { action: "configure", label: "Configure this scene", callback: () => ({ action: "configure" }) },
      { action: "exit", label: "Mark a Region as an Exit", callback: () => ({ action: "exit" }) },
      { action: "enter", label: "Enter", callback: (e, b) => ({ action: "enter", ...Object.fromEntries(new FormData(b.form).entries()) }) },
      { action: "wake", label: "Wake ticked", callback: (e, b) => ({ action: "wake", dreamers: new FormData(b.form).getAll("dreamer") }) },
      { action: "collapse", label: "Collapse this Dreamscape", callback: () => ({ action: "collapse" }) },
      { action: "boundary", label: "Mark a Region as a Boundary", callback: () => ({ action: "boundary" }) },
      { action: "shadescape", label: "Shadescape location on/off", callback: () => ({ action: "shadescape" }) },
      { action: "navigate", label: "Shadescape navigation roll", callback: () => ({ action: "navigate" }) },
      { action: "fading", label: "Make ticked disturbances Fading", callback: (e, b) => ({ action: "fading", disturbances: new FormData(b.form).getAll("disturbance") }) }
    ]
  });
  if (!choice) return;
  if (choice.action === "configure") return configureScene(canvas.scene);
  if (choice.action === "exit") return markExit(canvas.scene);
  if (choice.action === "enter") {
    const scene = game.scenes.get(choice.scene);
    if (!scene) return ui.notifications.warn("Choose a Dreamscape (configure a scene first).");
    if (!sel.length) return ui.notifications.warn("Select the sleepers' tokens first.");
    for (const t of sel) await enterDreamscape(t.actor, t.document, scene, { entry: choice.entry, projectionDC: choice.projectionDC ? Number(choice.projectionDC) : null, source: "GM" });
  }
  if (choice.action === "wake") {
    for (const uuid of choice.dreamers ?? []) {
      const a = await fromUuid(uuid);
      if (a) await leaveDreamscapeHere(a, { reason: `${a.name}'s body wakes: the dream form disappears, and its Reflected Gear with it.` });
    }
  }
  if (choice.action === "collapse") return collapse(canvas.scene);
  if (choice.action === "boundary") return SW.markBoundary(canvas.scene);
  if (choice.action === "shadescape") return SW.toggleShadescape(canvas.scene);
  if (choice.action === "navigate") return SW.navigationRoll(canvas.tokens?.controlled ?? []);
  if (choice.action === "fading") for (const uuid of choice.disturbances ?? []) { const peril = await fromUuid(uuid); if (peril) await SW.makeFading(peril); }
}

export async function collapse(scene) {
  const profile = profileOf(scene);
  if (!profile) return ui.notifications.warn("This scene is not a Dreamscape.");
  for (const a of dreamersIn(scene.id)) {
    const s = stateOf(a);
    await leaveDreamscapeHere(a, { reason: s.entry === "physical" ? `${profile.name} collapses around ${a.name}.` : `${profile.name} collapses: ${a.name} is expelled.` });
  }
  await card(null, `${profile.name} collapses`, [p(profile.collapse ? `<strong>Physical entrants:</strong> ${esc(profile.collapse)}` : "Every Mental and Projected entrant is expelled.")]);
}

async function configureScene(scene) {
  if (!scene) return;
  const raw = scene.getFlag(MODULE_ID, SCENE_FLAG) ?? {};
  const pr = normaliseProfile({ enabled: true, ...raw }) ?? normaliseProfile({ enabled: true, name: scene.name, level: 1 });
  const v = (x) => esc(x ?? "");
  const checks = (name, list, chosen) => list.map((k) => `<label style="display:inline-flex;align-items:center;gap:3px;margin-right:10px"><input type="checkbox" name="${name}" value="${k}" ${chosen.includes(k) ? "checked" : ""}>${k}</label>`).join("");
  const row = (label, inner) => `<div style="margin:6px 0"><div style="font-weight:bold;margin-bottom:2px">${label}</div>${inner}</div>`;
  const area = (name, value, rows = 2) => `<textarea name="${name}" rows="${rows}" style="width:100%;box-sizing:border-box">${v(value)}</textarea>`;
  const html = `<div style="max-height:62vh;overflow-y:auto;padding-right:6px">
    <label style="display:flex;align-items:center;gap:4px"><input type="checkbox" name="enabled" ${raw.enabled !== false && Object.keys(raw).length ? "checked" : ""}> This scene is a Dreamscape</label>
    ${row("Name", `<input type="text" name="name" value="${v(pr.name)}" style="width:100%;box-sizing:border-box">`)}
    <div style="display:flex;gap:12px;align-items:end;margin:6px 0">
      <label>Level <input type="number" name="level" value="${pr.level}" style="width:4.5em"></label>
      <label>DC (blank: ${pr.level + 10}) <input type="number" name="dcOverride" value="${pr.dcOverride ?? ""}" style="width:4.5em"></label>
      <label>Stability <select name="stability">${Object.keys(STABILITY).map((k) => `<option ${k === pr.stability ? "selected" : ""}>${k}</option>`).join("")}</select></label>
    </div>
    ${row("Type", checks("types", ["personal", "shared", "persistent", "intrusive"], pr.types))}
    ${row("Entry (none ticked: any)", checks("entry", ["mental", "physical", "projected"], pr.entry))}
    ${row("Properties", checks("properties", ["binding", "nightmare", "trapped", "distortedTime", "sealed", "echoing", "mirrored", "parasitic", "sentient", "contagious"], pr.properties))}
    ${row("Limits", checks("limits", ["allLucid", "noAuthority", "noShaping", "noCombat"], ["allLucid", "noAuthority", "noShaping", "noCombat"].filter((k) => pr[k])))}
    ${row("Dream Authority (actor names, one per line)", area("authority", pr.authority.join("\n")))}
    ${row("Anchor", area("anchor", pr.anchor))}
    ${row("Dream Laws (one per line)", area("laws", pr.laws.map((l) => l.text).join("\n"), 3))}
    ${row("Exits", area("exits", pr.exits))}
    ${row("Waking Consequence", area("wakingConsequence", pr.wakingConsequence))}
    ${row("Collapse", area("collapse", pr.collapse))}
    ${row("Inhabitants", area("inhabitants", pr.inhabitants))}
  </div>`;
  const out = await foundry.applications.api.DialogV2.wait({
    window: { title: `Dreamscape — ${scene.name}` }, position: { width: 620 }, content: html, rejectClose: false,
    buttons: [
      { action: "save", label: "Save", default: true, callback: (e, b) => {
        const f = new FormData(b.form);
        return { action: "save", data: { enabled: f.get("enabled") === "on", name: f.get("name"), level: f.get("level"), dcOverride: f.get("dcOverride"), stability: f.get("stability"), types: f.getAll("types"), entry: f.getAll("entry"), properties: f.getAll("properties"), ...Object.fromEntries(f.getAll("limits").map((k) => [k, true])), authority: f.get("authority"), anchor: f.get("anchor"), laws: f.get("laws"), exits: f.get("exits"), wakingConsequence: f.get("wakingConsequence"), collapse: f.get("collapse"), inhabitants: f.get("inhabitants") } };
      } },
      { action: "sharedDream", label: "Preset: Somnari Shared Dream", callback: () => ({ action: "preset", key: "sharedDream" }) },
      { action: "astralConclave", label: "Preset: Astral Conclave", callback: () => ({ action: "preset", key: "astralConclave" }) }
    ]
  });
  if (!out) return;
  if (out.action === "preset") return scene.setFlag(MODULE_ID, SCENE_FLAG, { enabled: true, level: pr.level, ...PRESETS[out.key] });
  const old = normaliseProfile({ enabled: true, ...raw });
  const data = { ...out.data };
  // Keep who discovered which Law, where a Law's text is unchanged.
  const laws = String(data.laws ?? "").split(/\n+/).map((t) => t.trim()).filter(Boolean)
    .map((text) => ({ text, discoveredBy: old?.laws.find((l) => l.text === text)?.discoveredBy ?? [] }));
  await scene.setFlag(MODULE_ID, SCENE_FLAG, { ...data, laws });
  ui.notifications.info(`${scene.name}: Dreamscape ${data.enabled ? "saved" : "turned off"}.`);
}

async function markExit(scene) {
  const regions = scene?.regions?.contents ?? [];
  if (!regions.length) return ui.notifications.warn("Draw a Region on this scene first.");
  const dests = game.scenes.filter((s) => s !== scene && profileOf(s)).map((s) => `<option value="${s.id}">${esc(profileOf(s).name)}</option>`).join("");
  const out = await foundry.applications.api.DialogV2.prompt({
    window: { title: "Dreamscape Exit" }, rejectClose: false,
    content: `<label>Region <select name="region">${regions.map((r) => `<option value="${r.id}">${esc(r.name || r.id)}${r.getFlag(MODULE_ID, "exit") ? " (an Exit)" : ""}</option>`).join("")}</select></label>
      <label style="display:block"><input type="radio" name="kind" value="open" checked> Open Exit: a Mental or Projected entrant who steps in leaves the Dreamscape</label>
      <label style="display:block"><input type="radio" name="kind" value="connection"> Dream Connection into <select name="destination">${dests}</select>, DC <input type="number" name="dc" style="width:4em"> (Follow the Dream)</label>
      <label style="display:block"><input type="radio" name="kind" value="none"> Not an Exit</label>`,
    ok: { label: "Save", callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) }
  });
  if (!out) return;
  const region = scene.regions.get(out.region);
  if (out.kind === "none") return region.unsetFlag(MODULE_ID, "exit");
  return region.setFlag(MODULE_ID, "exit", { kind: out.kind, destination: out.kind === "connection" ? out.destination : "", dc: out.dc ? Number(out.dc) : null });
}
