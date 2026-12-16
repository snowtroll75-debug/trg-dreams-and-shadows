/**
 * Dreams & Shadows — Block 9b (0.13.0): Chapter 8's Grimoire, the 31 Dream,
 * Shadescape and Psychic Disturbance spells (the audit's §3b).
 *
 * Built as Block 9a was: every description is cut from the sourcebook (V1.4)
 * by extract-book-block9.py into book-text-block9.json; nothing is retyped.
 * What the core's spell rows can carry, they carry (conditionals, counteract
 * rolls, basic saves, notes). What touches Chapter 7's dream actions — Test
 * the Dream, Shape the Dream, Resist Shaping, Discern Dream Law, Wake
 * Yourself, Nightmare Backlash, Dream HP — is done by
 * module/block9b-workflow.mjs, keyed by the spell's name, through the dream
 * seams in module/dreamscape-workflow.mjs.
 *
 * Audit and Graham's rulings: docs/blocks/BLOCK9_AUDIT.md (§6, and Q10 for
 * Citadel of the Mind, 16 December 2026).
 */
import { grimoireSpell, note, grant, counteractRoll } from "./block9a.mjs";

const COUNTER = (what) => ({ critical: `${what} fails.`, success: `${what} fails.`, failure: "It proceeds normally.", fumble: "It proceeds normally." });

const S = (name, spec) => ({ name, spec: { ...spec, flags: { block9b: true, ...(spec.flags ?? {}) } } });
const SPECS = [
  S("Call the Thought Echo", {
    effects: [note("The card asks the echo's Level DC (the GM's) and rolls your Occultism against it; on a Success or better the echo responds as if its known trigger occurred.")],
    warpMods: [{ unlocks: ["dsEchoBonus"] }, { rangeOverride: "120 feet" }]
  }),
  S("Candle of Consensus", {
    effects: [grant("Candle of Consensus", "Aid to assist another affected Lucid creature with Shape the Dream", 2, { actions: ["aidAnother"] }, { auto: false })],
    warpMods: [{ extraTargets: 3 }, { durationText: "1 hour" }],
    notes: ["Tick the +2 on the Aid check. Only one affected creature may Aid each attempt."]
  }),
  S("Censer of Quiet Thought", {
    effects: [note("The creatures you target (your choice, within the area) ignore up to 2 points (4 with the +4 PP warp) of a Psychic Disturbance's penalties to Concentrate or Mental actions: the card takes them off the Mental Interference row.")],
    warpMods: [{ areaGrowth: 5, areaMax: 25 }, { unlocks: ["dsCenserFour"] }]
  }),
  S("Citadel of the Mind", {
    effects: [note("Q10: your Resist Shaping DC is 4 higher; once during the spell, if the shaper still succeeds against you, it must reroll and use the new result. It ends if you leave the Dreamscape.")],
    warpMods: [{ durationText: "8 hours" }, { extraTargets: 1 }]
  }),
  S("Dream Armour", {
    effects: [note("Each eligible target gains 8 temporary Dream HP (12 with the first warp), applied to its dream form; they go when the spell ends or it leaves the Dreamscape.")],
    warpMods: [{ unlocks: ["dsArmourFour"] }, { extraTargets: 1 }]
  }),
  S("Dream Beacon", {
    effects: [note("A Dream Beacon (Chapter 7): +2 circumstance on appropriate navigation or search checks for that Dreamscape (tick it on the check).")],
    warpMods: [{ durationText: "7 days" }, { durationText: "30 days" }]
  }),
  S("Dream Cartography", {
    range: "personal",
    effects: [grant("Dream Cartography", "checks to retrace your recorded route", 2, { checkTypes: ["skill"] }, { auto: false, target: "self" })],
    warpMods: [{ durationText: "1 hour" }, { extraTargets: 2 }]
  }),
  S("Dream Forge", {
    effects: [note("If you are Lucid, the card opens Shape the Dream as part of the cast: Practical (Major with +2 PP), +4 status, and the alteration lasts no longer than the spell.")],
    warpMods: [{ unlocks: ["dsForgeMajor"] }, { durationText: "1 hour" }]
  }),
  S("Dream Law Lens", {
    range: "self",
    effects: [note("If you are Lucid, the card opens Discern Dream Law at once, without the minute or the observation, with +2 status (+4 with the first warp).")],
    warpMods: [{ unlocks: ["dsLensFour"] }, {}]
  }),
  S("Dream Visitation", {
    effects: [note("If the target is in a Dreamscape, the card offers you Projected Entry into it. If not, the simple Stable scene is the GM's to set (no Authority, no shaping, no combat).")],
    warpMods: [{ durationText: "1 hour" }, {}]
  }),
  S("Dreamkeeper's Blessing", {
    effects: [grant("Dreamkeeper's Blessing", "saves against Dream effects while sleeping or in a Dreamscape", 2, { checkTypes: ["save"], traits: ["dream"] }, { auto: true })],
    warpMods: [{ extraTargets: 1 }, { bonusValue: 1, unlocks: ["dsBlessingThree"] }],
    notes: ["The +2 (+3) on the first Test the Dream in each Dreamscape is added by the module."]
  }),
  S("Dreamward Covenant", {
    effects: [note("Once, if ordinary damage would drop its dream form to 0 Dream HP, the target is asked whether to use its Reaction to stay at 1 Dream HP; the spell then ends for it. Not against an outright lethal Critical Injury.")],
    warpMods: [{ extraTargets: 1 }, { durationText: "1 hour" }]
  }),
  S("Echo Anchor", {
    effects: [note("The disturbance's natural fading is suspended for the duration (the GM's: hold its Fading in the panel).")],
    warpMods: [{ durationText: "8 hours" }, { durationText: "24 hours" }]
  }),
  S("Eclipse of Authority", {
    defence: "Will", range: "60 feet",
    effects: [note("Partial: no +2 from Dream Authority on Shape the Dream until the start of your next turn, then the spell ends. Failure or worse: nor Resist Shaping. Sustaining repeats the save.")],
    warpMods: [{ rangeOverride: "120 feet" }, { extraTargets: 1 }]
  }),
  S("Familiar Anchor", {
    range: "self",
    effects: [note("The card rolls Occultism (or Dream Lore) against the Dreamscape DC and whispers the result to the GM: Critical, whether it is an Anchor and a clue; Success, whether it is; Partial, whether it seems significant.")],
    warpMods: [{ unlocks: ["dsAnchorBonus"] }, {}]
  }),
  S("Grove Between Worlds", {
    effects: [note("Q9: the card posts the GM a button, Open the Grove: a Stable Shared Dreamscape scene (a 100-foot grove, no combat, Subtle or Practical changes only), which you and the participants enter Lucid by Projected Entry, you holding Dream Authority.")],
    warpMods: [{ extraTargets: 2 }, { durationText: "8 hours" }]
  }),
  S("Ink of the Waking World", {
    effects: [grant("Ink of the Waking World", "one Interpret Dream check concerning the recorded dream", 2, { actions: ["dsInterpretDream"] }, { auto: false, oneShot: true, type: "item" })],
    warpMods: [{ extraTargets: 1 }, {}],
    notes: ["With the second warp the record holds up to three scenes, each supporting one Interpret Dream check: tick the bonus once per scene."]
  }),
  S("Lantern Across the Seam", {
    effects: [note("You see the counterpart location as though standing there; use your own Perception. No passage, no line of effect.")],
    warpMods: [{}, { durationText: "10 minutes (S)" }]
  }),
  S("Nightmare Rebuke", {
    defence: "Basic Will", damage: { formula: "3d8", type: "mental" },
    warpMods: [{ damageDice: "1d8" }, { extraTargets: 1 }],
    notes: ["In a Nightmare Dreamscape, against a target with Dream Authority, the card rolls the extra 1d8 mental at the basic save's rate."]
  }),
  S("Oneiric Exchange", {
    effects: [note("The card swaps the targeted dream forms' tokens (teleportation). It fails if a space is unsuitable or a Dream Law forbids it: the GM's.")],
    warpMods: [{ rangeOverride: "60 feet" }, { extraTargets: 1 }]
  }),
  S("Pledge of the Waking Name", {
    effects: [note("Q6: the card posts the target a Counteract button for when an effect would specifically suppress its Lucidity; the roll uses your casting statistics and this spell's PP. The pledge then ends.")],
    warpMods: [{ extraTargets: 1 }, { durationText: "until your next Daily Preparations" }]
  }),
  S("Reflected Crossing", {
    effects: [note("Cross the identified Thin Boundary once as part of a Move before the end of your next turn; the GM rules whether it supports passage.")],
    warpMods: [{}, { durationText: "1 minute (S)" }]
  }),
  S("Roots of Remembrance", {
    effects: [note("+2 status (+4 with the second warp) to Wake Yourself while in a Dreamscape by Mental or Projected Entry, and to the Nightmare Backlash save after Dream Defeat: added by the module.")],
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsRootsFour"] }]
  }),
  S("Roots of the Threshold", {
    effects: [note("Q6: the card posts a Counteract button for when a magical effect would move or teleport the Anchor (once per round), using this spell's PP and your casting statistics.")],
    warpMods: [{ durationText: "1 hour (S)" }, {}]
  }),
  S("Sanctuary of Sleep", {
    effects: [grant("Sanctuary of Sleep", "Will saves against supernatural dream intrusion while sleeping in the ward", 2, { checkTypes: ["save"], subjects: ["will"] }, { auto: false }),
      note("Q6: the card posts a Counteract button for when an effect would establish an unwilling Dream Connection to a sleeper here (once per casting for each sleeper).")],
    warpMods: [{ areaGrowth: 10, areaMax: 45 }, { bonusValue: 2 }]
  }),
  S("Seamlight", {
    effects: [grant("Seamlight", "Find the Seam checks within the area", 2, { actions: ["dsFindTheSeam"] }, { auto: true, target: "self" }),
      note("The GM says whether a supernatural boundary is present in the area.")],
    warpMods: [{ areaGrowth: 10, areaMax: 45 }, { durationText: "10 minutes (S)" }]
  }),
  S("Sever the Dream Thread", {
    effects: [counteractRoll("the effect maintaining or creating the Dream Connection (the GM names it and its PP)", COUNTER("The Connection closes; no further travel along it. The effect"))],
    warpMods: [{ rangeOverride: "120 feet" }, {}],
    notes: ["With +4 PP, roll a second counteract against another magical Dream Connection in range (cast's card: roll again)."]
  }),
  S("Still the Boundary", {
    effects: [counteractRoll("the magical effect responsible for the instability (the GM names it and its PP)", { critical: "The chosen aspect holds as it was at casting.", success: "The chosen aspect holds as it was at casting.", failure: "The boundary does not change.", fumble: "The boundary does not change." }),
      note("If the instability has no counteractable source, roll Occultism against the boundary hazard's DC (or its Level DC) instead.")],
    warpMods: [{}, { durationText: "1 hour (S)" }]
  }),
  S("Still the Echo", {
    effects: [grant("Still the Echo", "saves against Psychic Disturbances and Dream Echo effects", 2, { checkTypes: ["save"] }, { auto: false }),
      note("If the target already suffers an ongoing magical Mental effect from such a phenomenon, use the card's Counteract button once (success ends that effect on the target).")],
    warpMods: [{ extraTargets: 1 }, { durationText: "10 minutes" }]
  }),
  S("Thread of Return", {
    effects: [note("Once, after the target fails a Wake Yourself save, it is asked whether to reroll it and use the new result; the spell then ends.")],
    warpMods: [{ extraTargets: 1 }, { durationText: "1 hour" }]
  }),
  S("Waking Bell", {
    effects: [note("Each target attempts Wake Yourself at once, for no AP; if not Lucid, it first attempts Test the Dream (+2 status on both with +4 PP).")],
    warpMods: [{ extraTargets: 1 }, { unlocks: ["dsBellBonus"] }]
  })
];

export const SPELLS_B9B = SPECS.map(({ name, spec }) => grimoireSpell(name, spec));
export const NAMES_B9B = Object.freeze(SPECS.map((s) => s.name));
