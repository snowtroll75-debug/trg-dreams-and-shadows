# Dreams & Shadows — Proposed Module Architecture and Block Plan

Module id `trg-dreams-and-shadows`. It's built the same way as Echoes of Steel (0.21.0), Eldritch Arts and Inner Tempest: an independent companion module that extends TRG Prime only through the core's companion-module API (`game.trgPrime.modules`, `TRG_CORE_API_REFERENCE.md`). It also uses a small set of core seams (`DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md`), each approved and released separately.

The module has no combat, casting, damage, advancement or resource engine of its own, and no alternative character sheet.

## 1. How the content reaches the system

**Compendium federation.** Each pack declares `flags["trg-prime"].extends`, so every chooser, grant and picker reads it as part of the core pack. A pack is only added when its block is built, so no empty packs ship.

| Pack | Extends | Holds (from the inventory) |
|---|---|---|
| `ds-races` | races | Corveth, Felinaris, Goblin, Somnari |
| `ds-heritages` | heritages | 20 heritages |
| `ds-backgrounds` | backgrounds | 9 |
| `ds-abilities` | abilities | racial abilities (16), class abilities, the five Psychic Awakenings and their abilities, feat-granted actions (15) |
| `ds-classes` | classes | Dilettante, Explorer, Mindweaver, Nightblade, Vexblade |
| `ds-feats` | feats | 221: 72 racial, 17 archetype, 106 class, 26 general |
| `ds-spells` | spells | 72 Grimoire spells and 25 specialist spells (Malicious Shadow points to Eldritch Arts; see the audit's A4) |
| `ds-weapons` | weapons | 11 |
| `ds-armour` | armour | 3 (with the new Discreet trait) |
| `ds-gear` | gear | 20 |
| `ds-alchemical` | alchemical | 50 poisons |
| `ds-runes` | runes | 18 armour, shield and weapon runes (made inscribable through `registerRunes`) |
| `ds-specific-items` | specific-items | 9 |
| `ds-wondrous` | wondrous | 20 |
| `ds-consumables` | consumables | 11 |
| `ds-rules` (JournalEntry) | — | Chapter 7 reference: Dreamscape, Shadescape Boundary and Psychic Disturbance profiles; the sample Dreamscape and disturbances |

**Other wiring:**
- **Sourcebook name.** `registerSourcebook("Dreams & Shadows")`, so the pickers' Sourcebook menu lists it.
- **Fixed ids.** Each document's id comes from `sha256(pack + name)`, so a rebuild never changes an id that a world already holds. This uses the `builders.mjs` / `build-packs.mjs` / `packs-source/` pipeline shared with Echoes of Steel.
- **Book text is cut, never retyped.** The book is converted once (`tools/inventory/ds.md`). Each block's verify harness checks every description against the book, verbatim and complete.
- **Registrations:**
  - languages: Corven, Mesnic, Wargle, Somnic;
  - the Dream trait (`registerTraits`) and the Discreet armour trait;
  - racial PP for Somnari +1 and Morasha +1;
  - the nine Chapter 4 skill actions (`registerSkillActions`);
  - feat automations (`registerFeatAutomation` / `registerPassiveAutomation`);
  - degree upgrades for Expedition Expertise (`registerDegreeUpgrades`);
  - specialist access (`registerSpecialistAccess`);
  - the Psychic Surge in place of Resonance (`registerResonanceModifier`);
  - item automations, reactions (`registerCheckReaction`, `registerDamageReaction`, `registerReactionStep`), and the rest as each block needs them.

## 2. The Chapter 7 subsystem: Dreamscapes

This is the one genuinely new engine in the book. Everything else is content on existing machinery. Here's what I propose; the details are fixed in Block 2's audit.

**A Dreamscape is a Foundry Scene flagged as one.** The scene holds the Dreamscape Profile:
- Level and DC;
- Stability (Fluid −2, Stable +0, Rigid +2, Locked +5);
- Type;
- Anchor(s), Dream Laws, Exits;
- the Binding and Nightmare properties;
- Waking Consequences;
- who holds Dream Authority.

The GM edits the profile on a Dreamscape tab of the scene's config. A JournalEntry profile can be dropped on the scene to fill it in.

**Entering.** A GM-authorised "Enter Dreamscape" action asks for the entry type:

| Entry type | What happens |
|---|---|
| **Mental** or **Projected** | Places a **dream-form token** of the same actor on the Dreamscape scene. The actor gets a `dreamForm` state: Dream HP = current HP, maximum = normal maximum, temporary HP duplicated, the token, the entry type and the time of entry. |
| **Physical** | Moves the creature's own token. It uses normal HP and the normal death rules. |

**Same actor.** The dream form stays the same actor, so PP, Conviction, Focus and spell uses stay shared, as Chapter 7 requires. Only HP is split.

**Damage routing.** Damage to the dream-form token goes to Dream HP, and healing there restores Dream HP. Damage to the body's token goes to physical HP. Shares (`registerDamageShare`) can't tell which token was hit today, so this needs core seam **D1**.

**Leaving and defeat:**
- **0 Dream HP:** Dream Defeat. The creature is expelled with no Dying condition.
- **Nightmare property:** Nightmare Backlash is rolled automatically (a Will save against the Dreamscape DC). Its five-rung ladder of mental damage, Frightened and Fatigued is laid through the core helpers.
- **On leaving:** injuries, conditions and bleeding created purely in the dream are removed. Dream HP ceases.
- **Body reduced to 0 HP:** the connection ends.
- **Body damaged during a Projected Entry:** the Will save to maintain the projection is rolled.

**The actions:**
- Test the Dream, Shape the Dream (with the Subtle/Practical/Major/Fundamental table and the Authority gate), Resist Shaping (a reaction raising the DC), Discern Dream Law, Wake Yourself (a Binding save), Follow the Dream.
- These are skill actions on the sheet, shown only while the actor is in a Dreamscape.
- Lucidity and Dream Authority are actor states read by those actions.
- Somnari Dream Awareness makes a Somnari Lucid automatically on entry.

**Shared Dream (Somnari).** This is the restricted case. It creates a Shared Dreamscape with Mental Entry, everyone Lucid, no Authority and no dream combat, as the race text requires.

**What stays at the GM's discretion (graded D).** What a Shape the Dream change looks like; Dream Laws themselves; Waking Consequences other than the printed ones; Shadescape travel and distance. Shadescape Boundaries (Latent/Thin/Open/Breached), Psychic Disturbances and False Perception get GM profile tools and their printed checks (Find the Seam, Rising Hostility and so on), with the narrative left to the GM.

## 3. Block plan

Same rhythm as Echoes of Steel. Each block goes: audit of its chapter → your rulings → build → verify harness → install and live test as GM and as PC Tester in the Test world → close.

| Block | Content | Notes |
|---|---|---|
| 1 | Ch 2: four races, 20 heritages, 16 racial abilities, 9 backgrounds, 9 background feats (from Ch 5's general feats); Ch 1's Dream trait; Ch 4's nine skill actions | Mostly existing machinery. Languages registered. |
| 2a | Ch 7 Dreamscapes: profile, entry, dream forms, Dream HP, Lucidity and Authority, the six actions, Dream Defeat, Nightmare Backlash, Waking, Collapse; Somnari Shared Dream and Lucid Awakening | Needs core seams D1 and D2 |
| 2b | Ch 7: Shadescape Boundaries, Psychic Disturbances, False Perception, the profile journals and sample content | Mostly GM tools |
| 3 | Explorer and Vexblade (non-casters) | Danger Sense needs seam D5 |
| 4 | Nightblade and Dilettante (semi-casters); Silent Caster's Mind component | Seams D3, D4 and D6; audit A1 and A2 must be ruled first |
| 5 | Mindweaver; five Psychic Awakenings; Psychic Surge table; 25 specialist spells | Seam D7 (Undying table) |
| 6 | 72 racial feats | Feats for other books' races appear only when that module is active |
| 7a / 7b | 106 class feats, split by class | |
| 8 | 17 archetype feats, the remaining 17 general feats, 15 feat-granted actions | Language Master / Shadow Initiate (audit A3) |
| 9a / 9b | 72 Grimoire spells, then their full Warping and Metamagic test matrix | |
| 10 | Ch 6: weapons, armour (Discreet), gear, 50 poisons | |
| 11 | Ch 9: 18 runes, 9 specific items, 20 wondrous items, 11 consumables | |
| 12 | Regression against core, Eldritch Arts, Pillars of Faith, Echoes of Steel, Inner Tempest, the Codex and Fiends & Fables; LevelDB and packaging; version 1.0.0 candidate | |
