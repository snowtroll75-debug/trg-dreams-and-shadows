# Block 8 audit — the remaining general feats (Chapter 5)

15 December 2026. Source: book V1.4, Chapter 5, "General Feats" (`ds.txt` lines 2822–3001), read in full.

**Scope.** The chapter prints 26 general feats. Ten are already built:
- In Block 1 (as background feats): Case the Site, Dead Drop, Dream Analyst, Fine Mechanisms, Mapmaker's Eye, Prepared Expedition, Rumour Network, Seam Sense and Wakeful Mind.
- In Block 7a: Tongue of Parlay.

This block is the other **16**. The archetype feats and the feat-granted actions the original plan put in Block 8 were built in 7a.

**Grades** (as in Blocks 1–7):
- **A:** automatic.
- **B:** automatic once the player confirms a trigger or choice.
- **C:** a button or card that does the arithmetic and leaves the judgement to the table.
- **D:** narrative. The card says it, the GM rules.

## 1. What was checked

- **No name clashes** with core feats or abilities. The core has no "Ghost Entry"; Block 7a renamed the Eaveswalker's ability Silent Ingress for this reason.
- **The actions these feats build on exist.**
  - Block 1's actions: Mingle, Shadow Target, Plant Object and Secure Campsite.
  - The core's: Hide, Make an Impression, Request, Create Forgery and Cover Tracks.
  - Poison coating (`usePoison`) and Alchemical Crafting.
- **The core seams these need are mostly in place:**
  - check conditionals and skill-DC defence rows;
  - skill substitutions;
  - an action's AP set by a module (`trgPrimeActionAttempt`);
  - pending modifiers and strike riders;
  - Initiative and turn-end hooks;
  - the 7c helpers.

## 2. Findings in the text

- **F1 — Plant Object's automatic failure is not enforced.** Block 1's Plant Object prints "As with Pick Pocket, attempting this against a creature actively fighting or specifically guarding itself automatically fails". The core's Pick Pocket enforces that rule (it asks whether the creature is on guard, and fails in combat). Plant Object does not: the sentence is in its description only. Under Their Nose changes exactly this rule (Q1).
- **F2 — Poisoner's Hand needs a core seam.** Coating a weapon costs the poison's printed activation, and nothing can lower it (seam C1).

## 3. The feats

| Feat | Grade | How |
|---|---|---|
| Ambush Position | A/B | When Initiative is rolled while you are Hidden: a pending +2 circumstance on your first attack before the end of your first turn (a tick-box naming the creature). A strike rider adds +2 base damage when the target has not yet acted this combat. |
| Break Contact (R, Focus) | C | A Use button (reaction, Focus): Step up to 5 feet. The card says you stay Hidden if the new space keeps cover or concealment. Whether the trigger happened is the player's call. |
| Crowd Ghost | A | Mingle costs 1 AP (`trgPrimeActionAttempt`). A Success gives a pending +2 to the next Hide, Sneak or Shadow Target against the observer. |
| Eyes Behind You | A/B | +2 to your Perception DC against Shadow Target (a defence row). When a Shadow Target against you is a Partial, a card tells you that you are being followed. |
| Ghost Entry | B | A Use button: a Stealth check against the Perception DC of each creature that could notice. The card says whether you stay Hidden, as Silent Ingress does. |
| Measured Dose | B | Offered at daily preparation: split one injury or contact poison into two doses, each 2 levels lower (minimum 1) for its save DC. |
| Persuasive Linguist | A | Linguistics for Make an Impression and Request (skill substitution). |
| Poisoner's Hand | A | Coating a weapon with an injury poison costs 1 AP less, to a minimum of 1 (**C1**). The free draw is a note. |
| Quiet Camp | C | A line on Secure Campsite's card when Security is gained: tracking the camp is one step harder. A Use button (10 minutes): conceal the campsite as Cover Tracks, without travelling at half Speed. |
| Refined Toxin | B | Offered at daily preparation: one poison you prepared (you confirm) is treated as 1 level higher for its save DC (never above your level) until the next preparation. |
| Silent Hands | B | After a Thievery action while you are Hidden, a card button runs Hide against the creatures that could notice. A Success keeps you Hidden. |
| Specialist Forgery | A | +2 class bonus to Create Forgery (automatic). A line on its card: 1 hour with a genuine example. |
| Tail the Mark | A | Two +2 circumstance tick-box rows: Stealth to avoid that creature's notice, and Perception to keep track of it. |
| Under Their Nose | B | Plant Object against a creature in combat or on guard: no automatic failure, the DC is raised by 5 instead (Q1). |
| Universal Speaker | A/B | A Use button (once a day): for 10 minutes, you and up to five allies you can see get +2 to saves against Linguistic or Word effects. The understanding itself is a note. |
| Unmoving Shadow | B | At the end of your turn, if you are Hidden and made no Strike and no move that turn, your Stealth DC is +2 against attempts to find you. It ends when you move, attack or stop being Hidden. |

## 4. Core seam (core 3.721.59)

- **C1 — the AP to coat a weapon, declared.** An item or effect may declare `poisonCoatAPDown: n`. `usePoison` charges the injury poison's activation less n, to a minimum of 1 AP (Poisoner's Hand).

It is opt-in like the others: nothing changes for a character without the feat.

## 5. Questions for Graham

- **Q1 — Plant Object's automatic failure (F1).**
  - **Recommended:** make Block 1's Plant Object do what its text says, as the core's Pick Pocket does.
    - It asks whether the creature is on guard; in combat it is always so.
    - Without Under Their Nose, the attempt fails with its AP spent.
    - With Under Their Nose, it is rolled with the DC raised by 5.
  - **Alternative:** leave Plant Object as it is, and make Under Their Nose a card line only.
- **Q2 — Unmoving Shadow's "no Attack or Movement action that turn".** Recommended: recorded from your own Strikes and your token's moves on your turn. An Attack-trait action that is not a Strike (a Shove, a Trip) is also recorded, from the action's traits.
- **Q3 — Refined Toxin's "a dose that you personally prepared".** The core records who made a crafted item only in its crafting card, not on the item. Recommended: you confirm it when you choose the dose.
- **Q4 — Measured Dose.** Recommended: the poison item is split into two doses, each carrying its level as 2 lower (minimum 1) for its save DC. Their stages are unchanged.
- **Q5 — Release.** Recommended: one release, Dreams & Shadows 0.11.0 on core 3.721.59. Install and live test as usual.

## 6. Graham's rulings (15 December 2026)

- **Q1:** enforce Plant Object's automatic failure as the core's Pick Pocket does; Under Their Nose turns it into DC +5.
- **Q2:** Unmoving Shadow reads your Strikes, your token's moves and any Attack-trait action on your turn.
- **Q3 / Q4:** both poison readings confirmed. Refined Toxin: you confirm you prepared the dose. Measured Dose: two doses, each 2 levels lower (minimum 1) for the save DC; stages unchanged.
- **Q5:** one release, Dreams & Shadows 0.11.0 on core 3.721.59 (seam C1, Poisoner's Hand).
