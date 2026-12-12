/** Every pack the module builds, in build order. A block adds its packs here when it is built. */
import { PACKS_BLOCK1 } from "./block1.mjs";
import { PACKS_BLOCK2B } from "./block2b.mjs";
export const PACKS = [...PACKS_BLOCK1, ...PACKS_BLOCK2B];
