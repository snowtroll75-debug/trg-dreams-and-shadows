/**
 * Dreams & Shadows — Block 1 automation the packs cannot declare.
 *
 *  - Chapter 4's actions: what each result leaves behind (a named effect
 *    with its tick boxes, the route map, the campsite's benefit), and the
 *    lines the Chapter 5 feats add to the cards.
 *  - Goblin Defiance (Gharvok): offered when a larger creature damages you.
 *  - Lucid Awakening (Aelun): offered when a Dream or Sleep save fails.
 *  - Naruun: "temporarily immune to that same creature's Fear effects for
 *    10 minutes", through the core's temporary-immunity record.
 *  - Jury-Rig: the item marked working for its time, and not again until
 *    repaired.
 *
 * Pure decisions are exported and driven by tools/verify-block1.mjs; the
 * Foundry halves below them only read and write documents.
 *
 * Rulings: docs/blocks/BLOCK1_AUDIT.md (Graham, 11 December 2026).
 */
import { endedTurnOf } from "./block7b.mjs";
import { ACTION_KEYS } from "./block1-actions.mjs";

// BLOCK 6 (0.7.0): racial feats that change these abilities (Good Enough!, Spiteful Defiance, Fortress of Self).
import { goodEnoughSeconds, defianceBonus, spitefulDamageRow, FORTRESS_ROW } from "./block6.mjs";

export const MODULE_ID = "trg-dreams-and-shadows";
const SYSTEM_ID = "trg-prime";
const SOURCE_FLAG = "dsSource";

/* ------------------------------------------------------------------ */
/* Pure decisions                                                       */
/* ------------------------------------------------------------------ */

/** The book's degree a core degree reads as (Graham, 7 Dec 2026: a missing Heroic is the Critical, a Blunder the Fumble). */
export function bookDegree(degree) {
  const d = String(degree ?? "").trim().toLowerCase();
  if (d === "heroic") return "critical";
  if (d === "blunder") return "fumble";
  return d;
}

/** Establish Cover: the bonus a result gives (Critical +4, Success +2), or 0. */
export function coverBonus(degree) {
  const d = bookDegree(degree);
  return d === "critical" ? 4 : d === "success" ? 2 : 0;
}

/** Secure Campsite: which benefits a result gives, given the choice and Prepared Expedition. */
export function campsiteBenefits(degree, chosen, { preparedExpedition = false } = {}) {
  const d = bookDegree(degree);
  if (d === "critical") return ["shelter", "security"];
  if (d === "success") return preparedExpedition ? ["shelter", "security"] : [chosen === "security" ? "security" : "shelter"];
  return [];
}

/** Chart Route: the Sense Direction bonus the map gives (+2; a Critical with Mapmaker's Eye +3), or 0 for no usable bonus. */
export function routeBonus(degree, { mapmakersEye = false } = {}) {
  const d = bookDegree(degree);
  if (d === "critical") return mapmakersEye ? 3 : 2;
  if (d === "success") return 2;
  return 0;
}

/** Jury-Rig: how long the item works, in seconds (a Critical repairs it for good: Infinity), or 0. */
export function juryRigSeconds(degree) {
  const d = bookDegree(degree);
  if (d === "critical") return Infinity;
  if (d === "success") return 3600;
  if (d === "partial") return 600;
  return 0;
}

/** Goblin Defiance's trigger: "A creature larger than you successfully inflicts damage upon you." */
const SIZES = Object.freeze(["fine", "diminutive", "tiny", "small", "medium", "large", "huge", "gargantuan", "colossal"]);
export function sizeRank(size) {
  return SIZES.indexOf(String(size ?? "").trim().toLowerCase());
}
export function defianceApplies({ ownSize, sourceSize, damage }) {
  const a = sizeRank(ownSize);
  const b = sizeRank(sourceSize);
  return Number(damage) > 0 && a >= 0 && b >= 0 && b > a;
}

/** Lucid Awakening's trigger: a failed save against a Dream or Sleep effect (and, from Block 2a, anything from a Dreamscape). */
export function lucidAwakeningApplies({ type, failed, traits, dreamscape = false }) {
  if (String(type ?? "") !== "save" || !failed) return false;
  // Q8 (Graham, 12 December 2026): any save a creature in a Dreamscape makes.
  if (dreamscape) return true;
  const list = (Array.isArray(traits) ? traits : String(traits ?? "").split(/[,;]/)).map((t) => String(t).trim().toLowerCase());
  return list.includes("dream") || list.includes("sleep");
}

/** Naruun: the immunity key for one creature's Fear effects. Null without a source to name. */
export function naruunKey(sourceUuid) {
  const s = String(sourceUuid ?? "").trim();
  // NO DOTS (0.1.1): the core keeps the record as an object in a flag, and
  // Foundry expands a dotted key into nested objects, so "fear:Actor.abc" was
  // written as {"fear:actor": {"abc": …}} and never found again (found live).
  return s ? `fear:${s.replace(/\./g, "_")}` : null;
}
export const NARUUN_SECONDS = 600;
/**
 * The creature a check was made against. The core's before-context carries
 * `sourceUuid`; its after-context does not, only the check (reactions/
 * reactions-workflow.mjs checkReactionsAfter). 0.1.0 read the after-context's
 * absent field and never recorded Naruun's immunity (found live, 0.1.1).
 */
export function checkSource(ctx = {}) {
  return String(ctx.sourceUuid || ctx.check?.sourceUuid || "").trim();
}
const hasTrait = (traits, t) => (Array.isArray(traits) ? traits : String(traits ?? "").split(/[,;]/)).map((x) => String(x).trim().toLowerCase()).includes(t);
export function isFearSave(ctx = {}) {
  return String(ctx.type ?? "") === "save" && hasTrait(ctx.traits, "fear");
}

/** A Focus ability's remaining use: Focus abilities have one (the core's Focus default). */
export function focusReady(item) {
  return Boolean(item) && Number(item.system?.usesValue ?? 0) > 0;
}

/* ------------------------------------------------------------------ */
/* Foundry halves                                                       */
/* ------------------------------------------------------------------ */

function helpers() {
  const h = globalThis.game?.trgPrime?.modules?.helpers;
  if (!h) throw new Error("Dreams & Shadows: TRG Prime's module helpers are not available.");
  return h;
}
const worldTime = () => Number(globalThis.game?.time?.worldTime ?? 0);
const own = (actor, name) => Array.from(actor?.items ?? []).find((i) => i.name === name && ["ability", "feat", "heritage"].includes(i.type)) ?? null;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const p = (html) => `<p style="margin:2px 0">${html}</p>`;

async function card(actor, title, lines, { whisperGM = false } = {}) {
  if (!lines.length) return null;
  const data = {
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="trg-prime trg-check-card"><header class="check-header"><div class="check-heading"><span class="check-actor">${esc(actor?.name)}</span><h3>${esc(title)}</h3></div></header>${lines.join("")}</div>`
  };
  if (whisperGM) data.whisper = ChatMessage.getWhisperRecipients("GM").map((u) => u.id);
  return ChatMessage.create(data);
}

/** An effect the module owns: tick boxes (`conditionals`) and a world-time end when it has one. */
export function effectData(key, { name, description, conditionals = [], seconds = 0, img = "icons/svg/aura.svg", extra = {} }) {
  const sys = { conditionals };
  if (seconds > 0 && Number.isFinite(seconds)) Object.assign(sys, { spellEffect: true, spellEffectEnd: Math.trunc(worldTime()) + Math.trunc(seconds) });
  return { name, img, description, changes: [], flags: { [SYSTEM_ID]: sys, [MODULE_ID]: { [SOURCE_FLAG]: key, ...extra } } };
}
const tickRow = (label, scope, value, when, { type = "circumstance", oneShot = false, auto = false } = {}) => ({ kind: "modifier", value, type, label, scope, auto, when, ...(oneShot ? { oneShot: true } : {}) });

async function replaceOwn(actor, key, data) {
  const old = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === key).map((e) => e.id);
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
  return helpers().createEffectsOn(actor, [data]);
}

/** Same-side characters on the scene (the campsite's users), the actor first. */
function campers(actor) {
  const tokens = Array.from(globalThis.canvas?.tokens?.placeables ?? []).filter((t) => t.actor && t.actor.type === "character");
  const mine = tokens.find((t) => t.actor.id === actor.id);
  const side = mine?.document?.disposition ?? 1;
  const out = new Map([[actor.id, actor]]);
  for (const t of tokens) if (t.document.disposition === side) out.set(t.actor.id, t.actor);
  return [...out.values()];
}

/** The result of one of Block 1's actions, applied. */
/*
 * The degree the card printed: `resolvedDegree`, after a degree upgrade or a
 * declared rung; `degree` is the raw roll's (core 3.683.0). 0.1.0 read `degree`
 * and could apply a different row from the one the card showed (0.1.1).
 */
export async function onActionResolvedB1({ actor, action, degree: rawDegree, resolvedDegree, targetActor, timeOption = null } = {}) {
  const degree = resolvedDegree ?? rawDegree;
  const key = String(action?.key ?? "");
  if (!actor || !ACTION_KEYS.includes(key) || !degree) return;
  const d = bookDegree(degree);
  const lines = [];
  const say = (t) => lines.push(p(t));
  const has = (name) => Boolean(own(actor, name));

  switch (key) {
    case "dsEstablishCover": {
      if (has("Borrowed Identity")) say("<em>Borrowed Identity: impersonating a creature whose voice you can reproduce with Mimicry takes 10 minutes rather than 1 hour.</em>");
      // BLOCK 7a (0.8.0): Falseface's 10 minutes and Supporting Papers' documents.
      if (has("Falseface")) say("<em>Falseface: Establish Cover takes 10 minutes rather than 1 hour; you may Disguise in the same 10 minutes (each resolved separately).</em>");
      if (has("Supporting Papers")) say("<em>Supporting Papers: with writing materials, you also create the identity's mundane supporting documents. A creature that actively investigates them must beat your Deception DC or the forgery DC.</em>");
      const n = coverBonus(d);
      if (n) {
        await replaceOwn(actor, key, effectData(key, {
          name: `Established Cover (+${n})`,
          description: `Establish Cover: +${n} circumstance bonus to Bluff and Disguise checks made specifically to maintain this identity, until it is exposed, deliberately abandoned or made obsolete. Delete this effect when that happens.`,
          conditionals: [tickRow("Established Cover", "Bluff and Disguise checks made specifically to maintain this identity", n, { checkTypes: ["skill"], subjects: ["deception"] })]
        }));
        say(`<strong>+${n} circumstance</strong> to Bluff and Disguise checks that maintain this identity: the <em>Established Cover</em> effect, ticked on the check. Delete it when the identity is exposed or abandoned.`);
      }
      if (d === "fumble") await card(actor, "Establish Cover — the flaw (GM only)", [p("The GM secretly decides the serious contradiction in this cover, which may be discovered when the identity is scrutinised.")], { whisperGM: true });
      break;
    }
    case "dsMingle": {
      const who = targetActor?.name ?? "the observer";
      if (d === "critical") {
        await replaceOwn(actor, key, effectData(key, {
          name: `Mingled (+2 vs ${who})`,
          description: `Mingle: +2 circumstance bonus to your first Stealth or Deception check against ${who} before you leave the crowd.`,
          conditionals: [tickRow("Mingle", `Your first Stealth or Deception check against ${who} before you leave the crowd`, 2, { checkTypes: ["skill"], subjects: ["stealth", "deception"] }, { oneShot: true })]
        }));
        say(`<strong>+2 circumstance</strong> to your first Stealth or Deception check against ${esc(who)}: ticked on the check.`);
      } else if (d === "partial") {
        await replaceOwn(actor, key, effectData(key, {
          name: `Mingled (+2 to evade ${who})`, seconds: 12,
          description: `Mingle (Partial): +2 circumstance bonus to your next check to Hide, Sneak, Shadow Target or otherwise evade ${who} before the end of your next turn.`,
          conditionals: [tickRow("Mingle", `Your next check to Hide, Sneak, Shadow Target or otherwise evade ${who}`, 2, { checkTypes: ["skill"], subjects: ["stealth"] }, { oneShot: true })]
        }));
        say(`<strong>+2 circumstance</strong> to your next check to evade ${esc(who)} before the end of your next turn: ticked on the check.`);
      } else if (d === "fumble" && targetActor) {
        await helpers().createEffectsOn(targetActor, [effectData(key, {
          name: `Watching ${actor.name} (+2)`,
          description: `Mingle (Fumble): +2 circumstance bonus to Perception checks made to locate or follow ${actor.name} until they leave the current crowd.`,
          conditionals: [tickRow("Mingle (Fumble)", `Perception checks to locate or follow ${actor.name} in this crowd`, 2, { checkTypes: ["skill"], subjects: ["perception"] })]
        })]);
        say(`${esc(targetActor.name)} gains <strong>+2 circumstance</strong> to locate or follow you until you leave the crowd.`);
      }
      break;
    }
    case "dsInterpretDream": {
      if (has("Dream Analyst")) {
        say("<em>Dream Analyst: the action took 1 minute. A record made within an hour of waking: +2 circumstance (tick it on the roll).</em>");
        if (d === "success") say("<strong>Dream Analyst:</strong> you also identify one significant feature that may help identify the source, as on a Critical.");
        if (d === "critical") say("<strong>Dream Analyst:</strong> if you have analysed another relevant dream, you may also learn whether the two share the same supernatural source, where the evidence allows.");
      }
      break;
    }
    case "dsFindTheSeam": {
      if (d === "critical") {
        await replaceOwn(actor, key, effectData(key, {
          name: "Found the Seam (+2)",
          description: "Find the Seam (Critical): +2 circumstance bonus to your next check made to interact with, enter, resist or navigate that boundary.",
          conditionals: [tickRow("Find the Seam", "Your next check to interact with, enter, resist or navigate the boundary you found", 2, {}, { oneShot: true })]
        }));
        say("<strong>+2 circumstance</strong> to your next check to interact with, enter, resist or navigate that boundary: ticked on the check.");
      }
      if (has("Seam Sense")) say("<em>Seam Sense: when a boundary has already alerted you, this took 1 minute.</em>");
      if (has("Oneiric Wayfinder")) say("<em>Oneiric Wayfinder: at a Dreamscape boundary this took 1 minute" + (d === "success" ? "; you also learn whether the boundary is stable or unstable and whether passage through it is currently possible" : "") + ".</em>");
      // Block 2b (Graham's Q5): what the degree reveals about the nearest marked boundary.
      await (await import("./shadows-workflow.mjs")).seamReport(actor, d);
      break;
    }
    case "dsSurveillance": {
      if (has("Case the Site") && (d === "success" || d === "critical")) {
        say(d === "success"
          ? "<strong>Case the Site:</strong> three useful pieces of information rather than two; one may be an observable security weakness."
          : "<strong>Case the Site:</strong> two subtle weaknesses, anomalies or unusual behaviours rather than one.");
        await replaceOwn(actor, key, effectData(key, {
          name: "Cased the Site (+2)", seconds: 86400,
          description: "Case the Site: +2 circumstance bonus to the first Deception, Stealth, Thievery or Climbing check within 24 hours that directly exploits the information you chose.",
          conditionals: [tickRow("Case the Site", "The first Deception, Stealth, Thievery or Climbing check that directly exploits what you learned", 2, { checkTypes: ["skill"], subjects: ["deception", "stealth", "thievery", "climbing"] }, { oneShot: true })]
        }));
        say("<strong>+2 circumstance</strong> to the first check within 24 hours that exploits the information you choose: ticked on the check.");
      }
      break;
    }
    case "dsShadowTarget": {
      if (d === "partial" && targetActor) {
        await helpers().createEffectsOn(targetActor, [effectData(key, {
          name: `Senses a follower (+2 vs ${actor.name})`,
          description: `Shadow Target (Partial): +2 circumstance bonus to the next attempt to detect ${actor.name} while the pursuit continues.`,
          conditionals: [tickRow("Shadow Target", `The next attempt to detect ${actor.name} following you`, 2, { checkTypes: ["skill"], subjects: ["perception"] }, { oneShot: true })]
        })]);
        say(`${esc(targetActor.name)} senses that something is wrong: <strong>+2 circumstance</strong> to its next attempt to detect you.`);
      }
      break;
    }
    case "dsSecureCampsite": {
      const chosen = timeOption?.key ?? timeOption ?? "shelter";
      const prepared = has("Prepared Expedition");
      const benefits = campsiteBenefits(d, chosen, { preparedExpedition: prepared });
      if (prepared) say("<em>Prepared Expedition: with suitable travelling equipment, this took 1 minute.</em>");
      if (benefits.length) {
        const rows = [];
        if (benefits.includes("shelter")) rows.push(tickRow("Shelter", "Exhaustion checks, saving throws and other checks caused by ordinary weather, temperature and exposure while resting here", 2, { checkTypes: ["save", "skill"] }));
        if (benefits.includes("security")) rows.push(tickRow("Security", "Perception checks to notice creatures or hazards approaching the camp while resting or keeping watch", 2, { checkTypes: ["skill"], subjects: ["perception"] }));
        const name = `Secured Campsite (${benefits.map((b) => b[0].toUpperCase() + b.slice(1)).join(" and ")})`;
        const users = campers(actor);
        for (const camper of users) await replaceOwn(camper, key, effectData(key, { name, description: "Secure Campsite: the benefits last until the group abandons the campsite. Delete this effect when you break camp.", conditionals: rows }));
        say(`<strong>${benefits.join(" and ")}</strong> for ${users.map((a) => esc(a.name)).join(", ")}: the <em>${esc(name)}</em> effect, ticked on the checks it covers. Delete it when you break camp.`);
      }
      break;
    }
    case "dsChartRoute": {
      const bonus = routeBonus(d, { mapmakersEye: has("Mapmaker's Eye") });
      if (has("Mapmaker's Eye")) say("<em>Mapmaker's Eye: a route you travelled or surveyed took 10 minutes" + (d === "success" ? "; this Success also records one significant hazard, bottleneck, shortcut or landmark, as a Critical does" : "") + ".</em>");
      else if (has("Prepared Expedition")) say("<em>Prepared Expedition: this took 30 minutes.</em>");
      if (bonus) {
        const route = await globalThis.foundry.applications.api.DialogV2.prompt({
          window: { title: "Chart Route — which route?" }, classes: ["trg-prime"],
          content: `<div class="trg-prime"><div class="form-group"><label>Route</label><input name="route" type="text" placeholder="e.g. Veyrun to the Hallowfen"></div></div>`,
          ok: { label: "Make the map", callback: (e, b) => String((b.form ?? b.closest?.("form"))?.elements?.namedItem?.("route")?.value ?? "").trim() },
          rejectClose: false
        }).catch(() => "");
        const label = route || "an unnamed route";
        await actor.createEmbeddedDocuments("Item", [{
          name: `Charted Route: ${label}`, type: "gear", img: "icons/sundries/documents/document-sealed-brown-red.webp",
          system: { quantity: 1, weight: 0, price: 0, description: `<p>A route map of <strong>${esc(label)}</strong>, made with Chart Route (${d}). A creature following the route with it gains a +${bonus} circumstance bonus to Sense Direction.</p>` },
          flags: { [SYSTEM_ID]: { conditionals: [tickRow("Charted Route", `Sense Direction checks while following ${label}`, bonus, { actions: ["senseDirection"] })] }, [MODULE_ID]: { [SOURCE_FLAG]: key } }
        }]);
        say(`The map <strong>Charted Route: ${esc(label)}</strong> is in your inventory: <strong>+${bonus} circumstance</strong> to Sense Direction while following it (tick it on the check, or hand the map to whoever navigates).`);
      }
      if (d === "fumble") await card(actor, "Chart Route — the error (GM only)", [p("The map contains an important error the mapmaker does not recognise. The GM decides where.")], { whisperGM: true });
      break;
    }
    case "dsJuryRig": {
      // GOOD ENOUGH! (Block 6): its own five results; a Success lasts until the next daily preparation.
      const goodEnough = has("Good Enough!");
      const seconds = goodEnough ? goodEnoughSeconds(d) : juryRigSeconds(d);
      if (goodEnough && d === "fumble") say("<strong>Good Enough!</strong> You fail to repair the item, but cause no further damage or consequence.");
      if (!seconds) break;
      const items = Array.from(actor.items ?? []).filter((i) => ["weapon", "armour", "shield", "gear", "equipment"].includes(i.type) && !i.getFlag(MODULE_ID, "juryRigged"));
      const options = items.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join("");
      const id = items.length ? await globalThis.foundry.applications.api.DialogV2.prompt({
        window: { title: "Jury-Rig — which item?" }, classes: ["trg-prime"],
        content: `<div class="trg-prime"><p class="hint">An item already Jury-Rigged cannot be again until properly repaired, so it is not listed.</p><div class="form-group"><label>Item</label><select name="item">${options}</select></div></div>`,
        ok: { label: "Repair it", callback: (e, b) => String((b.form ?? b.closest?.("form"))?.elements?.namedItem?.("item")?.value ?? "") },
        rejectClose: false
      }).catch(() => "") : "";
      const item = items.find((i) => i.id === id);
      if (!item) { say("No item chosen: apply the result by hand."); break; }
      if (seconds === Infinity) {
        say(`<strong>${esc(item.name)}</strong> is repaired normally.`);
        break;
      }
      if (seconds === "daily") {
        await item.setFlag(MODULE_ID, "juryRigged", { until: "daily" });
        await replaceOwn(actor, `${key}:${item.id}`, effectData(`${key}:${item.id}`, {
          name: `Jury-Rigged: ${item.name}`,
          description: `${item.name} functions normally until your next daily preparation (Good Enough!), then returns to its previous damaged state. It cannot be Jury-Rigged again until it has been properly repaired.`,
          extra: { juryRigDaily: true }
        }));
        say(`<strong>${esc(item.name)}</strong> functions normally <strong>until your next daily preparation</strong> (Good Enough!; the effect ends itself then). It cannot be Jury-Rigged again until properly repaired.`);
        break;
      }
      await item.setFlag(MODULE_ID, "juryRigged", { until: Math.trunc(worldTime()) + seconds });
      await replaceOwn(actor, `${key}:${item.id}`, effectData(`${key}:${item.id}`, {
        name: `Jury-Rigged: ${item.name}`, seconds,
        description: `${item.name} functions normally until this effect ends (${seconds === 3600 ? "1 hour" : "10 minutes"}), then returns to its previous damaged state. It cannot be Jury-Rigged again until it has been properly repaired.`
      }));
      say(`<strong>${esc(item.name)}</strong> functions normally${goodEnough ? " (Good Enough!)" : ""} for <strong>${seconds === 3600 ? "1 hour" : "10 minutes"}</strong> (the <em>Jury-Rigged</em> effect ends itself), then returns to its damaged state. It cannot be Jury-Rigged again until properly repaired: a successful Repair on it clears the mark.`);
      break;
    }
    default: break;
  }
  await card(actor, action?.name ?? key, lines);
}

/** A successful Repair clears a Jury-Rig mark: which item, asked when the actor has more than one marked. */
export async function onRepairResolvedB1({ actor, action, degree: rawDegree, resolvedDegree } = {}) {
  const degree = resolvedDegree ?? rawDegree;
  if (String(action?.key ?? "") !== "repair" || !actor) return;
  if (!["success", "critical"].includes(bookDegree(degree))) return;
  const marked = Array.from(actor.items ?? []).filter((i) => i.getFlag?.(MODULE_ID, "juryRigged"));
  if (!marked.length) return;
  for (const item of marked) await item.unsetFlag(MODULE_ID, "juryRigged");
  await card(actor, "Repair", [p(`Properly repaired: ${marked.map((i) => esc(i.name)).join(", ")} may be Jury-Rigged again.`)]);
}

/* Goblin Defiance --------------------------------------------------- */

const DEFIANCE_FLAG = "goblinDefiance";

/** Offered on the damaged Goblin's own client (askReactor), once per blow. */
export async function onDamageAppliedB1({ actor, amount, sourceUuid } = {}) {
  if (!actor || !(amount > 0) || !sourceUuid) return;
  if (!globalThis.game?.users?.activeGM?.isSelf) return; // asked once, by the acting GM, of the Goblin's owner
  const item = own(actor, "Goblin Defiance");
  if (!item || !focusReady(item)) return;
  const source = await globalThis.fromUuid(sourceUuid).catch(() => null);
  const sourceActor = source?.actor ?? (source?.documentName === "Actor" ? source : null);
  if (!sourceActor || sourceActor.id === actor.id) return;
  if (!defianceApplies({ ownSize: actor.system?.identity?.size, sourceSize: sourceActor.system?.identity?.size, damage: amount })) return;
  await helpers().askReactor(actor, {
    title: "Goblin Defiance",
    content: `<p><strong>${esc(sourceActor.name)}</strong> is larger than you and has just hurt you. Use Goblin Defiance (0 AP, Focus)? +${defianceBonus(Boolean(own(actor, "Spiteful Defiance")))} circumstance to Attack checks against it until the end of your next turn${own(actor, "Spiteful Defiance") ? ", and +2 damage on your first hit on it (Spiteful Defiance)" : ""}.</p>`,
    step: "ds-goblin-defiance",
    data: { actorUuid: actor.uuid, sourceUuid: sourceActor.uuid, sourceName: sourceActor.name }
  });
}

/**
 * The reaction's own step, run on the Goblin's owner's client. The core calls
 * a step as `run(actor, answer, data)` (reactions/reaction-ask-workflow.mjs
 * runStep); 0.1.0 read `data` from the first argument and never ran (found
 * live, 0.1.1).
 */
export async function goblinDefianceStep(reactor, answer, { actorUuid, sourceUuid, sourceName } = {}) {
  const actor = actorUuid ? await globalThis.fromUuid(actorUuid) : reactor;
  const item = own(actor, "Goblin Defiance");
  if (!actor || !item || !focusReady(item)) return null;
  await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
  const combat = globalThis.game?.combat;
  const now = combat ? { combatId: combat.id, round: combat.round, turn: combat.turn } : null;
  // SPITEFUL DEFIANCE (Block 6): +2 rather than +1, and +2 damage on the first hit on that creature.
  const spiteful = Boolean(own(actor, "Spiteful Defiance"));
  const bonus = defianceBonus(spiteful);
  await replaceOwn(actor, `ds-goblin-defiance`, effectData("ds-goblin-defiance", {
    name: `Goblin Defiance (+${bonus} AB vs ${sourceName})`, seconds: now ? 0 : 12,
    description: `Goblin Defiance: +${bonus} circumstance bonus to AB against ${sourceName} until the end of your next turn.${spiteful ? ` Spiteful Defiance: +2 base damage on your first successful Strike against ${sourceName} in that time.` : ""}`,
    conditionals: [
      tickRow("Goblin Defiance", `Attack checks against ${sourceName}`, bonus, { checkTypes: ["attack"], targetUuids: [sourceUuid] }, { auto: true }),
      ...(spiteful ? [spitefulDamageRow(sourceUuid, sourceName)] : [])
    ],
    extra: { [DEFIANCE_FLAG]: now }
  }));
  await card(actor, "Goblin Defiance", [p(`Fear turns to indignation: <strong>+${bonus} circumstance</strong> to Attack checks against <strong>${esc(sourceName)}</strong> until the end of your next turn${spiteful ? ", and <strong>+2 damage</strong> on your first hit on it (Spiteful Defiance)" : ""}. Focus spent.`)]);
  return true;
}

/**
 * "Until the end of your next turn": the effect goes at the end of the
 * Goblin's first turn that is not the turn it was gained in.
 */
export function defianceEnds(granted, ended) {
  if (!granted) return true;
  if (!ended || ended.combatId !== granted.combatId) return true;
  return !(ended.round === granted.round && ended.turn === granted.turn);
}
export async function onTurnEndedB1({ actor, combatant, combat } = {}) {
  if (!actor) return;
  const effects = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(MODULE_ID, SOURCE_FLAG) === "ds-goblin-defiance");
  // The turn that ENDED: the core fires this after the combat has advanced (found live, 0.9.0).
  const ended = combat ? { combatId: combat.id, ...endedTurnOf({ round: combat.round, turn: combat.turn, index: Array.from(combat.turns ?? []).findIndex((t) => t.id === combatant?.id) }) } : null;
  const gone = effects.filter((e) => defianceEnds(e.getFlag(MODULE_ID, DEFIANCE_FLAG), ended)).map((e) => e.id);
  if (gone.length && actor.isOwner) await actor.deleteEmbeddedDocuments("ActiveEffect", gone);
}

/* Lucid Awakening and Naruun: check reactions ----------------------- */

export const B1_CHECK_REACTIONS = Object.freeze({
  "ds-lucid-awakening": {
    async after(ctx) {
      const item = own(ctx.actor, "Lucid Awakening");
      const dreamscape = Boolean(ctx.actor?.getFlag?.(MODULE_ID, "dream")?.sceneId);
      if (!item || !focusReady(item) || !lucidAwakeningApplies({ ...ctx, dreamscape })) return null;
      const out = await helpers().askReactor(ctx.actor, {
        title: "Lucid Awakening",
        content: `<p>You failed a saving throw ${dreamscape ? "within a Dreamscape" : "against a Dream or Sleep effect"}. Use Lucid Awakening (reaction, Focus) to reroll it and use the new result?</p>`,
        step: "ds-lucid-awakening-spend",
        data: { actorUuid: ctx.actor.uuid }
      });
      if (out?.answer !== "yes") return null;
      // FORTRESS OF SELF (Block 6): +2 circumstance on the reroll (core 3.721.53, C9), and a Critical keeps the use.
      if (own(ctx.actor, "Fortress of Self")) {
        await (await import("./block6-workflow.mjs")).markFortressReroll(ctx.actor);
        return { reroll: true, label: "Lucid Awakening", modifiers: [{ ...FORTRESS_ROW }], line: "Lucid Awakening: your consciousness recoils from the intrusion. The save is rerolled with Fortress of Self's +2; on a Critical or Heroic, Lucid Awakening is not expended." };
      }
      return { reroll: true, label: "Lucid Awakening", line: "Lucid Awakening: your consciousness recoils from the intrusion. The save is rerolled; the new result stands." };
    }
  },
  "ds-naruun": {
    async before(ctx) {
      if (!isFearSave(ctx) || !own(ctx.actor, "Naruun")) return null;
      const key = naruunKey(checkSource(ctx));
      if (!key) return null;
      const why = await helpers().temporaryImmunityRefusal(ctx.actor, key);
      if (!why) return null;
      return { declare: "success", line: `Naruun: immune to this creature's Fear effects for now (${why.replace(/^.*for /, "").replace(/\.\s*$/, "")} left), after succeeding against it. The GM removes anything the effect would still lay on a Success.` };
    },
    async after(ctx) {
      if (!isFearSave(ctx) || !ctx.succeeded || !own(ctx.actor, "Naruun")) return null;
      const key = naruunKey(checkSource(ctx));
      if (key) await helpers().grantTemporaryImmunity(ctx.actor, key, NARUUN_SECONDS);
      return null;
    }
  }
});

export const B1_REACTION_STEPS = Object.freeze({
  "ds-goblin-defiance": goblinDefianceStep,
  "ds-lucid-awakening-spend": async (reactor, answer, { actorUuid } = {}) => {
    const actor = actorUuid ? await globalThis.fromUuid(actorUuid) : reactor;
    const item = own(actor, "Lucid Awakening");
    if (!item || !focusReady(item)) return null;
    await item.update({ "system.usesValue": Math.max(0, Number(item.system.usesValue) - 1) });
    return true;
  }
});
