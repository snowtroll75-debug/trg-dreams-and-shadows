/**
 * Dreams & Shadows — Block 6 (0.7.0): the racial feats' decisions, pure.
 *
 * Every rule a racial feat adds that the core cannot read from a declaration
 * is decided here, without Foundry, so tools/verify-block6.mjs can drive it.
 * The Foundry halves are in block6-workflow.mjs.
 *
 * Audit and rulings: docs/blocks/BLOCK6_AUDIT.md (Graham, 14 December 2026).
 */

const norm = (v) => String(v ?? "").trim().toLowerCase();

/** The book's degree a core degree reads as (Heroic is a Critical, Blunder a Fumble), as Block 1 reads it. */
export function bookDegreeB6(degree) {
  const d = norm(degree);
  if (d === "heroic") return "critical";
  if (d === "blunder") return "fumble";
  return d;
}

/* Crackcrawler ------------------------------------------------------ */

/** "If a Squeeze check is required and you Fumble, treat the result as a Failure instead." */
export function crackcrawlerDegree({ actionKey, degree } = {}) {
  return norm(actionKey) === "squeeze" && bookDegreeB6(degree) === "fumble" ? "failure" : null;
}

/* Roost Consensus --------------------------------------------------- */

export const ROOST_SECONDS = 600;
/**
 * "Once every 10 minutes, when another creature successfully uses Aid to assist
 * one of your skill checks and your final result would be a Failure, you may
 * treat that result as a Partial instead if the action being attempted has a
 * Partial result … This feat does not alter a Fumble or Blunder."
 */
export function roostConsensusApplies({ degree, aided, hasPartial, lastUsed = null, now = 0 } = {}) {
  if (norm(degree) !== "failure" || !aided || !hasPartial) return false;
  return lastUsed === null || lastUsed === undefined || Number(now) - Number(lastUsed) >= ROOST_SECONDS;
}

/** A check was helped by a successful Aid: the core adds the Aid's bonus as a modifier labelled "Aid". */
export function checkWasAided(modifiers = []) {
  return (modifiers ?? []).some((m) => /\baid\b/i.test(String(m?.label ?? "")) && Number(m?.value) > 0);
}

/* Nightmare Hunter -------------------------------------------------- */

/** A successful save against a Fear effect from a known creature. */
export function nightmareHunterApplies(ctx = {}) {
  const traits = (Array.isArray(ctx.traits) ? ctx.traits : String(ctx.traits ?? "").split(/[,;]/)).map(norm);
  return String(ctx.type ?? "") === "save" && Boolean(ctx.succeeded) && traits.includes("fear") && Boolean(String(ctx.sourceUuid ?? "").trim());
}

/** The rows Nightmare Hunter grants against that creature (+2 circumstance to AB and Intimidate). */
export function nightmareHunterRows(sourceUuid, sourceName = "that creature") {
  return [
    { kind: "modifier", value: 2, type: "circumstance", label: "Nightmare Hunter", scope: `Attack checks against ${sourceName}`, auto: true, when: { checkTypes: ["attack"], targetUuids: [sourceUuid] } },
    { kind: "modifier", value: 2, type: "circumstance", label: "Nightmare Hunter", scope: `Intimidate checks against ${sourceName}`, auto: true, when: { checkTypes: ["skill"], subjects: ["intimidate"], targetUuids: [sourceUuid] } }
  ];
}

/* Unconventional Mastery -------------------------------------------- */

export const UNCONVENTIONAL_RANKS = 8;
/** "Trigger You make a skill check using a skill in which you have at least 8 ranks." */
export function unconventionalMasteryApplies({ type, ranks } = {}) {
  return String(type ?? "") === "skill" && Number(ranks) >= UNCONVENTIONAL_RANKS;
}

/* Forgot I Had This ------------------------------------------------- */

export const FORGOT_GP_PER_LEVEL = 10;
/** "…not be currency, gems, trade goods, magical equipment, special materials, alchemical items, poisons or similarly restricted goods." */
const REFUSED_TYPES = new Set(["consumable", "alchemical", "rune", "wondrous", "charged-item", "specific-item", "relic", "spell", "material"]);
const REFUSED_WORDS = /\b(coin|coins|currency|gem|gems|jewel|trade good|ingot|bar of|poison|venom|toxin|alchemical|potion|elixir|scroll|wand|staff of|rune|magic|magical|enchanted|adamantine|mithral|orichalcum|cold iron|silvered|special material)\b/i;

/** The cap on one item and on the day's total: 10 gp × Level. */
/** Services priced in the core gear list (they carry no category to tell them by). */
export const SERVICE_WORDS = /\b(lodging|stabling|meal)\b|\(mug\)/i;

export function forgotCap(level) {
  return FORGOT_GP_PER_LEVEL * Math.max(1, Math.floor(Number(level) || 1));
}
/** What is left of the day's total. */
export function forgotRemaining(level, spent = 0) {
  return Math.max(0, forgotCap(level) - Math.max(0, Number(spent) || 0));
}
/** Whether an item may be produced: mundane, priced, within what is left. Pure. */
export function forgotItemAllowed(item = {}, { level = 1, spent = 0 } = {}) {
  const type = norm(item.type);
  if (REFUSED_TYPES.has(type)) return false;
  if (!["gear", "weapon", "armour", "shield", "equipment"].includes(type)) return false;
  const sys = item.system ?? {};
  if (Number(sys.itemLevel ?? 0) > 0 || String(sys.material ?? "").trim() || sys.invested) return false;
  if (REFUSED_WORDS.test(String(item.name ?? "")) || REFUSED_WORDS.test(String(sys.category ?? ""))) return false;
  // A SERVICE IS NOT AN ITEM (live test, 14 Dec 2026): the core gear list prices lodging, stabling, meals and a
  // mug of ale, which nobody finds in a pack. Bottles, food and rations stay.
  if (SERVICE_WORDS.test(String(item.name ?? ""))) return false;
  const price = Number(sys.price ?? 0);
  if (!(price > 0)) return false;
  return price <= forgotRemaining(level, spent);
}

/* Good Enough! ------------------------------------------------------ */

/**
 * Jury-Rig's results with Good Enough!: Critical repaired; Success until the
 * next daily preparation ("daily"); Partial 1 hour; Failure 10 minutes; Fumble
 * no repair and no further consequence (0).
 */
export function goodEnoughSeconds(degree) {
  const d = bookDegreeB6(degree);
  if (d === "critical") return Infinity;
  if (d === "success") return "daily";
  if (d === "partial") return 3600;
  if (d === "failure") return 600;
  return 0;
}

/* Spiteful Defiance ------------------------------------------------- */

/** Goblin Defiance's AB bonus: +1, or +2 with Spiteful Defiance. */
export function defianceBonus(spiteful) {
  return spiteful ? 2 : 1;
}
/** "The first successful Strike you make against that creature before the end of your next turn inflicts +2 base damage." */
export function spitefulDamageRow(sourceUuid, sourceName = "that creature") {
  return { kind: "modifier", value: 2, type: "untyped", label: "Spiteful Defiance", scope: `Your first successful Strike against ${sourceName}`, auto: true, oneShot: true, when: { checkTypes: ["damage"], targetUuids: [sourceUuid] } };
}

/* Fortress of Self -------------------------------------------------- */

/** The +2 on Lucid Awakening's reroll, as a reroll answer's modifier (core 3.721.53, C9). */
export const FORTRESS_ROW = Object.freeze({ label: "Fortress of Self", value: 2, type: "circumstance" });
/** "If the new result is a Critical or Heroic success, Lucid Awakening does not become expended." */
export function fortressKeepsUse(degree) {
  return ["critical", "heroic"].includes(norm(degree));
}

/* Blackwing Omen ---------------------------------------------------- */

/** The round its first turn falls in: the combat's round, or 1 before the combat has begun. */
export function blackwingRound(combatRound) {
  return Math.max(1, Math.floor(Number(combatRound) || 0));
}
/** "Until the beginning of your second turn": it ends when your turn begins in a later round. */
export function blackwingEnds(granted, turnStart) {
  if (!granted) return true;
  if (!turnStart || turnStart.combatId !== granted.combatId) return true;
  return Number(turnStart.round) > Number(granted.round);
}
/** The DB and save rows against the chosen creature (+2 racial). */
export function blackwingDeclarations(sourceUuid, sourceName = "that creature") {
  return {
    defenceDC: [{ dc: "defence", value: 2, type: "race", label: "Blackwing Omen", scope: `against ${sourceName}`, when: { sourceUuids: [sourceUuid] } }],
    conditionals: [{ kind: "modifier", value: 2, type: "race", label: "Blackwing Omen", scope: `Saving throws against ${sourceName}`, auto: true, when: { checkTypes: ["save"], sourceUuids: [sourceUuid] } }]
  };
}

/* Speeds ------------------------------------------------------------ */

/** Versatile Claws: "a climb speed equal to half your speed" (rounded down to 5 feet). */
export function halfSpeed(land) {
  const n = Math.max(0, Math.floor(Number(land) || 0));
  return Math.floor(n / 2 / 5) * 5;
}

/* Cat Nap ----------------------------------------------------------- */

export const CAT_NAP_SECONDS = 3600;
/** "Frequency 1/hour". */
export function catNapReady(lastUsed, now) {
  return lastUsed === null || lastUsed === undefined || Number(now) - Number(lastUsed) >= CAT_NAP_SECONDS;
}

/* Nine Lives -------------------------------------------------------- */

export const NINE_LIVES_TOTAL = 9;
/** Offered on a Dying Check not already a Critical, with a Conviction point and a life left. */
export function nineLivesOffered({ degree, conviction = 0, used = 0 } = {}) {
  const d = norm(degree);
  if (d === "critical" || d === "heroic") return false;
  return Number(conviction) > 0 && Number(used) < NINE_LIVES_TOTAL;
}

/* Umbral Interposition ---------------------------------------------- */

/** "You are targeted by a physical attack while concealed by Shadow Stance." */
export function umbralRefusal({ concealed, inStance, reaction = true } = {}) {
  if (!inStance) return "Umbral Interposition: you are not in Shadow Stance.";
  if (!concealed) return "Umbral Interposition: you are not concealed by Shadow Stance.";
  if (!reaction) return "Umbral Interposition: no reaction left this round.";
  return null;
}

/* Small Shadow, Big Surprise ---------------------------------------- */

/** "You are hidden or undetected from your intended target, and the target is at least one size category larger than you." */
export function smallShadowRefusal({ hidden, ownSize, targetSize, sizeRank } = {}) {
  if (!hidden) return "Small Shadow, Big Surprise: you must be hidden or undetected from your target.";
  const a = sizeRank(ownSize);
  const b = sizeRank(targetSize);
  if (a < 0 || b < 0 || b <= a) return "Small Shadow, Big Surprise: the target must be at least one size category larger than you.";
  return null;
}

/* Shattered Mind ---------------------------------------------------- */

/** Graham's rewrite (A5): the three options. */
export const SHATTERED_MIND_OPTIONS = Object.freeze([
  ["cast", "Cast any spell from your tradition of a PP cost you can cast, even if it's not prepared"],
  ["reroll", "Reroll a failed Recall Knowledge check, treating a 1 as a 2"],
  ["undead", "Identify an undead creature within 60 feet: its name (if known), type and vulnerabilities"]
]);
/** "On chaos result … you do not expend your use of the ability for the day, but you lose an amount of PP equal to half your caster level." */
export function shatteredMindChaosPP(casterLevel) {
  return Math.floor(Math.max(0, Number(casterLevel) || 0) / 2);
}
/** "Treat a 1 as a 2 for that roll." */
export function shatteredMindDie(die) {
  return Number(die) === 1 ? 2 : Number(die);
}
