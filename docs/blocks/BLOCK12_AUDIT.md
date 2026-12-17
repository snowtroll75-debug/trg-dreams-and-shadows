# Block 12 — Regression, packaging and the 1.0.0 candidate (audit)

Branch `block12`, from main 97a2b2f (0.15.0). Core 3.721.64. Audit only: nothing built yet.

## 1. Regression

| Suite | Result |
|---|---|
| D&S, all 32 verify/mutate suites against core 3.721.64 | all green |
| Core battery | 480 pass |
| Core regression (PoF, IT, EA) | PoF 12/12, IT 24/24, EA 63/63 |
| Echoes of Steel verifies | Block 1 (3861), 8b, 9, 10a, 10b, 11a, 11b, 12b, 13, firearm defaults, pack folders: pass |
| Echoes of Steel verify-block12a | **4.5 fails: harness drift** (see 1a) |
| Echoes of Steel verify-block2–8, 7b, druid-shifting | cannot run here: the EoS book source (`eos_clean.md`) is not in this workspace |
| Fiends & Fables verifies | pass, except the two historical EL records (0.47.0, 0.47.1), which later EL passes replaced |
| Codex | no tests or packs to run |

**1a. EoS 12a harness drift.** Check 4.5 reads core's `criticalSeverity` signature with a regex written before core 3.721.57 added a `deadlyShift = 0` parameter. EoS behaviour is unchanged; the regex needs re-scoping in the EoS repo (needs approval).

**1b. Fiends & Fables clone.** The local clone is 0.49.7; the Test world runs 0.50.1. The F&F results above are against the clone.

## 2. Live co-existence (Test world, read-only)

All modules active together: F&F 0.50.1, Alchemist Maps 1.0.1, D&S 0.15.0, EoS 0.21.3, EA 0.19.0, IT 1.1.3, PoF 0.13.5, Codex 0.3.8.

- Fresh load: no errors from any module (only stale socket errors from an earlier page load). Core reports 584 feat automations from six companions.
- `registrationProblems()`: empty.
- Registry keys registered by more than one module: only the shared `registerFeatAccess` keys (race/class/archetype), which are additive by design.

## 3. Name collisions across modules (4950 documents)

| Name | Where | Verdict |
|---|---|---|
| Language Master (feat) | core, D&S | intended: D&S replaces the core's (earlier ruling) |
| Specialist Spells (ability) | EoS Warmage, D&S Nightblade | fine: the D&S variant carries `sourceClass: "Nightblade"`, so each class gets its own |
| **Mobile Strike (ability)** | EoS Carnivaleur (2 AP action), D&S Explorer (passive) | **bug, confirmed live** (3a) |
| Malicious Shadow (spell) | EA hex, D&S pointer (same _id) | intended pointer (Q11); notes in 3b |

**3a. Mobile Strike.** EoS registers a "mobile strike" automation with no class. D&S's Explorer Mobile Strike (`sourceClass: "Explorer"`) registers none, so the core falls back to EoS's: an Explorer's sheet offers "Mobile Strike (2 AP): a move that provokes nothing, then a melee Strike…", which is the Carnivaleur's action, not the Explorer's passive (flat-footed after a Stride, already automated by D&S). Fix (D&S only, no core change): register an Explorer variant of "mobile strike" whose hint says it applies automatically and which offers no Use.

**3b. Malicious Shadow.** Both entries show in the compendium sidebar, which is expected. The pointer is a Nightblade specialist spell, so other casters' pickers hide it; once on an actor it is swapped for EA's spell without the Hex trait. The pointer's own level reads 0 (it defers to EA's level); it is only ever seen in the compendium. No change proposed.

## 4. Packaging (the published 0.15.0 zip)

- 169 files: module.json, README, CHANGELOG, `module/` (36 files, the same as the repo), `scripts/`, 18 packs.
- Every relative import in `module/` and `scripts/` resolves inside the zip.
- Every pack opens with classic-level and holds exactly the `_id`s in `packs-source/` (18/18).
- Manifest: id, version, `manifest` (raw main) and `download` (the release asset) are right; Foundry 14 / verified 14.367; core minimum 3.721.64; no dependency on any other module.

## 5. Open for 1.0.0

- Version: 1.0.0, or a 1.0.0 release candidate first. (rc.1 published 17 December; **1.0.0** the same day, Graham: "1.0.0", once the Roosthook text was supplied.)
- Content gap still open in the book: the Roosthook's description (Block 10, Q3: statistics only for now). (Explorer and Vexblade class wealth was supplied on 13 December and is registered.)
- The two fixes above (Mobile Strike in D&S; EoS 12a regex in EoS).

## 6. Graham's rulings — 17 December 2026

- **Mobile Strike:** "Fix it in D&S". D&S registers an Explorer variant of "mobile strike" (`sourceClass: "Explorer"`) whose Use spends nothing and says it applies automatically.
- **EoS 12a test:** "Yes, test-only fix". Re-scope check 4.5's regex in the EoS repo (EoS 0.21.4; behaviour unchanged).
- **Version:** "1.0.0-rc.1 first".

## 7. Found while building

- The core's sheet reads a feat automation by name only (`hasFeatAutomation(name)`, `featAutomationHint(name)`), so the Explorer's Mobile Strike still shows a Use button, and both classes see the two hints joined ("Carnivaleur hint / Explorer hint"). Pressing Use is now right for each class. Hiding the button and showing only the owner's hint needs the sheet to read the item's variant. **Graham, 17 December 2026: "Yes make the sheet change"**: core 3.721.65 (R-0127) lets a variant declare `passive: true`, and the sheet reads the item's own variant. The Explorer's entry is passive; D&S needs 3.721.65.
