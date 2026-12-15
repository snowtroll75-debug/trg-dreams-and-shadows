/**
 * Dreams & Shadows — Block 7c (0.10.0): Chapter 5's Vexblade, Dilettante,
 * Loremaster, Adventurer and Language Master class feats; and Venom in the
 * Shadow and False Trail, Block 7a's feats that 7a did not build.
 *
 * Every description is cut from the sourcebook (V1.4) by extract-book-block7.py
 * into book-text-block7.json; nothing is retyped. Each entry then says, in
 * italics, what Foundry does with it. One name differs from the book's as
 * printed: Delay Conflict's prerequisite "Tongue of Parley" is the feat built
 * in 7a as "Tongue of Parlay" (Graham, 15 December 2026, Q1).
 *
 * Audit and rulings: docs/blocks/BLOCK7_AUDIT.md (§7; §9 for 7c). Core seams:
 * TRG Prime 3.721.58 (movement reactions denied, a lent feat, extra rest, a
 * poison dose held).
 */
import { feat, conditional } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { bookLines, traitsOfLine } from "./block7a.mjs";
import { nameOfB7b } from "./block7b.mjs";

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const prereqOf = (lines) => (lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim().replace(/,$/, "");
const describe = (key, extra) => {
  const e = bookLines(key);
  const head = e.traitsLine ? [`**${e.traitsLine}**`] : [];
  // The book's indented choices (Legend Marked's "> **Heroic Surge**") are set as indented lines, not a stray ">".
  const lines = e.lines.map((l) => l.replace(/^> /, "&emsp;"));
  return `${md([...head, ...lines].join("\n\n"))}\n${applied(extra)}`;
};
const tick = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: false, when });
const auto = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: true, when });
const advantage = (label, scope, when, isAuto = false) => conditional({ kind: "advantage", label, scope, auto: isAuto, when });

/** The printed prerequisite "Tongue of Parley" is the feat named Tongue of Parlay (Q1). */
export const PREREQUISITE_READING_B7C = Object.freeze({ "Tongue of Parley": "Tongue of Parlay" });

/** The Foundry name: 7b's rule, and "In" lower-cased too (Venom in the Shadow). */
export const nameOfB7c = (key) => nameOfB7b(key).replace(/\bIn\b/g, "in");

const C = (key, extra, spec = {}) => ({ key, extra, spec });
const FEATS = [
  // Vexblade
  C("Baited Guard", ["Said on the card when your Feint is a Critical: name the ally. The core's Feint already leaves the target Flat-Footed to every attacker until the end of your next turn (its plain condition), so the ally's first Strike sees it; nothing more is applied."]),
  C("Confusing Defence", ["Applied automatically: when the Feint from False Opening is a Success, the creature takes −2 circumstance to its attacks against you until the end of its next turn; −3 on a Critical."]),
  C("Decoy Line", ["Use button (1 AP): target one creature within 30 feet that can see you; Deception against the higher of its Level DC and Sense Motive DC.", "Critical: it cannot use reactions triggered by your movement until the beginning of your next turn (its Attack of Opportunity is not offered against your moves). Success: the first such reaction it takes is lost without effect (offered; taking it spends the reaction and does nothing). Partial: +2 circumstance to DB against it until the beginning of your next turn (the core cannot tell its reactions from its other attacks, so the row is against that creature). Fumble: −2 circumstance to DB against it until the beginning of your next turn."]),
  C("Distant Feint", ["By hand: the core does not measure Feint's range, so a Feint at 30 feet needs nothing more. The Flat-Footed it lays is the core's plain condition, against every attacker; the book's \"your thrown weapon Strikes rather than your melee Strikes\" is the GM's to hold you to."]),
  C("False Retreat", ["Applied automatically: Combat Glide's Step is up to 10 feet (end it farther from the creature you struck). A +2 circumstance tick-box on your next Hide before the end of your turn, for when the Step ends in cover, concealment, Dim Light, Darkness, smoke or a crowd."],
    { flags: { conditionals: [tick("False Retreat", "Your next Hide this turn, after a Combat Glide Step into cover, concealment, Dim Light, Darkness, smoke or a crowd", 2, { checkTypes: ["skill"], actions: ["hide"] })] } }),
  C("Master Of Misdirection", ["Offered once per round after your Feint's Success or Critical: \"Step 5 feet (0 AP), no reactions\". The Step triggers no reactions at all. After False Opening's Feint, the creature's attack has already resolved."]),
  C("Slip-Blade Riposte", ["Offered as a reaction when a creature within your melee reach misses you with a melee Strike while you wield a Light melee weapon (read as a weapon with the Agile trait: the core has no Light category). Strike it with that weapon; on a hit you may Step 5 feet as part of the reaction."]),
  C("Unseen Angle", ["Offered on the card when Step of the Shadow's Hide succeeds: name the creature. Your first Veiled Strike against it before the end of your next turn has a +2 circumstance tick-box, and it cannot use reactions triggered by your movement until then."]),
  C("Vexing Throw", ["Applied automatically: Veiled Strike's 0 AP Feint is offered after a thrown Strike within its first range increment (the target must see you), as well as after a melee Strike within your reach. Veiled Strike's damage already applies to any Strike on a Flat-Footed creature."]),
  C("Vein-Reading Strike", ["Use button (reaction) when a creature you can clearly perceive begins its turn: choose it and the action you predict. The prediction is whispered to the GM only. The GM's card has \"The prediction came true\": your first successful weapon Strike against it before the end of your next turn deals +1d6 precision (2d6 at 10th level, 3d6 at 18th), and the card reminds the GM that its d20 checks against you in that action are at Disadvantage."]),
  // Dilettante
  C("Borrowed Knack", ["Asked at each daily preparation: one General feat whose prerequisites you meet, added until the next preparation (the previous one is removed). It costs no feat pick and counts for nothing else: no prerequisite, archetype, class ability or other option sees it."]),
  C("Cantrip Collector", ["Use button: choose two cantrips of two different traditions. They are added as Dilettante cantrips (Charisma). Use it again on gaining a level to exchange one."]),
  C("Eclectic Cadence", ["Applied automatically: when you cast a Dilettante spell its tradition is noted; the next spell you cast before the end of your next turn of a different tradition has its Casting DC lowered by 1 (+1 on the casting check), and its tradition is then noted. Cantrips count."]),
  C("Flexible Repertoire", ["Offered at each daily preparation: exchange one Dilettante spell for another you can cast. Eclectic Magic's limits are checked by the core's repertoire (four from one tradition at most)."]),
  C("Practised Amateur", ["Applied automatically: +2 class bonus on checks with a Current Obsession skill (Sudden Obsession's included). Class bonuses from different sources stack (Graham, 14 December 2026)."]),
  C("Specialist Curiosity", ["Use button: choose a specialist spell, its PP no more than your Caster Level and not High Magic; it is opened to you and added to your repertoire. Every casting of it has its Casting DC raised by 2 (−2 on the casting check). A second spell from BSB +9."]),
  C("Sudden Obsession", ["Use button (1 AP, 1 Conviction): choose a skill. For 10 minutes it is a Current Obsession (no Jack of All Trades −1; Practised Amateur's +2). At your maximum, choose one to suppress until it ends. Each skill once per daily preparation."]),
  C("Flick-Trap Improviser", ["Use button (3 AP): choose Crafting or Thievery and the configuration (Graham's Q11). A hidden peril token is placed in your space (move it to the adjacent space if you mean that): its Trap DC is your skill's DC, Search finds it and Thievery disables it against that DC. The GM presses its Trigger when a creature crosses it: Tripwire and Snap-Snare roll the Reflex save and apply Prone or Immobilised. At most Class Bonus traps: a new one beyond that disables the oldest."]),
  // Loremaster
  C("Annotated Memory", ["Offered on the card after a Success or Critical on Recall Knowledge or Research: \"Record the subject\" (name it). Until your next daily preparation, a +2 circumstance tick-box row with that subject's name on your Recall Knowledge and Research. Use button: brief an ally for 1 minute on one recorded subject; the ally gets the same row, for one check, until its next preparation."]),
  C("Applied Scholarship", ["Offered on the card after a Success or Critical on Recall Knowledge: choose yourself or an ally within 30 feet. A +1 circumstance tick-box (+2 on a Critical) on its next skill check that applies the information, before the end of its next turn; the GM rules whether it applies."]),
  C("Cross-Disciplinary Recall", ["By hand: Recall Knowledge and Research are rolled from the skill you choose; a −2 tick-box row marks the use of another Loremaster field in which you have 4 ranks (Difficulty +2). The connection is the GM's."],
    { flags: { conditionals: [tick("Cross-Disciplinary Recall", "Recall Knowledge or Research with another Loremaster field (Difficulty +2)", -2, { checkTypes: ["skill"], actions: ["recallKnowledge", "research"] }, "untyped")] } }),
  C("Encyclopaedic Mastery", ["Applied: an Advantage tick-box on Recall Knowledge, for when you spend 2 AP on it with Arcana, Culture, Linguistics, Nature, Occultism, Planes, Religion or a Lore specialist skill. Applied automatically: a Fumble on Recall Knowledge is a Failure (never a Blunder)."],
    { flags: { conditionals: [advantage("Encyclopaedic Mastery", "Recall Knowledge for 2 AP or more with a Loremaster skill or a Lore", { checkTypes: ["skill", "specialist"], actions: ["recallKnowledge"] })] } }),
  C("Hidden Connections", ["Said on the card after a Critical on Recall Knowledge or Research: ask the GM one more question connected to the subject."]),
  C("Living Library", ["Use button: add your three Lore specialist skills. Asked at each daily preparation: one of your Lore skills, with Advantage on Recall Knowledge and Research until the next."]),
  C("Researcher’s Method", ["Said on Research's card: the time is halved (at least 10 minutes). Applied automatically: a Fumble on Research is a Failure, for when you have a credible source (the GM rules otherwise)."]),
  C("Scholar’s Rebuttal", ["Offered as a reaction when a creature you have Recalled Knowledge about (a Success on its card, with it targeted) attacks you or an ally within 30 feet, or forces a save: Recall Knowledge against its Level DC with the skill you used. +4 (Critical) or +2 (Success) circumstance to that DB or that save."]),
  // Adventurer
  C("Call Of The Road", ["Applied automatically: +2 circumstance to Sense Direction and Subsist; and when you rest with the party, every creature in the rest gains one more hour of rest benefit for every three full hours (the rest card says so)."],
    { flags: {
      conditionals: [auto("Call of the Road", "Sense Direction and Subsist", 2, { checkTypes: ["skill"], actions: ["senseDirection", "subsist"] })],
      restExtraHours: { per: 3, extra: 1, label: "Call of the Road" }
    } }),
  C("Echoes Of The Forgotten", ["Use button (10 minutes): choose Culture, Arcana or Religion; the GM sets the DC. A Success lists the four results for the GM, with a random button; the ward makes an effect of +1 to saves on you and your allies for 1 hour. A Critical adds a hidden truth. A second use within 24 hours asks a Hard Exhaustion check. Once per site: the card reminds you."]),
  C("Legend Marked", ["The Legend-Marked condition is this feat: the NPC reactions and the weekly contact are the GM's. Use button (once a day, when you would be reduced to 0 HP or fail a major social check in a dramatic scene: the GM's call): Invoke your Legend: Heroic Surge (regain half your maximum HP and stand up) or Reputation Precedes You (a card: that failed Diplomacy, Deception or Intimidation check becomes a Success)."],
    { usesPerDay: "1" }),
  C("Story For Every Scar", ["By hand: the core's Aid already lets you aid with the skill of your choice, so Perform and Diplomacy are always open to you."]),
  C("Story For Every Battle", ["Applied automatically: on Aid Offensive and Aid Defensive, your Perform or Diplomacy (the better) replaces your attack bonus when it is higher; the check names it."]),
  C("Treasure Nose", ["Applied automatically: Evaluate is offered from Culture. Use button (once a day): ask the GM whether an object or area within 30 feet is valuable (whispered)."],
    { usesPerDay: "1" }),
  C("Trick Of The Trade", ["Applied: an Advantage tick-box on Aid Another, for when the lead's check is Deception or Thievery."],
    { flags: { conditionals: [advantage("Trick of the Trade", "Aid Another when the lead's check is Deception or Thievery", { actions: ["aidAnother"] })] } }),
  // Language Master
  C("Battlefield Cant", ["Use button (1 AP): choose an ally who can see and hear you (every ally within 30 feet who can hear you, with Chorus Cant) and a command. Advance: a 5-foot Step at once, at no AP. Strike True: +1 circumstance to its next attack, before the end of its next turn. Hold Fast: +1 DB against the next attack targeting it, before the end of its next turn."]),
  C("Chorus Cant", ["Applied automatically: Battlefield Cant reaches every ally within 30 feet."]),
  C("Cipherwright", ["Said on Create Forgery's card: its time is halved, and casual scrutiny takes −2 (the observer's check is the GM's to adjust). Coded speech: observers need Discern Secret Message against your Linguistics DC; briefed allies have Advantage (by hand)."]),
  C("Counter Cant", ["Use button (reaction) when a creature within 30 feet uses an Auditory or Linguistic ability you can hear: name its DC (its skill DC, or its Spell DC −2 for a verbal composition). Linguistics against it; the card says what the GM applies: Critical, negate it for one target; Success, −2 to its DC or attack, or +2 to the primary target's save."]),
  C("Delay Conflict", ["Offered when Initiative is rolled: a Linguistics check against the DC the GM sets. Success: hostility is delayed 1 round for those who can converse with you, and you may make one Social skill check (the GM runs the delay). Critical: you or an ally makes that check, at Advantage if you. Prerequisite: Tongue of Parlay (printed \"Tongue of Parley\")."]),
  C("Polyglot’s Ear", ["Use button (1 minute): Linguistics against the DC the GM sets for the language; the card gives the result."]),
  C("Silent Signs", ["Use button: a card naming the briefed ally; observers' Perception and Sense Motive against your Linguistics DC are the GM's. The ally who follows the command gets a +2 circumstance tick-box on its next appropriate check."]),
  // Block 7a's, not built there
  C("Venom In The Shadow", ["Use button (1 AP): choose an injury poison you carry; one dose is fed into your Shadow Bond (one at a time; a new one replaces it). The next time a weapon Strike deals Shadow Attack damage, it is delivered exactly as a coated weapon delivers it. It fades at your next daily preparation."]),
  C("False Trail", ["Granted: Lay False Trail, a Survival action on your sheet with the book's results for the tracker. The Aid that raises your Tracking DC by +2 (+4 on a Critical) is the GM's."])
];

function classFeat({ key, extra, spec }) {
  const e = bookLines(key);
  let prerequisites = prereqOf(e.lines);
  for (const [from, to] of Object.entries(PREREQUISITE_READING_B7C)) prerequisites = prerequisites.replace(from, to);
  return feat({
    name: nameOfB7c(key), category: "Class", traits: traitsOfLine(e.traitsLine).join(", "),
    prerequisites, description: describe(key, extra), usesPerDay: spec.usesPerDay ?? "",
    flags: spec.flags ?? {}
  });
}
export const FEATS_B7C = FEATS.map(classFeat);
/** Which of the book's entries Block 7c builds. Lay False Trail is an action, built in the workflow. */
export const KEYS_B7C = Object.freeze([...FEATS.map((f) => f.key), "Lay False Trail"]);

