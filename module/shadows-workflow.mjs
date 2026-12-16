/**
 * Dreams & Shadows — Block 2b: Shadescape Boundaries and Psychic Disturbances
 * (Chapter 7), the Foundry side. The rules are in shadows.mjs.
 *
 *   - Mental Interference (the Quiet Room): core 3.721.47's registerCheckModifier.
 *   - The Other Thought: the core's trgPrimeCheckResolved.
 *   - Rising Hostility (the Last Argument): a peril automation the GM's
 *     Trigger runs against the creatures the GM targets.
 *   - Fading: the world clock resolves the peril when its period ends.
 *   - Boundaries: a marking on Regions; Find the Seam reads the nearest.
 *
 * A DISTURBANCE is a core peril (an NPC with the Peril section) carrying the
 * flag `trg-dreams-and-shadows.disturbance`. While its peril is suppressed,
 * disabled, resolved, broken or destroyed it does nothing.
 */
import { censerIgnores, censeredPenalty } from "./block9b.mjs";
import { echoDampeningIgnoresB11 } from "./block11-workflow.mjs";
import {
  normaliseBoundary, boundaryDC, seamReveals, normaliseDisturbance, interferenceFor, otherThoughtFires,
  risingHostility, immuneUntil, fadingDone, withinRadius, KINDS, BOUNDARY_STATES, DIRECTIONS, DISTURBANCE_TYPES, PERSISTENCE
} from "./shadows.mjs";

const MODULE_ID = "trg-dreams-and-shadows";
const DISTURBANCE_FLAG = "disturbance";
const BOUNDARY_FLAG = "boundary";
const IMMUNE_FLAG = "risingHostilityImmune";
const INACTIVE = new Set(["disabled", "suppressed", "resolved", "broken", "destroyed"]);

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const worldTime = () => Number(globalThis.game?.time?.worldTime ?? 0);
const isActiveGM = () => Boolean(game.user?.isGM && (!game.users?.activeGM || game.users.activeGM === game.user));
const helpers = () => game.trgPrime.modules.helpers;

async function whisperOwners(actor, title, lines) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: game.users.filter((u) => u.isGM || actor.testUserPermission(u, "OWNER")).map((u) => u.id),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor.name)}</span><h3>${esc(title)}</h3></div></header>${lines.join("")}</div>`
  });
}

/* ------------------------------------------------------------------ */
/* Disturbances and where they reach                                      */
/* ------------------------------------------------------------------ */

export const disturbanceOf = (actor) => normaliseDisturbance(actor?.getFlag?.(MODULE_ID, DISTURBANCE_FLAG));
const perilActive = (actor) => !INACTIVE.has(String(actor?.system?.gm?.peril?.state ?? "armed"));

const centre = (t) => {
  const g = Number(t.parent?.grid?.size ?? 100);
  return { x: Number(t.x) + (Number(t.width) || 1) * g / 2, y: Number(t.y) + (Number(t.height) || 1) * g / 2 };
};

function inRegion(regionUuid, tokenDoc) {
  if (!regionUuid) return false;
  const region = fromUuidSync(regionUuid);
  if (!region || region.parent !== tokenDoc.parent) return false;
  if (tokenDoc.regions?.has?.(region)) return true;
  const c = centre(tokenDoc);
  try { return Boolean(region.testPoint?.({ ...c, elevation: Number(tokenDoc.elevation ?? 0) })); } catch { return false; }
}

/** Every active disturbance whose area holds one of this creature's tokens, on any scene. */
export function disturbancesAround(actor) {
  if (!actor || !globalThis.game?.scenes) return [];
  const out = [];
  for (const scene of game.scenes) {
    const mine = scene.tokens.filter((t) => t.actor === actor || (t.actorLink && t.actorId === actor.id));
    if (!mine.length) continue;
    for (const t of scene.tokens) {
      const peril = t.actor;
      const profile = disturbanceOf(peril);
      if (!profile || !perilActive(peril)) continue;
      const g = Number(scene.grid?.size ?? 100), dist = Number(scene.grid?.distance ?? 5);
      const reached = mine.some((m) => inRegion(profile.regionUuid, m)
        || withinRadius({ from: centre(t), to: centre(m), radiusFeet: profile.radiusFeet, gridSize: g, gridDistance: dist, emitterSquares: Number(t.width) || 1 }));
      if (reached) out.push({ peril, profile, token: t });
    }
  }
  return out;
}

/** Core seam E1: the Quiet Room's -2 to Concentrate and Mental actions within it. */
export function mentalInterference(ctx) {
  const out = [];
  // BLOCK 9b (0.13.0): Censer of Quiet Thought — "ignore up to 2 (4) points of penalties to Concentrate
  // or Mental actions imposed by a Psychic Disturbance", spent across them in turn.
  // BLOCK 11 (0.15.0): Echo Dampening's minute ignores up to 2 more.
  const echo = echoDampeningIgnoresB11(ctx.actor?.effects);
  let ignores = censerIgnores(ctx.actor?.effects) + echo;
  const ignoredBy = echo && ignores > echo ? "Censer of Quiet Thought and Echo Dampening ignore" : echo ? "Echo Dampening ignores" : "Censer of Quiet Thought ignores";
  for (const { peril, profile } of disturbancesAround(ctx.actor)) {
    const raw = interferenceFor(profile, ctx);
    const value = censeredPenalty(raw, ignores);
    if (raw < 0) ignores = Math.max(0, ignores - (value - raw));
    if (value) out.push({ label: `${peril.name} (Mental Interference${value !== raw ? `, ${ignoredBy} ${value - raw}` : ""})`, value, type: "circumstance" });
  }
  return out;
}

/** The Other Thought: "it hears the thought 'Let me finish.' The voice is always perceived as the creature's own." */
export async function onCheckResolved(ctx) {
  if (!ctx?.actor) return;
  for (const { peril, profile } of disturbancesAround(ctx.actor)) {
    if (!otherThoughtFires(profile, ctx)) continue;
    await whisperOwners(ctx.actor, peril.name, [p(`You hear the thought <em>“${esc(profile.otherThought)}”</em> — in your own voice.`), p("<em>No further effect.</em>")]);
  }
}

/* ------------------------------------------------------------------ */
/* Rising Hostility: a peril automation                                   */
/* ------------------------------------------------------------------ */

export const RISING_HOSTILITY = {
  /** The GM's Trigger, against the creatures the GM targets (Q3). */
  async trigger(peril, { helpers: h }) {
    const lines = [];
    const dc = h.levelOf ? (Number(h.levelOf(peril)) + 10) : 14;
    const targets = Array.from(game.user?.targets ?? []).map((t) => t.actor).filter((a) => a && !disturbanceOf(a));
    if (targets.length < 2) {
      lines.push(h.line("<strong>Target both creatures</strong> — the one who openly contradicted and the one contradicted — then press Trigger again."));
      return lines;
    }
    for (const actor of targets) {
      const immune = actor.getFlag(MODULE_ID, IMMUNE_FLAG)?.[peril.id];
      if (immuneUntil(immune, worldTime())) {
        lines.push(h.line(`<strong>${esc(actor.name)}</strong> recognised the anger as foreign: immune for now.`));
        continue;
      }
      const save = await helpers().rollCheck({ actor, type: "save", subject: "will", label: `${peril.name} — Rising Hostility (Will)`, dc, traits: "Emotion" });
      const degree = String(save?.outcome?.degree?.key ?? "");
      const plan = risingHostility(degree);
      const row = { heroic: "critical", blunder: "fumble" }[degree] ?? degree;
      const text = {
        critical: "recognises the surge of anger as foreign and becomes immune to Rising Hostility for 1 hour.",
        success: "no effect.",
        partial: "becomes noticeably irritable but suffers no mechanical penalty.",
        failure: "becomes Frightened 1, representing agitation and loss of emotional control.",
        fumble: "becomes Frightened 1 and, for 1 minute, interprets neutral disagreement as deliberate hostility."
      }[row] ?? degree;
      lines.push(h.line(`<strong>${esc(actor.name)}</strong> (Will DC ${dc}, ${esc(row)}): ${text}`));
      if (!plan) continue;
      if (plan.frightened) await helpers().applyConditionTagsTo(actor, [{ key: "frightened", label: "Frightened", value: plan.frightened }]);
      if (plan.immuneSeconds) await actor.setFlag(MODULE_ID, IMMUNE_FLAG, { ...(actor.getFlag(MODULE_ID, IMMUNE_FLAG) ?? {}), [peril.id]: worldTime() + plan.immuneSeconds });
    }
    return lines;
  }
};

/* ------------------------------------------------------------------ */
/* Fading                                                                 */
/* ------------------------------------------------------------------ */

/** "Destroying the chair causes the disturbance to become Fading, disappearing completely after 24 hours." */
export async function makeFading(peril, hours = null) {
  const profile = disturbanceOf(peril);
  if (!profile) return;
  const h = Number(hours ?? profile.fadingHours) || 24;
  await peril.setFlag(MODULE_ID, DISTURBANCE_FLAG, { ...peril.getFlag(MODULE_ID, DISTURBANCE_FLAG), persistence: "fading", fadingEndsAt: worldTime() + h * 3600 });
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: peril }), whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id), content: `<div class="trg-prime trg-check-card">${p(`<strong>${esc(peril.name)}</strong> is now <strong>Fading</strong>: it disappears completely after ${h} hours of game time.`)}</div>` });
}

/** The world clock: a Fading disturbance whose period has run out is resolved. */
export async function onWorldTime() {
  if (!isActiveGM()) return;
  // World actors, and every placed token's own actor: a disturbance's token
  // is unlinked, so a Fading set on it lives on the token, not the world actor
  // (found in the 0.3.0 live test).
  const perils = new Set(game.actors);
  for (const scene of game.scenes) for (const t of scene.tokens) if (t.actor && !t.actorLink) perils.add(t.actor);
  for (const peril of perils) {
    const profile = disturbanceOf(peril);
    if (!profile || !fadingDone(profile, worldTime()) || String(peril.system?.gm?.peril?.state) === "resolved") continue;
    await peril.update({ "system.gm.peril.state": "resolved" });
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: peril }), whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id), content: `<div class="trg-prime trg-check-card">${p(`<strong>${esc(peril.name)}</strong> has faded completely and is resolved.`)}</div>` });
  }
}

/* ------------------------------------------------------------------ */
/* Boundaries and Find the Seam                                           */
/* ------------------------------------------------------------------ */

function regionCentre(region) {
  const s = region.shapes?.[0];
  if (!s) return null;
  if (s.type === "rectangle") return { x: s.x + s.width / 2, y: s.y + s.height / 2 };
  if (s.type === "ellipse" || s.type === "circle") return { x: s.x, y: s.y };
  if (Array.isArray(s.points) && s.points.length >= 2) {
    const xs = s.points.filter((_, i) => i % 2 === 0), ys = s.points.filter((_, i) => i % 2 === 1);
    return { x: xs.reduce((a, b) => a + b, 0) / xs.length, y: ys.reduce((a, b) => a + b, 0) / ys.length };
  }
  return null;
}

/** A marked place: a Boundary Region, or a Dreamscape Exit Region (a boundary of a Dreamscape). */
function markedBoundary(region) {
  const b = normaliseBoundary(region.getFlag(MODULE_ID, BOUNDARY_FLAG));
  if (b) return b;
  const exit = region.getFlag(MODULE_ID, "exit");
  if (!exit) return null;
  const dreamDC = (() => { const raw = region.parent?.getFlag(MODULE_ID, "dreamscape"); return raw?.enabled ? (raw.dcOverride ?? (Number(raw.level) || 0) + 10) : null; })();
  return normaliseBoundary({ kind: "dreamscape", state: "open", direction: "twoWay", dc: exit.dc ?? dreamDC });
}

/** The marked Boundary or Exit nearest the investigator's token (Q5). */
export function nearestBoundary(actor) {
  const token = actor?.getActiveTokens?.(false, true)?.[0] ?? null;
  if (!token) return null;
  const from = centre(token);
  let best = null;
  for (const region of token.parent?.regions ?? []) {
    const boundary = markedBoundary(region);
    const c = boundary ? regionCentre(region) : null;
    if (!c) continue;
    const d = Math.hypot(c.x - from.x, c.y - from.y);
    if (!best || d < best.d) best = { region, boundary, d };
  }
  return best;
}

/** Find the Seam's DC: the nearest boundary's (Chapter 4), or the GM's. */
export function seamDC({ actor }) {
  const near = nearestBoundary(actor);
  const dc = boundaryDC(near?.boundary);
  return dc === null ? null : { dc, label: `DC ${dc} (${near.region.name || "the marked boundary"})` };
}

/** What Find the Seam's degree reveals about the nearest boundary, whispered to the investigator's owners. */
export async function seamReport(actor, degree) {
  const near = nearestBoundary(actor);
  if (!near) return;
  const lines = seamReveals(degree, near.boundary, near.region.name).map((l) => p(esc(l)));
  if (!lines.length) return;
  lines.push(p("<em>It does not reveal what lies on the other side, or how a closed threshold can be opened.</em>"));
  await whisperOwners(actor, "Find the Seam — what you find", lines);
  if (degree === "critical" && near.boundary.kind === "shadescape" && near.boundary.state === "breached") {
    const b = near.boundary.breach;
    const gm = [["Visibility", b.visibility], ["Interaction", b.interaction], ["Movement", b.movement], ["Collapse", b.collapse]].filter(([, v]) => v).map(([k, v]) => p(`<strong>${k}:</strong> ${esc(v)}`));
    if (gm.length) await ChatMessage.create({ whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id), content: `<div class="trg-prime trg-check-card">${p(`<strong>${esc(near.region.name)}</strong> — the Breach as recorded:`)}${gm.join("")}</div>` });
  }
}

/* ------------------------------------------------------------------ */
/* The GM's panel: the Shadescape section                                */
/* ------------------------------------------------------------------ */

export async function markBoundary(scene) {
  const regions = scene?.regions?.contents ?? [];
  if (!regions.length) return ui.notifications.warn("Draw a Region on this scene first.");
  const opts = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${esc(typeof v === "string" ? v : v.label)}</option>`).join("");
  const ta = (name, label) => `<label style="display:block;margin-top:4px"><strong>${label}</strong><textarea name="${name}" rows="2" style="width:100%;box-sizing:border-box"></textarea></label>`;
  const out = await foundry.applications.api.DialogV2.prompt({
    window: { title: "Shadescape Boundary" }, position: { width: 560 }, rejectClose: false,
    content: `<div style="max-height:62vh;overflow-y:auto;padding-right:6px">
      <label>Region <select name="region">${regions.map((r) => `<option value="${r.id}">${esc(r.name || r.id)}${r.getFlag(MODULE_ID, BOUNDARY_FLAG) ? " (a Boundary)" : ""}</option>`).join("")}</select></label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <label>Leads to <select name="kind">${opts(KINDS, "shadescape")}</select></label>
        <label>State <select name="state">${opts(BOUNDARY_STATES, "latent")}</select></label>
        <label>Direction <select name="direction">${opts(DIRECTIONS, "twoWay")}</select></label>
        <label><input type="checkbox" name="unstable"> Unstable</label>
        <label>Level <input type="number" name="level" style="width:4em"></label>
        <label>DC <input type="number" name="dc" style="width:4em"></label>
      </div>
      ${ta("senses", "Senses across it")}${ta("anchor", "Anchor")}${ta("closing", "How it closes")}
      <p style="margin:6px 0 0"><strong>A Breach:</strong></p>${ta("visibility", "Visibility")}${ta("interaction", "Interaction")}${ta("movement", "Movement")}${ta("collapse", "Collapse")}
      <label style="display:block;margin-top:6px"><input type="checkbox" name="remove"> Not a Boundary (remove the marking)</label>
      <p style="margin-top:6px"><em>An Open Boundary's crossing: add Foundry's own Teleport Token behaviour to the Region.</em></p>
    </div>`,
    ok: { label: "Save", callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) }
  });
  if (!out) return;
  const region = scene.regions.get(out.region);
  if (out.remove) return region.unsetFlag(MODULE_ID, BOUNDARY_FLAG);
  return region.setFlag(MODULE_ID, BOUNDARY_FLAG, {
    kind: out.kind, state: out.state, direction: out.direction, stable: !out.unstable, level: out.level, dc: out.dc,
    senses: out.senses, anchor: out.anchor, closing: out.closing,
    breach: { visibility: out.visibility, interaction: out.interaction, movement: out.movement, collapse: out.collapse }
  });
}

/** Mark or unmark the scene as a Shadescape location. It changes no rule (Chapter 7). */
export async function toggleShadescape(scene) {
  const on = Boolean(scene.getFlag(MODULE_ID, "shadescape"));
  if (on) await scene.unsetFlag(MODULE_ID, "shadescape");
  else await scene.setFlag(MODULE_ID, "shadescape", true);
  ui.notifications.info(`${scene.name}: ${on ? "no longer marked" : "marked"} as a Shadescape location. It changes no light, shadow or magic rule.`);
}

/** Shadescape navigation: Survival or Planes (or a specialist skill such as Shadow Lore), against the GM's DC. */
export async function navigationRoll(tokens) {
  if (!tokens.length) return ui.notifications.warn("Select the navigators' tokens first.");
  const actor = tokens[0].actor;
  const specs = Object.entries(actor.system?.specialistSkills ?? {}).map(([k, s]) => `<option value="specialist:${esc(k)}">${esc(s?.label ?? k)}</option>`).join("");
  const out = await foundry.applications.api.DialogV2.prompt({
    window: { title: "Shadescape navigation" }, rejectClose: false,
    content: `<p>Navigating between reflected locations: Survival or Planes; Shadow Lore may replace Planes for Shadescape geography, inhabitants or phenomena.</p>
      <label>Skill <select name="skill"><option value="survival">Survival</option><option value="planes">Planes</option>${specs}</select></label>
      <label>DC <input type="number" name="dc" style="width:4em"></label>`,
    ok: { label: "Roll", callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) }
  });
  if (!out) return;
  for (const t of tokens) {
    const a = t.actor;
    const spec = String(out.skill).startsWith("specialist:") ? String(out.skill).slice(11) : null;
    const s = spec ? a.system?.specialistSkills?.[spec] : null;
    if (spec && !s) { ui.notifications.warn(`${a.name} has no ${out.skill.slice(11)} skill.`); continue; }
    await helpers().rollCheck({ actor: a, type: spec ? "specialist" : "skill", subject: spec ?? out.skill, label: "Shadescape navigation", dc: out.dc ? Number(out.dc) : null, ...(s ? { modifiers: [...(s.checkModifiers ?? [{ label: s.label, value: Number(s.total ?? 0), type: "untyped" }])] } : {}) });
  }
}

/** The disturbances on this scene, for the panel. */
export function sceneDisturbances(scene) {
  return (scene?.tokens ?? []).filter((t) => disturbanceOf(t.actor)).map((t) => ({ token: t, peril: t.actor, profile: disturbanceOf(t.actor) }));
}

export { DISTURBANCE_TYPES, PERSISTENCE };
