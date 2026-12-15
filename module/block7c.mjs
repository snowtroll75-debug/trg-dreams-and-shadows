/**
 * Dreams & Shadows — Block 7c (0.10.0): the decisions behind Chapter 5's
 * Vexblade, Dilettante, Loremaster, Adventurer and Language Master feats, and
 * Venom in the Shadow and False Trail (Block 7a's, not built there).
 *
 * Pure; no Foundry. The Foundry side is block7c-workflow.mjs. Audit and
 * rulings: docs/blocks/BLOCK7_AUDIT.md (§7, "Your recommendations for all";
 * §9 for 7c). Core seams: TRG Prime 3.721.58.
 */

/** A check's degree, as the book reads it: a Heroic is a Critical, a Blunder a Fumble. */
export function bookDegree(degree) {
  // A check's outcome carries its degree as `{ key, label }` (found live, 0.10.0); an action's hook as a word.
  const d = String((degree && typeof degree === "object" ? degree.key : degree) ?? "").toLowerCase();
  if (d === "heroic") return "critical";
  if (d === "blunder") return "fumble";
  return d;
}
const atLeast = (d, floor) => {
  const order = ["fumble", "failure", "partial", "success", "critical"];
  return order.indexOf(bookDegree(d)) >= order.indexOf(floor);
};
export const succeeded = (d) => atLeast(d, "success");

/** A skill DC: 10 + the skill's total. */
export const skillDC = (total) => 10 + Math.trunc(Number(total) || 0);

/* ------------------------------------------------------------------ */
/* Vexblade                                                             */
/* ------------------------------------------------------------------ */

/**
 * Decoy Line's results against one creature: what it is denied, and the
 * row on your DB. "Critical: … cannot use reactions triggered by your
 * movement" (until the beginning of your next turn); "Success: the first
 * reaction … is lost without effect"; "Partial: +2-circumstance bonus to DB
 * against reactions triggered by your movement"; "Fumble: -2-circumstance
 * penalty to DB against that creature".
 */
export function decoyLineOutcome(degree) {
  const d = bookDegree(degree);
  if (d === "critical") return { deny: "all", db: 0 };
  if (d === "success") return { deny: "first", db: 0 };
  if (d === "partial") return { deny: null, db: 2 };
  if (d === "fumble") return { deny: null, db: -2 };
  return { deny: null, db: 0 };
}
export const DECOY_LINE = Object.freeze({ rangeFeet: 30, label: "Decoy Line" });

/** Confusing Defence: −2 on a False Opening Feint's Success, −3 on its Critical; nothing otherwise. */
export function confusingDefencePenalty(degree) {
  const d = bookDegree(degree);
  return d === "critical" ? -3 : d === "success" ? -2 : 0;
}

/** False Retreat: Combat Glide's Step is 10 feet, "provided you end the movement farther from the creature you struck". */
export const glideStepFeet = (hasFalseRetreat) => (hasFalseRetreat ? 10 : 5);

/** Master of Misdirection: once per round, after a Feint's Success or Critical. */
export const misdirectionOffered = ({ degree = "", usedThisRound = false } = {}) => succeeded(degree) && !usedThisRound;

/**
 * Veiled Strike's 0 AP Feint follows a Strike the Feint could be made from:
 * within your melee reach (Feint: "You are within melee range of the target"),
 * or, with Vexing Throw, a thrown Strike within its first range increment at
 * a creature that can see you. Asked after Veiled Strike's own test (10 feet
 * moved, a hit on a Flat-Footed creature, once a round).
 */
export function veiledFeintReaches({ melee = false, thrown = false, distanceFeet = Infinity, reachFeet = 5, rangeBand = "", vexingThrow = false, targetSees = true } = {}) {
  if (melee && Number(distanceFeet) <= Number(reachFeet)) return true;
  return Boolean(vexingThrow && thrown && rangeBand === "first" && targetSees);
}

/**
 * Slip-Blade Riposte: "A creature within your melee reach misses you with a
 * melee attack", while you wield a Light melee weapon. The core has no Light
 * category; a weapon with the Agile trait is read as Light (audit §9, R2:
 * Graham to confirm).
 */
export function slipBladeOffered({ missed = false, melee = false, noReactions = false, distanceFeet = Infinity, reachFeet = 5, lightWeapon = false } = {}) {
  return Boolean(missed && melee && !noReactions && lightWeapon && Number(distanceFeet) <= Number(reachFeet));
}
export const isLightWeapon = (traits) => /(^|[\s,;(])agile($|[\s,;)])/i.test(String(traits ?? ""));

/** Vein-Reading Strike: 1d6 precision, 2d6 at 10th level, 3d6 at 18th. */
export const veinReadingDice = (level) => (Number(level) >= 18 ? 3 : Number(level) >= 10 ? 2 : 1);
/** The actions the prediction may name (the book's examples, and Other). */
export const VEIN_READING_ACTIONS = Object.freeze(["Strike", "Stride", "Cast a Spell", "Feint", "Interact", "Raise a Shield", "Step", "Other"]);

/* ------------------------------------------------------------------ */
/* Dilettante                                                           */
/* ------------------------------------------------------------------ */

/**
 * Eclectic Cadence: the next spell, before the end of your next turn, of a
 * different tradition than the Dilettante spell noted: its Casting DC −1.
 * `noted` is `{ tradition, until }` (until: a turn key or a world time the
 * workflow compares), `now` how the workflow says the window is still open.
 */
export function cadenceApplies({ noted = null, tradition = "", open = false } = {}) {
  const t = String(tradition ?? "").toLowerCase();
  const n = String(noted?.tradition ?? "").toLowerCase();
  return Boolean(noted && open && t && n && t !== n);
}
export const CADENCE = Object.freeze({ dcDown: 1, label: "Eclectic Cadence" });

/** Specialist Curiosity: the spell's PP may not exceed your Caster Level; never High Magic; Casting DC +2. */
export function curiosityAllows({ pp = 0, casterLevel = 0, highMagic = false } = {}) {
  return !highMagic && Number(pp) <= Number(casterLevel);
}
export const CURIOSITY = Object.freeze({ dcUp: 2, label: "Specialist Curiosity" });
/** "You may select Specialist Curiosity a second time once your BSB reaches +9." */
export const curiosityPicks = (bsb) => (Number(bsb) >= 9 ? 2 : 1);

/** Practised Amateur: +2 class bonus with a Current Obsession skill (class bonuses stack: Graham, 14 December 2026). */
export const PRACTISED_AMATEUR = Object.freeze({ value: 2, type: "class", label: "Practised Amateur" });

/** Sudden Obsession: 10 minutes; once per skill per daily preparation. */
export const SUDDEN_OBSESSION = Object.freeze({ seconds: 600, conviction: 1, label: "Sudden Obsession" });
export function suddenObsessionPlan({ current = [], max = 1, used = [], skill = "", suppress = "" } = {}) {
  const k = String(skill ?? "");
  if (!k) return { ok: false, reason: "choose a skill" };
  if ((used ?? []).includes(k)) return { ok: false, reason: "that skill has already been a Sudden Obsession since your last daily preparation" };
  if ((current ?? []).includes(k)) return { ok: false, reason: "that skill is already a Current Obsession" };
  const full = (current ?? []).length >= Math.max(1, Number(max) || 1);
  if (full && !(current ?? []).includes(suppress)) return { ok: false, reason: "choose a Current Obsession to suppress", needsSuppress: true };
  return { ok: true, next: [...(current ?? []).filter((s) => !full || s !== suppress), k], suppressed: full ? suppress : "" };
}

/** Cantrip Collector: two cantrips, of two different traditions. */
export const collectorPairValid = (a, b) => Boolean(a && b && String(a.tradition).toLowerCase() !== String(b.tradition).toLowerCase());

/* ------------------------------------------------------------------ */
/* Flick-Trap Improviser (Graham's Q11)                                 */
/* ------------------------------------------------------------------ */

export const FLICK_TRAP = Object.freeze({
  tripwire: { label: "Tripwire", save: "reflex", failure: ["prone"], text: "The first creature crossing the trapped space must attempt a Reflex saving throw against the Trap DC. On a Failure it falls Prone and its movement ends." },
  snare: { label: "Snap-Snare", save: "reflex", failure: ["immobilised"], text: "The first creature crossing the space must attempt a Reflex save. On a Failure its movement immediately ends, and it becomes Immobilised by the snare. Escaping requires 1 AP to tear, cut or loosen the improvised restraint." },
  noise: { label: "Noise-Trigger", save: "", failure: [], text: "Crossing or manipulating the trapped area causes a sharp clatter, snap or rattle clearly audible within 60 feet. No saving throw is permitted, although creatures capable of detecting the trap may avoid it." }
});
/** "Its Trap DC is equal to the DC of the skill that you use." */
export const flickTrapDC = (skillTotal) => skillDC(skillTotal);
/** At most Class Bonus traps (at least 1); beyond that the oldest are unstable. Returns the ones to disable, oldest first. */
export function flickTrapsOver(existing = [], classBonus = 1) {
  const max = Math.max(1, Math.trunc(Number(classBonus) || 0));
  const sorted = [...(existing ?? [])].sort((a, b) => Number(a.at ?? 0) - Number(b.at ?? 0));
  const over = sorted.length + 1 - max;
  return over > 0 ? sorted.slice(0, over) : [];
}

/* ------------------------------------------------------------------ */
/* Loremaster                                                           */
/* ------------------------------------------------------------------ */

export const LOREMASTER_SKILLS = Object.freeze(["arcana", "culture", "linguistics", "nature", "occultism", "planes", "religion"]);

/** Applied Scholarship: +1, +2 on a Critical; nothing below a Success. */
export const appliedScholarshipBonus = (degree) => (bookDegree(degree) === "critical" ? 2 : succeeded(degree) ? 1 : 0);

/** Scholar's Rebuttal: +4 on a Critical, +2 on a Success. */
export const rebuttalBonus = (degree) => (bookDegree(degree) === "critical" ? 4 : succeeded(degree) ? 2 : 0);

/** A recorded subject, as Annotated Memory names it. */
export const subjectKey = (text) => String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** Is this a Recall Knowledge or Research check? */
export const isRecallOrResearch = (actionKey) => ["recallKnowledge", "research"].includes(String(actionKey ?? ""));

/* ------------------------------------------------------------------ */
/* Adventurer                                                           */
/* ------------------------------------------------------------------ */

/** Echoes of the Forgotten's four results (the GM's choice or a random roll: Graham's Q12). */
export const ECHOES_RESULTS = Object.freeze([
  "The name of a past inhabitant or event associated with the location",
  "A useful clue or weakness related to a current threat",
  "A protective ward that grants you and allies +1 to saves in this area for 1 hour",
  "A minor historical insight that grants you advantage on your next skill check here"
]);
/** "If performed more than once in a 24-hour period, you must make a Hard (DC +2) Exhaustion check." */
export const echoesTiring = (lastAt, now) => Number.isFinite(Number(lastAt)) && lastAt !== null && Number(now) - Number(lastAt) < 86400;

/** Story for Every Battle: Perform or Diplomacy in place of AB on Aid Offensive and Aid Defensive, if it is better. */
export function storyForBattle({ perform = 0, diplomacy = 0, ab = 0 } = {}) {
  const p = Number(perform) || 0;
  const d = Number(diplomacy) || 0;
  const skill = p >= d ? "perform" : "diplomacy";
  const best = Math.max(p, d);
  const delta = best - (Number(ab) || 0);
  return delta > 0 ? { skill, delta } : null;
}
export const AID_ATTACKS = Object.freeze(["aidOffensive", "aidDefensive"]);

/* ------------------------------------------------------------------ */
/* Language Master                                                      */
/* ------------------------------------------------------------------ */

/** Battlefield Cant's three commands. */
export const CANT = Object.freeze({
  advance: { label: "Advance", line: "may Step 5 feet at once as a Free Action" },
  strike: { label: "Strike True", value: 1, line: "+1 circumstance to its next attack before the end of its next turn" },
  hold: { label: "Hold Fast", value: 1, line: "+1 DB against the next attack targeting it before the end of its next turn" }
});
export const CHORUS_FEET = 30;
