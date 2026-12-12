# Dreams & Shadows — Block 2a audit: the Dreamscape engine (Chapter 7)

12 December 2026. Source: `Dreams_and_Shadows_V1_4.docx`, Chapter 7 from "Dreams & the Sleeping Mind" to "Follow the Dream" (the text copy's lines 6961–7573, about 6,500 words), read in full. Block 2b (the Shadescape, False Perception, Psychic Disturbances) is not part of this audit.

Grades: **A** fully automated; **B** automated with a GM or player choice; **C** the card states it and the table applies it; **D** GM narrative only.

## 1. The one design change: how the dream form is held

The architecture agreed on 11 December put the dream form on a token **linked** to the character, with Dream HP kept in a flag, and two core seams to route damage (D1) and healing (D2) to it. Reading the core again for this audit, that has a flaw and a simpler alternative.

- **The flaw.** The core's damage share (`registerDamageShare`) runs *after* temporary HP. A blow to the dream form would drain the body's temporary HP first. Chapter 7 says the dream form gets its own copy ("Existing Temporary HP are duplicated as Dream Temporary HP"), and the share can't tell which token was hit.
- **The alternative (proposed).** The dream form is an **unlinked token** of the same character. Foundry gives an unlinked token its own copy of the actor, stored as differences from the original (an *actor delta*). So:
  - **HP and temporary HP** on the dream token are its own from the first moment, equal to the body's at entry (Chapter 7: "Dream HP begins equal to the creature's current physical HP … Existing Temporary HP are duplicated"). Damage and healing to the dream token change only them. **Seams D1 and D2 are no longer needed.**
  - **Everything else stays shared.** The module catches every other change made to the dream actor (PP, Conviction, Focus uses, spell uses, an item's uses) and writes it to the real character instead, so the two never drift apart (Chapter 7: "Only HP is separated").
  - **Ammunition** spent by the dream form is *not* forwarded: it stays in the dream copy and vanishes with it ("Ordinary ammunition … is not deducted from the physical creature's ammunition").
  - **Conditions and injuries** laid on the dream token stay on the dream copy and vanish when it leaves ("conditions created purely within the Dreamscape end when the creature leaves it"). Conditions the character had on entry carry over, because the copy starts from the character.
- **What still needs the core.** When the dream token reaches 0 HP, the core would make it Dying. Chapter 7 says it suffers **Dream Defeat** instead, with no Dying and no Dying save. A Death result on a Critical Injury table becomes Dream Defeat too. That needs one new seam (**D1′**, below). D2 is dropped.

## 2. The rules, and how each is built

| # | Rule (Chapter 7) | How | Grade |
|---|---|---|---|
| R1 | A Dreamscape is a scene flagged as one, holding its **profile**: Name, Level and DC, Type (Personal / Shared / Persistent / Intrusive, any mix), Stability (Fluid −2 / Stable +0 / Rigid +2 / Locked +5), Entry, Anchor, Authority, Dream Laws, Properties (Binding, Nightmare, Distorted Time, Sealed, Echoing, Mirrored, Parasitic, Sentient, Contagious), Exits, Waking Consequence, Collapse, Inhabitants | A **Dreamscape** tab on the scene's configuration. The Level DC is the core's level DC; a Dreamscape made by an effect takes that effect's DC when it says so | A |
| R2 | **Mental Entry** and **Projected Entry**: the body stays behind; a dream form appears | GM tool **Enter Dreamscape** (and the API that abilities call): choose the creatures, the Dreamscape, the entry type; places each one's dream token there and records the entry | A |
| R3 | **Physical Entry**: the creature and its gear cross | Moves the creature's own token to the Dreamscape scene. Normal HP, normal death. "Must always be explicitly stated" — it is only ever a deliberate choice in the tool | A |
| R4 | Dream form uses normal statistics; **Reflected Gear** works, passive magic included | Falls out of §1 (the copy *is* the character) | A |
| R5 | Ammunition not deducted; **consumables, charged items, limited-use activations and costly material components** are not duplicated and can't be used unless the effect permits or the entry is physical | Ammunition: §1. The others: refused on a dream form with the reason (needs a refusal hook for consumables and activations, see Q7) | B |
| R6 | PP, Conviction, Focus and spell uses shared; entering is not a rest | §1 | A |
| R7 | Time passes at the same rate; dreamtime gives no extra Daily Preparation, PP, Refocus, Crafting or training | Nothing to build: the core's rest and preparation run on the waking world's clock. Distorted Time is a profile note | A / D |
| R8 | **Lucidity**, a rules state (not a condition) | A flag on the dream form, with a status icon and a line on the sheet. Lasts until the creature leaves the Dreamscape | A |
| R9 | Somnari **Dream Awareness**: automatically Lucid on entry | Set at entry | A |
| R10 | **Test the Dream** (1 AP, Concentrate, Mental; Mental Focus vs Dreamscape DC; Critical: Lucid and one peculiarity; Success: Lucid; Partial: +2 circumstance to the next Test before the end of next turn; Fumble: no retry for 1 minute) | Skill action, offered only while in a Dreamscape and not Lucid. +2 for "told by a trusted creature" as a ticked option. The Critical's peculiarity is the GM's | A (peculiarity D) |
| R11 | **Dream Authority**: from the profile (Anchor, creator, ruler, controller) or an ability; several may hold it | Listed in the profile; an ability adds its holder | A |
| R12 | **Shape the Dream** (2 AP; Lucid; Mental Focus vs DC + Stability + scale: Subtle +0, Practical +2, Major +5, Fundamental +10, Authority only; +2 circumstance with Authority; Critical: lasts until changed or the scene ends; Success: 10 minutes; Partial: to end of next turn; Fumble: twisted, and no Shaping until end of next turn) | Skill action; the dialog asks the scale and refuses Fundamental without Authority. The card states the duration. **What appears is the GM's** (see Q4) | B (manifestation D) |
| R13 | **Limits of Dream Shaping** (no healing, no memories, no magic items, no Anchor destruction…) | Printed on the Shape the Dream card and its sheet text | C |
| R14 | **Resist Shaping** (Reaction; holder of Authority; the shaper's DC becomes the higher of the DC or your Mental Focus DC, 10 + your modifier; spent before the roll; several resist: the highest) | A reaction offered, before the roll, to each creature with Authority that can perceive the shaper | A |
| R15 | **Dream Laws** (cannot be disbelieved) | Listed in the profile; shown to a creature that has discerned them | C |
| R16 | **Discern Dream Law** (1 minute; Lucid; observed 1 minute; Occultism or Dream Lore vs DC; Critical: two Laws and +2 circumstance to exploit/resist one; Success: one; Partial: a clue; Fumble: a wrong conclusion) | Skill action, with any specialist skill (as Interpret Dream already offers). On a Success or Critical the next undiscovered Law(s) are revealed to that character; the Fumble's false reading is the GM's | B |
| R17 | **Anchors** | Profile text: Nature, Manifestation, Severance | D |
| R18 | **Dream HP** = current HP, max = normal max, temporary HP duplicated, mind conditions carried over; healing in the dream restores Dream HP | §1 | A |
| R19 | Dream damage uses DB, DR, resistances; normal criticals and injuries; dream injuries, Bleeding, conditions vanish on leaving | §1 (they are on the dream copy) | A |
| R20 | An effect that would kill the dream form outright (a Death critical result) → 0 Dream HP and Dream Defeat | Seam D1′ | A |
| R21 | **Dream Defeat** at 0 Dream HP: no Dying; expelled; physical HP unchanged | Seam D1′: the dream token is removed, a card posted | A |
| R22 | **Waking**: the body genuinely waking ends Mental Entry | When the body's sleep ends (Unconscious removed from a sleeping body, or the GM's "Wake" button), its dream forms are removed | B |
| R23 | **Wake Yourself** (1 AP; Lucid; Mental or Projected; automatic, unless **Binding**: Will save vs DC; Partial: +2 next attempt; Fumble: no retry until end of next turn) | Skill action | A |
| R24 | **Binding** doesn't stop external waking; **Trapped** minds | Binding: R22 still applies. Trapped: a profile switch; while set, waking the body does not end the dream | A |
| R25 | **Unattended body**: physical damage hits physical HP; body at 0 HP ends the connection; body dies → dream form gone and creature dead | The body token keeps the real HP. At 0 HP or death, its dream forms are removed | A |
| R26 | **Projected Entry**: body Unaware and can't act; body damaged → Level-based Will save, Partial or worse ends the projection | A "Projecting" effect on the body (see Q5). On damage to the body, the save is rolled and the dream form removed on Partial or worse | A |
| R27 | **Nightmare Backlash** (Nightmare property; on Dream Defeat; Will vs DC; Critical: nothing; Success: Level mental damage; Partial: 1d6 + Level, Frightened 1; Failure: 2d6 + Level, Frightened 2, Fatigued +1; Fumble: 2d6 + 2 × Level, Frightened 3, Fatigued +1; no Critical Injury) | Rolled automatically on expulsion, applied to the waking creature through the core | A |
| R28 | **Waking Consequences** other than Backlash | Profile text, shown on the expulsion card | D |
| R29 | **Dreamscape Collapse**: Mental and Projected entrants expelled; physical entrants as the profile says | GM button **Collapse**: removes the dream tokens; posts the profile's Collapse text for physical entrants | B |
| R30 | **Rest**: Dream Defeat or Backlash denies that sleep's rest | A flag the core's rest reads (see Q6) | B |
| R31 | **Exits** (Open, Conditional, Hidden, False) | Optional Regions on the Dreamscape scene: an Open Exit removes a Mental or Projected entrant who enters it; the others are the GM's (see Q3) | B |
| R32 | **Shared Dreamscapes**; Astral Conclave counts as one, its own limits kept | A Shared profile; Astral Conclave gets a Dreamscape with its spell's limits (no Authority, no Shaping, no dream combat) | B |
| R33 | Somnari **Shared Dream** (Block 1's item) | Creates a Shared, Mental-entry Dreamscape with everyone Lucid and the race's limits | A |
| R34 | **Dream Connections, Routes, Distance, Physical Portals, Dimension of Dreams, Planar Dreamscapes, Overlap, Contagion** | Profile text; the Dream Route check as a GM-requested roll (Dream Lore / Occultism vs the route's DC, its five results on the card) | C / D |
| R35 | **Dream Beacons**: +2 circumstance to find or navigate toward a Dreamscape | A ticked option on those checks | B |
| R36 | **Follow the Dream** (Reaction; Lucid; a creature you perceive leaves through a Dream Connection; Dream Lore or Occultism vs the connection's DC; Partial: Dazed 1 until end of next turn; Fumble: diverted) | Offered when a creature leaves through an Exit Region marked as a Connection; on a Success the follower's dream token moves with it | B |
| R37 | Block 1 items whose Dream parts wait for this block: Lucid Awakening's Dreamscape trigger, Aelun's Shape the Dream bonus, Wakeful Mind | Wired: the trigger reads "a save made by a creature in a Dreamscape"; Aelun's bonus joins Shape the Dream; Wakeful Mind as its text says | A |
| R38 | The six actions **appear only while in a Dreamscape** | Needs a small core seam (D9) | A |

## 3. Core seams

| Seam | Why | Proposal |
|---|---|---|
| **D1′** (replaces D1) | Dream Defeat instead of Dying (R20, R21), and a Death critical result becomes Dream Defeat | `registerZeroHPHandler(key, handler)`: asked when a creature would reach 0 HP or be killed outright, before the Dying machinery. A handler that claims it (`{ handled: true }`) stops the Dying, death and Massive Damage steps for that creature. Mirrors the damage share's place in `applyDamageAndCheckDying` |
| ~~D2~~ | Healing in a Dreamscape | **Not needed** with §1 |
| **D9** (new) | The six Dream actions show on the sheet only in a Dreamscape | A `shownWhen(actor)` predicate on registered skill and basic actions, read by the sheet alongside 3.721.45's `hiddenByDefault` |
| **D10** (new, if Q7 says refuse) | A dream form may not use a consumable, a charged item or a limited-use activation | A `registerItemUseRefusal(key, refuse)` asked before a consumable or activation is used |

## 4. Questions for Graham

**Q1 — The dream form (§1).** Unlinked dream token with only HP separate (proposed), or the original linked token with Dream HP in a flag and seams D1 and D2?

**Q2 — Who can put a creature into a Dreamscape?** Proposal: the GM's **Enter Dreamscape** tool, plus any ability or spell that grants entry, calling the same code. Players do not get a general "enter" button.

**Q3 — Exits as Regions.** Proposal: the GM may draw an Open Exit as a Region on the Dreamscape scene; a Mental or Projected entrant who steps into it leaves (and a Connection Exit offers Follow the Dream). Conditional, Hidden and False Exits are the GM's to run. Optional on any Dreamscape.

**Q4 — Shape the Dream's result.** Proposal: the check, its modifiers, the Authority gate and the duration are automated; *what* appears is drawn by the GM (cover, a bridge, difficult terrain). Alternatively, Practical changes that make **difficult terrain in one space** or **lesser cover** could be placed automatically as a Region for the stated duration.

**Q5 — The projecting body.** Chapter 7: the body is "Unaware of its surroundings and cannot take normal actions". The core has no Unaware condition. Proposal: a "Projecting" effect that makes the body Flat-Footed and unable to take actions (AP refused) until the projection ends. And "a Level-Based Will saving throw": against whose Level DC? Proposal: the Dreamscape's DC, or the projecting effect's Level DC when it has one.

**Q6 — Rest after Dream Defeat or Backlash.** Proposal: a flag that makes the core's next rest give no rest benefit for that night, with a card saying why. This needs a small core read in the rest workflow (part of D1′'s release).

**Q7 — Consumables in the dream.** Refuse a consumable, charged item or limited-use activation used by a dream form, with the reason (seam D10), or leave it to the table with a reminder on the card?

**Q8 — Lucid Awakening's Dreamscape trigger.** Proposal: "anything originating in a Dreamscape" is any saving throw made by a creature that is in a Dreamscape against a creature, hazard or effect on that Dreamscape.

## 5. Readings (stand unless Graham says otherwise)

1. **Dream Lore** is the specialist skill of that name; wherever the book says "Occultism or Dream Lore", any specialist skill the character has is offered, as Interpret Dream does.
2. **Mental Focus DC** for Resist Shaping is 10 + the reactor's total Mental Focus modifier, as printed.
3. **Shape the Dream's +2 with Authority** and Stability are applied automatically; the scale is the player's choice in the dialog.
4. **Lucidity** is lost on leaving; re-entering means Testing the Dream again (a Somnari is Lucid again at once).
5. **Mind conditions carried over at entry** are whatever the character has then; the GM may remove any that are purely physical before the creature enters.
6. **The dream token's disposition, vision and ownership** copy the body's token.
7. **Nightmare Backlash** is laid on the waking creature (the real character), as genuine damage, through the core's damage and condition helpers.

## 6. Build plan once ruled

1. Core release with D1′ (and D9, D10 and the rest flag as ruled), tested and published as usual.
2. Module: the Dreamscape tab and profile; Enter / Collapse / Wake tools and the entry API; the dream-token sync; the six actions; Backlash; Exits; Shared Dream and Astral Conclave; Block 1's three Dream parts.
3. Tests, then a live test as GM and as the player in the Test world: Mental entry and a fight to Dream Defeat with Backlash; Projected entry with the body struck; Physical entry; Shaping with and against Authority; Wake Yourself in a Binding Dreamscape; a Somnari Shared Dream.

## 7. Graham's rulings (12 December 2026)

| Q | Ruling |
|---|---|
| Q1 | **Linked dream token, Dream HP in flags, seams D1 and D2** (the §1 unlinked proposal is not taken). Consequence: D1 must be asked by token and **before** temporary HP, so the dream form's duplicated Dream Temporary HP absorb first and the body's temporary HP are untouched. Conditions, injuries and ammunition laid on the dream form land on the real character and are tracked by the module: ammunition is refunded, dream-made conditions and injuries are removed on leaving. |
| Q2 | Yes: GM Enter Dreamscape tool plus granting abilities and spells; no general player button. |
| Q3 | Yes: Open Exits as optional Regions; Conditional, Hidden and False Exits are the GM's. |
| Q4 | As recommended: check, scale, Authority gate and duration automated; what appears is the GM's. |
| Q5 | As recommended: a "Projecting" effect (Flat-Footed, no actions; Flat-Footed confirmed after the live test, knowing that with a linked token the dream form is Flat-Footed too); the Will save is against the projecting effect's Level DC when it has one, otherwise the Dreamscape DC. |
| Q6 | Yes: Dream Defeat or Nightmare Backlash denies that night's rest benefit (core read in the rest workflow). |
| Q7 | Refused: seam D10, a dream form can't use a consumable, charged item or limited-use activation unless the effect permits or the entry is physical. |
| Q8 | Yes: any saving throw made by a creature in a Dreamscape against a creature, hazard or effect on that Dreamscape. |
