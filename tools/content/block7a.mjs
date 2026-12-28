/**
 * Dreams & Shadows — Block 7a (0.8.0): Chapter 5's archetype feats, the
 * abilities they grant, their class feats, and Tongue of Parlay.
 *
 * Every description is cut from the sourcebook (V1.4) by extract-book-block7.py
 * into book-text-block7.json; nothing is retyped. Each entry then says, in
 * italics, what Foundry does with it. Two lines are not the book's as printed,
 * both on Graham's rulings of 15 December 2026:
 *   - the Eaveswalker's ability is named Silent Ingress (Q2; printed "Ghost
 *     Entry", a name the book also gives a general feat), and Silent Breach's
 *     reference to it follows;
 *   - Never Break Character's results, printed out of order across a page
 *     break, are set in order (Q4, the audit's F3). The words are the book's.
 *
 * Audit and rulings: docs/blocks/BLOCK7_AUDIT.md. Core seams: TRG Prime
 * 3.721.54 (superseded feats, held at 0 HP).
 */
import fs from "node:fs";
import { feat, ability, conditional, classSkillEffect } from "./builders.mjs";
import { md } from "./markdown.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block7.json", import.meta.url), "utf8"));

/** The printed names Graham renamed (11 Dec: Shadow Ethereal, Silent Hunt; 15 Dec: Silent Ingress). */
export const RENAMES_B7 = Object.freeze({ "Ghost Entry (ability)": "Silent Ingress" });

/** Never Break Character's results, in order (Q4). Each line is the book's own words. */
export const NEVER_BREAK_ORDER = Object.freeze([
  "**Critical** Treat the triggering result as a Success.",
  "**Success** Treat the triggering result as a Partial instead of its original result.",
  "**Partial** The original result remains, but the creature cannot immediately determine your true identity solely from that mistake."
]);
const NEVER_BREAK_JUMBLE = Object.freeze([
  "**Success** Treat the triggering result as a Partial instead of its original **Partial** The original result remains, but the creature cannot **Critical** Treat the triggering result as a Success.",
  "result.",
  "immediately determine your true identity solely from that mistake."
]);

/** The book's trait words → the system's trait and archetype names. */
const TRAIT_WORDS = Object.freeze({
  "DREAMETHEREAL": ["Dream", "Ethereal"], "DREAMFOCUS": ["Dream", "Focus"],
  "KNIFE-FIGHTER": ["Knife Fighter"], "LAY-HEALER": ["Lay Healer"], "NIGHTMARE-WARDEN": ["Nightmare Warden"],
  "ENTITY-POSSESSED": ["Entity Possessed"], "LANGUAGE-MASTER": ["Language Master"]
});
const cap = (w) => w.split("-").map((p) => p[0] + p.slice(1).toLowerCase()).join("-");
export function traitsOfLine(line) {
  return String(line ?? "").split(/\s+/).filter(Boolean).flatMap((w) => TRAIT_WORDS[w] ?? [cap(w)]);
}

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const tick = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: false, when });
const auto = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: true, when });

/** An entry's book lines: the progression line taken off (it is the archetype's), renamed and re-ordered where ruled. */
export function bookLines(key) {
  const e = BOOK.entries[key];
  if (!e) throw new Error(`Block 7a: "${key}" is not in book-text-block7.json`);
  let lines = e.lines.filter((l) => !l.startsWith("**Progression Requirements**"));
  if (key === "Never Break Character") {
    const at = lines.indexOf(NEVER_BREAK_JUMBLE[0]);
    if (at < 0 || lines[at + 1] !== NEVER_BREAK_JUMBLE[1] || lines[at + 2] !== NEVER_BREAK_JUMBLE[2]) throw new Error("Block 7a: Never Break Character's printed results moved");
    lines = [...lines.slice(0, at), ...NEVER_BREAK_ORDER, ...lines.slice(at + 3)];
  }
  if (key === "Eaveswalker") lines = lines.map((l) => l.replace("the Ghost Entry ability", "the Silent Ingress ability"));
  if (key === "Silent Breach") lines = lines.map((l) => l.replace("your Ghost Entry Stealth check", "your Silent Ingress Stealth check").replace("that portion of Ghost Entry", "that portion of Silent Ingress"));
  return { ...e, lines };
}
const prereqOf = (lines) => (lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim().replace(/,$/, "");
const progressionOf = (keys) => {
  for (const k of keys) {
    const l = (BOOK.entries[k]?.lines ?? []).find((x) => x.startsWith("**Progression Requirements**"));
    if (l) return l.replace("**Progression Requirements**", "").trim();
  }
  return "";
};
const describe = (key, extra, tail = []) => {
  const e = bookLines(key);
  const head = e.traitsLine ? [`**${e.traitsLine}**`] : [];
  return `${md([...head, ...e.lines, ...tail].join("\n\n"))}\n${applied(extra)}`;
};

/**
 * The printed Progression Requirements, as the core's parser reads them. Two
 * lines are re-worded to the shape it knows, meaning unchanged: Pathfinder's
 * "chosen skill +10 ranks" is the class skill it grants ("Gained class skill",
 * as Inner Tempest's Inner Adept), and Mentalist's "Mental Focus skill 10
 * ranks" is "+10 ranks", as every other line says. The description keeps the
 * book's words.
 */
export const PROGRESSION_READING_B7 = Object.freeze({
  "chosen skill +10 ranks": "Gained class skill +10 ranks",
  "Mental Focus skill 10 ranks": "Mental Focus +10 ranks"
});
/** "Int 3+" is "Int +3", as the core's own Language Master prints it. */
export const PREREQUISITE_READING_B7 = Object.freeze({ "Int 3+": "Int +3" });

/* ------------------------------------------------------------------ */
/* The archetypes                                                        */
/* ------------------------------------------------------------------ */

/** Printed name → [Foundry name, granted abilities (book keys), extra lines, spec]. */
const ARCHETYPES = [
  ["Counterwatcher", ["Check The Tail", "Turn The Watch"], ["Granted: Check the Tail and Turn the Watch, as actions on your sheet with the book's five results."]],
  ["Dabbler", [], ["Applied automatically: you may take Dilettante (Adept/Expert) class feats.", "Asked when taken, and on its Use button: one cantrip from any tradition, cast with your Spellcraft bonus and changed on the Magic tab; and one skill, a class skill, asked again at each daily preparation."],
    { prerequisitesNote: "Non-Dilettante" }],
  ["Dreamwalker", ["Dreamwalk"], ["Granted: Dream Lore (specialist skill) and Dreamwalk."], { specialist: "Dream Lore" }],
  ["Eaveswalker", ["Ghost Entry (ability)"], ["Applied automatically: a Climb Speed of half your land Speed (Rooftop Runner: your full land Speed).", "Granted: Silent Ingress (Graham's name, 15 December 2026, for the ability printed \"Ghost Entry\")."]],
  ["Entity Possessed", ["Entity Control"], ["Granted: Prescience as an innate Ethereal spell with the Focus trait, and Entity Control.", "Applied automatically: +1 Conviction maximum and a point when taken.", "This archetype does not use an archetype feat pick (\"you may freely take another Archetype feat\"): the sheet counts one extra archetype pick while you own it."],
    { grantedSpells: "Prescience", flags: { convictionPool: 1, grantInnate: true } }],
  ["Falseface", ["Never Break Character"], ["Said on Establish Cover's card: it takes 10 minutes rather than 1 hour, and you may Disguise in the same 10 minutes (each resolved separately).", "Granted: Never Break Character."]],
  ["Knife Fighter", [], ["Applied automatically to Strikes with a weapon of the knife group: +1 class bonus to the attack and 2 precision damage on a hit.", "By hand: you count as armed while you carry a knife, and drawing a knife costs 0 AP (Graham's Q7: a note)."]],
  ["Language Master", ["Bridge Tongue"], ["This revision replaces the Core Rulebook's Language Master while Dreams & Shadows is active (Graham, 11 December 2026): the core's copy is hidden from the feat pickers. A copy a character already owns stays; the GM may swap it.", "Applied automatically: +2 class bonus to Linguistics.", "By hand: the two additional languages (add them on the sheet); Decipher Writing time halved (minimum 1 round), and the GM's unfamiliar-language penalty reduced by 2.", "Granted: Bridge Tongue."], { effects: [(id, n) => classSkillEffect(id, n, ["Linguistics"], 2)] }],
  ["Lay Healer", ["Sense Injury"], ["Granted: Transfer (specialist spell) and the Stabilise cantrip, and Sense Injury."], { grantedSpells: "Transfer, Stabilise" }],
  ["Mentalist", [], ["Applied automatically: you may take Mindweaver (Adept) class feats.", "Asked when taken, and on its Use button: Meditation, Mental Focus, Occultism or Power Manipulation as a class skill; and two cantrips from the ethereal spell list, cast with your Spellcraft bonus and changed on the Magic tab at your daily preparation."],
    { prerequisitesNote: "Non-Mindweaver" }],
  ["Misdirector", [], ["Granted: Combat Glide (the Vexblade's ability, Focus).", "Asked when taken, and on its Use button: Acrobatics or Deception as a class skill.", "Applied automatically: you may take Vexblade (Expert) class feats."], { grantedAbilities: "Combat Glide", prerequisitesNote: "Non-Vexblade" }],
  ["Nightmare Warden", ["Dream Vigil", "Dreamguard"], ["Granted: Dream Lore (specialist skill), Dream Vigil and Dreamguard.", "Its Progression Requirement is printed \"Stealth +10 ranks\" and built as printed (Graham, 15 December 2026)."], { specialist: "Dream Lore" }],
  ["Pathfinder", [], ["Asked when taken, and on its Use button: Culture, Linguistics, Perception, Survival or Thievery as a class skill.", "Granted: Expedition Expertise (the Explorer's ability) with that skill alone: a Failure against a DC no greater than your Level DC offers \"treat as a Partial\" on its card.", "Applied automatically: you may take Explorer (Expert/Martial) class feats."], { grantedAbilities: "Expedition Expertise", prerequisitesNote: "Non-Explorer" }],
  ["Seamwalker", ["Threshold Sense", "Pass The Seam"], ["Granted: Threshold Lore (specialist skill), Threshold Sense and Pass the Seam."], { specialist: "Threshold Lore" }],
  ["Shadebound", ["Shadow Projection"], ["Applied automatically: Darkvision; if you already have Darkvision, Perfect Darkvision.", "Granted: Shadow Projection."]],
  ["Shadow Ethereal", [], ["Named Shadow Ethereal (Graham, 11 December 2026; printed \"Shadow Initiate\").", "Granted: Shadow Bond (the Nightblade's ability): the +1 Spell Adder for Ethereal spells and the +1 circumstance to Spellcraft in Dim Light or Darkness, or with your shadow visible.", "Asked when taken, and on its Use button: Occultism or Stealth as a class skill.", "Applied automatically: you may take Nightblade (Adept/Expert) class feats."],
    { grantedAbilities: "Shadow Bond", prerequisitesNote: "Non-Nightblade" }],
  ["Sleuth", ["Casework"], ["Granted: Investigation Lore (specialist skill) and Casework."], { specialist: "Investigation Lore" }]
];

/** Archetype registrations (TRG Prime `registerArchetype`): the class and tiers each opens. */
export const ARCHETYPE_GRANTS_B7 = Object.freeze({
  "Dabbler": { classGrants: ["Dilettante"], tierGrants: ["Adept", "Expert"] },
  "Mentalist": { classGrants: ["Mindweaver"], tierGrants: ["Adept"] },
  "Misdirector": { classGrants: ["Vexblade"], tierGrants: ["Expert"] },
  "Pathfinder": { classGrants: ["Explorer"], tierGrants: ["Expert", "Martial"] },
  "Shadow Ethereal": { classGrants: ["Nightblade"], tierGrants: ["Adept", "Expert"] }
});
/** Every archetype this block adds, by its Foundry name (for `registerArchetype`). */
export const ARCHETYPE_NAMES_B7 = Object.freeze(ARCHETYPES.map(([printed, , , spec = {}]) => spec.name ?? printed));
/** "Non-X": the archetype cannot be taken by a member of X (`registerFeatEligibility`). */
export const NON_CLASS_B7 = Object.freeze({ Dabbler: "Dilettante", Mentalist: "Mindweaver", Misdirector: "Vexblade", Pathfinder: "Explorer", "Shadow Ethereal": "Nightblade" });
/** Class-skill choices (TRG Prime `registerClassSkillGrant`), by the feat's lowercased name. */
export const CLASS_SKILL_GRANTS_B7 = Object.freeze([
  { name: "mentalist", flag: "dsMentalistSkill", label: "Mentalist", options: ["meditation", "mentalFocus", "occultism", "powerManipulation"] },
  { name: "misdirector", flag: "dsMisdirectorSkill", label: "Misdirector", options: ["acrobatics", "deception"] },
  { name: "pathfinder", flag: "dsPathfinderSkill", label: "Pathfinder", options: ["culture", "linguistics", "perception", "survival", "thievery"] },
  { name: "shadow ethereal", flag: "dsShadowEtherealSkill", label: "Shadow Ethereal", options: ["occultism", "stealth"] }
]);

const tierTraits = (line) => traitsOfLine(line).filter((t) => ["Adept", "Expert", "Martial"].includes(t)).join(", ");

function archetypeFeat([printed, abilities, extra, spec = {}]) {
  const name = spec.name ?? printed;
  const e = bookLines(printed);
  const progression = progressionOf([printed, ...abilities]);
  const prerequisites = prereqOf(e.lines).split(/,\s*/).map((c) => PREREQUISITE_READING_B7[c] ?? c).join(", ");
  const doc = feat({
    name, category: "Archetype", traits: tierTraits(e.traitsLine), prerequisites,
    description: describe(printed, extra, progression ? [`**Progression Requirements** ${progression}`] : []),
    grantedAbilities: [...abilities.map((k) => RENAMES_B7[k] ?? k.replace(/\bThe\b/g, "the")), ...(spec.grantedAbilities ? [spec.grantedAbilities] : [])].join(", "),
    grantedSpells: spec.grantedSpells ?? "",
    flags: { ...(spec.flags ?? {}), ...(spec.specialist ? { grantedSpecialistSkills: spec.specialist } : {}) },
    effects: spec.effects ?? []
  });
  doc.system.progressionRequirements = PROGRESSION_READING_B7[progression] ?? progression;
  return doc;
}
export const ARCHETYPES_B7 = ARCHETYPES.map(archetypeFeat);

/* ------------------------------------------------------------------ */
/* The abilities the archetypes grant                                    */
/* ------------------------------------------------------------------ */

const ABILITIES = [
  ["Check The Tail", ["Use it from your sheet's actions (Perception or Sense Motive, Secret: the GM rolls), against the Stealth DC of a creature following or watching you; the card gives the book's result."], {}],
  ["Turn The Watch", ["Use it from your sheet's actions (Deception against the observer's Perception DC). A Success creates +2 circumstance to Stealth and Deception against that observer for 10 minutes; a Partial, +2 on your next such check."], {}],
  ["Dreamwalk", ["Use button: choose the touched, willing, sleeping creature. If it is in a Dreamscape you enter it by Projected Entry, Lucid; otherwise the GM is asked to open a Personal Dreamscape anchored to it (the Dreamscape panel), and you enter it when it opens. No Dream Authority is given. The connection's ending is the Dreamscape's own (the sleeper waking, Wake Yourself, interruption)."], {}],
  ["Ghost Entry (ability)", ["Offered after Pick a Lock or Disable Device while Hidden: a Stealth check against the highest Perception DC of the creatures you choose as able to notice you. A Success keeps you Hidden; on a Failure or Fumble you become Observed, and the card says what they notice.", "Climbing Sneak: when you Sneak while climbing or on an elevated structure, you may move with your Climb Speed (a note on the card)."], { name: "Silent Ingress" }],
  ["Entity Control", ["Offered when you would fall unconscious and gain Dying from a blow that does not kill you outright: temporary HP equal to your level × 5 (for 1 hour or until spent), and you do not gain Dying. For 1 minute (the \"Entity Control\" effect): Advantage on Will saves, and your Class Bonus added to DB and AB.", "Who acts: nobody's permissions change (Graham's Q6). The card tells the table the entity is in control; the player plays it as the GM directs. With Shared Reins, a Will save is offered at the start of each of your turns."], {}],
  ["Never Break Character", ["Offered as a reaction (Focus) when a Bluff, Deception or Disguise check you made to keep an established cover is a Failure or Fumble: a Deception check against the scrutinising creature's Perception or Sense Motive DC. A Critical turns the triggering result into a Success, a Success into a Partial; a Fumble adds a −2 circumstance one-shot to your next check to keep that cover."], { usesPerDay: "1" }],
  ["Bridge Tongue", ["Use it from your sheet's actions (Linguistics, the DC the GM sets). A Critical or Success creates the shared-language effect on you and the target (10 minutes or 1 minute); a Failure, −2 to further attempts on that creature for 10 minutes. A creature is affected at most once per 10 minutes."], {}],
  ["Sense Injury", ["Use button: choose a studied target within 60 feet. Its current HP and conditions are whispered to you (with Deep Diagnosis, the severities). Curses and the like are left to the GM."], {}],
  ["Dream Vigil", ["Use button (10 minutes): ward one touched, willing creature (Widened Vigil: up to your Class Bonus, minimum two) until your next daily preparation or a new Vigil.", "When a warded creature enters a Dreamscape within 60 feet (120 with Widened Vigil), you get a card with a Follow button: Mental Entry if you are asleep, Projected if awake, Lucid either way."], {}],
  ["Dreamguard", ["Offered as a reaction (Focus) when a creature under your Dream Vigil, in the same Dreamscape, would reach 0 Dream HP: it stays at 1 Dream HP, and you take mental damage equal to the Dreamscape's Level (to your Dream HP if you are there by Mental or Projected Entry)."], { usesPerDay: "1" }],
  ["Threshold Sense", ["Applied automatically: a whispered card names the direction of each active Boundary the GM has marked on the scene (Latent ones excepted) when you enter the scene or a Boundary changes. Its state and details need Find the Seam or Read the Seam."], {}],
  ["Pass The Seam", ["Use button (2 AP, Focus): adjacent to a Thin Boundary you have identified, you cross it as though it were Open, for you alone (the Boundary's own Teleport, or the GM moves your token). Into a Dreamscape, by Physical Entry. Refused at a Latent Boundary."], { usesPerDay: "1" }],
  ["Shadow Projection", ["Use button (2 AP, Focus): your Detached Shadow appears as a token at your feet, owned by you, with your vision and no HP. It is not a creature and is not added to combat. Move it up to your Speed now; afterwards a \"Move your shadow\" button spends 1 AP (Concentrate) a turn. Look through it by selecting its token.", "It returns (the token is removed) after 1 minute, when it is more than 60 feet away (120 with Long Shadow), or when you end it."], { usesPerDay: "1" }],
  ["Casework", ["Use button (10 minutes): name the Active Case. While it lasts, +2 circumstance tick-box rows on Search and other Perception checks, Sense Motive, Track, Recall Knowledge and Investigation Lore, to tick when the check could genuinely advance the case. One case at a time."], {}]
];

function abilityDoc([key, extra, spec]) {
  const name = spec.name ?? RENAMES_B7[key] ?? key.replace(/\bThe\b/g, "the");
  const e = bookLines(key);
  const doc = ability({ name, traits: traitsOfLine(e.traitsLine).join(", "), usesPerDay: spec.usesPerDay ?? "", description: describe(key, extra), flags: spec.flags ?? {} });
  doc.system.category = "Archetype";
  return doc;
}
export const ABILITIES_B7A = ABILITIES.map(abilityDoc);

/* ------------------------------------------------------------------ */
/* The class feats (7a) and Tongue of Parlay                             */
/* ------------------------------------------------------------------ */

const C = (key, extra, spec = {}) => ({ key, extra, spec });
const FEATS = [
  // Dream
  C("Borrowed Authority", ["Use button for the Anchor: while you are both in its Personal Dreamscape, the Anchor (1 AP) grants you Dream Authority there. It ends when the Anchor revokes it (the same button), either of you leaves, or the Dreamscape collapses."]),
  C("Dream Seal", ["Applied automatically: +2 circumstance to the warded creature's saves against effects that force an Intrusive Dreamscape, invade its dreams or trap its consciousness (tick-box rows on its sheet while warded).", "Where such an effect allows no save, the GM's Dreamscape panel offers you a Mental Focus check against its Level DC, with the book's results."]),
  C("Dream Shaper", ["Applied automatically: Shape the Dream's scale modifiers are Subtle +0, Practical +0, Major +3, Fundamental +8. Fundamental still needs Dream Authority."], { flags: { dsShapeScaleReduction: 2 } }),
  C("Dreamscape Cartographer", ["Use button (10 minutes) in a Dreamscape: records your map of it. While you hold it, +2 circumstance tick-box rows for retracing a route, recognising changed geography, locating a known Exit and navigating to a known Anchor or landmark there."]),
  C("Lucid Guide", ["Use button (1 AP): choose a willing creature in your Dreamscape that is not Lucid. It attempts Test the Dream at once for 0 AP with +2, even after a Fumble. Once per Dreamscape for each creature, until it stops being Lucid."]),
  C("Lucid Instinct", ["Applied automatically: when you first enter a Dreamscape and are not Lucid, Test the Dream is offered at once for 0 AP with +2. Once per entry."]),
  C("Oneiric Resolve", ["Applied automatically: +2 circumstance to Wake Yourself's Will save in a Binding Dreamscape and to saves against Nightmare Backlash; a tick-box +2 to saves against a Waking Consequence with the Dream or Mental trait."],
    { flags: { conditionals: [
      tick("Oneiric Resolve", "Saves against a Waking Consequence with the Dream or Mental trait", 2, { checkTypes: ["save"] })
    ] } }),
  C("Read The Anchor", ["Use button (1 minute): Dream Lore or Occultism against the Dreamscape DC. The result is whispered to the GM, who answers (the Dreamscape panel shows what is an Anchor)."]),
  C("Shared Passage", ["Dreamwalk asks whether one more touching, willing, sleeping creature comes with you; it enters by Projected Entry, without Lucidity or Authority, and leaves when your Dreamwalk ends."]),
  C("Stand Between", ["Offered as a reaction (Focus) when a creature under your Dream Vigil, in the same Dreamscape, takes Dream HP damage: prevent up to twice your level of it, taken as mental damage to your own Dream HP (not reducible). Dream Defeat follows normally."], { usesPerDay: "1" }),
  C("Widened Vigil", ["Applied automatically: Dream Vigil wards up to your Class Bonus creatures (minimum two) in one 10-minute preparation, and you are aware of any of them entering a Dreamscape within 120 feet. Only one Dreamscape may be followed at a time."]),
  // Seam
  C("Lead Through", ["Pass the Seam asks which adjacent, willing creatures cross with you: one no more than one size larger, or up to your Class Bonus at Planes 10 ranks. They use the same entry."]),
  C("Read The Seam", ["Use button (1 AP) on a Boundary your Threshold Sense found: its exact location, state (Latent, Thin, Open or Breached), stability and direction are whispered to you from the GM's marking. A Conditional Boundary's condition is named as existing, not described."]),
  C("Stitch The Seam", ["Use button (1 minute) adjacent to a marked Boundary: choose reinforce or loosen, then Threshold Lore against its DC. The Boundary's marked state moves one step for 1 hour (Critical) or 10 minutes (Success), or its stability changes for 1 minute (Partial); it reverts when the time is up. A Fumble is the GM's."]),
  C("Threshold Readiness", ["Applied automatically after you cross an Open or Breached Shadescape Boundary or enter a Dreamscape physically: +10 circumstance to Initiative for 1 minute (an effect), and +2 DB until your first turn if combat starts at once (a tick-box row)."]),
  // Shadow
  C("Long Shadow", ["Applied automatically: your Detached Shadow returns only beyond 120 feet, and its 1 AP move is up to twice your Speed."]),
  C("Shadow Hand", ["Said on the Detached Shadow's card: it may Interact with unattended objects of 1 Bulk or less, with your AP; never attack, Pick a Lock or Disable Device, touch an attended or magical item, or give line of effect."]),
  C("Walk The Shadow", ["Use button (2 AP, Focus): with your Detached Shadow within 60 feet, you teleport to a space next to it (you move your token; no movement reactions), and Shadow Projection ends."], { usesPerDay: "1" }),
  // Entity
  C("Manifested Aspect", ["Asked when taken: your manifestation (Eyes Beyond, Alien Flesh, Impossible Motion or Predatory Form). Use button (2 AP, Focus): it applies for 1 minute — Darkvision or Perfect Darkvision; resistance to the damage type you name; +10 feet land Speed; or a 1d6 Magical natural attack of the type you name. Take the feat again for another manifestation."], { usesPerDay: "1", repeatable: true }),
  C("Shared Reins", ["Offered at the start of each of your turns while Entity Control lasts: a Will save against your Level DC, with the book's results on the card."]),
  C("Whispered Counsel", ["Offered as a reaction (Focus) when your Recall Knowledge, Perception or Sense Motive check is a Failure: +2 circumstance, and the result is read again against the same DC."], { usesPerDay: "1" }),
  // Lay Healer
  C("Deep Diagnosis", ["Sense Injury also gives each condition's severity; its card offers \"Concentrate for 1 minute\" for the exact values."]),
  C("Draw Out Affliction", ["Use button (2 AP, Focus): choose a poison, disease, curse or Mental condition on a willing creature you touch, then Spellcraft against its Level DC. A Critical ends it; a Success moves it to you at its stage and remaining duration; a Partial gives the target +2 on its next save against it (one-shot); a Fumble exposes you too."], { usesPerDay: "1" }),
  C("Share The Burden", ["Offered as a reaction (Focus) when a willing creature within 30 feet takes damage, after its reductions: choose how much, up to your level, you take instead, of the same type and not reducible."], { usesPerDay: "1" }),
  // Sleuth
  C("Mind Palace", ["Use button (1 minute, Focus) while you have an Active Case: Investigation Lore against the DC the GM sets. The card tells the GM what to answer (two questions, one, a connection, nothing, or a misleading one)."], { usesPerDay: "1" }),
  C("Premonitory Instinct", ["Granted: Prescience as an innate Ethereal spell with the Focus trait. If you already have Prescience innate, a +1 circumstance row on its Spellcraft check instead."],
    { grantedSpells: "Prescience", flags: { grantInnate: true } }),
  C("Psychometric Reading", ["Use button (1 minute, Focus) on an unattended object you touch: Investigation Lore or Occultism against the DC the GM sets. The card tells the GM what the impression may reveal."], { usesPerDay: "1" }),
  // Falseface
  C("Fallback Identity", ["Asked at daily preparation: name your fallback identity. Use button (reaction, Focus) when a creature uncovers your cover: the card says what it learns and what it does not."], { usesPerDay: "1" }),
  C("Second Skin", ["Said on Disguise's card for an identity you established: it takes 1 minute.", "Applied: a +2 circumstance tick-box row on Deception to reproduce that identity's voice, mannerisms and habits."],
    { flags: { conditionals: [tick("Second Skin", "Deception to reproduce an identity you established with Establish Cover", 2, { checkTypes: ["skill"], subjects: ["deception"] })] } }),
  C("Supporting Papers", ["Said on Establish Cover's card: you create the identity's supporting documents at the same time."]),
  // Counterwatcher
  C("Feed The Tail", ["Said on Turn the Watch's card on a Success or Critical: name the false conclusion fed to the observer (the GM rules how it holds)."]),
  C("Rapid Appraisal", ["Check the Tail may be used for 3 AP (current observers only). On a Critical, +2 circumstance to Initiative against that observer for 10 minutes (a tick-box effect)."]),
  C("Reverse Surveillance", ["Use button after Check the Tail identifies an observer: +2 circumstance tick-box rows on Perception, Sense Motive and Stealth to follow or observe it unnoticed, and +2 on your first check at its destination. You end it when it notices you."]),
  // Eaveswalker
  C("Rooftop Runner", ["Applied automatically: your Climb Speed equals your land Speed. Ordinary urban climbing surfaces are not difficult terrain for you (a note: you move the token)."]),
  C("Silent Breach", ["Applied automatically: Pick a Lock and Disable Device cost 1 AP less (minimum 1) while you are Hidden.", "Silent Ingress's Success counts as its Critical for leaving no evidence."]),
  C("Vanishing Ascent", ["Use button (reaction): next to a climbable surface, move up to 5 feet with your Climb Speed (you move the token). Whether you stay Hidden is the GM's: the card says the rule."]),
  // Mindweaver / Nightblade
  C("Memory-Slip Touch", ["Use button (1 AP, Focus) on a creature in reach that you have not damaged in the last minute: if unwilling, an unarmed touch against its DB (no damage); then a Will save against your Spell DC. A Partial gives it −2 circumstance to Perception and Sense Motive to locate or remember you until the end of its next turn; a Failure or Fumble, the card says what it forgets."], { usesPerDay: "1" }),
  // General (Graham's Q1)
  C("Tongue of Parlay", ["Applied automatically: +2 tick-box rows to Diplomacy to Make an Impression or Request when you converse in the creature's native language or dialect. Environmental social penalties reduced by 2 while you interpret: by hand.", "Built with Block 7 for Delay Conflict (Graham's Q1); the book prints its prerequisite as \"Tongue of Parley\"."],
    { category: "General", flags: { conditionals: [tick("Tongue of Parlay", "Diplomacy to Make an Impression or Request, in the creature's native language or dialect", 2, { checkTypes: ["skill"], subjects: ["diplomacy"] })] } })
];

function classFeat({ key, extra, spec }) {
  const e = bookLines(key);
  const name = key.replace(/\bThe\b/g, "the").replace(/\bOf\b/g, "of");
  return feat({
    name, category: spec.category ?? "Class", traits: traitsOfLine(e.traitsLine).join(", "),
    prerequisites: prereqOf(e.lines), description: describe(key, extra), usesPerDay: spec.usesPerDay ?? "",
    repeatable: Boolean(spec.repeatable), grantedSpells: spec.grantedSpells ?? "", flags: spec.flags ?? {}
  });
}
export const FEATS_B7A = FEATS.map(classFeat);
/** Which of the book's entries Block 7a builds (the rest are 7b and 7c). */
export const KEYS_B7A = Object.freeze([...ARCHETYPES.map(([k]) => k), ...ABILITIES.map(([k]) => k), ...FEATS.map((f) => f.key)]);
