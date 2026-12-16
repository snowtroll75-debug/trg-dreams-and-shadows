/**
 * Dreams & Shadows — Block 9a (0.12.0): the Grimoire's combat and general
 * spells; the rules the core's spell rows cannot carry, pure. The Foundry
 * halves are in block9a-workflow.mjs. Audit and Graham's rulings:
 * docs/blocks/BLOCK9_AUDIT.md (§6, 16 December 2026).
 */

const int = (v) => Math.trunc(Number(v) || 0);
const norm = (s) => String(s ?? "").trim().toLowerCase();

/** The book's degree from a key or the core's `{ key }`; Heroic and Blunder as written. */
export function degreeOf(raw) {
  const key = norm(typeof raw === "object" && raw ? raw.key : raw);
  return ["heroic", "critical", "success", "partial", "failure", "fumble", "blunder"].includes(key) ? key : "";
}
const atLeastFailure = (d) => ["failure", "fumble", "blunder"].includes(d);
const atLeastSuccess = (d) => ["heroic", "critical", "success"].includes(d);

/** The spells this block's workflow answers for. */
export const B9A_WORKFLOW_SPELLS = Object.freeze([
  "Animated Assault", "Assimilate", "Astral Weapon", "Choke", "Dissonant Reflection", "Explode Head",
  "Moonthread Snare", "Refracted Moment", "Returning Step", "Shadow Pin", "Shadow Reprisal"
]);

/* ------------------------------------------------------------------ */
/* Choke (Q3: the core's suffocation)                                   */
/* ------------------------------------------------------------------ */

/**
 * Choke's printed results:
 *   Critical: unaffected, the spell ends.
 *   Success: 1d6 subdual, begins to suffocate.
 *   Partial: as Success, one more round of air lost, 1d6 more (2d6).
 *   Failure: as Partial, 3d6.
 *   Fumble: 4d6, three rounds of air lost.
 * `{ dice, airLost, suffocates, ends }`.
 */
export function chokeResult(raw) {
  const d = degreeOf(raw);
  if (d === "heroic" || d === "critical") return { dice: "", airLost: 0, suffocates: false, ends: true };
  if (d === "success") return { dice: "1d6", airLost: 0, suffocates: true, ends: false };
  if (d === "partial") return { dice: "2d6", airLost: 1, suffocates: true, ends: false };
  if (d === "failure") return { dice: "3d6", airLost: 1, suffocates: true, ends: false };
  if (d === "fumble" || d === "blunder") return { dice: "4d6", airLost: 3, suffocates: true, ends: false };
  return { dice: "", airLost: 0, suffocates: false, ends: false };
}
/** +4 PP: "on a result of failure or less, the target gains the immobilized condition for 1 round". */
export const chokeImmobilises = (raw, unlocked) => Boolean(unlocked) && atLeastFailure(degreeOf(raw));

/* ------------------------------------------------------------------ */
/* Moonthread Snare and Shadow Pin                                      */
/* ------------------------------------------------------------------ */

/** Moonthread's land Speed penalty and whether Step is barred, by the degree. */
export function moonthreadResult(raw) {
  const d = degreeOf(raw);
  if (d === "partial") return { speed: -5, noStep: false };
  if (atLeastFailure(d)) return { speed: -10, noStep: true };
  return { speed: 0, noStep: false };
}
/** Shadow Pin's end-of-turn save: a Success or better ends the spell. */
export const shadowPinFreed = (raw) => atLeastSuccess(degreeOf(raw));

/* ------------------------------------------------------------------ */
/* Animated Assault                                                     */
/* ------------------------------------------------------------------ */

/** The sustained dice: 1d8, and 1d8 more for each +2 PP warp taken (PP 4 base). */
export function assaultSustainDice(castPP, basePP = 4) {
  const warps = Math.max(0, Math.floor((int(castPP) - int(basePP)) / 2));
  return `${1 + warps}d8`;
}

/* ------------------------------------------------------------------ */
/* Dissonant Reflection                                                 */
/* ------------------------------------------------------------------ */

/** No reactions: until the start of your next turn on a Failure, the end of your next turn on a Fumble. */
export function dissonantNoReactions(raw) {
  const d = degreeOf(raw);
  if (d === "failure") return "startOfCasterTurn";
  if (d === "fumble" || d === "blunder") return "endOfCasterTurn";
  return "";
}

/* ------------------------------------------------------------------ */
/* Explode Head (Q5)                                                    */
/* ------------------------------------------------------------------ */

export const EXPLODE_HEAD = Object.freeze({ burstFeet: 20, burstSeverity: "minor", burstType: "piercing" });
/** Its Fortitude save, made only by a target at 0 HP and still alive: Failure or worse kills. */
export const explodeHeadKills = (raw) => atLeastFailure(degreeOf(raw));
/** Who makes the Fortitude save: reduced to 0 HP by the spell, still alive, and not unaffected. */
export function explodeHeadSaves({ hp = 1, dead = false, degree = "" } = {}) {
  const d = degreeOf(degree);
  if (dead || d === "critical" || d === "heroic") return false;
  return int(hp) <= 0;
}

/* ------------------------------------------------------------------ */
/* Returning Step                                                       */
/* ------------------------------------------------------------------ */

/** The return's reach in feet: 500, or 1,000 or 1 mile with the warps (one distance option). */
export function returningReach(unlocks = []) {
  const u = new Set(unlocks);
  if (u.has("dsReturnMile")) return 5280;
  if (u.has("dsReturn1000")) return 1000;
  return 500;
}

/* ------------------------------------------------------------------ */
/* Shadow Reprisal (Q7)                                                 */
/* ------------------------------------------------------------------ */

export const REPRISAL = Object.freeze({ feet: 30 });
/** Offered: a melee Strike that hit, from a creature within 30 feet. */
export function reprisalOffered({ hits = false, melee = false, distanceFeet = Infinity } = {}) {
  return Boolean(hits) && Boolean(melee) && Number(distanceFeet) <= REPRISAL.feet;
}

/* ------------------------------------------------------------------ */
/* Assimilate (Q4)                                                      */
/* ------------------------------------------------------------------ */

export const ASSIMILATE_STAGES = Object.freeze([
  "You establish a mental link with the target creature.",
  "You gain access to the target's memories: you may use its skills for Recall Knowledge checks.",
  "You may use the target's attack bonuses, saving throws and skills for such checks.",
  "You may cast spells the target knows, of a PP no greater than the PP you cast Assimilate with, using your own PP and statistics.",
  "You may use the target's special abilities and class features, if you meet their requirements, with your own resources."
]);
