# Block 1 Audit — Races, Heritages, Backgrounds, the Dream Trait and Chapter 4's Actions

*Dreams & Shadows* V1.4, read in full from the corrected text copy. Checked against core 3.721.41.

**Scope:**
- **Chapter 1:** the Dream trait (with "existing dream effects" treated as Dream).
- **Chapter 2:** 4 races, 20 heritages, 16 racial abilities, 9 backgrounds.
- **Chapter 5:** the 9 general feats the backgrounds grant (Case the Site, Dead Drop, Dream Analyst, Fine Mechanisms, Mapmaker's Eye, Prepared Expedition, Rumour Network, Seam Sense, Wakeful Mind).
- **Chapter 4:** the 9 skill actions.

**Nothing needs a ruling on the book's text.** Everything is implementable as printed. Below are my **readings**, which stand unless you correct them, and **five questions**.

## What the core already provides

Checked in the source, not assumed:

- **Languages.** Mesnic, Wargle and Faechant already exist in `languages.mjs`. Corven and Somnic are new and registered by the module.
- **Backgrounds.** The core background item has the same shape (`grantedFeats`, a +1 class bonus to three `skillBonuses`, `specialistSkill`). The nine are data only.
- **Senses.** Darkvision and Nightvision exist. Tertiary senses exist (`senses.mjs`, base 30 ft + 5 per Wisdom), so Emotional Sense and Ethereal Awareness are declarations.
- **Nimble Escape** already exists as a core creature reaction (the Goblin's, "may use the Step action") and is reused for the PC Goblin.
- **Spell save DC bonus.** A scoped save-DC bonus channel exists (`flags.trg-prime.spellDCBonus`, from Pillars of Faith), so Morasha's +1 needs no core change.
- **Actions the new content builds on:** Catfall, Squeeze, Study Target, Aid, Pick Lock, Disable a Device, Gather Information, Sense Direction, Search, Hide, Sneak, Feint and Step are all core actions.

## Readings (stand unless you say otherwise)

| # | Item | Reading |
|---|---|---|
| R1 | Keen Eyes (Corveth) | +1 to **visual** Perception. The roll can't know which sense it uses, so this is a ticked-on-the-roll conditional, off by default. |
| R2 | Mimicry | A Use button. The voice must have been heard for 1 minute (Corvi: 3 AP). It makes a Bluff (Deception) check against the observer's Sense Motive DC with +2 racial (Corvi: +3, replacing the +2, not added to it). |
| R3 | Corax | +10 racial to Initiative, automatic. |
| R4 | Fruga | +1 racial to the Fruga's own Aid checks. When aided, the Fruga's Aid bonus is +1 higher, once only however many creatures aid. |
| R5 | Corvi, Aerune | "While within an urban settlement" and "while within forest or jungle" are ticked conditionals (scenes don't record their terrain). |
| R6 | Nazhkir | "+1 Stealth in Dim Light or Darkness" reads the core's illumination ladder at the token, so it's automatic. After a Nimble Escape there, the card offers a Sneak as part of the reaction. |
| R7 | Moned | Climb Speed 15 ft. Winged Descent's horizontal move becomes equal to the drop. |
| R8 | Felinaris Claws | A natural weapon: 1d6 S, FDC 5, Agile, Finesse, Unarmed. The item is named **Cat's Claws**, as on p11. |
| R9 | Cat's Landing | Catfall can be used untrained. After a fall the Felinaris is never left Prone. The fall itself is halved: see Q2. |
| R10 | Goblin Defiance (Gharvok) | 0 AP, offered when a larger creature damages the Goblin. +1 circumstance AB against that creature until the end of the Goblin's next turn. |
| R11 | Rukkar | +2 Handle Animal against canines is a ticked conditional. The attitude step and "no penalty from riding a canine one size larger" are a card note for the GM (graded D: the core has no mounted-penalty source to suppress). |
| R12 | Zhulgrik | Underground Lore. "Ignore natural stone/rubble difficult terrain underground" is a sheet note (graded D: the core terrain is GM-drawn). Squeeze at half Speed is a note on the Squeeze card. |
| R13 | Jury-Rig (Skavrik) | 2 AP. Crafting against the item's repair DC. On a Success or Partial, the item's broken state is cleared for 1 hour or 10 minutes and then restored. The item is marked so it can't be Jury-Rigged again until properly Repaired. A Fumble posts the GM's card. |
| R14 | Oneiric Mind (Somnari), Aelun | +1 (Aelun +2) to Will saves against effects with the **Dream** or **Sleep** trait. The Mental part: Somnari get +1 against any Mental effect. Aelun get +2 only against Mental effects "that directly alter, suppress or control your consciousness", which a roll can't detect, so that +2 is a ticked conditional with the automatic +1 underneath. |
| R15 | Lucid Awakening (Aelun) | A reaction offered after a failed save against a Dream or Sleep effect, or anything originating in a Dreamscape (from Block 2a). Reroll and keep the new result. |
| R16 | Perfect Recollection (Mnethri) | +2 racial to Study Target, automatic. The "+2 circumstance when recollection is directly relevant" is ticked on the roll. |
| R17 | Naruun | +1 Intimidate; +2 racial to saves against Fear. After a successful Fear save, that creature's Fear effects can't affect the Naruun for 10 minutes (a timed record per source creature, checked automatically). |
| R18 | Eidrin | Ethereal Awareness is a tertiary sense. The +1 Occultism/Perception "where a rule already permits such a check" is a ticked conditional. |
| R19 | Morasha | Power Points +1 (race +0 → +1). +1 racial to Spell Save DCs through the core channel: own spellcasting and innate spells, not item casts, as the Pillars of Faith ruling had it. |
| R20 | Idyiva, Saline | Idyiva: Speed +5 and Cha +1. Saline: Cold Resistance; "immune to ordinary environmental cold" is a sheet note. |
| R21 | The Dream trait | Registered as a trait. Core spells and effects that create, enter or alter dreams get the Dream trait added through a mapping list (Ch 1: "treated as possessing the Dream trait where appropriate"). That list goes to you before Block 2a ships. Sleep immunity is **not** treated as Dream immunity. |
| R22 | The nine skill actions | All require 1 rank (p35). The bonuses each one grants are named effects with an end button: Establish Cover's +2/+4 lasts "until the identity is exposed or abandoned"; Shadow Target's Partial gives the target +2. These apply only "to maintain this identity" and similar, so they're ticked on the roll. Surveillance offers the 1-hour option (one step easier). Chart Route gives a **route map** gear item that carries the +2 (or +3, Mapmaker's Eye) to Sense Direction while following it. Plant Object is a 1 AP action with the +5 DC option for a closed pouch. |
| R23 | The background feats | Fine Mechanisms and Rumour Network are skill substitutions (`registerSkillSubstitution`). Dream Analyst, Mapmaker's Eye, Prepared Expedition and Case the Site change their action's time and result, read by that action. Dead Drop is a new 10-minute action. |

## Questions

**Q1 — Gharvok's Strength.**
- The Goblin line is "Str −1 … The above modifiers already include the normal modifiers associated with being Small. Before applying size modifiers, a Goblin has Str +0."
- Gharvok: "Your racial Strength penalty is removed, changing your racial Strength modifier from −1 to +0."
- I read this as Gharvok giving **+1 Strength on top of the Goblin's**, so the sheet's Strength modifier from race and size together is +0. The other reading is that only the racial part (already +0 before size) changes, which would give no change at all.
- Proposal: +1.

**Q2 — Halving a fall, alongside flat reductions.**
- Winged Descent (Corveth) and Cat's Landing (Felinaris) both say "treat the distance fallen as half its actual distance".
- The core only takes flat feet off (a Ren's 20 feet; soft landings entered by hand). Nothing in the core halves.
- I'll need a small core seam to let a module declare halving. I also need the order when both apply, for example a Corveth with a flat-reduction item.
- Proposal: **halve first, then take the flat reductions off**, which is the order the book's example implies ("treats the fall as a 20-foot fall"). Core seam E1.

**Q3 — Sylari's Emotional Sense: what range?**
- The Sylari heritage prints no range. The Sensitive Mindweaver's Emotional Sense says 30 feet.
- The core's tertiary sense is 30 feet + 5 per Wisdom.
- Proposal: the core tertiary range for both. Otherwise, 30 feet flat for both, to match the Mindweaver.

**Q4 — Korth's "+2 per level racial modifier to HP".**
- The core has racial PP per level but no racial HP per level. Echoes of Steel's Mithgarim (+1/level) is kept up to date by Echoes' own script.
- Either D&S does the same in its own script, or I add `registerRacialHP` to the core and later move Echoes onto it, so the two modules can't step on each other.
- Proposal: the **core register**. It's small, and it removes a duplicate.

**Q5 — Dream content that depends on Block 2a.**
- Dream Awareness, Shared Dream, Lucid Awakening's Dreamscape trigger, Aelun's Shape the Dream bonus and Wakeful Mind need the Dreamscape engine. Seam Sense needs Shadescape boundaries (Block 2b).
- Proposal: build all of them now as items with their full text and everything that doesn't need a Dreamscape. Their Dreamscape parts are wired in Blocks 2a/2b and graded C until then.

## Core seams this block adds

| # | Seam | Why |
|---|---|---|
| E1 | A **halving** fall declaration beside the flat one, applied first | Q2 |
| E2 | `registerRacialHP(name, perLevel)`, mirroring `registerRacialPP` | Q4 (only if you choose the core register) |

Both would be built on a `fix/` branch of the core with their own version and regression run, after your go-ahead, as usual.

## Rulings (Graham, 11 December 2026)

| Q | Ruling |
|---|---|
| Q1 | Yes: Gharvok gives +1 Strength on top of the Goblin's (race and size together +0). |
| Q2 | Yes: a halving fall declaration (core seam E1); halve first, then take flat reductions off. |
| Q3 | The core tertiary-sense range for both Emotional Senses (Sylari and Sensitive Mindweaver). |
| Q4 | Yes: core `registerRacialHP` (seam E2). |
| Q5 | Yes: Dream-dependent abilities built now, their Dreamscape parts wired in Blocks 2a/2b. |
| Readings | R1–R23 stand. |
