/**
 * Dreams & Shadows — Block 7b (0.9.0): the Assassin, Rogue, Knife Fighter,
 * Mastermind and Ranger class feats of Chapter 5, pure. No Foundry here;
 * block7b-workflow.mjs does the asking and the writing.
 *
 * Rulings: docs/blocks/BLOCK7_AUDIT.md ("Your recommendations for all", 15
 * December 2026) and Graham's four of 15 December 2026 for 7b: Sense Weakness
 * is flat-footed against your attacks only (core 3.721.57); Hidden is kept as
 * card lines (the core never ends it on attacking); One with the Kill's Fumble
 * and Blunder both read row 100; any Deadly counts for Deadly 2.
 */

const norm = (s) => String(s ?? "").trim().toLowerCase();
const int = (v) => Math.trunc(Number(v) || 0);

/** The book's degrees, from the core's keys ("blunder" stays a Blunder here: One with the Kill tells them apart). */
export function bookDegreeB7b(degree) {
  const d = norm(degree);
  if (d === "heroic") return "critical";
  if (d === "chaos") return "blunder";
  return d;
}

/** A skill DC: "10 + your total modifier for that skill". */
export const skillDC = (total) => 10 + int(total);

/* ---------------- The Death Mark and Sneak Attack ---------------- */

/** "Sneak Attack or Death Mark": the Strike qualifies when it deals Sneak Attack or strikes the mark. */
export const sneakOrMark = (ctx = {}) => Boolean(ctx.sneakAttack) || Boolean(ctx.deathMark);

/** Once per round: true when `used` is not this round's key. Out of combat (no key), always. */
export const freshThisRound = (used, roundKey) => !roundKey || used !== roundKey;

/** Armour Gap: "an amount of the target's DR equal to your Class Bonus". */
export const armourGap = (classBonus) => Math.max(0, int(classBonus));

/** Blood Signature: "+1 additional precision damage … for every 3 ranks you have in the Stealth skill". */
export const bloodSignaturePrecision = (stealthRanks) => Math.max(0, Math.floor(int(stealthRanks) / 3));
export const BLOOD_SIGNATURE_SECONDS = 60;
/** "The first time the target moves more than 10 feet on their turn". */
export const bloodSignatureBleeds = (feetThisTurn, alreadyBled = false) => !alreadyBled && Number(feetThisTurn) > 10;

/** Crippling Mark: what the target's Fortitude save leaves it with. */
export function cripplingMarkResult(degree) {
  const d = bookDegreeB7b(degree);
  if (d === "fumble" || d === "blunder") return { slowed: true, flatFootedToYou: true };
  if (d === "failure") return { slowed: true, flatFootedToYou: false };
  return { slowed: false, flatFootedToYou: false };
}

/** Killer's Patience: Advantage and +2d6 precision on the first qualifying Strike against the designated creature. */
export const KILLERS_PATIENCE_DICE = 2;

/** Measured Stalker: rounds observed undetected, and whether the next round's first attack is armed. */
/**
 * The turn that has just ENDED. The core fires trgPrimeTurnEnded after the
 * combat has advanced (combat.mjs: "the combat has already advanced"), so
 * the combat's own round and turn name the NEXT turn. The ended combatant's
 * place in the order says which: at or after the new turn, the round wrapped.
 */
/**
 * Silent Finish: "the highest Perception DC of the creatures that could see
 * you" (Graham, 15 December 2026: not every hostile creature on the scene).
 * A creature could see you when it is conscious, not Blinded, and no wall
 * blocks its sight; the GM or player then confirms the list.
 */
export const couldSee = ({ conscious = true, blinded = false, sightBlocked = false } = {}) => Boolean(conscious) && !blinded && !sightBlocked;
export function silentFinishDC(observers = []) {
  const seen = (observers ?? []).filter((o) => o?.sees);
  return seen.length ? Math.max(...seen.map((o) => skillDC(o.perception))) : null;
}

export function endedTurnOf({ round = 0, turn = 0, index = -1 } = {}) {
  const r = int(round);
  const t = int(turn);
  const i = Number.isInteger(index) ? index : -1;
  if (i < 0) return { round: r, turn: t };
  return { round: i >= t ? Math.max(0, r - 1) : r, turn: i };
}

export function measuredStalkerStep(prev = {}, { markUuid = "", undetected = false, attackedMark = false, round = 0 } = {}) {
  const watching = Boolean(markUuid) && Boolean(undetected) && !attackedMark;
  if (!watching) return { markUuid: "", rounds: 0, armedRound: 0 };
  const rounds = prev?.markUuid === markUuid ? int(prev.rounds) + 1 : 1;
  return { markUuid, rounds, armedRound: rounds >= 2 ? int(round) + 1 : 0 };
}

/**
 * One with the Kill (Graham, 15 December 2026: Fumble and Blunder both read
 * row 100). The target's Fortitude degree, one step better for it when it is
 * not flat-footed to the attack.
 */
const OWK_ORDER = ["blunder", "fumble", "failure", "partial", "success", "critical"];
export function oneWithTheKill(degree, { flatFooted = true } = {}) {
  let d = bookDegreeB7b(degree);
  if (!OWK_ORDER.includes(d)) d = "failure";
  if (!flatFooted) d = OWK_ORDER[Math.min(OWK_ORDER.length - 1, OWK_ORDER.indexOf(d) + 1)];
  switch (d) {
    case "critical": return { degree: d, raise: 0, zeroHP: false, injuryResult: null, line: "The target is unaffected; your critical is rolled normally." };
    case "success": return { degree: d, raise: 1, zeroHP: false, injuryResult: null, line: "The critical's severity is increased by one step." };
    case "partial": return { degree: d, raise: 2, zeroHP: false, injuryResult: null, line: "The critical's severity is increased by two steps." };
    case "failure": return { degree: d, raise: 2, zeroHP: true, injuryResult: null, line: "The critical's severity is increased by two steps, and the target is reduced to 0 HP, bypassing resistances (Dying follows)." };
    case "fumble": return { degree: d, raise: 0, zeroHP: false, injuryResult: 100, line: "The critical result is treated as a modified 100." };
    default: return { degree: "blunder", raise: 0, zeroHP: false, injuryResult: 100, line: "The critical result is treated as an unmodified 100." };
  }
}
export const ONE_WITH_THE_KILL_IMMUNITY_SECONDS = 3600;

/** Perfect Killing Angle: "+2 base damage", one more precision die, and Deadly (Deadly 2 if already Deadly). */
export const PERFECT_ANGLE = Object.freeze({ baseDamage: 2, precisionDice: 1 });
/** Ruthless Precision: "increase the resulting critical result by 5". */
export const RUTHLESS_RAISE = 5;

/** Silent Finish: one step higher when invisible or in Shadowy Darkness or less. */
const STEPS = ["blunder", "fumble", "failure", "partial", "success", "critical"];
export const stepUp = (degree) => {
  const d = bookDegreeB7b(degree);
  const i = STEPS.indexOf(d);
  return i < 0 ? d : STEPS[Math.min(STEPS.length - 1, i + 1)];
};

/** Toxin Marked and Marked for Poison: whose poison, and how it was delivered. */
export const isPoison = (item) => /\bpoison\b/i.test(String(item?.system?.traits ?? "")) || Boolean(item?.flags?.["trg-prime"]?.poison) || norm(item?.system?.afflictionType) === "poison";
export const injuryDelivered = (item, delivery) => norm(delivery) === "weapon" || norm(item?.flags?.["trg-prime"]?.poison?.delivery) === "injury";

/* ---------------- Knife Fighter ---------------- */

/** Bleeding Precision: Bleed equal to your Class Bonus, minimum 1. */
export const bleedingPrecision = (classBonus) => Math.max(1, int(classBonus));
export const isKnife = (group) => norm(group) === "knife" || norm(group) === "knives";

/* ---------------- Mastermind ---------------- */

/** Exploit Opening: 1d6 precision, 2d6 at BAB +12. */
export const exploitOpeningDice = (bab) => (int(bab) >= 12 ? 2 : 1);
/** Rapid Assessment: Sense Weakness's observation bonuses, +2 at 1 AP and +4 at 2 AP (core 3.721.57). */
export const RAPID_ASSESSMENT = Object.freeze({ one: 2, two: 4, label: "Rapid Assessment" });
/** Chained Analysis: −2 circumstance, counted as 1 AP of observation, a creature of the same type within 30 feet. */
export const CHAINED = Object.freeze({ modifier: -2, observationAP: 1, rangeFeet: 30 });
/** Shared Weakness and Direct the Kill reach allies within 30 feet. */
export const DIRECT_RANGE = 30;
/** Predictive Defence: +2 dodge to DB; for an ally within 10 feet. */
export const PREDICTIVE = Object.freeze({ dodge: 2, allyFeet: 10 });

/* ---------------- Ranger ---------------- */

/** Silent Hunt's longer Swift Pursuit (core 3.721.57, S9). */
export const SILENT_HUNT_REACH = Object.freeze({
  halfAt: 8, fullAt: 13, label: "Silent Hunt",
  note: "Silent Hunt: while you are Hidden from your hunted prey, this movement does not automatically make you Observed by it, if you finish where you could normally remain Hidden."
});
/** Stalker's Ambush: Keen and +2 base damage. */
export const STALKER_AMBUSH = Object.freeze({ baseDamage: 2 });
