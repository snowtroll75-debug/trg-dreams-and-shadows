# Dreams & Shadows — Block 5 audit: the Mindweaver, the Psychic Awakenings and the specialist spells

13 December 2026. Source: book V1.4, Chapter 3 "Mindweaver" (with its five Psychic Awakenings and the Psychic Surge table), Chapter 8 "Specialist Spells" (25 spells), and the Appendix's Mindweaver summary and "Mindweaver Undying Table". Read in full. Mindweaver class feats are Block 7; the Grimoire's general spells are Block 9.

Earlier rulings this block rests on:
- **11 December:** the Wilder's random spells (Wild Specialist, Uncontrolled Repertoire) come only from the Core Rulebook, with the usual requirements bypassed. Without Eldritch Arts, Observe the Weave, Malicious Shadow and Invoke True Name are listed with a note but not granted.
- **Block 1:** both Emotional Senses (Sylari, Sensitive Mindweaver) use the core tertiary-sense range; Undying keeps both bonus skills (Acrobatics and Athletics).
- **Block 4:** Silent Caster is a Casting Conditions option on Ethereal spells (Q7), with the core's Mind component (D6) passing a verbal lockout and held breath.

Grades: **A** fully automated; **B** automated with a choice or a confirmation; **C** stated on the sheet or card, applied by the table; **D** GM narrative.

## 1. The class

| | Mindweaver |
|---|---|
| Type | Adept |
| Key abilities | Charisma (min +2), Intelligence, Wisdom |
| Proficiencies | Light armour; all simple weapons |
| Class skills | Culture, Deception, Diplomacy, Intimidate, Linguistics, Mental Focus, Meditation, Occultism, Power Manipulation (written as a comma list, as fixed in 0.5.0) |
| Skill points / HP | 4 + Int / 6 + Con per level |
| Table | BAB/BDB 0→10; Fort 3→22, Ref 0→19, Will 6→25; Caster Level 1→20; PP 4 a level (4→80); BSB 1→20 |
| Bonus feats | None printed in V1.4. **From 1.0.1:** one at 5th, 10th, 15th and 20th level (Graham, 28 December 2026; the amended book) |
| Magic | Pure instinctive Ethereal, Charisma. Two PP 2 Ethereal spells at 1st, **one more every level**; a swap at **3rd and every two levels**; two Ethereal cantrips plus the Awakening's bonus cantrip |

The table agrees with its own text. The repertoire schedule differs from the core default (picks every level from 2nd; swaps from 3rd every two), and the core already reads a class's own schedule (`flags.trg-prime.repertoire = { pickStep: 1, pickFrom: 2, swapStep: 2, swapFrom: 3 }`, as Pillars of Faith's Healer does). No core change. Class wealth: none printed (open note, as for the other four classes).

| Ability | What it needs | Core today | Plan | Grade |
|---|---|---|---|---|
| **Silent Caster** (same text as the Nightblade's, plus "A Mind component cannot replace a costly material component") | As the Nightblade's | Block 4's `mindComponent` and the Casting Conditions option | The same declaration and option, on a Mindweaver copy. The material sentence changes nothing (a Mind component only ever replaces a verbal one) | A |
| **Focused Recovery** (Concentrate, Focus, Mental; 1 AP): after an Ethereal spell of at least 2 PP cast successfully since the start of your previous turn, a Medium level-based Mental Focus check: Critical regains half that spell's PP (round down), Success 1 PP, Fumble mental damage equal to its PP | The qualifying cast remembered; an action; PP and damage | `trgPrimeSpellSettled` carries the spell, degree and PP paid; registered basic actions; damage helpers | The module records the last qualifying cast (round and turn) and offers the action on the Actions tab only while one qualifies. The check and its five results are automated | A |
| **Psychic Awakening** at 1st: one of five | A chooser granting an ability | `abilityChoices` (Pillars of Faith's disciplines): an ability that grants an ability, whose own levelled `grantedSpells` arrive as the character levels and do not count against the repertoire | Five Awakening abilities; the class grants a "Psychic Awakening" chooser | A |

## 2. The Psychic Awakenings

Each grants a bonus class skill, a unique ability, one Specialist Spell at 1st, and bonus spells at 1st, 3rd and every two levels to 15th. The bonus spells are the core's own (checked against the core pack: all present, under the core's capitalisation, "Self Healing" without the hyphen), except three named below.

| Awakening | Bonus skill | Specialist Spell | Ability | Bonus spells |
|---|---|---|---|---|
| Illuminated | Perception | Precognition | Third Eye | Hurling, Heightened Awareness; Levitate; Slow; Resilient Sphere; Telekinetic Haul; Wall of Force; True Seeing; **Observe the Weave** (Eldritch Arts) |
| Outlander | Planes | Metamorphosis | Aberrant Shape | Sudden Claw, Dark Tendrils; Spider Climb; Planar Enquiry; **Warp Space** (this book's Grimoire, Block 9); Shadow Walk; Conjure Entity; Disturbing Tentacles; Astral Conclave |
| Sensitive | Sense Motive | Inner Voice | Aura Vision | Read Aura, Charm Kind; Calm; Courage; Suggestion; Crushing Despair; Serenity; Dominate; Foe to Friend |
| Undying | Acrobatics and Athletics | Durability | Undying Training | Natural Defence, Jump; Blur; Haste; Stun Relief; Death Ward; Mislead; Spell Turning; Wind Walk |
| Wilder | Survival | Random PP 1 (Wild Specialist) | Chaotic Thoughts, Wild Psion, Wild Specialist, Uncontrolled Repertoire | Random (Uncontrolled Repertoire) |

Bonus skills are class-skill grants on the Awakening (as Block 1's heritages do). The bonus spells are granted Ethereal-or-not as printed: a Sensitive's Courage is still Divinity/Ethereal, cast with Charisma as a Mindweaver spell.

### Illuminated — Third Eye
+1 class bonus to Perception (A). "All-around awareness within 10 feet: a creature you can perceive within this distance cannot Flank you. Third Eye does not function while you are Unconscious or Stunned."
- **Core today:** a declared "cannot be flanked" (`creatureAbility.derives.cannotBeFlanked`), with no range and no exception.
- **Plan:** declared on an effect the module switches off while Unconscious or Stunned (**Q4**). The 10-foot and "can perceive" limits are on the sheet: a flanker is almost always within 10 feet, and the core does not ask whether the flanked creature perceives the flanker. **B**

### Outlander — Aberrant Shape
"When your PP are reduced to 0 … you immediately assume an Aberrant Shape": no non-innate casting; +1 status to Strength, Dexterity and Constitution; Base DR 2; two tentacle natural attacks (1d6 mental, Agile, Finesse, Spellcraft bonus in place of AB). "You remain in Aberrant Shape while you have 0 PP. As soon as you regain at least 1 PP, you may dismiss the shape as a 0 AP action; otherwise, it ends automatically at the end of your next turn."
- **Core today:** no PP-zero hook (the old D8). Not needed: the module watches the actor's PP fall to 0 (`updateActor`). Casting is refused through `registerCastRefusal` (innate casts pass). Natural weapons with `attackBase: "spellcraft"` exist. Status bonuses and Base DR are ordinary effects.
- **Plan:** the shape is an effect plus two tentacle weapons the module creates and removes. Once PP are at least 1, a "Dismiss Aberrant Shape (0 AP)" button; otherwise it ends at the end of the Outlander's next turn (**Q5**). **A/B**

### Sensitive — Aura Vision
+1 class bonus to Sense Motive (A); Emotional Sense as a tertiary sense (Block 1 ruling: the core tertiary range, not the printed 30 feet); Detect Aura as an innate spell with the Focus trait.
- **Plan:** Aura Vision is its own ability granted by the Sensitive Awakening, declaring `grantInnate` for Detect Aura. A whole-ability flag would otherwise make the Awakening's bonus spells innate too. Concealing an emotion with Deception is the table's (C). **A**

### Undying — Undying Training
- **Martial weapons:** an ability cannot grant weapon proficiency today: the core's feature grants are keyed by feat name or by one archetype's choice. **Core seam D10** (`flags.trg-prime.proficiencyGrant = { weaponCategories: ["Martial"] }` on a feature). **A**
- **+2 HP per Mindweaver level:** `registerPPGrant("Undying Training", { perLevel: 2, stat: "hp" })`, as Korth's. Per character level, which is the Mindweaver level for a single-class character. **A**
- **The Undying table:** BAB, BDB and BSB Secondary; PP 3 a level. The Appendix prints the whole table. A subclass cannot replace a class's columns today. **Core seam D7:** a declared progression override on the Awakening (the table's rows, by column), read wherever the class's own rows are. **A**
- **Caster Level:** the Appendix footnote says "Caster Level and BSB with Secondary progression", but the Undying table prints Caster Level 1→20 and Chapter 3 says only BAB, BDB and BSB (**Q1**).
- **Charisma for Strength or Dexterity skill checks, for 1 PP before rolling:** the core has no paid, chosen swap of a check's ability. **Core seam D9:** a check option a module offers in the roll dialog, with a cost the core spends when it is ticked (**Q3**). **B**

### Wilder
- **Chaotic Thoughts:** Advantage on saves against Mental effects (a declared conditional: A). Once a round, on a Critical or Heroic result on such a save against another creature's effect, spend 1 PP as a reaction: 1d6 mental damage, basic Will save. The core's check reactions and `askReactor` carry this. **B**
- **Wild Psion:** a Chaos result on the casting check of a PP 2+ Mindweaver spell rolls the Psychic Surge table instead of a Resonance event.
  - **Core today:** `registerResonanceSuppressor` can cancel the event, but its context is only `{ actor, reason }`: it cannot tell the spell, its PP or the class it was cast through.
  - **Core seam E5:** add the spell, its total PP after warping and its casting class to the suppressor's context. The module suppresses the event and rolls the surge on `trgPrimeSpellSettled` (which already carries `chaos`).
  - "Mindweaver spell" read as a spell cast through the Mindweaver class: its repertoire, bonus and specialist spells, not items or innate spells (**Q6**). **A/B**
- **Psychic Surge** (d20): each row graded below (**Q6**).
- **Wild Specialist:** each daily preparation, one random PP 1 Specialist Spell "from any class": by the 11 December ruling, the Core Rulebook's (69 of them), requirements bypassed. The module grants it at daily preparation and removes the previous one. **A** (**Q8**)
- **Uncontrolled Repertoire:** at 1st, 3rd … 15th, d20 for the tradition (1–10 Ethereal, 11–16 Arcane, 17–19 Verdant, 20 Divinity); "the GM then randomly selects an appropriate spell from that tradition at the PP cost shown" (1st: PP 0 and PP 2). The module rolls the tradition, draws a random Core Rulebook spell of that tradition and exact PP, and shows the GM "Grant" or "Draw again" (**Q7**). **B**

### Psychic Surge rows

| d20 | Result | Grade |
|---|---|---|
| 1 | Roll again at the start of each turn for 1 minute, ignoring 1s | A (a timed effect; rolled at turn start) |
| 2 | Heal as Self Healing at the triggering spell's PP | A (healing at that PP) |
| 3 | Teleport 30 ft in a random horizontal direction; GM moves to the nearest legal space | B (direction rolled; the GM places the token) |
| 4 | +2 status DR for 1d4 minutes | A |
| 5 | An aberrant creature of level −2 (min 1), chosen by the GM, appears and acts randomly for 1 minute | D (card) |
| 6 | Perceive invisible creatures for 1 minute | C (card; core See Invisibility if a declared sense fits) |
| 7 | One random known language only, for 1 hour | B (language rolled; card) |
| 8 | Fast Healing 5 for 1 minute | A |
| 9 | 1d10: even regain that many PP, odd lose that many (min 0) | A |
| 10 | 1d20: even regain that many HP, odd take that much mental damage | A |
| 11 | 1d20: even Advantage, odd Disadvantage, on physical skill checks for 1 hour | A (a declared conditional) |
| 12 | Float a few inches for 1 hour | C |
| 13 | All skills class skills for 1d6 × 10 minutes; Jack of All Trades does not modify this | A (D4's "All" on a timed effect, exempt from the reduction) |
| 14 | Up to three chosen creatures within 30 ft take 3d10 mental, basic Will | B (the player targets) |
| 15 | Up to three random allies within 30 ft take 3d10 mental, basic Will; none present: the Wilder takes it and is Stunned 1 | B (random allies drawn from tokens within 30 ft) |
| 16 / 17 | One random ability score +1 / −1 status for 1 hour | A |
| 18 | Every spell costs +1d4 PP for 1 minute | A (`registerCastCostModifier`) |
| 19 | Every spell costs −1d4 PP (min 0) for 1 minute, effective PP unchanged | A (as 18) |
| 20 | Roll twice; a further 20 resolves one normal Resonance event | A |

## 3. The specialist spells (Chapter 8)

25 spells: 14 Mindweaver, 10 Nightblade, 1 racial (Echo of Lynxara, for Block 6's feat). Each becomes a spell item with `specialist: true` and the core's `specialistClass` tag ("Mindweaver", "Nightblade"; Transfer "Healer, Mindweaver"; Echo of Lynxara none, granted by its feat). Warping options as printed. Damage, saves and criticals use the core's spell effects; the core has Essence and Mental critical tables.

| Spell | PP | Class (and Awakening trait) | What it does | Grade |
|---|---|---|---|---|
| Body | 1 | Mindweaver | +1 status to a chosen physical ability, 1 round | A (choice at cast) |
| Calming Mantle | 7 | Mindweaver, **Sensitive** | Studied allies in a 10-ft emanation make Will saves with Advantage, 1 minute | B (the core's studied targets) |
| Celerity | 1 | Mindweaver | +10 ft Speed, 10 minutes; warps: terrain, no reactions, Advantage on Reflex | A (warps B) |
| Cerebral Blast | 7 | Mindweaver | 30-ft cone, 5d10 mental, basic Will; a failure pushes 10 ft (20 on a Fumble) and knocks Prone | A |
| Compelling Fate | 7 | Nightblade | Will ladder: one to all of four benefits against the target, lasting by degree | B (benefits chosen; Flat-Footed and the DB bonus applied, the reactions stated) |
| Compelling Question | 1 | Nightblade | Will save or answer one question truthfully | D |
| Conjure Shadow | 5 | Nightblade | Summon a Shadow (4th level; Greater 7th, Major 12th), sustained | B if a Shadow creature is in a loaded pack (**Q12**), else C |
| Consume Light | 1 | Nightblade | Extinguish a torch-sized light, heal 1d6; warp: a campfire reduces Bleeding by 1 | B (healing A; which light is the GM's) |
| Durability | 1 | Mindweaver, **Undying** | Base Natural DR 1, 10 minutes; warps: DR +1, resistance ×5 | A |
| Echo of Lynxara | 1 | Racial (feat) | Summon a Level 1 Lynxara (Fiends & Fables), sustained | B with Fiends & Fables (**Q12**), else C |
| Enfeeble | 1 | Mindweaver | Touch, Fortitude: Partial Minor, Failure Serious, Fumble Deadly Essence critical | A |
| Flood of Emotions | 1 | Mindweaver, **Sensitive** | Depression (Speed −10, no reactions on a Fumble), Elation (Advantage on Mental saves), Enrage (an attack of opportunity on a random target, or Stunned) | B (mode chosen; Enrage's attack is the GM's) |
| Inner Voice | 1 | Mindweaver | One-way telepathy, 30 ft; long warp ladder | C |
| Malicious Shadow | 7 | Nightblade | Eldritch Arts' hex, without the Hex trait | A with Eldritch Arts (a Nightblade copy of its spell), else listed with a note |
| Mental Thrust | 1 | Mindweaver | 1 AP spell attack, 2d10 mental | A |
| Metamorphosis | 1 | Mindweaver, **Outlander** | A medium claw or bite using Spellcraft to hit and **Charisma for damage**, 10 minutes; warps: size, Shape of the Aberrant at level 5 | B. Charisma to damage needs a declared damage ability on a weapon (**core seam D11**) |
| Mind | 1 | Mindweaver | +1 status to a chosen mental ability, 1 round | A |
| Precognition | 1 | Mindweaver, **Illuminated** | Act in a surprise round; + Charisma × 5 to Initiative, 1 hour; warps: two reactions, +1 AP in the surprise round | A/B (the core's surprise-round and initiative seams) |
| Psychic Crush | 7 | Mindweaver | Will ladder: 2d10 to 5d10 mental, Minor or Serious Mental critical; sustained, a new save each round, ends on a Critical | A |
| Shadow Jump | 3 | Nightblade | Teleport between Dim Light or Darkness, Speed per AP spent | B (light checked at both ends; the core's teleport move) |
| Shadow Spy | 1 | Nightblade | The shadow bond becomes a scouting Shadow | C |
| Shadow Strike | 7 | Nightblade | Melee Strikes bypass all DR and physical resistance against a creature with a shadow, 1 minute | B (a strike rider; "has a shadow" a tickbox) |
| Silent Combat | 1 | Nightblade | Silences combat noise in a 10-ft emanation | C |
| Slither | 3 | Nightblade | Shadowy form through tiny openings, 1 round | C |
| Transfer | 1 | Healer, Mindweaver | Heal a studied humanoid up to 20 HP, taking the damage yourself (bypassing resistances) | A/B (amount chosen) |

- **Echo of Lynxara's "Cast 2 AP (mind, somatic)":** a printed Mind component. The core models somatic, verbal, material and focus only; it will be somatic, with "mind" kept in the components line. A Mind component has no verbal part to stop.
- **The Awakening traits:** Calming Mantle and Flood of Emotions carry SENSITIVE, Durability UNDYING, Metamorphosis OUTLANDER, Precognition ILLUMINATED. The class text says further Mindweaver Specialist Spells may be bought "subject to any Awakening traits or prerequisites" (**Q9**).

## 4. The Nightblade's specialist pick (Block 4's open item)

"At 1st level, select any one PP 1 Nightblade Specialist Spell." Five qualify: Compelling Question, Consume Light, Shadow Spy, Silent Combat, Slither. The Specialist Spells ability's Use button opens the core's spell chooser for those (one pick, kept), as the core's Bard does. **A**

## 5. Core seams for this block

| # | For | Seam | Size |
|---|---|---|---|
| D7 | Undying table | A declared progression override on a feature (`flags.trg-prime.progressionOverride = { class, columns: ["bab","bdb","bsb","pp"], rows: [...] }`), read where the class's progression rows are | Medium |
| D9 | Undying's Charisma for Strength or Dexterity | A registered check option: `registerCheckOption(key, { offer(ctx) → { label, ability, cost: { pp } } })`, a tickbox in the roll dialog, the cost spent when ticked | Medium |
| D10 | Undying's martial weapons | `flags.trg-prime.proficiencyGrant` on a feature (categories, names, groups), read beside the feat table | Small |
| D11 | Metamorphosis' Charisma damage | `flags.trg-prime.damageAbility` on a weapon, replacing Strength for its damage bonus | Small |
| E5 | Wild Psion | The Resonance suppressor's context gains `spell`, `spellData`, `pp` (total after warps) and `castingClass` | Small |

D8 (a PP-zero hook) is **not needed**: the module watches the actor's PP.

## 6. Readings I will take unless you say otherwise

1. Bonus spells don't count against the repertoire and are always available (the core's granted spells).
2. The Mindweaver's cantrip exchange works by removing and choosing again, as for the Nightblade and Dilettante.
3. Undying's "Acrobatics and Athletics" are both class skills (Block 1 ruling).
4. Undying's +2 HP is per character level (the same for a single-class Mindweaver).
5. Focused Recovery's Focus trait is one use, renewed at daily preparation, as for Block 3's Focus abilities.
6. "Since the beginning of your previous turn" is counted in combat rounds and turns. Outside combat, the last qualifying cast within the last minute counts.
7. Chaotic Thoughts' damage uses the Wilder's Level DC for the basic Will save.
8. The Uncontrolled Repertoire spell "counts as a Mindweaver spell": it is cast with Charisma through the Mindweaver class.
9. Aura Vision's Detect Aura is innate with the Focus trait, so one cast a day (the core's rule for a granted innate spell).

## 7. Questions for Graham

- **Q1 — Undying Caster Level.** The Appendix footnote says Caster Level and BSB become Secondary; the Undying table and Chapter 3 keep Caster Level 1→20 and change only BAB, BDB and BSB (and PP to 3). Recommended: the table, so Caster Level stays full.
- **Q2 — The Undying table (seam D7).** Recommended: a core progression override declared on the Undying Awakening, using the Appendix table's rows, so the sheet, saves and PP all read it.
- **Q3 — Undying's Charisma for Strength/Dexterity skill checks (seam D9).** Recommended: a tickbox in the roll dialog of any Strength- or Dexterity-based skill check, "Undying Training: Charisma in place of Strength (1 PP)", which spends the PP when ticked. Offered only while the Mindweaver has a PP.
- **Q4 — Third Eye.** Recommended: "cannot be flanked", switched off while Unconscious or Stunned; the 10-foot and "can perceive" limits on the sheet.
- **Q5 — Aberrant Shape's end.** Recommended reading: once PP are at least 1, the shape ends at the end of the Outlander's next turn unless dismissed sooner with the 0 AP button. While still at 0 PP, it stays.
- **Q6 — Wild Psion and the Psychic Surge.** Recommended: a "Mindweaver spell" is one cast through the Mindweaver class (not an item or an innate spell); the surge replaces the Resonance event through seam E5; the rows are automated as graded in section 2, with 5 (the aberrant creature), 6 and 12 as cards.
- **Q7 — Uncontrolled Repertoire.** Recommended: the module rolls the tradition, draws a random Core Rulebook spell of that tradition and PP, and the GM sees "Grant" or "Draw again" before it is added.
- **Q8 — Wild Specialist.** Your 11 December ruling limits it to Core Rulebook specialist spells. Does that exclude this book's own Mindweaver and Nightblade specialist spells? Recommended: yes, Core Rulebook only, as ruled.
- **Q9 — Awakening traits on specialist spells.** Recommended: a spell carrying an Awakening trait (Sensitive, Undying, Outlander, Illuminated) can be bought with the Specialist Spell feat only by a Mindweaver of that Awakening.
- **Q10 — Warp Space** (Outlander, 7th) is a Grimoire spell, due in Block 9. Recommended: build it now with this block, so the Outlander's sequence is whole.
- **Q11 — Malicious Shadow.** Recommended: with Eldritch Arts active, the Nightblade copy is Eldritch Arts' spell without the Hex trait, tagged Nightblade; without it, listed with a note (your 11 December ruling).
- **Q12 — Summoned creatures.** Conjure Shadow needs Shadows (4th, 7th, 12th level) and Echo of Lynxara a Lynxara (Fiends & Fables). Recommended: summon from whichever loaded pack has the creature; if none, the card names the creature for the GM.

## 8. Graham's rulings — 13 December 2026

All twelve as recommended:

- **Q1** Undying Caster Level stays full (1→20), as the Undying table and Chapter 3 print; only BAB, BDB and BSB are Secondary, and PP 3 a level.
- **Q2** The Undying table is a core progression override (D7) declared on the Undying Awakening.
- **Q3** Undying's Charisma for Strength or Dexterity skill checks: a tickbox in the roll dialog, spending 1 PP when ticked (D9).
- **Q4** Third Eye: "cannot be flanked", switched off while Unconscious or Stunned; the 10-foot and "can perceive" limits on the sheet.
- **Q5** Aberrant Shape starts at 0 PP; once PP are at least 1, it ends at the end of the next turn unless dismissed sooner (0 AP).
- **Q6** A Mindweaver spell is one cast through the class; the Psychic Surge replaces the Resonance event (E5); rows as graded, with 5, 6 and 12 as cards.
- **Q7** Uncontrolled Repertoire: tradition rolled, a random Core Rulebook spell drawn; the GM sees "Grant" or "Draw again".
- **Q8** Wild Specialist draws from the Core Rulebook's specialist spells only, as ruled on 11 December.
- **Q9** A specialist spell with an Awakening trait can be bought with the Specialist Spell feat only by that Awakening.
- **Q10** Warp Space is built now, with this block.
- **Q11** Malicious Shadow: Eldritch Arts' spell without the Hex trait, tagged Nightblade, when Eldritch Arts is active; otherwise listed with a note.
- **Q12** Summons come from whichever loaded pack has the creature; otherwise the card names it for the GM.

**Starting wealth (supplied the same day, `docs/supplied/starting-wealth-2026-12-13.md`).** Class wealth: Dilettante 1, Explorer 2, Mindweaver 1, Nightblade 2, Vexblade 2. Background wealth: Cartographer 1, Cipher Courier 1, Dream Scribe 1, Dreamscarred 0, Expedition Quartermaster 2, Information Broker 2, Infiltrator 1, Locksmith 1, Threshold Surveyor 1.
- **Found while recording it:** Block 1's background builder defaulted every background to wealth 1, a value the book did not print. Dreamscarred (0), Expedition Quartermaster (2) and Information Broker (2) were therefore wrong. All nine now carry the supplied values, and the builder no longer has a default.

## 9. Built — 13 December 2026 (0.6.0 on core 3.721.50)

**Corrections to this audit, found while building:**

- **Inner Voice carries the SENSITIVE trait** (its trait line: "INSIGHT LINGUISTIC MENTAL MINDWEAVER SENSITIVE UTILITY"). Section 3 listed it as a plain Mindweaver spell. By Q9 it opens to a Sensitive only, like Calming Mantle and Flood of Emotions. It is the Sensitive's own Specialist Spell anyway.
- **Four Nightblade spells are PP 1, not five.** Slither is PP 3 (its heading and the quick reference agree). The Nightblade's 1st-level pick offers Compelling Question, Consume Light, Shadow Spy and Silent Combat.
- **Two more small core seams** (no new ruling needed): D12, `chooseFrom: "physical"` for Body's Strength, Dexterity or Constitution (Wits already had the mental list for Mind); D13, a bonus row's `valueFrom: { ability: "charisma", times: 5 }` for Precognition's Initiative.
- **An Awakening spell carries no class tag.** The Mindweaver tag would have opened it to every Mindweaver through the core's own rule, which only opens, never closes. The module's specialist access opens it to its Awakening (Q9).

**Lower than graded here** (the card states the rest; each can be raised later with a seam if Graham wants it):

| Spell | Graded | Built | What is missing |
|---|---|---|---|
| Compelling Fate | B | D (Will save; the card lists the benefits by degree) | The benefits are not applied. |
| Flood of Emotions | B | D (Will save; the three modes on the card) | No mode chooser; Depression's Speed and Enrage's attack are the GM's. |
| Shadow Strike | B | C (a card note) | The core has no declared "this Strike ignores DR". It needs a seam. |
| Shadow Jump | B | C (a card note) | The light at both ends is not checked; the token is moved by hand. |
| Transfer | A/B | B | The full amount (up to 20, never more than the target's damage) is taken; no amount prompt. |

**Built as graded:** everything else in sections 1–3, including the Psychic Surge rows (5, 6 and 12 as cards; 3 and 7 roll the direction and the language and leave the placing to the GM).
