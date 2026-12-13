/**
 * Dreams & Shadows — Block 1 (0.1.0): Chapter 2's four races, twenty
 * heritages and their abilities, the nine backgrounds and the nine general
 * feats they grant, and the Felinaris claws.
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block1.py into book-text-block1.json; nothing is retyped.
 * Each item's own description then says, in italics, what Foundry does with
 * it and what is left to the table.
 *
 * Rulings: docs/blocks/BLOCK1_AUDIT.md (Graham, 11 December 2026).
 */
import fs from "node:fs";
import {
  race, heritage, background, ability, feat, gear, naturalAttack,
  changesEffect, racialSkillEffect, resistanceEffect, noteEffect, conditional, stableId
} from "./builders.mjs";
import { md } from "./markdown.mjs";
import { BACKGROUND_WEALTH, wealthOf } from "./wealth.mjs";

const book = JSON.parse(fs.readFileSync(new URL("./book-text-block1.json", import.meta.url), "utf8"));

const note = (label, body) => (id, n) => noteEffect(id, `${n}: ${label}`, body);
const change = (label, changes, body, flags = {}) => (id, n) => changesEffect(id, `${n}: ${label}`, changes, body, flags);
const declare = (label, body, flags) => change(label, [], body, flags);
const racialSkill = (skills, value) => (id, n) => racialSkillEffect(id, n, skills, value);
const resistance = (type) => (id, n) => resistanceEffect(id, n, type);
const add = (key, value) => ({ key, mode: 2, value: String(value), priority: 20 });
const racial = (attr, value) => add(`system.attributes.${attr}.racial`, value);
const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const withSystem = (doc, system) => ({ ...doc, system: { ...doc.system, ...system } });

/** Winged Descent's exceptions: "while Immobilised, unconscious or otherwise unable to spread your wings". */
export const WINGS_UNLESS = Object.freeze(["immobilised", "unconscious", "paralyzed", "petrified"]);

/* ------------------------------------------------------------------ */
/* Racial abilities (Chapter 2's "Other Abilities", and those a        */
/* heritage prints as a block of its own)                              */
/* ------------------------------------------------------------------ */

const raceAbilityText = (raceName, name, extra) => `${md(book.races[raceName].abilities[name].join("\n\n"))}\n${applied(extra)}`;
const heritageAbilityText = (name, extra) => `${md(book.abilities[name].join("\n\n"))}\n${applied(extra)}`;

/** A Focus ability arrives with its one use ready (the core's Focus default is one use). */
const focusReadyUse = (doc) => withSystem(doc, { usesValue: 1 });

export const ABILITIES = [
  ability({
    name: "Keen Eyes", sourceRace: "Corveth",
    description: raceAbilityText("Corveth", "Keen Eyes", ["Offered as a tick box on Perception checks: +1 racial bonus when the check is visual. The roll cannot know which sense it uses."]),
    flags: { conditionals: [conditional({ kind: "modifier", value: 1, type: "racial", label: "Keen Eyes", scope: "Visual Perception checks", auto: false, when: { checkTypes: ["skill"], subjects: ["perception"] } })] }
  }),
  ability({
    name: "Mimicry", sourceRace: "Corveth",
    description: raceAbilityText("Corveth", "Mimicry", ["Offered as a tick box on Bluff (Deception): +2 racial bonus when the Bluff imitates a voice or sound you have listened to for 1 minute (a Corvi: 3 AP, and +3 in all). The GM rules on sounds beyond your voice."]),
    flags: { conditionals: [conditional({ kind: "modifier", value: 2, type: "racial", label: "Mimicry", scope: "Bluff (Deception) checks made to imitate a voice or sound", auto: false, when: { actions: ["bluff"] } })] }
  }),
  ability({
    name: "Winged Descent", sourceRace: "Corveth", traits: "Free",
    description: raceAbilityText("Corveth", "Winged Descent", ["Applied automatically by the falling roll: the distance fallen is halved before any other reduction (Graham, 11 December 2026), unless you are Immobilised, unconscious, paralysed or petrified.", "By hand: the horizontal movement as you fall (half the distance descended; a Moned, all of it)."]),
    flags: { fallHalving: { label: "Winged Descent", unless: [...WINGS_UNLESS] } }
  }),
  ability({
    name: "Cat's Landing", sourceRace: "Felinaris",
    description: raceAbilityText("Felinaris", "Cat's Landing", ["Applied automatically: Catfall can be used without training in Acrobatics, and the falling roll halves the distance fallen before any other reduction.", "By hand: you are never left Prone by a fall."]),
    flags: { untrainedActions: ["catfall"], fallHalving: { label: "Cat's Landing" } }
  }),
  ability({
    name: "Cat's Claws", sourceRace: "Felinaris",
    description: raceAbilityText("Felinaris", "Cat's Claws", ["Granted with the race: the Claws (Felinaris) natural attack (1d6 slashing; FDC 5; Agile, Finesse, Unarmed)."])
  }),
  ability({
    name: "Nimble Escape", sourceRace: "Goblin", traits: "Reaction",
    description: raceAbilityText("Goblin", "Nimble Escape", ["Offered automatically: when a creature ends a move adjacent to you, a card offers a 5-foot Step as your reaction (the core's own Nimble Escape, as Fiends & Fables' goblins carry it)."]),
    flags: { creatureAbility: { reactionMove: { trigger: "adjacent", feet: 5, speedKey: "land", label: "Nimble Escape (Step)" } } }
  }),
  ability({
    name: "Dream Awareness", sourceRace: "Somnari",
    description: raceAbilityText("Somnari", "Dream Awareness", ["Applied automatically: +1 racial bonus to Interpret Dream. Offered as a tick box on Find the Seam when the boundary is a Dreamscape's.", "Applied automatically in a Dreamscape (Block 2a): Lucid on entering, and the +1 on Discern Dream Law and Follow the Dream. The +1 on navigating a Dream Route is the table's to add."]),
    flags: {
      conditionals: [
        conditional({ kind: "modifier", value: 1, type: "racial", label: "Dream Awareness", scope: "Interpret Dream: understanding a dream", auto: true, when: { actions: ["dsInterpretDream"] } }),
        conditional({ kind: "modifier", value: 1, type: "racial", label: "Dream Awareness", scope: "Find the Seam, when the boundary is a Dreamscape's", auto: false, when: { actions: ["dsFindTheSeam"] } })
      ]
    }
  }),
  ability({
    name: "Oneiric Mind", sourceRace: "Somnari",
    description: raceAbilityText("Somnari", "Oneiric Mind", ["Applied automatically: +1 racial bonus to Will saves against effects with the Dream, Mental or Sleep trait."]),
    flags: { conditionals: [conditional({ kind: "modifier", value: 1, type: "racial", label: "Oneiric Mind", scope: "Will saves against Dream, Mental or Sleep effects", auto: true, when: { checkTypes: ["save"], subjects: ["will"], traits: ["dream", "mental", "sleep"] } })] }
  }),
  ability({
    name: "Shared Dream", sourceRace: "Somnari",
    description: raceAbilityText("Somnari", "Shared Dream", ["Run as a Shared Dreamscape (Block 2a): the GM configures a scene with the Dreamscapes panel's \"Somnari Shared Dream\" preset (Mental Entry, everyone Lucid, no Dream Authority, no Shape the Dream, no dream combat) and enters the willing sleepers."]),
    effects: [note("Block 2a", "The GM's Dreamscapes panel: configure a scene with the Somnari Shared Dream preset, then Enter the willing sleepers by Mental Entry.")]
  }),
  focusReadyUse(ability({
    name: "Goblin Defiance", sourceRace: "Goblin", traits: "Emotion, Focus",
    description: heritageAbilityText("Goblin Defiance", ["Offered automatically: when a creature larger than you damages you, a card asks whether to use Goblin Defiance (0 AP, Focus). Accepted, you gain +1 circumstance to Attack checks against that creature until the end of your next turn."]),
    flags: { dsGoblinDefiance: true }
  })),
  ability({
    name: "Jury-Rig", sourceRace: "Goblin", traits: "Concentrate",
    description: heritageAbilityText("Jury-Rig", ["The Jury-Rig action (Crafting) on the Skills tab. The GM sets the item's repair DC. On a Success or Partial the item you choose is marked as working for 1 hour or 10 minutes, and the mark clears itself when the time runs out. A Jury-Rigged item cannot be Jury-Rigged again until it has been properly repaired: the mark stays until the GM or a Repair clears it."])
  }),
  focusReadyUse(ability({
    name: "Lucid Awakening", sourceRace: "Somnari", traits: "Dream, Focus, Mental",
    description: heritageAbilityText("Lucid Awakening", ["Offered automatically: when you fail a saving throw against an effect with the Dream or Sleep trait, a prompt offers Lucid Awakening (reaction, Focus): reroll and use the new result.", "Offered too for any saving throw you fail while in a Dreamscape (Block 2a)."]),
    flags: { dsLucidAwakening: true }
  })),
  ability({
    name: "Perfect Recollection", sourceRace: "Somnari",
    description: heritageAbilityText("Perfect Recollection", ["Applied automatically: +2 racial bonus to Study Target.", "Offered as a tick box on skill checks: +2 circumstance when accurate recollection of a Studied Target is directly relevant."]),
    flags: {
      conditionals: [
        conditional({ kind: "modifier", value: 2, type: "racial", label: "Perfect Recollection", scope: "Study Target", auto: true, when: { actions: ["studyTarget"] } }),
        conditional({ kind: "modifier", value: 2, type: "circumstance", label: "Perfect Recollection", scope: "Skill checks where your recollection of a Studied Target is directly relevant", auto: false, when: { checkTypes: ["skill"] } })
      ]
    }
  }),
  ability({
    name: "Emotional Sense", sourceRace: "Somnari",
    description: heritageAbilityText("Emotional Sense", ["Shown with your senses: a tertiary sense at the core's tertiary range (Graham, 11 December 2026).", "By hand: the GM tells you the dominant emotion; a creature hiding it opposes your Sense Motive DC with Deception."]),
    flags: { creatureAbility: { derives: { sense: { category: "tertiary", special: true, modality: "emotion", modalityFrom: "Emotional Sense (Dreams & Shadows)" } } } }
  }),
  ability({
    name: "Ethereal Awareness", sourceRace: "Somnari",
    description: heritageAbilityText("Ethereal Awareness", ["Shown with your senses: a tertiary sense at the core's tertiary range.", "By hand: the GM tells you that an incorporeal or Ethereal presence is there, and its general direction."]),
    flags: { creatureAbility: { derives: { sense: { category: "tertiary", special: true, modality: "ethereal", modalityFrom: "Ethereal Awareness (Dreams & Shadows)" } } } }
  })
];

/** "Claws - Damage 1d6 S; FDC 5; Traits Agile, Finesse, Unarmed" (Felinaris, Chapter 2). */
export const NATURAL_ATTACKS = [
  naturalAttack({
    // Its own name: the core will not grant two items of one name from one
    // source (found live in Echoes of Steel 0.1.1).
    name: "Claws (Felinaris)", damage: "1d6", damageType: "slashing", traits: "Agile, Finesse, Unarmed", fumbleDC: 5,
    description: "Claws (Felinaris) – Dam 1d6 S; FDC 5; Traits Agile, Finesse, Unarmed\n\nA Felinaris's retractable claws (Dreams & Shadows, Chapter 2: Cat's Claws)."
  })
];

/* ------------------------------------------------------------------ */
/* Races                                                                */
/* ------------------------------------------------------------------ */

const raceDescription = (name, extra) => `${md(book.races[name].intro.join("\n\n"))}\n${md(book.races[name].mechanics.join("\n\n"))}\n${applied(extra)}`;

/**
 * The Goblin's printed line includes the Small size modifiers (Str −1,
 * Dex +1). The core's races record the racial part only (the Halfling's
 * effect carries Dex +1 of its printed +2), so the effect holds what is
 * left: Con +1, Dex +1, Int −1, Cha +1. The printed line stays on the item.
 */
const goblinEffect = (id, n) => changesEffect(id, `${n}: ability modifiers`,
  [racial("constitution", 1), racial("dexterity", 1), racial("intelligence", -1), racial("charisma", 1)],
  "Str −1, Con +1, Dex +2, Int −1, Cha +1, which already includes the Small size modifiers (before size: Str +0, Dex +1).");

export const RACES = [
  race({
    name: "Corveth",
    description: raceDescription("Corveth", ["Granted when the race is added: Corveth Lore; Keen Eyes, Mimicry and Winged Descent as ability items."]),
    abilityModifiers: "Str -1, Dex +1, Int +1, Cha +1", speed: 25,
    coreLanguages: "Low Tongue, Corven", additionalLanguages: "common, regional",
    specialistSkills: "Corveth Lore", racialAbilities: "Keen Eyes, Mimicry, Winged Descent"
  }),
  withSystem(race({
    name: "Felinaris",
    description: raceDescription("Felinaris", ["Granted when the race is added: Felinaris Lore; Nightvision, Cat's Landing and Cat's Claws as ability items; the Claws (Felinaris) natural attack."]),
    abilityModifiers: "Str +1, Dex +1, Wis +1, Cha -1", speed: 30,
    coreLanguages: "Low Tongue, Mesnic", additionalLanguages: "common, Faechant",
    specialistSkills: "Felinaris Lore", racialAbilities: "Nightvision, Cat's Landing, Cat's Claws"
  }), { grantedWeapons: "Claws (Felinaris)" }),
  (() => {
    const r = race({
      name: "Goblin",
      description: raceDescription("Goblin", ["Granted when the race is added: Small size and Speed 20 feet; Goblin Lore; Darkvision and Nimble Escape as ability items."]),
      abilityModifiers: "Str -1, Con +1, Dex +2, Int -1, Cha +1", size: "small", speed: 20,
      coreLanguages: "Low Tongue, Wargle", additionalLanguages: "common, regional",
      specialistSkills: "Goblin Lore", racialAbilities: "Darkvision, Nimble Escape"
    });
    r.effects[0] = goblinEffect(r._id, "Goblin");
    return r;
  })(),
  race({
    name: "Somnari",
    description: raceDescription("Somnari", ["Granted when the race is added: +1 Power Point per level; Dream Lore and Somnari Lore; Dream Awareness, Oneiric Mind and Shared Dream as ability items."]),
    abilityModifiers: "Int +1, Wis +1, Cha +1, Con -1", speed: 25,
    coreLanguages: "Low Tongue, Somnic", additionalLanguages: "common, regional",
    specialistSkills: "Dream Lore, Somnari Lore", racialAbilities: "Dream Awareness, Oneiric Mind, Shared Dream"
  })
];

/* ------------------------------------------------------------------ */
/* Heritages                                                            */
/* ------------------------------------------------------------------ */

const heritageDescription = (name, extra) => `${md(book.heritages[name].text.join("\n\n"))}\n${applied(extra)}`;
const H = (name, spec, extra) => heritage({ name, sourceRace: book.heritages[name].race, description: heritageDescription(name, extra), ...spec });
const tick = (label, scope, value, when, type = "racial") => conditional({ kind: "modifier", value, type, label, scope, auto: false, when });
const auto = (label, scope, value, when, type = "racial") => conditional({ kind: "modifier", value, type, label, scope, auto: true, when });

export const HERITAGES = [
  // CORVETH
  H("Corax", {
    effects: [racialSkill(["Occultism"], 1)],
    flags: { conditionals: [auto("Corax (Reading the Omen)", "Initiative checks", 10, { checkTypes: ["initiative"] })] }
  }, ["Applied automatically: +1 racial bonus to Occultism and +10 racial bonus to Initiative."]),
  H("Pica", {
    specialistSkills: "Curio Lore",
    flags: {
      conditionals: [
        tick("Pica", "Search (Perception) for small objects, hidden compartments or concealed physical items", 1, { checkTypes: ["skill"], subjects: ["perception"] }),
        tick("Pica", "Checks to determine a mundane object's purpose, age, origin or construction after examining it for 1 minute", 1, { checkTypes: ["skill"] })
      ]
    }
  }, ["Granted: Curio Lore.", "Offered as tick boxes: the +1 on Search for small or concealed objects, and the +1 after examining a mundane object for a minute."]),
  H("Fruga", {
    effects: [declare("receiving Aid", "+1 to the circumstance bonus received from a successful Aid (does not stack).", { aidReceivedBoost: { label: "Fruga", value: 1 } })],
    flags: { conditionals: [auto("Fruga", "Checks made as part of an Aid action", 1, { actions: ["aidAnother"] })] }
  }, ["Applied automatically: +1 racial bonus to your Aid checks; and when another creature's Aid on your skill check is a Success or better, the circumstance bonus you receive is 1 higher (TRG Prime 3.721.42). Circumstance bonuses already take the highest, so several Aids on one check still give the +1 once."]),
  H("Corvi", {
    flags: {
      conditionals: [
        tick("Corvi", "Deception and Stealth checks within an urban settlement", 1, { checkTypes: ["skill"], subjects: ["deception", "stealth"] }),
        tick("Corvi", "Mimicry: a Bluff made to imitate a voice or sound (the racial bonus rises from +2 to +3)", 1, { actions: ["bluff"] })
      ]
    }
  }, ["Offered as a tick box: +1 to Deception and Stealth within an urban settlement.", "Offered as a tick box beside Mimicry's: +1 more on a Bluff that imitates a voice (+3 in all). Your Mimicry needs only 3 AP of listening, not 1 minute."]),
  H("Moned", {
    effects: [change("climb speed", [{ key: "system.combat.movement.climb.base", mode: 4, value: "15", priority: 20 }], "Climb Speed 15 feet.")]
  }, ["Applied automatically: a Climb Speed of 15 feet.", "By hand: Winged Descent's horizontal movement equals the full distance descended."]),
  // FELINARIS
  H("Aerune", {
    flags: { conditionals: [tick("Aerune", "Stealth and Survival checks in forest or jungle", 1, { checkTypes: ["skill"], subjects: ["stealth", "survival"] })] },
    effects: [note("vegetation", "You ignore natural difficult terrain created by vegetation in forests and jungles.")]
  }, ["Offered as a tick box: +1 to Stealth and Survival in forest or jungle.", "By hand: ignoring natural difficult terrain made by vegetation there."]),
  H("Idyiva", {
    effects: [change("Speed and Charisma", [add("system.combat.movement.land.base", 5), racial("charisma", 1)], "Land Speed +5 feet; racial Charisma modifier +1 (−1 becomes +0).")]
  }, ["Applied automatically: Speed +5 feet and Charisma +1."]),
  H("Morasha", {
    effects: [declare("spell save DCs", "+1 racial bonus to your Spell Save DCs.", { spellDCBonus: { label: "Morasha", value: 1, type: "race" } })]
  }, ["Applied automatically: +1 Power Point per level (racial PP +0 becomes +1) and +1 racial bonus to your Spell Save DCs (your own spellcasting and innate spells, not an item's)."]),
  H("Korth", {
    effects: [change("Base DR 1", [{ key: "system.combat.naturalArmourBase.natural", mode: 5, value: "1", priority: 20 }], "Thick hide: Base DR 1 (natural armour; scaled by your BDB like any Base DR).")]
  }, ["Applied automatically: +2 Hit Points per level (kept up to date as you level) and Base DR 1."]),
  H("Saline", {
    effects: [racialSkill(["Survival"], 2), resistance("cold"), note("ordinary cold", "Immune to the harmful effects of ordinary environmental cold; magical or supernatural cold affects you normally (less your Cold Resistance).")]
  }, ["Applied automatically: +2 racial bonus to Survival and Resistance to Cold.", "By hand: immunity to ordinary environmental cold."]),
  // GOBLIN
  H("Gharvok", {
    racialAbilities: "Goblin Defiance",
    effects: [change("Strength", [racial("strength", 1)], "The Goblin's racial Strength penalty is removed (Graham, 11 December 2026: +1, so race and size together give +0).")],
    flags: { conditionals: [auto("Gharvok", "Saving throws against Fear effects", 1, { checkTypes: ["save"], traits: ["fear"] })] }
  }, ["Applied automatically: Strength +1 (the Goblin's −1 becomes +0) and +1 racial bonus to saves against Fear.", "Granted: Goblin Defiance."]),
  H("Nazhkir", {
    flags: { conditionals: [conditional({ kind: "modifier", value: 1, type: "race", label: "Nazhkir", scope: "Stealth checks while in Dim Light or Darkness", auto: false, when: { checkTypes: ["skill"], subjects: ["stealth"] } })] },
    effects: [note("Nimble Escape", "When you use Nimble Escape in Dim Light or Darkness, you may also attempt to Sneak as part of the same reaction, if you meet its requirements.")]
  }, ["Offered as a tick box: +1 to Stealth in Dim Light or Darkness.", "By hand: the Sneak after a Nimble Escape in Dim Light or Darkness (use Sneak from the Skills tab; it costs no further reaction)."]),
  H("Rukkar", {
    specialistSkills: "Canine Lore",
    flags: { conditionals: [tick("Rukkar", "Handle Animal checks involving wolves, dogs, wargs and similar canines", 2, { checkTypes: ["skill"], subjects: ["handleAnimal"] })] },
    effects: [note("canines", "Wolves, dogs and similar non-hostile creatures start one attitude step better towards you. No circumstance penalties caused solely by riding a canine at least one size larger than you that can carry you.")]
  }, ["Granted: Canine Lore.", "Offered as a tick box: +2 to Handle Animal with canines.", "By hand: the better starting attitude, and no riding penalty on a large enough canine."]),
  H("Zhulgrik", {
    specialistSkills: "Underground Lore",
    effects: [note("underground", "You ignore difficult terrain caused by natural stone, rubble and uneven ground while underground. When you Squeeze through a space suitable for a creature one size smaller, you move at half your Speed.")]
  }, ["Granted: Underground Lore.", "By hand: ignoring stone and rubble terrain underground, and Squeezing at half your Speed."]),
  H("Skavrik", {
    specialistSkills: "Scavenger Lore", racialAbilities: "Jury-Rig",
    flags: { conditionals: [tick("Skavrik", "Crafting checks made to repair an item", 1, { checkTypes: ["skill"], subjects: ["crafting"] })] }
  }, ["Granted: Scavenger Lore and Jury-Rig.", "Offered as a tick box: +1 to Crafting checks made to repair an item."]),
  // SOMNARI
  H("Aelun", {
    racialAbilities: "Lucid Awakening",
    flags: {
      conditionals: [
        auto("Aelun", "Will saves against Dream or Sleep effects (Oneiric Mind becomes +2)", 1, { checkTypes: ["save"], subjects: ["will"], traits: ["dream", "sleep"] }),
        tick("Aelun", "Will saves against a Mental effect that directly alters, suppresses or controls your consciousness (Oneiric Mind becomes +2)", 1, { checkTypes: ["save"], subjects: ["will"], traits: ["mental"], not: { traits: ["dream", "sleep"] } })
      ]
    }
  }, ["Applied automatically: Oneiric Mind becomes +2 against Dream and Sleep effects.", "Offered as a tick box: the same +2 against a Mental effect that directly alters, suppresses or controls your consciousness.", "Granted: Lucid Awakening.", "Applied automatically: the +1 racial bonus to Shape the Dream (Block 2a)."]),
  H("Mnethri", {
    racialAbilities: "Perfect Recollection",
    flags: { conditionals: [auto("Mnethri", "Culture checks made to Recall Knowledge", 1, { actions: ["recallKnowledge"], subjects: ["culture"] })] }
  }, ["Applied automatically: +1 racial bonus to Recall Knowledge with Culture.", "Granted: Perfect Recollection."]),
  H("Sylari", {
    racialAbilities: "Emotional Sense",
    effects: [racialSkill(["Diplomacy", "Sense Motive"], 1)]
  }, ["Applied automatically: +1 racial bonus to Diplomacy and Sense Motive.", "Granted: Emotional Sense."]),
  H("Naruun", {
    effects: [racialSkill(["Intimidate"], 1)],
    flags: {
      dsNaruun: true,
      conditionals: [auto("Naruun", "Saving throws against Fear effects", 2, { checkTypes: ["save"], traits: ["fear"] })]
    }
  }, ["Applied automatically: +1 racial bonus to Intimidate and +2 racial bonus to saves against Fear.", "Applied by the module: after you succeed at a save against a creature's Fear effect, your next saves against that same creature's Fear effects for 10 minutes are declared a Success (\"temporarily immune\"); the card says so. Anything the effect would still lay on a Success, the GM removes."]),
  H("Eidrin", {
    racialAbilities: "Ethereal Awareness",
    flags: { conditionals: [tick("Eidrin", "Occultism and Perception checks to notice or identify Ethereal, incorporeal or psychic phenomena (where a rule already permits the check)", 1, { checkTypes: ["skill"], subjects: ["occultism", "perception"] })] }
  }, ["Offered as a tick box: +1 to Occultism and Perception to notice or identify Ethereal, incorporeal or psychic phenomena.", "Granted: Ethereal Awareness."])
];

/* ------------------------------------------------------------------ */
/* Backgrounds and the feats they grant                                 */
/* ------------------------------------------------------------------ */

export const BACKGROUNDS = Object.entries(book.backgrounds).map(([name, b]) => background({
  name,
  description: `${md(b.text.join("\n\n"))}\n${md(`**Bonus feat:** ${b.feat}.\n\n**Skill bonuses:** +1 class bonus to ${b.skills}.\n\n**Specialist skill:** ${b.specialist}.`)}`,
  grantedFeats: b.feat, skillBonuses: b.skills, specialistSkill: b.specialist,
  wealth: wealthOf(BACKGROUND_WEALTH, name)
}));

/** A feat's own traits and prerequisites, read off the book's block. */
function featParts(name) {
  const lines = book.feats[name];
  const traits = /^\*\*[A-Z][A-Z -]+\*\*$/.test(lines[0]) ? lines[0].replace(/\*/g, "").split(/\s+/).map((t) => t[0] + t.slice(1).toLowerCase()).join(", ") : "";
  const pre = (lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim();
  return { traits, pre, text: md(lines.join("\n\n")) };
}
const F = (name, extra, spec = {}) => {
  const p = featParts(name);
  return feat({ name, category: "General", traits: p.traits, prerequisites: p.pre, description: `${p.text}\n${applied(extra)}`, ...spec });
};

export const FEATS = [
  F("Case the Site", ["Read by Surveillance: a Success gives three pieces of information (one may be a security weakness) and a Critical two subtle weaknesses; the card says so.", "Offered as a tick box for 24 hours after a Success or Critical: +2 circumstance to the first Deception, Stealth, Thievery or Climbing check that exploits what you learned."]),
  F("Dead Drop", ["The Dead Drop action (Stealth or Thievery, 10 minutes, Secret) on the Skills tab; the GM sets the DC and keeps the result."]),
  F("Dream Analyst", ["Read by Interpret Dream: 1 minute rather than 10; a +2 tick box for a record made within an hour of waking; the extra on a Success and a Critical printed on the card."]),
  F("Fine Mechanisms", ["Applied automatically: Pick Lock and Disable a Device may be rolled with Crafting instead of Thievery.", "Offered as a tick box: +2 circumstance to the next Pick Lock or Disable a Device against a mechanism you have examined for a minute (within 10 minutes)."], {
    flags: {
      conditionals: [tick("Fine Mechanisms", "The next Pick Lock or Disable a Device against a mechanism you examined for 1 minute (within 10 minutes)", 2, { actions: ["pickLock", "disableADevice"] }, "circumstance")]
    }
  }),
  F("Mapmaker's Eye", ["Read by Chart Route: 10 minutes for a route you travelled or surveyed; a Success records the Critical's extra hazard or landmark; a Critical's map gives +3 rather than +2."]),
  F("Prepared Expedition", ["Read by Secure Campsite (1 minute with travelling equipment; a Success gives both Shelter and Security) and Chart Route (30 minutes)."]),
  F("Rumour Network", ["Applied automatically: Gather Information may be rolled with Deception instead of Diplomacy (or Information Networks from the Skills tab).", "By hand: the one day spent establishing contacts, and the 10-minute version once per topic between Daily Preparations."]),
  F("Seam Sense", ["Coming in Block 2b (Shadescape boundaries): the GM's Secret Perception check when you come within 30 feet of an active boundary. Until then the GM rolls it by hand.", "Read by Find the Seam once a boundary has alerted you: 1 minute rather than 10."]),
  F("Wakeful Mind", ["Applied automatically (Block 2a): +2 circumstance to the Will saves of Wake Yourself and Nightmare Backlash, and Test the Dream again after the end of your next turn on a Fumble."], {
    flags: { conditionals: [tick("Wakeful Mind", "Will saves made as part of Wake Yourself or against Nightmare Backlash", 2, { checkTypes: ["save"], subjects: ["will"] }, "circumstance")] }
  })
];

/* ------------------------------------------------------------------ */
/* Gear: the map Chart Route makes                                      */
/* ------------------------------------------------------------------ */

export const GEAR = [
  gear({
    name: "Charted Route",
    description: md("A practical record of a route made with the Chart Route action (Dreams & Shadows, Chapter 4): turns, landmarks, terrain changes and hazards.\n\n*Made by the Chart Route action, which names the route and sets the bonus. A creature following the route with this map gains the bonus to Sense Direction: tick it on the check.*"),
    price: 0, weight: 0,
    flags: { conditionals: [tick("Charted Route", "Sense Direction checks while following the recorded route", 2, { actions: ["senseDirection"] }, "circumstance")] }
  })
];

/** Racial and heritage Power Points per level (Somnari "Power Points +1"; Morasha "+0 to +1"). */
export const RACIAL_PP = Object.freeze({ Somnari: 1, Morasha: 1 });
/** Racial Hit Points per level (Korth "+2 per level racial modifier to HP"), through the core's registerPPGrant (stat "hp"). */
export const RACIAL_HP = Object.freeze({ Korth: 2 });
/** Languages Chapter 2 names that the core does not have. Mesnic, Wargle and Faechant are core. */
export const LANGUAGES = Object.freeze({
  Corven: { rarity: "uncommon", speakers: "Corveth" },
  Somnic: { rarity: "uncommon", speakers: "Somnari" }
});

export const PACKS_BLOCK1 = [
  { name: "ds-races", extends: "races", docs: RACES },
  { name: "ds-heritages", extends: "heritages", docs: HERITAGES },
  { name: "ds-abilities", extends: "abilities", docs: ABILITIES },
  { name: "ds-backgrounds", extends: "backgrounds", docs: BACKGROUNDS },
  { name: "ds-feats", extends: "feats", docs: FEATS },
  { name: "ds-companions", extends: "companions", docs: NATURAL_ATTACKS },
  { name: "ds-gear", extends: "gear", docs: GEAR }
];

export { stableId };
