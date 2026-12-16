# Block 11 audit — Chapter 9, Magical Items

16 December 2026. Source: `tools/inventory/ds.md`, lines 10041–10908.

## 1. Count

| Section | Printed | Entries |
|---|---|---|
| Armour & shield runes | 9 | Anchorstitch, Bastion of the Waking Self, Borrowed Outline, Echo Dampening, Falling Feather, Mirror-Break Ward (shield), Seamfast, Shadow Mooring, Sleeping Sentinel |
| Weapon runes | 9 | Dreamseam, Echo-Sunder, False Edge, Fractured Tell, Hollow Resonance, Lucid Guard (Parry weapons), Severing the Echo, Shadow Reckoning, Stilling Note |
| Specific armour & shields | 4 | Coat of the Unwritten Name (Concealed Jack), Harness of the Last Ledge (Scout Harness), Mail of the Second Witness (Hidden Mail), Shield of the Unyielding Image (Light Steel Shield) |
| Specific weapons | 5 | Huntsman's Moon (Lynxaran Huntblade), Rook's Debt (Roosthook), The Archivist's Last Word (Memory Staff), The Gutter King (Gutterfang), Vesper's Thorn (Stiletto) |
| Wondrous items | 20 | Abacus … Seal of the Closed Archive |
| Consumables | 11 | Ash of the Known Road … Wax of the True Impression |

58 entries; the plan's figure "18 runes, 9 specific, 20 wondrous, 11 consumables" holds.

## 2. Checked against the core

- **Specific items' printed statistics are the base item plus its Potency rune, by the core's own rules.** Armour Potency I/II gives +5/+10 HP and +1/+2 DB; shield Potency II gives +40 HP and +2 DB.
  - Concealed Jack 20 → 25 HP.
  - Scout Harness 25 → 30.
  - Hidden Mail 35 → 45.
  - Light Steel Shield 12 → 52, DB 3.
  - Weapons get +1 AB and +1 damage.

  Every printed line agrees. So the items are built as the base with `runes: "Potency I/II"` (the core specific-items shape), and their stats are computed, not typed.
- **Runes** use the core rune shape (`flags.trg-prime.rune`) and `registerRunes`, with `declares` where a mechanism exists. This is the same route as Pillars of Faith 0.8.0 and Inner Tempest.
- **Wondrous items** use `flags.trg-prime.wondrous { abilities[] }`. A use with an Activate line is `{ kind: "use", automation }`, run by `registerItemAutomation`. This is the same route as Pillars of Faith.
- **Consumables** use the magical consumable shape.
- **Frequencies (gap):**
  - The book prints 1/minute (11 entries), 1/hour (17) and 1/day (10).
  - The rune clock (`rune-declarations.mjs` `FREQUENCY_SECONDS`) knows only minute and round. An unknown frequency reads as **unlimited** (`if (!span) return true`), so a "1/hour" rune would fire every time.
  - The wondrous use path knows only daily and Focus.
  - See Q1.
- **Activation words:**
  - "Contemplative (1 AP)", "Command (1 AP)", "Engage (1 minute)", "Interact (1 AP)" and "(Reaction)" all read through `activationCost`, as they do for the core's items.
  - "0 AP" triggered activations cost nothing.

## 3. Readings (no ruling needed)

- **R1 — data.** All 58 entries are items in the core shapes, with level, price, traits, usage and weight, and the whole printed text on the card.
  - New packs: `ds-runes`, `ds-specific-items`, `ds-wondrous` and `ds-consumables`.
  - The rune items are generated from the registration data, so the pack and the registration cannot disagree (PoF's rule).
- **R2 — usage lines.**
  - "Inscribed onto a melee weapon" uses the weapon-usage rule (`usage: { melee: true }`).
  - Lucid Guard's "possessing Parry" is a usage check on the Parry trait.
  - Mirror-Break Ward goes on a shield only.
- **R3 — scoped printed bonuses are ticked offers (unticked), as in Block 10's kits.** They apply only while the item is held, worn or invested as printed:
  - Abacus: Find the Seam +2.
  - Compass: dream-route navigation +3.
  - Gloves: Pick a Lock and Disable Device +2.
  - Candlestand: watch Perception +2.
  - Seamfast: +3 resistance to saves vs Translocation.
  - Sleeping Sentinel: +2 resistance vs dream intrusion.
  - Coat: Bluff and Disguise +2 for the cover identity.
  - Ash: Sense Direction +2.
  - Glass: Study Target +3.
  - Wax: Crafting and Culture +2.
  - Thread: +4 to navigate back to an Exit.
- **R4 — where the Dreams & Shadows engine already knows the exact situation, the bonus is applied there, not offered.**
  - Anchorstitch: +2 resistance on the Projection save when the body is struck (`dreamscape-workflow.mjs`).
  - Phial of Lucid Glass: +4 on the first Test the Dream.
  - Bead of the Returning Name: +3 on Wake Yourself.
  - Bracelet of the Waking Pulse: −2d6 Backlash damage, 1/day.
  - Potion of the Second Breath: −10 Backlash damage, once.
  - Petal of the Waking Star: reroll a failed Backlash save, keep the better.
  - Draught of the Unfractured Mind: +2 resistance vs Psychic Disturbance Will saves.
  - Echo Dampening: ignores 2 of a disturbance's circumstance penalty.
  - Bastion of the Waking Self: Partial → Success on the listed Will saves, 1/hour, Reflected Gear allowed.
  - Brooch: a Fumble rerolled under Mental Static.
- **R5 — "may be activated through Reflected Gear".**
  - Bastion, Severing the Echo, the Archivist's Last Word, the Crown, the Bead and the Thread are exempted from Dreams & Shadows' own Reflected Gear refusal (Block 2a, Q7).
  - Using them spends the real item or use, as printed.
  - This is Dreams & Shadows code, not core.
- **R6 — dream authority items.**
  - The Archivist's Last Word lets the wielder Resist Shaping without Authority.
  - The Crown of the Unwritten Law lets the wearer attempt one Fundamental Shape the Dream on a Law without Authority, lasting at most 1 minute, 1/day.
  - Both are read by `shapeRefusal` / `holdsAuthority` in `dreamscape.mjs`.
- **R7 — weapon riders, through the core's declarations where one fits:**
  - Dreamseam: +1d6 mental, first hit each round vs a Dream Echo, while Lucid.
  - Severing the Echo: Will save; on a Failure +4d10 mental and no healing.
  - Hollow Resonance: 2d6 mental, basic Will.
  - Stilling Note: Fortitude; on a Failure it can't use Auditory actions.
  - Echo-Sunder: on a critical, Will; it can't Sustain a Mental spell.
  - Vesper's Thorn: +2d6 mental when Hidden.
  - Shadow Reckoning: ignores 5 armour DR on one Strike.
  - False Edge: +2 damage on the next Strike after a Feint.
  - Huntsman's Moon: +2 damage on the first hit each round vs the marked creature.
  - Each is activated (spending its frequency) where the book says Activate. Effects the core has no condition for ("cannot use Auditory actions", "cannot Sustain") are a timed effect with the printed text.
- **R8 — the Lantern of the Far Threshold** casts Dreams & Shadows' own *Lantern Across the Seam* at the item's level (the core's item-cast route).
- **R9 — purely investigative items** keep their whole text and get a Use button that spends the frequency and posts the card: Bottle, Inkstone, Seal, Sandglass, Orrery, Bell, Rope, Mask, Pendant, Cloak, Dust and Oil. Where a bonus or duration is printed, the button places it (see Q2).
- **R10 — print points, kept as printed:**
  - Ring of the Quiet Exit's "Trigger" is not in bold.
  - The Anchorstitch heading is not bold.
  - Several runes print the bonus with a hyphen ("+2-resistance bonus"), read as "+2 resistance bonus".

## 4. Questions for Graham

- **Q1 — 1/hour and 1/minute frequencies (core seam).** The core reads an unknown frequency as unlimited, and wondrous uses know only 1/day and Focus.
  - Proposed: core 3.721.64 adds world-clock frequencies (1/minute, 1/hour) to rune and wondrous activations, stamped on the item like the existing 1/minute clock, so 1/hour is enforced.
  - The latent fault (unknown = unlimited) is closed at the same time: an unknown frequency would refuse and say why.
- **Q2 — activated bonuses (Mask, Rope, Pendant, Mirror-Break Ward, Candlestand, Thimble, Inkstone and others).**
  - Proposed: the Use button places a timed effect carrying the printed bonus as a tick, for the printed duration.
  - Alternative: the tick is always offered and the frequency is not tracked.
- **Q3 — reactions that move or reposition (Borrowed Outline, The Gutter King, Falling Feather, Shadow Mooring, Ring of the Quiet Exit, Shield of the Unyielding Image, Mail of the Second Witness).**
  - Proposed: an Activate button that spends the frequency and posts the printed effect; the player or GM makes the step or adjustment by hand.
  - Alternative: card text only.
- **Q4 — Bastion of the Waking Self's "Partial → Success".**
  - Proposed: applied automatically by Dreams & Shadows' own Will saves when the save is against a Dream Law or a Mental effect in a Dreamscape and the result is a Partial. It is offered as a reaction (1/hour), not taken silently.
  - Alternative: card only.

## 5. Rulings (Graham, 16 December 2026)

- **Q1:** "Core seam 3.721.64". World-clock 1/minute and 1/hour for rune and wondrous activations. An unknown frequency refuses instead of running unlimited.
- **Q2:** "Use places a timed tick". The button spends the use and places the bonus as an unticked offer for the printed duration.
- **Q3:** "Button + card, move by hand". Activate spends the frequency and posts the printed effect; the step or adjustment is made by hand.
- **Q4:** "Offered on the save". Dreams & Shadows' Will saves offer Bastion as a reaction when the result is a Partial and the rune is ready.
