/**
 * Dreams & Shadows — Block 3 (0.4.0): Chapter 3's Explorer and Vexblade, and
 * their nine class abilities.
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block3.py into book-text-block3.json; nothing is retyped.
 * Each ability then says, in italics, what Foundry does with it.
 *
 * Audit and rulings: docs/blocks/BLOCK3_AUDIT.md (Graham, 12 December 2026).
 *
 * NOT PRINTED, AND NOT INVENTED:
 *   - the level each ability is gained at. The book lists them with no level
 *     (only Expedition Expertise's second skill, "At 10th level"), so every
 *     ability is granted at 1st level;
 *   - a class wealth score: supplied by Graham on 13 December 2026 (tools/content/wealth.mjs).
 */
import fs from "node:fs";
import { classItem, classAbility, changesEffect, classSkillList } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { CLASS_WEALTH, wealthOf } from "./wealth.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block3.json", import.meta.url), "utf8"));

const clean = (lines) => lines.filter((l) => l !== "#");
const section = (cls, heading) => clean(BOOK[cls].sections[heading]).join("\n\n").replace(/<\/?sup>/g, "");
const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
/** "FOCUS MOVEMENT" → "Focus, Movement". */
const traitsOf = (cls, name) => BOOK[cls].abilities[name].traitsLine.split(" ").filter(Boolean).map((t) => t[0] + t.slice(1).toLowerCase()).join(", ");
const abilityText = (cls, name, extra) => {
  const a = BOOK[cls].abilities[name];
  const traits = a.traitsLine ? `**${a.traitsLine}**\n\n` : "";
  return `${md(traits + a.text.join("\n\n"))}\n${applied(extra)}`;
};
/** The printed table has six columns; neither class casts, so Caster Level, PP and BSB are 0. */
const rows = (table) => table.map((r) => [...r, 0, 0, 0]);
const classDescription = (cls) => md([
  ...clean(BOOK[cls].sections.DESCRIPTION),
  "**CLASS SKILLS**", section(cls, "CLASS SKILLS"),
  "**BONUS FEATS**", section(cls, "BONUS FEATS"),
  "**MAGICAL TRADITION**", section(cls, "MAGICAL TRADITION")
].join("\n\n"));
const abilitiesLine = (cls) => BOOK[cls].order.map((n) => `1: ${n}`).join(", ");
const declare = (label, body, flags) => (id, n) => changesEffect(id, `${n}: ${label}`, [], body, flags);

export const EXPLORER_ABILITIES = abilitiesLine("Explorer");
export const VEXBLADE_ABILITIES = abilitiesLine("Vexblade");

/** Veiled Strike's damage, as the core's flat precision rider (3.721.48, seam E3). */
export const VEILED_STRIKE_RIDER = Object.freeze({ flatFrom: "dexterity+classBonus", precision: true, targetFlatFooted: true, oncePerRound: true, label: "Veiled Strike" });

export const CLASSES_B3 = [
  classItem({
    name: "Explorer",
    classType: section("Explorer", "CLASS TYPE"),
    keyAbilityScores: section("Explorer", "KEY ABILITY SCORES"),
    classSkills: classSkillList(section("Explorer", "CLASS SKILLS")),
    proficiencies: section("Explorer", "PROFICIENCIES"),
    hitPoints: 8,
    skillPoints: 8,
    grantedFeats: "1: Favoured Terrain, 1: Use Magic Device",
    classAbilities: EXPLORER_ABILITIES,
    wealth: wealthOf(CLASS_WEALTH, "Explorer"),
    table: rows(BOOK.Explorer.table),
    description: classDescription("Explorer"),
    flags: {
      bonusFeatsNote: section("Explorer", "BONUS FEATS"),
      magicalNote: section("Explorer", "MAGICAL TRADITION"),
      minimumAbilities: { dexterity: 2 }
    }
  }),
  classItem({
    name: "Vexblade",
    classType: section("Vexblade", "CLASS TYPE"),
    keyAbilityScores: section("Vexblade", "KEY ABILITY SCORES"),
    classSkills: classSkillList(section("Vexblade", "CLASS SKILLS")),
    proficiencies: section("Vexblade", "PROFICIENCIES"),
    hitPoints: 8,
    skillPoints: 6,
    grantedFeats: "1: Weapon Finesse",
    classAbilities: VEXBLADE_ABILITIES,
    wealth: wealthOf(CLASS_WEALTH, "Vexblade"),
    table: rows(BOOK.Vexblade.table),
    description: classDescription("Vexblade"),
    flags: {
      bonusFeatsNote: section("Vexblade", "BONUS FEATS"),
      magicalNote: section("Vexblade", "MAGICAL TRADITION"),
      minimumAbilities: { dexterity: 2 }
    }
  })
];

export const CLASS_ABILITIES_B3 = [
  /* ---- Explorer ---- */
  classAbility({
    name: "Artifact Expert", sourceClass: "Explorer",
    description: abilityText("Explorer", "Artifact Expert", [
      "Identify Power offers Culture among its skills, at Very Hard (DC +5), whatever the item's tradition.",
      "Activating a wand, staff, rod or scroll offers Linguistics beside the tradition skill, on the tradition skill's own terms: Hard, Use Magic Device, and Linguistics ranks at least the spell's PP."
    ])
  }),
  classAbility({
    name: "Mobile Strike", sourceClass: "Explorer",
    description: abilityText("Explorer", "Mobile Strike", [
      "Applied automatically in combat: once you have Stridden at least 10 feet on your turn, your first melee Strike of that turn treats its target as Flat-Footed. Only Stride counts (Graham, 12 December 2026), and the turn's first melee Strike uses it whether or not you had moved far enough."
    ]),
    flags: { flatFootedAfterStride: { feet: 10, label: "Mobile Strike" } }
  }),
  classAbility({
    name: "Obsessive Resolve", sourceClass: "Explorer",
    description: abilityText("Explorer", "Obsessive Resolve", ["Applied automatically: +1 to your Conviction Pool and your maximum Conviction Points."]),
    flags: { convictionPool: 1 }
  }),
  classAbility({
    name: "Expedition Expertise", sourceClass: "Explorer",
    description: abilityText("Explorer", "Expedition Expertise", [
      "Use this ability to choose your skill (and the second at 10th level).",
      "When a check with a chosen skill is a Failure against a DC no greater than your Level DC, its card offers \"Expedition Expertise: treat as a Partial\". Press it when the check was made to navigate, investigate, decipher, bypass or survive a dangerous location (Graham, 12 December 2026). It is never offered on a Fumble, a Blunder or a Chaos result."
    ])
  }),
  classAbility({
    name: "Danger Sense", sourceClass: "Explorer",
    description: abilityText("Explorer", "Danger Sense", [
      "Applied automatically in a Surprise Round: 1 bonus AP on top of the round's AP, shown on your sheet as a point that pays for no Strike and no action with the Attack trait. If you are surprised, your turn is not skipped and you act with that 1 AP alone. The point is gone when your next turn begins."
    ]),
    flags: { surpriseRoundBonusAP: { value: 1, label: "Danger Sense", notAttack: true } }
  }),
  /* ---- Vexblade ---- */
  classAbility({
    name: "Combat Glide", sourceClass: "Vexblade", traits: traitsOf("Vexblade", "Combat Glide"), usesPerDay: "1",
    description: abilityText("Vexblade", "Combat Glide", [
      "Offered on a card when your melee or thrown Strike hits: \"Combat Glide: Step 5 feet\" spends this ability's Focus use and arms a 5-foot Step at no AP. You move the token."
    ])
  }),
  classAbility({
    name: "Veiled Strike", sourceClass: "Vexblade",
    description: abilityText("Vexblade", "Veiled Strike", [
      "Applied automatically: the first Strike each round that hits a Flat-Footed creature (by any cause, flanking included) adds your Dexterity modifier + Class Bonus as precision damage. A creature immune to precision damage takes none of it.",
      "If you had moved at least 10 feet this turn (any movement), the same hit offers \"Veiled Strike: Feint (0 AP)\" against the struck creature."
    ]),
    effects: [declare("precision damage", "Once per round, a Strike that hits a Flat-Footed creature deals precision damage equal to your Dexterity modifier + Class Bonus.", { strikeDamageRider: { ...VEILED_STRIKE_RIDER } })]
  }),
  classAbility({
    name: "Step of the Shadow", sourceClass: "Vexblade", traits: traitsOf("Vexblade", "Step of the Shadow"), usesPerDay: "1",
    description: abilityText("Vexblade", "Step of the Shadow", [
      "Offered on a card after you move on your turn in combat, and by this ability's Use button at any time: \"Step of the Shadow: Hide (0 AP)\". Press it when the movement passed within 5 feet of cover, concealment, Dim Light, Darkness, smoke, a crowd or the like (Graham, 12 December 2026: the player confirms the trigger). It spends this ability's Focus use and runs Hide at no AP."
    ])
  }),
  classAbility({
    name: "False Opening", sourceClass: "Vexblade", traits: traitsOf("Vexblade", "False Opening"), usesPerDay: "1",
    description: abilityText("Vexblade", "False Opening", [
      "Asked automatically when a creature within your melee reach misses you with a melee Strike: yes spends your reaction and this ability's Focus use, and you Feint against that creature at no AP."
    ])
  })
];

/** The classes get their own pack; the class abilities join Block 1's `ds-abilities` (docs/ARCHITECTURE.md), merged in foundation.mjs. */
export const PACKS_BLOCK3 = [{ name: "ds-classes", extends: "classes", docs: CLASSES_B3 }];
