/**
 * Dreams & Shadows — Block 5 (0.6.0): Chapter 3's Mindweaver, its five Psychic
 * Awakenings and their abilities. The specialist spells are block5-spells.mjs.
 *
 * Every description is cut from the sourcebook (V1.4) by
 * extract-book-block5.py into book-text-block5.json; nothing is retyped.
 * Each ability then says, in italics, what Foundry does with it.
 *
 * Audit and rulings: docs/blocks/BLOCK5_AUDIT.md (Graham, 13 December 2026,
 * Q1–Q12 as recommended). Core seams: TRG Prime 3.721.50 (D7, D9, D10, D11,
 * E5), with 3.721.49's Mind component (D6).
 *
 * NOT PRINTED, AND NOT INVENTED:
 *   - the level each class ability is gained at: every one at 1st (the
 *     Awakening's own spells carry their printed levels);
 *   - class wealth: supplied by Graham on 13 December 2026 (wealth.mjs).
 */
import fs from "node:fs";
import { classItem, classAbility, conditional, classSkillList, classSkillEffect, changesEffect } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { CLASS_WEALTH, wealthOf } from "./wealth.mjs";
import { MIND_COMPONENT } from "./block4.mjs";

export const BOOK5 = JSON.parse(fs.readFileSync(new URL("./book-text-block5.json", import.meta.url), "utf8"));
const MW = BOOK5.Mindweaver;

const clean = (lines) => lines.filter((l) => l !== "#");
const section = (heading) => clean(MW.sections[heading] ?? []).join("\n\n").replace(/<\/?sup>/g, "");
const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const textOf = (a, extra) => {
  const traits = a.traitsLine ? `**${a.traitsLine}**\n\n` : "";
  return `${md(traits + a.text.join("\n\n"))}\n${applied(extra)}`;
};
const traitsOf = (line) => String(line ?? "").split(/\s+/).filter(Boolean).map((t) => t[0] + t.slice(1).toLowerCase()).join(", ");

/** The awakenings, in the book's order. */
export const AWAKENINGS = Object.freeze(Object.keys(BOOK5.awakenings));

/** A bonus spell's printed name, without its "(PP)". "Self-Healing" is the core's "Self Healing". */
export const spellName = (printed) => String(printed).replace(/\s*\(\d+\)\s*$/, "").trim();

/** An Awakening's printed sequence as the core's levelled grant ("1: Hurling, 1: …"), with its specialist spell at 1st. */
export function awakeningSpells(name) {
  const a = BOOK5.awakenings[name];
  const out = [];
  const specialist = /^(.+?) \(PP 1\)$/.exec(a.specialistSpell);
  if (specialist) out.push(`1: ${specialist[1]}`);
  for (const [level, names] of a.bonusSpells) for (const n of names) if (!/^PP \d+$/.test(n)) out.push(`${level}: ${spellName(n)}`);
  return out.join(", ");
}

/** The Undying table's BAB, BDB, PP and BSB, as the core's progression override (D7; Q1: Caster Level unchanged). */
export const UNDYING_ROWS = Object.freeze(BOOK5.undyingTable.map(([bab, bdb, , , , , pp, bsb], i) => ({ level: i + 1, bab, bdb, pp, bsb })));

/** Strength- and Dexterity-based skills (the core's defaults), for Undying's Charisma (D9). */
export const STRENGTH_SKILLS = Object.freeze(["athletics"]);
export const DEXTERITY_SKILLS = Object.freeze(["acrobatics", "climbing", "stealth", "thievery"]);

/** The Mindweaver repertoire: a pick every level from 2nd, a swap at 3rd and every two levels. */
export const MINDWEAVER_REPERTOIRE = Object.freeze({ pickStep: 1, pickFrom: 2, swapStep: 2, swapFrom: 3 });

/** Bonus Class feats (1.0.1): Graham's ruling of 28 December 2026. The sentence follows the Nightblade's; the levels are his. */
export const MINDWEAVER_BONUS_FEAT_LEVELS = Object.freeze([5, 10, 15, 20]);
export const MINDWEAVER_BONUS_FEATS = "At 5th level and every 5 levels thereafter, you gain an additional Mindweaver or Adept class feat for which you meet the prerequisites.";

/* ------------------------------------------------------------------ */
/* The class                                                            */
/* ------------------------------------------------------------------ */

const CANTRIP_EXCHANGE = "To exchange a cantrip when you gain a level, remove it from the sheet and choose again from the Magic tab.";
export const MINDWEAVER_ABILITIES = ["Silent Caster", "Focused Recovery", "Psychic Awakening"].map((n) => `1: ${n}`).join(", ");

export const CLASSES_B5 = [
  classItem({
    name: "Mindweaver",
    classType: section("CLASS TYPE"),
    keyAbilityScores: section("KEY ABILITY SCORES"),
    classSkills: classSkillList(section("CLASS SKILLS")),
    proficiencies: section("PROFICIENCIES"),
    hitPoints: 6,
    skillPoints: 4,
    classAbilities: MINDWEAVER_ABILITIES,
    magicalTradition: "ethereal",
    magicalAbility: "charisma",
    casterStyle: "instinctive",
    cantripsKnown: 2,
    wealth: wealthOf(CLASS_WEALTH, "Mindweaver"),
    // V1.4 printed no Bonus Feats column. Graham, 28 December 2026: a bonus feat at 5th, 10th, 15th and 20th level (the amended book).
    table: MW.table.map(([bab, bdb, fort, ref, will, cl, pp, bsb], i) => [bab, bdb, fort, ref, will, MINDWEAVER_BONUS_FEAT_LEVELS.filter((level) => level <= i + 1).length, cl, pp, bsb]),
    description: md([
      ...clean(MW.sections.DESCRIPTION),
      `**CLASS SKILLS**`, section("CLASS SKILLS"), "**BONUS FEATS**", MINDWEAVER_BONUS_FEATS,
      ...["CLASS ABILITIES", "MAGICAL TRADITION", "CANTRIPS", "MAGICAL ABILITY SCORE", "SPECIALIST SPELLS"].flatMap((h) => [`**${h}**`, section(h)]),
      "**PSYCHIC AWAKENING**", ...MW.awakeningIntro,
      `*${CANTRIP_EXCHANGE}*`
    ].join("\n\n")),
    flags: {
      bonusFeatsNote: MINDWEAVER_BONUS_FEATS,
      magicalNote: [section("MAGICAL TRADITION"), section("CANTRIPS"), section("MAGICAL ABILITY SCORE")].join("\n\n"),
      minimumAbilities: { charisma: 2 },
      repertoire: { ...MINDWEAVER_REPERTOIRE }
    }
  })
];

/* ------------------------------------------------------------------ */
/* The class's abilities                                                */
/* ------------------------------------------------------------------ */

const ability = (name, extra, spec = {}) => classAbility({ name, sourceClass: "Mindweaver", description: textOf(MW.abilities[name], extra), ...spec });
const awakeningAbility = (awakening, name, extra, spec = {}) => classAbility({ name, sourceClass: "Mindweaver", traits: traitsOf(BOOK5.awakenings[awakening].abilities[name].traitsLine), description: textOf(BOOK5.awakenings[awakening].abilities[name], extra), ...spec });

/** Third Eye's "cannot be flanked": on an effect the module switches off while Unconscious or Stunned (Q4). */
export const THIRD_EYE_FLANK = Object.freeze({ creatureAbility: { derives: { cannotBeFlanked: true } }, thirdEye: true });

export const CLASS_ABILITIES_B5 = [
  ability("Silent Caster", [
    "Offered on the Casting Conditions prompt of an Ethereal spell with a verbal component: \"Silent Caster: Mind component in place of verbal\". It is not offered while you cannot take Concentrate or Mental actions (Fixated, or raging). The card says the spell was cast without speech.",
    "Applied automatically: an Ethereal spell is not stopped by a critical injury's \"cannot use verbal components\", and casting it does not cost your held breath underwater, as long as you can take Concentrate and Mental actions."
  ], { flags: { mindComponent: { ...MIND_COMPONENT, traditions: [...MIND_COMPONENT.traditions] } } }),
  ability("Focused Recovery", [
    "On the Actions tab while an Ethereal spell of 2 PP or more that you cast successfully, since the start of your previous turn, qualifies (in combat, by rounds and turns; outside combat, within the last minute). Rolls the Mental Focus check against your Level DC and applies the result: half that spell's PP back on a Critical, 1 PP on a Success, mental damage equal to its PP on a Fumble. One use, renewed at daily preparation (Focus)."
  ], { traits: traitsOf(MW.abilities["Focused Recovery"].traitsLine), usesPerDay: "1" }),
  classAbility({
    name: "Psychic Awakening", sourceClass: "Mindweaver",
    description: `${md(MW.awakeningIntro.join("\n\n"))}\n${applied(["Use: choose your Awakening. It brings its bonus class skill, its ability, its Specialist Spell and its bonus spells as you reach their levels. To choose again, delete the Awakening from your sheet."])}`,
    flags: { abilityChoices: [...AWAKENINGS] }
  })
];

/* ------------------------------------------------------------------ */
/* The Awakenings and their abilities                                   */
/* ------------------------------------------------------------------ */

const awakeningIntro = (name) => {
  const a = BOOK5.awakenings[name];
  const rows = a.bonusSpells.map(([lvl, names]) => `${lvl}: ${names.join(", ")}`);
  return md([
    ...a.intro,
    `**Bonus Skill** ${a.bonusSkill}`,
    `**Specialist Spell** ${a.specialistSpell}`,
    ...(a.randomTradition.length ? ["**Random Tradition**", ...a.randomTradition.map(([r, t]) => `${r}: ${t}`)] : []),
    "**Bonus Spells**", ...rows
  ].join("\n\n"));
};
const skillsOf = (printed) => printed.split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter(Boolean);
const awakening = (name, { abilities, extra, flags = {} }) => classAbility({
  name, sourceClass: "Mindweaver",
  description: `${awakeningIntro(name)}\n${applied(extra)}`,
  grantedSpells: awakeningSpells(name),
  grantedAbilities: abilities.join(", "),
  flags: { classSkills: skillsOf(BOOK5.awakenings[name].bonusSkill), awakening: name, ...flags }
});

export const AWAKENINGS_B5 = [
  awakening("Illuminated", { abilities: ["Third Eye"], extra: [
    "Granted: Perception as a class skill, Third Eye, Precognition, and the bonus spells as you reach their levels. Observe the Weave (15th) is an Eldritch Arts spell: without that module it is listed here and not granted."
  ] }),
  awakening("Outlander", { abilities: ["Aberrant Shape"], extra: [
    "Granted: Planes as a class skill, Aberrant Shape, Metamorphosis, and the bonus spells as you reach their levels (Warp Space is this book's, from the Grimoire)."
  ] }),
  awakening("Sensitive", { abilities: ["Aura Vision"], extra: [
    "Granted: Sense Motive as a class skill, Aura Vision, Inner Voice, and the bonus spells as you reach their levels."
  ] }),
  awakening("Undying", { abilities: ["Undying Training"], extra: [
    "Granted: Acrobatics and Athletics as class skills, Undying Training, Durability, and the bonus spells as you reach their levels."
  ] }),
  awakening("Wilder", { abilities: ["Chaotic Thoughts", "Wild Psion", "Wild Specialist", "Uncontrolled Repertoire"], extra: [
    "Granted: Survival as a class skill and the four Wilder abilities. The Specialist Spell is Wild Specialist's daily draw; the bonus spells are Uncontrolled Repertoire's."
  ] })
];

export const AWAKENING_ABILITIES_B5 = [
  awakeningAbility("Illuminated", "Third Eye", [
    "Applied automatically: +1 class bonus to Perception; you cannot be flanked, except while Unconscious or Stunned. The 10-foot range and \"a creature you can perceive\" are the table's: a flanker is almost always within 10 feet."
  ], { effects: [
    (id, n) => classSkillEffect(id, n, ["Perception"], 1),
    (id, n) => changesEffect(id, `${n}: all-around awareness`, [], "Cannot be flanked (off while Unconscious or Stunned).", { ...THIRD_EYE_FLANK, creatureAbility: { derives: { cannotBeFlanked: true } } })
  ] }),
  awakeningAbility("Outlander", "Aberrant Shape", [
    "Automatic: when your PP reach 0, the shape begins (an effect: +1 status to Strength, Dexterity and Constitution, Base DR 2, and two tentacle attacks using your Spellcraft bonus, 1d6 mental, Agile and Finesse). While it lasts, only innate spells can be cast. Once you have 1 PP or more, a card offers \"Dismiss Aberrant Shape (0 AP)\"; otherwise it ends at the end of your next turn."
  ]),
  awakeningAbility("Sensitive", "Aura Vision", [
    "Applied automatically: +1 class bonus to Sense Motive, and Emotional Sense as a tertiary sense (the core's tertiary range, as ruled for Block 1). Detect Aura is granted as an innate spell with the Focus trait. Concealing an emotion with Deception is the table's."
  ], { grantedSpells: "1: Detect Aura", grantedAbilities: "Emotional Sense", flags: { grantInnate: true }, effects: [(id, n) => classSkillEffect(id, n, ["Sense Motive"], 1)] }),
  awakeningAbility("Undying", "Undying Training", [
    "Applied automatically: proficiency with all martial weapons; +2 HP per level; the Undying table (Appendix) for BAB, BDB, BSB and PP, with Caster Level unchanged.",
    "On a Strength- or Dexterity-based skill check, a tickbox before the roll: \"Undying Training: Charisma in place of Strength (1 PP)\" (or Dexterity). Ticking it spends the PP."
  ], { flags: {
    proficiencyGrant: { label: "Undying Training", weaponCategories: ["Martial"] },
    progressionOverride: { class: "Mindweaver", label: "Undying", rows: UNDYING_ROWS.map((r) => ({ ...r })) },
    conditionals: [
      conditional({ kind: "modifier", valueFrom: "charisma-strength", type: "untyped", label: "Undying Training: Charisma in place of Strength (1 PP)", scope: "Strength-based skill checks", auto: false, cost: { pp: 1 }, when: { checkTypes: ["skill"], subjects: [...STRENGTH_SKILLS] } }),
      conditional({ kind: "modifier", valueFrom: "charisma-dexterity", type: "untyped", label: "Undying Training: Charisma in place of Dexterity (1 PP)", scope: "Dexterity-based skill checks", auto: false, cost: { pp: 1 }, when: { checkTypes: ["skill"], subjects: [...DEXTERITY_SKILLS] } })
    ]
  } }),
  awakeningAbility("Wilder", "Chaotic Thoughts", [
    "Applied automatically: Advantage on saving throws against Mental effects.",
    "After a Critical or Heroic result on such a save against another creature's effect, once a round, you are asked: spend 1 PP as a reaction for 1d6 mental damage to that creature (basic Will save against your Level DC)."
  ], { flags: { conditionals: [conditional({ kind: "advantage", label: "Chaotic Thoughts", scope: "saving throws against Mental effects", auto: true, when: { checkTypes: ["save"], traits: ["mental"] } })] } }),
  awakeningAbility("Wilder", "Wild Psion", [
    "Automatic: a Chaos result on the casting check of a Mindweaver spell of PP 2 or more (one cast through the class, not an item or an innate spell) rolls the Psychic Surge table instead of a Resonance event. The card shows the d20 and applies the result where it can."
  ]),
  awakeningAbility("Wilder", "Wild Specialist", [
    "Automatic: at each daily preparation, a random PP 1 Specialist Spell from the Core Rulebook's classes (Graham's ruling, 11 December 2026), requirements bypassed, replaces the previous day's."
  ]),
  awakeningAbility("Wilder", "Uncontrolled Repertoire", [
    "At 1st level and every two levels to 15th, Use: the d20 tradition roll, then a random Core Rulebook spell of that tradition at the printed PP. The GM sees \"Grant\" or \"Draw again\" before it is added; it then counts as a Mindweaver spell."
  ])
];

/** Every Block 5 ability for the abilities pack. */
export const ABILITIES_B5 = [...CLASS_ABILITIES_B5, ...AWAKENINGS_B5, ...AWAKENING_ABILITIES_B5];
