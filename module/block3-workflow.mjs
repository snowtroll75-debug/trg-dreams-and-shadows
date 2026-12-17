/**
 * Dreams & Shadows — Block 3, the Foundry side: the Explorer's and the
 * Vexblade's offers. The decisions are block3.mjs's; the Strikes, Feints,
 * Hides, movement and AP are TRG Prime's own.
 *
 * WHAT THE CORE DOES BY DECLARATION (TRG Prime 3.721.48), with no code here:
 *   Mobile Strike (flatFootedAfterStride), Danger Sense (surpriseRoundBonusAP),
 *   Obsessive Resolve (convictionPool), Veiled Strike's damage (a flat
 *   precision strikeDamageRider on the ability's effect).
 */
import {
  EXPEDITION_SKILLS, expeditionPicks, expeditionApplies, ARTIFACT_IDENTIFY, artifactReleaseOption,
  combatGlideOffered, veiledFeintOffered, sameRound, falseOpeningOffered, reachFeetOf, stepOfShadowOffered
} from "./block3.mjs";
import { focusReady } from "./block1-automations.mjs";
import { glideStepFeet, veiledFeintReaches } from "./block7c.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const CARD_FLAG = "b3Offer";
const SKILLS_FLAG = "expeditionSkills";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.name === name && i.type === "ability" && i.system?.active !== false) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const warn = (text) => { globalThis.ui?.notifications?.warn(text); return false; };
const tokenOf = (actor) => actor?.token?.object ?? actor?.getActiveTokens?.()[0] ?? null;
const combatNow = () => { const c = globalThis.game?.combat; return c?.started ? c : null; };
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;

function frame(actor, title, lines) {
  return `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`;
}
/** A card for the creature's owners and the GM. */
async function card(actor, title, lines, flags = null) {
  const owners = globalThis.game.users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }), content: frame(actor, title, lines), whisper: owners,
    ...(flags ? { flags: { [MODULE_ID]: { [CARD_FLAG]: flags } } } : {})
  });
}
const button = (kind, label) => `<button type="button" data-ds-b3="${kind}" style="margin:2px 0">${esc(label)}</button>`;

async function spendFocus(item) {
  if (!focusReady(item)) return false;
  await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
  return true;
}
function targetOnly(actor) {
  const token = tokenOf(actor);
  if (!token) return false;
  token.setTarget(true, { releaseOthers: true, groupSelection: false });
  return true;
}
/** A core skill action at no AP, against one creature when one is given. */
async function freeAction(actor, key, note, target = null) {
  const action = Array.from(h().skillActions ?? []).find((a) => a.key === key);
  if (!action) return warn(`Dreams & Shadows: the system's ${key} action could not be reached. Roll it from the Actions tab; it costs nothing.`);
  if (target) targetOnly(target);
  return h().resolveAction(actor, { ...action, apCost: "0", variantNote: note });
}

/* ------------------------------------------------------------------ */
/* Explorer                                                             */
/* ------------------------------------------------------------------ */

/** Artifact Expert: Linguistics offered when a spell is released from an item (core seam E2). */
export function artifactExpertPath(ctx = {}) {
  return artifactReleaseOption({
    hasArtifactExpert: Boolean(own(ctx.actor, "Artifact Expert")),
    spellPPCost: ctx.spellPPCost, skillRanks: ctx.skillRanks, hasUseMagicDevice: ctx.hasUseMagicDevice
  });
}
export const B3_SKILL_SUBSTITUTIONS = Object.freeze({ "Artifact Expert": [{ ...ARTIFACT_IDENTIFY, modifier: { ...ARTIFACT_IDENTIFY.modifier } }] });

const expeditionSkillsOf = (item) => { const v = item?.getFlag?.(MODULE_ID, SKILLS_FLAG); return Array.isArray(v) ? v.filter((k) => k in EXPEDITION_SKILLS) : []; };

/** Expedition Expertise's Use: choose the skill, and the second at 10th level. */
async function chooseExpeditionSkills(actor, item) {
  // BLOCK 7a (0.8.0): a Pathfinder (not an Explorer) has Expedition Expertise with the one skill the archetype chose.
  const pathSkill = actor.getFlag?.("trg-prime", "dsPathfinderSkill")?.skill;
  const explorer = Array.from(actor.items ?? []).some((i) => i.type === "class" && i.name === "Explorer");
  if (!explorer && own(actor, "Pathfinder")) {
    if (!pathSkill || !(pathSkill in EXPEDITION_SKILLS)) return warn("Expedition Expertise (Pathfinder): choose the Pathfinder's class skill first (Use on Pathfinder).");
    await item.setFlag(MODULE_ID, SKILLS_FLAG, [pathSkill]);
    await card(actor, "Expedition Expertise", [p(`Pathfinder: <strong>${EXPEDITION_SKILLS[pathSkill]}</strong>. A Failure with it against a DC no greater than your Level DC (${levelOf(actor) + 10}) offers "treat as a Partial" on its card.`)]);
    return true;
  }
  const picks = expeditionPicks(levelOf(actor));
  const chosen = [];
  for (let i = 0; i < picks; i += 1) {
    const options = Object.entries(EXPEDITION_SKILLS).filter(([k]) => !chosen.includes(k));
    const key = await h().chooseFromList("Expedition Expertise", picks > 1 ? `Skill ${i + 1} of ${picks}` : "Skill", options);
    if (!key) return false;
    chosen.push(key);
  }
  await item.setFlag(MODULE_ID, SKILLS_FLAG, chosen);
  await card(actor, "Expedition Expertise", [p(`Chosen: <strong>${chosen.map((k) => EXPEDITION_SKILLS[k]).join(" and ")}</strong>. A Failure with ${chosen.length > 1 ? "either" : "it"} against a DC no greater than your Level DC (${levelOf(actor) + 10}) offers "treat as a Partial" on its card.`)]);
  return true;
}

/** Does this check card offer Expedition Expertise? Returns the actor, or null. */
function expeditionOfferFor(message) {
  const sys = message?.flags?.[SYSTEM_ID];
  const check = sys?.check;
  const cc = sys?.checkCard;
  if (!check || !cc?.actorUuid || message.getFlag?.(MODULE_ID, "expeditionUsed")) return null;
  const actor = globalThis.fromUuidSync?.(cc.actorUuid);
  const item = own(actor, "Expedition Expertise");
  if (!actor?.isOwner || !item) return null;
  return expeditionApplies({ type: check.type, subject: cc.subject, degree: check.degree, chaos: Boolean(check.chaos), dc: check.dc, level: levelOf(actor), skills: expeditionSkillsOf(item) }) ? actor : null;
}

async function useExpedition(message) {
  const actor = expeditionOfferFor(message);
  if (!actor) return;
  const skill = EXPEDITION_SKILLS[message.flags[SYSTEM_ID].checkCard.subject];
  await card(actor, "Expedition Expertise", [
    p(`The <strong>${esc(skill)}</strong> check's <strong>Failure is treated as a Partial</strong> (DC ${esc(message.flags[SYSTEM_ID].check.dc)}, within your Level DC of ${levelOf(actor) + 10}).`),
    p("<em>For a check made to navigate, investigate, decipher, bypass or survive a dangerous location. Apply the action's Partial result in place of its Failure.</em>")
  ]);
  if (message.isOwner || globalThis.game.user.isGM) await message.setFlag(MODULE_ID, "expeditionUsed", true);
}

/* ------------------------------------------------------------------ */
/* Vexblade                                                             */
/* ------------------------------------------------------------------ */

async function movedFeetThisTurn(actor) {
  try { return Number((await h().movementThisTurn(actor))?.feet ?? 0) || 0; } catch { return 0; }
}

/** After a Strike: Combat Glide and Veiled Strike's Feint (the attacker); False Opening (the target). */
export async function onStrikeResolvedB3(ctx = {}) {
  const { attacker, target } = ctx;
  if (!attacker) return;
  const combat = combatNow();

  const glide = own(attacker, "Combat Glide");
  const offers = [];
  if (glide && combatGlideOffered({ hits: Boolean(ctx.hits), melee: Boolean(ctx.melee), thrown: Boolean(ctx.thrown), focusReady: focusReady(glide) })) {
    offers.push({ kind: "glide", label: "Combat Glide: Step 5 feet (Focus)" });
  }
  if (target && own(attacker, "Veiled Strike")) {
    const round = combat ? { combatId: combat.id, round: combat.round } : null;
    const usedThisRound = sameRound(attacker.getFlag?.(MODULE_ID, "veiledRound"), round);
    if (ctx.hits && ctx.targetFlatFooted && !usedThisRound) {
      // "Once per round": this is the hit Veiled Strike's damage went to.
      if (round) await attacker.setFlag(MODULE_ID, "veiledRound", round);
      // THE FEINT NEEDS ITS RANGE (Block 7c, 0.10.0): Feint is made "within melee range of the target";
      // Vexing Throw adds a thrown Strike within its first range increment at a creature that can see you.
      let distanceFeet = Infinity;
      try { const a = tokenOf(attacker); const b = tokenOf(target); if (a && b) distanceFeet = Number(await h().distanceBetween(a, b)); } catch { /* no scene */ }
      const reachFeet = reachFeetOf(Array.from(attacker.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped).map((i) => ({ traits: i.system?.traits })));
      const reaches = veiledFeintReaches({ melee: Boolean(ctx.melee) && !ctx.thrown, thrown: Boolean(ctx.thrown), distanceFeet, reachFeet,
        rangeBand: String(ctx.rangeBand ?? ""), vexingThrow: Boolean(own(attacker, "Vexing Throw")) });
      if (reaches && veiledFeintOffered({ hits: true, targetFlatFooted: true, movedFeet: await movedFeetThisTurn(attacker) })) {
        offers.push({ kind: "feint", label: `Veiled Strike: Feint against ${target.name} (0 AP)` });
      }
    }
  }
  if (offers.length) {
    await card(attacker, offers.map((o) => (o.kind === "glide" ? "Combat Glide" : "Veiled Strike")).join(" · "),
      [p(`Your Strike${target ? ` against <strong>${esc(target.name)}</strong>` : ""} hit.`), ...offers.map((o) => button(o.kind, o.label))],
      { actorUuid: attacker.uuid, targetUuid: target?.uuid ?? "", kinds: offers.map((o) => o.kind), used: [] });
  }

  // FALSE OPENING: "A creature within your melee reach fails a melee Strike against you."
  const opening = own(target, "False Opening");
  if (!opening || !target || target === attacker) return;
  let distanceFeet = Infinity;
  try {
    const a = tokenOf(attacker); const b = tokenOf(target);
    if (a && b) distanceFeet = Number(await h().distanceBetween(a, b));
  } catch { /* no scene: not offered */ }
  const reachFeet = reachFeetOf(Array.from(target.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped).map((i) => ({ traits: i.system?.traits })));
  if (!falseOpeningOffered({ missed: Boolean(ctx.missed), melee: Boolean(ctx.melee), noReactions: Boolean(ctx.noReactions), distanceFeet, reachFeet, focusReady: focusReady(opening) })) return;
  if (await h().reactionRefusal(target, "Focus")) return;
  await h().askReactor(target, {
    title: "False Opening",
    content: `<p><strong>${esc(attacker.name)}</strong> missed you with a melee Strike. Use False Opening (reaction, Focus) to Feint against it?</p>`,
    step: "ds-false-opening",
    data: { actorUuid: target.uuid, attackerUuid: attacker.uuid }
  });
}

/** False Opening's own work, on the Vexblade's client. */
export async function falseOpeningStep(reactor, answer, { actorUuid, attackerUuid } = {}) {
  if (answer !== "yes") return null;
  const actor = actorUuid ? await globalThis.fromUuid(actorUuid) : reactor;
  const attacker = attackerUuid ? await globalThis.fromUuid(attackerUuid) : null;
  const item = own(actor, "False Opening");
  if (!actor || !attacker || !item || !focusReady(item)) return null;
  if (!(await h().spendReaction(actor, "False Opening", { traits: "Focus" }))) return null;
  await spendFocus(item);
  // WHICH FEINT THIS IS (Block 7c): Confusing Defence and Master of Misdirection read it when the Feint resolves.
  await actor.setFlag(MODULE_ID, "feintBy", { source: "False Opening", attackerUuid: attacker.uuid });
  try {
    await freeAction(actor, "feint", "False Opening: a Feint against the creature whose Strike failed (reaction, Focus).", attacker);
  } finally {
    if (actor.getFlag(MODULE_ID, "feintBy")) await actor.unsetFlag(MODULE_ID, "feintBy");
  }
  return true;
}

async function pressGlide(actor) {
  const item = own(actor, "Combat Glide");
  if (!item || !focusReady(item)) return warn("Combat Glide: its Focus use is spent. Refocus to restore it.");
  await spendFocus(item);
  // FALSE RETREAT (Block 7c): 10 feet, ending farther from the creature struck.
  const feet = glideStepFeet(Boolean(own(actor, "False Retreat")));
  await h().armMove(actor, { maxFeet: feet, speedKey: "", provokes: false, note: feet > 5 ? "Combat Glide (False Retreat): a Step of up to 10 feet after your hit, ending farther from the creature you struck." : "Combat Glide: a 5-foot Step after your hit." }, "Combat Glide");
  await card(actor, "Combat Glide", [p(`<strong>Step ${feet} feet</strong> now: your next move of up to ${feet} feet costs no AP. Focus spent.`),
    ...(feet > 5 ? [p("<em>False Retreat: end it farther from the creature you struck. Into cover, concealment, Dim Light, Darkness, smoke or a crowd: tick False Retreat's +2 on your next Hide this turn.</em>")] : [])]);
  return true;
}
async function pressFeint(actor, targetUuid) {
  const target = targetUuid ? await globalThis.fromUuid(targetUuid) : null;
  if (!target) return warn("Veiled Strike: the struck creature is no longer there.");
  return Boolean(await freeAction(actor, "feint", "Veiled Strike: a 0 AP Feint against the creature you struck.", target));
}
/** Step of the Shadow: the player confirms the trigger by pressing (Graham's Q5). */
async function pressShadow(actor) {
  const item = own(actor, "Step of the Shadow");
  if (!item || !focusReady(item)) return warn("Step of the Shadow: its Focus use is spent. Refocus to restore it.");
  await spendFocus(item);
  // WHICH HIDE THIS IS (Block 7c): Unseen Angle reads it when the Hide resolves.
  await actor.setFlag(MODULE_ID, "hideBy", "Step of the Shadow");
  try {
    await freeAction(actor, "hide", "Step of the Shadow: a 0 AP Hide, even if you were observed before the movement (Focus).");
  } finally {
    if (actor.getFlag(MODULE_ID, "hideBy")) await actor.unsetFlag(MODULE_ID, "hideBy");
  }
  return true;
}

/** After the Vexblade's own token moves on its turn: Step of the Shadow, offered once a turn. */
export async function onTokenMovedB3(doc, changes = {}, options = {}, userId = "") {
  if (userId !== globalThis.game?.user?.id) return;
  if (!("x" in changes) && !("y" in changes)) return;
  const combat = combatNow();
  const actor = doc?.actor;
  const item = own(actor, "Step of the Shadow");
  if (!combat || !item) return;
  const turn = { combatId: combat.id, round: combat.round, turn: combat.turn };
  const ownTurn = combat.combatant?.tokenId === doc.id || combat.combatant?.actor === actor;
  if (!stepOfShadowOffered({ ownTurn, moved: true, focusReady: focusReady(item) })) return;
  const last = actor.getFlag(MODULE_ID, "shadowOffered");
  if (last && last.combatId === turn.combatId && last.round === turn.round && last.turn === turn.turn) return;
  await actor.setFlag(MODULE_ID, "shadowOffered", turn);
  await card(actor, "Step of the Shadow", [
    p("You moved. If the movement passed within 5 feet of cover, concealment, Dim Light, Darkness, smoke, a crowd or a similar visual obstruction:"),
    button("shadow", "Step of the Shadow: Hide (0 AP, Focus)")
  ], { actorUuid: actor.uuid, targetUuid: "", kinds: ["shadow"], used: [] });
}

/* ------------------------------------------------------------------ */
/* Buttons and Use handlers                                             */
/* ------------------------------------------------------------------ */

/** renderChatMessageHTML: this block's buttons, and Expedition Expertise's on a Failure card. */
export function bindCardButtonsB3(message, html) {
  const offer = message?.flags?.[MODULE_ID]?.[CARD_FLAG];
  for (const el of html.querySelectorAll?.("[data-ds-b3]") ?? []) {
    const kind = el.dataset.dsB3;
    const actor = offer?.actorUuid ? globalThis.fromUuidSync?.(offer.actorUuid) : null;
    if (!actor?.isOwner || (offer.used ?? []).includes(kind)) { el.disabled = true; continue; }
    el.addEventListener("click", async () => {
      el.disabled = true;
      try {
        const done = kind === "glide" ? await pressGlide(actor) : kind === "feint" ? await pressFeint(actor, offer.targetUuid) : kind === "shadow" ? await pressShadow(actor) : false;
        if (done && (message.isOwner || globalThis.game.user.isGM)) await message.setFlag(MODULE_ID, CARD_FLAG, { ...offer, used: [...(offer.used ?? []), kind] });
        else if (!done) el.disabled = false;
      } catch (err) { console.warn("Dreams & Shadows | Block 3 button", err); el.disabled = false; }
    });
  }
  if (!expeditionOfferFor(message)) return;
  const host = html.querySelector?.(".check-details") ?? html.querySelector?.(".message-content") ?? html;
  if (host.querySelector?.("[data-ds-expedition]")) return;
  const b = globalThis.document.createElement("button");
  b.type = "button"; b.dataset.dsExpedition = "1"; b.style.margin = "4px 0";
  b.textContent = "Expedition Expertise: treat as a Partial";
  b.title = "For a check made to navigate, investigate, decipher, bypass or survive a dangerous location.";
  b.addEventListener("click", () => { b.disabled = true; useExpedition(message).catch((err) => console.warn("Dreams & Shadows | Expedition Expertise", err)); });
  host.appendChild(b);
}

export const B3_AUTOMATIONS = Object.freeze({
  "expedition expertise": {
    hint: "Choose the skill Expedition Expertise applies to (a second at 10th level).",
    async use(actor, item) { return chooseExpeditionSkills(actor, item); }
  },
  "step of the shadow": {
    // The use is spent by the press itself, once the Hide goes ahead.
    ownsFocusUse: true,
    hint: "0 AP, Focus: Hide after a move that passed within 5 feet of cover, concealment, Dim Light, Darkness, smoke or a crowd.",
    async use(actor) { return pressShadow(actor); }
  },
  // Block 12 (Graham, 17 December 2026): Echoes of Steel's Carnivaleur has
  // an ability of the same name, a 2 AP action. The core picks a variant by
  // the item's sourceClass and falls back to the classless one, so without
  // this the Explorer's passive ran the Carnivaleur's action. Pressing Use
  // on the Explorer's spends nothing and says how it works. `passive`
  // (core 3.721.65, R-0127): the sheet shows the info control and this hint
  // only, not a Use button or the Carnivaleur's hint.
  "mobile strike": {
    sourceClass: "Explorer",
    passive: true,
    hint: "Explorer: applied automatically. After you Stride 10 feet or more on your turn, your first melee Strike treats its target as Flat-Footed. Nothing to press.",
    async use(actor) {
      return card(actor, "Mobile Strike", [`<p>${esc("Applied automatically: once you have Stridden at least 10 feet on your turn, your first melee Strike of that turn treats its target as Flat-Footed. No action and no AP.")}</p>`]);
    }
  }
});
export const B3_REACTION_STEPS = Object.freeze({ "ds-false-opening": falseOpeningStep });

/** Chapter 3's proficiencies, as printed, and the class wealth Graham supplied on 13 December 2026. */
export const CLASS_REGISTRATIONS_B3 = Object.freeze({
  // "light armour and shields … all simple and martial weapons".
  Explorer: {
    wealth: 2,
    proficiency: {
      label: "Explorer",
      armourCategories: ["Light"], armourNames: [], otherTiers: ["light"], armourExclude: [],
      shieldCategories: ["buckler", "light", "heavy"], shieldNames: [],
      weaponCategories: ["Simple", "Martial"], weaponNames: [],
      weaponRules: [],
      deityWeapons: false
    }
  },
  // "light armour, simple weapons, finesse weapons and thrown weapons".
  Vexblade: {
    wealth: 2,
    proficiency: {
      label: "Vexblade",
      armourCategories: ["Light"], armourNames: [], otherTiers: ["light"], armourExclude: [],
      shieldCategories: [], shieldNames: [],
      weaponCategories: ["Simple"], weaponNames: [],
      weaponRules: [
        { kind: "trait", value: "Finesse", why: "any weapon that has the finesse trait" },
        { kind: "trait", value: "Thrown", why: "any weapon that has the thrown trait" }
      ],
      deityWeapons: false
    }
  }
});
