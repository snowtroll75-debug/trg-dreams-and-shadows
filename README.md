# TRG Prime: Dreams & Shadows

A companion Foundry VTT V14 module for the TRG Prime system (`trg-prime`). It implements the *Dreams & Shadows* sourcebook:
- four races: Corveth, Felinaris, Goblin, Somnari;
- five classes: Dilettante, Explorer, Mindweaver, Nightblade, Vexblade;
- new skill actions, feats, gear, poisons and the Grimoire;
- magic items;
- the Chapter 7 Dreamscape, Shadescape and psychic-disturbance rules.

## Status

**0.1.0, Block 1 of 12.** Chapter 2 (races, heritages, racial abilities, backgrounds), the nine background feats, the Dream trait and Chapter 4's skill actions. Built and harness-checked (`npm run verify`); not yet live-tested. Every item's automation grade is in `docs/releases/0.1.0.md`.

Requires **TRG Prime 3.721.42** or later, Foundry VTT V14.

- `DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md`: the full inventory (610 rows), with status
- `DREAMS_AND_SHADOWS_RULES_AUDIT.md`: the book-wide audit; `docs/blocks/`: each block's audit and rulings
- `DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md`, `DREAMS_AND_SHADOWS_UNRESOLVED.md`, `DREAMS_AND_SHADOWS_DEVELOPMENT_LOG.md`
- `docs/ARCHITECTURE.md`: the module design and block plan

## Installation

Install TRG Prime 3.721.42 or later first. Unzip `trg-dreams-and-shadows-<version>.zip` into Foundry's `Data/modules/` folder (it extracts to `trg-dreams-and-shadows/`), restart, and enable *TRG Prime: Dreams & Shadows* in the world's module settings. The content appears in the system's own pickers under the Sourcebook menu's "Dreams & Shadows".

## Building

`npm install`, then `npm run build:packs` (packs-source and LevelDB from `tools/content/`), `npm run verify`, and `npm run build` (the zip, read back).
