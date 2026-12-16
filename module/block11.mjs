/**
 * Dreams & Shadows — Block 11 (0.15.0): Chapter 9, Magical Items. Pure; no Foundry.
 *
 * The 18 runes are registered with the core (`registerRunes`) in its own shape,
 * with `declares` where the core already has the mechanism:
 *   - an Activate button that spends the frequency and either places the printed
 *     bonus for its time (Graham's Q2) or posts the effect to be done by hand (Q3);
 *   - a scoped offer.
 * The rest is answered by Dreams & Shadows' own seams (block11-workflow.mjs):
 *   - a strike's rider or secondary damage;
 *   - a critical's after-reaction;
 *   - a check's after-reaction (Bastion of the Waking Self, Graham's Q4; the Brooch);
 *   - the Dreamscape engine's own rolls.
 * The tables here are what those seams read.
 *
 * Frequencies use the core's world-time clock: 3.721.64 adds 1/hour (Graham's Q1).
 *
 * Audit and rulings: docs/blocks/BLOCK11_AUDIT.md.
 */

export const MODULE_ID = "trg-dreams-and-shadows";
export const B11_FLAG = "b11";

/* ------------------------------------------------------------------ */
/* Small helpers                                                         */
/* ------------------------------------------------------------------ */

const offered = (label, value, scope, when, type = "status") => ({ kind: "modifier", value, type, label, scope, auto: false, when });
const oneShot = (row) => ({ ...row, oneShot: true });

/* ------------------------------------------------------------------ */
/* The runes                                                             */
/* ------------------------------------------------------------------ */

/** "Inscribed onto a melee weapon": the core's weapon-usage shape. */
const MELEE = { melee: true, text: "a melee weapon" };

/**
 * The eighteen runes (Chapter 9). `activate` and `effect` are the book's words; `note` is what the sheet says.
 * A rune with an Activate button declares `action`; the clock is its printed frequency.
 */
export const RUNES_B11 = Object.freeze([
  /* Armour & shield runes */
  { key: "dsAnchorstitch", name: "Anchorstitch", on: ["armour"], level: 5, price: 1250, traits: "Dream, Invested, Warding",
    note: "+2 resistance is added on its own to the Will save to keep Projected Entry when your body is struck, while the rune is on the armour your body wears." },
  { key: "dsBastionOfTheWakingSelf", name: "Bastion of the Waking Self", on: ["armour"], level: 16, price: 80000, traits: "Dream, Invested, Mental, Warding",
    activate: "Contemplative (Reaction); Trigger the qualifying saving throw is resolved; Frequency 1/hour",
    note: "Offered when a Will save in a Dreamscape comes out Partial (not Wake Yourself or Nightmare Backlash): treat it as a Success, using your Reaction; 1/hour. May be used through Reflected Gear." },
  { key: "dsBorrowedOutline", name: "Borrowed Outline", on: ["armour"], level: 6, price: 2000, traits: "Illusion, Invested",
    activate: "Reaction; Trigger a creature within your melee reach misses you with a melee Strike; Frequency 1/minute",
    note: "Its Activate button (Reaction, 1/minute) posts the Step; move your token 5 feet by hand.",
    declares: { action: { label: "Borrowed Outline", verb: "Reaction", apCost: 0, frequency: "1/minute",
      describe: "Reaction: the melee Strike that missed you is answered — Step 5 feet to an unoccupied space you could normally reach (move the token). Real movement, not teleportation; it does not make you Hidden." } } },
  { key: "dsEchoDampening", name: "Echo Dampening", on: ["armour"], level: 8, price: 4200, traits: "Invested, Mental, Warding",
    activate: "Contemplative (1 AP); Frequency 1/hour",
    note: "Its Activate button (1 AP, 1/hour) runs for 1 minute: a Psychic Disturbance's circumstance penalty to your Mental and Concentrate actions is reduced by up to 2.",
    declares: { action: { label: "Echo Dampening", verb: "Contemplative", apCost: 1, frequency: "1/hour", durationSeconds: 60,
      describe: "For 1 minute you ignore up to 2 points of circumstance penalties to Mental and Concentrate actions imposed by a Psychic Disturbance (applied on the check). All other effects of the disturbance remain." } } },
  { key: "dsFallingFeather", name: "Falling Feather", on: ["armour"], level: 4, price: 750, traits: "Alteration, Invested",
    activate: "Reaction; Trigger you would take falling damage; Frequency 1/hour",
    note: "Its Activate button (Reaction, 1/hour) posts the reduction; the GM counts the fall 20 feet shorter.",
    declares: { action: { label: "Falling Feather", verb: "Reaction", apCost: 0, frequency: "1/hour",
      describe: "Reaction: reduce the distance used to calculate the fall's damage by 20 feet (minimum 0), after any ability that changes the effective distance fallen. No change to horizontal movement; no Fly Speed." } } },
  { key: "dsMirrorBreakWard", name: "Mirror-Break Ward", on: ["shield"], level: 10, price: 5600, traits: "Invested, Warding",
    activate: "Contemplative (1 AP); Frequency 1/minute",
    note: "Its Activate button (1 AP, 1/minute) offers +2 circumstance on a disbelief Will save or Sense Motive check until the end of the round.",
    declares: { action: { label: "Mirror-Break Ward", verb: "Contemplative", apCost: 1, frequency: "1/minute", durationSeconds: 6,
      describe: "While wielding the shield, make your disbelief Will save or Sense Motive check now: +2 circumstance (offered on the check). You must already have grounds to disbelieve; the rune does not reveal an illusion.",
      effect: { conditionals: [offered("Mirror-Break Ward", 2, "Your Will save or Sense Motive check to disbelieve an illusion (you must already have grounds)", { checkTypes: ["save", "skill"], subjects: ["will", "senseMotive"] }, "circumstance")] } } } },
  { key: "dsSeamfast", name: "Seamfast", on: ["armour"], level: 12, price: 16000, traits: "Invested, Translocation, Warding",
    note: "+3 resistance is offered on saving throws against Translocation effects that would forcibly teleport you or carry you across a planar boundary.",
    declares: { conditionals: [offered("Seamfast", 3, "A save against a Translocation effect that would forcibly teleport you or carry you across a planar boundary (voluntary travel is unaffected)", { checkTypes: ["save"], traits: ["translocation"] }, "resistance")] } },
  { key: "dsShadowMooring", name: "Shadow Mooring", on: ["armour"], level: 9, price: 6000, traits: "Invested, Shadow, Warding",
    activate: "Reaction; Trigger a Shadescape hazard or boundary effect would involuntarily move you; Frequency 1/minute",
    note: "Its Activate button (Reaction, 1/minute) posts the reduction; the movement is shortened by hand.",
    declares: { action: { label: "Shadow Mooring", verb: "Reaction", apCost: 0, frequency: "1/minute",
      describe: "Reaction: a Shadescape hazard or boundary effect moving you through intervening space moves you up to 10 feet less. Not teleportation, a change of plane or the ground collapsing." } } },
  { key: "dsSleepingSentinel", name: "Sleeping Sentinel", on: ["armour"], level: 3, price: 450, traits: "Dream, Invested, Warding",
    note: "+2 resistance is offered on saves against an effect entering your dreams without permission, while your body sleeps naturally in the armour.",
    declares: { conditionals: [offered("Sleeping Sentinel", 2, "A save against an effect attempting to enter your dreams without your permission, while your body is naturally asleep in this armour", { checkTypes: ["save"] }, "resistance")] } },

  /* Weapon runes (each "inscribed onto a melee weapon") */
  { key: "dsDreamseam", name: "Dreamseam", on: ["weapon"], level: 5, price: 900, traits: "Dream, Invested, Invocation", usage: MELEE,
    note: "While you are Lucid in a Dreamscape, your first hit each round on a Dream Echo is offered +1d6 mental (secondary; no separate Critical Injury)." },
  { key: "dsEchoSunder", name: "Echo-Sunder", on: ["weapon"], level: 10, price: 6000, traits: "Invested, Invocation, Mental", usage: MELEE,
    activate: "Contemplative (Reaction); Trigger you inflict a Critical Injury upon a creature with this weapon; Frequency 1/minute",
    note: "After a Critical Injury, offered (Reaction, 1/minute): if the creature sustains a Mental spell, its Will save against the rune's Level DC; on a Failure it cannot Sustain that spell until the end of its next turn." },
  { key: "dsFalseEdge", name: "False Edge", on: ["weapon"], level: 4, price: 600, traits: "Illusion, Invested", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger you successfully Feint against a creature; Frequency 1/minute",
    note: "After a successful Feint, offered (1/minute): your next Strike with this weapon against that creature before the end of your turn has +2 base damage, spent hit or miss." },
  { key: "dsFracturedTell", name: "Fractured Tell", on: ["weapon"], level: 9, price: 4300, traits: "Illusion, Invested", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger you successfully Strike a qualifying creature; Frequency 1/minute",
    note: "After a melee hit on a creature that disbelieved one of your illusions in the last minute, offered (1/minute): −2 circumstance on its next Sense Motive against your Feint before the end of your next turn." },
  { key: "dsHollowResonance", name: "Hollow Resonance", on: ["weapon"], level: 8, price: 3000, traits: "Invested, Invocation, Mental", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger you successfully Strike a creature with the weapon; Frequency 1/minute",
    note: "After a hit, offered (1/minute): 2d6 mental, basic Will against the rune's Level DC; no separate Critical Injury." },
  { key: "dsLucidGuard", name: "Lucid Guard", on: ["weapon"], level: 7, price: 2100, traits: "Dream, Invested, Warding", usage: { melee: true, text: "a melee weapon possessing Parry" },
    note: "While Lucid in a Dreamscape, after the weapon's Parry, +2 circumstance is offered on your next Will save against an effect from a creature in that Dreamscape before your next turn." },
  { key: "dsSeveringTheEcho", name: "Severing the Echo", on: ["weapon"], level: 17, price: 90000, traits: "Dream, Invested, Invocation", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger you successfully Strike a Dream Echo while Lucid; Frequency 1/minute",
    note: "After a hit on a Dream Echo while Lucid, offered (1/minute): its Will save against the rune's Level DC — Failure: +4d10 mental and no HP regained until your next turn; Fumble: no HP regained for 1 minute. May be used through Reflected Gear." },
  { key: "dsShadowReckoning", name: "Shadow Reckoning", on: ["weapon"], level: 13, price: 17000, traits: "Invested, Invocation, Shadow", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger before rolling a Strike against a creature casting a discernible shadow; Frequency 1/minute",
    note: "Before a Strike, offered (1/minute): it ignores 5 points of the target's armour DR, natural armour DR included, beside the weapon's own AR." },
  { key: "dsStillingNote", name: "Stilling Note", on: ["weapon"], level: 6, price: 1400, traits: "Invested, Warding", usage: MELEE,
    activate: "Contemplative (0 AP); Trigger you successfully Strike a creature with the weapon; Frequency 1/hour",
    note: "After a hit that deals damage, offered (1/hour): the creature's Fortitude save against the rune's Level DC; on a Failure it cannot use Auditory actions until the start of your next turn." }
]);

/** A rune's registration as `registerRunes` takes it (the note and declarations travel; the book text is on the item). */
export function runeRegistration(r) {
  return {
    key: r.key, name: r.name, on: [...r.on], level: r.level, price: r.price, traits: r.traits,
    activate: r.activate ?? "", note: r.note ?? "",
    ...(r.usage ? { usage: { ...r.usage } } : {}),
    declares: r.declares ? structuredClone(r.declares) : {}
  };
}

/* ------------------------------------------------------------------ */
/* Wondrous items, specific items and consumables: their uses             */
/* ------------------------------------------------------------------ */

/**
 * WHAT A USE BUTTON DOES (Graham's Q2 and Q3). Every entry is run by one
 * registered automation (`dsB11Use`), keyed by `key`:
 *   seconds + conditionals  a timed effect carrying the printed bonus as an offer (Q2)
 *   seconds alone           a timed effect that only marks the printed duration
 *   card                    the printed effect, posted (Q3: a step or adjustment made by hand)
 *   designate               the one targeted creature is recorded (Huntsman's Moon, Rook's Debt)
 *   shape                   Shape the Dream, Fundamental, on a Dream Law, without Authority (the Crown)
 */
export const USES_B11 = Object.freeze({
  /* Wondrous items */
  bellOfTheEmptyBed: { label: "Ring the Bell", activation: "Engage (1 AP)", frequency: "1/hour",
    card: "One willing creature within 30 feet whose body is asleep or maintaining Projected Entry hears the bell in its Dreamscape. If Lucid, it may at once attempt Wake Yourself using its Reaction (Binding and Trapped Mind still apply). A naturally sleeping creature not in a Dreamscape may simply wake. Nothing of the dream is revealed." },
  bottleOfTheLastEcho: { label: "Record a Thought Echo", activation: "Engage (1 minute)", frequency: "1/hour",
    card: "Held open for 1 minute where a Thought Echo is perceptible to you, the bottle stores up to 1 minute of its audible manifestation (a new recording replaces the old). Replaying it is Engage (1 AP). No private thoughts or inaudible phenomena; it supports an investigation but grants no bonus." },
  candlestandOfTheSecondWatch: { label: "Set the Watch", activation: "Engage (1 minute)", frequency: "1/day", seconds: 8 * 3600,
    conditionals: [offered("Candlestand of the Second Watch", 2, "Perception to notice approaching creatures while keeping watch within 15 feet of the lit stand, in a campsite prepared with Secure Campsite", { checkTypes: ["skill"], subjects: ["perception"] })],
    card: "Placed in a campsite you prepared with Secure Campsite, with an ordinary candle lit: for 8 hours a creature keeping watch within 15 feet gains +2 status to Perception to notice approaching creatures (offered on your sheet; the others are the GM's). Extinguishing or moving it ends the benefit." },
  cloakOfTheEmptyCorridor: { label: "Empty Corridor", activation: "Command (1 AP)", frequency: "1/hour", seconds: 600,
    card: "For 10 minutes, when you successfully Hide against a creature you may leave a motionless illusory silhouette in the space you left, for 1 round or until disbelieved (the item's Level DC). It occupies no space and gives no cover or flanking; one silhouette per activation. You must still Sneak normally." },
  crownOfTheUnwrittenLaw: { label: "Rewrite a Law", activation: "Contemplative (2 AP)", frequency: "1/day", shape: true, reflectedGear: true,
    card: "Shape the Dream: one Fundamental alteration that modifies an existing Dream Law, without Dream Authority (no Authority bonus unless you hold it; Authority may Resist Shaping). It lasts no more than 1 minute even on a Critical, and cannot create or destroy an Exit, sever an Anchor, grant Authority or alter another creature's statistics." },
  dreamkeepersThimble: { label: "Record the Dream", activation: "Engage (1 minute)", frequency: "1/day", seconds: 24 * 3600,
    conditionals: [oneShot(offered("Dreamkeeper's Thimble", 2, "One Interpret Dream check made from the page the thimble recorded, within 24 hours", { checkTypes: ["skill"], actions: ["dsInterpretDream"] }))],
    card: "On waking, 1 minute holding the thimble to a page while you speak your dream: the page records your own words. +2 status to one Interpret Dream check from that page within 24 hours (offered on the check, spent by it). No undisclosed memories; no objective truth." },
  inkstoneOfTheSharedAccount: { label: "Compare the Accounts", activation: "Engage (10 minutes)", frequency: "1/hour", seconds: 3600,
    conditionals: [oneShot(offered("Inkstone of the Shared Account", 2, "The next Recall Knowledge check to interpret the discrepancies the stone highlighted, within 1 hour", { checkTypes: ["skill"], actions: ["recallKnowledge"] }))],
    card: "Two or more willing creatures' accounts of one event, written in the stone's ink, compared for 10 minutes: contradictory passages about the same observable detail are highlighted. It does not judge which is true. +2 status to the next Recall Knowledge to interpret them within 1 hour (offered, spent by it)." },
  maskOfTheFamiliarStranger: { label: "Familiar Stranger", activation: "Command (1 AP)", frequency: "1/day", seconds: 3600,
    conditionals: [offered("Mask of the Familiar Stranger", 2, "Disguise to appear as a generic member of a population, not a specific person", { checkTypes: ["skill"], actions: ["disguise"] })],
    card: "For 1 hour your visible features soften: +2 status to Disguise to appear as a generic member of a population (offered on the check). It is an illusion: an observer with grounds may disbelieve against the item's Level DC and then sees the mask and your features. No change to ancestry, body shape, voice or credentials." },
  orreryOfTheFracturedWorlds: { label: "Observe Across the Boundary", activation: "Contemplative (1 minute)", frequency: "1/day", seconds: 600,
    conditionals: [oneShot(offered("Orrery of the Fractured Worlds", 4, "Find the Seam using the orrery's information, once during the 10 minutes", { checkTypes: ["skill", "specialist"], actions: ["dsFindTheSeam"] }))],
    card: "Placed within 30 feet of an identified Shadescape Boundary (Latent, Thin, Open or Breached): for 10 minutes you observe the counterpart location within 60 feet, with your own senses and normal light, concealment and cover. Once, Find the Seam with its information gains +4 status (offered, spent by it). No passage or line of effect; moving it ends the effect." },
  pendantOfTheReservedThought: { label: "Reserve a Thought", activation: "Contemplative (1 minute)", frequency: "1/day", seconds: 8 * 3600,
    conditionals: [offered("Pendant of the Reserved Thought", 3, "A Will save against an effect that would directly extract thoughts or memories about the subject you protected", { checkTypes: ["save"], subjects: ["will"] }, "resistance")],
    card: "Choose one subject you know (a person, conversation or journey). For 8 hours, +3 resistance to Will saves against effects that would directly extract thoughts or memories about it (offered on the save). Not general Mental effects, ordinary interrogation or effects with no save; one subject at a time." },
  ringOfTheQuietExit: { label: "Quiet Exit", activation: "Contemplative (Reaction)", frequency: "1/hour",
    card: "Reaction: your own teleportation lets you arrive in a chosen unoccupied space — arrive up to 10 feet from the destination instead, on the same plane, within the effect's range and targeting, in a space you can perceive from the original destination (place the token). Not past a barrier to teleportation, nor a compulsory destination." },
  ropeOfTheRememberedClimb: { label: "Remember the Route", activation: "Command (1 AP)", frequency: "1/hour", seconds: 3600,
    conditionals: [offered("Rope of the Remembered Climb", 2, "Climbing using the rope to retrace the route along which it was laid", { checkTypes: ["skill"], subjects: ["climbing"] })],
    card: "Securely attached to an ordinary anchor, the rope remembers its route: for 1 hour a creature climbing with it gains +2 status to Climbing to retrace that route (offered on your sheet; others are the GM's). It cannot attach itself, span a void, bear more than a rope, or work once its route is severed." },
  sandglassOfTheWakingHour: { label: "Turn the Glass", activation: "Engage (1 AP)", frequency: "1/day", seconds: 8 * 3600,
    card: "Turned before entering a Dreamscape, it measures actual waking-world time for up to 8 hours, and shows it through Reflected Gear regardless of Distorted Time, while you stay connected to your body through Mental or Projected Entry. No extra actions, rest, healing or recovery." },
  sealOfTheClosedArchive: { label: "Seal a Container", activation: "Engage (1 minute)", frequency: "1/day", seconds: 24 * 3600,
    card: "A magical mark on a closed non-living container no larger than Medium. For 24 hours, if it is opened the mark permanently changes colour; opened by magic, it also records the effect's broad tradition. No alarm; it prevents nothing and does not identify the opener. One sealed container at a time." },

  /* Specific items */
  coatOfTheUnwrittenName: { label: "Change Colour", activation: "Command (1 AP)", frequency: "1/hour",
    card: "The coat's visible colour and pattern change. Its size, protection and the rest of your clothing do not." },
  harnessOfTheLastLedge: { label: "Arrest the Fall", activation: "Reaction", frequency: "1/hour",
    card: "Reaction as you begin falling: with a solid handhold within reach, attempt the normal Core action and check to arrest the fall even without a secured rope. On a failure you fall normally." },
  mailOfTheSecondWitness: { label: "Second Witness", activation: "Contemplative (Reaction)", frequency: "1/minute",
    card: "Reaction: against this Strike you are not Flat-Footed for failing to perceive the attacker (that instance only). Any other source of Flat-Footed stands, and you do not learn where the attacker is." },
  shieldOfTheUnyieldingImage: { label: "Unyielding Image", activation: "Contemplative (Reaction)", frequency: "1/minute",
    card: "Reaction: the Flat-Footed from the Feint just made against you by a creature within your reach ends at the end of that creature's current turn (if it would end sooner, the sooner end stands). No other Flat-Footed is affected." },
  huntsmansMoon: { label: "Mark the Quarry", activation: "Contemplative (1 AP)", frequency: "1/hour", designate: "huntsmansMoon", seconds: 600,
    card: "The targeted creature, whose physical trail you tracked within the last hour: for 10 minutes your first hit each round on it with this weapon deals +2 base damage. It ends if the creature leaves your plane; it does not reveal it or grant Hunt Prey." },
  rooksDebt: { label: "Rook's Debt", activation: "Contemplative (0 AP)", frequency: "1/minute", designate: "rooksDebt", seconds: 12,
    conditionals: [oneShot(offered("Rook's Debt", 2, "Your first Perception check to locate the creature you struck with the thrown hook, if it moved, before the end of your next turn (you must be able to perceive it)", { checkTypes: ["skill"], subjects: ["perception"] }, "circumstance"))],
    card: "After a thrown hit with the hook: the targeted creature is designated until the beginning of your next turn. If it moves of its own accord, +2 circumstance to your first Perception check to locate it before the end of your next turn (offered, spent by it). It reveals nothing you could not perceive." },
  theGutterKing: { label: "Gutter Step", activation: "Contemplative (0 AP)", frequency: "1/minute",
    card: "After a successful Trip with the Gutterfang: Step 5 feet at once (move the token). No further attack." }
});

/* ------------------------------------------------------------------ */
/* The Dreamscape engine's readings                                      */
/* ------------------------------------------------------------------ */

/** Anchorstitch: "+2-resistance bonus to Will saves made to maintain Projected Entry when your physical body takes damage". */
export const ANCHORSTITCH = Object.freeze({ label: "Anchorstitch", value: 2, type: "resistance" });
/** Bracelet of the Waking Pulse: "reduce any mental damage it inflicts upon your waking body by 2d6 (minimum 0)", 1/day. */
export const BRACELET = Object.freeze({ name: "Bracelet of the Waking Pulse", key: "dsBraceletOfTheWakingPulse", formula: "2d6", frequency: "daily" });
/** Potion of the Second Breath: "the first time you suffer Nightmare Backlash during the next 8 hours, reduce its mental damage by 10". */
export const SECOND_BREATH = Object.freeze({ name: "Potion of the Second Breath", reduce: 10, seconds: 8 * 3600 });
/** Petal of the Waking Star: "reroll that save and use the better of the two results". */
export const PETAL = Object.freeze({ name: "Petal of the Waking Star" });
/** The Brooch: 1/hour. Bastion: 1/hour. Archivist's Last Word: 1/hour. */
export const BROOCH = Object.freeze({ name: "Brooch of the Unfinished Sentence", key: "dsBrooch", frequency: "1/hour" });
export const ARCHIVIST = Object.freeze({ name: "The Archivist's Last Word", key: "dsArchivist", frequency: "1/hour" });
export const ECHO_DAMPENING_IGNORES = 2;

/** Backlash damage after the reductions, never below 0. */
export function backlashAfter(amount, reductions = []) {
  let left = Math.max(0, Math.trunc(Number(amount) || 0));
  for (const r of reductions) left = Math.max(0, left - Math.max(0, Math.trunc(Number(r) || 0)));
  return left;
}

/** Bastion's reading of a save: a Will save, a Partial, in a Dreamscape, not Wake Yourself and not Nightmare Backlash. */
export function bastionApplies({ type, subject, degree, inDreamscape, label } = {}) {
  if (type !== "save" || String(subject) !== "will" || !inDreamscape) return false;
  if (String(degree) !== "partial") return false;
  return !/wake yourself|nightmare backlash/i.test(String(label ?? ""));
}

/** The Brooch's reading: a skill check, a Fumble or Blunder, the action Mental or Concentrate, Mental Static's penalty on it. */
export function broochApplies({ type, degree, traits, underMentalStatic } = {}) {
  if (type !== "skill" || !underMentalStatic) return false;
  if (!["fumble", "blunder"].includes(String(degree))) return false;
  return /(^|[\s,;])(concentrate|mental)($|[\s,;])/i.test(String(traits ?? ""));
}

/** The better of two degrees (Petal of the Waking Star), by the core's ladder. */
const LADDER = ["blunder", "fumble", "failure", "partial", "success", "critical", "heroic"];
export function betterDegree(a, b) {
  return LADDER.indexOf(String(b)) > LADDER.indexOf(String(a)) ? String(b) : String(a);
}

/** Is a frequency fresh for this round (a "first hit each round" rider)? */
export const freshThisRound = (mark, roundKey) => Boolean(roundKey) && mark !== roundKey;

/** Items whose printed text lets them work through Reflected Gear (Chapter 9, "Using these items"). */
export const REFLECTED_GEAR_ITEMS = Object.freeze(["Crown of the Unwritten Law", "Bead of the Returning Name", "Thread of the Last Door", "The Archivist's Last Word"]);
