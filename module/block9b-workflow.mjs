/**
 * Dreams & Shadows — Block 9b (0.13.0): the Grimoire's Dream, Shadescape and
 * Psychic Disturbance spells; what their spell rows cannot carry. The rules
 * are in block9b.mjs (pure); the dream actions read the spells' effects
 * through module/dreamscape-workflow.mjs. Audit and Graham's rulings:
 * docs/blocks/BLOCK9_AUDIT.md (§6 and Q10).
 *
 * The core's hooks it answers:
 *   trgPrimeSpellSettled   each spell's own part (keyed by name, below)
 *   trgPrimeSpellSustained Eclipse of Authority's repeated save
 *   deleteActiveEffect     Dream Armour's temporary Dream HP go
 * And its card buttons: Open the Grove (GM), Enter the dream (Dream
 * Visitation), Counteract (Pledge, Roots of the Threshold, Sanctuary, Still
 * the Echo).
 */
import {
  B9B_FLAG, degreeOf, eclipseGrip, armourGrant, armourTemp, armourEnds, rebukeExtra, basicRate,
  FAMILIAR_ANCHOR, forgeScales, groveProfile, rotatePlaces
} from "./block9b.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";
const REC = "b9bRec";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const dream = () => import("./dreamscape-workflow.mjs");
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const worldTime = () => Math.trunc(Number(globalThis.game?.time?.worldTime ?? 0));
const combat = () => (globalThis.game?.combat?.started ? globalThis.game.combat : null);
const actorOf = (x) => x?.actor ?? x;
const ownerIds = (actor) => Array.from(globalThis.game?.users ?? []).filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
const gmIds = () => Array.from(globalThis.game?.users ?? []).filter((u) => u.isGM).map((u) => u.id);
const unlocksOf = (ctx) => (Array.isArray(ctx.warpMods?.unlocks) ? ctx.warpMods.unlocks : []);
const resultsOf = (ctx) => Array.from(ctx.saveResults ?? []).map((r) => ({ target: actorOf(r.target), degree: degreeOf(r.degree), margin: r.margin ?? null })).filter((r) => r.target);
const targeted = () => Array.from(globalThis.game?.user?.targets ?? []).map((t) => t.actor).filter(Boolean);
const targetsOr = (caster) => { const t = targeted(); return t.length ? t : [caster]; };

async function card(actor, title, lines, { whisper = null, flags = {} } = {}) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header>${lines.join("")}</div>`,
    flags: { [MODULE_ID]: { [B9B_FLAG]: true, ...flags } },
    ...(whisper ? { whisper } : {})
  });
}
const button = (kind, label, data = {}) => `<button type="button" data-ds9b="${kind}" data-ds9b-data='${esc(JSON.stringify(data))}' style="margin:2px 0">${esc(label)}</button>`;

/** The spell's lasting time in seconds, from its (possibly warped) duration text. */
export function durationSeconds(text, fallback = 60) {
  const m = /(\d+)\s*(round|minute|hour|day)/i.exec(String(text ?? ""));
  if (!m) return fallback;
  const n = Number(m[1]);
  return n * ({ round: 6, minute: 60, hour: 3600, day: 86400 }[m[2].toLowerCase()]);
}
const lasting = (spell, ctx, fallback) => durationSeconds(ctx.warpMods?.durationText || spell.system?.duration, fallback);

async function castEntryOf(caster, spellName) {
  const { getActiveSpells } = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const all = getActiveSpells(caster).filter((e) => e.name === spellName);
  return all[all.length - 1] ?? null;
}

/** An effect carrying a b9b flag, stamped with the cast's id when there is one (so it ends with the spell). */
function effect(key, { name, description = "", seconds = 0, img = "icons/svg/aura.svg", b9b = {}, castId = "", sys = {} }) {
  const flagsSys = { ...sys, ...(castId ? { castId } : {}) };
  if (seconds > 0) Object.assign(flagsSys, { spellEffect: true, spellEffectEnd: worldTime() + Math.trunc(seconds) });
  return { name, img, description, changes: [], flags: { [SYSTEM_ID]: flagsSys, [MODULE_ID]: { [SOURCE_FLAG]: key, [B9B_FLAG]: b9b } } };
}
/** Place it, and add the creature to the core's entry for the cast (as Block 9a's placeEffect: found live, 16 Dec). */
async function placeEffect(caster, target, data) {
  await h().createEffectsOn(target, [data]);
  const castId = data?.flags?.[SYSTEM_ID]?.castId;
  if (!castId || !target?.uuid || target === caster) return;
  const AS = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const entries = AS.getActiveSpells(caster);
  const entry = entries.find((e) => e.id === castId);
  if (!entry || (entry.targets ?? []).includes(target.uuid)) return;
  await AS.setActiveSpells(caster, entries.map((e) => e.id === castId ? { ...e, targets: [...(e.targets ?? []), target.uuid] } : e));
}

/** In a Dreamscape by Mental or Projected Entry: Dream Armour's, the Covenant's and Thread of Return's targets. */
async function dreamFormed(actor) {
  const s = (await dream()).stateOf(actor);
  return Boolean(s && s.entry !== "physical");
}

/* ================================================================== */
/* The cast                                                             */
/* ================================================================== */

export async function onSpellSettledB9b(ctx = {}) {
  const { actor: caster, spell } = ctx;
  if (!caster?.isOwner || !ctx.cast || !spell?.getFlag?.(SYSTEM_ID, "block9b")) return;
  const run = SETTLED[spell.name];
  if (run) await run(caster, spell, ctx);
}

async function rollWithSkillChoice(actor, title, dc, extra = null) {
  const specialists = Object.entries(actor.system?.specialistSkills ?? {}).map(([k, s]) => ({ key: k, label: s?.label ?? k, total: Number(s?.total ?? 0), mods: s?.checkModifiers }));
  const options = [`<option value="occultism">Occultism</option>`, ...specialists.map((s) => `<option value="specialist:${esc(s.key)}" ${/dream/i.test(s.label) ? "selected" : ""}>${esc(s.label)}</option>`)].join("");
  const form = await foundry.applications.api.DialogV2.prompt({
    window: { title }, rejectClose: false, content: `<p>Occultism or Dream Lore against DC ${dc}.</p><label>Skill <select name="skill">${options}</select></label>`,
    ok: { label: "Roll", callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) }
  });
  if (!form) return null;
  const spec = String(form.skill).startsWith("specialist:") ? specialists.find((s) => `specialist:${s.key}` === form.skill) : null;
  const skill = actor.system?.skills?.occultism;
  const modifiers = spec ? [...(spec.mods ?? [{ label: spec.label, value: spec.total, type: "untyped" }])] : [...(skill?.checkModifiers ?? [{ label: "Occultism", value: Number(skill?.total ?? 0), type: "untyped" }])];
  if (extra) modifiers.push(extra);
  return h().rollCheck({ actor, type: spec ? "specialist" : "skill", subject: spec ? spec.key : "occultism", label: `${title} — ${spec ? spec.label : "Occultism"}`, dc, modifiers });
}

const SETTLED = {
  "Call the Thought Echo": async (caster, spell, ctx) => {
    const form = await foundry.applications.api.DialogV2.prompt({
      window: { title: "Call the Thought Echo" }, rejectClose: false,
      content: `<p>If the Thought Echo has a Level, enter its Level DC (the GM's). Leave blank if it has none.</p><label>Level DC <input type="number" name="dc" style="width:5em"></label>`,
      ok: { label: "Roll", callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) }
    });
    if (!form) return;
    if (!String(form.dc ?? "").trim()) return card(caster, "Call the Thought Echo", [p("The echo has no Level: it responds as if its known trigger occurred.")]);
    const skill = caster.system?.skills?.occultism;
    const modifiers = [...(skill?.checkModifiers ?? [{ label: "Occultism", value: Number(skill?.total ?? 0), type: "untyped" }])];
    if (unlocksOf(ctx).includes("dsEchoBonus")) modifiers.push({ label: "Call the Thought Echo", value: 2, type: "status" });
    const check = await h().rollCheck({ actor: caster, type: "skill", subject: "occultism", label: "Call the Thought Echo — Occultism", dc: Number(form.dc), modifiers });
    const d = degreeOf(check?.outcome?.degree);
    return card(caster, "Call the Thought Echo", [p(["critical", "success"].includes(d) ? "The echo responds exactly as if the known trigger occurred; its effects resolve normally." : "The echo does not respond.")]);
  },
  "Censer of Quiet Thought": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const n = unlocksOf(ctx).includes("dsCenserFour") ? 4 : 2;
    const names = [];
    for (const t of targetsOr(caster)) {
      await placeEffect(caster, t, effect("ds-censer", { name: `Censer of Quiet Thought (${n})`, img: "icons/svg/fire.svg", description: `Ignore up to ${n} points of a Psychic Disturbance's penalties to Concentrate or Mental actions.`, seconds: lasting(spell, ctx, 600), b9b: { censer: n }, castId: entry?.id ?? "" }));
      names.push(t.name);
    }
    return card(caster, "Censer of Quiet Thought", [p(`${esc(names.join(", "))}: up to <strong>${n}</strong> points of a Psychic Disturbance's penalties to Concentrate or Mental actions are ignored while within the haze.`), p("<em>Leaving the area is the GM's to end for that creature (delete its effect).</em>")]);
  },
  "Citadel of the Mind": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const names = [];
    for (const t of targetsOr(caster)) {
      await placeEffect(caster, t, effect("ds-citadel", {
        name: "Citadel of the Mind", img: "icons/svg/castle.svg",
        description: "+4 to your Resist Shaping DC; once, a shaper who still succeeds against you must reroll (Q10). Ends if you leave the Dreamscape.",
        seconds: lasting(spell, ctx, 3600), castId: entry?.id ?? "",
        b9b: { mods: [{ on: "resistShaping", value: 4, label: "Citadel of the Mind" }], reroll: { on: "resistShaping", label: "Citadel of the Mind" } }
      }));
      names.push(t.name);
    }
    return card(caster, "Citadel of the Mind", [p(`${esc(names.join(", "))}: Resist Shaping DC +4; one forced reroll of a shaper who still succeeds.`)]);
  },
  "Dream Armour": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const granted = armourGrant(unlocksOf(ctx));
    const D = await dream();
    const lines = [];
    for (const t of targetsOr(caster)) {
      if (!(await dreamFormed(t))) { lines.push(p(`${esc(t.name)} is not in a Dreamscape by Mental or Projected Entry: no effect.`)); continue; }
      const s = D.stateOf(t);
      await D.setDreamTemp(t, armourTemp(s.temp, granted));
      await placeEffect(caster, t, effect("ds-dream-armour", { name: `Dream Armour (${granted})`, img: "icons/svg/shield.svg", description: `${granted} temporary Dream HP; they go when the spell ends or you leave the Dreamscape.`, seconds: lasting(spell, ctx, 60), b9b: { dreamTemp: granted }, castId: entry?.id ?? "" }));
      lines.push(p(`<strong>${esc(t.name)}</strong>: ${granted} temporary Dream HP${Number(s.temp) > granted ? ` (it already had ${s.temp}: the higher stands)` : ""}.`));
    }
    return card(caster, "Dream Armour", lines);
  },
  "Dream Forge": async (caster, spell, ctx) => {
    const cap = ctx.warpMods?.durationText || spell.system?.duration || "10 minutes";
    return (await dream()).shapeTheDreamFor(caster, { label: "Dream Forge", bonus: 4, scales: forgeScales(unlocksOf(ctx)), cap: `the spell (${cap})` });
  },
  "Dream Law Lens": async (caster, spell, ctx) =>
    (await dream()).discernDreamLawFor(caster, { label: "Dream Law Lens", bonus: unlocksOf(ctx).includes("dsLensFour") ? 4 : 2 }),
  "Dream Visitation": async (caster, spell, ctx) => {
    const D = await dream();
    const sleeper = targeted()[0] ?? null;
    const s = sleeper ? D.stateOf(sleeper) : null;
    if (!sleeper || !s) {
      return card(caster, "Dream Visitation", [p(`${esc(sleeper?.name ?? "The target")} is not in a supernatural Dreamscape: the spell creates a simple Stable shared scene anchored to the sleeper. You may converse and leave freely; neither gains Dream Authority or may Shape the Dream, and there is no combat or memory extraction (the GM's).`)]);
    }
    return card(caster, "Dream Visitation", [p(`<strong>${esc(sleeper.name)}</strong> is dreaming. Enter that Dreamscape by <strong>Projected Entry</strong>: your waking body stays behind, unaware. The dreamer becomes aware of you; you gain no Lucidity or Authority.`),
      button("visit", "Enter the dream (Projected)", { casterUuid: caster.uuid, sceneId: s.sceneId })], { whisper: ownerIds(caster) });
  },
  "Dreamkeeper's Blessing": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const v = unlocksOf(ctx).includes("dsBlessingThree") ? 3 : 2;
    const names = [];
    for (const t of targetsOr(caster)) {
      await placeEffect(caster, t, effect("ds-dreamkeeper", { name: "Dreamkeeper's Blessing", img: "icons/svg/sleep.svg", description: `+${v} status to the first Test the Dream in each Dreamscape entered.`, seconds: lasting(spell, ctx, 28800), castId: entry?.id ?? "", b9b: { mods: [{ on: "testTheDream", value: v, first: true, label: "Dreamkeeper's Blessing" }] } }));
      names.push(t.name);
    }
    return card(caster, "Dreamkeeper's Blessing", [p(`${esc(names.join(", "))}: +${v} status to the first Test the Dream in each Dreamscape (added to that roll).`)]);
  },
  "Dreamward Covenant": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const lines = [];
    for (const t of targetsOr(caster)) {
      if (!(await dreamFormed(t))) { lines.push(p(`${esc(t.name)} is not in a Dreamscape by Mental or Projected Entry: no effect.`)); continue; }
      await placeEffect(caster, t, effect("ds-covenant", { name: "Dreamward Covenant", img: "icons/svg/angel.svg", description: "Once: when ordinary damage would drop your dream form to 0 Dream HP, use your Reaction to stay at 1 instead.", seconds: lasting(spell, ctx, 600), castId: entry?.id ?? "", b9b: { covenant: true } }));
      lines.push(p(`<strong>${esc(t.name)}</strong> is bound: once, it may stay at 1 Dream HP.`));
    }
    return card(caster, "Dreamward Covenant", lines);
  },
  "Eclipse of Authority": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const results = resultsOf(ctx);
    await saveRecord(caster, entry?.id, { spell: spell.name, dc: Number(ctx.saveDC ?? 0) || 0, targets: results.map((r) => r.target.uuid), round: combat()?.round ?? null });
    return eclipseApply(caster, entry?.id, results);
  },
  "Familiar Anchor": async (caster, spell, ctx) => {
    const D = await dream();
    const profile = D.dreamProfileOf(caster);
    const state = D.stateOf(caster);
    if (!profile || !state?.lucid) return warn("Familiar Anchor: you must be Lucid in a Dreamscape.");
    const { dreamscapeDC } = await import("./dreamscape.mjs");
    const dc = dreamscapeDC(profile);
    const check = await rollWithSkillChoice(caster, "Familiar Anchor", dc, unlocksOf(ctx).includes("dsAnchorBonus") ? { label: "Familiar Anchor", value: 2, type: "status" } : null);
    if (!check) return;
    const d = degreeOf(check?.outcome?.degree);
    await card(caster, "Familiar Anchor (GM)", [p(`${esc(caster.name)} examines a candidate (${esc(d)}): ${esc(FAMILIAR_ANCHOR[d] ?? FAMILIAR_ANCHOR.failure)}`), profile.anchor ? p(`<em>This Dreamscape's Anchor: ${esc(profile.anchor)}</em>`) : ""].filter(Boolean), { whisper: gmIds() });
  },
  "Grove Between Worlds": async (caster, spell, ctx) => {
    const participants = targeted().filter((a) => a !== caster).map((a) => a.uuid);
    const lvl = Number(caster.system?.details?.level ?? caster.system?.identity?.level ?? 1) || 1;
    return card(caster, "Grove Between Worlds", [
      p(`${esc(caster.name)} opens a quiet grove anchored to the tree${participants.length ? ` for ${participants.length} other${participants.length === 1 ? "" : "s"}` : ""}. Duration: ${esc(ctx.warpMods?.durationText || spell.system?.duration || "1 hour")}.`),
      button("grove", "Open the Grove (GM)", { casterUuid: caster.uuid, participants, level: lvl })
    ], { whisper: gmIds() });
  },
  "Nightmare Rebuke": async (caster, spell, ctx) => {
    const D = await dream();
    const profile = D.dreamProfileOf(caster);
    const { hasProperty, holdsAuthority } = await import("./dreamscape.mjs");
    for (const { target, degree } of resultsOf(ctx)) {
      if (!rebukeExtra({ nightmare: hasProperty(profile, "nightmare"), authority: holdsAuthority(profile, target) })) continue;
      const rate = basicRate(degree);
      const roll = await new Roll("1d8").evaluate();
      const amount = Math.floor(roll.total * rate);
      if (amount > 0) await h().applyTypedDamage(target, { amount, type: "mental", dr: null, naturalArmourDr: null, sourceName: "Nightmare Rebuke (Nightmare, Dream Authority)" });
      await card(caster, "Nightmare Rebuke", [p(`<strong>${esc(target.name)}</strong> holds Dream Authority in a Nightmare Dreamscape: +1d8 (${roll.total}) mental${rate === 1 ? "" : rate ? ", halved" : ", none on a Critical"}: <strong>${amount}</strong>.`)]);
    }
  },
  "Oneiric Exchange": async (caster) => {
    const tokens = Array.from(globalThis.game?.user?.targets ?? []);
    if (tokens.length < 2) return warn("Oneiric Exchange: target the two (or three) dream forms.");
    const places = tokens.map((t) => ({ x: t.document.x, y: t.document.y }));
    const moved = rotatePlaces(places);
    await (await dream()).asGM("b9bSwap", { moves: tokens.map((t, i) => ({ uuid: t.document.uuid, ...moved[i] })) });
    return card(caster, "Oneiric Exchange", [p(`${esc(tokens.map((t) => t.name).join(", "))} exchange places (teleportation). <em>If a space is unsuitable or a Dream Law forbids it, the exchange fails: the GM undoes it.</em>`)]);
  },
  "Pledge of the Waking Name": (caster, spell, ctx) => counteractCard(caster, spell, "Pledge of the Waking Name", "an effect that would specifically suppress the target's Lucidity", "On success the suppression fails; on failure it applies normally. The pledge then ends.", { oncePerCard: true }),
  "Roots of the Threshold": (caster, spell) => counteractCard(caster, spell, "Roots of the Threshold", "a magical effect that would move or teleport the Anchor (once per round)", "On success the Anchor remains in place; on failure the effect proceeds normally."),
  "Sanctuary of Sleep": (caster, spell) => counteractCard(caster, spell, "Sanctuary of Sleep", "an effect establishing an unwilling Dream Connection to a sleeper in the ward (once per casting for each sleeper)", "On success the connection fails to form."),
  "Still the Echo": (caster, spell) => counteractCard(caster, spell, "Still the Echo", "an ongoing magical Mental effect from a Psychic Disturbance or Dream Echo already on the target (once, when casting)", "Success ends only that effect on the target, not the source.", { oncePerCard: true }),
  "Roots of Remembrance": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const v = unlocksOf(ctx).includes("dsRootsFour") ? 4 : 2;
    const names = [];
    for (const t of targetsOr(caster)) {
      await placeEffect(caster, t, effect("ds-roots-remembrance", { name: "Roots of Remembrance", img: "icons/svg/oak.svg", description: `+${v} status to Wake Yourself in a Dreamscape (Mental or Projected Entry), and to the Nightmare Backlash save after Dream Defeat.`, seconds: lasting(spell, ctx, 28800), castId: entry?.id ?? "", b9b: { mods: [{ on: "wakeYourself", value: v, label: "Roots of Remembrance" }, { on: "backlash", value: v, label: "Roots of Remembrance" }] } }));
      names.push(t.name);
    }
    return card(caster, "Roots of Remembrance", [p(`${esc(names.join(", "))}: +${v} status to Wake Yourself and to Nightmare Backlash saves after Dream Defeat.`)]);
  },
  "Thread of Return": async (caster, spell, ctx) => {
    const entry = await castEntryOf(caster, spell.name);
    const lines = [];
    for (const t of targetsOr(caster)) {
      if (!(await dreamFormed(t))) { lines.push(p(`${esc(t.name)} is not in a Dreamscape by Mental or Projected Entry: no effect.`)); continue; }
      await placeEffect(caster, t, effect("ds-thread-of-return", { name: "Thread of Return", img: "icons/svg/net.svg", description: "Once, after a failed Wake Yourself save, reroll it and use the new result.", seconds: lasting(spell, ctx, 600), castId: entry?.id ?? "", b9b: { reroll: { on: "wakeYourself", label: "Thread of Return" } } }));
      lines.push(p(`<strong>${esc(t.name)}</strong>: once, a failed Wake Yourself may be rerolled.`));
    }
    return card(caster, "Thread of Return", lines);
  },
  "Waking Bell": async (caster, spell, ctx) => {
    const D = await dream();
    const bonus = unlocksOf(ctx).includes("dsBellBonus") ? 2 : 0;
    for (const t of targeted()) {
      if (!(await dreamFormed(t))) { await card(caster, "Waking Bell", [p(`${esc(t.name)} is not in a Dreamscape by Mental or Projected Entry: the bell cannot reach a physical entrant.`)]); continue; }
      if (!D.stateOf(t).lucid) await D.testTheDreamFor(t, { label: "Waking Bell", bonus });
      if (D.stateOf(t)?.lucid) await D.wakeYourselfFor(t, { label: "Waking Bell", bonus });
      else await card(t, "Waking Bell", [p("Not Lucid: the bell's call to wake goes unanswered.")]);
    }
  }
};

/* ================================================================== */
/* Eclipse of Authority (Partial, Failure; Sustain repeats the save)     */
/* ================================================================== */

const records = (caster) => caster?.getFlag?.(MODULE_ID, REC) ?? {};
async function saveRecord(caster, castId, rec) {
  if (!castId) return;
  const { getActiveSpells } = await import("/systems/trg-prime/module/magic/active-spells.mjs");
  const live = new Set(getActiveSpells(caster).map((e) => e.id));
  const kept = Object.fromEntries(Object.entries(records(caster)).filter(([id]) => live.has(id)));
  await caster.unsetFlag(MODULE_ID, REC);
  await caster.setFlag(MODULE_ID, REC, { ...kept, [castId]: rec });
}
const untilStartOf = (actor) => (combat() ? { sys: { endsAtTurnStartOf: actor.uuid }, seconds: 0 } : { sys: {}, seconds: 6 });

async function eclipseApply(caster, castId, results) {
  const lines = [];
  let holds = false;
  for (const { target, degree } of results) {
    const old = Array.from(target.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-eclipse").map((e) => e.id);
    if (old.length) await target.deleteEmbeddedDocuments("ActiveEffect", old).catch(() => {});
    const grip = eclipseGrip(degree);
    if (!grip) { lines.push(p(`<strong>${esc(target.name)}</strong> throws it off (${esc(degree)}).`)); continue; }
    if (grip === "failure") holds = true;
    const clock = untilStartOf(caster);
    // Not stamped with the cast's id: the grip lasts to the start of your next turn even when the spell ends now.
    await h().createEffectsOn(target, [effect("ds-eclipse", {
      name: grip === "failure" ? "Eclipse of Authority (no Authority bonus, no Resist Shaping)" : "Eclipse of Authority (no Authority bonus)", img: "icons/svg/eclipse.svg",
      description: grip === "failure" ? "No +2 from Dream Authority to Shape the Dream, and no Resist Shaping, until the start of the caster's next turn." : "No +2 from Dream Authority to Shape the Dream until the start of the caster's next turn.",
      seconds: clock.seconds, sys: { ...clock.sys }, b9b: { eclipse: grip }
    })]);
    lines.push(p(`<strong>${esc(target.name)}</strong> (${esc(degree)}): no +2 from Dream Authority to Shape the Dream${grip === "failure" ? ", and no Resist Shaping" : ""}, until the start of your next turn.`));
  }
  // "On a Critical or Success the spell ends. On a Partial … then the spell ends." It goes on only while a grip is Failure or worse.
  if (!holds && castId) {
    await h().endSpellOf(caster, castId).catch(() => {});
    lines.push(p("<em>The spell ends.</em>"));
  }
  return card(caster, "Eclipse of Authority", lines);
}

export async function onSpellSustainedB9b({ actor: caster, castId, spellName } = {}) {
  if (!caster?.isOwner || spellName !== "Eclipse of Authority") return;
  const rec = records(caster)[castId];
  if (!rec) return;
  // "The first time each round that you Sustain the Spell."
  const round = combat()?.round ?? null;
  if (round !== null && rec.lastRound === round) return;
  await saveRecord(caster, castId, { ...rec, lastRound: round });
  const results = [];
  for (const uuid of rec.targets ?? []) {
    const t = actorOf(await fromUuid(uuid).catch(() => null));
    if (!t) continue;
    const save = await h().rollCheck({ actor: t, type: "save", subject: "will", label: "Eclipse of Authority — Will (Sustained)", dc: rec.dc, modifiers: t.system?.combat?.saves?.will?.checkModifiers ?? [] });
    results.push({ target: t, degree: degreeOf(save?.outcome?.degree) });
  }
  return eclipseApply(caster, castId, results);
}

/* ================================================================== */
/* Dreamward Covenant (called from the dream damage route)              */
/* ================================================================== */

export async function covenantHolds(actor) {
  const eff = Array.from(actor?.effects ?? []).find((e) => !e.disabled && e.getFlag?.(MODULE_ID, B9B_FLAG)?.covenant);
  if (!eff) return false;
  if (await h().reactionRefusal(actor, "")) return false;
  const out = await h().askReactor(actor, { title: "Dreamward Covenant", content: `<p>${esc(actor.name)}'s dream form would fall to 0 Dream HP. Use your Reaction to remain at 1 Dream HP? The spell then ends.</p>`, step: "ds-b9b-yes", data: {} });
  if (out?.answer !== "yes") return false;
  await h().spendReaction(actor, "Dreamward Covenant", { traits: "" });
  await eff.delete();
  await card(actor, "Dreamward Covenant", [p(`${esc(actor.name)} holds to its waking identity: <strong>1 Dream HP</strong>. The covenant ends.`)]);
  return true;
}

/* ================================================================== */
/* Q6: counteracts that wait for their trigger                          */
/* ================================================================== */

function counteractCard(caster, spell, title, against, result, { oncePerCard = false } = {}) {
  return card(caster, title, [
    p(`When ${esc(against)} occurs, roll a counteract with this spell's PP (${Number(spell.system?.ppCost ?? 0)}) and your casting statistics. The GM gives the effect's PP.`),
    p(`<em>${esc(result)}</em>`),
    button("counteract", "Counteract", { casterUuid: caster.uuid, title, pp: Number(spell.system?.ppCost ?? 0), result, once: oncePerCard })
  ], { whisper: [...new Set([...ownerIds(caster), ...gmIds()])] });
}

/* ================================================================== */
/* Effects ending: Dream Armour's temporary Dream HP                    */
/* ================================================================== */

export async function onEffectDeletedB9b(eff) {
  const actor = eff?.parent;
  if (!actor?.isOwner || !(actor instanceof Actor)) return;
  const granted = Number(eff.getFlag?.(MODULE_ID, B9B_FLAG)?.dreamTemp ?? 0);
  if (!granted) return;
  const D = await dream();
  const s = D.stateOf(actor);
  if (!s || s.entry === "physical") return;
  await D.setDreamTemp(actor, armourEnds(s.temp, granted));
}

/* ================================================================== */
/* Card buttons                                                         */
/* ================================================================== */

const BUTTONS = {
  async visit({ casterUuid, sceneId }) {
    const caster = actorOf(await fromUuid(casterUuid));
    const scene = game.scenes.get(sceneId);
    if (!caster || !scene) return warn("Dream Visitation: the caster or the Dreamscape is gone.");
    const body = (caster.getActiveTokens?.(false, true) ?? []).find((d) => d.parent === canvas.scene) ?? null;
    return (await dream()).enterDreamscape(caster, body, scene, { entry: "projected", source: "Dream Visitation" });
  },
  async grove({ casterUuid, participants = [], level = 1 }) {
    if (!game.user.isGM) return warn("Open the Grove: the GM opens it.");
    const caster = actorOf(await fromUuid(casterUuid));
    if (!caster) return warn("Open the Grove: the caster is gone.");
    const D = await dream();
    const { SCENE_FLAG } = await import("./dreamscape.mjs");
    const [scene] = await Scene.createDocuments([{ name: `Grove Between Worlds (${caster.name})`, width: 2000, height: 2000, padding: 0, grid: { size: 100, distance: 5, units: "ft" }, backgroundColor: "#1f3322" }]);
    await scene.setFlag(MODULE_ID, SCENE_FLAG, groveProfile({ casterName: caster.name, level }));
    const people = [caster, ...(await Promise.all(participants.map((u) => fromUuid(u).catch(() => null)))).map(actorOf).filter(Boolean)];
    for (const a of people) {
      const body = (a.getActiveTokens?.(false, true) ?? []).find((d) => d.parent === canvas.scene) ?? null;
      await D.enterDreamscape(a, body, scene, { entry: "projected", lucid: true, source: "Grove Between Worlds" });
    }
    return card(caster, "Grove Between Worlds", [p(`<strong>${esc(scene.name)}</strong> is open: a Stable Shared Dreamscape, ${people.length} participant${people.length === 1 ? "" : "s"}, all Lucid; ${esc(caster.name)} holds Dream Authority (Subtle or Practical changes only). No combat; anyone may Wake Yourself without a check.`)]);
  },
  async counteract({ casterUuid, title, pp, result }) {
    const caster = actorOf(await fromUuid(casterUuid));
    if (!caster) return warn("Counteract: the caster is gone.");
    const { rollCounteractCheck } = await import("/systems/trg-prime/module/combat/counteract-workflow.mjs");
    // "Using this spell's PP" (found live, 16 Dec): the core's dialog opens at the most PP you can cast, so the
    // module fills in this spell's PP when it opens. The caster can still change it.
    const fill = Hooks.once("renderDialogV2", (app, el) => {
      const acting = (el instanceof HTMLElement ? el : el?.[0])?.querySelector?.("input[name=\"acting\"]");
      if (acting) acting.value = String(pp);
    });
    let out;
    try { out = await rollCounteractCheck(caster, { targetLevel: 0, dc: null, circumstance: 0, dcFromLevel: true }); }
    finally { Hooks.off("renderDialogV2", fill); }
    const d = degreeOf(out?.outcome?.degree);
    if (!d) return null;
    return card(caster, title, [p(`Counteract: <strong>${esc(d)}</strong> — ${esc(["critical", "success"].includes(d) ? result.split(";")[0] : "It proceeds normally.")}`), p(`<em>Counteracted at this spell's PP (${pp}), as the roll's card shows.</em>`)]);
  }
};

export function bindCardButtonsB9b(message, html) {
  if (!message?.getFlag?.(MODULE_ID, B9B_FLAG)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  for (const b of root?.querySelectorAll?.("[data-ds9b]") ?? []) {
    const data = JSON.parse(b.dataset.ds9bData || "{}");
    if (data.once && message.getFlag(MODULE_ID, "used")) { b.disabled = true; continue; }
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const run = BUTTONS[b.dataset.ds9b];
      if (!run) return;
      b.disabled = true;
      try {
        await run(data);
        if (data.once && message.isOwner) await message.setFlag(MODULE_ID, "used", true);
      } catch (err) { console.warn("Dreams & Shadows | Block 9b button", err); }
      finally { if (!data.once) b.disabled = false; }
    });
  }
}

/* ================================================================== */
/* Registration                                                         */
/* ================================================================== */

export const B9B_REACTION_STEPS = Object.freeze({
  "ds-b9b-yes": async (reactor, answer) => (answer === "yes" ? true : null)
});

/** The GM's operation for Oneiric Exchange: move the dream forms. */
export async function b9bSwap({ moves = [] }) {
  for (const m of moves) {
    const doc = await fromUuid(m.uuid).catch(() => null);
    if (doc) await doc.update({ x: m.x, y: m.y }, { teleport: true, animate: false });
  }
  return true;
}
