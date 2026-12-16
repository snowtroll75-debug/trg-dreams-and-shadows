# Block 9 audit — the Grimoire spells (Chapter 8)

16 December 2026. Source: book V1.4, Chapter 8, "Grimoire Spells" (`ds.txt` from "### GRIMOIRE SPELLS" to "**SPECIALIST SPELLS**"), read in full. Extracted by `tools/content/extract-book-block9.py` into `book-text-block9.json`: 72 spells, the same count as the Appendix's Quick Reference.

**Scope:** 71 spells. Warp Space is already built (Block 5, for the Outlander). Invoke True Name is not in this chapter's list: the chapter says to use Eldritch Arts' version.

**Grades** (as in Blocks 1–8):
- **A:** automatic.
- **B:** automatic once the caster or the GM confirms a choice.
- **C:** the card does the arithmetic (a check, a counteract, a bonus applied) and the table rules on the rest.
- **D:** narrative. The card says it.

## 1. What was checked

- **No name clashes.** None of the 71 shares a name with a core spell, or with a spell in Eldritch Arts, Inner Tempest, Pillars of Faith or Echoes of Steel.
- **The core's spell vocabulary covers the combat spells:**
  - damage, basic and degree-ladder saves (`saveLadder`), conditions, status bonuses and penalties;
  - critical injuries, including the **mental** table (Explode Head), subdual damage and speed changes;
  - sustain with a repeated save (`turnSave`), reaction casts and `saveReroll` (Refracted Moment);
  - `counteract`, pending modifiers and conditionals;
  - Caster Level Modifications (the four cantrips);
  - the Disbelieve Illusion DC, which the cast card surfaces when the description says the spell can be disbelieved.
- **Block 2a's Dreamscape rules are built:** dream state with Dream HP and temporary Dream HP, Test the Dream, Shape the Dream, Resist Shaping, Discern Dream Law, Wake Yourself (Binding), Nightmare Backlash, Projected Entry, Dream Authority and the Dreamscape DC. So is Block 2b's Shadescape Boundary and Psychic Disturbance tooling, and Block 1's Interpret Dream and Find the Seam.
- **Core suffocation** exists (drowning.mjs: breath capacity, air, suffocation saves). Choke can use it (Q3).

## 2. Findings in the text (readings, not rule changes; for Q2)

- **F1 — ranges printed "30-feet", "50-feet", "60-feet":** read as 30, 50 and 60 feet.
- **F2 — Astral Weapon:** "Duration Sustained (1 minute)", with "+4 PP: the duration changes to 1 minute". Read as: sustained, or 1 minute unsustained with the warp.
- **F3 — Coil of Dread:** "Duration varies." Read as: until the end of the target's next turn (the second turn with the +4 warp), as its results say.
- **F4 — Choke:** the Critical result is the only "unaffected" one. A Success still deals 1d6 subdual damage and starts suffocation. Read as printed.
- **F5 — Explode Head:** Base Damage 1d6, but its results scale by degree (5d6 / 7d6 / 10d6 / 15d6). Read as a degree ladder, not a basic save.
- **F6 — Shadow Reprisal and Catch the Whisper** are reaction casts. Their triggers are printed in the text ("Trigger: A creature … hits you with a melee Strike") and on the Cast line ("R (somatic); Trigger …").
- **F7 — "Targets" not set in bold** in eleven entries (Grove Between Worlds, Hushed Footfall and others). This is only a parsing matter; the fields are read the same way.
- **F8 — Revealing Veil's "+1 PP" warp** raises the affected illusions' PP by 1 each time, and so can be taken repeatedly. Read so.

## 3. The spells

### 3a. Combat and general spells (40)

| Spell | Grade | How |
|---|---|---|
| Agonising Anguish (6) | A | 3d10 mental, basic Will |
| Animated Assault (4) | A | 2d8 bludgeoning in a 20-ft radius, basic Reflex; sustained: 1d8 the first time each round. +2 PP: +2d8 / +1d8 |
| Anticipate Peril (2) | A | A pending +10 status on the target's next Initiative, 10 minutes. Warps: +5 (max +30), 1 hour |
| Assimilate (12) | C | Q4 |
| Astral Weapon (2) | A/B | The chosen weapon's damage type becomes force while the effect lasts. Warps: missile weapon, size +1 step (card), 1 minute unsustained |
| Bark of the Hidden Grove (4) | C | A card with the Disbelieve DC; concealment is the GM's |
| Borrowed Horizon (8) | D | Card |
| Borrowed Scent (2) | C | Card with the Spell DC for Perception |
| Buried Footprint (6) | C | Card: −4 circumstance to Track for the area's last 10 minutes (the GM applies it) |
| Catch the Whisper (4) | B | Reaction cast; a Perception check ignoring up to 4 (6) of the penalties the player names |
| Chalk of the Impossible (0) | D | Card; CL 8 / CL 16 modifications |
| Choke (6) | B/C | Q3 |
| Cloak of the Second Face (6) | C | Card with the Disbelieve DC. A Use button on the target spends 1 AP to switch faces (card) |
| Coil of Dread (4) | A | Ladder: Partial −1 status to the next reaction attack; Failure −2 to reaction attacks; Fumble no reaction attacks, until the end of its next turn. +4 PP: the second turn |
| Crystal Shard (2) | A | Spell attack, 2d8 piercing with Serrated. +2 PP: another shard, the same attack roll |
| Dissonant Reflection (4) | A | Ladder: −1 / −2 status to attacks, no reactions on a Failure, Fumble to the end of your next turn. +4 PP: Dazed 1 |
| Echo of Intent (2) | A | A pending +2 status on Sense Motive (one, or three with the warp) |
| Explode Head (14) | A/B | Q5 |
| Fading Mark (0) | D | Card with the Disbelieve DC; CL modifications |
| False Silhouette (2) | C | A marker token (no creature) with the Disbelieve DC |
| Glass of Contradiction (2) | A | A pending +2 status on one Perception check against the target |
| Hush of the Roost (2) | B | +2 status tick-box on Stealth for whoever handles the object (card) |
| Hushed Footfall (2) | B | +2 status Stealth tick-box on the target ("heard while moving on foot") |
| Mirror of the Lost Hour (12) | C | Q6: counteract against the effect the GM names |
| Moonthread Snare (4) | A | Ladder: −5 ft / −10 ft land Speed and no Step until the start of your next turn; repeated on Sustain |
| Quieted Reflection (0) | D | Card; CL modifications |
| Recollect Detail (2) | A | A pending +2 status on one Recall Knowledge, Perception or Sense Motive check |
| Refracted Moment (8) | A | A reroll on the target's next Reflex save (Will with +4 PP), better result, a reaction |
| Resonant Fracture (8) | A | 4d10 mental in a 10-ft burst; a Failure or Fumble gives −2 status to Mental Focus until the end of its next turn |
| Returning Step (10) | B | An anchor at the cast space. Use button (1 AP, Concentrate): teleport back if within 500 ft (1,000 ft / 1 mile with the warps) and the space is free. Warps: one willing creature; one unwilling (Will save) |
| Revealing Veil (4) | C | +2 circumstance tick-box on saves and disbelief against illusions in the area; counteract with +2 PP (Q6) |
| Shadow Pin (6) | A | Ladder: −10 ft Speed / Immobilised / Immobilised and Flat-Footed; a Reflex save at the end of each turn; Sustain extends it |
| Shadow Reprisal (6) | B | Q7: offered as a reaction when a creature within 30 ft hits you with a melee Strike; 3d8 slashing, basic Reflex |
| Shatter the False World (14) | C | Q6: one counteract per illusion the GM names in the area |
| Thicket of False Paths (6) | C | Card with the Disbelieve DC; −2 circumstance Survival tick-box for those navigating it |
| Trace of Passage (2) | A | +2 status on Track and Search in that space for 1 minute |
| Trail of Pollen (2) | A | +2 status Track tick-box for the designated creatures following the target |
| Veil of the Archive (6) | B | +4 status tick-box on saves against effects reading that subject; counteract if no save (Q6) |
| Wayfarer's Notch (0) | D | Card; CL modifications |
| Witness Seal (4) | D | Card (the GM answers the 1 AP check) |

### 3b. Dreams, the Shadescape and Psychic Disturbances (31)

| Spell | Grade | How |
|---|---|---|
| Call the Thought Echo (6) | C | Occultism against the echo's Level DC (+2 with the warp) |
| Candle of Consensus (4) | B | +2 status tick-box on Aid to Shape the Dream, for the targets |
| Censer of Quiet Thought (6) | C | Card: ignore up to 2 (4) of a Psychic Disturbance's penalties to Concentrate or Mental actions |
| Citadel of the Mind (12) | A | +4 status on Resist Shaping; one reroll of a failed Resist Shaping (Q8) |
| Dream Armour (4) | A | +8 temporary Dream HP (+4 per warp), gone when the spell ends or the target leaves |
| Dream Beacon (4) | C | Card; +2 circumstance on navigation/search (Chapter 7's beacon) |
| Dream Cartography (2) | B | +2 status on retracing checks (tick-box) |
| Dream Forge (8) | A | Shape the Dream as part of the cast, +4 status, Practical (Major with +2 PP); the alteration lasts no longer than the spell |
| Dream Law Lens (6) | A | Discern Dream Law at once, without the minute, +2 status (+4) |
| Dream Visitation (6) | C | Projected Entry into the target's Dreamscape (Block 2a's entry); the simple scene, if none, is the GM's |
| Dreamkeeper's Blessing (2) | A | +2 status (+3) on saves against Dream effects while asleep or dreaming; +2 on the first Test the Dream in each Dreamscape |
| Dreamward Covenant (12) | B | Once: a reaction to stay at 1 Dream HP when damage would drop the target to 0 (not against a lethal Critical Injury) |
| Echo Anchor (8) | D | Card (Block 2b's disturbance journal: fading suspended) |
| Eclipse of Authority (10) | A/B | Will save: Partial, no +2 Authority bonus to Shape; Failure, no Resist Shaping either; repeated on Sustain |
| Familiar Anchor (4) | C | Occultism or Dream Lore against the Dreamscape DC; the four results for the GM |
| Grove Between Worlds (12) | C | Q9: a Stable Shared Dreamscape the GM opens from a preset profile; participants enter Lucid by Projected Entry |
| Ink of the Waking World (2) | B | A pending +2 item bonus on one Interpret Dream (three with the warp) |
| Lantern Across the Seam (8) | D | Card |
| Nightmare Rebuke (6) | A | 3d8 mental, basic Will; +1d8 against a creature with Authority in a Nightmare Dreamscape |
| Oneiric Exchange (4) | B | The two (three) dream-form tokens swap places, as teleportation |
| Pledge of the Waking Name (4) | C | Once: counteract against an effect suppressing its Lucidity (Q6) |
| Reflected Crossing (10) | D | Card (Block 2b's boundaries) |
| Roots of Remembrance (4) | A | +2 status (+4) on Wake Yourself, and on Nightmare Backlash after Dream Defeat |
| Roots of the Threshold (10) | C | Card; counteract when the Anchor would be moved (Q6) |
| Sanctuary of Sleep (8) | C | +2 status (+4) on Will saves against dream intrusion for sleepers in the area; counteract against an unwilling Dream Connection (Q6) |
| Seamlight (4) | B | +2 status on Find the Seam in the area; the GM says whether a boundary is present |
| Sever the Dream Thread (10) | C | Counteract against the effect the GM names (Q6) |
| Still the Boundary (16) | C | Counteract, or Occultism against the boundary's DC; the aspect held is the GM's |
| Still the Echo (4) | B | +2 status on saves against Psychic Disturbances and Dream Echoes; counteract (Q6) |
| Thread of Return (6) | A | Once: reroll a failed Wake Yourself |
| Waking Bell (8) | A | The target attempts Wake Yourself at once, with no AP (Test the Dream first if not Lucid); +2 status with +4 PP |

### Summary

| Grade | Count |
|---|---|
| A, or A/B | 27 |
| B, or B/C | 14 |
| C | 21 |
| D | 9 |

The D spells are information only (scrying, records, marks, crossings): the book states them, and nothing else can be applied.

## 4. Module work, not core seams

No core seam is expected: the core's spell vocabulary covers these spells. Three things are needed in the module, to be confirmed while building:

- **Dream hooks** for spells that touch Block 2a's actions:
  - a modifier on Resist Shaping, Wake Yourself, Test the Dream and Shape the Dream from a spell's effect;
  - a one-time reroll on a failed check;
  - temporary Dream HP.
  - Today those actions read only feats.
- **Reaction offers** for Shadow Reprisal (when a creature hits you in melee) and Refracted Moment (the core's `saveReroll`), as Block 7c offered Slip-Blade Riposte.
- **Returning Step's anchor** and its Use button.

## 5. Questions for Graham

- **Q1 — Block size.** Recommended: two parts, each installed and live tested.
  - **9a:** the 40 combat and general spells (§3a).
  - **9b:** the 31 Dream, Shadescape and Disturbance spells (§3b).
  - The planned Warping/Metamagic test matrix is folded into each part's harness.
- **Q2 — The readings F1–F8.** Recommended: as written in §2.
- **Q3 — Choke.** Recommended:
  - The degree damage and air loss are applied.
  - The target starts suffocating, as the core's suffocation rules have it: its air runs down, and a creature out of air makes the core's suffocation saves.
  - It cannot complete verbal components while choked (a card line, and the core's verbal-component gate if it exists).
  - Each Sustain repeats the save.
  - Alternative: the damage only, with the suffocation stated on the card for the GM.
- **Q4 — Assimilate.** Recommended: C. A card for each minute of the link (memories, then statistics, then spells, then abilities), with the GM applying them. The spell's ending conditions are stated. Taking over another creature's statistics automatically would be large and fragile.
- **Q5 — Explode Head.** Recommended, all automated:
  - the damage ladder, with the Minor or Serious **mental** critical injury on a Failure or Fumble;
  - if it reduces the target to 0 HP and the target is still alive, a Fortitude save, where Failure or worse kills it;
  - when it dies, every creature within 20 ft takes a Minor **piercing** critical.
  - Whether a creature "has a head and would die if it were lost" is the caster's and the GM's call, confirmed on the card.
- **Q6 — Counteract spells** (Mirror of the Lost Hour, Sever the Dream Thread, Shatter the False World, Revealing Veil's +2, Pledge, Roots of the Threshold, Sanctuary, Still the Echo, Veil of the Archive). Recommended:
  - the core's counteract roll, using the spell's PP and your casting statistics;
  - the GM names the effect and its PP when nothing on the target carries it;
  - the outcome is applied where the effect is on a token, and stated where it is not.
- **Q7 — Shadow Reprisal.** Recommended: offered as a reaction prompt when a creature within 30 ft that casts a shadow hits you with a melee Strike (an ally within 30 ft with the +4 PP warp). Accepting casts it with its PP. Catch the Whisper stays a manual reaction cast, because its trigger is a sound only the table can judge.
- **Q8 — Rerolls** (Citadel of the Mind, Thread of Return, Refracted Moment). Recommended: offered on the check's card ("Reroll — Citadel of the Mind"), using the new result (the better result for Refracted Moment, as printed).
- **Q9 — Grove Between Worlds.** Recommended: the cast posts a GM button "Open the Grove". It creates a Shared, Stable Dreamscape scene from a preset profile (100 ft grove, Subtle and Practical changes only, no combat). The caster and the participants enter Lucid by Projected Entry, and the caster has Dream Authority. The GM can edit the scene afterwards.

## 6. Graham's rulings (16 December 2026)

- **Q1:** 9a then 9b, each installed and live tested.
- **Q3 — Choke:** use the core's suffocation rules: damage and air loss, suffocation saves, no verbal components; Sustain repeats the save.
- **Q4 and Q5:** both readings confirmed. Explode Head is fully automated; Assimilate is a minute-by-minute card.
- **Q2 and Q6–Q9:** "Your recommendations for all":
  - the readings F1–F8;
  - the core counteract roll, the GM naming the effect and its PP;
  - Shadow Reprisal offered as a reaction;
  - rerolls offered on the check's card;
  - Grove Between Worlds' GM button.

### Block 9b ruling (16 December 2026)

- **Q10 — Citadel of the Mind.** Resist Shaping has no check of its own (the resister sets a DC of 10 + Mental Focus). Graham: **"DC +4, force reroll"**. The resister's Resist Shaping DC is 4 higher; once during the spell, if the shaper still succeeds against it, the shaper rerolls and must use the new result.
