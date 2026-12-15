/**
 * Dreams & Shadows — Block 8 (0.11.0): the general feats of Chapter 5 not
 * built earlier. The rules, pure: nothing here touches Foundry. The Foundry
 * halves are in block8-workflow.mjs.
 *
 * Audit and Graham's rulings: docs/blocks/BLOCK8_AUDIT.md (15 December 2026).
 */

const int = (v) => Math.trunc(Number(v) || 0);
const norm = (s) => String(s ?? "").trim().toLowerCase();

/** The book's degrees, from the core's degree (a key, or `{ key }`). */
export function bookDegree(raw) {
  const key = norm(typeof raw === "object" && raw ? raw.key : raw);
  return ["critical", "success", "partial", "failure", "fumble"].includes(key) ? key : "";
}
export const succeeded = (d) => d === "critical" || d === "success";

/* ------------------------------------------------------------------ */
/* Ambush Position                                                     */
/* ------------------------------------------------------------------ */

export const AMBUSH = Object.freeze({ attack: 2, baseDamage: 2 });

/**
 * "If the creature has not yet acted in the combat": no round has ended, and
 * its turn comes after the one being taken. Before the first turn (round 0),
 * no one has acted. A creature not in the combat is not counted as unacted.
 */
export function notYetActed({ round = 0, currentIndex = 0, targetIndex = -1 } = {}) {
  const r = int(round);
  const t = Number.isInteger(targetIndex) ? targetIndex : -1;
  if (t < 0) return false;
  if (r <= 0) return true;
  if (r > 1) return false;
  return t > int(currentIndex);
}

/* ------------------------------------------------------------------ */
/* Crowd Ghost; Eyes Behind You                                        */
/* ------------------------------------------------------------------ */

/** Mingle costs 1 AP for you rather than 2 AP. */
export const CROWD_GHOST = Object.freeze({ apCost: "1", bonus: 2, actions: ["hide", "sneak", "dsShadowTarget"] });
/** Its +2 is for a Success only: "A Critical result uses the normal Mingle benefits; do not add this bonus a second time." */
export const crowdGhostBonus = (degree) => (degree === "success" ? CROWD_GHOST.bonus : 0);

export const EYES_BEHIND_YOU = Object.freeze({ dc: 2, action: "dsShadowTarget" });
/** "If a creature achieves only a Partial result when using Shadow Target against you, you become aware that you are being followed." */
export const eyesBehindYouNotices = (degree) => degree === "partial";

/* ------------------------------------------------------------------ */
/* Silent Hands; Ghost Entry                                           */
/* ------------------------------------------------------------------ */

/** The core's Thievery actions and this book's (Plant Object). */
export const THIEVERY_ACTIONS = Object.freeze(["pickPocket", "trickery", "disableADevice", "pickLock", "dsPlantObject"]);
/** Silent Ingress already rolls after Pick Lock and Disable a Device while Hidden. */
export const SILENT_INGRESS_ACTIONS = Object.freeze(["pickLock", "disableADevice"]);

/** "Successfully performing a Thievery action against an object" while Hidden: offered on a Success or Critical. */
export function silentHandsOffered({ actionKey = "", degree = "", hidden = false, silentIngress = false } = {}) {
  if (!hidden || !succeeded(degree)) return false;
  if (!THIEVERY_ACTIONS.includes(String(actionKey))) return false;
  if (silentIngress && SILENT_INGRESS_ACTIONS.includes(String(actionKey))) return false;
  return true;
}

/** Stealth against each observer's Perception DC: who still sees you. */
export function stealthAgainst(total, observers = []) {
  const t = Number(total);
  const seenBy = observers.filter((o) => !(t >= 10 + int(o.perception)));
  return { hidden: seenBy.length === 0, seenBy };
}

/* ------------------------------------------------------------------ */
/* Measured Dose; Refined Toxin                                        */
/* ------------------------------------------------------------------ */

/** A poison item's delivery ("injury", "contact", "ingested", "inhaled"), or "". */
export function poisonDeliveryOf(itemData) {
  const c = itemData?.flags?.["trg-prime"]?.consumable;
  if (!c || norm(c.kind) !== "poison") return "";
  return norm(c.affliction?.delivery ?? c.poison?.delivery ?? "");
}

export const MEASURED_DOSE = Object.freeze({ deliveries: ["injury", "contact"], lower: 2, doses: 2 });
/** Each measured dose: "its effective Level is 2 lower, to a minimum of Level 1". */
export const measuredLevel = (level) => Math.max(1, int(level) - MEASURED_DOSE.lower);

/**
 * Refined Toxin: "treated as 1 Level higher … This cannot increase the
 * poison's effective Level above your character Level." The new level, or
 * null when it would rise above it.
 */
export function refinedLevel(level, characterLevel) {
  const next = int(level) + 1;
  return next <= int(characterLevel) ? next : null;
}

/* ------------------------------------------------------------------ */
/* Quiet Camp                                                          */
/* ------------------------------------------------------------------ */

/**
 * "Whenever a campsite you secure gains the Security benefit": Security
 * chosen and the check a Success or Critical, or a Success with Prepared
 * Expedition ("the campsite gains both Shelter and Security").
 */
export function campGainsSecurity({ degree = "", chosen = "", preparedExpedition = false } = {}) {
  if (!succeeded(degree)) return false;
  if (norm(chosen) === "security") return true;
  return Boolean(preparedExpedition) && degree === "success";
}

/* ------------------------------------------------------------------ */
/* Unmoving Shadow                                                     */
/* ------------------------------------------------------------------ */

export const UNMOVING_SHADOW = Object.freeze({ dc: 2 });

/** An action whose traits are Attack or Movement (Graham's Q2). */
export function attackOrMovement(traits) {
  const list = (Array.isArray(traits) ? traits : String(traits ?? "").split(/[,;]/)).map(norm);
  return list.includes("attack") || list.includes("movement");
}

/** At the end of your turn: Hidden, and no Strike, move or Attack/Movement action recorded for that turn. */
export function unmovingApplies({ hidden = false, actedTurn = "", endedTurn = "" } = {}) {
  if (!hidden || !endedTurn) return false;
  return String(actedTurn) !== String(endedTurn);
}

/* ------------------------------------------------------------------ */
/* Universal Speaker                                                   */
/* ------------------------------------------------------------------ */

export const UNIVERSAL_SPEAKER = Object.freeze({ allies: 5, feet: 60, seconds: 600, save: 2, traits: ["linguistic", "word"] });
