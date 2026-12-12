#!/usr/bin/env node
/** mutate-block2a — each break of Block 2a's rules must fail verify-block2a. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const R = path.join(ROOT, "module/dreamscape.mjs");
const W = path.join(ROOT, "module/dreamscape-workflow.mjs");
const B1 = path.join(ROOT, "module/block1-automations.mjs");
const MUTATIONS = [
  [R, "Locked +5 → +4", "locked: 5", "locked: 4"],
  [R, "Major +5 → +4", "major: { label: \"Major\", modifier: 5 }", "major: { label: \"Major\", modifier: 4 }"],
  [R, "Fundamental open to all", "modifier: 10, authorityOnly: true", "modifier: 10"],
  [R, "Resist Shaping ignored", "dc: Math.max(modified, highest)", "dc: modified"],
  [R, "temporary HP not first", "const absorbed = Math.min(temp, incoming);", "const absorbed = 0;"],
  [R, "healing past the maximum", "const hp = Math.min(max, before + Math.max(0, Math.trunc(Number(amount) || 0)));", "const hp = before + Math.max(0, Math.trunc(Number(amount) || 0));"],
  [R, "Backlash Fumble at once the Level", "formula: `2d6 + ${2 * L}`", "formula: `2d6 + ${L}`"],
  [R, "Binding ignored", "if (!hasProperty(profile, \"binding\")) return { escapes: true, automatic: true };", "return { escapes: true, automatic: true };"],
  [R, "a Partial holds the projection", "[\"critical\", \"success\"].includes(bookDegree(degree))", "[\"critical\", \"success\", \"partial\"].includes(bookDegree(degree))"],
  [R, "a physical entrant's conditions vanish", "Boolean(state && state.entry !== \"physical\");\n\n/** Whether a creature's", "Boolean(state);\n\n/** Whether a creature's"],
  [W, "the route claims the body", "ctx?.tokenUuid && ctx.tokenUuid === s.tokenUuid", "ctx?.tokenUuid"],
  [W, "no rest denied on Dream Defeat", "if (state.entry === \"mental\") await denyRest(actor, \"Dream Defeat during this sleep\");", ""],
  [W, "ammunition deducted", "if (Number(next) < before) {", "if (false) {"],
  [W, "Resist Shaping after the roll", "title: \"Resist Shaping\",", "titleX: \"Resist Shaping\","],
  [W, "two rests lost", "if (Array.from(actor.effects ?? []).some((e) => e.flags?.[SYSTEM_ID]?.restDenied)) return;", ""],
  [W, "a routed blow tests the projection", "|| !(amount > 0) || routed) return;", "|| !(amount > 0)) return;"],
  [W, "a projecting body not Flat-Footed", "await helpers().applyConditionTagsTo(actor, [{ key: \"flatFooted\", label: \"Flat-Footed\" }]);", ""],
  [B1, "Lucid Awakening deaf in a Dreamscape", "if (dreamscape) return true;", ""]
];
const run = () => { try { execFileSync(process.execPath, [path.join(ROOT, "tools/verify-block2a.mjs")], { stdio: "pipe" }); return true; } catch { return false; } };
if (!run()) { console.log("mutate-block2a: verify fails on an unmodified tree"); process.exit(2); }
let bad = 0;
for (const [file, name, from, to] of MUTATIONS) {
  const original = fs.readFileSync(file, "utf8");
  if (original.split(from).length !== 2) { console.log(`  ANCHOR  ${name}`); bad += 1; continue; }
  fs.writeFileSync(file, original.replace(from, to));
  const survived = run();
  fs.writeFileSync(file, original);
  console.log(`  ${survived ? "SURVIVED" : "caught  "}  ${name}`);
  if (survived) bad += 1;
}
console.log(bad ? `mutate-block2a: ${bad} of ${MUTATIONS.length} not caught` : `mutate-block2a: OK — all ${MUTATIONS.length} caught, tree restored.`);
process.exit(bad ? 1 : 0);
