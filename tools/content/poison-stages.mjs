/**
 * Dreams & Shadows — Block 10: reading a poison's printed stage line into the
 * core's affliction data (`flags.trg-prime.consumable.affliction`). Pure, so
 * verify-block10 can hold every parsed stage to the printed one.
 *
 *   "Incubation Instant; Duration 4 rounds; Stage 1 4d6 poison damage,
 *    sickened 2 and dazzled (1 round); Stage 2 …; Stage 3 …"
 *
 * The readings (docs/blocks/BLOCK10_AUDIT.md §2 and Graham's rulings):
 *   F1  the bracket that ends a stage is its interval (dice too);
 *   F2  a bracket followed by more effects is that condition's own duration
 *       (core 3.721.63: a stage condition's `duration`);
 *   F3  a stage with no closing bracket keeps the previous stage's interval;
 *   F4  sentences after the stages, and words no rule reads ("fatigued 2
 *       after waking"), stay on the card;
 *   Q2  "1d4 bleed damage" is Bleeding of a rolled 1d4 (core 3.721.63: a die
 *       as a condition's value).
 */
const CONDITION_KEYS = Object.freeze({
  blinded: "blinded", confused: "confused", dazed: "dazed", dazzled: "dazzled", deafened: "deafened",
  fatigued: "fatigued", "flat-footed": "flatFooted", frightened: "frightened", paralyzed: "paralyzed",
  paralysed: "paralyzed", sickened: "sickened", slowed: "slowed", unconscious: "unconscious", weakened: "weakened"
});

/** The stage list and the sentences after it. */
export function splitStageLine(line) {
  const text = String(line ?? "").trim();
  const cut = /\)?\.\s+(?=[A-Z])/.exec(text);
  if (!cut) return { list: text.replace(/\.$/, ""), notes: "" };
  const at = cut.index + (cut[0].startsWith(")") ? 1 : 0);
  return { list: text.slice(0, at), notes: text.slice(at + 1).trim().replace(/\.$/, "") + "." };
}

/** One stage's printed effect: its interval (or ""), damage, conditions, critical and leftovers. */
export function readStage(body) {
  let text = String(body ?? "").trim();
  let interval = "";
  const end = /\s*\(([^()]+)\)\s*$/.exec(text);
  if (end) { interval = end[1].trim(); text = text.slice(0, end.index).trim(); }
  const parts = text.split(/,\s*|\s+and\s+/).map((p) => p.trim()).filter(Boolean);
  const out = { effect: text, interval, damage: "", conditions: [], critical: false, unread: [] };
  for (const part of parts) {
    let m;
    if ((m = /^(\d*d\d+) poison damage$/i.exec(part))) { out.damage = m[1]; continue; }
    if ((m = /^(\d*d\d+) bleed damage$/i.exec(part))) { out.conditions.push({ key: "bleeding", value: m[1] }); continue; }
    if (/^(a )?poison critical$/i.test(part)) { out.critical = true; continue; }
    if ((m = /^([a-z-]+)(?: (\d+))?(?: \(([^()]+)\))?$/i.exec(part)) && CONDITION_KEYS[m[1].toLowerCase()]) {
      const c = { key: CONDITION_KEYS[m[1].toLowerCase()] };
      if (m[2]) c.value = Number(m[2]);
      if (m[3]) c.duration = m[3].trim();
      out.conditions.push(c);
      continue;
    }
    out.unread.push(part);
  }
  return out;
}

/**
 * The whole line, as the core's affliction: delivery, incubation, duration,
 * stages, and the notes left for the card.
 */
export function parseStageLine(line, delivery) {
  const { list, notes } = splitStageLine(line);
  const fields = list.split(/;\s*/);
  let incubation = "", duration = "";
  const stages = [];
  let previous = "";
  for (const f of fields) {
    let m;
    if ((m = /^Incubation (.+)$/i.exec(f))) { incubation = m[1].trim(); continue; }
    if ((m = /^Duration (.+)$/i.exec(f))) { duration = m[1].trim(); continue; }
    if ((m = /^Stage (\d+) (.+)$/i.exec(f))) {
      const s = readStage(m[2]);
      // F1: the closing bracket is the interval; F3: none keeps the previous stage's.
      const interval = s.interval || previous;
      previous = interval;
      stages.push({
        effect: s.effect,
        interval,
        damage: s.damage,
        conditions: s.conditions,
        critical: s.critical,
        conditionDuration: "",
        ...(s.unread.length ? { unread: s.unread } : {})
      });
    }
  }
  return { delivery, incubation, duration, stages, outcomes: null, locks: [], notes };
}
