/**
 * Dreams & Shadows — Block 2b: the Shadescape's boundaries and Psychic
 * Disturbances (Chapter 7), as pure decisions. No Foundry here:
 * shadows-workflow.mjs does the writing.
 *
 * GRAHAM'S RULINGS (12 December 2026, docs/blocks/BLOCK2B_AUDIT.md §6):
 *   Q1 a disturbance is a core peril (an NPC with the Peril section) with a
 *      Dreams & Shadows profile; its area a radius from its token or a Region.
 *   Q2 the Quiet Room's -2 through core seam E1 (registerCheckModifier).
 *   Q3 Rising Hostility: the GM targets the two creatures and Triggers it.
 *   Q4 Boundaries are a marking on Regions; Open crossings use Foundry's own
 *      Teleport Token behaviour.
 *   Q5 Find the Seam reads the nearest marked Boundary or Dreamscape Exit.
 *   Q6 the five named Shadescape hazards are not built.
 *   Q7 both sample disturbances ship, with a False Perception reference.
 *
 * WHAT IS DELIBERATELY NOT HERE (the chapter's negative rules): the
 * Shadescape marking never makes a creature count as in Dim Light, Darkness
 * or a shadow, never changes magic, Stealth or Kornargon abilities, and there
 * is no universal close-portal or dispel-disturbance action.
 */

/** "Latent, Thin, Open, Breached" — what each permits. */
export const BOUNDARY_STATES = Object.freeze({
  latent: { label: "Latent", passage: false, note: "The planes are unusually close, but no passage currently exists." },
  thin: { label: "Thin", passage: false, note: "Influence passes between the planes, but creatures cannot cross without a specific method." },
  open: { label: "Open", passage: true, note: "A stable threshold permits physical passage in one or both directions." },
  breached: { label: "Breached", passage: true, note: "The two planes overlap sufficiently that part of each realm occupies the same supernatural space." }
});
export const DIRECTIONS = Object.freeze({ twoWay: "Two-Way", oneWay: "One-Way", conditional: "Conditional" });
export const KINDS = Object.freeze({ shadescape: "the Shadescape", dreamscape: "a Dreamscape", other: "another supernatural space" });

const clean = (s) => String(s ?? "").trim();
const intOr = (v, d) => (clean(v) !== "" && Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);

/** A Region's Boundary marking, every field present. Null when the Region is not a Boundary. */
export function normaliseBoundary(raw) {
  if (!raw || typeof raw !== "object") return null;
  const state = Object.hasOwn(BOUNDARY_STATES, clean(raw.state)) ? clean(raw.state) : "latent";
  return {
    kind: Object.hasOwn(KINDS, clean(raw.kind)) ? clean(raw.kind) : "shadescape",
    state,
    stable: raw.stable !== false && clean(raw.stable) !== "false",
    direction: Object.hasOwn(DIRECTIONS, clean(raw.direction)) ? clean(raw.direction) : "twoWay",
    level: intOr(raw.level, null),
    dc: intOr(raw.dc, null),
    senses: clean(raw.senses),
    anchor: clean(raw.anchor),
    closing: clean(raw.closing),
    breach: { visibility: clean(raw.breach?.visibility), interaction: clean(raw.breach?.interaction), movement: clean(raw.breach?.movement), collapse: clean(raw.breach?.collapse) }
  };
}

/** A boundary's DC for Find the Seam: its own DC, else its Level DC; null for the GM to set. */
export function boundaryDC(boundary) {
  if (!boundary) return null;
  if (boundary.dc !== null) return boundary.dc;
  return boundary.level !== null ? boundary.level + 10 : null;
}

/**
 * What Find the Seam reveals, by degree (Chapter 4's rows). Success: the kind
 * of space. Critical: the exact point, the kind, stability, whether passage
 * functions and which way, and a Shadescape Boundary's state. Never what lies
 * beyond or how to open it.
 */
export function seamReveals(degree, boundary, regionName = "") {
  if (!boundary || !["critical", "success"].includes(degree)) return [];
  const out = [`It belongs principally to ${KINDS[boundary.kind]}.`];
  if (degree !== "critical") return out;
  const state = BOUNDARY_STATES[boundary.state];
  out.unshift(`The exact point where it meets waking reality: ${regionName || "the marked place"}.`);
  out.push(`It appears ${boundary.stable ? "stable" : "unstable"}.`);
  out.push(state.passage ? `Passage currently functions (${DIRECTIONS[boundary.direction]}).` : "Passage does not currently function.");
  if (boundary.kind === "shadescape") out.push(`It is ${state.label}: ${state.note}`);
  return out;
}

/** The Psychic Disturbance types and persistences, as printed. */
export const DISTURBANCE_TYPES = Object.freeze(["Psychic Imprint", "Thought Echo", "Emotional Residue", "Psychic Scar", "Collective Resonance", "Mental Static", "Precognitive Echo"]);
export const PERSISTENCE = Object.freeze({
  fading: "Fading: The phenomenon naturally weakens and disappears after a stated period.",
  sustained: "Sustained: Something continues to feed the disturbance; removing that source eventually causes it to fade.",
  fixed: "Fixed: The phenomenon has become part of the supernatural character of the location and requires a specific resolution.",
  recurring: "Recurring: The disturbance disappears but returns whenever its triggering circumstances recur."
});

/** A peril's Dreams & Shadows disturbance profile, every field present. Null when it has none. */
export function normaliseDisturbance(raw) {
  if (!raw || typeof raw !== "object") return null;
  const persistence = Object.hasOwn(PERSISTENCE, clean(raw.persistence)) ? clean(raw.persistence) : "fixed";
  return {
    types: (Array.isArray(raw.types) ? raw.types : clean(raw.types).split(/,\s*/)).map(clean).filter((t) => DISTURBANCE_TYPES.includes(t)),
    traits: clean(raw.traits),
    tradition: clean(raw.tradition),
    area: clean(raw.area),
    radiusFeet: Math.max(0, intOr(raw.radiusFeet, 0)),
    regionUuid: clean(raw.regionUuid),
    persistence,
    active: raw.active === true,
    manifestation: clean(raw.manifestation),
    investigation: clean(raw.investigation),
    resolution: clean(raw.resolution),
    interference: Math.min(0, intOr(raw.interference, 0)),
    otherThought: clean(raw.otherThought),
    fadingHours: Math.max(0, intOr(raw.fadingHours, 0)),
    fadingEndsAt: raw.fadingEndsAt === null || raw.fadingEndsAt === undefined ? null : Number(raw.fadingEndsAt)
  };
}

/** Does an action carry the Concentrate or Mental trait? */
export const mentalOrConcentrate = (traits) => /(^|[\s,;])(concentrate|mental)($|[\s,;])/i.test(String(traits ?? ""));

/**
 * The Quiet Room's Mental Interference: "-2-circumstance penalty to
 * Concentrate and Mental actions". Reading 3: the action's own check — a save
 * against a Mental effect is not the creature's Mental action.
 */
export function interferenceFor(profile, { type, traits } = {}) {
  if (!profile || !profile.interference || type === "save" || !mentalOrConcentrate(traits)) return 0;
  return profile.interference;
}

/** The Other Thought: a Fumble (or the core's Blunder) on a Mental or Concentrate action within. */
export function otherThoughtFires(profile, { type, traits, degree } = {}) {
  return Boolean(profile?.otherThought && type !== "save" && mentalOrConcentrate(traits) && ["fumble", "blunder"].includes(String(degree)));
}

/** Rising Hostility, by the Will save's degree (the book's; Heroic reads as Critical, Blunder as Fumble). */
export function risingHostility(degree) {
  const d = degree === "heroic" ? "critical" : degree === "blunder" ? "fumble" : degree;
  switch (d) {
    case "critical": return { frightened: 0, immuneSeconds: 3600, minuteHostile: false };
    case "success":
    case "partial": return { frightened: 0, immuneSeconds: 0, minuteHostile: false };
    case "failure": return { frightened: 1, immuneSeconds: 0, minuteHostile: false };
    case "fumble": return { frightened: 1, immuneSeconds: 0, minuteHostile: true };
    default: return null;
  }
}

/** Is a recorded immunity still running? */
export const immuneUntil = (record, now) => Number(record ?? 0) > Number(now ?? 0);

/** Has a Fading disturbance's period run out? */
export const fadingDone = (profile, now) => profile?.fadingEndsAt !== null && profile?.fadingEndsAt !== undefined && Number(now) >= Number(profile.fadingEndsAt);

/**
 * Within an area: centre-to-centre distance in feet against the radius, the
 * emitter's own half-width added, as the core's peril areas measure from the
 * emitter's edge.
 */
export function withinRadius({ from, to, radiusFeet, gridSize = 100, gridDistance = 5, emitterSquares = 1 }) {
  if (!from || !to || !(radiusFeet > 0)) return false;
  const feet = (Math.hypot(to.x - from.x, to.y - from.y) / gridSize) * gridDistance;
  return feet <= radiusFeet + ((emitterSquares * gridDistance) / 2);
}
