/**
 * Dreams & Shadows — Block 3: the Explorer and the Vexblade (Chapter 3), as
 * pure decisions. block3-workflow.mjs does the Foundry side.
 *
 * GRAHAM'S RULINGS (12 December 2026, docs/blocks/BLOCK3_AUDIT.md §7):
 *   Q1 Danger Sense through core seam D5 (declared on the ability).
 *   Q2 Mobile Strike counts Stride only (core seam E3, declared).
 *   Q3 Expedition Expertise is a button on the Failure card.
 *   Q4 Veiled Strike: any Flat-Footed creature; any movement for the Feint.
 *   Q5 Step of the Shadow is a button after movement; the player confirms.
 */

/** Expedition Expertise's skills, as printed. */
export const EXPEDITION_SKILLS = Object.freeze({ culture: "Culture", linguistics: "Linguistics", perception: "Perception", survival: "Survival", thievery: "Thievery" });

/** One skill, a second at 10th level. */
export const expeditionPicks = (level) => (Number(level) >= 10 ? 2 : 1);

/**
 * "your check produces a Failure against a DC no greater than your Level DC,
 * treat the result as a Partial instead. This ability cannot improve a
 * Fumble, Blunder or Chaos result."
 */
export function expeditionApplies({ type, subject, degree, chaos = false, dc = null, level = 0, skills = [] } = {}) {
  if (type !== "skill" || degree !== "failure" || chaos) return false;
  if (!(skills ?? []).includes(String(subject ?? ""))) return false;
  const n = Number(dc);
  return dc !== null && dc !== undefined && Number.isFinite(n) && n <= Number(level) + 10;
}

/** Artifact Expert: Identify Power with Culture, "Very Hard (DC +5)", whatever the tradition. */
export const ARTIFACT_IDENTIFY = Object.freeze({ action: "identifyPower", skill: "culture", modifier: Object.freeze({ label: "Artifact Expert: Very Hard (DC +5)", value: -5, type: "untyped" }) });

/**
 * Artifact Expert: "you may use Linguistics in place of the tradition skill
 * normally required. You must still meet any other requirements." The
 * tradition path's own terms (Hard, ranks at least the spell's PP, Use Magic
 * Device), with Linguistics as the skill.
 */
export function artifactReleaseOption({ hasArtifactExpert = false, spellPPCost = 0, skillRanks = {}, hasUseMagicDevice = false } = {}) {
  if (!hasArtifactExpert) return null;
  const pp = Math.max(0, Math.floor(Number(spellPPCost) || 0));
  const ranks = Math.max(0, Math.floor(Number(skillRanks?.linguistics) || 0));
  const reasons = [];
  if (ranks < pp) reasons.push(`your Linguistics ranks (${ranks}) are below the spell's ${pp} PP`);
  if (!hasUseMagicDevice) reasons.push("you do not have Use Magic Device");
  return { key: "ds-artifact-expert", label: "Linguistics (Artifact Expert)", skill: "linguistics", difficulty: "hard", dcAdjustment: 2, available: reasons.length === 0, reason: reasons.join("; ") };
}

/** Combat Glide: "You successfully hit a creature with a melee or thrown weapon Strike." */
export const combatGlideOffered = ({ hits = false, melee = false, thrown = false, focusReady = false } = {}) => Boolean(hits && (melee || thrown) && focusReady);

/**
 * Veiled Strike's Feint: the Strike Veiled Strike applied to (the round's
 * first hit on a Flat-Footed creature), after at least 10 feet of movement.
 */
export function veiledFeintOffered({ hits = false, targetFlatFooted = false, movedFeet = 0, usedThisRound = false } = {}) {
  return Boolean(hits && targetFlatFooted && !usedThisRound && Number(movedFeet) >= 10);
}

/** Is this the round a marker was made in? */
export const sameRound = (marker, round) => Boolean(marker && round && marker.combatId === round.combatId && marker.round === round.round);

/** False Opening: "A creature within your melee reach fails a melee Strike against you." */
export function falseOpeningOffered({ missed = false, melee = false, noReactions = false, distanceFeet = Infinity, reachFeet = 5, focusReady = false } = {}) {
  return Boolean(missed && melee && !noReactions && focusReady && Number(distanceFeet) <= Number(reachFeet));
}

/** A melee reach: 10 feet with a Reach weapon in hand, otherwise 5. */
export function reachFeetOf(weapons = []) {
  return (weapons ?? []).some((w) => /(^|[\s,;])reach($|[\s,;(])/i.test(String(w?.traits ?? ""))) ? 10 : 5;
}

/** Step of the Shadow is offered after a move on your own turn, while its Focus use is ready (Q5). */
export const stepOfShadowOffered = ({ ownTurn = false, moved = false, focusReady = false } = {}) => Boolean(ownTurn && moved && focusReady);
