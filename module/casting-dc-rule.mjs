/**
 * A STANDING RULE ON THE CASTING DC (1.0.4; Graham, 29 December 2026: Ley Bond's
 * −1 lowers the DC on the box before the cast). TRG Prime 3.721.114 takes such a
 * rule as a part of the DC (`registerCastingDCRule`); an earlier core knows only
 * the spell-check gate, whose `castingOnly` row is the same amount turned round
 * on the roll. The rule is written once, as the gate, and read as either.
 */
const BRACKETED = /\s*\((?:High Magic )?casting DC[^)]*\)$/i;

/** A gate's casting-DC rows as parts of the DC. */
export const castingDCFromGate = (gate) => async (ctx) => ((await gate(ctx))?.modifiers ?? [])
  .filter((row) => row?.castingOnly === true)
  .map((row) => ({ label: String(row.label ?? "").replace(BRACKETED, ""), value: -Number(row.value) }));

/** Register it where this core can take it. */
export function registerStandingDC(api, key, gate, moduleId) {
  if (typeof api.registerCastingDCRule === "function") return api.registerCastingDCRule(key, castingDCFromGate(gate), moduleId);
  return api.registerSpellCheckGate?.(key, gate, moduleId);
}
