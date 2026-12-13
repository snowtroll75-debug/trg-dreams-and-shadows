/**
 * Dreams & Shadows — Block 4, the Foundry side: the Nightblade's Silent
 * Caster on the Casting Conditions prompt, the Dilettante's Current
 * Obsession at daily preparation, its General bonus feats, and both classes'
 * proficiencies. The decisions are block4.mjs's.
 */
import {
  silentCasterOffered, SILENT_CASTER_LABEL, SILENT_CASTER_HINT, SILENT_CASTER_LINE,
  obsessionPicks, obsessionOptions, withObsession, dilettanteGeneralPicks, DILETTANTE_PICKS_LABEL
} from "./block4.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
export const OBSESSION_FLAG = "obsessionSkills";

function h() {
  const helpers = globalThis.game?.trgPrime?.modules?.helpers;
  if (!helpers) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return helpers;
}
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.name === name && i.type === "ability" && i.system?.active !== false) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;
const levelOf = (actor) => Number(actor?.system?.identity?.level ?? 0) || 0;

async function card(actor, title, lines) {
  const owners = globalThis.game.users.filter((u) => u.isGM || actor?.testUserPermission?.(u, "OWNER")).map((u) => u.id);
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: owners,
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header><div class="check-details">${lines.join("")}</div></div>`
  });
}

/* ------------------------------------------------------------------ */
/* Nightblade: Silent Caster                                            */
/* ------------------------------------------------------------------ */

/** The Casting Conditions option (Graham's Q7). */
export const SILENT_CASTER_OPTION = Object.freeze({
  async offer(ctx = {}) {
    const actor = ctx.actor;
    const offered = silentCasterOffered({
      hasSilentCaster: Boolean(own(actor, "Silent Caster")),
      spellTradition: ctx.spellData?.tradition,
      verbal: Boolean(ctx.spellData?.components?.verbal),
      itemCast: Boolean(ctx.itemCast),
      innate: Boolean(ctx.innate),
      fixated: Boolean(actor?.hasCondition?.("fixated")),
      raging: Boolean(await h().isRaging?.(actor))
    });
    return offered ? { label: SILENT_CASTER_LABEL, hint: SILENT_CASTER_HINT } : null;
  },
  async apply() {
    return { label: "Silent Caster", lines: [SILENT_CASTER_LINE] };
  }
});

/* ------------------------------------------------------------------ */
/* Dilettante: Current Obsession                                        */
/* ------------------------------------------------------------------ */

const obsessionOf = (item) => { const v = item?.getFlag?.(MODULE_ID, OBSESSION_FLAG); return Array.isArray(v) ? v.map(String) : []; };

/**
 * Choose the Current Obsession (two from 10th level) and lift Jack of All
 * Trades' −1 from them. Returns false if the choice was cancelled, which
 * leaves the previous day's choice cleared: "Until your next daily
 * preparation" has ended either way.
 */
export async function chooseObsession(actor, item = own(actor, "Current Obsession")) {
  const jack = own(actor, "Jack of All Trades");
  if (!item || !jack) return false;
  const picks = obsessionPicks(levelOf(actor));
  const chosen = [];
  for (let i = 0; i < picks; i += 1) {
    const options = obsessionOptions(actor.system?.skills, actor.system?.specialistSkills, chosen);
    const key = await h().chooseFromList("Current Obsession", picks > 1 ? `Skill ${i + 1} of ${picks}` : "Skill", options);
    if (!key) break;
    chosen.push(String(key));
  }
  const adjust = jack.getFlag?.(SYSTEM_ID, "classSkillBonusAdjust") ?? {};
  await jack.setFlag(SYSTEM_ID, "classSkillBonusAdjust", withObsession(adjust, chosen));
  await item.setFlag(MODULE_ID, OBSESSION_FLAG, chosen);
  if (!chosen.length) return false;
  const names = Object.fromEntries(obsessionOptions(actor.system?.skills, actor.system?.specialistSkills));
  await card(actor, "Current Obsession", [
    p(`Until the next daily preparation, <strong>${chosen.map((k) => esc(names[k] ?? k)).join(" and ")}</strong> ${chosen.length > 1 ? "use" : "uses"} your full Class Bonus (no Jack of All Trades −1).`)
  ]);
  return true;
}

/**
 * Daily preparation (Graham's Q8): the old choice ends and a new one is
 * asked, on the client that prepared. Nothing for anyone without the ability.
 */
export async function onDailyPreparationB4({ actor } = {}) {
  if (!actor?.isOwner) return;
  const item = own(actor, "Current Obsession");
  if (!item) return;
  await chooseObsession(actor, item);
}

export const B4_AUTOMATIONS = Object.freeze({
  "current obsession": {
    hint: "Choose your Current Obsession (two from 10th level). It is asked again at each daily preparation.",
    async use(actor, item) {
      if (obsessionOf(item).length) {
        globalThis.ui?.notifications?.info("Current Obsession is chosen until your next daily preparation.");
        return false;
      }
      return chooseObsession(actor, item);
    }
  }
});

/* ------------------------------------------------------------------ */
/* Dilettante: General bonus feats                                      */
/* ------------------------------------------------------------------ */

/** Extra General feat picks for a Dilettante (the class's Bonus Feats column is zero). */
export function dilettantePicks(actor) {
  if (actor?.type !== "character") return null;
  const cls = Array.from(actor?.items ?? []).find((i) => i.type === "class" && i.name === "Dilettante");
  if (!cls) return null;
  const general = dilettanteGeneralPicks(cls.flags?.[SYSTEM_ID]?.generalBonusFeats ?? [], levelOf(actor));
  return general ? { label: DILETTANTE_PICKS_LABEL, general } : null;
}

/* ------------------------------------------------------------------ */
/* Proficiencies                                                        */
/* ------------------------------------------------------------------ */

/** Chapter 3's proficiencies, as printed, and the class wealth Graham supplied on 13 December 2026. */
export const CLASS_REGISTRATIONS_B4 = Object.freeze({
  // "proficient with light armour and bucklers … with all simple weapons".
  Dilettante: {
    wealth: 1,
    proficiency: {
      label: "Dilettante",
      armourCategories: ["Light"], armourNames: [], otherTiers: ["light"], armourExclude: [],
      shieldCategories: ["buckler"], shieldNames: [],
      weaponCategories: ["Simple"], weaponNames: [],
      weaponRules: [],
      deityWeapons: false
    }
  },
  // "proficient with light armour … with all simple and martial weapons"; no shields.
  Nightblade: {
    wealth: 2,
    proficiency: {
      label: "Nightblade",
      armourCategories: ["Light"], armourNames: [], otherTiers: ["light"], armourExclude: [],
      shieldCategories: [], shieldNames: [],
      weaponCategories: ["Simple", "Martial"], weaponNames: [],
      weaponRules: [],
      deityWeapons: false
    }
  }
});
