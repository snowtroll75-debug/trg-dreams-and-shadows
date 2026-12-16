/**
 * Dreams & Shadows — Block 9b (0.13.0): the Grimoire's Dream, Shadescape and
 * Psychic Disturbance spells. Pure rules: no Foundry, so the verify suite can
 * import them. The workflow is block9b-workflow.mjs; the dream actions read
 * these through module/dreamscape-workflow.mjs.
 *
 * A Block 9b spell that changes one of Chapter 7's dream actions leaves an
 * Active Effect on the creature, flagged `trg-dreams-and-shadows.b9b`:
 *   { mods: [{ on, value, label, first? }] }   a status bonus to that action
 *   { reroll: { on, label, spent? } }          once: a reroll after a failure
 *   { eclipse: "partial" | "failure" }         Eclipse of Authority's grip
 *   { dreamTemp: n }                           Dream Armour's temporary Dream HP
 *   { covenant: true }                         Dreamward Covenant
 *   { censer: n }                              Censer of Quiet Thought
 *   { counteract: { label, trigger } }         a later counteract (Q6)
 * Audit and rulings: docs/blocks/BLOCK9_AUDIT.md (§6 and Q10).
 */
export const B9B_FLAG = "b9b";

/** The dream actions a Block 9b spell can touch. */
export const DREAM_ON = Object.freeze(["testTheDream", "shapeTheDream", "resistShaping", "discernDreamLaw", "wakeYourself", "backlash"]);

const int = (v) => Math.trunc(Number(v) || 0);
const live = (e) => e && !e.disabled;
const b9bOf = (e) => e?.flags?.["trg-dreams-and-shadows"]?.[B9B_FLAG] ?? null;

/** The core's degree keys read as the book's: Heroic is the Critical, Blunder the Fumble. */
export function degreeOf(raw) {
  const k = String(raw?.key ?? raw ?? "").toLowerCase();
  if (k === "heroic") return "critical";
  if (k === "blunder") return "fumble";
  return k;
}
export const atLeastSuccess = (d) => ["critical", "success"].includes(degreeOf(d));
export const failed = (d) => ["failure", "fumble"].includes(degreeOf(d));

/**
 * The status bonuses Block 9b spells give one dream action. Status bonuses
 * do not stack: only the highest counts. A `first` bonus (Dreamkeeper's
 * Blessing) applies only to the first Test the Dream in each Dreamscape.
 */
export function dreamSpellBonus(effects, on, { firstDone = false } = {}) {
  let best = null;
  for (const e of Array.from(effects ?? [])) {
    if (!live(e)) continue;
    for (const m of b9bOf(e)?.mods ?? []) {
      if (m?.on !== on || (m.first && firstDone)) continue;
      const value = int(m.value);
      if (value > 0 && (!best || value > best.value)) best = { label: String(m.label ?? e.name ?? "Spell"), value, effectId: e.id ?? null };
    }
  }
  return best;
}

/** As a modifier row for the core's rollCheck, or none. */
export function dreamSpellModifiers(effects, on, opts = {}) {
  const b = dreamSpellBonus(effects, on, opts);
  return b ? [{ label: b.label, value: b.value, type: "status" }] : [];
}

/** The first unspent reroll a spell gives this action, if any. */
export function rerollFor(effects, on) {
  for (const e of Array.from(effects ?? [])) {
    const r = b9bOf(e)?.reroll;
    if (live(e) && r?.on === on && !r.spent) return { effectId: e.id ?? null, label: String(r.label ?? e.name ?? "Spell") };
  }
  return null;
}

/** Eclipse of Authority: Partial strips Authority's +2 to Shape; Failure or worse also stops Resist Shaping. */
export function eclipseOf(effects) {
  let partial = false, failure = false;
  for (const e of Array.from(effects ?? [])) {
    const g = live(e) ? b9bOf(e)?.eclipse : null;
    if (g === "partial") partial = true;
    if (g === "failure") { partial = true; failure = true; }
  }
  return { noAuthorityBonus: partial, noResist: failure };
}

/** Eclipse's grip by the save's degree: "" (none), "partial" or "failure". */
export function eclipseGrip(raw) {
  const d = degreeOf(raw);
  if (d === "partial") return "partial";
  if (d === "failure" || d === "fumble") return "failure";
  return "";
}

/** Censer of Quiet Thought: the most penalty points ignored (2, or 4 with the warp). */
export function censerIgnores(effects) {
  let n = 0;
  for (const e of Array.from(effects ?? [])) if (live(e)) n = Math.max(n, int(b9bOf(e)?.censer));
  return n;
}

/** A Mental Interference penalty (negative) less what the Censer lets the creature ignore. */
export function censeredPenalty(value, ignores) {
  const v = int(value);
  if (v >= 0) return v;
  return Math.min(0, v + Math.max(0, int(ignores)));
}

/**
 * Dream Armour: temporary Dream HP "subject to the normal rules for
 * temporary HP" — they do not stack; the higher stands.
 */
export function armourTemp(currentTemp, granted) {
  return Math.max(Math.max(0, int(currentTemp)), Math.max(0, int(granted)));
}
/** When the spell ends: whatever of the granted points is left goes. */
export function armourEnds(currentTemp, granted) {
  const now = Math.max(0, int(currentTemp));
  return now - Math.min(now, Math.max(0, int(granted)));
}
export const armourGrant = (unlocks = []) => (unlocks.includes("dsArmourFour") ? 12 : 8);

/** Nightmare Rebuke's extra 1d8: in a Nightmare Dreamscape, against a creature with Dream Authority. */
export const rebukeExtra = ({ nightmare = false, authority = false } = {}) => Boolean(nightmare && authority);
/** The basic save's rate for the extra die (Critical none, Success half, otherwise full). */
export function basicRate(raw) {
  const d = degreeOf(raw);
  if (d === "critical") return 0;
  if (d === "success") return 0.5;
  return 1;
}

/** Familiar Anchor's four results (whispered to the GM to answer). */
export const FAMILIAR_ANCHOR = Object.freeze({
  critical: "Tell them whether the candidate is an Anchor, and one clue to the way it sustains the Dreamscape.",
  success: "Tell them whether the candidate is an Anchor.",
  partial: "Tell them whether its presence appears significant, without confirmation.",
  failure: "No reliable information.",
  fumble: "No reliable information."
});

/** Citadel of the Mind (Q10): +4 to the resister's Mental Focus DC. */
export const CITADEL_DC = 4;
/** Each resisting creature's DC with its Citadel bonus (the highest counts, as Resist Shaping says). */
export const resistDC = (mentalFocusTotal, bonus = 0) => 10 + int(mentalFocusTotal) + Math.max(0, int(bonus));

/** Shape the Dream as Dream Forge allows: Practical, or Major with the warp. */
export const forgeScales = (unlocks = []) => (unlocks.includes("dsForgeMajor") ? ["practical", "major"] : ["practical"]);

/** The Grove's preset profile (Q9). */
export function groveProfile({ casterName = "", level = 1 } = {}) {
  return {
    enabled: true, name: `Grove Between Worlds (${casterName})`, level: Math.max(1, int(level)),
    types: ["shared"], entry: ["projected"], stability: "stable", allLucid: true, noCombat: true,
    authority: casterName ? [casterName] : [],
    laws: ["Only Subtle or Practical changes may be made here.", "Any participant may Wake Yourself without a check."],
    exits: "Any participant may Wake Yourself without a check.",
    collapse: "When the spell ends, every participant returns to physical awareness."
  };
}

/** Oneiric Exchange: each token takes the next one's place (two: a swap; three: a rotation). */
export function rotatePlaces(places) {
  const list = Array.from(places ?? []);
  if (list.length < 2) return list;
  return list.map((_, i) => list[(i + 1) % list.length]);
}
