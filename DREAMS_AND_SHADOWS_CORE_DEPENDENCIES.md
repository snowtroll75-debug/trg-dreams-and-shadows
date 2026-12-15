# Dreams & Shadows — Core Dependencies (preliminary)

Core changes the module is likely to need, found during discovery against TRG Prime 3.721.41. E1 and E3 were made in 3.721.42; D1, D2, D9 and D10 in 3.721.46 (Block 2a); E1 in 3.721.47 (Block 2b); D5 and Block 3's E2 and E3 in 3.721.48 (built, not yet published); the rest are not made yet.

As with Echoes of Steel, each one is confirmed in its block's audit, then built on its own `fix/…` branch of `trpg-prime` with its own version, release notes and regression run, only after you approve it. The core never imports the module: each seam is a general register or hook that any module could use.

| # | Needed for | What the core lacks today | Proposed seam |
|---|---|---|---|
| D1 | Ch 7 Dream HP (Block 2a) | **Made in 3.721.46** as `registerDamageRoute` (R-0107): a route claims a blow by the token hit (worked out on the applying client, carried across the relay) and answers it before temporary HP; a Death critical too. Graham ruled the dream form a linked token (Q1). | — |
| D2 | Ch 7 healing in a Dreamscape restores Dream HP (Block 2a) | **Made in 3.721.46**: the same route answers `healActor` and Medicine's healing. | — |
| D9 | The Dream actions only in a Dreamscape (Block 2a) | **Made in 3.721.46**: `shownWhen(actor)` on a registered basic or skill action. | — |
| D10 | A dream form uses no consumable, charged item or activation (Block 2a, Q7) | **Made in 3.721.46**: `registerItemUseRefusal`. Also: `flags["trg-prime"].restDenied` for Q6. | — |
| E1 | The Quiet Room's −2 to Concentrate and Mental actions in its area (Block 2b, Q2) | **Made in 3.721.47** as `registerCheckModifier`, with `actionTraits` on every check (the spell's on casting checks). | — |
| D3 | Dilettante's Eclectic Magic (Block 4) | **Made in 3.721.49** (R-0110): `classMagic` gains `noHighMagic`, `perTradition`, `distinctFirstPicks`, `distinctCantrips` and `traditionPerSpell`. The repertoire and cantrip pickers refuse what the limits forbid; a spell is cast under its own tradition for anything about that spell; items and prerequisites count every tradition the caster knows a non-cantrip spell from (Graham's Q1). | — |
| D4 | Jack of All Trades and Current Obsession (Block 4) | **Made in 3.721.49**: `classSkills: "All"` (specialist skills included, Q3); `flags["trg-prime"].classSkillBonusAdjust = { value, min, exempt, label }`, which lowers only the class's own Class Bonus on skills, on the sheet and on rolls (Q2); `untrainedActions: "*"`. Current Obsession writes the exempt skills at daily preparation (Q8). | — |
| D5 | Explorer's Danger Sense (Block 3) | **Made in 3.721.48** (R-0109): `flags["trg-prime"].surpriseRoundBonusAP = { value, label, notAttack }` and the restricted AP kind `nonattack`. Graham's Q1. | — |
| E2 (Block 3 audit) | Artifact Expert's Linguistics when releasing a spell from an item | **Made in 3.721.48**: `registerItemReleasePath`, asked for every wand, staff, rod and scroll. Identify Power needed nothing new (`registerSkillSubstitution`). | — |
| E3 (Block 3 build) | Mobile Strike; Veiled Strike | **Made in 3.721.48**: `flatFootedAfterStride` (Stride only, Q2); `strikeDamageRider` with `flat` / `flatFrom`, `precision` and `targetFlatFooted`; `targetFlatFooted` on `trgPrimeStrikeResolved`. | — |
| E4 (Block 4 audit) | Shadow Attack | **Made in 3.721.49**: `flags["trg-prime"].precisionDice = { label, base, perRanks, melee, ranged, oncePerRound }`, joined to the Strike's precision dice beside Sneak Attack (they stack, Q4), against a target flanked by any two allies or Flat-Footed for any reason (Q5), the round marked on a hit that rolls damage. | — |
| D6 | Silent Caster's Mind component (Block 4) | **Made in 3.721.49**: `flags["trg-prime"].mindComponent = { label, traditions }`. The audit said the core never gates a verbal component; it does, twice: a critical injury's "cannot use verbal components" and casting while holding your breath underwater. A declared Mind component passes both for a spell of its tradition unless the caster is Fixated or raging. The Casting Conditions option (Q7) is the module's, on `registerCastOption`. | — |
| D7 | Mindweaver Undying (Block 5) | A subclass can't replace the class's BAB, BDB, BSB and PP-per-level columns. | A progression override keyed by an ability on the actor.  **Built in 3.721.50 (R-0111):** `flags.trg-prime.progressionOverride`. |
| D8 | Outlander's Aberrant Shape (Block 5) | No hook when PP reach 0. | A `trgPrimeResourceDepleted` hook, or a PP-threshold register.  **Not needed:** the module watches the actor's PP (`updateActor`). |
| E1 | Winged Descent, Cat's Landing (Block 1) | Falls are reduced only by flat feet (`declaredFallReduction`). | A halving declaration, applied before the flat reductions (Block 1 audit Q2). |
| E2 | Korth +2 HP per level (Block 1) | No racial HP per level; Echoes of Steel keeps Mithgarim's in its own script. | `registerRacialHP(name, perLevel)`, mirroring `registerRacialPP` (Block 1 audit Q4). **Not needed:** `registerPPGrant(name, { stat: "hp", types: ["heritage"] })` already does it; seen live (Korth 32 HP against 30). |
| E3 | Fruga's "+1 to Aid received" (Block 1) | Aid's grant was the aider's alone. | Built in 3.721.42 (R-0102): `aidReceivedBoost` on the recipient. The card naming each recipient's own value was added on 11 Dec after the live test. |

E1 and E3 are built on `fix/fall-halving-declaration` (core 3.721.42, unpublished) and were seen working live on 11 December 2026.

## Built for Block 5 (core 3.721.50, R-0111)

| # | For | Seam |
|---|---|---|
| D7 | Undying table | `flags.trg-prime.progressionOverride` on a feature: the columns it names replace the class's. |
| D9 | Undying's Charisma (Q3) | A conditional's `cost: { pp }`: a tick box paid when ticked. |
| D10 | Undying's martial weapons | `flags.trg-prime.proficiencyGrant` on a feature. |
| D11 | Metamorphosis | `flags.trg-prime.damageAbility` on a weapon. |
| D12 | Body | `chooseFrom: "physical"` on a spell bonus row. |
| D13 | Precognition | A spell bonus row's `valueFrom: { ability, times }`. |
| E5 | Wild Psion | The Resonance suppressor's context: `trigger`, `pp`, `cast`, `highMagic`. |

Wanted later (not built): a declared "this Strike ignores DR and physical resistance" for Shadow Strike (audit §9).

## Found in the core during the live test (11 December 2026)

Not changed; each needs Graham's approval.

| # | What | Effect | Suggested correction |
|---|---|---|---|
| F1 | `grant-autorun.mjs` returns when `options.keepId` is set, as a compendium import. Foundry V14's own sheet drop (and the core's `dropItemOntoActor`) passes `keepId: true` for any compendium item. | A race, heritage, class or feat dropped from a compendium on a sheet does not apply its grants. The item's **Apply Grants** button still works. Seen with the core's Halfling and every Dreams & Shadows race. | Tell an import from a drop some other way (for example a flag the drop sets, or `options.fromCompendium`), so a drop runs the grant pass. |
| F2 | `grantTemporaryImmunity` and `temporaryImmunityRefusal` take any key and store it as an object key in a flag. | A key with a dot (a UUID) is expanded into nested objects and silently lost; the core also lowercases keys. Dreams & Shadows now avoids dots (0.1.1). | Escape or refuse dotted keys, and say so in the API reference. |

**Probably already covered by the existing API** (to be confirmed in each block):
- Expedition Expertise: `registerDegreeUpgrades`.
- Psychic Surge in place of Resonance: `registerResonanceSuppressor`, with E5 (built 0.6.0).
- Specialist access for Shadow Initiate and the Awakenings: `registerSpecialistAccess` (the Awakenings built 0.6.0). Wild Specialist grants its spell directly.
- Nimble Escape, False Opening, Lucid Awakening and other reactions: `registerCheckReaction`, `registerReactionStep`, `askReactor`.
- Shadow Bond's Spell Adder: core Spell Adder support.
- Mnethri Perfect Recollection: core Study Target.
- Versatility and Obsessive Resolve: Conviction maximum grants.
- Draw Out Affliction's Mental conditions: core `helpers.conditionHasTrait(id, "mental")` (3.721.56; Graham's ruling of 15 December 2026).
