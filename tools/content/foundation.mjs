/** Every pack the module builds, in build order. A block adds its packs here when it is built. */
import { PACKS_BLOCK1 } from "./block1.mjs";
import { PACKS_BLOCK2B } from "./block2b.mjs";
import { CLASSES_B3, CLASS_ABILITIES_B3 } from "./block3.mjs";
import { CLASSES_B4, CLASS_ABILITIES_B4 } from "./block4.mjs";
import { CLASSES_B5, ABILITIES_B5 } from "./block5.mjs";
import { SPELLS_B5 } from "./block5-spells.mjs";

/** `ds-abilities` holds the racial abilities (Block 1) and every class's abilities (Block 3 on). */
const CLASS_ABILITIES = [...CLASS_ABILITIES_B3, ...CLASS_ABILITIES_B4, ...ABILITIES_B5];
const withClassAbilities = (pack) => (pack.name === "ds-abilities" ? { ...pack, docs: [...pack.docs, ...CLASS_ABILITIES] } : pack);
export const PACKS = [
  ...PACKS_BLOCK1.map(withClassAbilities),
  ...PACKS_BLOCK2B,
  { name: "ds-classes", extends: "classes", docs: [...CLASSES_B3, ...CLASSES_B4, ...CLASSES_B5] },
  // BLOCK 5 (0.6.0): Chapter 8's specialist spells and the Grimoire's Warp Space.
  { name: "ds-spells", extends: "spells", docs: SPELLS_B5 }
];
