# Dreams & Shadows — Test Report

## Live test 1: Block 1, 11 December 2026

| | |
|---|---|
| Module | 0.1.0 installed, then corrected live to **0.1.1** |
| Core | 3.721.42 (installed over 3.721.40; its Aid card corrected during the test, still 3.721.42 and unpublished) |
| Also loaded | Echoes of Steel 0.21.1, Pillars of Faith 0.13.3, Eldritch Arts, Inner Tempest, Fiends & Fables |
| World | Graham's Test world, `localhost:30000`; GM "Testing Dude"; player "PC Tester" on `127.0.0.1:30000` in a second tab |
| Method | The core's own workflows called from the browser console: the sheet's drop, Apply Grants, `applyDamageAndCheckDying`, `rollFalling`, `rollSaveFor`, `rollAidAnother`, `resolveAction`. The cards' own buttons were clicked (conviction, Set DC, dialogs). Dice fixed through `CONFIG.Dice.randomUniform` where a result had to be forced |
| Restored afterwards | 19 actors, 3,243 chat messages, world time 122, paused, ZZ SW Sweep with 11 tokens, no combat. Dreams & Shadows left enabled in the world |

### Passed

**Building characters (GM)**

| What | Seen |
|---|---|
| Goblin + Gharvok | Small, Speed 20, racial line as the book's after the size step; Darkvision, Nimble Escape and Goblin Lore from the race; Goblin Defiance (1 use) from Gharvok |
| Corveth + Fruga | Str −1 Dex +1 Int +1 Cha +1, Speed 25; Keen Eyes, Mimicry, Winged Descent |
| Felinaris + Korth | Str +1 Dex +1 Wis +1 Cha −1, Speed 30; HP 32 against an otherwise identical Felinaris's 30 (Korth's +2 a level) |
| Felinaris + Idyiva | Speed 35 (+5 on the speed pool's base); Cha 0 |
| Somnari + Naruun, Somnari + Aelun | Int +1 Wis +1 Cha +1 Con −1, Speed 25; maximum PP +1 (Somnari); Dream Awareness, Shared Dream, Oneiric Mind, Dream Lore, Somnari Lore; Lucid Awakening from Aelun |
| Registrations | Corven and Somnic (uncommon), the Dream trait, Somnari and Morasha racial PP, Fine Mechanisms and Rumour Network substitutions, eleven actions; `registrationProblems()` empty |

**Automations (GM)**

| What | Seen |
|---|---|
| Goblin Defiance | Kharon (Medium) deals 2 to the Small Goblin: the dialog asks; Yes spends the use, lays "+1 AB vs Kharon" (an automatic tick scoped to Kharon's attacks), posts the card. With the use spent, no further question |
| Winged Descent | 40 feet entered, "treated as 20: Winged Descent (half)" |
| Cat's Landing | 25 feet entered, "treated as 12: Cat's Landing (half)" |
| …except when held | The Corveth Immobilised: 40 feet, no halving |
| Naruun | +2 to the Fear save (automatic). A success against Kharon records ten minutes' immunity; a second Kharon Fear save on a 2 is "Success Declared — the dice do not count", with the line; the same 2 against Syn is a Fumble |
| Lucid Awakening | A Sleep save fails (5); conviction declined; the dialog offers the reroll; Yes: "Lucid Awakening: rerolled (5 → 21)", the use spent |
| Fruga | Aid Another to the Fruga, Heroic: the pending bonus is +5 (+4, "+1 Fruga"), and the card names it |
| Establish Cover | Deception 17 against DC 15 set on the card: the book's Success row and the "Established Cover (+2)" effect |
| Interpret Dream | Dream Awareness's +1 added on its own; 13 against DC 15: the book's Partial row |
| Chart Route | A Critical: the route's name asked; the map "Charted Route: Harrow Pass to Fennick" in the inventory, +2 to Sense Direction while following it |

**From the player's screen (PC Tester owning the Goblin and the Somnari)**

| What | Seen |
|---|---|
| Goblin Defiance across clients | The GM's damage: "Waiting for PC Tester" on the GM's screen, the dialog on the player's; Yes ran the step on the player's client (card authored by PC Tester), use spent, effect laid |
| Lucid Awakening across clients | The GM rolled the Somnari's Sleep save; the question reached the player; Yes rerolled it (5 → 21) and spent the use |
| An action from the player | PC Tester rolled Establish Cover (18); the GM set DC 8 on the card; the Critical row and "Established Cover (+4)" on the player's character |

### Defects found and corrected (0.1.1)

1. **Goblin Defiance and Lucid Awakening's spend did nothing when accepted.** The core runs a reaction step as `run(actor, answer, data)`; the module's steps read `data` from the first argument, got the Actor, and returned. The harness had called them with `data` alone. Corrected; verify-block1 G9–G11 call them as the core does and fail on 0.1.0.
2. **Naruun never recorded its immunity.** Two faults: the core's after-reaction context carries the check but not `sourceUuid`, and the key `fear:Actor.abc` contains a dot, which Foundry expands into nested objects in the flag, so the record could not be found again. Corrected: the source is read from the check, and the key has no dots (`fear:Actor_abc`). verify-block1 E8b, G12–G13.
3. **The action handlers read the raw degree.** `trgPrimeActionResolved` sends `degree` (the dice's) and `resolvedDegree` (the card's, after upgrades and declared rungs). Both handlers now read `resolvedDegree` first. Found by reading the core while testing; verify-block1 G14.
4. Cosmetic: Naruun's line read "(10 minutes. left)"; the reroll line named the reaction by its key ("ds-lucid-awakening"). Both corrected.

verify-block1: 743 checks, all green (736 at 0.1.0).

### Found in the core

1. **Corrected (3.721.42, unpublished):** the Aid card printed the shared grant ("+4 circumstance waiting for the Fruga") while the Fruga held +5. The card now names a recipient's own value and why. Also: `verify-skill-aid` D1/D8/D9, `mutate-skill-aid`, `mutate-feat-hooks-3625` and `mutate-focus-declarations` still described the code before 3.721.42 and failed; re-anchored, with three new mutations. All pass.
2. **Not changed, needs Graham:** a race, heritage or other granting item dropped on a sheet from a compendium does not apply its grants. Foundry V14's drop passes `keepId: true`, and the core's grant hook (`grant-autorun.mjs`) reads that as a compendium import and stops. Seen with the core's own Halfling as well as every Dreams & Shadows race. The item's "Apply Grants" button works. See `DREAMS_AND_SHADOWS_CORE_DEPENDENCIES.md` F1.
3. **Not changed:** the core's temporary-immunity helpers accept any key and store it as an object key in a flag, so a key with a dot is silently lost. The module now avoids it; the core could refuse or escape such keys (F2).

### Not run live

The other fourteen heritages; Nimble Escape's step; Mimicry's and Keen Eyes' ticks; Morasha's spell DC; Corax's Initiative; Moned's climb; the senses (Emotional Sense, Ethereal Awareness); Shared Dream; Perfect Recollection; the backgrounds; the substitutions in a roll; Mingle, Shadow Target, Surveillance, Find the Seam, Secure Campsite, Plant Object; Jury-Rig and Dead Drop; Goblin Defiance's +1 on an actual attack and its end at the end of the next turn; the Dream trait in trait lists and against Sleep immunity. The sheet's own buttons were not clicked: the functions behind them were.
