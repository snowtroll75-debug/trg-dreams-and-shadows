/**
 * Dreams & Shadows — Block 7a (0.8.0): the rules of Chapter 5's archetypes and
 * their class feats, pure. No Foundry here; block7a-workflow.mjs does the
 * asking and the writing. Rulings: docs/blocks/BLOCK7_AUDIT.md (15 Dec 2026).
 */

const norm = (s) => String(s ?? "").trim().toLowerCase();
const int = (v) => Math.trunc(Number(v) || 0);

/** The book's degrees, from the core's keys ("blunder" reads as a Fumble, "heroic" as a Critical). */
export function bookDegreeB7(degree) {
  const d = norm(degree);
  if (d === "heroic") return "critical";
  if (d === "blunder" || d === "chaos") return "fumble";
  return d;
}

/* ---------------- Eaveswalker and Rooftop Runner ---------------- */

/** The Climb Speed: half the land Speed (rounded down to 5 feet), the whole with Rooftop Runner. */
export function eaveswalkerClimb(land, rooftop = false) {
  const n = Math.max(0, int(land));
  return rooftop ? n : Math.floor(n / 2 / 5) * 5;
}

/* ---------------- Entity Possessed ---------------- */

/** Entity Control's temporary HP: level × 5. */
export const entityTempHP = (level) => Math.max(0, int(level)) * 5;
export const ENTITY_CONTROL_SECONDS = 60;
export const ENTITY_TEMP_SECONDS = 3600;

/** Shared Reins' result, by the book's degree. */
export const SHARED_REINS = Object.freeze({
  critical: "You control your actions normally this turn.",
  success: "You decide how 1 AP is spent this turn; the entity decides the rest.",
  partial: "You may tell the entity one clear preference. It need not obey.",
  failure: "The entity keeps complete control.",
  fumble: "The entity suppresses you: no Shared Reins at the start of your next turn."
});

/** Whispered Counsel: the check read again with +2 against the same DC. Null when it gains nothing. */
export function whisperedDegree({ total, dc, resolveDegree }) {
  if (dc === null || dc === undefined || dc === "" || !Number.isFinite(Number(total)) || !Number.isFinite(Number(dc)) || typeof resolveDegree !== "function") return null;
  const d = resolveDegree(Number(total) + 2 - Number(dc));
  return d?.key ?? null;
}
export const WHISPERED_SUBJECTS = Object.freeze(["perception", "senseMotive"]);
export const whisperedApplies = ({ failed, type, subject, actionKey } = {}) => Boolean(failed) && (
  norm(actionKey) === "recallknowledge" || (norm(type) === "skill" && WHISPERED_SUBJECTS.map(norm).includes(norm(subject))));

/** Manifested Aspect's four manifestations. */
export const MANIFESTATIONS = Object.freeze({
  eyes: "Eyes Beyond: Darkvision (Perfect Darkvision if you have Darkvision)",
  flesh: "Alien Flesh: resistance to one damage type appropriate to the entity",
  form: "Predatory Form: a 1d6 natural attack with the Magical trait",
  motion: "Impossible Motion: +10 feet land Speed"
});

/* ---------------- Falseface ---------------- */

/** Never Break Character (Q4, F3): the triggering result becomes this, or stays (null). */
export const neverBreakResult = (degree) => ({ critical: "success", success: "partial" }[bookDegreeB7(degree)] ?? null);
/** It is offered on a Failure or Fumble of a check that maintains a cover. */
export const neverBreakOffered = ({ degree, subject, covered } = {}) =>
  Boolean(covered) && ["failure", "fumble"].includes(bookDegreeB7(degree)) && ["deception", "disguise", "bluff"].includes(norm(subject));

/* ---------------- Counterwatcher ---------------- */

/** Turn the Watch: what each result gives (rows and their lifetime). */
export function turnTheWatchRows(degree, observerUuid, name = "the observer") {
  const d = bookDegreeB7(degree);
  if (!["success", "partial"].includes(d) || !observerUuid) return null;
  const when = (s) => ({ checkTypes: ["skill"], subjects: [s], targetUuids: [observerUuid] });
  const row = (s) => ({ kind: "modifier", value: 2, type: "circumstance", label: "Turn the Watch", scope: `${s === "stealth" ? "Stealth" : "Deception"} checks against ${name}`, auto: true, oneShot: d === "partial", when: when(s) });
  return { seconds: d === "success" ? 600 : 0, rows: [row("stealth"), row("deception")], oneOfThem: d === "partial" };
}

/* ---------------- Language Master ---------------- */

export const BRIDGE_LOCKOUT_SECONDS = 600;
export const bridgeReady = (last, now) => last === null || last === undefined || Number(now) - Number(last) >= BRIDGE_LOCKOUT_SECONDS;
/** Bridge Tongue's duration in seconds, by degree (0: no lasting effect). */
export const bridgeSeconds = (degree) => ({ critical: 600, success: 60 }[bookDegreeB7(degree)] ?? 0);

/* ---------------- Nightmare Warden ---------------- */

/** How many creatures a Dream Vigil wards, and how far it reaches. */
export const vigilCapacity = (classBonus, widened = false) => (widened ? Math.max(2, int(classBonus)) : 1);
export const vigilRange = (widened = false) => (widened ? 120 : 60);
/** Stand Between: prevent up to twice your level. */
export const standBetweenCap = (level, damage) => Math.max(0, Math.min(int(damage), 2 * int(level)));
/** Dreamguard: the warded creature held at 1; the warden takes the Dreamscape's Level. */
export const dreamguardCost = (dreamscapeLevel) => Math.max(0, int(dreamscapeLevel));

/* ---------------- Dream feats ---------------- */

/** Dream Shaper: the scale's modifier less 2, never below 0. */
export const shapedScaleModifier = (modifier, reduction = 0) => Math.max(0, int(modifier) - Math.max(0, int(reduction)));
export const LUCID_BONUS = 2;

/* ---------------- Seamwalker ---------------- */

export const BOUNDARY_ORDER = Object.freeze(["latent", "thin", "open", "breached"]);
/** Stitch the Seam: one state towards Latent (reinforce) or Breached (loosen); null at the end. */
export function stitchedState(state, direction) {
  const i = BOUNDARY_ORDER.indexOf(norm(state));
  if (i < 0) return null;
  const j = norm(direction) === "reinforce" ? i - 1 : i + 1;
  return BOUNDARY_ORDER[j] ?? null;
}
/** How long the change holds: 1 hour, 10 minutes, or (Partial) 1 minute of stability only. */
export function stitchPlan(degree, direction) {
  const d = bookDegreeB7(degree);
  if (d === "critical") return { shift: true, seconds: 3600 };
  if (d === "success") return { shift: true, seconds: 600 };
  if (d === "partial") return { shift: false, stable: norm(direction) === "reinforce", seconds: 60 };
  return null;
}
/** Pass the Seam crosses a Thin Boundary only. */
export const passSeamRefusal = (state) => (norm(state) === "thin" ? null
  : norm(state) === "latent" ? "Pass the Seam cannot cross a Latent Boundary." : "Pass the Seam is for a Thin Boundary; an Open or Breached one may simply be crossed.");
/** Lead Through: one creature, or Class Bonus at Planes 10 ranks. */
export const leadThroughCount = (planesRanks, classBonus) => (int(planesRanks) >= 10 ? Math.max(1, int(classBonus)) : 1);

/* ---------------- Shadebound ---------------- */

export const SHADOW_SECONDS = 60;
export const shadowRange = (long = false) => (long ? 120 : 60);
export const shadowMove = (speed, long = false) => Math.max(0, int(speed)) * (long ? 2 : 1);
/** Feet between two points on a grid (Chapter 1's alternating diagonals are the core's; straight distance here is a ceiling check). */
export function gridFeet(a, b, gridSize = 100, gridDistance = 5) {
  const dx = Math.abs(Number(a?.x) - Number(b?.x)) / gridSize;
  const dy = Math.abs(Number(a?.y) - Number(b?.y)) / gridSize;
  const diag = Math.min(dx, dy);
  const straight = Math.max(dx, dy) - diag;
  return Math.round((straight + diag + Math.floor(diag / 2)) * gridDistance);
}

/* ---------------- Lay Healer ---------------- */

/** Share the Burden: up to your level of the damage left after reductions. */
export const shareCap = (level, damage) => Math.max(0, Math.min(int(damage), int(level)));
/** Draw Out Affliction's results. */
export const DRAW_OUT = Object.freeze({
  critical: { ends: true, transfer: false },
  success: { ends: true, transfer: true },
  partial: { ends: false, bonus: 2 },
  failure: { ends: false },
  fumble: { ends: false, exposed: true }
});

/* ---------------- Memory-Slip Touch ---------------- */

export const MEMORY_SLIP = Object.freeze({
  critical: "The target is unaffected and recognises that you tried to influence its mind.",
  success: "The target is unaffected.",
  partial: "Its memory becomes uncertain: −2 circumstance to Perception and Sense Motive to locate, recognise or remember your actions until the end of its next turn.",
  failure: "It forgets seeing, hearing or directly interacting with you from the beginning of your previous turn until the touch.",
  fumble: "As Failure, and the forgotten period extends to about 1 minute."
});
/** Memory-Slip is refused on a creature you damaged in the last minute. */
export const memorySlipRefusal = (lastDamagedAt, now) =>
  (lastDamagedAt !== null && lastDamagedAt !== undefined && Number(now) - Number(lastDamagedAt) < 60 ? "it has taken damage from you during the last minute." : null);

/* ---------------- Sleuth ---------------- */

export const CASEWORK_ROWS = Object.freeze([
  ["perception", "Search and other Perception checks that could advance your Active Case"],
  ["senseMotive", "Sense Motive checks that could advance your Active Case"],
  ["survival", "Track checks that could advance your Active Case"],
  ["specialist:investigationLore", "Investigation Lore checks to connect evidence or reconstruct events in your Active Case"]
]);
export const MIND_PALACE = Object.freeze({
  critical: "Answer two factual questions about evidence they have already encountered.",
  success: "Answer one factual question about evidence they have already encountered.",
  partial: "Point out one meaningful connection, contradiction or overlooked detail among their evidence.",
  failure: "Nothing new.",
  fumble: "You may give a plausible but incorrect interpretation."
});
export const PSYCHOMETRY = Object.freeze({
  critical: "The strongest significant impression, and one more detail: a dominant emotion, a sensory fragment, the nature of a significant possessor, or the broad circumstances of an important event.",
  success: "The strongest significant impression and its dominant emotion or broad character.",
  partial: "That a significant impression exists, and the strong emotion it is broadly associated with.",
  failure: "Nothing useful.",
  fumble: "You may give a misleading emotional impression."
});
