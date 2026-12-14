/**
 * Dreams & Shadows — Block 5, the Foundry side: the Mindweaver, its Psychic
 * Awakenings and Chapter 8's specialist spells. The decisions are
 * block5.mjs's; this file reads the world and writes to it.
 *
 * On TRG Prime 3.721.50: D7 (the Undying table), D9 (Undying's paid
 * Charisma tick box), D10 (its martial weapons), D11 (Metamorphosis'
 * Charisma damage), D12/D13 (Body's physical choice, Precognition's
 * Charisma × 5) and E5 (Wild Psion's Resonance context).
 */
import {
  mindweaverCast, wildPsionReplaces, WILD_PSION_REASON, surgeRows, repeatSurgeRow, SURGE_HANDLING,
  ppSwing, hpSwing, abilityForRoll, directionForRoll, surgeCostDelta, traditionForRoll,
  uncontrolledOutstanding, uncontrolledCandidates, wildSpecialistPool, aberrantShapeChange, aberrantRefusal,
  thirdEyeWorks, chaoticThoughtsOffered, awakeningOpens, focusedRecoveryQualifies, focusedRecoveryResult,
  qualifyingEtherealCast, transferAmount, AWAKENING_SPELLS, AWAKENING_NAMES, NIGHTBLADE_PP1, selfHealingDice, roundsFor
} from "./block5.mjs";
// The surge rows' text, for the card: generated from the book (tools/content/build-block5-text.mjs).
import { SURGE_TEXT } from "./block5-text.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const CORE_SPELLS = "trg-prime.spells";
const B5 = "b5";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.name === name && i.type === "ability" && i.system?.active !== false) ?? null;
const hasClass = (actor, name) => Array.from(actor?.items ?? []).some((i) => i.type === "class" && i.name === name);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const combatNow = () => { const c = globalThis.game?.combat; return c?.started ? c : null; };
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;
const ppOf = (actor) => Math.trunc(Number(actor?.system?.resources?.pp?.value ?? 0)) || 0;
const ppMaxOf = (actor) => Math.trunc(Number(actor?.system?.resources?.pp?.max ?? 0)) || 0;
const state = (actor) => actor?.getFlag?.(MODULE_ID, B5) ?? {};
const setState = (actor, patch) => actor.setFlag(MODULE_ID, B5, { ...state(actor), ...patch });
const tokenOf = (actor) => actor?.token?.object ?? actor?.getActiveTokens?.()[0] ?? null;
async function roll(formula) { return new Roll(formula).evaluate(); }
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** One client acts for an actor: an active non-GM owner, else the active GM. */
export function actsFor(actor) {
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
const button = (kind, label, data = {}) => `<button type="button" data-ds-b5="${kind}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} style="margin:2px 0">${esc(label)}</button>`;

/**
 * A timed effect the module owns, ended by the core's own sweep: rounds in
 * combat (`conditionExpiresRound`), world time outside it (`spellEffectEnd`).
 */
function timedEffect(key, { name, seconds, changes = [], sys = {}, img = "icons/svg/daze.svg", description = "" }) {
  const combat = combatNow();
  const timing = combat
    ? { conditionExpiresRound: Number(combat.round ?? 0) + roundsFor(seconds) }
    : { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) };
  return {
    name, img, description, changes,
    duration: combat ? { rounds: roundsFor(seconds), startTime: worldTime() } : { seconds: Math.trunc(seconds), startTime: worldTime() },
    flags: { [SYSTEM_ID]: { ...sys, ...timing }, [MODULE_ID]: { b5Source: key } }
  };
}
const bonusChange = (path, value, type = "status") => ({ key: `${path}.${type}`, type: "custom", value: String(value) });

/* ------------------------------------------------------------------ */
/* Class registration                                                   */
/* ------------------------------------------------------------------ */

/** Chapter 3: "proficient with light armour … with all simple weapons"; wealth 1 (Graham's appendix, 13 Dec 2026). */
export const CLASS_REGISTRATIONS_B5 = Object.freeze({
  Mindweaver: {
    wealth: 1,
    proficiency: {
      label: "Mindweaver",
      armourCategories: ["Light"], armourNames: [], otherTiers: ["light"], armourExclude: [],
      shieldCategories: [], shieldNames: [],
      weaponCategories: ["Simple"], weaponNames: [],
      weaponRules: [],
      deityWeapons: false
    }
  }
});

/** Undying Training: "an additional 2 HP per Mindweaver level" (reading 4: per character level). */
export const UNDYING_HP = Object.freeze({ name: "Undying Training", perLevel: 2 });

/* ------------------------------------------------------------------ */
/* Specialist access by Awakening (Q9)                                  */
/* ------------------------------------------------------------------ */

export function awakeningsOf(actor) {
  return AWAKENING_NAMES.filter((n) => own(actor, n));
}
export function specialistAccessB5(actor, spell) {
  const awakening = AWAKENING_SPELLS[String(spell?.name ?? "")];
  return awakening ? awakeningOpens(awakening, awakeningsOf(actor)) : false;
}

/* ------------------------------------------------------------------ */
/* Wild Psion and the Psychic Surge (Q6)                                */
/* ------------------------------------------------------------------ */

export async function wildPsionSuppressor(ctx = {}) {
  const actor = ctx.actor;
  const cast = ctx.cast ?? {};
  const replaces = wildPsionReplaces({
    hasWildPsion: Boolean(own(actor, "Wild Psion")),
    trigger: ctx.trigger, pp: ctx.pp,
    mindweaver: mindweaverCast({ hasMindweaver: hasClass(actor, "Mindweaver"), innate: cast.innate, itemCast: cast.itemCast, ritual: cast.ritual, stored: cast.stored })
  });
  if (!replaces) return null;
  // AFTER the suppressed card: "a surge occurs immediately after the Chaos result".
  Promise.resolve().then(() => psychicSurge(actor, { pp: ctx.pp, spellName: cast.spellName ?? "" })).catch((e) => console.warn("Dreams & Shadows | Psychic Surge", e));
  return WILD_PSION_REASON;
}

/** Roll the Psychic Surge and apply what it says. `repeat` is row 1's turn-start roll. */
export async function psychicSurge(actor, { pp = 0, spellName = "", repeat = false } = {}) {
  const first = await roll("1d20");
  let n = first.total;
  if (repeat) {
    n = repeatSurgeRow(n);
    if (n === null) return card(actor, "Psychic Surge (repeating)", [p("Rolled a 1: ignored, as the table says. No surge this turn.")]);
  }
  const again = n === 20 ? [(await roll("1d20")).total, (await roll("1d20")).total] : [];
  const { rows, resonance } = surgeRows(n, again);
  const lines = [p(`<strong>d20: ${n}</strong>${again.length ? ` — rolled twice: ${again.join(" and ")}` : ""}${spellName ? ` (after ${esc(spellName)}, PP ${pp})` : ""}.`)];
  for (const row of rows) lines.push(...await surgeRow(actor, row, { pp }));
  if (resonance) lines.push(p("A further 20: <strong>one normal Resonance event</strong> is resolved instead of rolling again."));
  await card(actor, repeat ? "Psychic Surge (repeating)" : "Psychic Surge", lines);
  if (resonance) await h().rollResonanceEvent(actor, { reason: "Psychic Surge — a second 20" });
  return rows;
}

const PHYSICAL_SKILLS = Object.freeze(["acrobatics", "athletics", "climbing", "stealth", "thievery"]);

async function surgeRow(actor, row, { pp }) {
  const text = SURGE_TEXT[row] ?? "";
  const lines = [p(`<em>${row}. ${esc(text)}</em>`)];
  const say = (t) => lines.push(p(t));
  switch (SURGE_HANDLING[row]) {
    case "repeat": {
      await setState(actor, { surgeRepeatUntil: worldTime() + 60, surgeRepeatRounds: combatNow() ? { combatId: combatNow().id, until: Number(combatNow().round) + 10 } : null });
      say("For 1 minute the surge is rolled again at the start of each of your turns (1s ignored).");
      break;
    }
    case "selfHeal": {
      const dice = selfHealingDice(pp);
      if (!dice) { say("The spell was below Self Healing's PP 2: no healing."); break; }
      const r = await roll(`${dice}d8`);
      await h().healActor(actor, r.total, { magical: true });
      say(`Healed <strong>${r.total}</strong> HP (Self Healing at PP ${pp}: ${dice}d8).`);
      break;
    }
    case "teleport": {
      const deg = directionForRoll((await roll("1d8")).total);
      const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
      say(`Teleport 30 feet <strong>${names[deg / 45]}</strong>. GM: place the token in the nearest legal space if the destination is occupied or unsafe.`);
      break;
    }
    case "drBonus": {
      const minutes = (await roll("1d4")).total;
      await h().createEffectsOn(actor, [timedEffect("surge4", { name: "Psychic Surge: shifting barrier", seconds: minutes * 60, changes: [bonusChange("system.combat.dr", 2)], description: "+2 status DR." })]);
      say(`<strong>+2 status DR</strong> for ${minutes} minute${minutes > 1 ? "s" : ""}.`);
      break;
    }
    case "language": {
      const known = String(actor.system?.identity?.languages ?? "").split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      say(known.length > 1 ? `For 1 hour you can speak only <strong>${esc(pick(known))}</strong>.` : "You know only one language: for 1 hour your speech is incomprehensible.");
      break;
    }
    case "fastHealing": {
      await h().createEffectsOn(actor, [timedEffect("surge8", { name: "Psychic Surge: Fast Healing 5", seconds: 60, sys: { fastHealing: 5 }, description: "Fast Healing 5." })]);
      say("<strong>Fast Healing 5</strong> for 1 minute (healed at the start of each of your turns).");
      break;
    }
    case "ppSwing": {
      const r = (await roll("1d10")).total;
      const now = ppOf(actor);
      const next = ppSwing(r, now, ppMaxOf(actor));
      await actor.update({ "system.resources.pp.value": next });
      say(`1d10: ${r} — PP ${now} → <strong>${next}</strong>.`);
      break;
    }
    case "hpSwing": {
      const r = (await roll("1d20")).total;
      const { heal, damage } = hpSwing(r);
      if (heal) await h().healActor(actor, heal, { magical: true });
      if (damage) await h().applyTypedDamage(actor, { amount: damage, type: "mental", dr: null, naturalArmourDr: null, sourceName: "Psychic Surge" });
      say(`1d20: ${r} — ${heal ? `regain <strong>${heal}</strong> HP` : `take <strong>${damage}</strong> mental damage`}.`);
      break;
    }
    case "physicalSkills": {
      const r = (await roll("1d20")).total;
      const kind = r % 2 === 0 ? "advantage" : "disadvantage";
      const row11 = { kind, label: "Psychic Surge", scope: "physical skill checks", auto: true, when: { checkTypes: ["skill"], subjects: [...PHYSICAL_SKILLS] } };
      await h().createEffectsOn(actor, [timedEffect("surge11", { name: `Psychic Surge: ${kind} on physical skills`, seconds: 3600, sys: { conditionals: [row11] } })]);
      say(`1d20: ${r} — <strong>${kind === "advantage" ? "Advantage" : "Disadvantage"}</strong> on physical skill checks (Acrobatics, Athletics, Climbing, Stealth, Thievery) for 1 hour.`);
      break;
    }
    case "allClassSkills": {
      const tens = (await roll("1d6")).total;
      // EVERY SKILL, ONE MORE SOURCE: class bonuses from different sources stack (Graham, 14 Dec 2026), so a skill that
      // is already a class skill gains this source's bonus as well.
      const keys = Object.keys(actor.system?.skills ?? {});
      const [item] = await actor.createEmbeddedDocuments("Item", [{
        name: "Psychic Surge: every skill a class skill", type: "ability", img: "icons/svg/daze.svg",
        system: { description: "<p>All skills are class skills (Psychic Surge 13). Removed when the time runs out.</p>", category: "Class", active: true },
        flags: { [SYSTEM_ID]: { classSkills: keys }, [MODULE_ID]: { b5Expires: worldTime() + tens * 600 } }
      }]);
      say(`Every skill is a class skill for <strong>${tens * 10} minutes</strong>${item ? "" : " (could not be applied)"}.`);
      break;
    }
    case "chosenBlast": {
      say(`Choose up to three creatures within 30 feet: target them, then ${button("blast", "Psychic Surge: 3d10 mental (basic Will)", { actor: actor.uuid, mode: "chosen" })}`);
      break;
    }
    case "allyBlast": {
      lines.push(...await allyBlast(actor));
      break;
    }
    case "abilityUp":
    case "abilityDown": {
      const ability = abilityForRoll((await roll("1d6")).total);
      const value = SURGE_HANDLING[row] === "abilityUp" ? 1 : -1;
      await h().createEffectsOn(actor, [timedEffect(`surge${row}`, { name: `Psychic Surge: ${ability} ${value > 0 ? "+1" : "−1"}`, seconds: 3600, changes: [bonusChange(`system.attributes.${ability}`, value)] })]);
      say(`<strong>${ability[0].toUpperCase()}${ability.slice(1)} ${value > 0 ? "+1 status bonus" : "−1 status penalty"}</strong> for 1 hour.`);
      break;
    }
    case "costUp":
    case "costDown": {
      await setState(actor, { surgeCost: { kind: SURGE_HANDLING[row], until: worldTime() + 60, rounds: combatNow() ? { combatId: combatNow().id, until: Number(combatNow().round) + 10 } : null } });
      say(SURGE_HANDLING[row] === "costUp" ? "For 1 minute every spell you cast costs <strong>+1d4 PP</strong> (rolled at each cast)." : "For 1 minute every spell you cast costs <strong>1d4 PP less</strong> (minimum 0; its effective PP is unchanged).");
      break;
    }
    default:
      say("Applied by the GM (the card's text).");
  }
  return lines;
}

/** Row 15: up to three random allies within 30 feet; none, and the Wilder takes it and is Stunned 1. */
async function allyBlast(actor) {
  const me = tokenOf(actor);
  const lines = [];
  const allies = me ? Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t !== me && t.actor
    && t.document.disposition === me.document.disposition && measure(me, t) <= 30) : [];
  const chosen = [];
  const pool = [...allies];
  while (chosen.length < 3 && pool.length) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  const dc = h().levelDC(levelOf(actor));
  if (!chosen.length) {
    const out = await h().basicSaveHit({ caster: actor, target: actor, save: "will", dc, label: "Psychic Surge", formula: "3d10", type: "mental" });
    // STUNNED 1, through the core's valued conditions (a status toggle asks for the value; found live 14 Dec 2026).
    await h().applyConditionTagsTo(actor, [{ key: "stunned", label: "Stunned", value: 1 }]);
    lines.push(p(`No ally within 30 feet: ${out?.line ?? "you take the damage"}; you are <strong>Stunned 1</strong>.`));
    return lines;
  }
  const amount = (await roll("3d10")).total;
  for (const t of chosen) {
    const out = await h().basicSaveHit({ caster: actor, target: t.actor, save: "will", dc, label: "Psychic Surge", amount, type: "mental" });
    lines.push(p(out?.line ?? `${esc(t.name)}: 3d10 mental (basic Will, DC ${dc}).`));
  }
  return lines;
}

function measure(a, b) {
  const grid = globalThis.canvas?.grid;
  if (!grid || !a || !b) return Infinity;
  const r = grid.measurePath?.([a.center, b.center]);
  return Number(r?.distance ?? Infinity);
}

/** Row 14's button: the owner's targets, up to three. */
async function chosenBlast(actorUuid) {
  const actor = await fromUuid(actorUuid);
  if (!actor?.isOwner) return;
  const me = tokenOf(actor);
  const targets = Array.from(globalThis.game.user.targets ?? []).filter((t) => t.actor && (!me || measure(me, t) <= 30)).slice(0, 3);
  if (!targets.length) return warn("Psychic Surge: target up to three creatures within 30 feet first.");
  const dc = h().levelDC(levelOf(actor));
  const amount = (await roll("3d10")).total;
  const lines = [];
  for (const t of targets) {
    const out = await h().basicSaveHit({ caster: actor, target: t.actor, save: "will", dc, label: "Psychic Surge", amount, type: "mental" });
    lines.push(p(out?.line ?? `${esc(t.name)}: ${amount} mental (basic Will, DC ${dc}).`));
  }
  return card(actor, "Psychic Surge — 3d10 mental", lines);
}

/** Rows 18 and 19 on the next casts: `registerCastCostModifier`. */
export async function surgeCostModifier(ctx = {}) {
  const actor = ctx.actor;
  const s = state(actor).surgeCost;
  if (!s || ctx.itemCast || !surgeLive(s)) return null;
  const r = (await roll("1d4")).total;
  const delta = surgeCostDelta(s.kind, r);
  if (!delta) return null;
  return { ...delta, label: "Psychic Surge", lines: [`Psychic Surge: ${delta.ppDelta >= 0 ? "+" : ""}${delta.ppDelta} PP (1d4: ${r}).`] };
}
function surgeLive(s) {
  const c = combatNow();
  if (c && s.rounds?.combatId === c.id) return Number(c.round) <= Number(s.rounds.until);
  return worldTime() <= Number(s.until ?? 0);
}

/* ------------------------------------------------------------------ */
/* Aberrant Shape (Q5)                                                  */
/* ------------------------------------------------------------------ */

const ABERRANT_KEY = "aberrantShape";
const inShape = (actor) => Array.from(actor?.effects ?? []).some((e) => e.getFlag?.(MODULE_ID, "b5Source") === ABERRANT_KEY);

export function aberrantCastRefusal(ctx = {}) {
  return aberrantRefusal({ inShape: inShape(ctx.actor), innate: Boolean(ctx.innate) });
}

/** Watch PP: enter at 0, arm the end once PP are back. */
export async function onActorUpdatedB5(actor, changes, options = {}) {
  if (!foundry.utils.hasProperty(changes, "system.resources.pp.value")) return;
  if (!actsFor(actor) || !own(actor, "Aberrant Shape")) return;
  const s = state(actor);
  const change = aberrantShapeChange({
    hasAbility: true, inShape: inShape(actor), armed: Boolean(s.aberrantArmed),
    ppBefore: Number(options?.dsPPBefore ?? s.ppSeen ?? 1), ppAfter: ppOf(actor)
  });
  await setState(actor, { ppSeen: ppOf(actor) });
  if (change === "enter") await enterAberrantShape(actor);
  else if (change === "arm") {
    const c = combatNow();
    const current = c?.combatant?.actor?.id === actor.id;
    await setState(actor, { aberrantArmed: { at: worldTime(), combatId: c?.id ?? null, turnEndsToGo: current ? 2 : 1 } });
    await card(actor, "Aberrant Shape", [p("You have PP again: dismiss the shape now (0 AP), or it ends automatically at the end of your next turn."), button("dismiss", "Dismiss Aberrant Shape (0 AP)", { actor: actor.uuid })]);
  } else if (change === "disarm") await setState(actor, { aberrantArmed: null });
}
export function onPreUpdateActorB5(actor, changes, options) {
  if (foundry.utils.hasProperty(changes, "system.resources.pp.value")) options.dsPPBefore = ppOf(actor);
}

async function enterAberrantShape(actor) {
  const tentacle = {
    name: "Aberrant Tentacle", type: "weapon", img: "icons/svg/pawprint.svg",
    // UNARMED CATEGORY, BRAWLING GROUP: the shape the core keeps natural attacks in, which every character is proficient with (found live, 14 Dec 2026: "Natural" read as non-proficient, −4).
    system: { natural: true, damage: "1d6", damageType: "mental", traits: "Agile, Finesse", attackMode: "melee", equipped: true, category: "Unarmed", group: "Brawling", size: "medium", hands: 0, fumbleDC: 5, description: "<p>Aberrant Shape: a tentacle natural attack using your Spellcraft bonus in place of your attack bonus.</p>" },
    flags: { [SYSTEM_ID]: { attackBase: "spellcraft" }, [MODULE_ID]: { b5Source: ABERRANT_KEY } }
  };
  await actor.createEmbeddedDocuments("Item", [{ ...tentacle }, { ...tentacle, name: "Aberrant Tentacle (second)" }]);
  await h().createEffectsOn(actor, [{
    name: "Aberrant Shape", img: "icons/svg/daze.svg",
    description: "+1 status to Strength, Dexterity and Constitution; Base DR 2; two tentacle attacks; no non-innate spells.",
    changes: [
      bonusChange("system.attributes.strength", 1), bonusChange("system.attributes.dexterity", 1), bonusChange("system.attributes.constitution", 1),
      bonusChange("system.combat.naturalArmourBase", 2, "natural")
    ],
    flags: { [MODULE_ID]: { b5Source: ABERRANT_KEY } }
  }]);
  await setState(actor, { aberrantArmed: null });
  await card(actor, "Aberrant Shape", [p("Your PP reached 0: you assume your <strong>Aberrant Shape</strong> — +1 status to Strength, Dexterity and Constitution, Base DR 2, two tentacle attacks (1d6 mental, Agile, Finesse, Spellcraft to hit). You cannot cast non-innate spells. You remain in the shape while you have 0 PP.")]);
}

export async function endAberrantShape(actor, why = "") {
  const effects = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, "b5Source") === ABERRANT_KEY).map((e) => e.id);
  const items = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "b5Source") === ABERRANT_KEY).map((i) => i.id);
  if (effects.length) await actor.deleteEmbeddedDocuments("ActiveEffect", effects);
  if (items.length) await actor.deleteEmbeddedDocuments("Item", items);
  await setState(actor, { aberrantArmed: null });
  if (effects.length || items.length) await card(actor, "Aberrant Shape ends", [p(why || "The shape ends.")]);
}

/* ------------------------------------------------------------------ */
/* Turn and time sweeps                                                 */
/* ------------------------------------------------------------------ */

/** The end of a turn: Aberrant Shape's "end of your next turn". */
export async function onTurnEndedB5({ actor } = {}) {
  if (!actor || !actsFor(actor)) return;
  const armed = state(actor).aberrantArmed;
  if (!armed || !inShape(actor)) return;
  const left = Number(armed.turnEndsToGo ?? 1) - 1;
  if (left <= 0) return endAberrantShape(actor, "The end of your next turn since your PP returned: the shape ends.");
  return setState(actor, { aberrantArmed: { ...armed, turnEndsToGo: left } });
}

/** The start of a turn: Psychic Surge row 1's repeat. */
export async function onCombatUpdatedB5(combat, changes) {
  if (!("turn" in (changes ?? {})) && !("round" in (changes ?? {}))) return;
  const actor = combat?.combatant?.actor;
  if (!actor || !actsFor(actor)) return;
  const s = state(actor);
  const r = s.surgeRepeatRounds;
  const live = r?.combatId === combat.id ? Number(combat.round) <= Number(r.until) : worldTime() <= Number(s.surgeRepeatUntil ?? -1);
  if (!s.surgeRepeatUntil || !live) return;
  await psychicSurge(actor, { repeat: true });
}

/** World time: the module's timed items (row 13, Metamorphosis) and Aberrant Shape outside combat. */
export async function onWorldTimeB5() {
  if (!globalThis.game?.user?.isGM) return;
  const now = worldTime();
  for (const actor of globalThis.game.actors ?? []) {
    const expired = Array.from(actor.items ?? []).filter((i) => Number(i.getFlag?.(MODULE_ID, "b5Expires") ?? Infinity) <= now).map((i) => i.id);
    if (expired.length) await actor.deleteEmbeddedDocuments("Item", expired);
    const armed = state(actor).aberrantArmed;
    if (armed && !armed.combatId && now >= Number(armed.at) + 6 && inShape(actor)) await endAberrantShape(actor, "Your next turn has passed since your PP returned: the shape ends.");
  }
}

/* ------------------------------------------------------------------ */
/* Third Eye (Q4)                                                       */
/* ------------------------------------------------------------------ */

export async function syncThirdEye(actor) {
  const item = own(actor, "Third Eye");
  if (!item || !actsFor(actor)) return;
  const works = thirdEyeWorks(Array.from(actor.statuses ?? []));
  // ONLY THE AWARENESS: the +1 Perception is not the "Third Eye does not function" part.
  const updates = Array.from(item.effects ?? []).filter((e) => e.getFlag?.(SYSTEM_ID, "thirdEye") && e.disabled === works).map((e) => ({ _id: e.id, disabled: !works }));
  if (updates.length) await item.updateEmbeddedDocuments("ActiveEffect", updates);
}

/* ------------------------------------------------------------------ */
/* Chaotic Thoughts                                                     */
/* ------------------------------------------------------------------ */

export const CHAOTIC_THOUGHTS = Object.freeze({
  async after(ctx = {}) {
    const actor = ctx.actor;
    if (!own(actor, "Chaotic Thoughts")) return null;
    const c = combatNow();
    const used = state(actor).chaoticRound;
    const sourceUuid = String(ctx.check?.sourceUuid ?? ctx.check?.saveSource?.uuid ?? "");
    const source = sourceUuid ? await fromUuid(sourceUuid) : null;
    const sourceActor = source?.actor ?? (source?.documentName === "Actor" ? source : null);
    const offered = chaoticThoughtsOffered({
      hasAbility: true, type: ctx.type, degree: ctx.degree,
      traits: String(ctx.traits ?? "").split(/[,\s]+/), sourceIsOther: Boolean(sourceActor && sourceActor.id !== actor.id),
      usedThisRound: Boolean(c && used?.combatId === c.id && Number(used.round) === Number(c.round)),
      pp: ppOf(actor), reactionFree: !(await h().reactionRefusal?.(actor))
    });
    if (!offered) return null;
    const yes = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Chaotic Thoughts" },
      content: `<p>Spend 1 PP and your reaction: ${esc(sourceActor.name)} takes 1d6 mental damage (basic Will)?</p>`
    }).catch(() => false);
    if (!yes) return null;
    await h().spendReaction?.(actor, "Chaotic Thoughts");
    await actor.update({ "system.resources.pp.value": Math.max(0, ppOf(actor) - 1) });
    if (c) await setState(actor, { chaoticRound: { combatId: c.id, round: c.round } });
    const out = await h().basicSaveHit({ caster: actor, target: sourceActor, save: "will", dc: h().levelDC(levelOf(actor)), label: "Chaotic Thoughts", formula: "1d6", type: "mental" });
    await card(actor, "Chaotic Thoughts", [p(out?.line ?? `${esc(sourceActor.name)}: 1d6 mental (basic Will).`)]);
    return null;
  }
});

/* ------------------------------------------------------------------ */
/* Focused Recovery                                                     */
/* ------------------------------------------------------------------ */

export const FOCUSED_RECOVERY_ACTION = Object.freeze({
  key: "dsFocusedRecovery", name: "Focused Recovery", skills: ["mentalFocus"], traits: "Concentrate, Focus, Mental",
  apCost: "1", checkType: "skill", against: "selfLevelDC", minRank: 0, requiresFeat: "Focused Recovery", outcomesApplied: true,
  requirements: "You have successfully cast an Ethereal spell costing at least 2 PP since the beginning of your previous turn.",
  description: "You draw the psychic residue of your most recent spell back into yourself. Make a Medium (DC +0) level-based Mental Focus check.",
  outcomes: {
    heroic: "", critical: "Regain PP equal to half the PP expended on the qualifying spell, rounded down.", success: "Regain 1 PP.",
    partial: "No effect.", failure: "No effect.", fumble: "You take mental damage equal to the PP cost of the qualifying spell.", blunder: ""
  }
});

function focusNow(actor) {
  const c = combatNow();
  return {
    inCombat: Boolean(c), round: Number(c?.round ?? 0), turnIndex: Number(c?.turn ?? 0),
    myTurnIndex: c ? Math.max(0, c.turns.findIndex((t) => t.actor?.id === actor.id)) : 0, time: worldTime()
  };
}

/** Refuse the action without a qualifying cast, or with no Focus use left. */
export function focusedRecoveryAttempt(attempt) {
  if (attempt?.action?.key !== FOCUSED_RECOVERY_ACTION.key) return true;
  const actor = attempt.actor;
  const item = own(actor, "Focused Recovery");
  if (!item) return warn("Focused Recovery: you do not have the ability.");
  if (Number(item.system?.usesValue ?? 0) < 1) return warn("Focused Recovery: its Focus use is spent until your next daily preparation.");
  if (!focusedRecoveryQualifies(state(actor).focusCast, focusNow(actor))) return warn("Focused Recovery: you have not successfully cast an Ethereal spell of PP 2 or more since the beginning of your previous turn.");
  return true;
}

export async function onActionResolvedB5({ actor, action, degree: raw, resolvedDegree } = {}) {
  if (action?.key !== FOCUSED_RECOVERY_ACTION.key || !actor) return;
  const item = own(actor, "Focused Recovery");
  if (item) await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue ?? 0) - 1) });
  const record = state(actor).focusCast;
  const { regain, damage } = focusedRecoveryResult(String(resolvedDegree ?? raw ?? ""), record?.pp);
  if (regain) await actor.update({ "system.resources.pp.value": Math.min(ppMaxOf(actor), ppOf(actor) + regain) });
  if (damage) await h().applyTypedDamage(actor, { amount: damage, type: "mental", dr: null, naturalArmourDr: null, sourceName: "Focused Recovery" });
  await setState(actor, { focusCast: null });
  await card(actor, "Focused Recovery", [p(regain ? `Regained <strong>${regain} PP</strong>.` : damage ? `Fumble: <strong>${damage}</strong> mental damage.` : "No effect.")]);
}

/* ------------------------------------------------------------------ */
/* Spells settled: Focused Recovery's record, Transfer, Metamorphosis, summons */
/* ------------------------------------------------------------------ */

export async function onSpellSettledB5(ctx = {}) {
  const { actor, spell, spellData, degree } = ctx;
  if (!actor || !spell || !actsFor(actor)) return;
  const traditions = String(spellData?.tradition ?? spell.system?.tradition ?? "").split(/,\s*/);
  // "AN ETHEREAL SPELL COSTING AT LEAST 2 PP": the PP it was cast at (`castPP`); "THE PP EXPENDED": what was paid (`ppSpent`).
  if (own(actor, "Focused Recovery") && qualifyingEtherealCast({ traditions, degree, totalPP: ctx.castPP ?? ctx.ppSpent, cast: ctx.cast !== false })) {
    const c = combatNow();
    await setState(actor, { focusCast: { pp: Number(ctx.ppSpent ?? ctx.castPP ?? 0), round: c ? Number(c.round) : null, turnIndex: c ? Number(c.turn) : null, time: worldTime() } });
  }
  const succeeded = ["success", "critical", "heroic"].includes(String(degree));
  if (!succeeded) return;
  if (spell.name === "Transfer") return transfer(actor, ctx);
  if (spell.name === "Metamorphosis") return metamorphosis(actor, spell);
  const summon = spell.getFlag?.(SYSTEM_ID, "summon") ?? spell.flags?.[SYSTEM_ID]?.summon;
  if (summon) return summonCard(actor, spell, summon, ctx);
}

async function transfer(actor, ctx) {
  const target = Array.from(globalThis.game.user.targets ?? [])[0]?.actor;
  if (!target) return card(actor, "Transfer", [p("No target: target the studied humanoid you touch, then heal it and take the damage by hand.")]);
  const hp = target.system?.resources?.hp ?? {};
  const taken = Math.max(0, Number(hp.max ?? 0) - Number(hp.value ?? 0));
  const warpBonus = Math.max(0, Math.trunc(Number(ctx.warpMods?.healBonus ?? 0)) || 0);
  const amount = transferAmount({ chosen: 20 + warpBonus, cap: 20, warpBonus, damageTaken: taken });
  if (!amount) return card(actor, "Transfer", [p(`${esc(target.name)} has no damage to transfer.`)]);
  await h().healActor(target, amount, { magical: true });
  const me = actor.system?.resources?.hp ?? {};
  await actor.update({ "system.resources.hp.value": Number(me.value ?? 0) - amount });
  return card(actor, "Transfer", [p(`${esc(target.name)} is healed of <strong>${amount}</strong> HP; you take ${amount} damage, bypassing every resistance and immunity.`)]);
}

async function metamorphosis(actor, spell) {
  const choice = await h().chooseFromList("Metamorphosis", "Natural attack", [["Claw", "Medium claw (1d6 slashing)"], ["Bite", "Medium bite (1d6 piercing)"]]);
  if (!choice) return;
  const type = choice === "Claw" ? "slashing" : "piercing";
  await actor.createEmbeddedDocuments("Item", [{
    name: `Metamorphosis ${choice}`, type: "weapon", img: "icons/svg/pawprint.svg",
    system: { natural: true, damage: "1d6", damageType: type, attackMode: "melee", equipped: true, category: "Unarmed", group: "Brawling", size: "medium", hands: 0, fumbleDC: 5, description: "<p>Metamorphosis: Spellcraft to hit, Charisma to damage, 10 minutes.</p>" },
    flags: { [SYSTEM_ID]: { attackBase: "spellcraft", damageAbility: "charisma" }, [MODULE_ID]: { b5Expires: worldTime() + 600, b5Source: "metamorphosis" } }
  }]);
  return card(actor, "Metamorphosis", [p(`A medium <strong>${choice.toLowerCase()}</strong> (1d6 ${type}) for 10 minutes: Spellcraft to hit, Charisma to damage.`)]);
}

/** Q12: the creature from whichever loaded Actor pack has it, as a link the GM drags in; otherwise named. */
export async function findCreature(name) {
  const want = String(name).trim().toLowerCase();
  for (const pack of globalThis.game.packs ?? []) {
    if (pack.documentName !== "Actor") continue;
    const index = await pack.getIndex();
    const hit = Array.from(index).find((e) => String(e.name).trim().toLowerCase() === want);
    if (hit) return { uuid: hit.uuid ?? `Compendium.${pack.collection}.Actor.${hit._id}`, pack: pack.metadata.label };
  }
  return null;
}
async function summonCard(actor, spell, summon, ctx) {
  // THE WARPED CREATURE: Conjure Shadow's Greater (+3) and Major (+6) warps name it (`conjuredLabel`).
  const creature = String(ctx.warpMods?.conjuredLabel ?? "").trim() || summon.creature;
  const found = await findCreature(creature);
  return card(actor, spell.name, [found
    ? p(`GM: drag <strong>@UUID[${found.uuid}]{${esc(creature)}}</strong> (${esc(found.pack)}) onto the scene within range. It lasts while the spell is sustained.`)
    : p(`GM: place a <strong>${esc(creature)}</strong> within range (no loaded compendium has one). It lasts while the spell is sustained.`)], { gmOnly: false });
}

/* ------------------------------------------------------------------ */
/* Daily preparation: Wild Specialist (Q8)                              */
/* ------------------------------------------------------------------ */

async function coreSpellIndex() {
  const pack = globalThis.game.packs.get(CORE_SPELLS);
  if (!pack) return [];
  const index = await pack.getIndex({ fields: ["system.ppCost", "system.tradition", "system.specialist"] });
  return Array.from(index).map((e) => ({
    name: e.name, uuid: e.uuid ?? `Compendium.${CORE_SPELLS}.Item.${e._id}`, pp: Number(e.system?.ppCost ?? 0),
    traditions: String(e.system?.tradition ?? "").split(/,\s*/).filter(Boolean), specialist: Boolean(e.system?.specialist), source: "core"
  }));
}

async function grantSpell(actor, uuid, source, extra = {}) {
  const doc = await fromUuid(uuid);
  if (!doc) return null;
  const data = doc.toObject();
  delete data._id;
  foundry.utils.setProperty(data, `flags.${SYSTEM_ID}.grantedBy`, { sourceId: source.id, sourceName: source.name, requested: data.name });
  foundry.utils.setProperty(data, `flags.${MODULE_ID}`, { ...(data.flags?.[MODULE_ID] ?? {}), ...extra });
  const [made] = await actor.createEmbeddedDocuments("Item", [data]);
  return made;
}

export async function onDailyPreparationB5({ actor } = {}) {
  if (!actor?.isOwner) return;
  const item = own(actor, "Wild Specialist");
  if (!item) return;
  const old = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "wildSpecialist")).map((i) => i.id);
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old);
  const pool = wildSpecialistPool(await coreSpellIndex());
  if (!pool.length) return card(actor, "Wild Specialist", [p("No Core Rulebook PP 1 specialist spells could be read.")]);
  const chosen = pick(pool);
  const made = await grantSpell(actor, chosen.uuid, item, { wildSpecialist: true });
  return card(actor, "Wild Specialist", [p(`Until your next daily preparation you know <strong>${esc(made?.name ?? chosen.name)}</strong> as a Mindweaver Specialist Spell.`)]);
}

/* ------------------------------------------------------------------ */
/* Use buttons                                                          */
/* ------------------------------------------------------------------ */

/** Uncontrolled Repertoire: the next owed slot, rolled; the GM grants or redraws (Q7). */
async function uncontrolledDraw(actor, slot, tradition) {
  const known = Array.from(actor.items ?? []).filter((i) => i.type === "spell").map((i) => i.name);
  const candidates = uncontrolledCandidates(await coreSpellIndex(), { tradition, pp: slot.pp, known });
  if (!candidates.length) return card(actor, "Uncontrolled Repertoire", [p(`No ${tradition} spell at PP ${slot.pp} is left to draw: GM, choose one by hand.`)], { gmOnly: true });
  const drawn = pick(candidates);
  return card(actor, "Uncontrolled Repertoire (GM)", [
    p(`Level ${slot.level} slot, PP ${slot.pp}, tradition <strong>${tradition}</strong>: drawn <strong>@UUID[${drawn.uuid}]{${esc(drawn.name)}}</strong>.`),
    button("ur-grant", "Grant", { actor: actor.uuid, spell: drawn.uuid, pp: slot.pp, level: slot.level }),
    button("ur-draw", "Draw again", { actor: actor.uuid, pp: slot.pp, level: slot.level, tradition })
  ], { gmOnly: true });
}

/**
 * The Nightblade's 1st-level pick: "any one PP 1 Nightblade Specialist Spell",
 * from this module's spells pack (the core's spell chooser reads only the
 * core's pack, and leaves specialist spells out; found live, 14 Dec 2026).
 * Pressing again replaces the pick.
 */
async function pickNightbladeSpecialist(actor, item) {
  const pack = globalThis.game.packs.get(`${MODULE_ID}.ds-spells`);
  if (!pack) return warn("Specialist Spells: the Dreams & Shadows spells pack is missing.");
  const index = Array.from(await pack.getIndex());
  const previous = Array.from(actor.items ?? []).filter((i) => i.type === "spell" && i.getFlag?.(MODULE_ID, "nightbladeFirstPick"));
  const known = new Set(Array.from(actor.items ?? []).filter((i) => i.type === "spell" && !previous.includes(i)).map((i) => i.name));
  const options = index.filter((e) => NIGHTBLADE_PP1.includes(e.name) && !known.has(e.name)).sort((a, b) => a.name.localeCompare(b.name));
  if (!options.length) return warn("Specialist Spells: no PP 1 Nightblade specialist spell is left to choose.");
  const id = await h().chooseFromList("Specialist Spells", "Your 1st-level Nightblade specialist spell (PP 1):", options.map((e) => [e._id, e.name]));
  if (!id) return false;
  const doc = await pack.getDocument(id);
  const data = doc.toObject();
  delete data._id;
  foundry.utils.setProperty(data, `flags.${SYSTEM_ID}.grantedBy`, { sourceId: item.id, sourceName: item.name, requested: doc.name });
  foundry.utils.setProperty(data, `flags.${MODULE_ID}.nightbladeFirstPick`, true);
  if (previous.length) await actor.deleteEmbeddedDocuments("Item", previous.map((i) => i.id));
  await actor.createEmbeddedDocuments("Item", [data]);
  await card(actor, "Specialist Spells", [p(`<strong>${esc(doc.name)}</strong> added${previous.length ? ` in place of ${esc(previous.map((x) => x.name).join(", "))}` : ""}. Further Nightblade Specialist Spells come through the Specialist Spell feat.`)]);
  return true;
}

export const B5_AUTOMATIONS = Object.freeze({
  // THE NIGHTBLADE'S (core D15): Echoes of Steel's Warmage has an ability of the same name.
  "specialist spells": {
    sourceClass: "Nightblade",
    hint: "Choose your PP 1 Nightblade Specialist Spell (once).",
    async use(actor, item) {
      if (String(item?.system?.sourceClass ?? "") !== "Nightblade") { globalThis.ui?.notifications?.info(`${item?.name}: nothing to choose here.`); return false; }
      return pickNightbladeSpecialist(actor, item);
    }
  },
  "uncontrolled repertoire": {
    hint: "Roll the tradition for your next Uncontrolled Repertoire bonus spell; the GM grants it or draws again.",
    async use(actor, item) {
      const granted = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "uncontrolled")).map((i) => Number(i.system?.ppCost ?? 0));
      const [slot] = uncontrolledOutstanding(levelOf(actor), granted);
      if (!slot) { globalThis.ui?.notifications?.info("Uncontrolled Repertoire: every bonus spell your level allows is granted."); return false; }
      const r = (await roll("1d20")).total;
      const tradition = traditionForRoll(r);
      await card(actor, "Uncontrolled Repertoire", [p(`d20: ${r} — <strong>${tradition}</strong>, PP ${slot.pp} (level ${slot.level}). The GM draws the spell.`)]);
      await uncontrolledDraw(actor, slot, tradition);
      return true;
    }
  },
  "aberrant shape": {
    hint: "Dismiss your Aberrant Shape (0 AP) once you have at least 1 PP.",
    async use(actor) {
      if (!inShape(actor)) { globalThis.ui?.notifications?.info("You are not in your Aberrant Shape."); return false; }
      if (ppOf(actor) < 1) return warn("Aberrant Shape: you remain in the shape while you have 0 PP.");
      await endAberrantShape(actor, "Dismissed (0 AP).");
      return true;
    }
  }
});

/** The card buttons. */
export function bindCardButtonsB5(html) {
  for (const el of html.querySelectorAll?.("[data-ds-b5]") ?? []) {
    el.addEventListener("click", async (event) => {
      event.preventDefault();
      const d = el.dataset;
      try {
        if (d.dsB5 === "dismiss") {
          const actor = await fromUuid(d.actor);
          if (actor?.isOwner) await B5_AUTOMATIONS["aberrant shape"].use(actor);
        } else if (d.dsB5 === "blast") await chosenBlast(d.actor);
        else if (d.dsB5 === "ur-grant" && globalThis.game.user.isGM) {
          const actor = await fromUuid(d.actor);
          const source = own(actor, "Uncontrolled Repertoire");
          if (actor && source) {
            const made = await grantSpell(actor, d.spell, source, { uncontrolled: true });
            await card(actor, "Uncontrolled Repertoire", [p(`<strong>${esc(made?.name ?? "The spell")}</strong> joins your repertoire permanently, as a Mindweaver spell.`)]);
          }
          el.disabled = true;
        } else if (d.dsB5 === "ur-draw" && globalThis.game.user.isGM) {
          const actor = await fromUuid(d.actor);
          if (actor) await uncontrolledDraw(actor, { pp: Number(d.pp), level: Number(d.level) }, d.tradition);
        }
      } catch (e) { console.warn("Dreams & Shadows | Block 5 button", e); }
    });
  }
}

/* ------------------------------------------------------------------ */
/* Malicious Shadow (Q11)                                               */
/* ------------------------------------------------------------------ */

/** The pointer entry, once on an actor, becomes Eldritch Arts' spell without the Hex trait (when that module is active). */
export async function onItemCreatedB5(item, options, userId) {
  if (userId !== globalThis.game.user.id || item.type !== "spell" || !item.parent) return;
  const ext = item.getFlag?.(SYSTEM_ID, "externalSpell");
  if (!ext || !globalThis.game.modules.get(ext.module)?.active) return;
  let found = null;
  for (const pack of globalThis.game.packs ?? []) {
    if (pack.metadata.packageName !== ext.module || pack.documentName !== "Item") continue;
    const hit = Array.from(await pack.getIndex()).find((e) => e.name === ext.name);
    if (hit) { found = await pack.getDocument(hit._id); break; }
  }
  if (!found) return;
  const data = found.toObject();
  delete data._id;
  const drop = new Set((ext.removeTraits ?? []).map((t) => String(t).toLowerCase()));
  data.system.traits = String(data.system.traits ?? "").split(/,\s*/).filter((t) => t && !drop.has(t.toLowerCase())).join(", ");
  data.system.specialist = true;
  data.system.specialistClass = ext.specialistClass ?? "";
  data.flags = { ...(data.flags ?? {}), [SYSTEM_ID]: { ...(data.flags?.[SYSTEM_ID] ?? {}), ...(item.flags?.[SYSTEM_ID]?.grantedBy ? { grantedBy: item.flags[SYSTEM_ID].grantedBy } : {}) } };
  await item.parent.createEmbeddedDocuments("Item", [data]);
  await item.delete();
}

