# Dreams & Shadows — Block 3 audit: the Explorer and the Vexblade (Chapter 3)

12 December 2026. Source: book V1.4, Chapter 3, "Explorer" (about 1,200 words) and "Vexblade" (about 1,000 words, with their tables), read in full. Neither class casts spells. Their class feats are Block 7.

Grades: **A** fully automated; **B** automated with a choice or a confirmation; **C** stated on the sheet or card, applied by the table; **D** GM narrative.

## 1. The classes themselves

Both are class items (`registerClass`), shaped like Echoes of Steel's classes.

| | Explorer | Vexblade |
|---|---|---|
| Type | Expert/Martial | Expert |
| Key abilities | Dexterity (min +2), Wisdom, Constitution | Dexterity (min +2), Intelligence, Charisma |
| Proficiencies | Light armour, shields, all simple and martial weapons | Light armour, simple weapons, finesse weapons, thrown weapons |
| Class skills | Acrobatics, Athletics, Climbing, Crafting, Culture, Diplomacy, Handle Animal, Linguistics, Nature, Perception, Stealth, Survival, Thievery | Acrobatics, Athletics, Climbing, Culture, Deception, Linguistics, Mental Focus, Perception, Stealth, Thievery |
| Skill points | 8 + Int per level | 6 + Int per level |
| HP | 8 + Con per level | 8 + Con per level |
| Table | BAB and BDB = level; Fort 3→22, Ref 6→25, Will 3→22; no casting | BAB and BDB = level; Fort 0→19, Ref 3→22, Will 0→19; no casting |
| Bonus feats | Favoured Terrain and Use Magic Device at 1st, plus one Explorer, Expert or Martial class feat; another at 4th and every 4 levels | Weapon Finesse at 1st, plus one Vexblade or Expert class feat; another at 3rd and every 2 levels |
| Magical tradition | Chosen at 1st level; no spellcasting | Chosen at 1st level; no spellcasting |

All three named feats exist in the core (Weapon Finesse and Use Magic Device general, Favoured Terrain a class feat). The tables' Bonus Feats column is the running count, and it matches the text (Explorer 1, then +1 at 4, 8, 12, 16, 20; Vexblade 1, then +1 at 3, 5, …, 19). **Grade A.**

## 2. Explorer abilities

| # | Ability | How | Grade |
|---|---|---|---|
| X1 | **Artifact Expert**: Identify Power with a Very Hard (DC +5) Culture check, whatever the item's tradition; Linguistics in place of the tradition skill to activate a charged item | Culture offered in Identify Power's skill choice at DC +5 for any tradition; Linguistics offered when activating a charged item. Needs the core's Identify Power and activation to accept a module-declared skill (seam **E2**, below) | A |
| X2 | **Mobile Strike**: Stride at least 10 feet, then the target is Flat-Footed against your first melee Strike before the end of that turn | When a melee Strike is made, the core's `movementThisTurn` (Echoes of Steel's Wild Lunge uses it) is read. At 10 feet or more of Stride this turn, and no melee Strike yet this turn, the target counts as Flat-Footed for that Strike (Q2) | A |
| X3 | **Obsessive Resolve**: +1 Conviction pool and +1 maximum | The core's declared `convictionPool` on the ability | A |
| X4 | **Expedition Expertise**: a chosen skill (Culture, Linguistics, Perception, Survival or Thievery; a second at 10th); a Failure becomes a Partial when navigating, investigating, deciphering, bypassing or surviving a dangerous location, against a DC no greater than your Level DC; never a Fumble, Blunder or Chaos | The skill chosen on the ability (and the second at 10th). On a Failure with that skill against DC ≤ Level DC, a button on the card: "Expedition Expertise: treat as Partial". You press it when the situation fits (Q3) | B |
| X5 | **Danger Sense**: +1 AP in the Surprise Round, beyond the normal AP (3 in all when acting normally); never for an action with the Attack trait; may join normal AP for a larger non-Attack action; a creature that could not act acts with this 1 AP alone; unused, it is lost when the Surprise Round ends | Core seam **D5** (Q1): the core's restricted bonus AP (Haste, Fast Attack) holds only "may buy" lists; D5 adds "any action **without** the Attack trait" and a surprise-round grant on the ability. The surprised case uses the core's existing `surpriseRoundAP` (Echoes of Steel's Constable), with that point under the same restriction | A |

## 3. Vexblade abilities

| # | Ability | How | Grade |
|---|---|---|---|
| V1 | **Combat Glide** (Focus, Movement; 0 AP; trigger: you hit with a melee or thrown Strike): Step 5 feet | Offered on the Strike's card after a hit: "Combat Glide: Step 5 feet" spends its Focus use. You move the token | B |
| V2 | **Veiled Strike**: once per round, a Strike that hits a Flat-Footed creature deals extra precision damage of Dexterity modifier + Class Bonus | Added automatically to the first such hit each round (Q4). The core's ambush dice are dice-only and cause-limited, so this is a flat precision amount: declared on the ability if the core reads one (to confirm in the build), otherwise a seam with E2 | A |
| V3 | Veiled Strike's Feint: if you moved at least 10 feet before that Strike, a Feint against the struck creature as a 0 AP action, after the Strike | A button on the same card: "Veiled Strike: Feint (0 AP)", runs the core's Feint against that creature at no cost | B |
| V4 | **Step of the Shadow** (Focus, Movement; 0 AP; trigger: you complete a Movement action and passed within 5 feet of cover, concealment, Dim Light, Darkness, smoke, a crowd or similar): Hide against observers' Perception DCs, even if observed just before | After a Movement-trait action resolves, a button on its card: "Step of the Shadow: Hide (0 AP)". Pressing it confirms the trigger, spends the Focus use and runs the core's Hide without the "unobserved" requirement (Q5) | B |
| V5 | **False Opening** (Focus; Reaction; trigger: a creature in your melee reach fails a melee Strike against you): Feint against it, after the failed Strike | Asked of the Vexblade (the core's reactor prompt) when that happens; yes spends the reaction and the Focus use and runs the Feint | A |

**Focus.** Combat Glide, Step of the Shadow and False Opening are Focus abilities, so their uses come back with the core's Refocus, as Block 1's Lucid Awakening does.

## 4. Core seams

| Seam | Why | Proposal |
|---|---|---|
| **D5** (planned) | Danger Sense | A restricted-AP kind "**not Attack**" (any action without the Attack trait), and `flags["trg-prime"].surpriseRoundBonusAP = { value, label, notAttack: true }` on the ability. A creature that is not surprised gets that many restricted points on top of the Surprise Round's AP, lost when the round ends. A surprised one acts with them alone (as `surpriseRoundAP`), still restricted. |
| **E2** (new) | Artifact Expert, and possibly Veiled Strike | Let a declaration add a skill to **Identify Power** (with a DC step) and to **charged-item activation**. If the core can't already add a flat precision amount on a Flat-Footed hit, add that too. I'll confirm in the build which of these the core already does, and build only what's missing. |

## 5. Questions for Graham

**Q1 — Danger Sense (seam D5).** Build the "not Attack" restricted AP and the Surprise Round grant as described? Reading: a surprised Explorer acting on the bonus point alone cannot use it for an Attack action either.

**Q2 — Mobile Strike.** Count only Stride actions toward the 10 feet (as printed: "If you Stride at least 10 feet"), or any voluntary movement action (Stride, Leap, Climb, Swim)? Recommended: Stride only, as printed.

**Q3 — Expedition Expertise.** A button on a Failure card (with the chosen skill, DC ≤ Level DC) that you or the player press when the check is about a dangerous location (recommended)? Or upgrade every such Failure with that skill automatically?

**Q4 — Veiled Strike.** Does any Flat-Footed creature count, including Flat-Footed from flanking? The text sets no cause, unlike Inner Tempest's Unseen Assault. And does any movement count for the Feint's "moved at least 10 feet", unlike Mobile Strike's Stride? Recommended: yes to both, as printed.

**Q5 — Step of the Shadow's trigger.** "Passed within 5 feet of cover, concealment, Dim Light…" can't be read reliably from the map. Should it be a button after every Movement action, with the player confirming the trigger (recommended)? Or should the module try to detect cover and light?

## 6. Readings (stand unless Graham says otherwise)

1. "Must select a magical tradition at 1st level": chosen on the class as for the core's non-casters; it does nothing else here.
2. Mobile Strike's Flat-Footed lasts for that one Strike only, and only the first melee Strike that turn.
3. Veiled Strike works with any Strike (melee, ranged or thrown); its once per round is per round, not per target.
4. Combat Glide's Step is your move; the card says so and spends the Focus use.

## 7. Graham's rulings (12 December 2026)

Q1 yes: build D5 as described (a surprised Explorer's bonus point cannot buy an Attack action either). Q2 Stride only. Q3 the button on the Failure card. Q4 yes to both: any Flat-Footed creature counts, flanking included, and any movement counts toward the Feint's 10 feet. Q5 the button after each Movement action, the player confirming the trigger.

### Follow-up, 13 December 2026

- **Ability levels:** every ability at 1st level, as built. Graham: "Correct".
- **Class wealth:** not printed. Graham will add the Explorer's and the Vexblade's wealth to the sourcebook; until then neither class carries one. **Open note:** when the book gives them, set `wealth` in `tools/content/block3.mjs` and in `CLASS_REGISTRATIONS_B3`, and update `verify-block3` C11 and G4.
