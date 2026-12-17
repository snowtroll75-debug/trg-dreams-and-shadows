/**
 * Dreams & Shadows — Block 10 (0.14.0): Chapter 6, Gear. 11 weapons, 3
 * armours (and the Discreet trait), 20 pieces of gear, 50 poisons.
 *
 * Every name, statistic and sentence comes from book-text-block10.json, cut
 * from the book by extract-book-block10.py; nothing is retyped. The poisons'
 * stage lines are read into the core's affliction data by poison-stages.mjs.
 *
 * Audit and Graham's rulings (16 December 2026): docs/blocks/BLOCK10_AUDIT.md.
 *   Q1, Q2  core 3.721.63: a stage condition's own duration, a rolled value
 *   Q3      the Roosthook ships with its statistics only (Graham supplied its text, 17 December 2026)
 *   Q4      Gravebell Resin activates with Interact (1 AP)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SYSTEM_ID, SOURCE, stableId, html, weapon, gear, conditional } from "./builders.mjs";
import { parseStageLine } from "./poison-stages.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BOOK_B10 = JSON.parse(fs.readFileSync(path.join(HERE, "book-text-block10.json"), "utf8"));

const STATS = { coreVersion: "14", systemId: SYSTEM_ID, systemVersion: "3.721.63", createdTime: 1789000000000, modifiedTime: 1789000000000, lastModifiedBy: null };
/** "1,135 gp" → 1135. */
export const gp = (s) => Number(String(s ?? "").replace(/[^0-9.]/g, "")) || 0;
/** "½ lb", "¼ lb", "2 lbs" → 0.5, 0.25, 2. */
export function pounds(s) {
  const t = String(s ?? "").trim();
  if (/^½/.test(t)) return 0.5;
  if (/^¼/.test(t)) return 0.25;
  return Number((/^([\d.]+)/.exec(t) ?? [])[1] ?? 0);
}
const SIZES = { T: "tiny", S: "small", M: "medium", L: "large" };
const text = (paras) => html((paras ?? []).join("\n\n"));
/** "AR 1" among the traits is the core's armour-rending number too. */
const arOf = (traits) => Number((/\bAR (\d+)/.exec(traits) ?? [])[1] ?? 0);
const mod = (value, type, label, scope, when, extra = {}) => conditional({ kind: "modifier", value, type, label, scope, auto: false, when, ...extra });

/* ------------------------------------------------------------------ */
/* Weapons                                                              */
/* ------------------------------------------------------------------ */

/**
 * Q3: the Roosthook's printed description is the Memory Staff's. It shipped with
 * its statistics only until Graham supplied its own text, 17 December 2026; that
 * text, word for word, replaces the printed one.
 */
export const SUPPLIED_DESCRIPTION = Object.freeze({
  Roosthook: ["The Roosthook is a compact weapon of Corveth origin, developed from the hooked implements traditionally used by their builders and scavengers. Its distinctive head features a sharpened forward spike and a backward-curving hook, resembling the talon of a predatory bird. Light and exceptionally well-balanced, the weapon is particularly suited to combat upon rooftops, narrow walkways and elevated platforms, where its hooked design allows the wielder to catch an opponent’s limbs and pull them off balance. The Roosthook can also be thrown over short distances and is frequently employed as a practical tool for retrieving objects from otherwise inaccessible locations."]
});
/** F5: what a weapon adds while wielded (a tick on the check). */
const WEAPON_CONDITIONALS = {
  "Climber's Pick": [mod(1, "item", "Climber's Pick", "Climbing against ice, fitted stone, masonry or similarly hard surfaces where the pick can bite (wielded in one hand)", { actions: ["climb"] })]
};

export const WEAPONS_B10 = BOOK_B10.weapons.map((w) => {
  const doc = weapon({
    name: w.name,
    description: text(SUPPLIED_DESCRIPTION[w.name] ?? w.description),
    price: gp(w.price), weight: pounds(w.weight), damage: w.damage, damageType: w.damageType,
    size: SIZES[w.size], fumbleDC: w.fumbleDC, group: w.group, category: w.category, traits: w.traits,
    itemLevel: w.level, armourRending: arOf(w.traits), img: "icons/svg/sword.svg"
  });
  // A dart is thrown first (the core's Dart and Shuriken); every other thrown weapon here is a melee weapon that can be thrown.
  if (w.group === "Dart") doc.system.attackMode = "thrown";
  doc.system.source = SOURCE;
  if (WEAPON_CONDITIONALS[w.name]) doc.flags = { [SYSTEM_ID]: { conditionals: WEAPON_CONDITIONALS[w.name] } };
  return doc;
});

/* ------------------------------------------------------------------ */
/* Armour                                                               */
/* ------------------------------------------------------------------ */

const ARMOUR_CONDITIONALS = {
  "Scout Harness": [mod(1, "item", "Scout Harness", "a check or save made specifically to prevent a fall while attached to a rope, climbing line or fixed anchor", { checkTypes: ["skill", "save"] })]
};

export const ARMOUR_B10 = BOOK_B10.armour.map((a) => ({
  _id: stableId(`armour:${a.name}`),
  name: a.name,
  img: "icons/svg/shield.svg",
  type: "armour",
  system: {
    quantity: 1, weight: pounds(a.weight), price: gp(a.price), equipped: false, invested: false,
    hp: { value: a.hp, max: a.hp },
    traits: a.traits || "-",
    // F8: the Discreet rule rides with each Discreet armour, as the book prints it beside them.
    description: text([...a.description, ...(/Discreet/.test(a.traits) ? BOOK_B10.discreet : [])]),
    category: a.category, material: /Metal/.test(a.traits) ? "Metal" : "", isHelmet: false,
    dr: a.dr, hardness: 0, penalty: a.acp, proficiency: "", maxDexBonus: a.maxDex, speedPenalty: a.speed,
    itemLevel: a.level, coversTorso: true, coversArms: false, coversLegs: false, source: SOURCE
  },
  effects: [], folder: null, sort: 0, ownership: { default: 0 },
  flags: ARMOUR_CONDITIONALS[a.name] ? { [SYSTEM_ID]: { conditionals: ARMOUR_CONDITIONALS[a.name] } } : {},
  _stats: { ...STATS }
}));

/* ------------------------------------------------------------------ */
/* Gear                                                                 */
/* ------------------------------------------------------------------ */

/** F5: the bonuses a held or worn kit gives, ticked when it can reasonably contribute. */
const GEAR_CONDITIONALS = {
  "Cipher Wheel": [mod(2, "item", "Cipher Wheel", "creating or deciphering a mundane cipher (at least 10 minutes)", { checkTypes: ["skill"], subjects: ["linguistics"] })],
  "Forgery Case": [mod(2, "item", "Forgery Case", "reproducing handwriting, inks, seals or a document's physical appearance", { actions: ["createForgery"] })],
  "Dream Analyst's Case": [mod(2, "item", "Dream Analyst's Case", "Interpret Dream from a detailed account or accurate record", { actions: ["dsInterpretDream"] })],
  "Threshold Surveyor's Frame": [mod(2, "item", "Threshold Surveyor's Frame", "Find the Seam taking its full 10 minutes", { actions: ["dsFindTheSeam"] })],
  "Surveillance Kit": [mod(2, "item", "Surveillance Kit", "Surveillance from a fixed position held at least 10 minutes", { actions: ["dsSurveillance"] })],
  "Listening Cone": [mod(2, "item", "Listening Cone", "Perception relying on hearing through a door, floor or thin wall", { checkTypes: ["skill"], subjects: ["perception"] })],
  "Mirror Probe": [mod(-2, "circumstance", "Mirror Probe", "Perception made entirely through the mirror", { checkTypes: ["skill"], subjects: ["perception"] })],
  "Cartographer's Field Case": [mod(1, "item", "Cartographer's Field Case", "Chart Route after at least 10 minutes preparing or updating a map", { actions: ["dsChartRoute"] })]
};
/** F6: goods the core already knows how to use, and the kits with uses. */
const GEAR_FLAGS = { "Folding Grapnel": { goodsUse: "grapplingHook" } };
const GEAR_USES = { "Trapmaker's Roll": 10 };

export const GEAR_B10 = BOOK_B10.gear.map((g) => {
  const flags = { ...(GEAR_FLAGS[g.name] ?? {}), ...(GEAR_CONDITIONALS[g.name] ? { conditionals: GEAR_CONDITIONALS[g.name] } : {}) };
  const doc = gear({
    name: g.name, description: text(g.description), price: gp(g.price), weight: pounds(g.weight), flags,
    system: {
      itemSize: g.size, itemLevel: g.level, source: SOURCE,
      ...(GEAR_USES[g.name] ? { uses: { value: GEAR_USES[g.name], max: GEAR_USES[g.name] } } : {})
    },
    img: "icons/svg/item-bag.svg"
  });
  doc._id = stableId(`ds-gear:${g.name}`);
  return doc;
});

/* ------------------------------------------------------------------ */
/* Poisons                                                              */
/* ------------------------------------------------------------------ */

const title = (s) => String(s).toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/'S\b/g, "'s");
/** Q4: Gravebell Resin is ingested, and every other ingested poison is 1 AP. */
export const ACTIVATION_RULINGS = Object.freeze({ "GRAVEBELL RESIN": "Interact (1 AP)" });

export const POISONS_B10 = BOOK_B10.poisons.map((p) => {
  const name = title(p.name);
  const delivery = /(INGESTED|INJURY|CONTACT|INHALED)/.exec(p.traits)[1].toLowerCase();
  const affliction = parseStageLine(p.stages, delivery);
  // The card keeps the trailing sentences (F4) in the description; the reader's working note `unread` is not shipped.
  const { notes, ...rest } = affliction;
  rest.stages = rest.stages.map(({ unread, ...stage }) => stage);
  const activation = ACTIVATION_RULINGS[p.name] ?? p.activate;
  const hands = Number((/held in (\d)/.exec(p.usage) ?? [])[1] ?? 1);
  return {
    _id: stableId(`alchemical:${name}`),
    name,
    img: "icons/svg/poison.svg",
    type: "consumable",
    system: {
      quantity: 1, weight: 0, price: gp(p.price), equipped: false, invested: false, hp: { value: 0, max: 0 },
      traits: title(p.traits).replace(/^Alchemical Consumable/, "Alchemical Consumable"),
      // The core poisons' own form: the description, then the stage line as printed.
      description: [...p.description, p.stages].join("\n\n"),
      uses: 1, activation, itemLevel: p.level, source: SOURCE
    },
    effects: [], folder: null, sort: 0, ownership: { default: 0 },
    flags: {
      [SYSTEM_ID]: {
        consumable: { kind: "poison", costColumn: "alchemical", hands, traitOmitsConsumable: false, affliction: rest },
        alchemical: {
          section: "Poison", higherLevel: "", reagent: "", terrain: "", stages: p.stages, delivery, baseLevel: p.level,
          bomb: null, rangeIncrement: 0, scaling: null, printedPrice: gp(p.price), tablePrice: gp(p.price), offTable: false, priceRuling: null
        }
      }
    },
    _stats: { ...STATS }
  };
});

export const NAMES_B10 = Object.freeze({
  weapons: WEAPONS_B10.map((d) => d.name), armour: ARMOUR_B10.map((d) => d.name),
  gear: GEAR_B10.map((d) => d.name), poisons: POISONS_B10.map((d) => d.name)
});
