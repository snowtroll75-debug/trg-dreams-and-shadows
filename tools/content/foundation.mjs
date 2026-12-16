/** Every pack the module builds, in build order. A block adds its packs here when it is built. */
import { PACKS_BLOCK1 } from "./block1.mjs";
import { PACKS_BLOCK2B } from "./block2b.mjs";
import { CLASSES_B3, CLASS_ABILITIES_B3 } from "./block3.mjs";
import { CLASSES_B4, CLASS_ABILITIES_B4 } from "./block4.mjs";
import { CLASSES_B5, ABILITIES_B5 } from "./block5.mjs";
import { SPELLS_B5 } from "./block5-spells.mjs";
import { SPELLS_B9A } from "./block9a.mjs";
import { SPELLS_B9B } from "./block9b.mjs";
import { FEATS_B6, NATURAL_ATTACKS_B6 } from "./block6.mjs";
import { ARCHETYPES_B7, ABILITIES_B7A, FEATS_B7A } from "./block7a.mjs";
import { FEATS_B7B } from "./block7b.mjs";
import { FEATS_B7C } from "./block7c.mjs";
import { FEATS_B8 } from "./block8.mjs";
import { WEAPONS_B10, ARMOUR_B10, GEAR_B10, POISONS_B10 } from "./block10.mjs";
import { RUNE_ITEMS_B11, SPECIFIC_ITEMS_B11, WONDROUS_B11, CONSUMABLES_B11 } from "./block11.mjs";

/** `ds-abilities` holds the racial abilities (Block 1) and every class's abilities (Block 3 on). */
const CLASS_ABILITIES = [...CLASS_ABILITIES_B3, ...CLASS_ABILITIES_B4, ...ABILITIES_B5, ...ABILITIES_B7A];
const withClassAbilities = (pack) => (pack.name === "ds-abilities" ? { ...pack, docs: [...pack.docs, ...CLASS_ABILITIES] } : pack);
/** BLOCK 6 (0.7.0): Chapter 5's racial feats join the feats pack; their two natural attacks join the companions pack. */
/** BLOCK 7a (0.8.0): the archetypes, their class feats and Tongue of Parlay join the feats pack; the abilities they grant, ds-abilities. */
/** BLOCK 7b (0.9.0): the Assassin, Rogue, Knife Fighter, Mastermind and Ranger class feats join the feats pack. */
/** BLOCK 10 (0.14.0): Chapter 6's gear joins ds-gear beside Block 1's Charted Route. */
const withBlock10 = (pack) => (pack.name === "ds-gear" ? { ...pack, docs: [...pack.docs, ...GEAR_B10] } : pack);
const withBlock6 = (pack) => (pack.name === "ds-feats" ? { ...pack, docs: [...pack.docs, ...FEATS_B6, ...ARCHETYPES_B7, ...FEATS_B7A, ...FEATS_B7B, ...FEATS_B7C, ...FEATS_B8] }
  : pack.name === "ds-companions" ? { ...pack, docs: [...pack.docs, ...NATURAL_ATTACKS_B6] } : pack);
export const PACKS = [
  ...PACKS_BLOCK1.map(withClassAbilities).map(withBlock6).map(withBlock10),
  ...PACKS_BLOCK2B,
  { name: "ds-classes", extends: "classes", docs: [...CLASSES_B3, ...CLASSES_B4, ...CLASSES_B5] },
  // BLOCK 5 (0.6.0): Chapter 8's specialist spells and the Grimoire's Warp Space.
  { name: "ds-spells", extends: "spells", docs: [...SPELLS_B5, ...SPELLS_B9A, ...SPELLS_B9B] },
  // BLOCK 10 (0.14.0): Chapter 6's weapons, armour and poisons.
  { name: "ds-weapons", extends: "weapons", docs: WEAPONS_B10 },
  { name: "ds-armour", extends: "armour", docs: ARMOUR_B10 },
  { name: "ds-alchemical", extends: "alchemical", docs: POISONS_B10 },
  // BLOCK 11 (0.15.0): Chapter 9's magical items.
  { name: "ds-runes", extends: "runes", docs: RUNE_ITEMS_B11 },
  { name: "ds-specific-items", extends: "specific-items", docs: SPECIFIC_ITEMS_B11 },
  { name: "ds-wondrous", extends: "wondrous", docs: WONDROUS_B11 },
  { name: "ds-consumables", extends: "consumables", docs: CONSUMABLES_B11 }
];
