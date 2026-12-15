/**
 * Dreams & Shadows — Block 2a: the Dreamscape rules (Chapter 7), as pure
 * decisions. No Foundry here: dreamscape-workflow.mjs does the writing.
 *
 * GRAHAM'S RULINGS (12 December 2026, docs/blocks/BLOCK2A_AUDIT.md §7):
 *   Q1 the dream form is a LINKED token of the character; Dream HP are kept on
 *      the character's flag and answered for through the core's damage route.
 *   Q2 entry through the GM's tool and through granting abilities and spells.
 *   Q3 Open Exits may be drawn as Regions.
 *   Q4 Shape the Dream: check, scale, Authority gate and duration automated;
 *      what appears is the GM's.
 *   Q5 Projecting: the save is against the projecting effect's Level DC when
 *      it has one, otherwise the Dreamscape DC.
 *   Q6 Dream Defeat or Nightmare Backlash denies that sleep's rest.
 *   Q7 a dream form's consumables, charged items and activations are refused.
 *   Q8 Lucid Awakening's "anything originating in a Dreamscape": any save a
 *      creature in a Dreamscape makes.
 */

export const MODULE_ID = "trg-dreams-and-shadows";
export const SCENE_FLAG = "dreamscape";
export const STATE_FLAG = "dream";
export const FORM_FLAG = "dreamForm";
export const DREAM_MADE_FLAG = "dreamMade";

/** "Dreamscape Stability": Fluid −2, Stable +0, Rigid +2, Locked +5 (to Shape the Dream's DC). */
export const STABILITY = Object.freeze({ fluid: -2, stable: 0, rigid: 2, locked: 5 });
/** Shape the Dream's scale: Subtle +0, Practical +2, Major +5, Fundamental +10 (Authority only). */
export const SCALES = Object.freeze({
  subtle: { label: "Subtle", modifier: 0 },
  practical: { label: "Practical", modifier: 2 },
  major: { label: "Major", modifier: 5 },
  fundamental: { label: "Fundamental", modifier: 10, authorityOnly: true }
});
export const TYPES = Object.freeze(["personal", "shared", "persistent", "intrusive"]);
export const ENTRIES = Object.freeze(["mental", "physical", "projected"]);
export const PROPERTIES = Object.freeze(["binding", "nightmare", "distortedTime", "sealed", "echoing", "mirrored", "parasitic", "sentient", "contagious", "trapped"]);
const LEVEL_DC_BASE = 10;

const clean = (s) => String(s ?? "").trim();
const lower = (s) => clean(s).toLowerCase();
const intOr = (v, d) => (Number.isFinite(Number(v)) && String(v).trim() !== "" ? Math.trunc(Number(v)) : d);

/** A scene's profile, every field present and of its kind. Null when the scene is not a Dreamscape. */
export function normaliseProfile(raw) {
  if (!raw || raw.enabled === false || raw.enabled === undefined && !raw.name && !raw.level) return null;
  const list = (v, allowed) => (Array.isArray(v) ? v : clean(v).split(/[,;]/)).map(lower).filter((x) => x && (!allowed || allowed.includes(x)));
  const level = Math.max(0, intOr(raw.level, 1));
  const stability = Object.hasOwn(STABILITY, lower(raw.stability)) ? lower(raw.stability) : "stable";
  const laws = (Array.isArray(raw.laws) ? raw.laws : clean(raw.laws).split(/\n+/))
    .map((l) => (typeof l === "string" ? { text: clean(l), discoveredBy: [] } : { text: clean(l?.text), discoveredBy: Array.isArray(l?.discoveredBy) ? l.discoveredBy.map(String) : [] }))
    .filter((l) => l.text);
  return {
    enabled: true,
    name: clean(raw.name) || "Dreamscape",
    level,
    dcOverride: raw.dcOverride === null || raw.dcOverride === undefined || clean(raw.dcOverride) === "" ? null : intOr(raw.dcOverride, null),
    types: list(raw.types, TYPES),
    stability,
    entry: list(raw.entry, ENTRIES),
    anchor: clean(raw.anchor),
    authority: (Array.isArray(raw.authority) ? raw.authority : clean(raw.authority).split(/[,;\n]/)).map(clean).filter(Boolean),
    authorityText: clean(raw.authorityText),
    laws,
    properties: list(raw.properties, PROPERTIES),
    exits: clean(raw.exits),
    wakingConsequence: clean(raw.wakingConsequence),
    collapse: clean(raw.collapse),
    inhabitants: clean(raw.inhabitants),
    noShaping: raw.noShaping === true,
    noAuthority: raw.noAuthority === true,
    noCombat: raw.noCombat === true,
    allLucid: raw.allLucid === true
  };
}

/** "The Dreamscape DC": the Level DC of its Level (the creator's, or one the GM sets), or the effect's own DC. */
export function dreamscapeDC(profile) {
  if (!profile) return null;
  return profile.dcOverride ?? profile.level + LEVEL_DC_BASE;
}

export const hasProperty = (profile, key) => Boolean(profile?.properties?.includes(key));

/** Whether this creature holds Dream Authority here: named in the profile by actor UUID, id or name. */
export function holdsAuthority(profile, actor) {
  if (!profile || profile.noAuthority || !actor) return false;
  const keys = [actor.uuid, actor.id, actor.name].filter(Boolean).map((k) => lower(k));
  return profile.authority.some((a) => keys.includes(lower(a)));
}

/**
 * Shape the Dream's DC: the Dreamscape DC + Stability + scale, then the higher
 * of that and any resisting Mental Focus DC ("the higher of the normal
 * modified Dreamscape DC or your Mental Focus DC … use only the highest").
 * Authority's "+2 circumstance bonus to Shape the Dream" is a check bonus, kept apart.
 */
export function shapeDC(profile, scaleKey, resistDCs = [], scaleReduction = 0) {
  const scale = SCALES[scaleKey];
  if (!profile || !scale) return null;
  // BLOCK 7a (0.8.0): Dream Shaper — "reduce the modifier applied for the scale of the alteration by 2, to a minimum of +0".
  const scaleModifier = Math.max(0, scale.modifier - Math.max(0, Math.trunc(Number(scaleReduction) || 0)));
  const modified = dreamscapeDC(profile) + STABILITY[profile.stability] + scaleModifier;
  const resist = resistDCs.map(Number).filter(Number.isFinite);
  const highest = resist.length ? Math.max(...resist) : -Infinity;
  return { modified, resisted: highest > modified ? highest : null, dc: Math.max(modified, highest) };
}

/** Why Shape the Dream is refused here, or "". */
export function shapeRefusal(profile, scaleKey, { authority = false, lucid = false, lockedOut = false } = {}) {
  if (!profile) return "you are not in a Dreamscape";
  if (profile.noShaping) return `${profile.name} cannot be shaped`;
  if (!lucid) return "you are not Lucid (Test the Dream first)";
  if (lockedOut) return "the Dreamscape twisted your last intention; you cannot Shape the Dream until the end of your next turn";
  if (!SCALES[scaleKey]) return "choose the scale of the change";
  if (SCALES[scaleKey].authorityOnly && !authority) return "only a creature with Dream Authority may attempt a Fundamental change";
  return "";
}

/** How long a shaping lasts, by degree (Q4: the duration is said; the change is the GM's). */
export function shapeDuration(degree) {
  switch (degree) {
    case "critical": return "until deliberately changed, the scene ends or the Dreamscape collapses";
    case "success": return "10 minutes, or until deliberately changed";
    case "partial": return "until the end of your next turn (a limited or unstable version)";
    case "fumble": return "until the end of your next turn (a distorted, inconvenient or ironic version), and you cannot Shape the Dream until then";
    default: return "";
  }
}

/** A Mental Focus DC: "10 + your total modifier for that skill". */
export const skillDC = (total) => 10 + (Math.trunc(Number(total)) || 0);

/** Dream HP at entry: current HP, normal maximum, temporary HP duplicated. */
export function dreamHPAtEntry(hp = {}) {
  const max = Math.max(0, Math.trunc(Number(hp.max) || 0));
  return { hp: Math.min(max, Math.max(0, Math.trunc(Number(hp.value) || 0))), max, temp: Math.max(0, Math.trunc(Number(hp.temp) || 0)) };
}

/** A blow to the dream form: Dream Temporary HP first, then Dream HP. 0 Dream HP is Dream Defeat. */
export function dreamDamage(state, amount) {
  let incoming = Math.max(0, Math.trunc(Number(amount) || 0));
  const temp = Math.max(0, Math.trunc(Number(state?.temp) || 0));
  const absorbed = Math.min(temp, incoming);
  incoming -= absorbed;
  const hp = Math.max(0, Math.trunc(Number(state?.hp) || 0) - incoming);
  return { hp, temp: temp - absorbed, absorbed, taken: incoming, defeated: hp <= 0 };
}

/** Healing in a Dreamscape restores Dream HP, to the normal maximum. */
export function dreamHeal(state, amount) {
  const max = Math.max(0, Math.trunc(Number(state?.max) || 0));
  const before = Math.max(0, Math.trunc(Number(state?.hp) || 0));
  const hp = Math.min(max, before + Math.max(0, Math.trunc(Number(amount) || 0)));
  return { hp, healed: hp - before };
}

/**
 * Nightmare Backlash, by the Will save's degree: the dice, Frightened, and
 * Fatigued. "Cannot itself inflict a Critical Injury"; the damage is mental
 * and "genuine damage suffered by the waking creature".
 */
export function backlashPlan(degree, level) {
  const L = Math.max(0, Math.trunc(Number(level) || 0));
  switch (degree) {
    case "critical": return { formula: "", frightened: 0, fatigued: 0 };
    case "success": return { formula: String(L), frightened: 0, fatigued: 0 };
    case "partial": return { formula: `1d6 + ${L}`, frightened: 1, fatigued: 0 };
    case "failure": return { formula: `2d6 + ${L}`, frightened: 2, fatigued: 1 };
    case "fumble": return { formula: `2d6 + ${2 * L}`, frightened: 3, fatigued: 1 };
    default: return null;
  }
}

/** The book's degree a core degree reads as (Graham, 7 Dec 2026: Heroic is the Critical, Blunder the Fumble). */
export function bookDegree(degree) {
  const d = lower(degree?.key ?? degree);
  if (d === "heroic") return "critical";
  if (d === "blunder") return "fumble";
  return d;
}

/** Projected Entry: "On a Success or better, the projection is maintained. On a Partial or worse, the projection ends." */
export const projectionHolds = (degree) => ["critical", "success"].includes(bookDegree(degree));

/** Wake Yourself: automatic unless Binding; Binding asks a Will save, and only Success or better escapes. */
export function wakeOutcome(profile, degree = null) {
  if (!hasProperty(profile, "binding")) return { escapes: true, automatic: true };
  const d = bookDegree(degree);
  return { escapes: d === "critical" || d === "success", automatic: false, retryBonus: d === "partial", lockedOut: d === "fumble" };
}

/** Discern Dream Law: how many undiscovered Laws a degree reveals (Critical two, or all remaining; Success one). */
export function lawsRevealed(degree) {
  const d = bookDegree(degree);
  return d === "critical" ? 2 : d === "success" ? 1 : 0;
}

/** The next Laws this creature has not discovered, up to n. */
export function nextLaws(profile, actorId, n) {
  if (!profile || n <= 0) return [];
  const out = [];
  profile.laws.forEach((law, index) => {
    if (out.length < n && !law.discoveredBy.includes(actorId)) out.push(index);
  });
  return out;
}

/** The six actions' visibility on the sheet (core 3.721.46's shownWhen), from the dream state. */
export const showsTest = (state) => Boolean(state && !state.lucid);
export const showsLucid = (state) => Boolean(state && state.lucid);
export const showsWake = (state) => Boolean(state && state.lucid && state.entry !== "physical");

/**
 * Whether an effect made while dreaming is a dream-only condition, removed on
 * leaving ("conditions created purely within the Dreamscape end when the
 * creature leaves it"). Not for a physical entrant, whose consequences are real.
 */
export const dreamOnlyEffects = (state) => Boolean(state && state.entry !== "physical");

/** Whether a creature's dream state was made by this scene's Dreamscape. */
export const inScene = (state, sceneId) => Boolean(state && state.sceneId === sceneId);

/** Seconds a Fumble locks an action out ("1 minute"; "until the end of your next turn" is a turn marker, not seconds). */
export const MINUTE = 60;
