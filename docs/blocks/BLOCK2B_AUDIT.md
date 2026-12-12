# Dreams & Shadows — Block 2b audit: the Shadescape, False Perception, Psychic Disturbances (Chapter 7)

12 December 2026. Source: book V1.4, Chapter 7 from "The Shadescape" to "Using These Rules" (`tools/inventory/ds.txt`, about 4,200 words), read in full.

Grades: **A** fully automated; **B** automated with a GM or player choice; **C** the card or sheet states it and the table applies it; **D** GM narrative only. **N** a rule that says something does *not* happen; the build is checked to make sure nothing does it.

## 1. What this half of the chapter is

Most of it is adjudication guidance, and much of that is negative ("being within the Shadescape does not by itself satisfy a requirement to be in Dim Light"; "there is no universal Close Portal skill action"; "Sense Magic should not become a universal truth detector"). The mechanical content is small:

- **Shadescape Boundaries**: four states, stability, anchors, crossing, perceiving across, and what Find the Seam (Block 1) reveals about them.
- **Psychic Disturbances**: a profile "designed much like a hazard", four persistences, and two sample disturbances with real rules: *The Last Argument* (Rising Hostility) and *The Quiet Room* (Mental Interference, The Other Thought).
- **False Perception**: a classification of what deceives a creature and which existing procedure resolves it. It adds no new rule.

## 2. The rules, and how each would be built

### The Shadescape

| # | Rule | How | Grade |
|---|---|---|---|
| S1 | The Shadescape is a real plane: wounds, deaths and objects are real | Nothing to build. A Shadescape scene is an ordinary scene (no dream form, no Dream HP) | N |
| S2 | A scene can be marked as a Shadescape location | A "Shadescape" option in the Dreamscapes panel's scene setup (renamed **Planes & Dreams**), shown on the panel. It changes no rule | C |
| S3 | No universal light level; being in the Shadescape is not Dim Light or Darkness; the plane is not one shadow; magic, Stealth, Kornargon abilities are not empowered | The marking changes nothing in the core's light, shadow, Stealth or casting. Checked by a test that the flag is read nowhere but the panel and Find the Seam | N |
| S4 | Travel between reflected locations: Survival or Planes; Shadow Lore may replace Planes for Shadescape geography | A GM-requested roll in the panel (skill offered: Survival, Planes, or a specialist skill such as Shadow Lore), DC set by the GM. Distances are the GM's | C |
| S5 | **Boundaries**: Latent, Thin, Open, Breached; Stable or Unstable; direction (Two-Way, One-Way, Conditional); senses across; Anchor; how it closes | A **Boundary** marking on a Region (either plane's scene): state, stability, direction, Level or DC, senses across, Anchor, Closing, and for a Breach its Visibility, Interaction, Movement and Collapse. Shown to the GM | C |
| S6 | Crossing an Open Boundary "uses normal movement" | Foundry's own **Teleport Token** region behaviour (no new code): the GM adds it to the Open Boundary's Region, as for any scene link. Latent and Thin boundaries get no crossing | B |
| S7 | **Find the Seam** (Block 1) on a boundary: Success, the kind of space; Critical, exact point, kind, stability, passage and direction, and for a Shadescape Boundary its state; +2 on the next check with it | Block 1's action reads the marked Boundary (or Dreamscape Exit) Region nearest the investigator and whispers what the degree reveals, with the DC from the Region's Level. The +2 is already offered | A |
| S8 | Planar Bleed, Reflected Locations, Shadow Echoes, Detached Shadows, Distance, Natives | Profile text where a location needs it. Nothing automatic ("has only the effects stated by the location") | D / N |
| S9 | **Shadescape hazards** (Distance Fold, False Reflection, Hungry Dark, Shadow Lag, Threshold Shear) "use the existing hazard framework … each should define its own Level, detection, checks…" | **Not built.** The book gives names but no stat blocks, and I must not invent them. The GM builds them as core perils (an NPC with the Peril section) | D |
| S10 | Shadow Walk unchanged; no Shadow Resonance subsystem | Nothing to build | N |
| S11 | Closing a boundary: no universal action | Nothing to build; the Region's "Closing" text | N / D |

### False Perception & Altered Reality

| # | Rule | How | Grade |
|---|---|---|---|
| F1 | The ten kinds of false perception, each with its own existing procedure (disbelief, Pierce Disguise, Sense Motive, saves, Perception, Dreamscape rules, planar rules) | Nothing new to roll: the core's disbelief, Pierce Disguise and Detect Deception stand. A one-page GM reference (journal) in the module | D |
| F2 | No disbelief unless the effect says so; one creature's disbelief is not everyone's; a disbelieved effect goes wholly unless it says otherwise | Already how the core's disbelief works; checked, not changed | N |
| F3 | Dream Reality: things in a Dreamscape are not illusions; Lucidity does not reveal illusions | Block 2a already never offers disbelief for Dreamscape features; Lucidity grants nothing about illusions | N |
| F4 | Detecting magic is not detecting lies | Sense Magic is unchanged | N |

### Psychic Disturbances

| # | Rule | How | Grade |
|---|---|---|---|
| P1 | Not a fifth tradition; no Psychic trait; Mental where appropriate | Nothing to build (Block 1 added no Psychic trait) | N |
| P2 | A disturbance need not be a spell; no universal Dispel; investigation by Sense Mental Effect, Sense Magic, Occultism, Read Spiritual Echo (only an active Ethereal manifestation) | Card text on the disturbance; the core's skill actions unchanged | C |
| P3 | **Profile**: Name, Level, Type (Imprint, Thought Echo, Emotional Residue, Scar, Collective Resonance, Mental Static, Precognitive Echo), Traits, Tradition, Area/Object, Persistence, Manifestation, Trigger, Effect, Investigation, Resolution | A **Disturbance** is a core peril (an NPC with the Peril section, as Pillars of Faith's haunts are) plus a Dreams & Shadows section holding the profile, with its Area as a Region on the scene. The peril's armed / suppressed / resolved states carry over | B |
| P4 | Passive disturbances only manifest; Active ones are hazards | Passive: the profile is shown, nothing rolls. Active: the peril's trigger and effect, as a haunt's | B |
| P5 | Persistence: Fading (gone after a stated period), Sustained, Fixed, Recurring | Fading: resolved automatically when its period runs out (world time). Recurring: the peril re-arms when the GM marks its trigger as recurring. Sustained and Fixed: resolution is the GM's | B |
| P6 | Psychic Contamination only where a profile says so | Profile text; an effect the GM may lay from the profile | C |
| P7 | Disturbances and Dreamscapes, and the Shadescape, stay separate systems | Nothing merges them | N |
| P8 | **The Last Argument** (Level 4, Thought Echo and Emotional Residue, Emotion, Ethereal, Fixed). Rising Hostility: after 10 minutes with two or more intelligent creatures, whenever one openly contradicts another, **both** make a Will save against the Disturbance DC. Critical: immune for 1 hour; Success: nothing; Partial: irritable, no penalty; Failure: Frightened 1; Fumble: as Failure, and for 1 minute neutral disagreement reads as hostility | Shipped as a disturbance in a compendium. A GM button **Contradiction** on it: pick the two creatures, both roll Will against DC 14 (Level 4), results applied; immunity for 1 hour recorded and honoured; the Fumble's minute noted on the card. Whether 10 minutes have passed and whether a contradiction happened are the GM's | B |
| P9 | The Last Argument's resolution: read the original will aloud in the room; destroying the house moves it to the foundation | Profile text; the GM marks it Resolved | D |
| P10 | **The Quiet Room** (Level 7, Mental Static and Psychic Scar, Mental, Ethereal, 20-foot radius, Fixed). Mental Interference: −2 circumstance to Concentrate and Mental actions within; telepathy originating in or passing through it has its range halved; abilities without those traits are unaffected | Shipped as a disturbance with a 20-foot Region. The −2 is applied to any check whose traits include Concentrate or Mental, by a creature whose token is in the Region (core seam E1 below). Telepathy range is a card line (the core has no telepathy range to halve) | A (penalty) / C (telepathy) |
| P11 | The Quiet Room's The Other Thought: a Fumble on a Mental or Concentrate action within it → the creature hears "Let me finish." in its own voice | On the core's `trgPrimeCheckResolved` (it already carries traits), a whisper to the creature's owners | A |
| P12 | The Quiet Room's resolution: destroy the iron chair → becomes Fading, gone in 24 hours | A GM button **Make Fading** sets the 24-hour clock (P5) | B |

## 3. Core seams

| Seam | Why | Proposal |
|---|---|---|
| **E1** (new) | The Quiet Room's −2 circumstance to Concentrate and Mental actions in an area | `registerCheckModifier(key, fn)`: asked when a check's modifiers are built, `fn({ actor, token, type, subject, traits })` returns modifiers to add (`[{ label, value, type }]`). It must see the traits of the **action** being taken (Concentrate on a skill action, a spell's traits on its casting check), not only of what provoked a save. I will confirm in the build which checks already carry their traits and make the ones that don't. |

No other core change is needed. Find the Seam, Regions, perils, Teleport Token and the check hook already exist.

## 4. Questions for Graham

**Q1 — Disturbances as perils.** An Active disturbance as a core peril (NPC with the Peril section, like Pillars of Faith's haunts) plus a Region for its area? Or a Region alone with the profile and no actor?

**Q2 — The Quiet Room's −2.** Build core seam E1 so the penalty applies automatically in the Region? Or leave it as a card line the table applies?

**Q3 — Rising Hostility's trigger.** A GM button where you pick the two creatures, with the 10 minutes and the "open contradiction" left to your judgement (recommended)? Or should the module time the 10 minutes from when tokens enter the Region?

**Q4 — Shadescape Boundaries.** A Boundary marking on Regions (state, stability, direction, senses, Anchor, Closing, Breach details), with Open crossings using Foundry's own Teleport Token behaviour, which you add to the Region?

**Q5 — Find the Seam.** Should it read the nearest marked Boundary or Dreamscape Exit within the investigator's examination and whisper exactly what its degree reveals? If several are marked, nearest first.

**Q6 — Shadescape hazards.** The five named hazards have no stat blocks in the book. Not built, and you build them as perils when you need them? Or will you supply stat blocks?

**Q7 — Sample content.** Ship The Last Argument and The Quiet Room as ready-made disturbances in a new compendium, plus a short False Perception reference journal quoting the chapter's table?

## 5. Readings (stand unless Graham says otherwise)

1. The Disturbance DC is the core's Level DC for its Level (The Last Argument: 14; The Quiet Room: 17).
2. "Both attempt a Will save": both creatures roll, each with their own result; an immune creature doesn't roll.
3. The Quiet Room's −2 applies to the check of the action (skill check, spell's casting check, attack roll of an action with those traits), not to saves against Mental effects.
4. The Shadescape marking never makes a creature count as in Dim Light, Darkness or a shadow.

## 6. Graham's rulings (12 December 2026)

Q1 a peril (NPC with the Peril section) plus a Region; Q2 build core seam E1; Q3 as recommended (GM's Contradiction button; the 10 minutes and the contradiction are the GM's); Q4 yes (Boundary marking on Regions; Open crossings by Foundry's Teleport Token); Q5 yes (nearest marked Boundary or Exit first); Q6 yes (the five hazards not built; the GM builds them as perils); Q7 yes (both sample disturbances in a compendium, and a False Perception reference journal).
