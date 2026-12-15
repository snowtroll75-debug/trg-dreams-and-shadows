/**
 * Dreams & Shadows — Block 8 (0.11.0): the 16 general feats of Chapter 5 not
 * built earlier (nine were built in Block 1 as background feats, Tongue of
 * Parlay in Block 7a).
 *
 * Every description is cut from the sourcebook (V1.4) by extract-book-block8.py
 * into book-text-block8.json; nothing is retyped. Each entry then says, in
 * italics, what Foundry does with it.
 *
 * Audit and rulings: docs/blocks/BLOCK8_AUDIT.md. Core seams: TRG Prime
 * 3.721.59 (coating a weapon for less; Plant Object's automatic failure and
 * the ability that changes it).
 */
import fs from "node:fs";
import { feat, conditional } from "./builders.mjs";
import { md } from "./markdown.mjs";
import { traitsOfLine } from "./block7a.mjs";

const BOOK = JSON.parse(fs.readFileSync(new URL("./book-text-block8.json", import.meta.url), "utf8"));

export function bookLinesB8(key) {
  const e = BOOK.entries[key];
  if (!e) throw new Error(`Block 8: "${key}" is not in book-text-block8.json`);
  return e;
}
export const BOOK_ORDER_B8 = Object.freeze([...BOOK.order]);

const applied = (lines) => md(lines.map((l) => `*${l}*`).join("\n\n"));
/** The printed prerequisite; a curly apostrophe is read as the feat's own name spells it (Universal Speaker's "Polyglot’s Ear"). */
const prereqOf = (lines) => (lines.find((l) => l.startsWith("**Prerequisites**")) ?? "").replace("**Prerequisites**", "").trim().replace(/,$/, "").replace(/’/g, "'");
const describe = (key, extra) => {
  const e = bookLinesB8(key);
  const head = e.traitsLine ? [`**${e.traitsLine}**`] : [];
  return `${md([...head, ...e.lines].join("\n\n"))}\n${applied(extra)}`;
};
const tick = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: false, when });
const auto = (label, scope, value, when, type = "circumstance") => conditional({ kind: "modifier", value, type, label, scope, auto: true, when });

const C = (key, extra, spec = {}) => ({ key, extra, spec });
const FEATS = [
  C("Ambush Position", ["Offered when Initiative is rolled while you are Hidden: target the creatures you are Hidden from and press the card's button. Until the end of your first turn, your first Strike against each of them has +2 circumstance to the attack roll (applied), and +2 base damage if it has not yet acted in this combat (applied)."]),
  C("Break Contact", ["Use button (reaction, when a creature you are Hidden from moves so that you would lose your cover or concealment): Step up to 5 feet. If the new space keeps suitable cover or concealment you remain Hidden with no Hide check; if none was available, the reaction has no effect (your call, and the GM's)."]),
  C("Crowd Ghost", ["Applied automatically: Mingle costs 1 AP. On a Success, a +2 circumstance pending bonus to your next Hide, Sneak or Shadow Target against the observer, before you leave the crowd. A Critical uses Mingle's own benefits only."]),
  C("Eyes Behind You", ["Applied automatically: +2 to your Perception DC against Shadow Target. When a creature's Shadow Target against you is a Partial, you are told (privately) that you are being followed, not by whom."],
    { flags: { defenceDC: [{ dc: "skillDC:perception", value: 2, type: "untyped", label: "Eyes Behind You", scope: "against Shadow Target", when: { actions: ["dsShadowTarget"] } }] } }),
  C("Ghost Entry", ["Use button, while Hidden: open or close an unlocked door, window or hatch. Stealth against the Perception DC of each creature within 60 feet that could notice (the GM rules out those that could not); the card says whether you remain Hidden and from whom."]),
  C("Measured Dose", ["Offered at each daily preparation: choose one Injury or Contact poison you carry. One dose becomes two measured doses (a separate item), each 2 Levels lower (minimum 1) for its saving throw. Their stages, incubation and duration are unchanged; they have no resale value. Spoilage is the GM's."]),
  C("Persuasive Linguist", ["Applied automatically: Make an Impression and Request may be rolled with Linguistics instead of Diplomacy. The target must understand the language you use (the GM rules)."]),
  C("Poisoner's Hand", ["Applied automatically: coating a weapon with an Injury poison costs 1 AP less (to a minimum of 1 AP); the coat card says so. Drawing the poison from an accessible pouch or bandolier is part of the same action. Other poisons cost what they always did."],
    { flags: { poisonCoatAPDown: { by: 1, label: "Poisoner's Hand" } } }),
  C("Quiet Camp", ["Said on Secure Campsite's card whenever the campsite gains Security: tracking the camp by mundane signs is one step harder (the GM's). Use button (10 minutes, when breaking camp): the campsite's signs are covered as Cover Tracks, without travelling at half Speed."]),
  C("Refined Toxin", ["Offered at each daily preparation: choose one poison you personally prepared (you confirm it). Until your next daily preparation that dose is 1 Level higher for its saving throw, never above your character Level; its stages are unchanged. It returns to its Level at the next preparation."]),
  C("Silent Hands", ["Offered on the card after a successful Thievery action while you are Hidden: a Hide (Stealth) check against the Perception DC of each creature within 60 feet that could notice. A Success keeps you Hidden; a Failure or Fumble leaves you Observed. (After Pick Lock and Disable a Device, Silent Ingress's own check does this if you have it.)"]),
  C("Specialist Forgery", ["Applied automatically: +2 class bonus to Create Forgery. Said on its card: with a genuine example from the same issuer, the forgery normally takes 1 hour (the GM may rule longer)."],
    { flags: { conditionals: [auto("Specialist Forgery", "Create Forgery", 2, { checkTypes: ["skill"], actions: ["createForgery"] }, "class")] } }),
  C("Tail the Mark", ["Applied: two +2 circumstance tick-boxes, for covertly following a creature during exploration: Stealth to avoid its notice, and Perception to keep track of it when it tries to lose you. No bonus while you pursue it openly."],
    { flags: { conditionals: [
      tick("Tail the Mark", "Stealth to avoid the notice of a creature you are covertly following", 2, { checkTypes: ["skill"], subjects: ["stealth"] }),
      tick("Tail the Mark", "Perception to keep track of a creature you are covertly following that tries to lose you", 2, { checkTypes: ["skill"], subjects: ["perception"] })
    ] } }),
  C("Under Their Nose", ["Applied automatically: Plant Object against a creature in combat or on guard does not fail automatically; it is rolled with the DC raised by 5. The GM may still rule a placement impossible."],
    { flags: { guardedAttemptRaise: { actions: ["dsPlantObject"], dc: 5, label: "Under Their Nose" } } }),
  C("Universal Speaker", ["Use button (once a day, 10 minutes): target up to five allies you can see. You and they understand and are understood by any creature with a language within 60 feet (by hand), and gain +2 to saves against effects with the Linguistic or Word trait (applied)."],
    { usesPerDay: "1" }),
  C("Unmoving Shadow", ["Applied automatically: at the end of your turn, if you are Hidden and made no Strike, no move and no Attack or Movement action that turn, your Stealth DC is +2 against attempts to locate you (an effect on you). It ends when you move, attack or stop being Hidden."])
];

function generalFeat({ key, extra, spec }) {
  const e = bookLinesB8(key);
  return feat({
    name: key, category: "General", traits: traitsOfLine(e.traitsLine).join(", "),
    prerequisites: prereqOf(e.lines), description: describe(key, extra), usesPerDay: spec.usesPerDay ?? "",
    flags: spec.flags ?? {}
  });
}
export const FEATS_B8 = FEATS.map(generalFeat);
export const KEYS_B8 = Object.freeze(FEATS.map((f) => f.key));
