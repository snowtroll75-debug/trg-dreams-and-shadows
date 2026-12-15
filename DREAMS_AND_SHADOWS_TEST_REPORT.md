# Dreams & Shadows — Test Report

## Live test 1: Block 1, 11 December 2026

| | |
|---|---|
| Module | 0.1.0 installed, then corrected live to **0.1.1** |
| Core | 3.721.42 (installed over 3.721.40; its Aid card corrected during the test, still 3.721.42 and unpublished) |
| Also loaded | Echoes of Steel 0.21.1, Pillars of Faith 0.13.3, Eldritch Arts, Inner Tempest, Fiends & Fables |
| World | Graham's Test world, `localhost:30000`; GM "Testing Dude"; player "PC Tester" on `127.0.0.1:30000` in a second tab |
| Method | The core's own workflows called from the browser console: the sheet's drop, Apply Grants, `applyDamageAndCheckDying`, `rollFalling`, `rollSaveFor`, `rollAidAnother`, `resolveAction`. The cards' own buttons were clicked (conviction, Set DC, dialogs). Dice fixed through `CONFIG.Dice.randomUniform` where a result had to be forced |
| Restored afterwards | 19 actors, 3,243 chat messages, world time 122, paused, ZZ SW Sweep with 11 tokens, no combat. Dreams & Shadows left enabled in the world |

### Passed

**Building characters (GM)**

| What | Seen |
|---|---|
| Goblin + Gharvok | Small, Speed 20, racial line as the book's after the size step; Darkvision, Nimble Escape and Goblin Lore from the race; Goblin Defiance (1 use) from Gharvok |
| Corveth + Fruga | Str −1 Dex +1 Int +1 Cha +1, Speed 25; Keen Eyes, Mimicry, Winged Descent |
| Felinaris + Korth | Str +1 Dex +1 Wis +1 Cha −1, Speed 30; HP 32 against an otherwise identical Felinaris's 30 (Korth's +2 a level) |
| Felinaris + Idyiva | Speed 35 (+5 on the speed pool's base); Cha 0 |
| Somnari + Naruun, Somnari + Aelun | Int +1 Wis +1 Cha +1 Con −1, Speed 25; maximum PP +1 (Somnari); Dream Awareness, Shared Dream, Oneiric Mind, Dream Lore, Somnari Lore; Lucid Awakening from Aelun |
| Registrations | Corven and Somnic (uncommon), the Dream trait, Somnari and Morasha racial PP, Fine Mechanisms and Rumour Network substitutions, eleven actions; `registrationProblems()` empty |

**Automations (GM)**

| What | Seen |
|---|---|
| Goblin Defiance | Kharon (Medium) deals 2 to the Small Goblin: the dialog asks; Yes spends the use, lays "+1 AB vs Kharon" (an automatic tick scoped to Kharon's attacks), posts the card. With the use spent, no further question |
| Winged Descent | 40 feet entered, "treated as 20: Winged Descent (half)" |
| Cat's Landing | 25 feet entered, "treated as 12: Cat's Landing (half)" |
| …except when held | The Corveth Immobilised: 40 feet, no halving |
| Naruun | +2 to the Fear save (automatic). A success against Kharon records ten minutes' immunity; a second Kharon Fear save on a 2 is "Success Declared — the dice do not count", with the line; the same 2 against Syn is a Fumble |
| Lucid Awakening | A Sleep save fails (5); conviction declined; the dialog offers the reroll; Yes: "Lucid Awakening: rerolled (5 → 21)", the use spent |
| Fruga | Aid Another to the Fruga, Heroic: the pending bonus is +5 (+4, "+1 Fruga"), and the card names it |
| Establish Cover | Deception 17 against DC 15 set on the card: the book's Success row and the "Established Cover (+2)" effect |
| Interpret Dream | Dream Awareness's +1 added on its own; 13 against DC 15: the book's Partial row |
| Chart Route | A Critical: the route's name asked; the map "Charted Route: Harrow Pass to Fennick" in the inventory, +2 to Sense Direction while following it |

**From the player's screen (PC Tester owning the Goblin and the Somnari)**

| What | Seen |
|---|---|
| Goblin Defiance across clients | The GM's damage: "Waiting for PC Tester" on the GM's screen, the dialog on the player's; Yes ran the step on the player's client (card authored by PC Tester), use spent, effect laid |
| Lucid Awakening across clients | The GM rolled the Somnari's Sleep save; the question reached the player; Yes rerolled it (5 → 21) and spent the use |
| An action from the player | PC Tester rolled Establish Cover (18); the GM set DC 8 on the card; the Critical row and "Established Cover (+4)" on the player's character |

### Defects found and corrected (0.1.1)

1. **Goblin Defiance and Lucid Awakening's spend did nothing when accepted.** The core runs a reaction step as `run(actor, answer, data)`; the module's steps read `data` from the first argument, got the Actor, and returned. The harness had called them with `data` alone. Corrected; verify-block1 G9–G11 call them as the core does and fail on 0.1.0.
2. **Naruun never recorded its immunity.** Two faults: the core's after-reaction context carries the check but not `sourceUuid`, and the key `fear:Actor.abc` contains a dot, which Foundry expands into nested objects in the flag, so the record could not be found again. Corrected: the source is read from the check, and the key has no dots (`fear:Actor_abc`). verify-block1 E8b, G12–G13.
3. **The action handlers read the raw degree.** `trgPrimeActionResolved` sends `degree` (the dice's) and `resolvedDegree` (the card's, after upgrades and declared rungs). Both handlers now read `resolvedDegree` first. Found by reading the core while testing; verify-block1 G14.
4. Cosmetic: Naruun's line read "(10 minutes. left)"; the reroll line named the reaction by its key ("ds-lucid-awakening"). Both corrected.

verify-block1: 743 checks, all green (736 at 0.1.0).

### Found in the core

1. **Corrected (3.721.42, unpublished):** the Aid card printed the shared grant ("+4 circumstance waiting for the Fruga") while the Fruga held +5. The card now names a recipient's own value and why. Also: `verify-skill-aid` D1/D8/D9, `mutate-skill-aid`, `mutate-feat-hooks-3625` and `mutate-focus-declarations` still described the code before 3.721.42 and failed; re-anchored, with three new mutations. All pass.
2. **Not changed, needs Graham:** a race, heritage or other granting item dropped on a sheet from a compendium does not apply its grants. Foundry V14's drop passes `keepId: true`, and the core's grant hook (`grant-autorun.mjs`) reads that as a compendium import and stops. Seen with the core's own Halfling as well as every Dreams & Shadows race. The item's "Apply Grants" button works. See `DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md` F1.
3. **Not changed:** the core's temporary-immunity helpers accept any key and store it as an object key in a flag, so a key with a dot is silently lost. The module now avoids it; the core could refuse or escape such keys (F2).

### Not run live

The other fourteen heritages; Nimble Escape's step; Mimicry's and Keen Eyes' ticks; Morasha's spell DC; Corax's Initiative; Moned's climb; the senses (Emotional Sense, Ethereal Awareness); Shared Dream; Perfect Recollection; the backgrounds; the substitutions in a roll; Mingle, Shadow Target, Surveillance, Find the Seam, Secure Campsite, Plant Object; Jury-Rig and Dead Drop; Goblin Defiance's +1 on an actual attack and its end at the end of the next turn; the Dream trait in trait lists and against Sleep immunity. The sheet's own buttons were not clicked: the functions behind them were.

## Block 3 — 13 December 2026: Explorer and Vexblade (0.4.0 on core 3.721.48)

Test world, GM (Testing Dude). Snapshot before; restored exactly afterwards (19 actors, 3,254 messages, two scenes, time 122, paused; the test actors, combats and tokens removed). Foundry made its own backup of the world before the 3.721.47 → 3.721.48 migration prompt ("Before TRG Prime 3.721.48 / Dreams & Shadows 0.4.0 live test").

**Install:** core 3.721.48 code over published 3.721.47 (the installed code matched it exactly); the module's code, `module.json` and the new Classes pack while the world ran; Abilities, Heritages and Feats with the world closed (rehearsed on copies first; every pack read back identical to the build). This also delivered the five Block 1 item notes held since 11 December.

| Feature | Result |
|---|---|
| Classes from the compendium | Grant path gives Favoured Terrain, Use Magic Device and five abilities (Explorer); Weapon Finesse and four (Vexblade) |
| Proficiencies | Explorer: martial yes, buckler/light/heavy yes, tower no, medium armour no. Vexblade: Rapier and martial thrown yes, Greatsword no, any shield no |
| Obsessive Resolve | Conviction max 2 (Explorer) against 1 (Vexblade) |
| Danger Sense, surprised | Turn not skipped; 1 AP, restricted. **Defect found and fixed:** a Strike spent the point (see below). After the fix the Strike is refused before anything is spent; Hide pays with the point |
| Danger Sense, not surprised | 3 AP (2 + 1 restricted); gone in round 2; the Vexblade has 2 AP |
| Mobile Strike | After 10 ft of Stride: "treated as flat-footed (Mobile Strike) +2" on the card; the turn's second melee Strike does not get it |
| Veiled Strike | +5 precision (Dex 3 + Class Bonus 2) on the first hit on a Flat-Footed foe; the second hit that round gets nothing |
| Veiled Strike's Feint | Offered after 10 ft of movement; rolled at 0 AP against the struck foe (needs Deception ranks, as the core's Trained rule says) |
| Combat Glide | Offered on the hit; Focus spent; the 5-foot move cost no AP |
| Step of the Shadow | Card after the first move of the turn, not the second; Focus spent; Hide at 0 AP |
| False Opening | Asked after a melee miss by a creature in reach; yes spends the reaction and Focus; Feint at 0 AP against the attacker; the reaction is gone afterwards |
| Expedition Expertise | Use chooses Survival; button on a Survival Failure within the Level DC; spent once pressed; absent on a Partial, above the Level DC and for an unchosen skill |
| Artifact Expert | Identify Power under Culture with "Very Hard (DC +5) −5"; a wand offers "Linguistics (Artifact Expert) — hard" with the tradition skill's terms, and releases through it |

### Defect found and fixed (core 3.721.48)

1. **A Strike spent Danger Sense's point.** A Strike has no AP gate of its own, so the restricted point was spent on an Attack. Fixed in the core: a Strike asks the standard "Not Enough AP" question when restricted points that cannot buy it are all the pool holds. Retested live: refused, nothing spent, the point still there for a Hide.

### Not changed, for Graham

2. **A Strike with an empty pool is never refused** (core, before this block). The fix above is deliberately narrow.

### Observations, no change

- The test characters needed skill ranks for Feint, Identify Power and Hide's companions: the core's Trained rule. At 1st level ranks are capped at 1, so the Linguistics path could only be shown "unavailable (ranks 1 below 2 PP)" and taken as a GM-allowed attempt; the available case is in `verify-block3` R7.
- On the setup screen the console lists stray folders in the systems and modules directories (old `trg-prime` work copies, SceneForge, TownForge). They predate this work.


## Block 4 — 13 December 2026: the Nightblade and the Dilettante (0.5.0 on core 3.721.49)

Installed with Graham's go-ahead (core 3.721.49; Dreams & Shadows 0.5.0, the two changed compendiums copied with the world closed, then a Foundry restart). Test world, GM "Testing Dude". Two temporary level 1 characters made from the compendium (ZZ DS Dilettante, ZZ DS Nightblade); the world was snapshotted first and restored exactly afterwards (19 actors, 3,254 messages, time 122, paused; the test characters, combats and scene light deleted; the snapshot flag removed).

| Feature | Result |
|---|---|
| Classes from the compendium | Grant path gives Jack of All Trades, Current Obsession, Versatility (Dilettante); Shadow Bond, Silent Caster, Shadow Attack, Specialist Spells (Nightblade) |
| Jack of All Trades | All 26 skills are class skills; each shows "Class skill (Dilettante; Jack of All Trades -1)" at +1 instead of +2. Decipher Writing (Trained) with 0 Linguistics: the Dilettante rolls it, the Nightblade is refused |
| Current Obsession | Daily preparation asks for the skill (every skill offered); card posted. **Defect found and fixed** (see 1). After the fix Stealth reads +2, the others +1. Its Use button does nothing while a skill is chosen |
| Versatility | Conviction max 2 |
| General bonus feats | Feat banner: "Dilettante bonus feats (General)", 1 at 1st level; none for the Nightblade |
| Eclectic Magic | First picks: 120 PP 2 spells offered across all four traditions, no High Magic; after an Arcane first pick, the 8 Arcane-only spells drop out and the 112 others stay |
| Shadow Bond | Spell Adder asked on the cast ("From: Shadow Bond +1") and paid the 2 PP; the visible-shadow tickbox added +1 (18 → 19); with the token in Dim Light (level 5) the +1 applied with the tickbox left unticked (10 → 11) |
| Silent Caster | On the Casting Conditions prompt of Mage Armour (arcane, ethereal); the result card says "Silent Caster: cast with a Mind component in place of its verbal component, without speech." Not offered while Fixated |
| Mind component (core D6) | Under "Cannot Use Verbal Components": the Nightblade's Ethereal spell passes; an Arcane-only spell, the Dilettante, and the Nightblade while Fixated are refused |
| Shadow Attack | Ordinary hit on a Flat-Footed creature: "1d4 + 1d6 … Shadow Attack — +1d6 precision damage"; the second hit that round 1d4 only; a critical: "2d4 + 1d6"; round 1 of a fresh combat the same. See 4 |

### Defects found and fixed (0.5.0 and core 3.721.49, not yet installed where noted)

1. **Current Obsession's choice did not reach the sheet.** The *Abilities* compendium extends the core's abilities, so every copy takes the compendium entry's declarations when the sheet is prepared, and the entry's empty exempt list replaced the one Current Obsession wrote. Fixed: Jack of All Trades declares `codexInherit: false` (the core's existing opt-out). Confirmed live on the test character's copy.
2. **The Explorer, Vexblade and Nightblade lost their last two class skills** (Block 3 and Block 4). The book prints "…Stealth, Survival and Thievery." and the core reads a comma list, so "Stealth and Thievery." was no skill at all. Fixed: the class items carry the same skills as a comma list (each checked against the core's skills); the book's sentence moves into the description. Confirmed live on the test character's class.
3. **Chapter 4's nine actions were never gated as Trained** (Block 1). They declared `minRank: 1`, but the core's rank gate starts at 2; one rank is `proficiency: "trained"`. Fixed and installed: the Nightblade with no Survival is refused Secure Campsite; the Dilettante (Jack of All Trades) rolls it.
4. **Core tooltip:** the class-skill tooltip said "+2" under a +1 total. Fixed in 3.721.49 and installed: "Class skill from Dilettante +1 (Jack of All Trades -1)."

Fixes 1 and 2 change the *Classes* and *Abilities* compendiums, so they need one more copy with the world closed.

### Seen once, not reproduced

- The very first Strike (a critical that killed ZZ SW Foe Near) dealt 2d4 with no Shadow Attack die and marked no round. Four repeats (ordinary hits, a critical, round 1 of a fresh combat, two targets) all gave the die. No console error was recorded.

### Observations, no change

- Mage Armour's Casting Conditions prompt also offers Eldritch Arts' Spell Trickery, as it should.

## Block 5 — 14 December 2026: the Mindweaver, its Awakenings and the specialist spells (0.6.0 on core 3.721.50)

Test world, GM "Testing Dude". The world was snapshotted first and restored exactly afterwards: 19 actors, 11 tokens and 3,254 messages as before; world time 122; paused. "Chaos results" was turned on for the Wild Psion test and turned off again. The seven ZZ D5 test characters were deleted.

**Passed:**
- **Building a Mindweaver:** the class grants Silent Caster, Focused Recovery and Psychic Awakening. Psychic Awakening's Use offers the five Awakenings, and the chosen one brings its class skill, spells and ability.
- **Undying:**
  - The table override works (PP 3 a level, BAB/BDB/BSB Secondary) and the Caster Level stays full.
  - It adds +2 HP, and the Mindweaver is proficient with a martial Scimitar.
  - The Charisma tick box is offered unticked at +3 (Charisma 3 − Strength 0). Ticked, it added +3 to Athletics and spent 1 PP.
  - Durability added Base Natural DR 1.
- **Illuminated:**
  - Third Eye gives +1 class Perception.
  - Cannot be flanked: true, then false while Stunned, then true again.
  - Precognition added +10 Initiative (Charisma 2 × 5).
- **Sensitive:** +1 Sense Motive; Detect Aura granted innate; Emotional Sense granted.
- **Outlander:**
  - At 0 PP the shape starts: +1 Strength/Dexterity/Constitution, Base DR 2, two tentacles.
  - Non-innate casting is refused with the shape's message.
  - A tentacle Strike used Spellcraft (+4) in place of the attack bonus.
  - At 1 PP during its own turn the dismiss card appears, and the shape ends at the end of the next turn (round 2).
  - The Dismiss button ends it at once.
  - Metamorphosis asks claw or bite; the claw's damage added Charisma (+3) with Strength at −1.
- **Wilder:**
  - **Wild Specialist:** daily preparation granted a random core PP 1 specialist spell, and replaced it the next time.
  - **Uncontrolled Repertoire:** rolled ethereal at PP 0. "Draw again" redrew and "Grant" added Forbidding Ward (not a repertoire pick). The next Use moved on to the PP 2 slot.
  - **Wild Psion:** a forced Chaos result on Fear (PP 2) replaced the Resonance event and rolled the surge.
  - **Surge rows checked:**
    - 2: healed as Self Healing at PP 6, 4d8.
    - 4: +2 status DR.
    - 8: Fast Healing 5.
    - 9: PP 2 → 6.
    - 10: 7 mental damage.
    - 11: Disadvantage offered on Acrobatics.
    - 13: every skill a class skill.
    - 16: Charisma +1.
    - 18: +1d4 PP on the next cast; 3 PP were paid for a 2 PP spell.
    - 20: rolled twice, and a further 20 gave one Resonance event.
  - **Chaotic Thoughts:**
    - Advantage on the Will save against Psychic Crush.
    - On the Critical it asked to spend 1 PP (4 → 3).
    - The caster then saved against 1d6 mental.
  - **Focused Recovery:** refused without a qualifying cast. After a Fear cast, a Critical regained 1 PP (half of 2) and spent its one daily use.
- **Spells:**
  - **Cerebral Blast:** 30-foot cone; 22 mental on a Failure; pushed 10 feet and Prone.
  - **Enfeeble:** a Fumble rolled a deadly Essence critical.
  - **Psychic Crush:** the ladder applied and it was sustained.
  - **Mental Thrust:** an attack for 2d10 mental.
  - **Transfer:** moved 12 HP of damage.
  - **Conjure Shadow:** the card linked Fiends & Fables' Shadow.
  - **Body:** +1 Dexterity, chosen at the cast.
- **The Nightblade's Specialist Spells:** offers Compelling Question, Consume Light, Shadow Spy and Silent Combat; Consume Light was added.
- **Malicious Shadow:** became Eldritch Arts' spell with the Hex trait removed, tagged Nightblade.
- **The Warmage (Echoes of Steel):** still offered its own four spells.

### Defects found and fixed (installed during the test)

- **Core D14:** a cast cost modifier could only take PP off, so surge row 18 (+1d4 PP) did nothing. A positive `ppDelta` now adds to the price.
- **Core D15:** Echoes of Steel's Warmage and the Nightblade both have "Specialist Spells". The second registration silently replaced the first, so the Nightblade was offered Warmage spells. Same-named Use buttons are now kept and picked by the item's class; the Nightblade's entry declares it.
- **Core (D12's wording):** Body's prompt asked "Which saving throw?" with "Protect". It now asks "Which ability score?".
- **Module:**
  - The Nightblade's pick used the core spell chooser, which reads only the core's pack and leaves out specialist spells. It now reads Dreams & Shadows' Spells pack.
  - The tentacles and Metamorphosis' weapon were category "Natural", which read as non-proficient (−4). They are now Unarmed/Brawling, like every natural attack.
  - Surge row 15 applied Stunned through a status toggle, which opened a value dialog. It now applies Stunned 1 directly.
  - Focused Recovery refused a cast made outside combat once a combat was running: a missing round read as round 0.
  - Surge row 13 declared skills that were already class skills, which gave a second +2. I changed it to add only the others, then reverted that on Graham's ruling (14 Dec): class bonuses from different sources stack, so the second +2 is right.
  - Wild Psion's reason ended with a doubled full stop.

### Observations, no change

- **Proficiency source label:** the Undying's martial weapons appear under "Mindweaver: Simple, Martial weapons" rather than under Undying Training.
- **Surge row 18's card:** it says "2 PP spent" while 3 were paid. The surcharge line beside it shows the +1.
- **Class bonus stacking:** a class skill declared by a feature onto a skill that is already a class skill stacks a second class bonus. Graham, 14 Dec: "Class bonuses stack from different sources so these should stack." The core is right and row 13 names every skill.

## Block 6 — 14 December 2026: the racial feats (0.7.0 on core 3.721.53)

Test world, GM "Testing Dude". Snapshotted first and restored exactly afterwards: 20 actors, 11 tokens and 3,276 messages as before; world time 122; paused. The two ZZ D6 test characters, their tokens and the combat were deleted.

**Passed:**
- The *Feats* compendium holds the 72 racial feats; *Companions* holds Bite (Goblin) and Talons (Corveth).
- **Felinaris:** Claw Mastery raised the Claws' damage +2 and Versatile Claws gave a 15-foot climb; removing both put the Claws back to +0 and the climb to 0. Lucky Cat raised Conviction to 2 and gave the point. Hunter's Gaze granted Hold Animal innate at 2 AP, no components, with Concentrate and Visual; Feline Empathy granted Charm Animal unchanged.
- **Cat Nap:** healed 3 HP (an hour's rest) and refused a second use within the hour.
- **Nine Lives:** a Dying Check Success was offered; Yes spent a Conviction point, treated it as a Critical, ended Dying and restored the character to 1 HP. 8 lives left.
- **Softwing Landing:** 60 feet treated as 15 (a quarter; 30 without the feat). With Free Faller, 100 feet became 25, then 5: no damage.
- **Sovereign of the Veil:** Shadow Stance gave Hidden (Sovereign of the Veil) instead of Concealed.
- **Umbral Interposition:** offered when attacked (and correctly not while Flat-Footed); DB 11 → 13 and the reaction spent.
- **Blackwing Omen:** asked at Initiative; +2 to DB against the chosen creature only; ended when the bearer's turn began in round 2.
- **Good Enough!:** Jury-Rig's Success lasts until daily preparation; the effect ended at daily preparation.
- **Forgot I Had This:** the picker offered mundane items up to 10 gp × Level, added the item and held the day's pool; the pool reset at daily preparation.
- **Fortress of Self:** Lucid Awakening's rerolled save carried +2 circumstance (12 + 2); on a Blunder the use was spent.

**Found and fixed during the test:**
1. **An attack avoided by the Hidden flat check left Umbral Interposition up** (core): the attack ended before the one-attack defence was spent, so the +2 and the concealment stayed. Core 3.721.53 now spends one-attack defences on that path too (C10; Nimble Dodge had the same gap), and the module drops the concealment when Umbral's effect is spent.
2. **Forgot I Had This offered services** (lodging, stabling, a meal, a mug of ale) from the core gear list. They are no longer offered.

**Noted, not changed:** Nine Lives' card says "still at 0 HP and Unconscious" before "Restored to 1 HP" (the core's line about leaving Dying is written before the floor is applied); the character does wake at 1 HP.

## Block 7a — 15 December 2026: the archetypes and their class feats (0.8.0 on core 3.721.54)

Test world, GM "Testing Dude". Snapshotted first and restored exactly afterwards: 20 actors, 18 tokens and 3,281 messages as before; world time 122; paused; schema 3.721.52. The two ZZ D7 test characters (a level 20 Ranger and Bard) and their tokens were deleted. The "Caves" scene was made a Dreamscape for the test and the flag removed.

**Passed:**
- The *Feats* compendium holds 136 entries and *Abilities* 61. The core's Language Master is hidden from the archetype, class and general feat pickers; the book's is offered.
- **Eaveswalker:** a 15-foot climb (half of 30); 30 with Rooftop Runner; removed with the archetype, Silent Ingress with it.
- **Shadebound:** Darkvision; Perfect Darkvision for a creature that already has Darkvision; removed with the archetype.
- **Language Master:** +2 class Linguistics.
- **Knife Fighter:** on a real Strike with a dagger, +1 class AB and "Knife Fighter — +2 precision damage" (5d4 + 2); nothing with a sword.
- **Entity Control:** offered when a Strike would drop the character; Yes held them at 0 HP with 100 temporary HP, no Dying, no Unconscious, +6 DB (Class Bonus). Entity Control ended after 1 minute; the temporary HP after 1 hour.
- **Whispered Counsel:** offered on a failed Perception check; +2 and the result read again; Focus spent, not offered a second time.
- **Share the Burden:** 30 damage to an ally: 20 taken by the Lay Healer, unreduced, 10 by the ally.
- **Shadow Projection:** the Detached Shadow token (tinted, its own vision, 1 minute); it stays within 60 feet, passes through an enemy's square, and returns beyond 60 feet or when the minute ends. It does not flank (a Strike with an ally in the same square got Flanking +2; with the shadow, nothing). **Walk the Shadow** moved the character beside it and ended the projection.
- **Check the Tail:** under Perception's actions (with Rapid Appraisal's 3 AP version); the GM's DC on the card gave the book's Success row.
- **Silent Ingress:** after Pick a Lock while Hidden, a Stealth check against each creature within 60 feet; "You remain Hidden".
- **Dabbler:** at daily preparation, a cantrip (Guidance, innate) and a class skill (Survival, shown as "Dabbler").
- **Dream Vigil** with Dream Seal (+2): when the warded creature fell into a Dreamscape, its warden was told and followed, Lucid (Projected Entry). **Lucid Instinct** offered Test the Dream for 0 AP with +2; Success, Lucid. **Stand Between** took 40 Dream HP damage onto the warden's form; **Dreamguard** held the warded form at 1 Dream HP (5 mental damage to the warden).
- **Sense Injury** (HP and conditions); **Draw Out Affliction** (the choice, after the fix below).

**Found and fixed during the test:**
1. **Two climbs and two Darkvisions** when several feats arrived at once: the sync ran concurrently. It now runs one at a time per actor, and tidies duplicates.
2. **Knife Fighter's 2 precision damage was dropped** (core): a weapon rule's damage packet takes dice only. Core 3.721.54 lets a weapon rule answer `precision: n`, added as a flat precision rider (none if immune, half if resistant).
3. **Share the Burden's damage was reduced** by the healer's defences. The book: it "cannot be reduced". Now applied ignoring defences.
4. **The Detached Shadow was treated as a creature** (core): dragging it was a Stride, an enemy's square refused it, and it could threaten and flank. Core 3.721.54 adds `registerNonCreatureTokens`; the shadow is registered.
5. **The shadow's range check read the old position**: Foundry 14 reports a moving token's animated position. Distances now read the stored position, and a character's own token is never its shadow.
6. **Walk the Shadow used Foundry's deprecated teleport option**; now a displacement waypoint.
7. **Draw Out Affliction offered Bleeding and Weakened as if they qualified.** The book allows "Mental" conditions, and neither the book nor the core lists which conditions are Mental, so a plain condition is offered marked "only if it is Mental, the GM's call". *Question for Graham.* *Settled in 0.8.1:* Graham ruled the Mental conditions on 15 December 2026 (Confused, Controlled, Dazed, Fixated, Fleeing, Frightened). The core carries the trait from 3.721.56, and only those conditions are offered.

**Noted, not changed:** Silent Ingress's Stealth card shows the core's "Set DC" box although the module compares against each observer itself. Eldritch Arts' own movement hook logs Foundry's teleport deprecation warning (Eldritch Arts, not this release).

**Not live tested** (covered by verify-block7a and mutate-block7a): Turn the Watch, Bridge Tongue, Feed the Tail, Reverse Surveillance, Falseface and Never Break Character, Fallback Identity, Supporting Papers, Second Skin, the Seamwalker, Casework and the Sleuth's checks, Mentalist, Misdirector, Pathfinder, Shadow Ethereal, Manifested Aspect, Shared Reins, Memory-Slip Touch, Dreamwalk, Shared Passage, Lucid Guide, Dream Shaper, Oneiric Resolve, Widened Vigil.

