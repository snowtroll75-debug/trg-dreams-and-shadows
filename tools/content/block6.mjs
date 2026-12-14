/**
 * Dreams & Shadows — Block 6 (0.7.0): Chapter 5's 72 racial feats.
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block6.py into book-text-block6.json; nothing is retyped. Each
 * feat then says, in italics, what Foundry does with it. The one exception is
 * Shattered Mind, built as Graham rewrote it (rules audit A5, 11 December 2026):
 * its first two options are his text, not the book's.
 *
 * Audit and rulings: docs/blocks/BLOCK6_AUDIT.md (Graham, 14 December 2026: "Go
 * with your recommendations for all"). Core seams: TRG Prime 3.721.53 (C1–C8).
 *
 * Declarations the core reads (falls, Study Target, Shadow Stance, flanking,
 * Conviction) live on an effect each feat carries, because the core reads
 * declarations from effects and live abilities, not from feats. Conditionals
 * live on the feat, as Block 1's do.
 */
import fs from "node:fs";
import { feat, conditional, declaredEffect, naturalAttack } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { WINGS_UNLESS } from "./block1.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block6.json", import.meta.url), "utf8"));

/** The races Chapter 5's trait lines name, and the book each lives in. */
export const RACE_SOURCES = Object.freeze({
  Goblin: "Dreams & Shadows", Corveth: "Dreams & Shadows", Felinaris: "Dreams & Shadows", Somnari: "Dreams & Shadows",
  Human: "Core", Elf: "Core", Dwarf: "Core", Gnome: "Core", Halfling: "Core", Kornargon: "Core",
  Rhevani: "Pillars of Faith", Miraku: "Inner Tempest", Kyraxi: "Echoes of Steel", Nyrinn: "Eldritch Arts"
});
const RACE_WORDS = new Set(Object.keys(RACE_SOURCES).map((r) => r.toUpperCase()));
const cap = (w) => w[0] + w.slice(1).toLowerCase();

/** A feat's races and traits, read off the book's line under its heading. */
export function racesAndTraits(traitsLine) {
  const words = String(traitsLine ?? "").split(/\s+/).filter(Boolean);
  return {
    races: words.filter((w) => RACE_WORDS.has(w)).map(cap),
    traits: words.filter((w) => !RACE_WORDS.has(w)).map(cap)
  };
}

/** Graham's rewrite of Shattered Mind's first two options (A5, 11 December 2026). */
export const SHATTERED_MIND_REWRITE = Object.freeze({
  "- Cast any spell from your tradition of a level you can cast, even if it’s not currently prepared.":
    "- Cast any spell from your tradition of a PP cost you can cast, even if it's not currently prepared.",
  "- Reroll a failed Recall Knowledge check and treat a natural 1 as a 10 for that roll. On chaos result, the recall is unusually vivid—you do not expend your use of the ability for the day, but you lose an amount of PP equal to half your caster level.":
    "- Reroll a failed Recall Knowledge check and treat a 1 as a 2 for that roll. On chaos result, the recall is unusually vivid—you do not expend your use of the ability for the day, but you lose an amount of PP equal to half your caster level."
});

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const tick = (label, scope, value, when, type = "racial") => conditional({ kind: "modifier", value, type, label, scope, auto: false, when });
const auto = (label, scope, value, when, type = "racial") => conditional({ kind: "modifier", value, type, label, scope, auto: true, when });
const advantage = (label, scope, when) => conditional({ kind: "advantage", label, scope, auto: true, when });
const declare = (label, body, flags) => declaredEffect(label, body, flags);

function bookLines(name) {
  const f = BOOK.feats[name];
  if (!f) throw new Error(`Block 6: "${name}" is not in book-text-block6.json`);
  const lines = name === "Shattered Mind" ? f.lines.map((l) => SHATTERED_MIND_REWRITE[l] ?? l) : f.lines;
  return { ...f, lines };
}

/**
 * One racial feat. `extra` is the italic "what Foundry does" lines; `spec` adds
 * the builder's fields (flags, effects, grants, usesPerDay).
 */
function R(name, extra, spec = {}) {
  const f = bookLines(name);
  const { races, traits } = racesAndTraits(f.traitsLine);
  const pre = (f.lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim();
  const heading = `**${f.traitsLine}**`;
  const description = `${md([heading, ...f.lines].join("\n\n"))}\n${applied(extra)}`;
  const { grantedWeapons, ...rest } = spec;
  const doc = feat({ name, category: "Racial", sourceRace: races.join(", "), traits: traits.join(", "), prerequisites: pre, description, ...rest });
  if (grantedWeapons) doc.system.grantedWeapons = grantedWeapons;
  return doc;
}

/** A natural attack Chapter 5 grants (Needle-Toothed, Raking Talons). */
export const NATURAL_ATTACKS_B6 = [
  naturalAttack({
    name: "Bite (Goblin)", damage: "1d4", damageType: "piercing", traits: "Agile, Finesse, Unarmed", fumbleDC: 5,
    description: "Bite (Goblin) – Dam 1d4 P; Traits Agile, Finesse, Unarmed\n\nA Goblin's needle teeth (Dreams & Shadows, Chapter 5: Needle-Toothed).",
    img: "icons/creatures/abilities/mouth-teeth-sharp.webp"
  }),
  naturalAttack({
    name: "Talons (Corveth)", damage: "1d6", damageType: "piercing", traits: "Agile, Finesse, Unarmed", fumbleDC: 5,
    description: "Talons (Corveth) – Dam 1d6 P; Traits Agile, Finesse, Unarmed\n\nA Corveth's raking talons (Dreams & Shadows, Chapter 5: Raking Talons).",
    img: "icons/creatures/claws/claw-talons-glowing-orange.webp"
  })
];

/** The kinds of ally Pack Hunter names: "a friendly wolf, dog, warg or similar canine creature" (C5). */
export const PACK_HUNTER_KINDS = Object.freeze(["wolf", "wolves", "dog", "dogs", "warg", "wargs", "hound", "hounds", "canine", "jackal", "coyote", "worg", "worgs"]);
/** Lucky Cat: "You increase both your starting conviction and maximum conviction by one." */
export const LUCKY_CAT_CONVICTION = 1;
/** Nine Lives: "Be aware that you may only this ability nine times." */
export const NINE_LIVES_USES = 9;
/** Forgot I Had This: "a listed value of no more than 10 gp × your Level", pooled the same per day. */
export const FORGOT_GP_PER_LEVEL = 10;

export const FEATS_B6 = [
  /* ---------------- Goblin ---------------- */
  R("Big Ears", ["Offered as a tick box on Perception checks: +2 racial bonus when hearing is the primary sense. The roll cannot know which sense it uses."], {
    flags: { conditionals: [tick("Big Ears", "Perception checks that rely primarily upon hearing", 2, { checkTypes: ["skill"], subjects: ["perception"] })] }
  }),
  R("Crackcrawler", ["Applied automatically: a Fumble on a Squeeze check is treated as a Failure.", "By hand: Squeezing at your full Speed rather than half."]),
  R("Forgot I Had This", ["Use button (1 minute): choose a mundane item from the gear compendiums worth no more than 10 gp × your Level; currency, gems, trade goods, magic, special materials, alchemical items and poisons are not offered. The total produced is kept until your next daily preparation and cannot exceed 10 gp × your Level. Whether it would fit in your pack is the GM's call."]),
  R("Gone in the Gloom", ["By hand: after Nimble Escape, in Dim Light or Darkness, the Nazhkir Sneak at full Speed without the −4."]),
  R("Good Enough!", ["Read by Jury-Rig: a Critical repairs the item; a Success keeps it working until your next daily preparation; a Partial for 1 hour; a Failure for 10 minutes; a Fumble does no further harm."]),
  R("Goblin Pockets", ["By hand: once a round, drawing a Tiny item of 1 lb or less from a pocket, pouch or belt-loop costs no AP. Using it costs what it always costs."]),
  R("Hard to Hold", ["Offered as a tick box on Escape: +2 racial bonus when what holds you is larger than you.", "Said on a successful Escape: you may Step 5 feet at 0 AP."], {
    flags: { conditionals: [tick("Hard to Hold", "Escape checks against Grabbed or Immobilised from a creature larger than you", 2, { actions: ["escape"] })] }
  }),
  R("Hide Behind the Big Folk", ["By hand: a larger creature's lesser cover is enough to attempt Hide. Its cover bonus is unchanged."]),
  R("Needle-Toothed", ["Granted: the Bite (Goblin) natural attack (1d4 piercing; Agile, Finesse, Unarmed)."], { grantedWeapons: "Bite (Goblin)" }),
  R("Pack Hunter", ["Applied automatically: a target that a friendly wolf, dog, warg or similar canine also threatens counts as Flanked for your melee attacks (the flanking bonus, and Flanked for Sneak Attack and Shadow Attack), wherever you both stand. Not for the canine or anyone else."], {
    effects: [declare("canine flanking", "Treat an enemy as Flanked for your own attacks when a friendly canine also threatens it.", { flankWith: { label: "Pack Hunter", names: [...PACK_HUNTER_KINDS] } })]
  }),
  R("Scuttle!", ["Applied automatically: Nimble Escape's Step is up to 10 feet."]),
  R("Spiteful Defiance", ["Read by Goblin Defiance: +2 circumstance (not +1) to Attack checks against that creature, and +2 damage on your first hit on it before the end of your next turn."]),
  R("Underfoot Scuttle", ["Offered as a tick box on Tumble: +2 racial bonus to Tumble through a larger creature's space.", "By hand: on a Success its space is normal terrain for that Tumble."], {
    flags: { conditionals: [tick("Underfoot Scuttle", "Tumble through the space of a creature larger than you", 2, { actions: ["tumble"] })] }
  }),

  /* ---------------- Corveth ---------------- */
  R("A Story Attached", ["Offered as a tick box on Recall Knowledge: +2 racial bonus when learning a Studied Target's history, provenance, previous ownership or significant past use."], {
    flags: { conditionals: [tick("A Story Attached", "Recall Knowledge about a Studied Target's history, provenance, previous ownership or past use", 2, { actions: ["recallKnowledge"] })] }
  }),
  R("Blackwing Omen", ["Offered when you roll Initiative: choose a creature you can perceive. Until your second turn of the combat begins, +2 racial bonus to DB and saving throws against it (applied automatically to its attacks and the saves it forces)."]),
  R("Borrowed Identity", ["Read by Establish Cover: the card reminds you that impersonating a voice you can Mimic takes 10 minutes.", "Offered as a tick box on Bluff: your Mimicry bonus on checks to maintain that identity."], {
    flags: { conditionals: [tick("Borrowed Identity", "Bluff checks to maintain an identity whose voice you imitate (Mimicry's +2)", 2, { actions: ["bluff"] })] }
  }),
  R("Curio's Tale", ["Applied automatically: Recall Knowledge about an object may be rolled with Curio Lore.", "By hand: what a Critical reveals."]),
  R("High Perch", ["Offered as a tick box on Perception: Keen Eyes' +1 becomes +2 when you are 10 feet or more above what you watch.", "By hand: a 10-minute Surveillance from such a perch counts as an hour's for its difficulty."], {
    flags: { conditionals: [tick("High Perch", "Visual Perception checks from at least 10 feet above what you observe (Keen Eyes +1 becomes +2)", 2, { checkTypes: ["skill"], subjects: ["perception"] })] }
  }),
  R("Keeper of Confidences", ["Offered as tick boxes: +2 racial bonus to Deception to conceal a confidence, and to Will saves against Mental effects compelling you to reveal one. The GM decides what is a confidence."], {
    flags: {
      conditionals: [
        tick("Keeper of Confidences", "Deception checks to conceal information entrusted to you in confidence", 2, { checkTypes: ["skill"], subjects: ["deception"] }),
        tick("Keeper of Confidences", "Will saves against Mental effects compelling you to reveal a confidence", 2, { checkTypes: ["save"], subjects: ["will"], traits: ["mental"] })
      ]
    }
  }),
  R("Raking Talons", ["Granted: the Talons (Corveth) natural attack (1d6 piercing; Agile, Finesse, Unarmed)."], { grantedWeapons: "Talons (Corveth)" }),
  R("Roost Consensus", ["Offered automatically, once every 10 minutes: when another creature's successful Aid helped a check of yours that Failed, and the action has a Partial result, you may treat it as a Partial."]),
  R("Skyborn", ["Applied automatically: a Fly Speed equal to your Speed.", "By hand: not while Encumbered, with your wings restrained or without room to spread them."]),
  R("Softwing Landing", ["Applied automatically by the falling roll: Winged Descent treats a fall as a quarter of its distance, not half (same conditions as Winged Descent).", "By hand: you land on your feet."], {
    effects: [declare("quarter falls", "Winged Descent: treat the distance fallen as one-quarter of its actual distance.", { fallHalving: { label: "Softwing Landing", factor: 0.25, unless: [...WINGS_UNLESS] } })]
  }),
  R("Throw the Voice", ["By hand: on a successful Create a Diversion through a sound you can Mimic, observers place the sound where you chose (within 30 feet)."]),
  R("Wall to Wing", ["By hand: once a round after a Climb with your Climb Speed, drop up to 10 feet at 0 AP; roll the fall from the falling dialog and Winged Descent applies."]),
  R("Wingborn Glide", ["Use button (1 AP): glide up to your Speed horizontally, descending 5 feet for every 10; you land safely, with no falling damage."]),

  /* ---------------- Felinaris ---------------- */
  R("Cat Nap", ["Use button (once an hour): a 10-minute rest that heals what an hour's rest heals (a tenth of your Total HP). Nothing else an hour's rest gives."], { usesPerDay: "" }),
  R("Claw Mastery", ["Applied automatically: your Claws (Felinaris) deal +2 base damage."]),
  R("Echo of Lynxara", ["Granted: the Echo of Lynxara racial specialist spell (Chapter 8)."], { grantedSpells: "Echo of Lynxara" }),
  R("Feline Empathy", ["Granted: Charm Animal as an innate spell with the Focus trait.", "By hand: only on feline Animals (the GM's word)."], {
    grantedSpells: "Charm Animal", flags: { grantInnate: true }
  }),
  R("Feral Instincts", ["Applied automatically: advantage on Initiative."], {
    flags: { conditionals: [advantage("Feral Instincts", "Initiative checks", { checkTypes: ["initiative"] })] }
  }),
  R("Free Faller", ["Applied automatically: advantage on Catfall, and the first 20 feet of a fall are ignored for its damage."], {
    flags: { conditionals: [advantage("Free Faller", "Catfall (Acrobatics) checks", { actions: ["catfall"] })] },
    effects: [declare("falls", "Ignore the first 20 feet when determining damage from a fall.", { fallReduction: { label: "Free Faller", value: 20 } })]
  }),
  R("Hunter's Gaze", ["Granted: Hold Animal as an innate spell with the Focus trait, cast with no components as a 2 AP action with the Concentrate and Visual traits."], {
    grantedSpells: "Hold Animal",
    flags: { grantInnate: true, grantedSpellOverrides: { "Hold Animal": { castAP: 2, components: "none", addTraits: ["Concentrate", "Visual"] } } }
  }),
  R("Lucky Cat", ["Applied automatically: +1 to your Conviction maximum, and one point given when you take the feat."], {
    flags: { convictionPool: LUCKY_CAT_CONVICTION }
  }),
  R("Nine Lives", ["Offered on your Dying Check, when it is not already a Critical: spend 1 Conviction to treat it as a Critical and be restored to at least 1 HP. Nine uses in your whole life; the feat counts them down."], {
    flags: { dsNineLives: { uses: NINE_LIVES_USES } }
  }),
  R("Pouncing Assault", ["Use button (1 AP): leap up to 20 feet toward an enemy (move your token) and make a melee Strike as part of the action."]),
  R("Versatile Claws", ["Applied automatically: a Climb Speed equal to half your Speed."]),
  R("Whisper of the Wild", ["Granted: Speak with Animals as an innate spell with the Focus trait.", "By hand: only with feline Animals (the GM's word)."], {
    grantedSpells: "Speak With Animals", flags: { grantInnate: true }
  }),

  /* ---------------- Somnari ---------------- */
  R("Dreamer's Memory", ["Offered as a tick box on Interpret Dream: +2 racial bonus on a dream you experienced yourself."], {
    flags: { conditionals: [tick("Dreamer's Memory", "Interpret Dream, analysing a dream you personally experienced", 2, { actions: ["dsInterpretDream"] })] }
  }),
  R("Dreamspeech", ["By hand: participants in a Shared Dream you create understand one another's speech."]),
  R("Dreamward", ["Offered as a tick box on Will saves against Dream, Mental and Sleep effects: Oneiric Mind's +1 becomes +2 while you are asleep or in a Dreamscape (racial bonuses do not stack: the +2 replaces the +1)."], {
    flags: { conditionals: [tick("Dreamward", "Will saves against Dream, Mental or Sleep effects while you are asleep or in a Dreamscape (Oneiric Mind +1 becomes +2)", 2, { checkTypes: ["save"], subjects: ["will"], traits: ["dream", "mental", "sleep"] })] }
  }),
  R("Emotional Resonance", ["Offered as a tick box on Deception, Diplomacy, Intimidate and Perform: +2 circumstance on the first check that answers the emotion Emotional Sense found (once a creature, then 10 minutes)."], {
    flags: { conditionals: [tick("Emotional Resonance", "The first Deception, Diplomacy, Intimidate or Perform check that answers the emotion you sensed (then not against that creature for 10 minutes)", 2, { checkTypes: ["skill"], subjects: ["deception", "diplomacy", "intimidate", "perform"] }, "circumstance")] }
  }),
  R("Fortress of Self", ["Read by Lucid Awakening: +2 circumstance to the rerolled save; a Critical or Heroic leaves Lucid Awakening unspent."]),
  R("Memory Palace", ["Applied automatically: two more Studied Targets, and Study Target in 1 round has no −2."], {
    effects: [declare("Study Target", "Two additional Studied Targets; Study Target in 1 round without the −2 penalty.", { studyTarget: { label: "Memory Palace", capacity: 2, timeModifiers: { round: 0 } } })]
  }),
  R("Nightmare Hunter", ["Applied automatically: after you succeed at a save against a perceived creature's Fear effect, +2 circumstance to Attack and Intimidate checks against it until the end of your next turn."]),
  R("Oneiric Instinct", ["Applied automatically: Dream Awareness's +1 is +2 on Interpret Dream; on Find the Seam at a Dreamscape boundary, the tick box gives +2.", "By hand: the +2 on Discern Dream Law and Dream Route navigation in a Dreamscape."], {
    flags: {
      conditionals: [
        auto("Oneiric Instinct", "Interpret Dream (Dream Awareness +1 becomes +2)", 2, { actions: ["dsInterpretDream"] }),
        tick("Oneiric Instinct", "Find the Seam at a Dreamscape boundary (Dream Awareness +1 becomes +2)", 2, { actions: ["dsFindTheSeam"] })
      ]
    }
  }),
  R("Oneiric Wayfinder", ["Read by Find the Seam: at a Dreamscape boundary it takes 1 minute, and a Success also says whether the boundary is stable and passable."]),
  R("Shared Vigil", ["By hand: a participant who wakes to danger wakes every willing participant still in your Shared Dream."]),
  R("Veil Piercer", ["Applied automatically: your Ethereal Awareness detects as a Secondary Sense (Hidden, not Undetected) at its tertiary range."]),

  /* ---------------- Core races ---------------- */
  R("A Face for Every Place", ["Applied automatically: +2 racial bonus to Establish Cover.", "Offered as a tick box on Mingle: +2 racial bonus while acting under an identity you established where it belongs."], {
    flags: {
      conditionals: [
        auto("A Face for Every Place", "Establish Cover", 2, { actions: ["dsEstablishCover"] }),
        tick("A Face for Every Place", "Mingle under an established identity that belongs in this gathering", 2, { actions: ["dsMingle"] })
      ]
    }
  }),
  R("Adaptive Technique", ["Use button (1 AP): choose a skill; +2 circumstance on your next check with it before the end of your next turn, when you are trying it a materially different way (the GM agrees)."]),
  R("Experience Beyond Training", ["By hand: choose your two skills; after a successful Aid with one, the ally may add +1 circumstance to a directly related check with a different skill until the end of their next turn (not attacks or saves)."]),
  R("Learned by Observation", ["By hand: after a successful Aid, name the skill observed; +1 circumstance with it until your next daily preparation (tick it on the check)."], {
    flags: { conditionals: [tick("Learned by Observation", "Checks with your observed skill (the last skill you successfully Aided), until daily preparation", 1, { checkTypes: ["skill"] }, "circumstance")] }
  }),
  R("Unconventional Mastery", ["Offered on a skill check with a skill of 8 or more ranks (reaction, Focus): +3 circumstance, before the result. Describe the unconventional technique."] ),
  R("Branch-Runner", ["Offered as a tick box on Balance: +2 racial bonus on natural branches, fallen trees and similar.", "By hand: the first 5 feet of natural undergrowth each Stride."], {
    flags: { conditionals: [tick("Branch-Runner", "Balance (Acrobatics) along natural branches, fallen trees or similarly narrow natural surfaces", 2, { actions: ["balance"] })] }
  }),
  R("Dreaming Trance", ["Offered as a tick box on Interpret Dream: +2 racial bonus on a dream from your Dreaming Trance.", "By hand: choosing to dream during your trance; you count as dreaming, not sleeping."], {
    flags: { conditionals: [tick("Dreaming Trance", "Interpret Dream on a dream from your Dreaming Trance", 2, { actions: ["dsInterpretDream"] })] }
  }),
  R("Memory of the Wild", ["Offered as a tick box on Survival: +2 racial bonus to navigate an area you examined for 10 minutes within the last 24 hours."], {
    flags: { conditionals: [tick("Memory of the Wild", "Survival checks to navigate an area you examined (and made a Studied Target) in the last 24 hours", 2, { checkTypes: ["skill"], subjects: ["survival"] })] }
  }),
  R("Whisper of the Green", ["Offered as a tick box on Survival: +2 racial bonus to identify unusual disturbance in a forest or woodland."], {
    flags: { conditionals: [tick("Whisper of the Green", "Survival checks to identify unusual disturbance in a natural forest or woodland", 2, { checkTypes: ["skill"], subjects: ["survival"] })] }
  }),
  R("Shadow's Witness", ["Use button (1 AP): +2 circumstance to Perception checks to locate hidden creatures or objects within 30 feet that cast a shadow, until the beginning of your next turn (tick it on the check)."]),
  R("Shadowbound Silence", ["Offered as a tick box on Sneak while you are in Shadow Stance: +2 circumstance against detection by sound."], {
    flags: { stanceConditionals: [tick("Shadowbound Silence", "Sneak (Stealth) checks to avoid detection through sound, while concealed by Shadow Stance", 2, { actions: ["sneak"] }, "circumstance")] }
  }),
  R("Shadow Compass", ["Applied automatically: Find the Seam may be rolled with Shadow Lore.", "By hand: what a Partial and a Success add at a Shadescape boundary."]),
  R("Sovereign of the Veil", ["Applied automatically: Shadow Stance makes you Hidden rather than Concealed.", "Offered after a successful Umbral Interposition whose attack missed: a 5-foot Step."], {
    effects: [declare("Shadow Stance", "While benefiting from Shadow Stance, you gain the hidden condition instead of concealed.", { shadowStanceCondition: { key: "hidden", label: "Sovereign of the Veil" } })]
  }),
  R("Umbral Interposition", ["Offered automatically when you are attacked while concealed by Shadow Stance (reaction): +2 circumstance to DB against that attack, then the Concealed condition ends."]),
  R("Small Shadow, Big Surprise", ["Use button (2 AP): a melee Strike against a larger creature you are hidden or undetected from, with +1d6 precision damage when it hits.", "By hand: the second 1d6 on a critical hit."]),
  R("Underfoot Opportunist", ["Offered as a tick box on Tumble: +1 circumstance through a larger creature's threatened area.", "By hand: no penalty for its being two or more sizes larger."], {
    flags: { conditionals: [tick("Underfoot Opportunist", "Tumble through the threatened area of a creature at least one size larger than you", 1, { actions: ["tumble"] }, "circumstance")] }
  }),
  R("Stone Remembers", ["Applied automatically: Find the Seam may be rolled with Stone Lore.", "By hand: what a Success adds in stonework."]),
  R("Weave Tremor", ["Applied automatically: Find the Seam may be rolled with Power Manipulation.", "By hand: what Sense Magic notices near a boundary."]),

  /* ---------------- Other sourcebooks' races (Q1) ---------------- */
  R("Borrowed Mannerisms", ["Offered as a tick box on Establish Cover: +2 racial bonus when the identity is that of a creature you reproduce with Fluid Form.", "By hand: the manner and the familiarity rule. Needs Inner Tempest (Perfected Form, Fluid Form)."], {
    flags: { conditionals: [tick("Borrowed Mannerisms", "Establish Cover as an individual you reproduce with Fluid Form", 2, { actions: ["dsEstablishCover"] })] }
  }),
  R("Dreams of Other Lives", ["By hand: spend Past-Life Echo on Occultism or Dream Lore for a whole Interpret Dream. Needs Pillars of Faith (Past-Life Echo)."]),
  R("Shattered Mind", ["Use button (once a day): choose one of the three options. Casting opens the spell picker; the reroll asks for the check; the undead option is the GM's to answer."], { usesPerDay: "1" }),
  R("Unblinking Observer", ["Applied automatically: +2 racial bonus to Surveillance.", "By hand: what an hour's continuous watch adds on a Success."], {
    flags: { conditionals: [auto("Unblinking Observer", "Surveillance", 2, { actions: ["dsSurveillance"] })] }
  }),
  R("Void Sense", ["Applied automatically: Find the Seam may be rolled with Power Manipulation.", "By hand: what your Null Aura notices. Needs Eldritch Arts (Null Aura)."])
];

/** Feats whose skill substitutions the core applies: module/block6-data.mjs (one place). */
export { SKILL_SUBSTITUTIONS_B6 } from "../../module/block6-data.mjs";

