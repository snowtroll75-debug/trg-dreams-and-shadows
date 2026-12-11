/**
 * TRG Prime: Dreams & Shadows — entry point.
 *
 * The module adds content and declarations to TRG Prime through its
 * companion-module API. It has no attack, damage, casting or advancement
 * code of its own.
 */
import { registerContent } from "../module/registration.mjs";
import { onActionResolvedB1, onRepairResolvedB1, onDamageAppliedB1, onTurnEndedB1 } from "../module/block1-automations.mjs";

const MODULE_ID = "trg-dreams-and-shadows";
export const REQUIRED_SYSTEM = "3.721.42";

Hooks.on("trgPrime.registerContent", (api) => registerContent(api, MODULE_ID));

Hooks.once("ready", () => {
  const have = String(game.system?.version ?? "0");
  if (foundry.utils.isNewerVersion(REQUIRED_SYSTEM, have)) {
    ui.notifications.warn(`Dreams & Shadows needs TRG Prime ${REQUIRED_SYSTEM} or later (this world runs ${have}): the fall halving and the Fruga's Aid will not work.`, { permanent: true });
  }
});

// Block 1: Chapter 4's actions, Goblin Defiance, and Jury-Rig's repair.
const b1 = (what) => (err) => console.warn(`Dreams & Shadows | ${what}`, err);
Hooks.on("trgPrimeActionResolved", (ctx) => {
  onActionResolvedB1(ctx).catch(b1("action result"));
  onRepairResolvedB1(ctx).catch(b1("Jury-Rig repair"));
});
Hooks.on("trgPrimeDamageApplied", (ctx) => { onDamageAppliedB1(ctx).catch(b1("Goblin Defiance")); });
Hooks.on("trgPrimeTurnEnded", (ctx) => { onTurnEndedB1(ctx).catch(b1("Goblin Defiance's end")); });
