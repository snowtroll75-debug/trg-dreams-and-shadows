# Dreams & Shadows — Development Log

Module id `trg-dreams-and-shadows`. Source: *TRG Prime: Dreams & Shadows* V1.4 (docx, supplied 11 December 2026).

## Session 1 — 11 December 2026: discovery, inventory, preliminary audit

### State found

| Check | Result |
|---|---|
| Core repository | `snowtroll75-debug/trpg-prime`, branch `main`, commit dcb3b333, version **3.721.41**, Foundry compatibility minimum 14 / verified 14.367. Fresh clone, in step with `origin/main`. Many feature and fix branches open on the remote; none touches Dreams & Shadows. |
| `AGENTS.md` | None in the core |
| Existing Dreams & Shadows work | **None.** No `trg-dreams-and-shadows` repository among the nine on the account; no D&S code in the core; the only mention is 3.704.0's release notes ("not run"). Graham's local install was not checked (no folder connected). |
| Sister modules read | Echoes of Steel 0.21.0 (8d00b24), Eldritch Arts 0.18.3 (zip in its `incoming/`), Pillars of Faith, Inner Tempest, Codex, Fiends & Fables (GitHub `main`) |

Nothing was written to any repository. One slip: opening the core's packs read-write with `classic-level` compacted my local clone's LevelDB files. I restored them with `git checkout -- packs && git clean -fd packs`, so the clone is clean again, and I read from copies in `/tmp` from then on. Nothing was pushed.

### The book

Nine chapters and an Appendix, about 97,000 words.

| Content | Count |
|---|---|
| Races / heritages / racial abilities | 4 / 20 / 16 |
| Backgrounds | 9 |
| Classes (Dilettante, Explorer, Mindweaver, Nightblade, Vexblade) | 5, with 20 class abilities; 5 Psychic Awakenings with 8 abilities |
| Skill actions | 9 |
| Feats | 221: 72 racial, 17 archetype, 106 class, 26 general; plus 15 feat-granted actions |
| Weapons / armour / gear / poisons | 11 / 3 / 20 / 50 |
| Grimoire spells / specialist spells | 72 / 25 |
| Runes / specific items / wondrous items / consumables | 18 / 9 / 20 / 11 |
| Chapter 7 subsystem rules | 37 rows (Dreamscapes, Shadescape, False Perception, Psychic Disturbances) |

That's 610 rows in `DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md`, built from the book's own index and cross-checked against the text. The Grimoire's 72 spells match the Quick Reference exactly.

### What was read in full

Chapters 1–4 and Chapter 7's Dreamscape rules; the class tables; the Appendix's Undying table and Grimoire Quick Reference; the Chapter 6 tables. Feats, spells and items had scripted checks only. Each will be read in full in its block's audit before it's built, as was done for Echoes of Steel.

### Findings

See `DREAMS_AND_SHADOWS_RULES_AUDIT.md`: 2 Critical (both the Dilettante's spellcasting), 4 Major, 8 Minor. Several apparent findings were my parser's errors, caught on rereading and not reported: Forgot I Had This, Void Sense, Unblinking Observer and Learned by Observation seemed to carry other feats' prerequisites.

### Next

Graham's rulings on `DREAMS_AND_SHADOWS_UNRESOLVED.md` U1–U8, then Block 1 (Chapter 2, the Dream trait, Chapter 4's actions).

## Session 1, continued — 11 December 2026: rulings and an extraction error

- **Error found and fixed.** While building the compact text copy, I removed every line that began with an image tag. That also deleted 38 paragraphs that begin with an inline picture, some of them rules: the Dilettante's Charisma line, Threshold Lore, the Vexblade's Skill Points, Cat's Claws, the Corveth Secrets text, extra Zhulgrik, Naruun and Jury-Rig text, and Shadow Initiate's prerequisites.
  - Graham caught the Dilettante case.
  - The copy is rebuilt with only the tags stripped. The matrix and spell inventory are regenerated, and the scripted checks rerun.
  - Audit findings A1, A8, A9, A10 and A12 are withdrawn.
  - Block audits read from the corrected copy.
- **Rulings recorded:** U1–U5 (see `DREAMS_AND_SHADOWS_UNRESOLVED.md`). Shadow Initiate is renamed Shadow Ethereal and Silent Pursuit is renamed Silent Hunt in the matrix.

## Session 1, continued — 11 December 2026: Block 1 built (0.1.0)

- **Rulings:** Q1–Q5 (see `docs/blocks/BLOCK1_AUDIT.md`); Undying keeps two bonus skills; the Wilder's random spells come only from the Core Rulebook; Agonising Anguish and Explode Head have no warps; Dreamscapes green-lit.
- **Core:** branch `fix/fall-halving-declaration` from `main` dcb3b33, version 3.721.42 (R-0101 fall halving; R-0102 the Aid received boost). Q4's racial HP register proved unnecessary: `registerPPGrant` with `stat: "hp"` already serves heritages.
- **Module 0.1.0:** 59 documents in 7 packs, 11 skill actions, 2 check reactions with their steps, the Goblin Defiance offer, the Jury-Rig timer. Build tooling copied from Echoes of Steel 0.21.0, with the land-speed key corrected.
- **Harness:** `tools/verify-block1.mjs`, 736 checks, all green. Three deliberate breaks (a heritage's value, a line of book text, a rule's number) were each caught.
- **Not yet done:** the live test in the Test world (needs Graham's go-ahead to install). Nothing is pushed.

## Session 1, continued — 11 December 2026: installed and live-tested (0.1.1)

- **Installed** with Graham's go-ahead: core 3.721.42 over 3.721.40 (the installed files matched 3.721.40 exactly), Dreams & Shadows 0.1.0 (new folder), Echoes of Steel 0.21.1. Dreams & Shadows enabled in the Test world.
- **Live test**, GM and player: see `DREAMS_AND_SHADOWS_TEST_REPORT.md`. Three defects found and corrected in 0.1.1 (reaction steps' arguments; Naruun's source and key; the resolved degree), two cosmetic lines; verify-block1 at 743 checks.
- **Core:** the Aid card now names each recipient's own bonus (3.721.42, unpublished). Four harness files written for the code before 3.721.42 re-anchored. Two core findings left for Graham (`DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md` F1, F2).
- **World restored** to its starting counts; Dreams & Shadows left enabled. Nothing pushed.

## Block 3 — 12 December 2026: the Explorer and the Vexblade (0.4.0, built)

- **Rulings:** Q1–Q5 (`docs/blocks/BLOCK3_AUDIT.md` §7).
- **Core:** branch `fix/danger-sense-seams` from `main` (3.721.47), version 3.721.48, R-0109: `surpriseRoundBonusAP` and the `nonattack` restricted AP kind (D5), `registerItemReleasePath` (E2), `flatFootedAfterStride`, the flat precision damage rider and `targetFlatFooted` on the Strike hook (E3). Not merged or published.
- **Module 0.4.0:** two classes in the new `ds-classes` pack; nine class abilities in `ds-abilities`. Four abilities are declarations the core reads; the rest are offers in `module/block3-workflow.mjs`.
- **Not printed, not invented:** ability levels (all granted at 1st) and class wealth (none set). Both are for Graham to rule.
- **Harness:** `tools/verify-block3.mjs` (124 checks), `tools/mutate-block3.mjs` (67 of 67 caught). verify-block1 now 770 checks.
- **Installed and live tested, 14 December 2026** (Graham: "Yes, please install and then live test"). Nine defects were found and fixed during the test, three of them in the core (D14, D15, Body's prompt); see the test report. The world was restored exactly. Nothing is pushed; core 3.721.50 is not merged.

## Block 3, continued — 13 December 2026: installed and live-tested

- **Graham:** every ability at 1st level is right; class wealth he will add to the sourcebook (open note).
- **Installed** with his go-ahead: core 3.721.48 and Dreams & Shadows 0.4.0; the three open compendiums copied with the world closed, which also delivered the five Block 1 item notes.
- **Live test:** all nine abilities and both classes (`DREAMS_AND_SHADOWS_TEST_REPORT.md`). One core defect fixed (a Strike spent Danger Sense's point). World restored exactly.
- **Not yet done:** merging and publishing core 3.721.48 (needs Graham's go-ahead). Nothing is pushed.


## Block 4 — 13 December 2026: the Nightblade and the Dilettante (Chapter 3)

- **Rulings:** "Your recommendation on all", Q1–Q8 (`docs/blocks/BLOCK4_AUDIT.md` §7).
- **Core:** branch `fix/eclectic-shadow-seams` from `main` (3.721.48), version 3.721.49, R-0110: Eclectic Magic's limits and per-spell tradition (D3), "All" class skills, the Class Bonus adjustment and `untrainedActions: "*"` (D4), declared precision dice (E4), and the Mind component (D6).
- **Correction to the audit:** it said the core never gates a verbal component. It does, twice: a critical injury's "cannot use verbal components" and casting while holding your breath underwater. D6 lets Silent Caster pass both; the Casting Conditions option (Q7) is the module's.
- **Module 0.5.0:** two classes added to `ds-classes`; seven class abilities in `ds-abilities`. Five abilities are declarations the core reads; Silent Caster's option, Current Obsession and the General bonus feats are in `module/block4-workflow.mjs`.
- **Not printed, not invented:** ability levels (all at 1st) and class wealth (none set).
- **Harness:** `tools/verify-block4.mjs` (86 checks), `tools/mutate-block4.mjs` (43 of 43 caught). verify-block3 re-scoped to its own two classes; verify-block1 now 793.
- **Installed and live tested, 14 December 2026** (Graham: "Yes, please install and then live test"). Nine defects were found and fixed during the test, three of them in the core (D14, D15, Body's prompt); see the test report. The world was restored exactly. Nothing is pushed; core 3.721.50 is not merged.

## Block 4, continued — 13 December 2026: installed and live-tested

- **Graham:** a Strike at 0 AP stays as it is ("a number of abilities allow a 0 AP strike"); install and test.
- **Installed:** core 3.721.49 and Dreams & Shadows 0.5.0, the two changed compendiums copied with the world closed, then a Foundry restart.
- **Live test:** every Block 4 ability (`DREAMS_AND_SHADOWS_TEST_REPORT.md`). Four defects fixed: Current Obsession's choice (`codexInherit: false`), class-skill lists (Block 3 too), Chapter 4's Trained gate (Block 1), the core's class-skill tooltip. One missing Shadow Attack die seen once and not reproduced. World restored exactly.
- **Not yet done:** copying the corrected *Classes* and *Abilities* compendiums (world closed); merging and publishing core 3.721.49 (needs Graham's go-ahead). Nothing is pushed.

## Block 5 — 13 December 2026: the Mindweaver, its Awakenings and the specialist spells (Chapters 3 and 8)

- **Rulings:** "As recommended", Q1–Q12 (`docs/blocks/BLOCK5_AUDIT.md` §8), and the Starting Wealth appendix (`docs/supplied/starting-wealth-2026-12-13.md`). Block 1's background builder had defaulted every background to wealth 1; the three that differ are corrected.
- **Core:** branch `fix/mindweaver-seams` from `main` (3.721.49), version 3.721.50, R-0111: D7, D9, D10, D11, D12, D13, E5. Not merged or published.
- **Module 0.6.0:** the Mindweaver in `ds-classes`; sixteen abilities in `ds-abilities`; a new `ds-spells` pack (26 spells). `module/block5.mjs` (pure) and `module/block5-workflow.mjs`; `module/block5-text.mjs` generated from the book.
- **Corrections to the audit** (§9): Inner Voice is a Sensitive spell; four Nightblade spells are PP 1, not five; D12 and D13 added; five spells built lower than graded, as cards.
- **Harness:** `tools/verify-block5.mjs` (109 checks), `tools/mutate-block5.mjs` (72 of 72 caught). verify-block1 and verify-block4 re-scoped for the new class, pack and registrations.
- **Installed and live tested, 14 December 2026** (Graham: "Yes, please install and then live test"). Nine defects were found and fixed during the test, three of them in the core (D14, D15, Body's prompt); see the test report. The world was restored exactly. Nothing is pushed; core 3.721.50 is not merged.

## Block 6 — 14 December 2026: the racial feats (Chapter 5)

- **Rulings:** "Go with your recommendations for all" — Q1–Q6, seams C1–C9 and the readings (`docs/blocks/BLOCK6_AUDIT.md` §7).
- **Core:** branch `fix/ds-block6-seams` from `main` (3.721.52), version 3.721.53, R-0114: C1–C9. Not merged or published.
- **Module 0.7.0:** 72 racial feats in `ds-feats` (Shattered Mind as rewritten, A5); Bite (Goblin) and Talons (Corveth) in `ds-companions`. `module/block6.mjs` (pure), `module/block6-workflow.mjs`, `module/block6-data.mjs`; Block 1's Jury-Rig, Goblin Defiance, Lucid Awakening, Establish Cover and Find the Seam read the feats that change them.
- **Harness:** `tools/verify-block6.mjs` (72 checks), `tools/mutate-block6.mjs` (41 of 41 caught). verify-block1 (A4, D17) and verify-block5 (W10, M1) re-scoped; the mutants' core requirement re-anchored.
- **Installed and live tested, 15 December 2026** (Graham: "Okay please install, once done tell me and I will load foundry"). Seven defects found and fixed during the test, two in the core (flat precision; tokens that are not creatures); see the test report. The world was restored exactly. Nothing is pushed; core 3.721.54 is not merged.


## Block 7a — 15 December 2026: the archetypes and their class feats (Chapter 5)

- **Rulings:** "Your recommendations for all but please rename the Eaveswalker Ghost Entry ability, Silent Ingress" (`docs/blocks/BLOCK7_AUDIT.md` §7). Block 7 is split: 7a here; 7b (Assassin, Rogue, Knife Fighter, Mastermind, Ranger feats) and 7c (Vexblade, Dilettante, Loremaster, Adventurer, Language Master feats) to follow.
- **Core:** branch `fix/ds-block7a-seams` from `main` (3.721.53), version 3.721.54, R-0115: superseded core feats hidden from the pickers (Language Master); an unconscious offer may hold a creature at 0 HP (Entity Control). Battery 470 of 470. Not merged or published.
- **Module 0.8.0:** 17 archetypes, Tongue of Parlay and 37 class feats in `ds-feats`; 14 granted abilities in `ds-abilities`. `module/block7a.mjs` (pure), `module/block7a-workflow.mjs`, `module/block7a-text.mjs` generated from the book; the Dreamscape, Block 1 (Establish Cover) and Block 3 (Expedition Expertise) read the feats that change them.
- **Harness:** `tools/verify-block7a.mjs` (70 checks), `tools/mutate-block7a.mjs` (52 of 52 caught). verify-block1 (A4, A7), verify-block2a (F22b, G5), verify-block5 (M1) and verify-block6 (W11, M1) re-scoped; the mutants' core requirement re-anchored.
- **Installed and live tested, 15 December 2026** (Graham: "Okay please install, once done tell me and I will load foundry"). Seven defects found and fixed during the test, two in the core (flat precision; tokens that are not creatures); see the test report. The world was restored exactly. Nothing is pushed; core 3.721.54 is not merged.
