/**
 * Dreams & Shadows — Block 6 (0.7.0): data the module registers for the racial
 * feats. Checked against tools/content/block6.mjs by tools/verify-block6.mjs.
 */

/** "Use X instead of Y" (Chapter 5): the core's skill substitutions, keyed by feat. Specialist skills by their slug. */
export const SKILL_SUBSTITUTIONS_B6 = Object.freeze({
  "Curio's Tale": [{ action: "recallKnowledge", skill: "specialist:curioLore" }],
  "Shadow Compass": [{ action: "dsFindTheSeam", skill: "specialist:shadowLore" }],
  "Stone Remembers": [{ action: "dsFindTheSeam", skill: "specialist:stoneLore" }],
  "Weave Tremor": [{ action: "dsFindTheSeam", skill: "powerManipulation" }],
  "Void Sense": [{ action: "dsFindTheSeam", skill: "powerManipulation" }]
});
