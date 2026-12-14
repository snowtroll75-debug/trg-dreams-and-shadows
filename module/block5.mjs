/**
 * Dreams & Shadows — Block 5, the decisions: the Mindweaver, its Psychic
 * Awakenings and the specialist spells. Pure; no Foundry. The Foundry side
 * is block5-workflow.mjs.
 *
 * Graham's rulings of 13 December 2026 (Block 5 audit §8, Q1–Q12, all as
 * recommended) are cited where they decide something.
 */

/* ------------------------------------------------------------------ */
/* What counts as a Mindweaver spell (Q6)                               */
/* ------------------------------------------------------------------ */

/**
 * A spell cast through the Mindweaver class: the caster has the class, and
 * the spell is neither an item's, an innate spell, a ritual nor a stored
 * release. "Mindweaver spell" in Wild Psion, Focused Recovery and the
 * Uncontrolled Repertoire's "counts as a Mindweaver spell" all read this.
 */
export function mindweaverCast({ hasMindweaver = false, innate = false, itemCast = false, ritual = false, stored = false } = {}) {
  return Boolean(hasMindweaver) && !innate && !itemCast && !ritual && !stored;
}

/* ------------------------------------------------------------------ */
/* Wild Psion and the Psychic Surge                                     */
/* ------------------------------------------------------------------ */

/**
 * "Whenever your Cast a Spell check with a PP 2 or greater Mindweaver spell
 * produces a Chaos result, replace the normal Resonance event with a roll on
 * the Psychic Surge table." The PP is the total after warping (the surge
 * table's own note). Only a Chaos result: a named natural or a fumble's 66
 * is not "a Chaos result" and keeps its Resonance event.
 */
export function wildPsionReplaces({ hasWildPsion = false, trigger = "", pp = 0, mindweaver = false } = {}) {
  return Boolean(hasWildPsion) && trigger === "chaos" && Number(pp) >= 2 && Boolean(mindweaver);
}

// No full stop: the core's card ends the reason with its own (found live, 14 Dec 2026).
export const WILD_PSION_REASON = "Wild Psion: a Psychic Surge replaces the Resonance event";

/**
 * What one Psychic Surge resolves to, given the d20 and (for 20) the two
 * further rolls. Row 20: "Roll twice … If either new roll is also 20,
 * resolve one normal Resonance event instead of rolling again." Returns the
 * rows to apply in order and whether a normal Resonance event is due.
 */
export function surgeRows(first, again = []) {
  const n = Math.trunc(Number(first) || 0);
  if (n !== 20) return { rows: n >= 1 && n <= 19 ? [n] : [], resonance: false };
  const twice = (Array.isArray(again) ? again : []).slice(0, 2).map((r) => Math.trunc(Number(r) || 0));
  const resonance = twice.includes(20);
  return { rows: twice.filter((r) => r >= 1 && r <= 19), resonance };
}

/**
 * Row 1's repeat: "For 1 minute, roll again on this table at the start of
 * each of your turns. Ignore further results of 1." A 1 rolled during the
 * minute is ignored (no surge); anything else applies.
 */
export function repeatSurgeRow(roll) {
  const n = Math.trunc(Number(roll) || 0);
  return n === 1 ? null : n;
}

/** How each row is carried (Block 5 audit §2; Q6: 5, 6 and 12 are cards). */
export const SURGE_HANDLING = Object.freeze({
  1: "repeat", 2: "selfHeal", 3: "teleport", 4: "drBonus", 5: "card", 6: "card", 7: "language",
  8: "fastHealing", 9: "ppSwing", 10: "hpSwing", 11: "physicalSkills", 12: "card", 13: "allClassSkills",
  14: "chosenBlast", 15: "allyBlast", 16: "abilityUp", 17: "abilityDown", 18: "costUp", 19: "costDown"
});

/** Row 9: "On an even result, regain that many PP; on an odd result, lose that many PP, to a minimum of 0." */
export function ppSwing(roll, ppNow, ppMax) {
  const r = Math.trunc(Number(roll) || 0);
  const now = Math.max(0, Math.trunc(Number(ppNow) || 0));
  const max = Math.max(now, Math.trunc(Number(ppMax) || 0));
  return r % 2 === 0 ? Math.min(max, now + r) : Math.max(0, now - r);
}

/** Row 10: even heals, odd deals mental damage. */
export function hpSwing(roll) {
  const r = Math.trunc(Number(roll) || 0);
  return r % 2 === 0 ? { heal: r, damage: 0 } : { heal: 0, damage: r };
}

/** Rows 16 and 17: the ability rolled on a d6, in the sheet's order. */
export const ABILITY_ORDER = Object.freeze(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]);
export function abilityForRoll(d6) {
  const i = Math.trunc(Number(d6) || 0) - 1;
  return ABILITY_ORDER[i] ?? null;
}

/** Row 3: a random horizontal direction on a d8, as compass points (0° is north, clockwise). */
export function directionForRoll(d8) {
  const i = Math.trunc(Number(d8) || 0) - 1;
  return i >= 0 && i < 8 ? i * 45 : null;
}

/** Rows 18 and 19, applied to a cast's PP: "+1d4" never below the price, "−1d4" to a minimum of 0. */
export function surgeCostDelta(kind, roll) {
  const r = Math.max(0, Math.trunc(Number(roll) || 0));
  if (kind === "costUp") return { ppDelta: r, floor: 0 };
  if (kind === "costDown") return { ppDelta: -r, floor: 0 };
  return null;
}

/* ------------------------------------------------------------------ */
/* Uncontrolled Repertoire (Q7)                                         */
/* ------------------------------------------------------------------ */

/** The random tradition: 1–10 Ethereal, 11–16 Arcane, 17–19 Verdant, 20 Divinity. */
export function traditionForRoll(d20) {
  const n = Math.trunc(Number(d20) || 0);
  if (n >= 1 && n <= 10) return "ethereal";
  if (n >= 11 && n <= 16) return "arcane";
  if (n >= 17 && n <= 19) return "verdant";
  if (n === 20) return "divinity";
  return null;
}

/**
 * The PP of every bonus spell a Wilder of this level is owed, by the
 * printed schedule (1st: PP 0 and PP 2; 3rd: PP 4; … 15th: PP 16), as
 * `{ level, pp }` slots in order.
 */
export const UNCONTROLLED_SCHEDULE = Object.freeze([
  [1, [0, 2]], [3, [4]], [5, [6]], [7, [8]], [9, [10]], [11, [12]], [13, [14]], [15, [16]]
]);
export function uncontrolledSlots(level) {
  const lvl = Math.trunc(Number(level) || 0);
  return UNCONTROLLED_SCHEDULE.filter(([l]) => l <= lvl).flatMap(([l, pps]) => pps.map((pp) => ({ level: l, pp })));
}

/** The slots not yet filled, given the PP of the spells already granted (one per slot). */
export function uncontrolledOutstanding(level, grantedPP = []) {
  const left = [...(grantedPP ?? []).map((n) => Math.trunc(Number(n) || 0))];
  return uncontrolledSlots(level).filter((slot) => {
    const i = left.indexOf(slot.pp);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}

/**
 * The candidates for one draw: Core Rulebook spells (Q7, as Q8's ruling) of
 * the tradition and exact PP, not specialist, not High Magic, not already
 * known. `index` rows are `{ name, uuid, pp, traditions, specialist, highMagic, source }`.
 */
export function uncontrolledCandidates(index = [], { tradition, pp, known = [] } = {}) {
  const have = new Set((known ?? []).map((n) => String(n).trim().toLowerCase()));
  return (index ?? []).filter((s) => s.source === "core" && !s.specialist && !s.highMagic
    && Number(s.pp) === Number(pp)
    && (s.traditions ?? []).includes(tradition)
    && !have.has(String(s.name).trim().toLowerCase()));
}

/* ------------------------------------------------------------------ */
/* Wild Specialist (Q8)                                                 */
/* ------------------------------------------------------------------ */

/** The pool: the Core Rulebook's PP 1 specialist spells (11 December ruling), requirements bypassed. */
export function wildSpecialistPool(index = []) {
  return (index ?? []).filter((s) => s.source === "core" && s.specialist && Number(s.pp) === 1);
}

/* ------------------------------------------------------------------ */
/* Aberrant Shape (Q5)                                                  */
/* ------------------------------------------------------------------ */

/**
 * What happens to the Outlander's shape when PP change.
 *  - PP fall to 0 and no shape → "enter".
 *  - In the shape and PP rise to at least 1 → "arm" (the dismiss button, and
 *    the end at the end of the Outlander's next turn), unless already armed.
 *  - In the shape and PP fall back to 0 → "disarm": "You remain in Aberrant
 *    Shape while you have 0 PP".
 */
export function aberrantShapeChange({ hasAbility = false, inShape = false, armed = false, ppBefore = 0, ppAfter = 0 } = {}) {
  if (!hasAbility) return null;
  const before = Number(ppBefore) || 0;
  const after = Number(ppAfter) || 0;
  if (!inShape) return after <= 0 && before > 0 ? "enter" : null;
  if (after >= 1 && !armed) return "arm";
  if (after <= 0 && armed) return "disarm";
  return null;
}

/** "You cannot cast non-innate spells" while in the shape. */
export function aberrantRefusal({ inShape = false, innate = false } = {}) {
  return inShape && !innate ? "Aberrant Shape: you cannot cast non-innate spells while in your Aberrant Shape." : null;
}

/** The shape's turn-end sweep: armed and the Outlander's own turn ended → the shape ends. */
export function aberrantEndsNow({ inShape = false, armed = false, armedTurnPassed = false } = {}) {
  return Boolean(inShape && armed && armedTurnPassed);
}

/* ------------------------------------------------------------------ */
/* Third Eye (Q4)                                                       */
/* ------------------------------------------------------------------ */

/** "Third Eye does not function while you are Unconscious or Stunned." */
export function thirdEyeWorks(conditions = []) {
  const set = new Set((conditions ?? []).map((c) => String(c).toLowerCase()));
  return !set.has("unconscious") && !set.has("stunned");
}

/* ------------------------------------------------------------------ */
/* Chaotic Thoughts                                                     */
/* ------------------------------------------------------------------ */

/**
 * "Once per round, when you achieve a Critical or Heroic result on such a
 * saving throw [against a Mental effect] against an effect created by
 * another creature, you may spend 1 PP as a reaction to inflict 1d6 mental
 * damage upon that creature."
 */
export function chaoticThoughtsOffered({ hasAbility = false, type = "", degree = "", traits = [], sourceIsOther = false, usedThisRound = false, pp = 0, reactionFree = true } = {}) {
  if (!hasAbility || type !== "save" || usedThisRound || !reactionFree || !sourceIsOther) return false;
  if (Number(pp) < 1) return false;
  if (!["critical", "heroic"].includes(String(degree))) return false;
  return (traits ?? []).map((t) => String(t).toLowerCase()).includes("mental");
}

/* ------------------------------------------------------------------ */
/* Specialist access by Awakening (Q9)                                  */
/* ------------------------------------------------------------------ */

/**
 * A specialist spell with an Awakening trait opens to a Mindweaver of that
 * Awakening only. The spell carries no class tag (so no other rule opens
 * it); this opens it to the right Awakening.
 */
export function awakeningOpens(spellAwakening, actorAwakenings = []) {
  const a = String(spellAwakening ?? "").trim().toLowerCase();
  if (!a) return false;
  return (actorAwakenings ?? []).some((x) => String(x).trim().toLowerCase() === a);
}

/* ------------------------------------------------------------------ */
/* Focused Recovery                                                     */
/* ------------------------------------------------------------------ */

/**
 * "You have successfully cast an Ethereal spell costing at least 2 PP since
 * the beginning of your previous turn." A record is kept per qualifying
 * cast: `{ pp, round, turnIndex, time }`. In combat it qualifies when cast
 * in this round, or last round at or after the caster's own turn (reading
 * 6); outside combat, within the last minute (60 seconds of world time).
 */
export function focusedRecoveryQualifies(record, { inCombat = false, round = 0, turnIndex = 0, myTurnIndex = 0, time = 0 } = {}) {
  if (!record || Number(record.pp) < 2) return false;
  // A RECORD MADE OUTSIDE COMBAT has no round (null, which Number() reads as 0; found live, 14 Dec 2026): it keeps the minute.
  if (inCombat && record.round !== null && record.round !== undefined && Number.isFinite(Number(record.round))) {
    const r = Number(record.round);
    if (r === round) return true;
    return r === round - 1 && Number(record.turnIndex) >= Number(myTurnIndex);
  }
  return Number(time) - Number(record.time) <= 60;
}

/** The ladder: Critical half the PP (down), Success 1, Fumble mental damage equal to the PP. */
export function focusedRecoveryResult(degree, pp) {
  const d = { heroic: "critical", blunder: "fumble" }[degree] ?? degree;
  const cost = Math.max(0, Math.trunc(Number(pp) || 0));
  if (d === "critical") return { regain: Math.floor(cost / 2), damage: 0 };
  if (d === "success") return { regain: 1, damage: 0 };
  if (d === "fumble") return { regain: 0, damage: cost };
  return { regain: 0, damage: 0 };
}

export const ETHEREAL = "ethereal";
/** Does a settled cast qualify for Focused Recovery? */
export function qualifyingEtherealCast({ traditions = [], degree = "", totalPP = 0, cast = true } = {}) {
  const ok = ["success", "critical", "heroic"].includes(String(degree));
  return Boolean(cast) && ok && Number(totalPP) >= 2 && (traditions ?? []).map((t) => String(t).toLowerCase()).includes(ETHEREAL);
}

/* ------------------------------------------------------------------ */
/* Transfer                                                             */
/* ------------------------------------------------------------------ */

/** "Up to 20 hit points" (+5 a warp), no more than the target's damage. */
export function transferAmount({ chosen = 0, cap = 20, warpBonus = 0, damageTaken = 0 } = {}) {
  const most = Math.max(0, Math.trunc(Number(cap) || 0) + Math.trunc(Number(warpBonus) || 0));
  return Math.max(0, Math.min(Math.trunc(Number(chosen) || 0), most, Math.max(0, Math.trunc(Number(damageTaken) || 0))));
}

/* ------------------------------------------------------------------ */
/* Tables the workflow reads                                            */
/* ------------------------------------------------------------------ */

/** The specialist spells that carry an Awakening trait (the book's trait lines; checked against the pack by verify-block5). */
export const AWAKENING_SPELLS = Object.freeze({
  "Calming Mantle": "Sensitive", "Flood of Emotions": "Sensitive", "Inner Voice": "Sensitive",
  "Durability": "Undying", "Metamorphosis": "Outlander", "Precognition": "Illuminated"
});
export const AWAKENING_NAMES = Object.freeze(["Illuminated", "Outlander", "Sensitive", "Undying", "Wilder"]);

/** "Select any one PP 1 Nightblade Specialist Spell": the four this book prints at PP 1 (Slither is PP 3). */
export const NIGHTBLADE_PP1 = Object.freeze(["Compelling Question", "Consume Light", "Shadow Spy", "Silent Combat"]);

/** Surge row 2: Self Healing (PP 2, 2d8; +1d8 a +2 PP warp) at the triggering spell's PP. */
export function selfHealingDice(pp) {
  const n = Math.trunc(Number(pp) || 0);
  if (n < 2) return 0;
  return 2 + Math.floor((n - 2) / 2);
}

/** Seconds of world time a timed result lasts, and in rounds (6 seconds each) inside combat. */
export function roundsFor(seconds) {
  return Math.max(1, Math.ceil(Math.max(0, Number(seconds) || 0) / 6));
}
