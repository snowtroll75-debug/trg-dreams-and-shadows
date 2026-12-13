/**
 * Starting wealth (Appendix – Starting Wealth), supplied by Graham on
 * 13 December 2026 for the sourcebook, not yet in book V1.4. The text is
 * kept verbatim in docs/supplied/starting-wealth-2026-12-13.md, and the
 * verify harnesses read the tables from there.
 */
export const CLASS_WEALTH = Object.freeze({ Dilettante: 1, Explorer: 2, Mindweaver: 1, Nightblade: 2, Vexblade: 2 });
export const BACKGROUND_WEALTH = Object.freeze({
  Cartographer: 1, "Cipher Courier": 1, "Dream Scribe": 1, Dreamscarred: 0, "Expedition Quartermaster": 2,
  "Information Broker": 2, Infiltrator: 1, Locksmith: 1, "Threshold Surveyor": 1
});
export const wealthOf = (table, name) => {
  if (!Object.hasOwn(table, name)) throw new Error(`No starting wealth supplied for "${name}"`);
  return String(table[name]);
};
