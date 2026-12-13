/**
 * Dreams & Shadows — Block 5 (0.6.0): Chapter 8's 25 specialist spells and the
 * Grimoire's Warp Space (Graham's Q10: built now, for the Outlander).
 *
 * The text is cut from the book by extract-book-block5.py; nothing is
 * retyped. Each spell's effects use the core's spell vocabulary (damage,
 * saves, the save ladder, critical injuries, conditions, bonuses, healing,
 * forced movement); what the vocabulary cannot do is a note on the card.
 *
 * THE TRAIT LINE. A class word (MINDWEAVER, NIGHTBLADE, HEALER) is the core's
 * `specialistClass`, not a trait. An Awakening word (ILLUMINATED, OUTLANDER,
 * SENSITIVE, UNDYING) restricts the Specialist Spell feat to that Awakening
 * (Graham's Q9): such a spell carries no class tag, and the module opens it to
 * a Mindweaver of that Awakening. FELINARIS marks the racial spell. The rest
 * are traits.
 *
 * Malicious Shadow is Eldritch Arts' hex (Q11): this pack carries a pointer
 * entry; the module copies Eldritch Arts' spell, without the Hex trait, when
 * that module is active.
 */
import { spell } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { BOOK5 } from "./block5.mjs";

const S = BOOK5.specialist.spells;
const CLASS_WORDS = Object.freeze({ MINDWEAVER: "Mindweaver", NIGHTBLADE: "Nightblade", HEALER: "Healer" });
export const AWAKENING_WORDS = Object.freeze({ ILLUMINATED: "Illuminated", OUTLANDER: "Outlander", SENSITIVE: "Sensitive", UNDYING: "Undying" });
const OTHER = new Set(["FELINARIS", "SPECIALIST", "SPELL"]);
const cap = (w) => w[0] + w.slice(1).toLowerCase();

/** A trait line split into traits, class tags, an Awakening and a race. */
export function readTraitLine(line) {
  const words = String(line ?? "").split(/\s+/).filter(Boolean);
  return {
    traits: words.filter((w) => !CLASS_WORDS[w] && !AWAKENING_WORDS[w] && !OTHER.has(w) && w !== "ETHEREAL").map(cap).join(", "),
    classes: words.filter((w) => CLASS_WORDS[w]).map((w) => CLASS_WORDS[w]),
    awakening: words.map((w) => AWAKENING_WORDS[w]).find(Boolean) ?? "",
    racial: words.includes("FELINARIS") ? "Felinaris" : ""
  };
}

/** The printed "**Cast** 2 AP (somatic, verbal)" as AP and components. "mind" is kept in the text only. */
export function castLine(lines) {
  const l = lines.find((x) => x.startsWith("**Cast**")) ?? "";
  const m = /\*\*Cast\*\*\s+(.+?)\s*\(([^)]*)\)/.exec(l);
  const ap = m ? m[1].replace(/\s*AP$/, "").trim() : "";
  const parts = (m ? m[2] : "").split(",").map((s) => s.trim().toLowerCase());
  return { castAP: /^\d+$/.test(ap) ? Number(ap) : (m ? m[1].trim() : ""), components: { somatic: parts.includes("somatic"), verbal: parts.includes("verbal"), material: parts.includes("material"), focus: parts.includes("focus") } };
}

/** "**Range** 30 feet; **Targets** 1 creature" and its kin, read field by field. */
export function fieldOf(lines, name) {
  for (const l of lines) {
    const re = new RegExp(`(?:\\*\\*)?${name}(?:\\*\\*)?\\s+([^;*]+)`);
    if (l.startsWith("**Range**") || l.startsWith("**Area**") || l.startsWith("**Duration**") || l.startsWith("**Targets**") || l.startsWith("**Saving Throw**") || l.startsWith("**Base Damage**")) {
      const m = re.exec(l);
      if (m) return m[1].trim();
    }
  }
  return "";
}

/** The printed warping options, as `{ ppCost, text }` (mods added per spell). */
export function warpsOf(lines) {
  const at = lines.indexOf("WARPING OPTIONS");
  if (at < 0) return [];
  return lines.slice(at + 1).map((l) => /^\*\*(?:\+)?(?:PP )?(\d+)(?: PP)?:\*\*\s*(.+)$/.exec(l)).filter(Boolean).map((m) => ({ ppCost: Number(m[1]), text: m[2].trim(), mods: {} }));
}

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const describe = (name, notes) => {
  const s = name === "Warp Space" ? BOOK5.warpSpace : S[name];
  return `${md([`**${s.traitsLine}**`, ...s.lines].join("\n\n"))}${notes.length ? `\n${applied(notes)}` : ""}`;
};

/**
 * One specialist spell from its printed block, with the per-spell part
 * (category, effects, damage, warp mods, notes) supplied.
 */
function specialistSpell(name, spec = {}) {
  const s = name === "Warp Space" ? BOOK5.warpSpace : S[name];
  const t = readTraitLine(s.traitsLine);
  const { castAP, components } = castLine(s.lines);
  const warps = warpsOf(s.lines).map((w, i) => ({ ...w, mods: { ...(spec.warpMods?.[i] ?? {}) } }));
  const flags = {
    ...(t.awakening ? { awakening: t.awakening } : {}),
    ...(t.racial ? { racialSpecialist: t.racial } : {}),
    ...(spec.flags ?? {})
  };
  return spell({
    name,
    description: describe(name, spec.notes ?? []),
    tradition: spec.tradition ?? "",
    category: spec.category ?? "utility",
    ppCost: s.pp,
    castAP: spec.castAP ?? castAP,
    range: spec.range ?? (fieldOf(s.lines, "Range") || (spec.target === "self" ? "self" : "")),
    area: spec.area ?? fieldOf(s.lines, "Area"),
    targets: spec.targets ?? fieldOf(s.lines, "Targets"),
    duration: spec.duration ?? fieldOf(s.lines, "Duration"),
    defence: spec.defence ?? "",
    baseDamage: spec.baseDamage ?? fieldOf(s.lines, "Base Damage"),
    damage: spec.damage ?? null,
    traits: t.traits,
    effects: spec.effects ?? [],
    components,
    warps,
    sustained: spec.sustained ?? false,
    sustainType: spec.sustainType ?? "",
    areaTargeting: spec.areaTargeting ?? "all",
    specialist: name !== "Warp Space",
    // AN AWAKENING'S SPELL CARRIES NO CLASS TAG (Q9): the module opens it to
    // that Awakening only. Granted spells arrive through the Awakening anyway.
    specialistClass: name === "Warp Space" || t.awakening ? "" : t.classes.join(", "),
    img: spec.img ?? "icons/svg/daze.svg",
    flags
  });
}

const note = (text, extra = {}) => ({ kind: "note", text, ...extra });

/** Body and Mind: one ability score chosen at the cast (core D12 and Wits' list). */
const abilityBoost = (list) => ({
  target: "self",
  effects: [{ kind: "bonus", target: "self", chooseFrom: list, value: 1, bonusType: "status" }],
  warpMods: [
    { rangeOverride: "touch", retargetSelfRows: true }, { durationText: "1 minute" }, { bonusValue: 1, bonusMax: 5 },
    { rangeOverride: "30 feet", retargetSelfRows: true }, { choiceExtra: 1 }, { durationText: "1 hour" },
    { areaOverride: "30-foot emanation", retargetSelfRows: true }
  ]
});

export const SPELLS_B5 = [
  specialistSpell("Body", abilityBoost("physical")),
  specialistSpell("Calming Mantle", {
    effects: [
      { kind: "conditional", target: "targets", label: "Calming Mantle", grants: [{ kind: "advantage", label: "Calming Mantle", scope: "Will saves", when: { checkTypes: ["save"], subjects: ["will"] }, auto: true }] },
      note("Only allies you have studied (the +2 PP warp: any willing creature of your choice in the emanation).")
    ],
    warpMods: [{ areaGrowth: 10, areaMax: 50 }, { durationText: "10 minutes" }, {}, { durationText: "1 hour" }]
  }),
  specialistSpell("Celerity", {
    effects: [{ kind: "bonus", target: "self", slot: "speed", bonusType: "status", value: 10 }],
    warpMods: [{ bonusValue: 10, bonusMax: 40 }, {}, { durationText: "1 hour" }, {}, {}],
    notes: ["The terrain, no-reaction and Reflex-Advantage warps are stated on the card for the table."]
  }),
  specialistSpell("Cerebral Blast", {
    category: "save", defence: "Basic Will",
    damage: { formula: "5d10", type: "mental", persistent: "" },
    effects: [
      { kind: "forcedMove", target: "targets", label: "Cerebral Blast", feet: 10, direction: "away", onSave: ["failure"] },
      { kind: "forcedMove", target: "targets", label: "Cerebral Blast", feet: 20, direction: "away", onSave: ["fumble"] },
      { kind: "condition", target: "targets", condition: "prone", onSave: ["failure", "fumble"] }
    ]
  }),
  specialistSpell("Compelling Fate", {
    category: "save", defence: "Will",
    effects: [note("Success: choose one benefit until the start of your next turn. Partial: one benefit until the end of your next turn. Failure: all four until the end of your next turn. Fumble: all four for 1 minute. Blunder: your allies also gain the Success benefit. The benefits (a bonus reaction against the target, Flat-Footed against you, the Aid reaction, +4 DB against it) are applied by the table.")],
    warpMods: [{ extraTargets: 1 }]
  }),
  specialistSpell("Compelling Question", {
    category: "save", defence: "Will",
    effects: [note("On a failed save the target answers one straightforward question on its next turn, as truthfully as it can. The GM may modify the save for the significance of the question.")],
    warpMods: [{}, { extraTargets: 1 }]
  }),
  specialistSpell("Conjure Shadow", {
    sustained: true, sustainType: "duration",
    flags: { summon: { creature: "Shadow" } },
    notes: ["The Shadow comes from whichever loaded compendium has it (Graham's Q12); if none does, the card names it for the GM."],
    warpMods: [{}, { conjuredLabel: "Greater Shadow" }, { conjuredLabel: "Major Shadow" }]
  }),
  specialistSpell("Consume Light", {
    effects: [{ kind: "heal", target: "self", formula: "1d6" }, note("The light source (no bigger than a torch or lantern) is extinguished by the GM. The campfire warp reduces Bleeding by 1 instead of healing.")],
    warpMods: [{ healDice: "1d6" }, {}]
  }),
  specialistSpell("Durability", {
    effects: [{ kind: "bonus", target: "self", slot: "naturalArmourBase", bonusType: "natural", value: 1 }],
    warpMods: [{ durationText: "1 hour" }, { bonusValue: 1 }, {}],
    notes: ["The resistance warp (acid, cold, electricity, fire or sonic, equal to the Base DR × 5) is applied by the table."]
  }),
  specialistSpell("Echo of Lynxara", {
    sustained: true, sustainType: "duration",
    flags: { summon: { creature: "Lynxara" } },
    notes: ["Printed with a Mind component (\"mind, somatic\"): it needs no speech. The Lynxara comes from whichever loaded compendium has it (Q12); otherwise the card names it."]
  }),
  specialistSpell("Enfeeble", {
    category: "save", defence: "Fortitude",
    effects: [
      { kind: "criticalInjury", target: "targets", onSave: ["partial"], damageType: "essence", severity: "minor" },
      { kind: "criticalInjury", target: "targets", onSave: ["failure"], damageType: "essence", severity: "serious" },
      { kind: "criticalInjury", target: "targets", onSave: ["fumble"], damageType: "essence", severity: "deadly" }
    ],
    warpMods: [{ rangeOverride: "30 feet" }, { areaOverride: "30-foot radius" }]
  }),
  specialistSpell("Flood of Emotions", {
    category: "save", defence: "Will",
    effects: [note("Choose Depression, Elation or Enrage when casting. Depression: on a Failure, Speed −10 feet until the start of your next turn; on a Fumble, also no reactions. Elation (no save): Advantage on Mental saves until the start of your next turn. Enrage: on a Failure, the target makes an attack of opportunity at +2 against a random creature in range, or is Stunned 1 if none is (Stunned 2 on a Fumble).")],
    warpMods: [{ rangeOverride: "120 feet" }, { extraTargets: 1 }, { areaOverride: "20-foot emanation" }]
  }),
  specialistSpell("Inner Voice", {
    effects: [note("One-way telepathy with a creature of your race type within 30 feet that shares a language with you. The warps (range, targets, replies, other races, no shared language) are applied by the table.")],
    warpMods: [{ extraTargets: 1 }, { rangeOverride: "120 feet" }, {}, {}, { durationText: "10 minutes" }]
  }),
  specialistSpell("Malicious Shadow", {
    flags: { externalSpell: { module: "trg-eldritch-arts", name: "Malicious Shadow", removeTraits: ["Hex"], specialistClass: "Nightblade" } },
    effects: [note("This is Eldritch Arts' Malicious Shadow (Graham's Q11). With Eldritch Arts active, the Nightblade's copy is that spell without the Hex trait; without Eldritch Arts, use the book's text.")]
  }),
  specialistSpell("Mental Thrust", {
    category: "attack",
    damage: { formula: "2d10", type: "mental", persistent: "" }
  }),
  specialistSpell("Metamorphosis", {
    flags: { naturalAttack: { choices: [{ label: "Claw", formula: "1d6", type: "slashing" }, { label: "Bite", formula: "1d6", type: "piercing" }] } },
    notes: ["Choose a medium claw or bite when casting: the weapon is added for 10 minutes, attacks with your Spellcraft bonus and adds Charisma to its damage (TRG Prime 3.721.50, D11). The size and Shape of the Aberrant warps are applied by the table."]
  }),
  specialistSpell("Mind", abilityBoost("mental")),
  specialistSpell("Precognition", {
    effects: [
      { kind: "bonus", target: "self", slot: "initiative", bonusType: "untyped", value: 0, valueFrom: { ability: "charisma", times: 5 } },
      note("You can always act in a surprise round at the beginning of a combat.")
    ],
    warpMods: [{ durationText: "until your next daily preparation" }, {}, {}, {}],
    notes: ["The reaction and surprise-round warps are stated on the card for the table."]
  }),
  specialistSpell("Psychic Crush", {
    category: "save", defence: "Will", sustained: true, sustainType: "duration",
    effects: [
      { kind: "saveLadder", target: "targets", damageType: "mental", ladder: { critical: "", success: "2d10", partial: "3d10", failure: "4d10", fumble: "5d10" }, criticalOn: { partial: "minor", failure: "serious", fumble: "serious" } },
      note("Sustain each round to force a new save; a Critical save ends the spell at once.")
    ]
  }),
  specialistSpell("Shadow Jump", {
    effects: [note("Start in Dim Light or Darkness and end in Dim Light or Darkness that you can see, up to your Speed for each AP spent (doubled or tripled by the warps). Move the token as a teleport.")]
  }),
  specialistSpell("Shadow Spy", {
    sustained: true, sustainType: "duration",
    effects: [note("Your shadow bond becomes a Shadow (Fiends & Fables) with the Minion trait that can only move, up to 1 mile away; sustain to make Perception checks through it. Damage it takes is transferred to you when the spell ends.")],
    warpMods: [{ durationText: "10 minutes" }, { durationText: "1 hour" }, {}, {}, {}, {}, { durationText: "8 hours" }]
  }),
  specialistSpell("Shadow Strike", {
    effects: [note("Your melee Strikes ignore DR and physical resistance against a creature casting a discernible shadow (not immunity). Tick \"Shadow Strike\" on the Strike.")],
    flags: { shadowStrike: true },
    warpMods: [{}, { durationText: "10 minutes" }]
  }),
  specialistSpell("Silent Combat", {
    effects: [note("The noises of combat in a 10-foot emanation around you are silenced; conversation and verbal components are not.")],
    warpMods: [{ durationText: "1 hour" }]
  }),
  specialistSpell("Slither", {
    effects: [note("A shadowy form: through tiny continuous openings with your gear; no physical Strikes; only spells without somatic components.")],
    warpMods: [{ durationText: "1 minute" }]
  }),
  specialistSpell("Transfer", {
    effects: [note("Heal the target of up to 20 HP (your choice) and take that much damage yourself, bypassing every resistance and immunity. The transfer is applied from the card.")],
    flags: { transfer: { amount: 20 } },
    warpMods: [{ healBonus: 5 }, {}, {}, {}]
  }),
  specialistSpell("Warp Space", {
    tradition: "ethereal", sustained: true, sustainType: "duration",
    effects: [
      { kind: "hazard", target: "area", label: "Warp Space (cold)", damage: "2d6", damageType: "cold", save: "fortitude", basic: true, on: "startOfTurn" },
      { kind: "hazard", target: "area", label: "Warp Space (acid)", damage: "2d6", damageType: "acid", save: "reflex", basic: true, on: "endOfTurn" },
      note("Abyssal Darkness (no visibility) fills the sphere and the area is difficult terrain.")
    ],
    warpMods: [{ areaGrowth: 10, areaMax: 50 }, { durationText: "1 minute" }, { durationText: "1 hour" }]
  })
];

/** The Nightblade's 1st-level pick: its PP 1 specialist spells. */
export const NIGHTBLADE_PP1 = Object.freeze(SPELLS_B5.filter((s) => s.system.specialistClass.split(", ").includes("Nightblade") && s.system.ppCost === 1).map((s) => s.name));
