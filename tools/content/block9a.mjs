/**
 * Dreams & Shadows — Block 9a (0.12.0): Chapter 8's Grimoire, the 40 combat
 * and general spells (the audit's §3a).
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block9.py into book-text-block9.json; nothing is retyped. Each
 * spell's effects use the core's spell vocabulary (damage, basic saves, the
 * save ladder's condition rows, bonuses, conditionals, pending tick-boxes,
 * critical injuries, follow-up saves, counteract rolls, Caster Level
 * Modifications). What that vocabulary cannot carry is done by
 * module/block9a-workflow.mjs, keyed by the spell's name, or said on the card.
 *
 * Audit and Graham's rulings: docs/blocks/BLOCK9_AUDIT.md (§6, 16 December 2026).
 */
import fs from "node:fs";
import { spell } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { castLine, fieldOf, warpsOf } from "./block5-spells.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block9.json", import.meta.url), "utf8"));
export const BOOK_B9 = BOOK;

const TRADITIONS = ["arcane", "divinity", "ethereal", "verdant"];
/** "**Tradition** arcane, ethereal" → the core's list; "all" is the four (the chapter: "Tradition all means any of the four"). */
export function traditionOf(lines) {
  const raw = (lines.find((l) => l.startsWith("**Tradition**")) ?? "").replace("**Tradition**", "").trim().toLowerCase();
  if (raw === "all") return TRADITIONS.join(", ");
  return raw.split(/,\s*/).map((t) => t.trim()).filter((t) => TRADITIONS.includes(t)).sort().join(", ");
}
/** The trait line as the core's traits: SAVE, UTILITY and ATTACK are categories, CANTRIP the PP 0 marker. */
const NOT_TRAITS = new Set(["SAVE", "UTILITY", "ATTACK", "CANTRIP"]);
export const traitsOfB9 = (line) => String(line ?? "").split(/\s+/).filter((w) => w && !NOT_TRAITS.has(w)).map((w) => w[0] + w.slice(1).toLowerCase()).join(", ");
/** F1: "30-feet" read as "30 feet". */
const feet = (s) => String(s ?? "").replace(/(\d+)-feet\b/g, "$1 feet").replace(/\.$/, "");

/** "CASTER LEVEL MODIFICATIONS" → the core's rows ({ threshold, text, durationText? }). */
export function casterLevelModsOf(lines, durations = {}) {
  const at = lines.indexOf("CASTER LEVEL MODIFICATIONS");
  if (at < 0) return [];
  return lines.slice(at + 1).map((l) => /^\*\*CL (\d+)\+:\*\*\s*(.+)$/.exec(l)).filter(Boolean).map((m) => ({
    threshold: Number(m[1]), recurring: false, damageDice: "", saveDC: 0, attack: 0, text: m[2].trim(),
    ...(durations[m[1]] ? { durationText: durations[m[1]] } : {})
  }));
}

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const describe = (name, notes) => {
  const s = BOOK.spells[name];
  return `${md([`**${s.traitsLine}**`, ...s.lines].join("\n\n"))}${notes.length ? `\n${applied(notes)}` : ""}`;
};

const note = (text, extra = {}) => ({ kind: "note", text, ...extra });
const cond = (condition, onSave, extra = {}) => ({ kind: "condition", target: "targets", condition, onSave, ...extra });
const bonus = (slot, value, onSave, extra = {}) => ({ kind: "bonus", target: "targets", slot, bonusType: "status", value, ...(onSave ? { onSave } : {}), ...extra });
const grant = (label, scope, value, when, { auto = true, oneShot = false, type = "status", target = "targets" } = {}) =>
  ({ kind: "conditional", label, target, grants: [{ kind: "modifier", value, type, bonusType: type, label, scope, when, auto, ...(oneShot ? { oneShot: true } : {}) }] });
const counteractRoll = (label, outcomes) => ({ kind: "counteractRoll", target: "targets", label, outcomes });

/** One Grimoire spell from its printed block, with the per-spell part supplied. */
function grimoireSpell(name, spec = {}) {
  const s = BOOK.spells[name];
  if (!s) throw new Error(`Block 9a: "${name}" is not in book-text-block9.json`);
  const { castAP, components } = castLine(s.lines);
  const warps = warpsOf(s.lines).map((w, i) => ({ ...w, mods: { ...(spec.warpMods?.[i] ?? {}) } }));
  return spell({
    name,
    description: describe(name, spec.notes ?? []),
    tradition: traditionOf(s.lines),
    category: spec.category ?? (/\bSAVE\b/.test(s.traitsLine) ? "save" : /\bATTACK\b/.test(s.traitsLine) ? "attack" : "utility"),
    ppCost: s.pp,
    castAP: spec.castAP ?? castAP,
    range: feet(spec.range ?? fieldOf(s.lines, "Range")),
    area: feet(spec.area ?? fieldOf(s.lines, "Area")),
    targets: feet(spec.targets ?? fieldOf(s.lines, "Targets")),
    duration: spec.duration ?? fieldOf(s.lines, "Duration").replace(/\.$/, ""),
    defence: spec.defence ?? "",
    baseDamage: spec.baseDamage ?? fieldOf(s.lines, "Base Damage"),
    damage: spec.damage ?? null,
    traits: traitsOfB9(s.traitsLine),
    effects: spec.effects ?? [],
    components,
    warps,
    sustained: spec.sustained ?? /\(S\)|^Sustained/.test(fieldOf(s.lines, "Duration")),
    sustainType: spec.sustainType ?? (/\(S\)|^Sustained/.test(fieldOf(s.lines, "Duration")) ? "duration" : ""),
    areaTargeting: spec.areaTargeting ?? "all",
    casterLevelMods: casterLevelModsOf(s.lines, spec.clDurations ?? {}),
    img: spec.img ?? "icons/svg/book.svg",
    flags: { block9: true, ...(spec.flags ?? {}) }
  });
}

const S = (name, spec) => ({ name, spec });
const SPECS = [
  S("Agonising Anguish", { defence: "Basic Will", damage: { formula: "3d10", type: "mental" } }),
  S("Animated Assault", {
    defence: "Basic Reflex", damage: { formula: "2d8", type: "bludgeoning" },
    warpMods: [{ damageDice: "2d8", unlocks: ["dsAssaultSustainDie"] }],
    notes: ["Each time you Sustain the Spell (the first time each round), the card rolls 1d8 bludgeoning (+1d8 for each +2 PP taken) and a basic Reflex save for every creature in the area."]
  }),
  S("Anticipate Peril", {
    effects: [grant("Anticipate Peril", "your next Initiative roll", 10, { checkTypes: ["initiative"] }, { oneShot: true })],
    warpMods: [{ bonusValue: 5, bonusMax: 30 }, { durationText: "1 hour" }],
    notes: ["The +10 is applied to the target's next Initiative roll, then the spell ends."]
  }),
  S("Assimilate", {
    effects: [note("Q4: the link develops minute by minute; the card posts each stage (memories, then attack bonuses, saves and skills, then spells, then abilities) for the GM to apply. It ends if you succumb to a Mental effect, become Stunned or lose consciousness.")],
    warpMods: [{ unlocks: ["dsAssimilateUnwilling"] }, { rangeOverride: "30 feet" }]
  }),
  S("Astral Weapon", {
    effects: [note("Choose the weapon when you cast: its damage type becomes force while the spell lasts (applied to the weapon, restored when the spell ends).")],
    warpMods: [{ unlocks: ["dsAstralMissile"] }, {}, { durationText: "1 minute", endsSustain: true }],
    notes: ["F2: Sustained (1 minute); with +4 PP it lasts 1 minute without sustaining. The size warp is the GM's."]
  }),
  S("Bark of the Hidden Grove", {
    effects: [note("Disbelieve against your Spell DC. What it conceals, and whether a creature fits beneath it, is the GM's.")],
    warpMods: [{ areaGrowth: 5, areaMax: 25 }, { durationText: "1 hour (S)" }]
  }),
  S("Borrowed Horizon", { effects: [note("You perceive through the chosen sense of the target; the GM describes it.")] }),
  S("Borrowed Scent", {
    effects: [note("A creature recognising the target by scent must succeed at Perception against your Spell DC.")],
    warpMods: [{ durationText: "1 hour" }, { extraTargets: 1 }]
  }),
  S("Buried Footprint", {
    effects: [note("Track checks about movement through the area in the previous 10 minutes (1 hour with the warp) take −4 circumstance; the GM applies it.")],
    warpMods: [{ areaGrowth: 10, areaMax: 50 }, {}]
  }),
  S("Catch the Whisper", {
    castAP: "reaction",
    effects: [note("Make a Perception check to understand the words, ignoring up to 4 points (6 with the warp) of circumstance penalties from competing sound or distance (enter them on the roll).")]
  }),
  S("Chalk of the Impossible", { effects: [note("A reference mark only; the comparison is yours and the GM's.")], clDurations: { 16: "1 hour" } }),
  S("Choke", {
    defence: "Fortitude",
    effects: [
      { kind: "saveLadder", target: "targets", ladder: { success: "1d6", partial: "2d6", failure: "3d6", fumble: "4d6" }, damageType: "subdual" },
      note("Unaffected — and the spell ends.", { onSave: ["critical", "heroic"] }),
      note("Q3: the damage and the lost air are applied, and the target begins to suffocate (core suffocation). While choked it cannot complete verbal components. Each Sustain repeats the save.")
    ],
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsChokeImmobilise"] }]
  }),
  S("Cloak of the Second Face", {
    effects: [note("Disbelieve against your Spell DC. The target switches appearance with 1 AP (Concentrate), once each round.")],
    warpMods: [{ durationText: "1 hour" }, {}]
  }),
  S("Coil of Dread", {
    defence: "Will", duration: "until the end of the target's next turn",
    effects: [
      grant("Coil of Dread", "its next reaction-based attack before the end of its next turn", -1, { checkTypes: ["attack"], reaction: true }, { oneShot: true }),
      grant("Coil of Dread", "reaction-based attacks until the end of its next turn", -2, { checkTypes: ["attack"], reaction: true })
    ].map((g, i) => ({ ...g, onSave: [i === 0 ? "partial" : "failure"] })).concat([
      note("It may not make reaction-based attacks until the end of its next turn (its other reactions are unaffected).", { onSave: ["fumble", "blunder"] })
    ]),
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsCoilSecondTurn"] }],
    notes: ["F3: the effects last until the end of the target's next turn (its second turn after casting with +4 PP)."]
  }),
  S("Crystal Shard", {
    category: "attack", damage: { formula: "2d8", type: "piercing" },
    warpMods: [{ extraTargets: 1 }],
    notes: ["The shard has the Serrated weapon trait (applied to its critical). With +2 PP, each extra shard uses the same attack roll."]
  }),
  S("Dissonant Reflection", {
    defence: "Will",
    effects: [
      bonus("attack", -1, ["partial"], { duration: "1 round" }),
      bonus("attack", -2, ["failure"], { duration: "1 round" }),
      bonus("attack", -2, ["fumble", "blunder"], { duration: "until the end of your next turn" }),
      note("It cannot use reactions until the start of your next turn (until the end of your next turn on a Fumble).", { onSave: ["failure", "fumble", "blunder"] })
    ],
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsDissonantDazed"] }]
  }),
  S("Echo of Intent", {
    range: "self",
    effects: [grant("Echo of Intent", "a Sense Motive check to read the emotional state or immediate intent of a creature you are conversing with", 2, { checkTypes: ["skill"], subjects: ["senseMotive"] }, { auto: false, oneShot: true, target: "self" })],
    warpMods: [{ unlocks: ["dsEchoThree"] }, { durationText: "10 minutes" }],
    notes: ["With the first +2 PP warp, the bonus applies to up to three such checks (tick it each time)."]
  }),
  S("Explode Head", {
    defence: "Will",
    effects: [
      { kind: "saveLadder", target: "targets", ladder: { success: "5d6", partial: "7d6", failure: "10d6", fumble: "15d6" }, damageType: "mental", criticalOn: { failure: "minor", fumble: "serious" } },
      note("Unaffected.", { onSave: ["critical", "heroic"] }),
      note("Q5: if the spell reduces the target to 0 HP and it is still alive, it makes a Fortitude save; on a Failure or worse it dies, and every other creature within 20 feet suffers a Minor Piercing Critical (applied).")
    ],
    notes: ["F5: the damage is the degree's own (a ladder, not a basic save). Whether the target has a head it would die without is the caster's and the GM's call."]
  }),
  S("Fading Mark", { effects: [note("Disbelieve against your Spell DC.")], clDurations: { 16: "1 hour" } }),
  S("False Silhouette", {
    effects: [note("A silhouette marker is placed in the space; disbelieve against your Spell DC. It grants no cover or flanking and is not a creature's shadow.")],
    warpMods: [{ durationText: "10 minutes (S)" }, {}]
  }),
  S("Glass of Contradiction", {
    effects: [grant("Glass of Contradiction", "one check to notice a discrepancy between the target's appearance and its behaviour", 2, { checkTypes: ["skill"], subjects: ["perception"] }, { auto: false, oneShot: true, target: "self" })],
    warpMods: [{ durationText: "10 minutes" }, {}]
  }),
  S("Hush of the Roost", {
    effects: [note("Whoever handles the object: +2 status to Stealth made solely to avoid the sound of its ordinary movement (tick it on the check).")],
    warpMods: [{}, { durationText: "1 hour" }]
  }),
  S("Hushed Footfall", {
    effects: [grant("Hushed Footfall", "Stealth where the principal risk is being heard while moving on foot", 2, { checkTypes: ["skill"], subjects: ["stealth"] }, { auto: false })],
    warpMods: [{ extraTargets: 1 }, { durationText: "1 hour" }]
  }),
  S("Mirror of the Lost Hour", {
    effects: [counteractRoll("the effect suppressing or altering the memory", { critical: "The memory is restored, as far as it still exists.", success: "The memory is restored, as far as it still exists.", failure: "The memory stays as it is.", fumble: "The memory stays as it is." })],
    warpMods: [{}, { rangeOverride: "30 feet" }],
    notes: ["Q6: the GM names the effect and its level in the counteract dialog."]
  }),
  S("Moonthread Snare", {
    defence: "Reflex",
    effects: [
      bonus("speed", -5, ["partial"], { duration: "1 round", bonusType: "circumstance" }),
      bonus("speed", -10, ["failure", "fumble", "blunder"], { duration: "1 round", bonusType: "circumstance" }),
      note("It cannot Step until the start of your next turn.", { onSave: ["failure", "fumble", "blunder"] }),
      note("The spell ends.", { onSave: ["critical", "heroic", "success"] })
    ],
    warpMods: [{ rangeOverride: "120 feet" }, { extraTargets: 1 }],
    notes: ["The first time each round you Sustain it, the target saves again and the new result applies (the card rolls it)."]
  }),
  S("Quieted Reflection", { effects: [note("Disbelieve against your Spell DC.")], clDurations: { 16: "10 minutes" } }),
  S("Recollect Detail", {
    effects: [grant("Recollect Detail", "one Recall Knowledge, Perception or Sense Motive check to recall a detail of that event", 2, { checkTypes: ["skill"] }, { auto: false, oneShot: true })],
    warpMods: [{}, { extraTargets: 1 }, {}]
  }),
  S("Refracted Moment", {
    effects: [note("Once, after the target rolls a Reflex save (Will with +4 PP), it may use its reaction to reroll and take the better result: offered on the save's card. Not on a roll with Advantage or another reroll.")],
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsRefractedWill"] }]
  }),
  S("Resonant Fracture", {
    defence: "Basic Will", damage: { formula: "4d10", type: "mental" },
    effects: [{ ...grant("Resonant Fracture", "Mental Focus checks until the end of its next turn", -2, { checkTypes: ["skill"], subjects: ["mentalFocus"] }), onSave: ["failure", "fumble", "blunder"], duration: "until the end of its next turn" }],
    warpMods: [{ damageDice: "1d10" }, { areaOverride: "20-foot burst" }]
  }),
  S("Returning Step", {
    range: "self",
    effects: [note("Your space becomes the temporal anchor. Its Use button (1 AP, Concentrate) returns you within 500 feet (1,000 feet or 1 mile with the warps), if the space is free.")],
    warpMods: [{ unlocks: ["dsReturnWilling"] }, { unlocks: ["dsReturnUnwilling"] }, { unlocks: ["dsReturn1000"] }, { unlocks: ["dsReturnMile"] }]
  }),
  S("Revealing Veil", {
    effects: [
      grant("Revealing Veil", "saving throws and disbelief checks against illusions in the area", 2, { checkTypes: ["save", "skill"] }, { auto: false, type: "circumstance" }),
      note("Illusions of PP 4 or lower in the area are revealed (the GM's); exclude up to 2 creatures or objects.")
    ],
    warpMods: [{}, { unlocks: ["dsVeilCounteract"] }, { areaOverride: "30-foot burst", durationText: "10 minutes (S)", once: true }],
    notes: ["F8: the +1 PP warp may be taken more than once. Q6: with +2 PP, the card rolls a counteract against each illusion the GM names."]
  }),
  S("Shadow Pin", {
    defence: "Reflex",
    effects: [
      bonus("allSpeeds", -10, ["partial"], { duration: "1 round", bonusType: "circumstance" }),
      cond("immobilised", ["failure", "fumble", "blunder"], { duration: "until the end of your next turn" }),
      cond("flatFooted", ["fumble", "blunder"], { duration: "until the end of your next turn" }),
      note("The spell ends.", { onSave: ["critical", "heroic", "success"] }),
      note("At the end of each of its turns it makes a new Reflex save (the card rolls it); a Success or better ends the spell. Each Sustain extends a Failure's effects to the end of your next turn.", { onSave: ["failure", "fumble", "blunder"] })
    ],
    warpMods: [{ extraTargets: 1 }, { rangeOverride: "120 feet" }]
  }),
  S("Shadow Reprisal", {
    castAP: "reaction", defence: "Basic Reflex", damage: { formula: "3d8", type: "slashing" },
    warpMods: [{ damageDice: "1d8" }, { unlocks: ["dsReprisalAlly"] }],
    notes: ["Q7: offered as a reaction when a creature within 30 feet that casts a shadow hits you with a melee Strike (an ally within range, with +4 PP)."]
  }),
  S("Shatter the False World", {
    effects: [counteractRoll("each illusion in the area (one roll per illusion the GM names)", { critical: "It ends (or is suppressed here, if its source is outside the area).", success: "It ends (or is suppressed here, if its source is outside the area).", failure: "It remains.", fumble: "It remains." })],
    warpMods: [{ areaGrowth: 10, areaMax: 60 }, {}],
    notes: ["Q6: one counteract per illusion; the GM names each and its level."]
  }),
  S("Thicket of False Paths", {
    effects: [grant("Thicket of False Paths", "Survival to navigate or follow a trail through the illusion, unless disbelieved", -2, { checkTypes: ["skill"], subjects: ["survival"] }, { auto: false, type: "circumstance" }),
      note("Disbelieve against your Spell DC; designate up to six creatures who see through it.")],
    warpMods: [{ areaGrowth: 10, areaMax: 50 }, { durationText: "1 hour (S)" }]
  }),
  S("Trace of Passage", {
    range: "touch",
    effects: [grant("Trace of Passage", "Track (Survival) and Search (Perception) about traces in that space from the last hour", 2, { actions: ["track", "search"] }, { target: "self" })],
    warpMods: [{ areaOverride: "15-foot burst" }, {}]
  }),
  S("Trail of Pollen", {
    effects: [note("Designated creatures gain +2 status to Track checks to follow the target's physical trail (tick it on the check).")],
    warpMods: [{ durationText: "1 hour" }, { extraTargets: 1 }]
  }),
  S("Veil of the Archive", {
    effects: [grant("Veil of the Archive", "saves against effects that read, extract or compel disclosure of the protected subject", 4, { checkTypes: ["save"] }, { auto: false }),
      note("If such an effect has no saving throw, the ward counteracts it when it first seeks the subject, then ends (the GM's).")],
    warpMods: [{ extraTargets: 1 }, { durationText: "8 hours" }]
  }),
  S("Wayfarer's Notch", { effects: [note("A sigil you and your designated creatures recognise at 30 feet.")], clDurations: { 8: "8 hours", 16: "24 hours" } }),
  S("Witness Seal", {
    effects: [note("Examine the sigil with 1 AP (Concentrate): the GM says whether it was moved or opened, and roughly when.")],
    warpMods: [{ extraTargets: 1 }, { durationText: "7 days" }]
  })
];

export const SPELLS_B9A = SPECS.map(({ name, spec }) => grimoireSpell(name, spec));
export const NAMES_B9A = Object.freeze(SPECS.map((s) => s.name));
