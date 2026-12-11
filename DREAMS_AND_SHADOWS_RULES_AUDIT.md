# Dreams & Shadows — Rules Audit (preliminary, book-wide)

Source: *TRG Prime: Dreams & Shadows* V1.4 (docx, 11 December 2026). Compared against TRG Prime core 3.721.41 (`main`, dcb3b333), Eldritch Arts 0.18.3, Echoes of Steel 0.21.0, Pillars of Faith and Inner Tempest as they stand on GitHub.

**How this audit works.** This is the first pass, done during discovery. It reads the rules chapters in full: Chapters 1–4 and 7, the class tables and the Appendix. It also runs scripted checks over the feats, the spells and the items. That is how the Echoes of Steel audit began. Each build block then gets its own detailed audit of its chapter before anything is built, and those findings are added here with block numbers.

Nothing in the book has been changed. Each finding below proposes a correction or asks for a decision.

Severity: **Critical** blocks correct implementation · **Major** causes a significant contradiction or unintended interaction · **Minor** is limited ambiguity or an editorial slip · **Recommendation** is a possible improvement, not a definite error.

## Critical

### A1 — Dilettante: no magical ability score
- **Where:** Chapter 3, Dilettante, page 22.
- **The problem:** The **MAGICAL ABILITY SCORE** heading is printed with no text under it. The Nightblade and the Mindweaver each say "Charisma is your magical ability score. Add your Charisma modifier to your Spellcraft bonus and as a static bonus to your Power Points."
- **Core comparison:** Every core caster names one (Bard: Charisma; Wizard: Intelligence; Druid: Constitution).
- **Consequence:** The Dilettante's Spellcraft bonus and static PP bonus can't be calculated.
- **Proposal:** Charisma, worded as for the Nightblade. Charisma is the Dilettante's minimum-+2 key ability.
- **Implementation:** Blocks the Dilettante (Block 4).

### A2 — Dilettante: no magical tradition, and spells from every tradition
- **Where:** Chapter 3, Eclectic Magic and Cantrips, page 22.
- **The problem:** Every other class in the book has a **MAGICAL TRADITION** section, including the two non-casters ("must select a magical tradition at 1st level"). The Dilettante has none. Eclectic Magic draws spells from "any magical tradition that you are capable of casting", with no more than four from one tradition. The text never says what "capable of casting" means for a character with no tradition. It also doesn't say what counts as "your tradition" when another rule asks: spell lists, tradition skills for items, Identify Power, feats.
- **Core comparison:** The core keeps one `magicalTradition` per class. There is no casting from several traditions in one repertoire.
- **Consequence:** The tradition of each cast, the gates on the repertoire picker, and every "your tradition" check are undefined.
- **Proposal:**
  1. The Dilettante selects a magical tradition at 1st level, like the Explorer and Vexblade. This is "your tradition" for every other rule.
  2. Each Eclectic Magic spell is cast as a spell of its own tradition, using the Dilettante's Spellcraft. The tradition only decides which list it came from.
  3. "Capable of casting" means the spell's PP is within what the Dilettante can cast. Tradition is no bar.
- **Implementation:** Core dependency D3.

## Major

### A3 — Feat names already used elsewhere
- **Where:** Chapter 5.
- **The problem:** Three D&S feats share a name with an existing feat:
  - **Language Master** (archetype, page 52) is already a core archetype. The core version is "Linguistics 2 ranks, Int +3; +2 class bonus to Linguistics, two languages". The D&S version keeps that and adds halved Decipher Writing, the GM-penalty reduction and Bridge Tongue.
  - **Shadow Initiate** (archetype, page 54) is also an Eldritch Arts archetype.
  - **Silent Pursuit** (Ranger class feat, page 66) is also an Echoes of Steel feat.
- **Core comparison:** The core resolves grants, prerequisites and archetype progression by name.
- **Consequence:** With both modules installed, two items share a name. A grant or prerequisite could pick up the wrong one.
- **Proposal:**
  - Language Master: the D&S version replaces the core's when the module is active, as Echoes of Steel's Change Grip does for the core's grip change. One item in the pickers, with the core entry hidden.
  - Shadow Initiate and Silent Pursuit: compare the texts in their blocks (8 and 7). If they're the same rule, ship one item. If they differ, you decide which one governs when both books are installed.

### A4 — Content that depends on other sourcebooks
- **Where:** Chapters 3, 5 and 8.
- **The problem:** These need other modules:
  - **Eldritch Arts:**
    - Observe the Weave, the Illuminated Awakening's 15th-level bonus spell.
    - Malicious Shadow: the Nightblade specialist spell is "Use the Malicious Shadow hex published in Eldritch Arts".
    - Invoke True Name.
    - Void Sense (Nyrinn race, Null Aura).
  - **Pillars of Faith:** Dreams of Other Lives and Shattered Mind (Rhevani race, Past-Life Echo).
  - **Echoes of Steel:** Unblinking Observer (Kyraxi race).
  - **Inner Tempest:** Borrowed Mannerisms (Miraku race; Perfected Form and Fluid Form).
- **Consequence:** Without those modules, these options have nothing to attach to.
- **Proposal:**
  - The racial feats appear only when their race's module is active.
  - For Observe the Weave and Malicious Shadow: either make Eldritch Arts a required dependency, or, without it, leave the Illuminated's 15th-level slot empty with a note and have no Malicious Shadow. Your choice (U2).

### A5 — Shattered Mind uses rules terms TRG doesn't have
- **Where:** Chapter 5, Rhevani racial feat, page 46.
- **The problem:** The feat says:
  - "Cast any spell from your tradition **of a level you can cast**". TRG spells have PP costs, not levels.
  - "treat a **natural 1 as a 10**".
  - Learn an undead creature's "**vulnerabilities**". TRG's term is Weakness.
- **Consequence:** None of the three can be implemented as printed.
- **Proposal:**
  - Replace the first with "any spell of your tradition with a PP cost you can cast".
  - Give the second an explicit TRG mechanic: for example, "reroll; a Fumble is treated as a Failure".
  - Replace "vulnerabilities" with "Weaknesses".
- **Implementation:** Needs your wording before Block 6.

### A6 — The Wilder's random spells are not fully defined
- **Where:** Chapter 3, Wild Specialist and Uncontrolled Repertoire, pages 30–31.
- **The problem:**
  - Wild Specialist draws "one PP 1 Specialist Spell from any class". The pool depends on which sourcebook modules are installed.
  - Uncontrolled Repertoire has "the GM randomly select" a spell of a given tradition and PP. The book doesn't say whether specialist spells, High Magic or spells from other modules can come up.
- **Proposal:**
  - Both draws come from every installed module's spells.
  - Uncontrolled Repertoire excludes specialist and High Magic spells, as Eclectic Magic does.
  - The draw is automated, and the GM confirms or rerolls it on a card.

## Minor

| # | Where | Problem | Proposal |
|---|---|---|---|
| A7 | Ch 3, Psychic Surge result 2 (p31) | "Self-Healing spell". The core spell is **Self Healing**. | Read as Self Healing. |
| A8 | Ch 2, Threshold Surveyor (p20) | The **SPECIALIST SKILL** heading names no skill. | Name one, for example "Threshold Lore" (your choice, U4). |
| A9 | Ch 2, Corveth Culture (p10) | The **SECRETS** heading has no text. | Flavour only, no mechanical effect. Noted for the book. |
| A10 | Ch 3, Vexblade (p33) | The **SKILL POINTS** heading is missing. The value, 6 + Int, is printed. | Implement 6 + Int. |
| A11 | Ch 7, Follow the Dream (p94) | Action is printed "Reaction" rather than **R**. | Treat as R. |
| A12 | Ch 2, Felinaris (p11) | Other Abilities prints "Claws"; the index says "Cat's Claws". | One name for the item: "Claws"? |
| A13 | Ch 8, Agonising Anguish (PP 6), Explode Head (PP 14) | Each prints a Base Damage die but no Warping Options. | Chapter 8 says warping follows the Core rules unless stated. Confirm whether a standard Base Damage warp applies to them, or whether they have no warps (U6). To be checked against the Core Rulebook's warping chapter in Block 9. |
| A14 | Ch 3, Undying (p30) | "Bonus Skill Acrobatics and Athletics" gives two class skills; the other four Awakenings give one. | Confirm two is intended. |

## Checked and consistent (no finding)

- **Class tables:**
  - All five tables are internally consistent with their Bonus Feats text: Dilettante every 3 levels, Explorer every 4, Nightblade every 5, Vexblade every 2.
  - The Mindweaver has no class-feat progression. This matches the core Wizard (bonusFeats 0).
  - The Mindweaver Undying table in the Appendix matches its text: Secondary BAB, BDB and BSB, and 3 PP per level.
- **Grimoire:**
  - All 72 general spells match the Grimoire Quick Reference on name, PP and traditions.
  - None clashes with a core spell name.
  - The Base Damage dice follow the core's convention (the warp increment die, as core Jolts and Scorching Ray do).
- **Spells the Awakenings name:** All 36 bonus spells and Detect Aura exist in core, except Observe the Weave (Eldritch Arts, A4) and Self Healing's spelling (A7). Warp Space is a D&S Grimoire spell.
- **Explorer grants:** Favoured Terrain, Use Magic Device and Weapon Finesse exist in core. So does Specialist Spell.
- **Weapon traits:** Concealable, Serrated, Sweep and Parry are already core weapon traits. **Discreet** (armour) is new; it's defined in the Discreet Armour text.
- **Goblin modifiers:** The printed line says it includes the Small size modifiers. That matches the core's race-data convention (racial modifiers recorded minus the size contribution).

## Discovery note on the 3 December names

The project notes from 3 December list the Goblin heritages as Cave, Night, Redcap, Scrap and Wargkin. V1.4 has **Gharvok, Nazhkir, Rukkar, Zhulgrik and Skavrik**. V1.4 governs. The World of Traris setting text may need the same update.
