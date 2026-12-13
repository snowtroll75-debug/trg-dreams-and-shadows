/**
 * Dreams & Shadows — Block 4, the decisions: the Nightblade's Silent Caster
 * and the Dilettante's Current Obsession and General bonus feats. Pure: no
 * Foundry. The Foundry side is block4-workflow.mjs.
 *
 * WHAT THE CORE DOES BY DECLARATION (TRG Prime 3.721.49), with no code here:
 *   Eclectic Magic (classMagic on the class), Jack of All Trades
 *   (classSkillBonusAdjust, untrainedActions "*"), Versatility
 *   (convictionPool), Shadow Bond (spellAdder, two conditionals), Shadow
 *   Attack (precisionDice) and Silent Caster's effect on a verbal gate
 *   (mindComponent).
 */

const words = (v) => String(v ?? "").split(/[,;/]/).map((t) => t.trim().toLowerCase()).filter(Boolean);

/**
 * Silent Caster (Graham's Q7): offered for an Ethereal spell that has a
 * verbal component, cast by the Nightblade (not from an item, not innately),
 * while it can take Concentrate and Mental actions.
 */
export function silentCasterOffered({ hasSilentCaster = false, spellTradition = "", verbal = false, itemCast = false, innate = false, fixated = false, raging = false } = {}) {
  if (!hasSilentCaster || !verbal || itemCast || innate || fixated || raging) return false;
  return words(spellTradition).includes("ethereal");
}
export const SILENT_CASTER_LABEL = "Silent Caster: Mind component in place of verbal";
export const SILENT_CASTER_HINT = "A purely mental act: the spell is cast without speech.";
export const SILENT_CASTER_LINE = "<strong>Silent Caster:</strong> cast with a Mind component in place of its verbal component, without speech.";

/** Current Obsession: "one skill"; "At 10th level, you may maintain two". */
export const obsessionPicks = (level) => (Number(level) >= 10 ? 2 : 1);

/**
 * The skills a Current Obsession may name: every skill the character has,
 * specialist skills included (Jack of All Trades reduces them all, Q3).
 * `skills` and `specialistSkills` are the actor's system maps; returns
 * [key, label] pairs, sorted by label.
 */
export function obsessionOptions(skills = {}, specialistSkills = {}, exclude = []) {
  const rows = [];
  for (const [key, s] of Object.entries(skills ?? {})) rows.push([key, String(s?.label ?? key)]);
  for (const [key, s] of Object.entries(specialistSkills ?? {})) rows.push([key, String(s?.label ?? s?.name ?? key)]);
  return rows.filter(([k]) => !exclude.includes(k)).sort((a, b) => a[1].localeCompare(b[1]));
}

/** Jack of All Trades' adjustment with these skills exempt: the rest of it unchanged. */
export function withObsession(adjust = {}, keys = []) {
  return { ...adjust, exempt: [...new Set((keys ?? []).map(String).filter(Boolean))] };
}

/**
 * The Dilettante's General bonus feats: "The Dilettante gains general feats
 * as bonus feats and not class feats" (the table's footnote). The table's
 * column is a running total, so is the answer; the class
 * item's own Bonus Feats column is zero, so nothing counts twice.
 */
export function dilettanteGeneralPicks(column = [], level = 0) {
  const lv = Math.max(0, Math.min(column.length, Math.trunc(Number(level) || 0)));
  if (!lv) return 0;
  return Math.max(0, Math.trunc(Number(column[lv - 1]) || 0));
}
export const DILETTANTE_PICKS_LABEL = "Dilettante bonus feats (General)";
