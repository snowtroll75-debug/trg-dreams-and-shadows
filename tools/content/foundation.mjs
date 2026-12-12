/** Every pack the module builds, in build order. A block adds its packs here when it is built. */
import { PACKS_BLOCK1 } from "./block1.mjs";
import { PACKS_BLOCK2B } from "./block2b.mjs";
import { PACKS_BLOCK3, CLASS_ABILITIES_B3 } from "./block3.mjs";

/** `ds-abilities` holds the racial abilities (Block 1) and every class's abilities (Block 3 on). */
const withClassAbilities = (pack) => (pack.name === "ds-abilities" ? { ...pack, docs: [...pack.docs, ...CLASS_ABILITIES_B3] } : pack);
export const PACKS = [...PACKS_BLOCK1.map(withClassAbilities), ...PACKS_BLOCK2B, ...PACKS_BLOCK3];
