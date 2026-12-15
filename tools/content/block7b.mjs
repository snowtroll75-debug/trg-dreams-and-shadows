/**
 * Dreams & Shadows — Block 7b (0.9.0): Chapter 5's Assassin, Rogue, Knife
 * Fighter, Mastermind and Ranger class feats.
 *
 * Every description is cut from the sourcebook (V1.4) by extract-book-block7.py
 * into book-text-block7.json; nothing is retyped. Each entry then says, in
 * italics, what Foundry does with it. One name is not the book's as printed:
 * Silent Hunt (Graham, 11 December 2026; printed "Silent Pursuit").
 *
 * Audit and rulings: docs/blocks/BLOCK7_AUDIT.md, with Graham's four of 15
 * December 2026 for 7b. Core seams: TRG Prime 3.721.57 (strike riders,
 * affliction modifiers, Sense Weakness against your attacks only, Swift
 * Pursuit's declared reach).
 */
import { feat, conditional } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { bookLines, traitsOfLine } from "./block7a.mjs";
import { RAPID_ASSESSMENT, SILENT_HUNT_REACH } from "../../module/block7b.mjs";

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
const prereqOf = (lines) => (lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim().replace(/,$/, "");
const describe = (key, extra) => {
  const e = bookLines(key);
  const head = e.traitsLine ? [`**${e.traitsLine}**`] : [];
  return `${md([...head, ...e.lines].join("\n\n"))}\n${applied(extra)}`;
};
/** The Foundry name: "The" and "Of" lower-cased as 7a's are, and the book's curly apostrophe made straight. */
export const nameOfB7b = (key) => key.replace(/\bThe\b/g, "the").replace(/\bOf\b/g, "of").replace(/\bWith\b/g, "with").replace(/\bFor\b/g, "for").replace(/’/g, "'");

const C = (key, extra, spec = {}) => ({ key, extra, spec });
const FEATS = [
  // Assassin and Rogue
  C("Armour Gap", ["Applied automatically: once per round, a Strike that deals Sneak Attack or hits your Death Mark ignores DR equal to your Class Bonus (never below 0; DR only). The card says how much."]),
  C("Blood Signature", ["Offered when you score a critical hit against your Death Mark: an effect on the target for 1 minute or until it is reduced to 0 HP. Your Strikes against it add +1 precision damage per 3 Stealth ranks; the first time it moves more than 10 feet on its turn it takes 1d6 persistent Bleeding; your allies' Strikes against it add +1 to damage.", "Only one at a time: a new signature, or a new Death Mark, makes the old one fade."]),
  C("Crippling Mark", ["Applied automatically: when you deal Sneak Attack damage to your Death Mark, it rolls Fortitude against your Stealth DC. A Failure gives Slowed 1 until the end of its next turn; a Fumble also makes it Flat-Footed against you until the end of your next turn."]),
  C("Exploit The Moment", ["Offered as a reaction when a creature within your melee reach (10 feet with a reach weapon) becomes Flat-Footed through another creature's action: choose an Agile or Finesse weapon you are wielding, and Strike at your current multiple attack penalty. Sneak Attack applies as normal."]),
  C("Killer’s Patience", ["Offered at the end of your turn while you are Hidden or Undetected: designate a creature you did not Strike this turn. Your first Strike against it before the end of your next turn that deals Sneak Attack or strikes your Death Mark has Advantage and +2d6 precision; hit or miss, the designation is spent. One at a time."]),
  C("Marked For Poison", ["Applied automatically: when your Death Mark Fails or Fumbles its first save against a poison you gave it (applied, a coated weapon, or a strike's exposure), the poison's starting stage is raised by 1, to its highest stage at most. The card says so."]),
  C("Measured Stalker", ["Counted at the end of each of your turns: while you are Undetected and did not attack your Death Mark, a full round observed. After 2, your first attack against your Death Mark the next round has Advantage and one more precision die; the card says you remain Hidden if it misses (the core never reveals you; the GM keeps your detection state)."]),
  C("One With The Kill", ["Offered (Focus) when you score a critical hit against your Death Mark, before the injury is rolled: it rolls Fortitude against your Stealth DC, one step better if it is not Flat-Footed to you. Success raises the critical one severity, Partial two; Failure two and reduces it to 0 HP, bypassing resistances (Dying follows); a Fumble or a Blunder reads the injury at 100 (Graham, 15 December 2026: both are the table's 100 row, the Blunder said to be unmodified). It is then immune for 1 hour."], { usesPerDay: "1" }),
  C("Perfect Killing Angle", ["Asked before the attack roll when you Strike while Hidden or Undetected and the Strike deals Sneak Attack or targets your Death Mark (once a turn: Flourish): +2 base damage, one more precision die, and the Deadly trait (Deadly 2, 5–12 Minor, 13–21 Serious, 22+ Deadly, if the Strike already has Deadly from the weapon or the Death Mark: Graham, 15 December 2026)."]),
  C("Predatory Opening", ["Applied automatically: once per round, when a Strike that deals Sneak Attack or hits your Death Mark lands, the creature is Flat-Footed against you until the end of your current turn."]),
  C("Ruthless Precision", ["Applied automatically: on a critical from a Strike that deals Sneak Attack or targets your Death Mark, the injury card offers raising the result by 5, beside (and stacking with) Killer's Edge's buttons. Never lower."]),
  C("Silent Finish", ["Offered when you reduce your Death Mark to 0 HP: a free Stealth check to Hide against the highest Perception DC of the creatures that could see you (conscious, not Blinded and in sight are ticked; you confirm the list), one step higher if you are invisible or in Shadowy Darkness or less (asked). A Success makes you Hidden."]),
  C("Toxin Marked", ["Applied automatically: creatures take −2 to saves against poisons you deliver, and a poison on a weapon or with injury delivery deals +1 damage per die at each stage."]),
  C("Unseen Execution", ["Said on its card when a Strike that dealt Sneak Attack or struck your Death Mark defeats the target while you were Hidden or Undetected: other creatures do not detect you because of the Strike. The core never reveals you on attacking, so nothing is changed; the GM keeps your detection state (Graham, 15 December 2026)."]),
  // Knife Fighter
  C("Bleeding Precision", ["Applied automatically: once per turn, when a knife Strike hits a Flat-Footed creature, it gains Bleeding equal to your Class Bonus (minimum 1). A creature immune to precision damage takes none of Knife Fighter's precision, so none of this: remove it by hand."]),
  C("Inside The Guard", ["By hand: the core gives no penalty to a knife attack for being Grabbed, so there is nothing to remove.", "Applied: a +1 circumstance tick-box row on knife attacks against a creature using a larger melee weapon than you."],
    { flags: { conditionals: [conditional({ kind: "modifier", value: 1, type: "circumstance", label: "Inside the Guard", scope: "Knife attacks against a creature using a larger melee weapon than you", auto: false, when: { checkTypes: ["attack"], attackGroups: ["knife"] } })] } }),
  C("Knife Parry", ["Offered as a reaction when a creature makes a melee attack against you while you wield a knife: +2 circumstance to DB against that attack."]),
  // Mastermind
  C("Chained Analysis", ["Offered once per round after a Success or Critical with Sense Weakness: a free Sense Weakness at −2 against another visible creature of the same creature type within 30 feet, counted as 1 AP of observation."]),
  C("Countermeasure", ["Asked after a successful Sense Weakness: name the ability your Recall Knowledge revealed. A +2 circumstance tick-box on your saves against that creature, for as long as the Sense Weakness lasts; the +2 to DB against that one ability is the GM's to add, which the card says (the core's per-attack DB cannot tell a creature's attacks apart)."]),
  C("Direct The Kill", ["Use button (1 AP): a creature Flat-Footed against your attacks through your Sense Weakness becomes Flat-Footed against the attacks of every ally within 30 feet until the start of your next turn. The GM removes it from an ally who cannot hear or see you."]),
  C("Exploit Opening", ["Applied automatically: once per turn, your first hit on a creature Flat-Footed to you through Sense Weakness deals +1d6 precision (2d6 at BAB +12)."]),
  C("Perfect Read", ["Applied automatically: a Success with Sense Weakness lasts until the end of your next turn. On a Critical, a card reminds you to ask the GM for one of the target's lowest save, one resistance, one weakness or one immunity."],
    { flags: { senseWeaknessSuccessUntil: "turnEnd" } }),
  C("Predictive Defence", ["Offered as a reaction when a creature under your Sense Weakness attacks you, or an ally within 10 feet you can see: +2 dodge to DB against that attack. If it misses, the attacker is Flat-Footed against your attacks until the end of your next turn."]),
  C("Rapid Assessment", ["Applied automatically: Sense Weakness's observation gives +2 for 1 AP and +4 for 2 AP."], { flags: { senseWeaknessObservation: { ...RAPID_ASSESSMENT } } }),
  C("Shared Weakness", ["Use button (1 AP): a creature Flat-Footed against your attacks through your Sense Weakness becomes Flat-Footed against one ally within 30 feet who can hear or see you, until the start of your next turn."]),
  // Ranger
  C("Silent Hunt", ["Named Silent Hunt (Graham, 11 December 2026; printed \"Silent Pursuit\").", "Applied automatically: Swift Pursuit lets you Stride half your Speed from 8th level and your full Speed from 13th, and its card says the movement does not make you Observed by your prey while you stay where you could remain Hidden."],
    { flags: { swiftPursuitReach: { ...SILENT_HUNT_REACH } } }),
  C("Stalker’s Ambush", ["Applied automatically: while Stalker Hunter is your Hunter's Method, the first Strike each round against your hunted prey made while you are Hidden or Undetected gains Keen and +2 base damage. Only the first Strike against the prey each round can benefit."])
];

function classFeat({ key, extra, spec }) {
  const e = bookLines(key);
  return feat({
    name: nameOfB7b(key), category: "Class", traits: traitsOfLine(e.traitsLine).join(", "),
    prerequisites: prereqOf(e.lines), description: describe(key, extra), usesPerDay: spec.usesPerDay ?? "",
    flags: spec.flags ?? {}
  });
}
export const FEATS_B7B = FEATS.map(classFeat);
/** Which of the book's entries Block 7b builds. */
export const KEYS_B7B = Object.freeze(FEATS.map((f) => f.key));
