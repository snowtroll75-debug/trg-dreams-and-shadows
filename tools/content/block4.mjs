/**
 * Dreams & Shadows — Block 4 (0.5.0): Chapter 3's Dilettante and Nightblade,
 * and their seven class abilities.
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block4.py into book-text-block4.json; nothing is retyped.
 * Each ability then says, in italics, what Foundry does with it.
 *
 * Audit and rulings: docs/blocks/BLOCK4_AUDIT.md (Graham, 13 December 2026:
 * "Your recommendation on all"). Core seams: TRG Prime 3.721.49 (D3, D4, E4).
 *
 * NOT PRINTED, AND NOT INVENTED:
 *   - the level each ability is gained at: every one at 1st, as in Block 3;
 *   - a class wealth score: supplied by Graham on 13 December 2026 (tools/content/wealth.mjs).
 */
import fs from "node:fs";
import { classItem, classAbility, conditional, classSkillList } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { CLASS_WEALTH, wealthOf } from "./wealth.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block4.json", import.meta.url), "utf8"));

const clean = (lines) => lines.filter((l) => l !== "#");
const section = (cls, heading) => clean(BOOK[cls].sections[heading] ?? []).join("\n\n").replace(/<\/?sup>/g, "");
const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const abilityText = (cls, name, extra) => {
  const a = BOOK[cls].abilities[name];
  const traits = a.traitsLine ? `**${a.traitsLine}**\n\n` : "";
  return `${md(traits + a.text.join("\n\n"))}\n${applied(extra)}`;
};
const describe = (cls, headings) => md([
  ...clean(BOOK[cls].sections.DESCRIPTION),
  ...headings.flatMap((h) => [`**${h}**`, section(cls, h)])
].join("\n\n"));
const abilitiesLine = (cls) => BOOK[cls].order.map((n) => `1: ${n}`).join(", ");

/** Dim Light and the four darknesses below it (TRG Prime light levels 1–5). */
export const DIM_OR_DARKER = Object.freeze([1, 2, 3, 4, 5]);

/** Shadow Attack's dice, as the core's declared precision dice (3.721.49, E4). */
export const SHADOW_ATTACK_DICE = Object.freeze({
  label: "Shadow Attack", base: 1,
  perRanks: Object.freeze({ skill: "stealth", from: 4, every: 4, max: 5 }),
  melee: true, ranged: "first", oncePerRound: true
});

/** Eclectic Magic, as the core's declared class magic (3.721.49, D3; audit A2, Q1). */
export const ECLECTIC_MAGIC = Object.freeze({
  traditions: "any", noHighMagic: true, perTradition: 4,
  distinctFirstPicks: true, distinctCantrips: true, traditionPerSpell: true
});

/**
 * The Dilettante's bonus feats are General feats ("The Dilettante gains
 * general feats as bonus feats and not class feats"). The book's column is kept
 * here, and the class table carries 0, so the core does not count them as
 * class feats; the module gives them as General picks.
 */
export const DILETTANTE_GENERAL_FEATS = Object.freeze(BOOK.Dilettante.table.map((r) => r[5]));
const zeroBonusFeats = (table) => table.map((r) => [r[0], r[1], r[2], r[3], r[4], 0, r[6], r[7], r[8]]);

export const DILETTANTE_ABILITIES = abilitiesLine("Dilettante");
export const NIGHTBLADE_ABILITIES = abilitiesLine("Nightblade");

/** Silent Caster (core 3.721.49, D6): an Ethereal spell's verbal component may be a Mind component. */
export const MIND_COMPONENT = Object.freeze({ label: "Silent Caster", traditions: Object.freeze(["ethereal"]) });

export const CLASSES_B4 = [
  classItem({
    name: "Dilettante",
    classType: section("Dilettante", "CLASS TYPE"),
    keyAbilityScores: section("Dilettante", "KEY ABILITY SCORES"),
    // "All skills are treated as class skills for you" (core 3.721.49, D4a).
    classSkills: "All",
    proficiencies: section("Dilettante", "PROFICIENCIES"),
    hitPoints: 8,
    skillPoints: 6,
    classAbilities: DILETTANTE_ABILITIES,
    magicalTradition: "",
    magicalAbility: "charisma",
    casterStyle: "instinctive",
    cantripsKnown: 2,
    wealth: wealthOf(CLASS_WEALTH, "Dilettante"),
    table: zeroBonusFeats(BOOK.Dilettante.table),
    description: describe("Dilettante", ["CLASS SKILLS", "BONUS FEATS", "ECLECTIC MAGIC", "CANTRIPS", "MAGICAL ABILITY SCORE"]),
    flags: {
      bonusFeatsNote: section("Dilettante", "BONUS FEATS"),
      magicalNote: [section("Dilettante", "ECLECTIC MAGIC"), section("Dilettante", "CANTRIPS"), section("Dilettante", "MAGICAL ABILITY SCORE")].join("\n\n"),
      minimumAbilities: { charisma: 2 },
      classMagic: { ...ECLECTIC_MAGIC },
      generalBonusFeats: [...DILETTANTE_GENERAL_FEATS]
    }
  }),
  classItem({
    name: "Nightblade",
    classType: section("Nightblade", "CLASS TYPE"),
    keyAbilityScores: section("Nightblade", "KEY ABILITY SCORES"),
    classSkills: classSkillList(section("Nightblade", "CLASS SKILLS")),
    proficiencies: section("Nightblade", "PROFICIENCIES"),
    hitPoints: 8,
    skillPoints: 8,
    classAbilities: NIGHTBLADE_ABILITIES,
    magicalTradition: "ethereal",
    magicalAbility: "charisma",
    casterStyle: "instinctive",
    cantripsKnown: 2,
    wealth: wealthOf(CLASS_WEALTH, "Nightblade"),
    table: BOOK.Nightblade.table,
    description: describe("Nightblade", ["CLASS SKILLS", "BONUS FEATS", "MAGICAL TRADITION", "CANTRIPS", "MAGICAL ABILITY SCORE"]),
    flags: {
      bonusFeatsNote: section("Nightblade", "BONUS FEATS"),
      magicalNote: [section("Nightblade", "MAGICAL TRADITION"), section("Nightblade", "CANTRIPS"), section("Nightblade", "MAGICAL ABILITY SCORE")].join("\n\n"),
      minimumAbilities: { charisma: 2 }
    }
  })
];

const CANTRIP_EXCHANGE = "To exchange a cantrip when you gain a level, remove it from the sheet and choose again from the Magic tab.";

export const CLASS_ABILITIES_B4 = [
  /* ---- Dilettante ---- */
  classAbility({
    name: "Jack of All Trades", sourceClass: "Dilettante",
    description: abilityText("Dilettante", "Jack of All Trades", [
      "Applied automatically: every skill is a class skill; your class's Class Bonus on each skill (specialist skills included) is 1 lower, never below +0, on the sheet and on every roll. A second source that makes a skill a class skill keeps its full bonus.",
      "Applied automatically: you may attempt every Trained-only skill action without ranks. Skill-rank prerequisites are unchanged."
    ]),
    flags: {
      classSkillBonusAdjust: { value: -1, min: 0, exempt: [], label: "Jack of All Trades" },
      untrainedActions: "*",
      // Current Obsession writes the exempt skills on the character's copy at daily preparation. This pack extends the
      // core's abilities, so without this the copy would take the compendium's empty list back (found live, 13 Dec).
      codexInherit: false
    }
  }),
  classAbility({
    name: "Current Obsession", sourceClass: "Dilettante",
    description: abilityText("Dilettante", "Current Obsession", [
      "Asked at daily preparation: choose the skill (two from 10th level). Until your next daily preparation it uses your full Class Bonus. Until you have chosen one, this ability's Use button asks."
    ])
  }),
  classAbility({
    name: "Versatility", sourceClass: "Dilettante",
    description: abilityText("Dilettante", "Versatility", ["Applied automatically: +1 to your Conviction Pool and your maximum Conviction Points."]),
    flags: { convictionPool: 1 }
  }),
  /* ---- Nightblade ---- */
  classAbility({
    name: "Shadow Bond", sourceClass: "Nightblade",
    description: abilityText("Nightblade", "Shadow Bond", [
      "Applied automatically: a +1 Spell Adder (one free cast a day, renewed at daily preparation).",
      "Applied automatically: +1 circumstance to Spellcraft checks while you stand in Dim Light or Darkness (light level 5 or lower). When your shadow is clearly visible on a surface, tick the bonus in the roll dialog."
    ]),
    flags: {
      spellAdder: 1,
      conditionals: [
        conditional({ kind: "modifier", value: 1, type: "circumstance", label: "Shadow Bond", scope: "Spellcraft checks in Dim Light or Darkness", auto: true, when: { checkTypes: ["spellcraft"], lightLevels: [...DIM_OR_DARKER] } }),
        conditional({ kind: "modifier", value: 1, type: "circumstance", label: "Shadow Bond", scope: "Spellcraft checks while your shadow is clearly visible on a surface", auto: false, when: { checkTypes: ["spellcraft"] } })
      ]
    }
  }),
  classAbility({
    name: "Silent Caster", sourceClass: "Nightblade",
    description: abilityText("Nightblade", "Silent Caster", [
      "Offered on the Casting Conditions prompt of an Ethereal spell with a verbal component: \"Silent Caster: Mind component in place of verbal\". It is not offered while you cannot take Concentrate or Mental actions (Fixated, or raging). The card says the spell was cast without speech.",
      "Applied automatically: an Ethereal spell is not stopped by a critical injury's \"cannot use verbal components\", and casting it does not cost your held breath underwater, as long as you can take Concentrate and Mental actions."
    ]),
    flags: { mindComponent: { ...MIND_COMPONENT, traditions: [...MIND_COMPONENT.traditions] } }
  }),
  classAbility({
    name: "Shadow Attack", sourceClass: "Nightblade",
    description: abilityText("Nightblade", "Shadow Attack", [
      "Applied automatically: once a round, on a hit against a creature that is flanked (by any two of your allies) or Flat-Footed for any reason, with a melee weapon or a ranged weapon in its first range category. 1d6 precision, +1d6 at each of 4, 8, 12, 16 and 20 Stealth ranks. It stacks with Sneak Attack and Stealthy Strike. A creature immune to precision damage takes none of it, one that resists it half."
    ]),
    flags: { precisionDice: { ...SHADOW_ATTACK_DICE, perRanks: { ...SHADOW_ATTACK_DICE.perRanks } } }
  }),
  classAbility({
    name: "Specialist Spells", sourceClass: "Nightblade",
    description: abilityText("Nightblade", "Specialist Spells", [
      "Use: choose your PP 1 Nightblade Specialist Spell (Compelling Question, Consume Light, Shadow Spy or Silent Combat; Chapter 8). Further Nightblade Specialist Spells come through the Specialist Spell feat."
    ])
  })
];

/** Notes the two cantrip rules share, added to each class's description. */
export const CANTRIP_EXCHANGE_NOTE = CANTRIP_EXCHANGE;
for (const cls of CLASSES_B4) cls.system.description += `\n${applied([CANTRIP_EXCHANGE])}`;

export const PACKS_BLOCK4 = [{ name: "ds-classes", extends: "classes", docs: CLASSES_B4 }];
