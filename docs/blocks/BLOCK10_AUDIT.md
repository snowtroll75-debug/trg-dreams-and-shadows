# Dreams & Shadows — Block 10 audit: Chapter 6, Gear

16 December 2026. Source: *TRG Prime: Dreams & Shadows* V1.4 (`tools/inventory/ds.md`, lines 5811–6938). Compared against TRG Prime core 3.721.62 and D&S 0.13.0.

Scope: 11 weapons, 3 armours (and the new **Discreet** trait), 20 pieces of gear, 50 poisons. Nothing in the book has been changed; each finding proposes a reading or asks for a ruling.

## 1. What the core already does

- **Weapons:** every printed trait exists in the core (Agile, AR, Concealable, Deadly, Disarm, Exotic, Finesse, Keen, Parry, Serrated, Sweep, Thrown, Trip, Versatile). The core's own convention is a bare "Deadly" (the Composite Longbow, the Elendaris). It also puts "Exotic" among an exotic weapon's traits, so the Stiletto, Throwing Needle and exotic weapons need no change.
- **Race weapons:** a weapon whose trait names the wielder's race or heritage is one category easier for them (`racialWeaponMatches`, 3.677.0). That covers the Gutterfang (Goblin), Lynxaran Huntblade (Felinaris), Memory Staff (Somnari) and Roosthook (Corveth), with no D&S code.
- **Poisons:** the core runs a poison from `flags.trg-prime.consumable.affliction`:
  - delivery, incubation and duration;
  - for each stage: effect, interval, damage, conditions and a critical flag, plus one `conditionDuration` for the stage.
  - The core's own poisons carry this data ready-made; there is no parser for the printed line. D&S will parse the book's 50 stage lines in its build tools, and the checks will hold every parsed stage to the printed text.
- **Gear:** a `goodsUse` flag marks working goods (the Grappling Hook is `grapplingHook`). Item uses are the core's (`uses {value, max}`).

## 2. Readings (proposed; no ruling needed unless you disagree)

- **F1 — The bracket that ends a stage is its interval.** This is the book's own format: "Stage 1 … (1 round)". That includes dice brackets: Crow's Mercy "Stage 2 unconscious (1d4 hours)" means the next save comes after 1d4 hours, and the creature is unconscious until then.
- **F2 — A bracket followed by more effects is that condition's own duration.** For example, Assassin's Eclipse Stage 3 reads "12d6 poison damage, paralyzed (1 round), sickened 3 and a poison critical": paralyzed lasts 1 round.
- **F3 — A stage with no closing bracket keeps the previous stage's interval.** Eleven stages end on "a poison critical" or a condition with its own bracket: Assassin's Eclipse 3, Dream-Eater 3, Last Whisper 3, Mirror Wasp 2 and 3, Night Tyrant 3, Pale Judge 3, Quietblood 3, Silkgrave 3, Umber Scorpion 3, Widow's Ledger 3 and Widow Queen 3.
  - Where that stage has a single condition with a bracket (for example "paralyzed (1 round) and a poison critical"), the bracket becomes the stage's condition duration, which the core already supports.
- **F4 — Sentences after the stages go on the card.**
  - Crow's Mercy: noise doesn't wake the victim.
  - Dream-Eater Distillate, Dreamless Draught and Nullsleep Extract: not natural sleep, so no voluntary Dreamscape entry.
  - Dreamless Draught: "fatigued 2 after waking".
  - The core poison cards print the item's description, so these stay with it. No automation is proposed.
- **F5 — Gear bonuses become the core's conditional bonuses, ticked on the check** (each applies only "when the equipment can reasonably contribute", page 6099):
  - Cipher Wheel: +2 item to Linguistics.
  - Forgery Case: +2 item to Create Forgery.
  - Dream Analyst's Case: +2 item to Interpret Dream.
  - Threshold Surveyor's Frame: +2 item to Find the Seam, only at its full 10 minutes.
  - Surveillance Kit: +2 item to Surveillance, only stationary.
  - Listening Cone: +2 item to Perception through a barrier.
  - Mirror Probe: −2 circumstance to Perception through the mirror.
  - Cartographer's Field Case: +1 item to Chart Route.
  - Climber's Pick: +1 item to Climbing on hard surfaces, while wielded.
  - Scout Harness: +1 item to checks and saves against falling while attached to a rope.
- **F6 — Gear that is text:**
  - The Folding Grapnel is a grappling hook (`goodsUse: grapplingHook`).
  - The Trapmaker's Roll counts as a Snare Kit (text) and has 10 uses; replacements cost 4 gp each. Flick-Trap Improviser itself only needs "mundane junk", so the roll is never demanded.
  - Threshold Chalk's +2 circumstance, the Glass Cutter's ladder, the False-Bottom Satchel's DC 15, Signal Thread's DC 15, the Dead-Drop Capsule and Silent Door Wedges are card text for the GM.
- **F7 — Weapon special rules are card text:** the Sleeve Blade's 0 AP draw once a round, the Spring Baton being Tiny when collapsed, and the Weighted Scarf worn as clothing.
- **F8 — Armour:**
  - Categories come from the description headings: the Concealed Jack and Scout Harness are Light, Hidden Mail is Medium.
  - **Discreet** is registered as a trait (`registerTraits`), and its rule (Perception against the wearer's Deception DC) is the description's text for the GM.
- **F9 — Trailing "#" after Winter Widow Venom** is a stray mark in the docx, not text; it is dropped.

## 3. Questions for Graham

- **Q1 — Stages whose conditions last different times.** Five stages give two conditions different durations:
  - Assassin's Eclipse 3: paralyzed (1 round), sickened 3 for the stage.
  - False Dawn Draught 3: confused (1 round), sickened 1 (1 minute).
  - False Moon Elixir 2 and 3: confused (1 round), with dazed 1 or sickened 2 (1 minute).
  - Foxglove Mirage 3: confused (1 round), sickened 2 (1 minute).
  
  The core gives a stage one duration for all its conditions. **Recommended:** a small core seam (3.721.63) so a stage's condition can carry its own duration. Alternatives: give each such stage its longest duration, or print the split on the card for the GM.
- **Q2 — "bleed damage" in a stage.** Black Lace Venom: "Stage 2 1d6 poison damage and 1d4 bleed damage"; "Stage 3 … 1d6 bleed damage". Stage conditions take a number, not dice. **Recommended:** roll the die when the stage takes hold and give Bleeding of that value (the same core seam: a condition value may be a die). Alternatives: roll it as extra damage at each interval, or print it for the GM.
- **Q3 — The Roosthook's description** is a copy of the Memory Staff's ("a carefully balanced hardwood or metal-cored staff …"), although the Roosthook is a 1d6 piercing pick. Should I ship it as printed, ship it with no description beyond its statistics until you supply one, or do you have the intended text?
- **Q4 — Gravebell Resin** is ingested but activates with Interact (2 AP). Every other ingested poison is 1 AP, and every injury, contact and inhaled poison is 2 AP. Keep 2 AP as printed, or 1 AP?

## 4. Plan once ruled

- **Packs:** `ds-weapons` (11), `ds-armour` (3), `ds-gear` (20) and `ds-alchemical` (50). Each extends the matching core pack, with fixed ids, and the descriptions are cut from the book.
- **Poisons:** a parser in the build tools turns each stage line into the core's affliction data. The checks hold every parsed stage (damage, conditions, interval, critical) to the printed text.
- **Core 3.721.63:** only if Q1 or Q2 take the recommendation.
- **Release:** D&S 0.14.0.

## 5. Graham's rulings (16 December 2026)

- **Q1:** "Core seam: own durations". Core 3.721.63 lets a stage's condition carry its own duration.
- **Q2:** "Roll it, give Bleeding". The die is rolled when the stage takes hold and gives Bleeding of that value (same seam: a condition value may be a die).
- **Q3:** "Stats only for now". The Roosthook ships with its statistics and no description until Graham supplies one. **Supplied 17 December 2026** (Dreams & Shadows 1.0.0): the Roosthook carries Graham's text word for word.
- **Q4:** "1 AP like the others". Gravebell Resin activates with Interact (1 AP).
- The readings F1–F9 stand.
