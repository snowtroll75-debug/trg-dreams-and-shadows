/**
 * Dreams & Shadows — Chapter 5's "Existing feats" (0.11.1): the core feats the
 * book opens to its races and classes. Graham supplied the section on 16
 * December 2026 (docs/sources/existing-feats-2026-12-16.md), and
 * tools/content/existing-feats.json is read from it. verify-existing-feats
 * holds these lists to that file, reading by reading.
 *
 * Registered through TRG Prime's `registerFeatAccess` ("race", "class",
 * "archetype"; core 3.669.0 / 3.671.0), as Eldritch Arts and Inner Tempest do.
 *
 * Two readings of the printed names (not rule changes):
 *   - "Polygot Savant" is the core racial feat Polyglot Savant (a misprint).
 *   - "Small Folk Rider (Rukkar)" is Small Folk Rider for the Rukkar heritage
 *     only: a bracketed heritage limits the feat to it, as Inner Tempest's
 *     lists do.
 * The Mindweaver gains no class feats: "Mindweavers may already select feats
 * with the Adept trait".
 */

/** The printed name → the core feat's name. */
export const EXISTING_FEAT_READINGS = Object.freeze({ "Polygot Savant": "Polyglot Savant" });

export const EXISTING_RACIAL_FEATS = Object.freeze({
  Corveth: Object.freeze(["Exceptional Training", "Expert of Aid", "Focused Pursuit", "Innate Teamwork", "Master of Aid", "Polyglot Savant", "Read the Room", "Sure Footed", "Swift Reflexes", "Worldly"]),
  Felinaris: Object.freeze(["Animal Sense", "Bestial Resilience", "Ferocious Charge", "Graceful Step", "Innate Courage", "Pack Instinct", "Sure Footed", "Swift Reflexes", "Swift Stride"]),
  Goblin: Object.freeze(["Ambitious", "Daring Fortune", "Dramatic Luck", "Exceptional Training", "General Versatility", "Incredible Tenacity", "Luck of the Small Folk", "Shadowborn Agility",
    Object.freeze({ name: "Small Folk Rider", heritages: Object.freeze(["Rukkar"]) }), "Sure Footed", "The Bigger They Are", "Unyielding Tenacity"]),
  Somnari: Object.freeze(["Ageless Knowledge", "Ethereal Trick", "Focused Pursuit", "Hidden Emotion", "Innate Courage", "Mental Fortress", "Read the Room", "Self Aware", "Shadow Magi", "Shadow Sense", "Shadowy Guise"])
});

export const EXISTING_ARCHETYPES = Object.freeze({
  Dilettante: Object.freeze(["Mastermind"]),
  Explorer: Object.freeze(["Mastermind"]),
  Mindweaver: Object.freeze(["Mastermind"]),
  Nightblade: Object.freeze(["Mastermind"]),
  Vexblade: Object.freeze(["Mastermind", "Vanguard"])
});

export const EXISTING_CLASS_FEATS = Object.freeze({
  Dilettante: Object.freeze(["Assess Tracks", "Combat Awareness", "Distracting Strike", "Fast Aim", "Favoured Terrain", "Guarded Move", "Point Blank Shot", "Precise Shot", "Reactive Stance", "Skirmish", "Stance Mastery", "Superior Evasion", "Trackless Step", "Wild Stride"]),
  Explorer: Object.freeze(["Assess Tracks", "Combat Awareness", "Fast Aim", "Favoured Terrain", "Guarded Move", "Mobile Shot", "Point Blank Shot", "Precise Shot", "Skirmish", "Superior Evasion", "Trackless Step", "Wild Stride"]),
  Nightblade: Object.freeze(["Combat Awareness", "Disrupting Stance", "Distracting Strike", "Focused Strike", "Guarded Move", "Honed Reflexes", "Lunge", "Reactive Stance", "Skirmish", "Stance Mastery", "Superior Evasion"]),
  Vexblade: Object.freeze(["Combat Awareness", "Combat Grapple", "Disrupting Stance", "Distracting Strike", "Double Stance", "Duelling Dance", "Duelling Parry", "Duelling Riposte", "Focused Strike", "Guarded Move", "Honed Reflexes", "Lunge",
    "Offensive Parry", "Reactive Stance", "Reverse Strike", "Skirmish", "Stance Mastery", "Superior Evasion", "Twin Parry", "Twin Riposte"])
});

/** Each list, opened to its race or class. */
export function registerExistingFeats(api, moduleId) {
  for (const [race, feats] of Object.entries(EXISTING_RACIAL_FEATS)) {
    api.registerFeatAccess?.("race", race, feats.map((f) => (typeof f === "string" ? f : { name: f.name, heritages: [...f.heritages] })), moduleId);
  }
  for (const [cls, names] of Object.entries(EXISTING_ARCHETYPES)) api.registerFeatAccess?.("archetype", cls, [...names], moduleId);
  for (const [cls, feats] of Object.entries(EXISTING_CLASS_FEATS)) api.registerFeatAccess?.("class", cls, [...feats], moduleId);
}
