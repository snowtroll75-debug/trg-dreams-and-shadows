/**
 * Dreams & Shadows — Block 1's skill actions, in the shape TRG Prime's own
 * SKILL_ACTIONS holds, registered through `api.registerSkillActions`:
 * Chapter 4's nine, and the three that Chapter 2 and Chapter 5 grant
 * (Jury-Rig, Dead Drop). Mimicry is a Bluff (Deception) check in the book's own words, so it is a tick box on the core's Bluff, not an action of its own.
 *
 * BOOK TEXT IS THE BOOK'S. Descriptions, requirements and result rows come
 * from block1-text.mjs, cut from the V1.4 text by
 * tools/content/extract-book-block1.py and built by
 * tools/content/build-block1-text.mjs; verify-block1 holds every row
 * against a fresh extraction.
 *
 * Chapter 4: "All of the actions in this chapter require the character to
 * be trained in the skill (minimum of 1 rank)" — `proficiency: "trained"` on each.
 *
 * Result rows the book does not print follow Graham's standing rule (7
 * December 2026): a missing Heroic reads the Critical, a Blunder the Fumble
 * (the core's own fallback when the row is left empty).
 *
 * Keys carry a `ds` prefix so they can never meet a core or another
 * module's action of the same name.
 */
import { BOOK_B1 } from "./block1-text.mjs";

const DEGREES = Object.freeze(["critical", "success", "partial", "failure", "fumble"]);

/** The book's five rows, heroic and blunder left to the core's fallback. */
export function bookOutcomes(key) {
  const printed = BOOK_B1.actions[key]?.outcomes ?? {};
  const out = { heroic: "", blunder: "" };
  for (const d of DEGREES) out[d] = String(printed[d] ?? "");
  return out;
}

const text = (key) => [...(BOOK_B1.actions[key]?.text ?? []), ...(BOOK_B1.actions[key]?.after ?? [])].join("\n\n");
const meta = (key, label) => {
  const line = (BOOK_B1.actions[key]?.meta ?? []).find((m) => m.replace(/\*/g, "").startsWith(label));
  return line ? line.replace(/\*\*[^*]+\*\*\s*/, "").trim() : "";
};
const traitsOf = (key) => String(BOOK_B1.actions[key]?.traits ?? "").split(/\s+/).filter(Boolean)
  .map((t) => t[0] + t.slice(1).toLowerCase()).join(", ");

const rung = (key, label, modifier, apCost) => ({ key, label, modifier, apCost });

/** Surveillance: "Increasing the observation time to 1 hour reduces the difficulty by one step" (−2 to the DC, +2 to the check). */
export const SURVEILLANCE_LADDER = Object.freeze({
  options: [rung("tenMinutes", "10 minutes", 0, "10 minutes"), rung("hour", "1 hour (one step easier)", 2, "1 hour")],
  defaultKey: "tenMinutes",
  hint: "How long do you watch? An hour makes the check one step easier, applied as +2."
});

/** Plant Object: "If the intended location is particularly difficult to access … increase the DC by 5." */
export const PLANT_LADDER = Object.freeze({
  options: [rung("open", "An accessible place", 0, "1"), rung("closed", "A closed pouch or guarded pocket (DC +5)", -5, "1")],
  defaultKey: "open",
  hint: "Where are you placing it? A closed pouch or a closely guarded pocket raises the DC by 5, applied as −5."
});

/** Plant Object's automatic failure, as the book prints it (Block 8, Q1). */
export const PLANT_GUARDED_CITE = "Dreams & Shadows, Plant Object: as with Pick Pocket, attempting this against a creature actively fighting or specifically guarding itself automatically fails unless another ability states otherwise.";

/** Secure Campsite: "Before making your check, choose Shelter or Security." The choice, carried to the result. */
export const CAMPSITE_LADDER = Object.freeze({
  options: [rung("shelter", "Shelter", 0, "10 minutes"), rung("security", "Security", 0, "10 minutes")],
  defaultKey: "shelter",
  rowLabel: "Benefit chosen",
  title: "Secure Campsite — Shelter or Security",
  hint: "Choose before you roll: Shelter (weather and exposure) or Security (noticing what approaches)."
});

/**
 * "1 AP" as the book prints it is "1" to the core: its AP parser reads a bare number, and "2 AP" was charged
 * nothing (found in the Block 8 live test, 16 Dec 2026: Mingle, Plant Object, Turn the Watch, Bridge Tongue).
 * Times ("10 minutes") are left as they are.
 */
export const apCostOf = (printed) => {
  const m = /^\s*(\d+)\s*AP\s*$/i.exec(String(printed ?? ""));
  return m ? m[1] : printed;
};

const base = (key, o) => ({
  key,
  checkType: "skill",
  outcomesApplied: true,
  // "Trained" is the core's `proficiency: "trained"` gate; its `minRank` gate starts at 2 ranks, so `minRank: 1`
  // gated nothing (found in the Block 4 live test, 13 Dec 2026).
  proficiency: "trained",
  traits: traitsOf(key),
  apCost: apCostOf(meta(key, "Action")),
  requirements: ["Trained: at least 1 rank (Chapter 4).", meta(key, "Requirement")].filter(Boolean).join(" "),
  description: text(key),
  outcomes: bookOutcomes(key),
  ...o
});

export const ACTIONS = Object.freeze([
  base("establishCover", { key: "dsEstablishCover", name: "Establish Cover", skills: ["deception"], against: "none" }),
  base("mingle", { key: "dsMingle", name: "Mingle", skills: ["deception"], against: "skillDC:perception" }),
  base("interpretDream", { key: "dsInterpretDream", name: "Interpret Dream", skills: ["occultism"], against: "none", specialistSkills: true }),
  // Block 2b (Graham's Q5): the DC is the nearest marked Boundary's or Exit's, when one is marked.
  base("findTheSeam", { key: "dsFindTheSeam", name: "Find the Seam", skills: ["occultism"], against: "none", specialistSkills: true,
    resolveDC: async (ctx) => (await import("./shadows-workflow.mjs")).seamDC(ctx) }),
  base("surveillance", { key: "dsSurveillance", name: "Surveillance", skills: ["perception"], against: "none", timeLadder: SURVEILLANCE_LADDER }),
  base("shadowTarget", { key: "dsShadowTarget", name: "Shadow Target", skills: ["stealth"], against: "skillDC:perception" }),
  base("secureCampsite", { key: "dsSecureCampsite", name: "Secure Campsite", skills: ["survival"], against: "none", timeLadder: CAMPSITE_LADDER }),
  base("chartRoute", { key: "dsChartRoute", name: "Chart Route", skills: ["survival"], against: "none" }),
  // "As with Pick Pocket, attempting this against a creature actively fighting or specifically guarding itself
  // automatically fails unless another ability states otherwise": the core's rule (3.721.59), on Graham's Q1 of
  // Block 8. Under Their Nose is the other ability (guardedAttemptRaise on the feat).
  base("plantObject", { key: "dsPlantObject", name: "Plant Object", skills: ["thievery"], against: "skillDC:perception", timeLadder: PLANT_LADDER,
    guardedAutoFail: true, guardedAutoFailCite: PLANT_GUARDED_CITE })
]);

/** The two granted actions: their rows are the book's own (the racial ability's or the feat's). */
export const GRANTED_ACTIONS = Object.freeze([
  {
    key: "dsJuryRig", name: "Jury-Rig", skills: ["crafting"], traits: "Concentrate", apCost: "2", checkType: "skill",
    against: "none", minRank: 0, requiresFeat: "Jury-Rig", outcomesApplied: true,
    requirements: BOOK_B1.juryRig.requirements,
    description: BOOK_B1.juryRig.description,
    outcomes: { heroic: "", blunder: "", ...BOOK_B1.juryRig.outcomes }
  },
  {
    key: "dsDeadDrop", name: "Dead Drop", skills: ["stealth", "thievery"], traits: "Secret", apCost: "10 minutes", checkType: "skill",
    against: "none", minRank: 0, requiresFeat: "Dead Drop", outcomesApplied: true,
    requirements: BOOK_B1.deadDrop.requirements,
    description: BOOK_B1.deadDrop.description,
    outcomes: { heroic: "", blunder: "", ...BOOK_B1.deadDrop.outcomes }
  }
]);

export const ACTION_KEYS = Object.freeze([...ACTIONS, ...GRANTED_ACTIONS].map((a) => a.key));
