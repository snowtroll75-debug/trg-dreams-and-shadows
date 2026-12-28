#!/usr/bin/env node
/** mutate-block6 — each break of Block 6's rules, content or wiring must fail verify-block6. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/block6.mjs");
const W = path.join(ROOT, "module/block6-workflow.mjs");
const B1 = path.join(ROOT, "module/block1-automations.mjs");
const C = path.join(ROOT, "tools/content/block6.mjs");
const D = path.join(ROOT, "module/block6-data.mjs");
const G = path.join(ROOT, "module/registration.mjs");
const S = path.join(ROOT, "scripts/dreams-and-shadows.mjs");
/** Content mutations rebuild the packs' source before the check. */
const MUTATIONS = [
  [R, "Crackcrawler on any action", "return norm(actionKey) === \"squeeze\" && bookDegreeB6", "return bookDegreeB6"],
  [R, "Crackcrawler makes a Fumble a Success", "=== \"fumble\" ? \"failure\" : null;", "=== \"fumble\" ? \"success\" : null;"],
  [R, "Roost Consensus without an Aid", "if (norm(degree) !== \"failure\" || !aided || !hasPartial) return false;", "if (norm(degree) !== \"failure\" || !hasPartial) return false;"],
  [R, "Roost Consensus every round", "export const ROOST_SECONDS = 600;", "export const ROOST_SECONDS = 6;"],
  [R, "Nightmare Hunter on a failed save", "&& Boolean(ctx.succeeded) && traits.includes(\"fear\")", "&& traits.includes(\"fear\")"],
  [R, "Unconventional Mastery at 7 ranks", "export const UNCONVENTIONAL_RANKS = 8;", "export const UNCONVENTIONAL_RANKS = 7;"],
  [R, "Forgot I Had This: 5 gp a level", "export const FORGOT_GP_PER_LEVEL = 10;", "export const FORGOT_GP_PER_LEVEL = 5;"],
  [R, "Forgot I Had This produces potions", "if (REFUSED_TYPES.has(type)) return false;\n  if (![\"gear\", \"weapon\", \"armour\", \"shield\", \"equipment\"].includes(type)) return false;", ""],
  [R, "Forgot I Had This produces magic items", "if (Number(sys.itemLevel ?? 0) > 0 || String(sys.material ?? \"\").trim() || sys.invested) return false;", ""],
  [R, "services produced", "  if (SERVICE_WORDS.test(String(item.name ?? \"\"))) return false;", ""],
  [R, "Good Enough!'s Success lasts an hour", "if (d === \"success\") return \"daily\";", "if (d === \"success\") return 3600;"],
  [R, "Spiteful Defiance stays +1", "return spiteful ? 2 : 1;", "return 1;"],
  [R, "the spiteful damage on every hit", "auto: true, oneShot: true, when: { checkTypes: [\"damage\"]", "auto: true, oneShot: false, when: { checkTypes: [\"damage\"]"],
  [R, "Fortress keeps the use on a Success", "return [\"critical\", \"heroic\"].includes(norm(degree));", "return [\"critical\", \"heroic\", \"success\"].includes(norm(degree));"],
  [R, "Blackwing Omen ends at once", "return Number(turnStart.round) > Number(granted.round);", "return Number(turnStart.round) >= Number(granted.round);"],
  [R, "Blackwing Omen against everyone", "when: { sourceUuids: [sourceUuid] } }],", "when: {} }],"],
  [R, "Versatile Claws rounds up", "return Math.floor(n / 2 / 5) * 5;", "return Math.ceil(n / 2 / 5) * 5;"],
  [R, "Cat Nap every 10 minutes", "export const CAT_NAP_SECONDS = 3600;", "export const CAT_NAP_SECONDS = 600;"],
  [R, "Nine Lives on a Critical", "if (d === \"critical\" || d === \"heroic\") return false;", ""],
  [R, "Nine Lives without Conviction", "return Number(conviction) > 0 && Number(used) < NINE_LIVES_TOTAL;", "return Number(used) < NINE_LIVES_TOTAL;"],
  [R, "Umbral Interposition outside the stance", "if (!inStance) return \"Umbral Interposition: you are not in Shadow Stance.\";", ""],
  [R, "Small Shadow against the same size", "if (a < 0 || b < 0 || b <= a)", "if (a < 0 || b < 0 || b < a)"],
  [R, "Shattered Mind's chaos costs the whole caster level", "shatteredMindChaosPP(casterLevel) {\n  return Math.floor(", "shatteredMindChaosPP(casterLevel) {\n  return 2 * Math.floor("],
  [C, "Softwing Landing halves", "factor: 0.25,", "factor: 0.5,"],
  [C, "Free Faller ignores 10 feet", "fallReduction: { label: \"Free Faller\", value: 20 }", "fallReduction: { label: \"Free Faller\", value: 10 }"],
  [C, "Memory Palace one more target", "capacity: 2, timeModifiers", "capacity: 1, timeModifiers"],
  [C, "Hunter's Gaze keeps its components", "castAP: 2, components: \"none\",", "castAP: 2,"],
  [C, "Shattered Mind as printed", "name === \"Shattered Mind\" ? f.lines.map", "name === \"Never\" ? f.lines.map"],
  [D, "Curio's Tale on the wrong action", "\"Curio's Tale\": [{ action: \"recallKnowledge\"", "\"Curio's Tale\": [{ action: \"bluff\""],
  [W, "Claw Mastery +1", "value: (old) => Number(old || 0) + 2", "value: (old) => Number(old || 0) + 1"],
  [W, "Skyborn half Speed", "value: (land) => Math.max(0, Math.floor(Number(land) || 0)) }", "value: (land) => halfSpeed(land) }"],
  [W, "the tweaks forget the old value", "[`flags.${MODULE_ID}.b6Was.${slot}`]: old ?? null", "[`flags.${MODULE_ID}.b6Was.${slot}`]: true"],
  [W, "Nine Lives spends nothing", "await actor.update({ \"system.resources.conviction.value\": now - 1 });", ""],
  [W, "Umbral Interposition keeps the concealment", "for (const c of [\"concealed\", \"hidden\"])", "for (const c of [])"],
  [S, "the concealment hook unwired", "Hooks.on(\"deleteActiveEffect\", (effect) => { onEffectDeletedB6(effect)", "Hooks.on(\"deleteActiveEffectX\", (effect) => { onEffectDeletedB6(effect)"],
  [W, "any spent effect ends the concealment", "effect.getFlag?.(MODULE_ID, SOURCE_FLAG) !== \"ds-umbral\") return;", "false) return;"],
  [W, "Shattered Mind's copy kept", "deleteEmbeddedDocuments(\"Item\", [copy.id])", "deleteEmbeddedDocuments(\"Item\", [])"],
  [B1, "Good Enough! ignored", "const seconds = goodEnough ? goodEnoughSeconds(d) : juryRigSeconds(d);", "const seconds = juryRigSeconds(d);"],
  [B1, "Spiteful damage row dropped", "...(spiteful ? [spitefulDamageRow(sourceUuid, sourceName)] : [])", ""],
  [B1, "Fortress's +2 dropped", "modifiers: [{ ...FORTRESS_ROW }], ", ""],
  [G, "Nine Lives unregistered", "api.registerDyingCheckOffer?.(\"ds-nine-lives\", (ctx) => nineLivesOffer(ctx), moduleId);", ""],
  [G, "Umbral Interposition unregistered", "api.registerDefenceOffer?.(\"Umbral Interposition\", { ...UMBRAL_OFFER }, moduleId);", ""],
  [S, "the old core accepted", "export const REQUIRED_SYSTEM = \"3.721.109\";", "export const REQUIRED_SYSTEM = \"3.721.52\";"],
  [S, "Blackwing Omen's hook unwired", "Hooks.on(\"trgPrimeInitiativeRolled\", (ctx) => { onInitiativeRolledB6(ctx)", "Hooks.on(\"trgPrimeInitiativeRolledX\", (ctx) => { onInitiativeRolledB6(ctx)"]
];
const build = (json = true) => execFileSync(process.execPath, [path.join(ROOT, "tools/build-packs.mjs"), ...(json ? ["--json"] : [])], { stdio: "pipe" });
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block6.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block6: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  let survived;
  try { if (file === C || file === D) build(); survived = run(); } catch { survived = false; } finally { fs.writeFileSync(file, original); }
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
build();
console.log(bad ? `mutate-block6: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block6: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
