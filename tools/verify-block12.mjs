#!/usr/bin/env node
/**
 * verify-block12 — Dreams & Shadows Block 12: regression and the 1.0.0 candidate.
 *
 * Checks the one fix the block makes: the Explorer's Mobile Strike has its own
 * "mobile strike" variant, so the core's variant picker no longer hands an
 * Explorer Echoes of Steel's Carnivaleur action of the same name. The picker
 * and the merge are the core's own, read from TRG_PRIME_ROOT.
 *
 * Audit and rulings: docs/blocks/BLOCK12_AUDIT.md (Graham, 17 December 2026).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE = process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "..", "trpg-prime");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");

/* G — registration */
const calls = [];
const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module/registration.mjs")).href);
registerContent(api, "trg-dreams-and-shadows");
const mine = calls.filter((c) => c[0] === "registerFeatAutomation" && c[1] === "mobile strike");
equal("G1 one Mobile Strike entry, the Explorer's", mine.map((c) => c[2].sourceClass), ["Explorer"]);
const entry = mine[0]?.[2];
ok("G2 its hint says it is automatic", /applied automatically/i.test(entry?.hint ?? "") && /^Explorer:/.test(entry?.hint ?? ""));
ok("G3 declared passive, so the sheet shows the info control (core 3.721.65)", entry?.passive === true);

/* P — the core's own picker, with a classless entry like Echoes of Steel's */
const core = await import(pathToFileURL(path.join(CORE, "module/module-api.mjs")).href);
ok("P0 the core still exports its merge and picker", typeof core.mergeFeatAutomation === "function" && typeof core.pickFeatAutomationVariant === "function");
const carnivaleur = { hint: "Mobile Strike (2 AP): …", use: async () => "carnivaleur", sourceClass: "" };
const explorer = { hint: entry.hint, use: async () => "explorer", sourceClass: entry.sourceClass, passive: entry.passive };
for (const [label, order] of [["EoS first", [carnivaleur, explorer]], ["D&S first", [explorer, carnivaleur]]]) {
  const merged = core.mergeFeatAutomation(order[0], order[1]);
  const pick = (cls) => core.pickFeatAutomationVariant(merged.variants, { system: { sourceClass: cls } })?.use();
  equal(`P1 (${label}) an Explorer gets the Explorer's; a Carnivaleur and a classless item get EoS's`, await Promise.all([pick("Explorer"), pick("Carnivaleur"), pick("")]), ["explorer", "carnivaleur", "carnivaleur"]);
  if (typeof core.featAutomationVariantFor === "function") {
    const sheet = (cls) => core.featAutomationVariantFor(merged, { system: { sourceClass: cls } });
    equal(`P2 (${label}) the sheet's reading: the Explorer's is passive with its own hint; the Carnivaleur's is not`, [sheet("Explorer")?.hint === entry.hint, sheet("Explorer")?.passive === true, sheet("Carnivaleur")?.passive === true], [true, true, false]);
  } else ok(`P2 (${label}) the core has featAutomationVariantFor (3.721.65)`, false);
}

/* U — the Use spends nothing */
{
  const W = read("module/block3-workflow.mjs");
  const at = W.indexOf('"mobile strike": {');
  const body = W.slice(at, W.indexOf("\n  }\n", at));
  ok("U1 the entry is in Block 3's table", at > W.indexOf("export const B3_AUTOMATIONS") && at > 0);
  ok("U2 no AP, Focus, Strike or movement code", !/resources|spendAP|spendFocus|rollWeaponAttack|Strike\(|update\(/.test(body));
  const made = [];
  globalThis.game = { users: [{ id: "gm", isGM: true }] };
  globalThis.ChatMessage = { create: (d) => { made.push(d); return d; }, getSpeaker: () => ({}) };
  await entry.use({ name: "Ilse", testUserPermission: () => true }, { name: "Mobile Strike", system: { sourceClass: "Explorer" } });
  ok("U3 pressing it posts one card that says so", made.length === 1 && /Applied automatically/.test(made[0].content) && /Flat-Footed/.test(made[0].content));
  delete globalThis.game; delete globalThis.ChatMessage;
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 1.0.0-rc.1 on core 3.721.65, in both places", ["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum) && JSON.parse(read("package.json")).version === m.version && m.download.includes(`/v${m.version}/`) && /REQUIRED_SYSTEM = "3\.721\.(65|109)"/.test(read("scripts/dreams-and-shadows.mjs")));
  ok("M2 no dependency on another module", !m.relationships.requires && !m.relationships.recommends && !m.esmodules?.some((e) => /^\.\.|modules\//.test(e)));
  ok("M3 the rulings are on record", ["Fix it in D&S", "Yes, test-only fix", "1.0.0-rc.1 first"].every((t) => read("docs/blocks/BLOCK12_AUDIT.md").includes(t)));
  ok("M4 the release notes and the changelog", /Mobile Strike/.test(read("docs/releases/1.0.0-rc.1.md")) && /## 1\.0\.0-rc\.1/.test(read("CHANGELOG.md")));
}

if (failures.length) {
  console.log(`verify-block12: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block12: ${checks} checks — all green.`);
