# Block 7 audit — archetype feats and class feats (Chapter 5)

15 December 2026. Source: book V1.4, Chapter 5, "Archetype Feats" (`ds.txt` lines 1706–1951) and "Class Feats" (lines 1952–2820), read in full.

**Scope:**
- 17 archetype feats, with the 15 abilities and actions they grant.
- 106 class feats.

The 17 general feats (lines 2822–3001) come after, as Block 8.

**Grades** (as in Blocks 1–6):
- **A:** automatic.
- **B:** automatic once the player confirms a trigger or choice.
- **C:** a button or card that does the arithmetic and leaves the judgement to the table.
- **D:** narrative. The card says it, the GM rules.

## 1. What was checked

- **No name clashes.** None of the 155 Chapter 5 entries still to build (this block's 140 and the 15 general feats) shares a name with a core feat or ability. I checked the core `feats` and `abilities` packs at 3.721.53.
- **The core archetypes these feats extend exist:** Assassin (with Death Mark), Mastermind (Sense Weakness), Loremaster and Adventurer.
- **The core class features exist:** Sneak Attack and Killer's Edge (Rogue); Hunt Prey, Hunter's Method and Swift Pursuit (Ranger). Weapon Finesse and Alchemical Crafting are core general feats.
- **This book's own classes are built:** Vexblade (False Opening, Veiled Strike, Combat Glide, Step of the Shadow; Block 3), Explorer (Expedition Expertise; Block 3), Nightblade (Shadow Bond, Shadow Attack; Block 4), Dilettante (Eclectic Magic, Current Obsession; Block 4) and Mindweaver (Block 5).
- **Spells:** Prescience is a core spell (PP 2). Transfer is this book's specialist spell (Block 5). Stabilise is a core cantrip (divinity and verdant traditions).
- **The Dreamscape and Shadescape rules are built (Blocks 2a and 2b):** dream form, Dream HP, Lucidity, Test the Dream, Shape the Dream, Anchors, Exits, Boundaries, Find the Seam. The dream and seam feats build on those.
- **The core archetype mechanism** (`registerArchetype`, with `classGrants` and `tierGrants`) covers Dabbler, Mentalist, Misdirector, Pathfinder and Shadow Ethereal. Each of these opens one class's feats and a tier, as Echoes of Steel's Adagio and Marshal do.
- **Graham's rulings of 11 December apply:**
  - Shadow Initiate is **Shadow Ethereal**.
  - The class feat Silent Pursuit is **Silent Hunt**.
  - The D&S **Language Master replaces the core's**.

## 2. Findings in the text (not rule changes; for Q1–Q4)

- **F1 — "Tongue of Parley".** Delay Conflict's prerequisite is printed "Tongue of Parley". The general feat is printed "TONGUE OF PARLAY" (line 2966). These are the same feat, spelled two ways.
- **F2 — two "Ghost Entry"s.** Eaveswalker grants an ability called Ghost Entry: Pick a Lock or Disable Device while Hidden. There is also a general feat called Ghost Entry (line 2879): opening a door while Hidden. Their texts differ.
- **F3 — Never Break Character's results.** The results are printed out of order across a page break (lines 1800–1802). I read them as follows:
  - Critical: treat the triggering result as a Success.
  - Success: as a Partial.
  - Partial: the original result stands, but the creature cannot determine your true identity from that mistake alone.
- **F4 — Seamwalker's second sentence repeats Nightmare Warden's.** It reads "recognise supernatural intrusion into sleeping minds…" (line 1892). It is flavour only; the mechanics that follow are the Seamwalker's.
- **F5 — Nightmare Warden's Progression Requirement is "Stealth +10 ranks"** (line 1879). That is unusual for a dream warden; every other dream archetype uses Occultism or Mental Focus. Built as printed unless Graham says otherwise.
- **F6 — Archetype and class-trait spellings.** The printed feat traits run some words together: "DREAMETHEREAL" (Dream Seal) and "DREAMFOCUS" (Stand Between). I read them as DREAM ETHEREAL and DREAM FOCUS. The archetype traits use hyphens (KNIFE-FIGHTER, LAY-HEALER, NIGHTMARE-WARDEN, ENTITY-POSSESSED, LANGUAGE-MASTER), and the core reads an archetype trait from the archetype's name. Each hyphenated trait is mapped to its archetype.

## 3. The archetypes (17) and what they grant

| Archetype | Grants | Grade | How |
|---|---|---|---|
| **Counterwatcher** | Check the Tail (1 minute), Turn the Watch (2 AP) | B/C | Both are skill actions with the book's five results. Check the Tail is Perception or Sense Motive against the pursuer's Stealth DC; it is Secret, so the GM rolls. Turn the Watch: Success gives +2 circumstance to Stealth and Deception against that observer for 10 minutes; Partial gives +2 on the next such check (one-shot). |
| **Dabbler** | Daily cantrip and daily class skill; Dilettante feats | A/B | Asked at daily preparation: the cantrip is granted innate and cast with Spellcraft (Mentalist's shape); the skill becomes a class skill until the next preparation. `registerArchetype("Dabbler", { classGrants: ["Dilettante"], tierGrants: ["Adept","Expert"] })`; "Non-Dilettante" through `registerFeatEligibility`. |
| **Dreamwalker** | Dream Lore; Dreamwalk (10 minutes) | B | Dreamwalk uses Block 2a's Projected Entry on a touched, willing, sleeping creature. Into its Dreamscape if it has one, otherwise a Personal Dreamscape anchored to it. You arrive Lucid; no Authority is given. Ends when the sleeper wakes. |
| **Eaveswalker** | Climb Speed half the land Speed; Ghost Entry | A/B | The climb speed is an effect (Block 6's Versatile Claws shape). Ghost Entry: after Pick a Lock or Disable Device while Hidden, a Stealth check against each observer, with the book's results. A Success keeps Hidden; a Failure makes you Observed by those you failed against. |
| **Entity Possessed** (free archetype) | Prescience innate (Focus); Conviction +1; Entity Control | A/B | Prescience through `grantInnate`; Conviction through `convictionPool` (Block 6). Entity Control: see Q6. |
| **Falseface** | Establish Cover in 10 minutes; Never Break Character (R) | A/B | The time is a line on Establish Cover's card (Borrowed Identity's shape, Block 6). Never Break Character is a check reaction after a failed Bluff, Deception or Disguise check made to keep an established cover. It is offered, and a Deception check is rolled; its result changes the triggering degree (core C8). |
| **Knife Fighter** | +1 class AB with knives; draw a knife for 0 AP; 2 precision damage with knives | A | Conditional rows on the knife group, plus a precision row; the draw cost through the core's quick-draw declaration (to confirm in the build). |
| **Language Master** (replaces the core's; Graham 11 Dec) | +2 class Linguistics; two languages; Decipher Writing halved; Bridge Tongue (1 AP) | A/B | See Q3. Bridge Tongue is a Linguistics action with the book's five results and a 10-minute lockout per creature. |
| **Lay Healer** | Transfer (specialist spell); Stabilise cantrip; Sense Injury (1 AP) | A/C | The spells are grants. Sense Injury posts the studied target's HP and conditions, whispered to the user; curses are left to the GM. |
| **Mentalist** | Two ethereal cantrips daily; one class skill from four; Mindweaver feats | A/B | As Dabbler: two cantrips at daily preparation, Mindweaver Adept access. |
| **Misdirector** | Combat Glide (Focus); Acrobatics or Deception as class skill; Vexblade feats | A/B | Combat Glide is Block 3's ability, granted. Vexblade Expert access. |
| **Nightmare Warden** | Dream Lore; Dream Vigil (10 minutes); Dreamguard (R) | B | Dream Vigil is a ward effect on the touched creature until daily preparation or a new Vigil. When the warded creature enters a Dreamscape within 60 feet, the Warden gets a card with a Follow button (Mental Entry if asleep, Projected if awake), using Block 2a's entry. Dreamguard is a reaction when the warded creature would reach 0 Dream HP: it is held at 1, and the Warden takes the Dreamscape's Level in mental damage (to Dream HP if inside). |
| **Pathfinder** | A class skill; Expedition Expertise with it; Explorer feats | A/B | Expedition Expertise is Block 3's button on the Failure card, scoped to the chosen skill. |
| **Seamwalker** | Threshold Lore; Threshold Sense; Pass the Seam (2 AP) | B/C | Threshold Sense: the GM tool marks Boundaries (Block 2b), and the Seamwalker gets the direction of active ones as a whispered card. Pass the Seam crosses an identified Thin Boundary as if Open, for you alone (Block 2b's Teleport Token), with Physical Entry into a Dreamscape. |
| **Shadebound** | Darkvision (Perfect if already); Shadow Projection (2 AP) | A/B | See Q8 for the Detached Shadow. |
| **Shadow Ethereal** | Shadow Bond (Block 4); Occultism or Stealth as class skill; Nightblade feats | A | Block 4's Shadow Bond, granted; Nightblade Adept/Expert access. |
| **Sleuth** | Investigation Lore; Casework (10 minutes) | A/B | Casework records the Active Case (text). The +2 circumstance rows on Search/Perception, Sense Motive, Track, Recall Knowledge and Investigation Lore are tick-box rows ("only where the action could genuinely advance the investigation"). One case at a time. |

All 17 also get their **Progression Requirements** and **Non-X** prerequisites through the core's archetype rules. Entity Possessed's "you may freely take another Archetype feat" is read through the core's free-archetype path (to confirm in the build).

## 4. The class feats (106), by family

### 4a. Assassin and Rogue (Sneak Attack or Death Mark) — needs seam S1

| Feat | Grade | How |
|---|---|---|
| Armour Gap | A | Once a round: ignore DR equal to the Class Bonus on a Strike that deals Sneak Attack or hits the Death Mark. **S1** (DR ignored by a rider). |
| Blood Signature | B | Critical against the Death Mark → an effect on the target for 1 minute or until 0 HP: +1 precision per 3 Stealth ranks from you; 1d6 persistent bleed the first time it moves more than 10 feet on its turn; allies +1 circumstance damage. One at a time; it ends when the mark moves. |
| Crippling Mark | A/B | Sneak Attack damage to the Death Mark → Fortitude save against your Stealth DC or Slowed 1 to the end of its next turn; on a Fumble, also Flat-Footed against you. Core forced-save helper. |
| Exploit the Moment (R) | B | Reaction when a creature in reach becomes Flat-Footed to you through another's action: an Agile or Finesse Strike at your current MAP. **S2** (a reaction trigger "became Flat-Footed to you"). |
| Killer's Patience | B | End-of-turn button: designate one creature you are Hidden or Undetected from and did not Strike this turn. The next qualifying Strike before the end of your next turn has Advantage and +2d6 precision. **S1**. |
| Marked for Poison | A | When your Death Mark Fails or Fumbles its first save against a poison you gave it, the starting stage is +1. **S3** (poison exposure rider). |
| Measured Stalker | B | Tracks two full rounds of observing the Death Mark while Undetected. The first attack the next round gets Advantage and +1 precision die, and on a miss you stay Hidden. **S1**. |
| One with the Kill | B | Offered on a critical against the Death Mark (`registerCriticalReaction`): Fortitude against the Stealth DC. The critical's severity is raised 1–2 steps, the target goes to 0 HP, or the result is a modified or UM 100. One step better for the target if it isn't Flat-Footed; 1-hour immunity. |
| Perfect Killing Angle | B | A Strike option, declared before the roll, while Hidden or Undetected, qualifying for Sneak Attack or on the mark: +2 base damage, +1 precision die, and Deadly on a Critical (Deadly 2 if it already has it). **S1**. |
| Predatory Opening | A | Once a round, a Strike that deals Sneak Attack or hits the mark makes the target Flat-Footed against you to the end of your turn. |
| Ruthless Precision | A | +5 to the critical result on such a Strike, stacking with Killer's Edge. **S1** (the critical result modifier). |
| Silent Finish | B | When you reduce the Death Mark to 0 HP: a free Stealth check to Hide, even in plain sight. One degree better if invisible or in Shadowy Darkness or less. |
| Toxin Marked | A | Your applied or injury poisons deal +1 damage per die, and targets take −2 to saves against poisons you deliver. **S3**. |
| Unseen Execution | B | When a qualifying Strike defeats the target and you were Hidden or Undetected, other creatures keep their detection state of you. **S1** (the core's "Strike reveals you" step skipped). |

### 4b. Knife Fighter

| Feat | Grade | How |
|---|---|---|
| Bleeding Precision | A | Once a turn, a knife Strike that deals Knife Fighter's precision against a Flat-Footed target adds bleed equal to the Class Bonus (minimum 1). |
| Inside the Guard | A | No knife penalty for being Grabbed by your target; +1 circumstance against creatures using a larger melee weapon. |
| Knife Parry (R) | B | A defence offer against a melee attack while wielding a knife: +2 circumstance DB for that attack (Umbral Interposition's shape). |

### 4c. Mastermind (Sense Weakness) — needs seam S4

| Feat | Grade | How |
|---|---|---|
| Chained Analysis | B | After a Success on Sense Weakness: a free Sense Weakness at −2 on another visible creature of the same type within 30 feet, counted as 1 AP of observation. |
| Countermeasure | B | After a Success: choose one revealed ability of the target. +2 circumstance to DB and saves against it while the Sense Weakness lasts (tick-box row, scoped to the target). |
| Direct the Kill (1 AP) | A | The Sense Weakness target is Flat-Footed against all allies within 30 feet who can perceive you, until the start of your next turn. **S4**. |
| Exploit Opening | A | Once a turn, the first hit on a creature Flat-Footed to you through Sense Weakness: +1d6 precision (2d6 at BAB +12). **S1**. |
| Perfect Read | A | A Success lasts to the end of your next turn. On a Critical, a whispered card offers one fact to ask the GM. **S4** (duration). |
| Predictive Defence (R) | B | A defence offer for you or an ally within 10 feet, against a creature under your Sense Weakness: +2 dodge DB. On a miss, the attacker stays Flat-Footed against you to the end of your next turn. **S2** (the offer for an ally). |
| Rapid Assessment | A | Sense Weakness observation modifiers become +2 at 1 AP and +4 at 2 AP. **S4**. |
| Shared Weakness (1 AP) | A | As Direct the Kill, for one ally. **S4**. |

### 4d. Loremaster and Adventurer

| Feat | Grade | How |
|---|---|---|
| Annotated Memory | B | After a Success on Recall Knowledge or Research, a button records the subject. +2 circumstance on that subject until daily preparation (tick-box row with the subject's name). A 1-minute brief gives one ally the same, one-shot. |
| Applied Scholarship | B | After a Success on Recall Knowledge, a button gives you or an ally within 30 feet +1 (+2 on a Critical) on the next skill check using it, before the end of its next turn. One-shot tick-box. |
| Cross-Disciplinary Recall | C | A skill substitution for Recall Knowledge and Research among the Loremaster skills you have 4 ranks in, at +2 difficulty (`registerSkillSubstitution` with a modifier). The connection is the GM's. |
| Encyclopaedic Mastery | A | Advantage on 2-AP Recall Knowledge with the listed skills and Lore specialist skills; a Fumble there is a Failure (`registerDegreeUpgrades`). |
| Hidden Connections | D | A Critical card line: one extra question to the GM. |
| Living Library | A/B | Three more Lore specialist skills (chosen when taken). At daily preparation, one has Advantage on Recall Knowledge and Research. |
| Researcher's Method | A | Research time halved (minimum 10 minutes); a Fumble with a source is a Failure (degree upgrade with a tick). |
| Scholar's Rebuttal (Reaction) | B | When a creature or effect you have Recalled Knowledge about targets you or an ally within 30 feet: a Recall Knowledge check against its Level DC, +4/+2 circumstance to DB or to the save. **S2** (offered on an ally's defence and save). |
| Call of the Road | A/B | +2 circumstance to Sense Direction and Subsist. The extra hour of rest: see Q9. |
| Echoes of the Forgotten | C | A 10-minute action, once per site, with the results listed for the GM. The ward option is an effect (+1 to saves for 1 hour). Doing it twice in 24 hours prompts the Exhaustion check. |
| Legend Marked | C | A "Legend-Marked" effect. Once a day, an "Invoke your legend" button: heal half max HP and stand, or turn a failed social check into a Success (C8). The weekly contact is a note. |
| Story for Every Scar / Story for Every Battle | A | Perform or Diplomacy for Aid checks, and in place of AB for Aid Offensive and Aid Defensive (skill substitution on the core's Aid; to confirm the Aid key). |
| Treasure Nose | C | Culture for Evaluate (substitution). The daily "is it valuable?" is a button that whispers the question to the GM. |
| Trick of the Trade | A | Advantage on Aid to Deception or Thievery. |

### 4e. Language Master

| Feat | Grade | How |
|---|---|---|
| Battlefield Cant (1 AP) | A/B | Choose Advance (an immediate 5-foot Step), Strike True (+1 to the next attack) or Hold Fast (+1 DB against the next attack) for an ally; with Chorus Cant, every ally within 30 feet who can hear. |
| Chorus Cant | A | Widens Battlefield Cant. |
| Cipherwright | A/C | Create Forgery time halved; −2 to casual scrutiny (a row on the opposing check, ticked by the GM). The coded speech is a card. |
| Counter Cant (R) | C | Offered when a creature within 30 feet uses an Auditory or Linguistic ability: Linguistics against its DC. The negation or −2 / +2 is for the GM to apply (the card says which). |
| Delay Conflict | B | Offered when Initiative is rolled, before the encounter. A Linguistics check against a GM-set DC; the delay is the GM's. Prerequisite: Tongue of Parlay (F1, Q1). |
| Polyglot's Ear | C | A 1-minute Linguistics action with the results; the GM sets the DC. |
| Silent Signs | C | A card; the observers' checks are the GM's; +2 circumstance one-shot to the ally who follows. |

### 4f. Vexblade

| Feat | Grade | How |
|---|---|---|
| Baited Guard | A | A Critical Feint also makes the target Flat-Footed against one chosen ally's first Strike before your next turn. |
| Confusing Defence | A | When False Opening's Feint succeeds: −2 (−3 on a Critical) circumstance to the creature's attacks against you to the end of its next turn. |
| Decoy Line (1 AP) | B | Deception against the higher of Level DC and Sense Motive DC. The results suppress the target's movement-triggered reactions (Critical), the first such reaction (Success), or give +2 DB against them (Partial). **S5**. |
| Distant Feint | A | Feint at 30 feet, if it can see you; the Flat-Footed applies to thrown Strikes. **S6**. |
| False Retreat | A | Combat Glide's Step becomes 10 feet when it ends farther away. +2 circumstance on the next Hide if it ends in cover or concealment (tick). |
| Master of Misdirection | A | Once a round after a successful Feint: a 5-foot Step for 0 AP that provokes no reactions (after the attack resolves when through False Opening). **S5**. |
| Slip-Blade Riposte (R) | B | When a creature in reach misses you with a melee attack, while wielding a Light weapon: Strike it; on a hit, Step 5. **S2** (a miss reaction). |
| Unseen Angle | A | After Step of the Shadow hides you: +2 on the first Veiled Strike against that creature, and its movement reactions are suppressed. **S5**. |
| Vexing Throw | A | Thrown Strikes within the first range increment qualify for Veiled Strike; after 10 feet of movement, the 0 AP Feint reaches it. **S6**. |
| Vein-Reading Strike (R) | B | See Q10. |

### 4g. Dilettante

| Feat | Grade | How |
|---|---|---|
| Borrowed Knack | B | At daily preparation, one general feat whose prerequisites you meet, until the next preparation; it never counts as a prerequisite. **S7**. |
| Cantrip Collector | A/B | Two cantrips from two different traditions as Dilettante cantrips (Charisma). Swap one on level-up. |
| Eclectic Cadence | A | Records the last Dilettante spell's tradition. The next spell of a different tradition before the end of your next turn has its Casting DC −1. |
| Flexible Repertoire | B | At daily preparation, swap one Dilettante spell, within Eclectic Magic's limits (Block 4). |
| Practised Amateur | A | +2 class bonus on the Current Obsession skill. Class bonuses from different sources stack (Graham, 14 Dec). |
| Specialist Curiosity | B | One specialist spell (PP ≤ Caster Level, not High Magic) added to the repertoire, Casting DC +2. A second at BSB +9. Uses `registerSpecialistAccess`. |
| Sudden Obsession (1 AP, 1 Conviction) | A | A temporary Current Obsession for 10 minutes, suppressing one if at the maximum; the same skill only once per preparation. |
| Flick-Trap Improviser (3 AP) | B | See Q11. |

### 4h. Dream, seam, shadow, entity and the other new archetypes

| Feat | Grade | How |
|---|---|---|
| Borrowed Authority | B | A button for the Anchor (1 AP) grants you Dream Authority (Block 2a's flag), ended when the Anchor revokes, either leaves, or the Dreamscape collapses. |
| Dream Seal | B | Ward rows (+2 circumstance) on saves against intrusion for the Vigil's creature. Where no save exists, a Mental Focus check offer with the results. |
| Dream Shaper | A | Shape the Dream's scale modifiers −2 (minimum 0): Subtle +0, Practical +0, Major +3, Fundamental +8. Block 2a's table reads a declaration. |
| Dreamscape Cartographer | C | A 10-minute mapping action records the Dreamscape. +2 circumstance tick-box rows for the four listed uses. |
| Lead Through | A/B | Pass the Seam takes one adjacent willing creature (a number equal to the Class Bonus at Planes 10). |
| Long Shadow | A | Detached Shadow range 120 feet, movement twice the Speed (Q8). |
| Lucid Guide (1 AP) | A/B | The target makes Test the Dream at 0 AP with +2, even after a Fumble. Once per Dreamscape per target. |
| Lucid Instinct | A | On first entering a Dreamscape not Lucid: an immediate Test the Dream at +2, once per entry (Block 2a's entry hook). |
| Oneiric Resolve | A | +2 circumstance rows: Wake Yourself's Will save in a Binding Dreamscape, saves against Nightmare Backlash, saves against Waking Consequences with the Dream or Mental trait. |
| Read the Anchor | C | A 1-minute check against the Dreamscape DC; the answer is the GM's (Block 2a's Anchor flags can tell the GM). |
| Read the Seam | A/B | 1 AP on a sensed Boundary: its marked state, stability and passage read from Block 2b's Region marking, whispered. |
| Shared Passage | B | Dreamwalk takes one more touching, sleeping, willing creature (Projected Entry). It ends with yours. |
| Stand Between (R) | B | When the Vigil's creature takes Dream HP damage in the same Dreamscape: prevent up to twice your level, taken as mental damage to your Dream HP. **S2** (a damage reaction for another creature; `registerDamageReaction` may already allow it). |
| Stitch the Seam (1 minute) | B | Threshold Lore against the Boundary's DC: reinforce or loosen its state on Block 2b's Region for 1 hour, 10 minutes or 1 minute, as rolled. |
| Widened Vigil | A | Dream Vigil protects Class Bonus creatures (minimum 2), within 120 feet. |
| Shadow Hand | C | While projecting, the shadow may Interact with unattended objects of 1 Bulk or less (a note on the shadow token's card). |
| Walk the Shadow (2 AP) | A/B | Teleport to a space adjacent to the Detached Shadow, then end the projection (Q8). |
| Manifested Aspect (2 AP) | A/B | The manifestation chosen when taken, for 1 minute: Darkvision or Perfect Darkvision, a resistance, a 1d6 Magical natural attack (Block 6's natural-attack grant), or +10 land Speed. |
| Shared Reins | B | While Entity Control is active: a Will save at the start of your turn, with the results on the card (Q6). |
| Whispered Counsel (R) | A/B | After a Failure on Recall Knowledge, Perception or Sense Motive: +2 and recalculate (core C9's after-answer modifiers, without a reroll; see S8). |
| Deep Diagnosis | A | Sense Injury also gives severities; a 1-minute concentration gives values. |
| Draw Out Affliction (2 AP) | B | Spellcraft against the affliction's Level DC: it ends, moves to you at its stage, or gives +2 on the next save. Uses the core's affliction records. |
| Share the Burden (R) | B | When a willing creature within 30 feet takes damage after reductions: move up to your level of it to yourself, untransferable. **S2**. |
| Memory-Slip Touch (1 AP) | B | An unarmed touch if unwilling, then a Will save against your Spell DC; the results go on the card. Partial is a −2 row for the target, to the end of its next turn. |
| Mind Palace (1 minute) | D | An Investigation Lore check; questions to the GM. |
| Premonitory Instinct | A | Prescience innate (Focus); if already held, +1 to its Spellcraft check. |
| Psychometric Reading (1 minute) | D | A check; the impression is the GM's. |
| Fallback Identity (R) | C | A daily-preparation choice and a Focus reaction button; the card states what the creature learns. |
| Second Skin | A/B | Disguise for an established identity takes 1 minute; +2 circumstance tick-box to Deception to reproduce it. |
| Supporting Papers | C | A line on Establish Cover's card. |
| Feed the Tail | C | On Turn the Watch Success or Critical, a line: feed one false conclusion (the GM rules). |
| Rapid Appraisal | A | Check the Tail as 3 AP (current observers only); a Critical gives +2 circumstance to Initiative against the observer for 10 minutes. |
| Reverse Surveillance | B | After Check the Tail identifies an observer: +2 circumstance rows against it (Perception, Sense Motive, Stealth to follow it), and +2 on the first check at its destination. |
| Rooftop Runner | A | Climb Speed equal to land Speed; urban climbing surfaces are not difficult terrain (a note). |
| Silent Breach | A | Pick a Lock and Disable Device while Hidden cost 1 AP less (minimum 1). Ghost Entry's Success counts as its Critical for evidence. |
| Vanishing Ascent (R) | C | A reaction button: a 5-foot climb move. Whether you stay Hidden is the GM's (needs line of sight; the card says the rule). |
| Venom in the Shadow (1 AP) | B | Stores one injury poison dose in the Shadow Bond until used, re-stored, daily preparation, or expiry. Released on the next Shadow Attack hit (**S3**: delivery through a Strike's rider). |
| Threshold Readiness | A/B | After crossing an Open or Breached Boundary or entering a Dreamscape physically: +10 circumstance to Initiative for 1 minute, and +2 DB until your first turn if combat starts at once (Block 2b's crossing hook). |
| False Trail (10 minutes) | C | Grants Lay False Trail: the tracker's Track check against your Tracking DC, with results for the GM. Aid on Cover Tracks raises the DC +2 (+4 on a Critical). |

### 4i. Ranger

| Feat | Grade | How |
|---|---|---|
| Silent Hunt (printed Silent Pursuit) | A/B | Swift Pursuit while Hidden from the prey doesn't make you Observed (the card says so). Half Speed at 8th (not 13th) and full Speed at 13th: a declaration Swift Pursuit reads (**S9**). |
| Stalker's Ambush | A | With Stalker Hunter active: the first Strike each round against the prey while Hidden or Undetected gains Keen and +2 base damage. **S1**. |

## 5. Core seams (proposed for core 3.721.54)

- **S1 — Strike riders.** A module declares what a Strike gains before and after its roll, read by the attack workflow beside Sneak Attack and Death Mark:
  - Advantage, extra precision dice, base damage, DR ignored, and Keen.
  - A critical result modifier, and the Deadly trait on a Critical.
  - "Do not reveal the attacker."

  Each is asked with `{ attacker, target, weapon, sneakAttack, deathMark, hidden, flatFooted }`. This carries most of 4a, Exploit Opening and Stalker's Ambush. Today some of these exist only for named core features (`extraPrecisionDice` is an option, not a rider).
- **S2 — Reactions for others.** Three offers are not in the core today:
  - "A creature missed you with a melee attack" (Slip-Blade Riposte).
  - "A creature became Flat-Footed to you through another's action" (Exploit the Moment).
  - The defence and save offers for an ally within a range (Predictive Defence, Scholar's Rebuttal; Stand Between and Share the Burden if `registerDamageReaction` does not already reach another creature's damage).
- **S3 — Poison riders.** On a poison's exposure:
  - The starting stage (Marked for Poison).
  - Damage per die and a save penalty (Toxin Marked).
  - A poison delivered by a Strike rider, not by a coated weapon (Venom in the Shadow).
- **S4 — Sense Weakness.**
  - Its observation modifiers become declarations (Rapid Assessment).
  - Its Success duration can be raised (Perfect Read).
  - Its Flat-Footed can be shared with named allies (Shared Weakness, Direct the Kill).
  - A hook when it resolves (Chained Analysis, Countermeasure, Perfect Read's question).
- **S5 — Movement reactions suppressed.** An effect that stops a creature's reactions triggered by your movement: all of them (Decoy Line's Critical, Unseen Angle), or the first one only (Decoy Line's Success). Also a Step that "does not trigger reactions" (Master of Misdirection).
- **S6 — Feint at range.** Feint may target a creature within 30 feet that can see you, and its Flat-Footed then applies to thrown Strikes (Distant Feint, Vexing Throw).
- **S7 — A temporary feat** that is not counted as a prerequisite (Borrowed Knack).
- **S8 — "Add +2 and recalculate" after a check,** without a reroll (Whispered Counsel). C9 gave modifiers to a reroll; this is the same for a re-read. To confirm in the build whether C8/C9 already allow it.
- **S9 — Swift Pursuit's distances as a declaration** (Silent Hunt).

S1 and S4 are the largest. Every seam is opt-in, as before: nothing changes for a character without these feats.

## 6. Questions for Graham

- **Q1 — Tongue of Parlay.** Delay Conflict needs Tongue of Parley / Parlay, a general feat in Block 8. Recommended: build Tongue of Parlay with this block (it is short), so Delay Conflict can be taken. Also spell it one way: "Tongue of Parlay", as the feat's own heading.
- **Q2 — The two Ghost Entries.** Recommended: keep the general feat "Ghost Entry" and name the Eaveswalker's ability "Ghost Entry (Eaveswalker)". The core finds abilities by name, so two items called the same would be confused.
- **Q3 — Language Master replacing the core's.** Recommended:
  - While Dreams & Shadows is active, the core's Language Master is hidden from the pickers. Owned copies are left alone; the GM can swap them.
  - The D&S version uses the same name, so the core's LANGUAGE-MASTER class feats stay available to it.
  - This needs a small core seam, "a feat superseded by a module".
- **Q4 — Never Break Character's results (F3).** Confirm the reading in F3.
- **Q5 — Block size.** Recommended: one audit, built and released in three parts, each installed and live tested:
  - **7a:** the 17 archetypes and what they grant, Tongue of Parlay, and the dream, seam, shadow, falseface, counterwatcher, entity, lay-healer, eaveswalker and sleuth class feats.
  - **7b:** Assassin, Rogue, Knife Fighter, Mastermind and Ranger, with core seams S1–S4 and S9.
  - **7c:** Vexblade, Dilettante, Loremaster, Adventurer and Language Master, with S5–S8.
- **Q6 — Entity Control.**
  - **Recommended:** when the character would gain Dying without being killed outright, a free-action offer:
    - Dying is prevented, and you gain temporary HP equal to level × 5 (kept for 1 hour or until spent).
    - A 1-minute "Entity Control" effect gives Advantage on Will saves and adds the Class Bonus to DB and AB.
  - **Who controls the character:** nobody's permissions change. The card tells the table the entity is acting, and the player plays it as the GM directs. Shared Reins' Will save is offered at the start of each turn.
  - **Alternative:** the GM takes ownership for the minute. Not recommended: it changes permissions.
- **Q7 — Knife Fighter's "always considered armed".** Recommended: a note, not automated. Drawing a knife for 0 AP uses the core's draw cost.
- **Q8 — The Detached Shadow** (Shadow Projection, Long Shadow, Walk the Shadow, Shadow Hand).
  - **Recommended:** a token.
    - It is placed at your feet, owned by you, has vision but no HP, and isn't a combatant or a creature.
    - It moves up to your Speed when activated, then 1 AP (Concentrate) a turn.
    - It returns when farther than 60 feet (120 with Long Shadow) or when the minute ends.
  - **Switching perspective:** you control the token you look through.
  - "Connected surfaces" and "narrow gaps" are the GM's.
  - Walk the Shadow teleports you next to it and removes it.
- **Q9 — Call of the Road's extra rest.** Recommended: when the party rests with the character present, the core's rest gives one extra hour per three full hours. This needs a core seam on rest length (hours treated × 4/3).
  - **Alternative:** a line on the rest card. Simpler, but not automatic.
- **Q10 — Vein-Reading Strike.** The prediction must be secret.
  - **Recommended:** a reaction button on the creature's turn start: the player picks an action from a list, and it is whispered to the GM only. The GM gets a "prediction came true" button. Pressed, it applies the precision dice and the Disadvantage.
  - Asking at every creature's turn start would be too noisy, so the button sits in the combat tracker card for the character.
- **Q11 — Flick-Trap Improviser.** Recommended:
  - Each trap is a hidden core peril token, Trap DC from your Crafting or Thievery DC, in one of the three configurations: Tripwire (Reflex or Prone), Snap-Snare (Reflex or Immobilised) and Noise (a 60-foot clatter).
  - Search and Thievery work on it as on any peril.
  - At most Class Bonus traps: a new one beyond that disables the oldest.
- **Q12 — Echoes of the Forgotten's four results** ("GM's choice or random roll"). Recommended: a card that lists the four, with a "random" button for the GM. The ward option creates the +1 saves effect on the party for 1 hour.
- **Q13 — Delay Conflict and Counter Cant.** Recommended: Grade C, cards and checks with the GM ruling the effect, as written.
- **Q14 — Readings to confirm:**
  - "Precision damage dice +1 die" (Measured Stalker, Perfect Killing Angle) adds one die of the same size to that Strike's precision dice. With no precision dice, it adds 1d6.
  - Battlefield Cant's "Advance … Step 5 ft as a Free Action" is a 0 AP Step the ally takes at once, and doesn't use its reaction.
  - Marked for Poison caps the stage at the poison's highest stage.
  - Practised Amateur's +2 is a class bonus and stacks with other class bonuses (your 14 December ruling).
  - Specialist Curiosity's spell "counts towards the maximum from its tradition".

## 7. Graham's rulings — 15 December 2026

"Your recommendations for all but please rename the Eaveswalker Ghost Entry ability, Silent Ingress."

- **Q1:** Tongue of Parlay is built with this block, spelled "Tongue of Parlay".
- **Q2 (changed):** the Eaveswalker's ability is named **Silent Ingress**. The general feat keeps "Ghost Entry". Silent Breach's reference to "Ghost Entry" means Silent Ingress.
- **Q3:** the D&S Language Master supersedes the core's while the module is active. The core's version is hidden from the pickers, and owned copies are left alone (a small core seam).
- **Q4:** Never Break Character is read as F3.
- **Q5:** one audit, released in three parts: 7a, 7b and 7c, as in Q5.
- **Q6–Q13:** as recommended.
- **Q14:** the readings as listed.
- **F5:** Nightmare Warden's Progression Requirement is built as printed (Stealth +10 ranks).

## 8. Block 7b — Graham's rulings, 15 December 2026

Asked before 7b was built ("Okay, 7b please"), all four as recommended:

- **Sense Weakness is Flat-Footed against your attacks only**, as printed ("Per attacker"). His ruling of 24 September applied the plain condition, because the core then had no per-attacker Flat-Footed. Core 3.721.57 makes it an effect on the Mastermind naming the creature. Shared Weakness and Direct the Kill extend it to allies.
- **Hidden is kept as card lines.** The core never ends Hidden or Undetected when you attack; the GM does. Unseen Execution and Measured Stalker's "you remain Hidden" say so on their cards and change nothing.
- **One with the Kill:** on the target's Fumble ("a modified 100") and Blunder ("an UM 100") the injury reads the weapon table's single 100 row; the Blunder is said to be unmodified on the card.
- **Perfect Killing Angle:** a Strike already Deadly by any source (the weapon's, or the Death Mark's) becomes Deadly 2 (5–12 Minor, 13–21 Serious, 22+ Deadly).

Readings taken without asking, as the audit's Q14 and the rulings above imply:
- "Precision damage dice +1 die" adds 1d6, whether or not the Strike has other precision dice (Measured Stalker, Perfect Killing Angle).
- Marked for Poison raises the starting stage on the exposure save only, to the poison's highest stage at most.
- Blood Signature's "1d6 persistent bleed" is the core's Bleeding at the rolled value; its "+1 additional precision damage" is flat precision (a creature immune to precision takes none).
- Countermeasure's +2 to saves is a tick-box against that creature; its +2 to DB against one ability is the GM's to add, which the card says: the core's per-attack DB cannot tell a creature's attacks apart.
- Inside the Guard's first sentence changes nothing: the core gives a Grabbed attacker no penalty to a knife attack. Its +1 is a tick-box, since "a larger melee weapon" is the table's judgement.
- Ruthless Precision's Flourish trait is not counted (it is a choice on the injury card, not an action); Perfect Killing Angle's is.

### 0.9.1 — Graham's rulings after the 0.9.0 live test (15 December 2026)

- Silent Finish: the DC comes only from creatures that could see you. Conscious, not Blinded and in sight are ticked by the board; whoever answers confirms the list.
- Blood Signature: not offered on a creature the hit has already reduced to 0 HP.
- Goblin Defiance (Block 1) and Nightmare Hunter (Block 6): read the turn that ended, so a bonus gained on your own turn lasts until the end of your next turn.

## 9. Block 7c — built 15 December 2026 (0.10.0, core 3.721.58)

Graham: "lets do it", on the rulings of §7 ("Your recommendations for all").

### Core seams

- **S5** built: a creature can be denied reactions to one mover's movement, or lose the first; a move can trigger no reactions (Decoy Line, Unseen Angle, Master of Misdirection).
- **S7** built: a lent feat (Borrowed Knack) is not counted for prerequisites, feat gates or exclusive groups. Its pick is free by the core's existing "granted by" rule.
- **Q9** built: extra rest for the party (Call of the Road).
- **S6 not needed:** the core does not measure Feint's reach, and its Flat-Footed is the plain condition. Distant Feint is a note; Vexing Throw is the module's.
- **S8** was built for Whispered Counsel in 7a (3.721.54).
- Added for Venom in the Shadow: a poison dose taken and delivered later; and the Strike's announcement names its declared precision dice (Shadow Attack) and range band (Vexing Throw).

### Found while building

- **Venom in the Shadow and False Trail (with Lay False Trail) were in 7a's scope (§4h) and not built in 0.8.0.** They are built here.
- **Veiled Strike's 0 AP Feint was offered after any Strike, at any distance** (Block 3). Feint is made "within melee range of the target", and Vexing Throw exists to extend it to thrown Strikes, so it now needs melee reach, or Vexing Throw's thrown Strike within its first range increment.

### Readings — Graham confirmed all six (15 December 2026); R2: "this should read agile not light"

- **R1 — Baited Guard and Distant Feint are notes.** The core's Feint leaves its target Flat-Footed to every attacker (the plain condition) and does not measure its range, so neither needs anything applied.
- **R2 — "Light melee weapon"** (Slip-Blade Riposte) is read as a weapon with the Agile trait: the core has no Light category.
- **R3 — Decoy Line's Partial** (+2 DB "against reactions triggered by your movement") is a row against that creature: the core's DB cannot tell its reactions from its other attacks.
- **R4 — Flick-Trap's trigger** is the GM's Trigger button on the peril (the core's perils do not trigger on movement); its save and condition are then rolled and applied.
- **R5 — Story for Every Scar** is a note: the core's Aid Another already lets the helper choose the skill.
- **R6 — Encyclopaedic Mastery's Advantage** is a tick-box (the core does not know how many AP a Recall Knowledge cost); its Fumble-to-Failure is automatic for Recall Knowledge.
