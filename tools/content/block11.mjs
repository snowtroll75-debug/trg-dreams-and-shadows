/**
 * Dreams & Shadows — Block 11 (0.15.0): Chapter 9, Magical Items. 18 runes, 4
 * specific armours and shields, 5 specific weapons, 20 wondrous items, 11
 * consumables.
 *
 * Every name, level, price, usage line, weight, Activate line and sentence comes
 * from book-text-block11.json, cut from the book by extract-book-block11.py;
 * nothing is retyped. The runes' registration and the use buttons' work are read
 * from module/block11.mjs, so the pack and the module cannot disagree.
 *
 * Audit and Graham's rulings (16 December 2026): docs/blocks/BLOCK11_AUDIT.md.
 *   Q1  core 3.721.64: 1/minute and 1/hour activations on the world clock
 *   Q2  a Use button places the printed bonus, as an offer, for its time
 *   Q3  a reaction that moves or repositions: a button and a card, moved by hand
 *   Q4  Bastion of the Waking Self is offered on the save
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SYSTEM_ID, MODULE_ID, SOURCE, stableId, html, conditional } from "./builders.mjs";
import { WEAPONS_B10, ARMOUR_B10, gp, pounds } from "./block10.mjs";
import { RUNES_B11, USES_B11, REFLECTED_GEAR_ITEMS } from "../../module/block11.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BOOK_B11 = JSON.parse(fs.readFileSync(path.join(HERE, "book-text-block11.json"), "utf8"));

const STATS = { coreVersion: "14", systemId: SYSTEM_ID, systemVersion: "3.721.64", createdTime: 1789000000000, modifiedTime: 1789000000000, lastModifiedBy: null };
const SMALL = new Set(["of", "the", "and", "a"]);
/** "HUNTSMAN'S MOON" → "Huntsman's Moon"; "MIRROR-BREAK WARD" → "Mirror-Break Ward". */
export const title = (s) => String(s).toLowerCase().split(" ")
  .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.replace(/(^|-)([a-z])/g, (m, p, c) => p + c.toUpperCase())))
  .join(" ").replace(/'S\b/g, "'s");
/** "DREAM INVESTED WARDING" → "Dream, Invested, Warding". */
const traitsOf = (line) => String(line ?? "").split(/\s+/).filter(Boolean).map((t) => t.charAt(0) + t.slice(1).toLowerCase()).join(", ");
const entryOf = (section, name) => {
  const e = BOOK_B11[section].find((x) => x.name === name);
  if (!e) throw new Error(`book-text-block11.json has no ${section} / ${name}`);
  return e;
};
/** The card: usage, Activate line, the italic line, the rules text, and what the sheet does. */
function card(e, sheet = "", extra = []) {
  const head = [`Usage ${e.usage}${e.weight && e.weight !== "-" ? `; Weight ${e.weight}` : ""}.`];
  if (e.activate) head.push(`Activate ${e.activate}.`);
  return html([...head, ...(e.flavour ? [`<em>${e.flavour}</em>`] : []), ...(e.stats ? [`Statistics: ${e.stats}.`] : []), ...e.paragraphs, ...extra, ...(sheet ? [`On the sheet: ${sheet}`] : [])].join("\n\n"));
}
const base = (id, name, type, img, system, flags = {}) => ({
  _id: id, name, img, type, system: { ...system, source: SOURCE }, effects: [], folder: null, sort: 0, ownership: { default: 0 },
  flags: { [SYSTEM_ID]: { ...flags } }, _stats: { ...STATS }
});
const mod = (value, type, label, scope, when, extra = {}) => conditional({ kind: "modifier", value, type, label, scope, auto: false, when, ...extra });
const useOf = (key) => {
  const u = USES_B11[key];
  if (!u) throw new Error(`USES_B11 has no ${key}`);
  return { kind: "use", automation: `dsB11:${key}`, activation: u.activation, frequency: u.frequency, label: u.label };
};
const reflected = (name) => (REFLECTED_GEAR_ITEMS.includes(name) ? { [MODULE_ID]: { reflectedGear: true } } : {});

/* ------------------------------------------------------------------ */
/* Runes as pack items                                                   */
/* ------------------------------------------------------------------ */

export const RUNE_ITEMS_B11 = RUNES_B11.map((rune) => {
  const section = rune.on.includes("weapon") ? "weaponRunes" : "armourRunes";
  const e = entryOf(section, rune.name.toUpperCase());
  if (e.level !== rune.level || e.price !== rune.price) throw new Error(`${rune.name}: the registration and the book disagree on level or price`);
  return base(stableId(`ds-rune:${rune.name}`), rune.name, "gear", "icons/svg/book.svg", {
    quantity: 1, weight: 0, price: e.price, equipped: false, invested: false, hp: { value: 0, max: 0 },
    traits: traitsOf(e.traits), description: card(e, rune.note),
    slot: "", uses: 0, itemSize: "medium", itemLevel: e.level, heldHands: 0, formulae: "", spellbookContainer: false
  }, { rune: { key: rune.key, tier: 1, on: [...rune.on], automation: rune.declares?.action ? "action" : rune.declares?.conditionals ? "conditional" : "event" } });
});

/* ------------------------------------------------------------------ */
/* Specific armour, shields and weapons                                   */
/* ------------------------------------------------------------------ */

const ROMAN = ["I", "II", "III"];
const stat = (line, key) => { const m = new RegExp(`${key} ([+-]?\\d+)`).exec(line); return m ? Number(m[1]) : null; };
/** "Traits Discreet, Potency I." off the printed statistics line. */
function printedTraits(stats) {
  const m = /Traits (.+?)\.?$/.exec(stats);
  return m ? m[1].split(",").map((t) => t.trim()).filter(Boolean) : [];
}
function potencyOf(traits) {
  const p = traits.find((t) => /^Potency (I{1,3})$/.test(t));
  return p ? ROMAN.indexOf(/^Potency (I{1,3})$/.exec(p)[1]) + 1 : 0;
}
/** The Chapter 6 base each specific item is built on (the core's Light Steel Shield for the Shield). */
const LIGHT_STEEL_SHIELD = {
  name: "Light Steel Shield", type: "shield", img: "systems/trg-prime/assets/shields/light-steel-shield.png",
  system: { quantity: 1, weight: 6, price: 20, equipped: false, invested: false, hp: { value: 12, max: 12 }, traits: "", description: "", dr: 0, hardness: 0, brokenThreshold: 0, proficiency: "", penalty: -1, defenceBonus: 1, category: "light", metal: true, itemLevel: 0, shieldBashDamage: "1d4", shieldBashFumbleDC: 6, shieldBashDamageType: "bludgeoning" },
  flags: {}
};
const BASES = { "Concealed Jack": null, "Scout Harness": null, "Hidden Mail": null, "Light Steel Shield": LIGHT_STEEL_SHIELD };
const baseOf = (name) => BASES[name] ?? [...ARMOUR_B10, ...WEAPONS_B10].find((d) => d.name === name) ?? null;

/** Which base each entry names ("This Concealed Jack is …", "Light Steel Shield; DB 3 …", "Lynxaran Huntblade; AB +1 …"). */
export const SPECIFIC_BASES = Object.freeze({
  "COAT OF THE UNWRITTEN NAME": "Concealed Jack", "HARNESS OF THE LAST LEDGE": "Scout Harness",
  "MAIL OF THE SECOND WITNESS": "Hidden Mail", "SHIELD OF THE UNYIELDING IMAGE": "Light Steel Shield",
  "HUNTSMAN'S MOON": "Lynxaran Huntblade", "ROOK'S DEBT": "Roosthook", "THE ARCHIVIST'S LAST WORD": "Memory Staff",
  "THE GUTTER KING": "Gutterfang", "VESPER'S THORN": "Stiletto"
});
const USE_KEY = {
  "COAT OF THE UNWRITTEN NAME": "coatOfTheUnwrittenName", "HARNESS OF THE LAST LEDGE": "harnessOfTheLastLedge",
  "MAIL OF THE SECOND WITNESS": "mailOfTheSecondWitness", "SHIELD OF THE UNYIELDING IMAGE": "shieldOfTheUnyieldingImage",
  "HUNTSMAN'S MOON": "huntsmansMoon", "ROOK'S DEBT": "rooksDebt", "THE GUTTER KING": "theGutterKing"
};
const SPECIFIC_SHEET = {
  "COAT OF THE UNWRITTEN NAME": "a Concealed Jack with Potency I. +2 status is offered on Bluff and Disguise to maintain your selected cover identity; its Use changes the coat's colour (Command, 1 AP, 1/hour).",
  "HARNESS OF THE LAST LEDGE": "a Scout Harness with Potency I. The harness's +1 item to prevent a fall on a rope is still offered; its Use (Reaction, 1/hour) posts the arrested fall.",
  "MAIL OF THE SECOND WITNESS": "Hidden Mail with Potency II. Its Use (Reaction, 1/minute) posts the removed Flat-Footed; adjust it by hand.",
  "SHIELD OF THE UNYIELDING IMAGE": "a Light Steel Shield with Potency II. Its Use (Reaction, 1/minute) posts the shortened Flat-Footed; adjust it by hand.",
  "HUNTSMAN'S MOON": "a Lynxaran Huntblade with Potency I. Its Use (1 AP, 1/hour) marks the targeted creature for 10 minutes: your first hit each round on it with the blade has +2 base damage.",
  "ROOK'S DEBT": "a Roosthook with Potency I. After a thrown hit, its Use (0 AP, 1/minute) designates the targeted creature and offers +2 circumstance on your first Perception check to locate it.",
  "THE ARCHIVIST'S LAST WORD": "a Memory Staff with Potency I. When a creature attempts a Fundamental Shape the Dream while you are Lucid, you are asked whether to Resist Shaping without Dream Authority (Reaction, 1/hour). May be used through Reflected Gear.",
  "THE GUTTER KING": "a Gutterfang with Potency I. After a successful Trip, its Use (0 AP, 1/minute) posts the Step; move the token by hand.",
  "VESPER'S THORN": "a Stiletto with Potency I. A hit while you were Hidden from the target is offered +2d6 mental (1/minute; secondary, no separate Critical Injury)."
};
const SPECIFIC_CONDITIONALS = {
  "COAT OF THE UNWRITTEN NAME": [mod(2, "status", "Coat of the Unwritten Name", "Bluff and Disguise checks to maintain your selected cover identity (chosen after a successful Establish Cover; until the cover is abandoned or exposed)", { checkTypes: ["skill"], actions: ["bluff", "disguise"] })],
  "HARNESS OF THE LAST LEDGE": [mod(1, "item", "Harness of the Last Ledge", "a check or save made specifically to prevent a fall while attached to a rope, climbing line or fixed anchor", { checkTypes: ["skill", "save"] })]
};

function specificItem(section, e) {
  const baseName = SPECIFIC_BASES[e.name];
  const src = baseOf(baseName);
  if (!src) throw new Error(`no base for ${e.name}: ${baseName}`);
  const name = title(e.name);
  const traits = printedTraits(e.stats);
  const potency = potencyOf(traits);
  const system = structuredClone(src.system);
  system.price = e.price;
  system.itemLevel = e.level;
  system.weight = pounds(e.weight) || system.weight;
  system.quality = system.quality ?? "standard";
  system.runes = potency ? `Potency ${ROMAN[potency - 1]}` : "";
  system.superiorTraits = "";
  system.traits = traits.join(", ");
  if (src.type === "armour" || src.type === "shield") {
    const hp = stat(e.stats, "HP");
    if (hp !== null) system.hp = { value: hp, max: hp };
    const dr = stat(e.stats, "DR");
    if (dr !== null) system.dr = dr;
    const acp = stat(e.stats, "ACP");
    if (acp !== null) system.penalty = acp;
    if (src.type === "armour") {
      const maxDex = stat(e.stats, "MAX DEX");
      if (maxDex !== null) system.maxDexBonus = maxDex;
    } else {
      // A shield's printed DB includes the potency rune's raise (the core specific-items shape).
      const db = stat(e.stats, "DB");
      if (db !== null) system.defenceBonus = Math.max(1, db - potency);
    }
  } else {
    const fdc = stat(e.stats, "FDC");
    if (fdc !== null) system.fumbleDC = fdc;
  }
  system.description = card(e, SPECIFIC_SHEET[e.name]);
  const runes = potency ? [{ key: "potency", label: "Potency", tier: potency, printed: `Potency ${ROMAN[potency - 1]}` }] : [];
  const flags = {
    specificItem: { runes, runeText: system.runes, traits, quality: system.quality, material: "", printedItemBonus: potency },
    ...(SPECIFIC_CONDITIONALS[e.name] ? { conditionals: SPECIFIC_CONDITIONALS[e.name] } : {}),
    ...(USE_KEY[e.name] ? { wondrous: { base: "", tier: "", slotInferred: false, activate: e.activate, frequency: "", noInvestment: false, abilities: [useOf(USE_KEY[e.name])] } } : {})
  };
  const doc = base(stableId(`ds-specific:${name}`), name, src.type, src.img, system, flags);
  Object.assign(doc.flags, reflected(name));
  return doc;
}

export const SPECIFIC_ITEMS_B11 = [
  ...BOOK_B11.specificArmour.map((e) => specificItem("specificArmour", e)),
  ...BOOK_B11.specificWeapons.map((e) => specificItem("specificWeapons", e))
];

/* ------------------------------------------------------------------ */
/* Wondrous items                                                        */
/* ------------------------------------------------------------------ */

const SLOT = { "worn mask": "head", "worn circlet": "head", "worn cloak": "shoulders", "worn gloves": "hands", "worn ring": "ring", worn: "" };
const WONDROUS_USE = {
  "BELL OF THE EMPTY BED": "bellOfTheEmptyBed", "BOTTLE OF THE LAST ECHO": "bottleOfTheLastEcho",
  "CANDLESTAND OF THE SECOND WATCH": "candlestandOfTheSecondWatch", "CLOAK OF THE EMPTY CORRIDOR": "cloakOfTheEmptyCorridor",
  "CROWN OF THE UNWRITTEN LAW": "crownOfTheUnwrittenLaw", "DREAMKEEPER'S THIMBLE": "dreamkeepersThimble",
  "INKSTONE OF THE SHARED ACCOUNT": "inkstoneOfTheSharedAccount", "MASK OF THE FAMILIAR STRANGER": "maskOfTheFamiliarStranger",
  "ORRERY OF THE FRACTURED WORLDS": "orreryOfTheFracturedWorlds", "PENDANT OF THE RESERVED THOUGHT": "pendantOfTheReservedThought",
  "RING OF THE QUIET EXIT": "ringOfTheQuietExit", "ROPE OF THE REMEMBERED CLIMB": "ropeOfTheRememberedClimb",
  "SANDGLASS OF THE WAKING HOUR": "sandglassOfTheWakingHour", "SEAL OF THE CLOSED ARCHIVE": "sealOfTheClosedArchive"
};
/** The items whose bonus is always there while held or worn: an offer on the check (R3). */
const WONDROUS_CONDITIONALS = {
  "ABACUS OF IMPOSSIBLE DISTANCE": [mod(2, "status", "Abacus of Impossible Distance", "Find the Seam that the abacus's measurements directly assist", { checkTypes: ["skill", "specialist"], actions: ["dsFindTheSeam"] })],
  "COMPASS OF THE FAMILIAR SKY": [mod(3, "status", "Compass of the Familiar Sky", "The normal navigation check on a Dream Route to a destination you have previously visited (Follow the Dream)", { checkTypes: ["skill", "specialist"] })],
  "GLOVES OF THE PATIENT MECHANISM": [mod(2, "status", "Gloves of the Patient Mechanism", "The first Pick a Lock or Disable Device against a mundane lock or device within 10 minutes of examining it for at least 1 minute", { checkTypes: ["skill"], actions: ["pickLock", "disableADevice"] })]
};
const WONDROUS_SHEET = {
  "ABACUS OF IMPOSSIBLE DISTANCE": "+2 status is offered on Find the Seam that the abacus assists; the 1-minute comparison is the card's.",
  "BELL OF THE EMPTY BED": "its Use (Engage 1 AP, 1/hour) posts the signal; the sleeper's Wake Yourself is theirs.",
  "BOTTLE OF THE LAST ECHO": "its Use (Engage 1 minute, 1/hour) records the Echo; replaying it is the card's.",
  "BRACELET OF THE WAKING PULSE": "invested and worn before you entered the Dreamscape, Nightmare Backlash's mental damage to you is reduced by 2d6 once a day, on its own.",
  "BROOCH OF THE UNFINISHED SENTENCE": "a Fumble on a Mental or Concentrate skill check under Mental Static's penalty is offered a reroll (Reaction, 1/hour); the new result stands.",
  "CANDLESTAND OF THE SECOND WATCH": "its Use (Engage 1 minute, 1/day) offers +2 status on Perception to notice approaching creatures for 8 hours.",
  "CLOAK OF THE EMPTY CORRIDOR": "its Use (Command 1 AP, 1/hour) marks the 10 minutes; the silhouette is the card's.",
  "COMPASS OF THE FAMILIAR SKY": "+3 status is offered on dream-route navigation to a destination you have visited.",
  "CROWN OF THE UNWRITTEN LAW": "its Use (Contemplative 2 AP, 1/day) is Shape the Dream, Fundamental, on a Dream Law, without Dream Authority; it lasts no more than 1 minute. May be used through Reflected Gear.",
  "DREAMKEEPER'S THIMBLE": "its Use (Engage 1 minute, 1/day) offers +2 status on one Interpret Dream check within 24 hours.",
  "GLOVES OF THE PATIENT MECHANISM": "+2 status is offered on Pick a Lock and Disable Device after examining the mechanism.",
  "INKSTONE OF THE SHARED ACCOUNT": "its Use (Engage 10 minutes, 1/hour) offers +2 status on the next Recall Knowledge to interpret the discrepancies within 1 hour.",
  "LANTERN OF THE FAR THRESHOLD": "its Use (Command 2 AP, 1/day) casts Lantern Across the Seam as an innate spell at the item's level.",
  "MASK OF THE FAMILIAR STRANGER": "its Use (Command 1 AP, 1/day) offers +2 status on Disguise as a generic member of a population for 1 hour.",
  "ORRERY OF THE FRACTURED WORLDS": "its Use (Contemplative 1 minute, 1/day) marks the 10 minutes and offers +4 status on one Find the Seam.",
  "PENDANT OF THE RESERVED THOUGHT": "its Use (Contemplative 1 minute, 1/day) offers +3 resistance on Will saves against extraction of the protected subject for 8 hours.",
  "RING OF THE QUIET EXIT": "its Use (Reaction, 1/hour) posts the moved arrival; place the token by hand.",
  "ROPE OF THE REMEMBERED CLIMB": "its Use (Command 1 AP, 1/hour) offers +2 status on Climbing to retrace the route for 1 hour.",
  "SANDGLASS OF THE WAKING HOUR": "its Use (Engage 1 AP, 1/day) marks the 8 hours it measures.",
  "SEAL OF THE CLOSED ARCHIVE": "its Use (Engage 1 minute, 1/day) marks the 24-hour seal."
};
/** The Lantern: Lantern Across the Seam (Chapter 8, PP 8) as an innate spell at the item's level. */
const LANTERN_SPELL = { kind: "spell", spell: "Lantern Across the Seam", frequency: "daily", label: "Lantern of the Far Threshold", castAP: 2, note: "Command (2 AP), 1/day; the item's level sets any item-based check or DC; Sustain up to 1 minute" };

export const WONDROUS_B11 = BOOK_B11.wondrous.map((e) => {
  const name = title(e.name);
  const abilities = [];
  if (WONDROUS_USE[e.name]) abilities.push(useOf(WONDROUS_USE[e.name]));
  if (e.name === "LANTERN OF THE FAR THRESHOLD") abilities.push(LANTERN_SPELL);
  const held = /^held/i.test(e.usage);
  const doc = base(stableId(`ds-wondrous:${name}`), name, "gear", "icons/svg/item-bag.svg", {
    quantity: 1, weight: pounds(e.weight), price: e.price, equipped: false, invested: false, hp: { value: 0, max: 0 },
    traits: traitsOf(e.traits), description: card(e, WONDROUS_SHEET[e.name] ?? ""),
    slot: SLOT[e.usage] ?? "", uses: 0, itemSize: "medium", itemLevel: e.level,
    heldHands: held ? Number((/held in (\d)/.exec(e.usage) ?? [])[1] ?? 1) : 0, formulae: "", spellbookContainer: false
  }, {
    wondrous: { base: "", tier: "", slotInferred: Boolean(SLOT[e.usage]), activate: e.activate, frequency: "", abilities },
    ...(WONDROUS_CONDITIONALS[e.name] ? { conditionals: WONDROUS_CONDITIONALS[e.name] } : {})
  });
  Object.assign(doc.flags, reflected(name));
  return doc;
});

/* ------------------------------------------------------------------ */
/* Consumables                                                          */
/* ------------------------------------------------------------------ */

const grant = (label, value, scope, when, { oneShot = false, bonusType = "status" } = {}) => ({ kind: "modifier", value, bonusType, label, scope, when, auto: false, oneShot });
const scoped = (label, ...grants) => ({ kind: "conditional", label, target: "self", grants });
const note = (line) => ({ kind: "note", text: line });

/** Each consumable's effect, in the core's consumable shape (Q2: the bonus is offered for its time). */
const CONSUMABLE_EFFECTS = {
  "ASH OF THE KNOWN ROAD": { duration: "1 hour", effects: [scoped("Ash of the Known Road", grant("Ash of the Known Road", 2, "Sense Direction to retrace the route you scattered the ash on", { checkTypes: ["skill"], actions: ["senseDirection"] }))] },
  "BEAD OF THE RETURNING NAME": { duration: "1 round", effects: [scoped("Bead of the Returning Name", grant("Bead of the Returning Name", 3, "Your next Wake Yourself check or saving throw before the end of your next turn", { checkTypes: ["save", "skill"] }, { oneShot: true })), note("Crushed while Lucid in a Dreamscape entered through Mental or Projected Entry. It creates no Exit and releases no Trapped Mind; it is consumed either way.")] },
  "DRAUGHT OF THE UNFRACTURED MIND": { duration: "10 minutes", effects: [scoped("Draught of the Unfractured Mind", grant("Draught of the Unfractured Mind", 2, "Will saves against Mental effects originating from Psychic Disturbances", { checkTypes: ["save"], subjects: ["will"] }, { bonusType: "resistance" }))] },
  "DUST OF THE SECOND SHADOW": { duration: "1 minute", effects: [scoped("Dust of the Second Shadow", grant("Dust of the Second Shadow", 2, "Find the Seam begun immediately after scattering the dust (it takes 1 minute instead of 10)", { checkTypes: ["skill", "specialist"], actions: ["dsFindTheSeam"] }, { oneShot: true })), note("For 1 minute the dust highlights an active Shadescape Boundary's visible shadow distortions in the 5-foot space. It does not open or close a boundary or reveal its destination.")] },
  "GLASS OF A SINGLE MOMENT": { duration: "1 minute", effects: [scoped("Glass of a Single Moment", grant("Glass of a Single Moment", 3, "One Study Target check against the visible object you selected within 30 feet", { checkTypes: ["skill"], actions: ["studyTarget"] }, { oneShot: true }))] },
  "OIL OF THE UNBROKEN THREAD": { duration: "1 hour", effects: [note("A mundane rope or climbing line up to 100 feet gains +5 status to its HP and +2 status to DR against physical damage for 1 hour (the rope's own numbers, by hand). No load capacity; no repair. The bonuses expire normally even as Reflected Gear.")] },
  "PETAL OF THE WAKING STAR": { effects: [note("Carried, not used: when you fail a Nightmare Backlash Will save, you are asked whether to crush it and reroll, keeping the better result. Using it here spends it for nothing.")] },
  "PHIAL OF LUCID GLASS": { duration: "8 hours", effects: [scoped("Phial of Lucid Glass", grant("Phial of Lucid Glass", 4, "Your first Test the Dream after entering a supernatural Dreamscape (the effect ends after it, successful or not)", { checkTypes: ["skill"], subjects: ["mentalFocus"] }, { oneShot: true }))] },
  "POTION OF THE SECOND BREATH": { duration: "8 hours", effects: [note("The first Nightmare Backlash you suffer in the next 8 hours deals 10 less mental damage (minimum 0), on its own; the effect then ends. Dream Defeat, the other consequences and the lost sleep stand.")] },
  "THREAD OF THE LAST DOOR": { duration: "10 minutes", effects: [scoped("Thread of the Last Door", grant("Thread of the Last Door", 4, "Checks to navigate back to the functioning Exit you identified in this Dreamscape", { checkTypes: ["skill", "specialist"] }))] },
  "WAX OF THE TRUE IMPRESSION": { effects: [scoped("Wax of the True Impression", grant("Wax of the True Impression", 2, "One Crafting or Culture check comparing the impression with another physical example", { checkTypes: ["skill"], subjects: ["crafting", "culture"] }, { oneShot: true }))] }
};
const CONSUMABLE_SHEET = {
  "PETAL OF THE WAKING STAR": "kept in your inventory; a failed Nightmare Backlash save asks whether to crush it.",
  "POTION OF THE SECOND BREATH": "drunk, its 8-hour effect is read by the next Nightmare Backlash, which takes 10 off the damage and ends it.",
  "BEAD OF THE RETURNING NAME": "crushed, +3 status is offered on your next Wake Yourself before the end of your next turn. May be used through Reflected Gear (the real bead is spent).",
  "THREAD OF THE LAST DOOR": "used, +4 status is offered on checks to navigate back to the Exit for 10 minutes. May be used through Reflected Gear (the real cord is spent)."
};

export const CONSUMABLES_B11 = BOOK_B11.consumables.map((e) => {
  const name = title(e.name);
  const hands = Number((/held in (\d)/.exec(e.usage) ?? [])[1] ?? 1);
  const effect = CONSUMABLE_EFFECTS[e.name];
  const doc = base(stableId(`ds-consumable:${name}`), name, "consumable", "icons/svg/item-bag.svg", {
    quantity: 1, weight: pounds(e.weight), price: e.price, equipped: false, invested: false, hp: { value: 0, max: 0 },
    traits: traitsOf(e.traits), description: card(e, CONSUMABLE_SHEET[e.name] ?? ""),
    uses: { value: 1, max: 1 }, activation: e.activate.replace(/; Trigger .*$/, ""), itemLevel: e.level
  }, {
    consumable: { kind: "other", costColumn: "consumable", hands, traitOmitsConsumable: false, ...(effect ? { effect: { label: name, ...effect } } : {}) }
  });
  Object.assign(doc.flags, reflected(name));
  return doc;
});

export const NAMES_B11 = Object.freeze({
  runes: RUNE_ITEMS_B11.map((d) => d.name), specific: SPECIFIC_ITEMS_B11.map((d) => d.name),
  wondrous: WONDROUS_B11.map((d) => d.name), consumables: CONSUMABLES_B11.map((d) => d.name)
});
