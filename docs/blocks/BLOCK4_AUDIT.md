# Dreams & Shadows — Block 4 audit: the Nightblade and the Dilettante (Chapter 3)

13 December 2026. Source: book V1.4, Chapter 3, "Dilettante" and "Nightblade", read in full with their tables. Both are semi-casters. Their class feats are Block 7; the Nightblade Specialist Spells are Block 5 (with the Mindweaver's).

Earlier rulings this block rests on: the original rules audit's **A2** (11 December: the Dilettante has no magical tradition; each spell keeps its own and is cast with Charisma; no High Magic, no Specialist Spells; at most four per tradition). A1 was withdrawn.

Grades: **A** fully automated; **B** automated with a choice or a confirmation; **C** stated on the sheet or card, applied by the table; **D** GM narrative.

## 1. The classes themselves

| | Nightblade | Dilettante |
|---|---|---|
| Type | Adept/Expert | Adept/Expert/Martial |
| Key abilities | Charisma (min +2), Dexterity, Wisdom | Charisma (min +2), Intelligence, Dexterity |
| Proficiencies | Light armour; all simple and martial weapons | Light armour and bucklers; all simple weapons |
| Class skills | Acrobatics, Athletics, Climbing, Culture, Deception, Diplomacy, Linguistics, Mental Focus, Occultism, Perception, Sense Motive, Stealth, Thievery | All skills (Jack of All Trades) |
| Skill points | 8 + Int per level | 6 + Int per level |
| HP | 8 + Con per level | 8 + Con per level |
| Table | BAB/BDB 0→15; Fort 0→19, Ref 6→25, Will 6→25; Caster Level 1→15; PP 2 a level (2→40); BSB 0→15 | BAB/BDB 0→15; Fort, Ref and Will 3→22; Caster Level 1→10; PP 1 a level (1→20); BSB 0→10 |
| Bonus feats | Nightblade, Adept or Expert class feat at 5th and every 5 levels | **General** feats: one at 1st, one at 3rd and every 3 levels ("The Dilettante gains general feats as bonus feats and not class feats") |
| Magic | Ethereal tradition, Charisma; two PP 2 Ethereal spells at 1st, one more at 3rd and every two levels, a swap at 5th and every two levels; two Ethereal cantrips | No tradition (A2), Charisma; Eclectic Magic (below); two cantrips from two different traditions |

Both tables agree with their own text (checked row by row). Both repertoires follow the core's default schedule exactly (two PP 2 picks at 1st, one at 3rd and every two levels, swaps from 5th every two levels), so neither needs a schedule of its own.

- **Bonus feats as General feats (Dilettante): A.** The core counts a class table's Bonus Feats as class feats. The Dilettante's class item will carry 0 in that column, and the module adds the book's column as General picks through `registerFeatPickBonus`. No core change.
- **Class wealth:** neither class prints one (as with the Explorer and Vexblade). None is set; an open note for the sourcebook.

## 2. Nightblade

| Ability | What it needs | Core today | Plan | Grade |
|---|---|---|---|---|
| **Shadow Bond:** "+1 Spell Adder" | One free cast a day | Spell Adders are modelled (`flags.trg-prime.spellAdder`, any item) | Declared on the ability | A |
| **Shadow Bond:** +1 circumstance to Spellcraft "when your shadow is clearly visible on a surface, or when you are standing in Dim Light or Darkness" | Light at the Nightblade's token; the shadow is a judgement | `lightLevelForToken`; `registerCheckModifier` (3.721.47) | Automatic in Dim Light or Darkness; a tickbox on the check for the visible-shadow case (**Q6**) | A / B |
| **Silent Caster:** an Ethereal spell's verbal component may become a Mind component | A cast option; refused when the Nightblade "cannot perform actions with the Concentrate or Mental traits" | **The core does not gate verbal components at all** ("a silence/gag ruling is left to the GM"). `registerCastOption`; `traitGate` | A Casting Conditions option on Ethereal spells; refused while Concentrate or Mental actions are barred; the card says the spell was cast without speech (**Q7**). Seam **D6 needs no core change** | B |
| **Shadow Attack:** once a round, +1d6 precision on a Strike against a Flanked or Flat-Footed creature with a melee weapon, or a ranged weapon within its first range category; +1d6 at Stealth 4, 8, 12, 16 and 20 ranks | Scaling precision dice, a flanked-or-Flat-Footed test, a range test | The Sneak Attack rail (`rogue.mjs`) is hard-wired to Sneak Attack and Stealthy Strike: dice every **3** ranks, agile/finesse melee, any ranged; every Strike. Strike riders carry dice but not precision, flanking or skill-rank scaling | **New core seam E4:** declared precision dice on the Sneak Attack rail (**Q4, Q5**) | A |
| **Specialist Spells:** one PP 1 Nightblade Specialist Spell at 1st level | The spells | Not built: they are Block 5 | The ability states it now; Block 5 adds the pick | C now, A in Block 5 |
| Magical tradition, cantrips, Charisma | Standard semi-caster | The core's class magic | Class item fields | A |

## 3. Dilettante

| Ability | What it needs | Core today | Plan | Grade |
|---|---|---|---|---|
| **Jack of All Trades:** every skill a class skill | "All" | A class lists its class skills by name; there is no "all" | Core seam **D4a**: `classSkills: "All"` (**Q3**) | A |
| **Jack of All Trades:** Class Bonus −1 (min +0) on skill checks only | A reduction of the class-skill bonus, skill checks only | One "Class skill (source)" bonus per source (`class-skills.mjs`) | Core seam **D4b**: a declared reduction of that bonus, with exempt skills, so the sheet's totals show it too (**Q2**) | A |
| **Jack of All Trades:** Trained-only skill actions open while untrained | Skip the Trained gate | `flags.trg-prime.untrainedActions` exempts named actions | Core seam **D4c**: `untrainedActions: "*"` for all of them. Feat and other skill-rank prerequisites are untouched, as printed | A |
| **Current Obsession:** one skill (two at 10th) uses the full Class Bonus until the next daily preparation | A choice at daily preparation | The `trgPrimeDailyPreparation` hook | Asked at daily preparation; the chosen skills are D4b's exempt skills (**Q8**) | B |
| **Versatility:** +1 Conviction pool and maximum | Declared | `convictionPool` | Declared on the ability | A |
| **Eclectic Magic** | Picks from any tradition: two PP 2 spells from two different traditions at 1st; at most four from one tradition (cantrips excluded); no High Magic, no Specialist Spells; swaps keep the limits | Class magic (3.680.0) already has `traditions: "any"`, the default schedule, Charisma by declaration, and never offers Specialist Spells. Missing: no High Magic, the four-per-tradition cap, two different traditions at 1st | Core seam **D3**, now three repertoire limits on top of `classMagic` | A |
| **Cantrips:** two, from two different traditions; one may be exchanged on levelling, keeping them different | A "different traditions" rule on the cantrip slots | `cantrips` filters per slot, no "different" | Part of **D3** | A |
| **Magical ability:** Charisma for every Dilettante spell | Declared | Class magic `ability` | Declared | A |

### "Your tradition" for a Dilettante (A2's open list)

A2 asked for every rule that reads "your tradition" to be listed here. The core has four that a Dilettante meets:

1. **Releasing a spell from a wand, staff, rod or scroll:** the Spellcraft path needs "the spell is from your tradition" (`charged-items.mjs`). Otherwise only the tradition's own skill at Hard.
2. **Tradition-only Warping options:** "A warp you chose is X only, and your tradition is…" (`tradition-gate.mjs`).
3. **Component waivers scoped to a tradition** (`component-gate.mjs`, Eldritch Arts' Ferromancer).
4. **Prerequisites such as "Ethereal Caster"** (feats across the modules, for example Shadow Ethereal in this book).

Identify Power is not on the list: it already offers all four tradition skills to everyone. Learn Spell and memorisation are spellbook rules a Dilettante never uses. This is **Q1**.

## 4. Core seams for this block

| Seam | What | Status |
|---|---|---|
| D3 | Class magic: no High Magic; at most N picks per tradition (cantrips excluded); first picks from different traditions; cantrip slots from different traditions; "your tradition" per Q1 | To build (3.721.49) |
| D4a | `classSkills: "All"` | To build |
| D4b | A declared reduction of the class-skill bonus on skill checks, with exempt skills | To build |
| D4c | `untrainedActions: "*"` | To build |
| D6 | Silent Caster | **No core change** (`registerCastOption`, `traitGate`) |
| E4 (new) | Declared precision dice on the Sneak Attack rail: dice and their Stealth-rank steps, melee and ranged terms, once a round | To build |

## 5. Readings I will take unless you say otherwise

1. The **CONCENTRATE MENTAL** heading under Silent Caster reads as a layout slip: its paragraph defines the Mind component and belongs to Silent Caster. Its last sentence ("cannot replace a costly material component") changes nothing for the Nightblade, whose Mind component only ever replaces a verbal one. It matters if a later ability lets a Mind component replace more.
2. "Within the weapon's first range category" is within one range increment. A thrown weapon counts as ranged when thrown.
3. Shadow Attack's dice: 1d6, plus 1d6 at each of 4, 8, 12, 16 and 20 Stealth ranks (6d6 at 20). Precision damage: none against a creature immune to it, half against one that resists it, as the core does for Sneak Attack.
4. "Capable of casting" (Eclectic Magic, the Nightblade's picks) is the core's existing test: a spell whose PP is within the caster level's maximum per cast.
5. Jack of All Trades' −1 applies to the Dilettante's own class-skill bonus. A second source that also makes a skill a class skill (a feat) keeps its own full bonus.
6. "Every skill" includes specialist skills (Lore and the like) as well as the core skills (part of **Q3**).

## 6. Questions for Graham

- **Q1 — "Your tradition" for a Dilettante.** Recommended: for anything about one spell (Warping options, component waivers), the spell's own tradition counts. For items and prerequisites (releasing from a wand or scroll, "Ethereal Caster"), a Dilettante counts as a caster of each tradition it knows a Dilettante spell from, cantrips not counting. The alternative is that it never has a tradition, so the Spellcraft path on items and every "X Caster" prerequisite are always closed to it.
- **Q2 — Jack of All Trades' −1.** Recommended: a core seam, so the sheet's skill totals show the −1 as well as the rolls. The alternative is a roll-only modifier from the module (the sheet would show the full bonus).
- **Q3 — "All skills".** Recommended: every skill, specialist skills included.
- **Q4 — Shadow Attack with Sneak Attack or Stealthy Strike.** The core treats Sneak Attack and Stealthy Strike as one rule, so a creature with both gets one set of dice. Does a Nightblade who also has one of them get both sets? Recommended: yes, they stack, as Shadow Attack is a separate ability with its own limit of once a round.
- **Q5 — Shadow Attack's "Flanked".** Recommended: the core's Sneak Attack test, so flanked by any two of the Nightblade's allies, not only with the Nightblade, or Flat-Footed for any reason (your Block 3 ruling for Veiled Strike).
- **Q6 — Shadow Bond's +1 to Spellcraft.** Recommended: automatic when the token stands in Dim Light or Darkness, and a tickbox on the check for "your shadow is clearly visible on a surface".
- **Q7 — Silent Caster.** Recommended: a Casting Conditions option on Ethereal spells. It is refused while the Nightblade can't take Concentrate or Mental actions, and the card says the spell was cast without speech. Since the core doesn't gate verbal components, it changes nothing else; the effect on being noticed stays with the GM.
- **Q8 — Current Obsession.** Recommended: asked at daily preparation (one skill, two from 10th level), with the ability's Use button only for a character who has none chosen yet.

## 7. Graham's rulings — 13 December 2026

"Your recommendation on all":

- **Q1** A spell's own tradition counts for anything about that spell (Warping options, component waivers). For items and prerequisites, a Dilettante counts as a caster of each tradition it knows a non-cantrip Dilettante spell from.
- **Q2** Jack of All Trades' −1 is a core seam, shown on the sheet's skill totals as well as on rolls.
- **Q3** "All skills" includes specialist skills.
- **Q4** Shadow Attack stacks with Sneak Attack or Stealthy Strike.
- **Q5** Shadow Attack's "Flanked" is the core's Sneak Attack test (flanked by any two allies), or Flat-Footed for any reason.
- **Q6** Shadow Bond's +1 is automatic in Dim Light or Darkness, with a tickbox for a visible shadow.
- **Q7** Silent Caster is a Casting Conditions option on Ethereal spells, refused when Concentrate or Mental actions are barred; the card notes the silent cast.
- **Q8** Current Obsession is asked at daily preparation, with a Use button only while none is chosen.

The readings in section 5 stand.

## 8. Build notes — 13 December 2026

- **Correction to the audit:** the core does gate verbal components, in two places: a critical injury's "cannot use verbal components" (page 212) and casting while holding your breath underwater (page 202). Core 3.721.49 adds D6, a declared Mind component, so Silent Caster passes both for an Ethereal spell while the Nightblade can take Concentrate and Mental actions. The Q7 option on the Casting Conditions prompt is unchanged.
- **Readings kept:** Twilight (light level 6) is not Dim Light; a cantrip is exchanged by removing it and choosing again.

