#!/usr/bin/env node
/**
 * verify-existing-feats — Chapter 5's "Existing feats" (0.11.1): the core
 * feats the book opens to its races and classes, from Graham's text of 16
 * December 2026 (docs/sources/existing-feats-2026-12-16.md).
 *
 *   B  the lists are the text's, reading by reading
 *   F  every name is a core feat of the right kind (read from a copy of the
 *      core's packs, never the packs themselves)
 *   G  each list is registered through registerFeatAccess; the core reads it
 *   M  manifest and records
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE = process.env.TRG_PRIME_ROOT ?? path.resolve(ROOT, "..", "trpg-prime");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const E = await import(pathToFileURL(path.join(ROOT, "module", "existing-feats.mjs")).href);

/* B — the text, rebuilt from the source and compared */
// The JSON is rebuilt from the source text and must match what is checked in.
{
  const before = read("tools", "content", "existing-feats.json");
  execFileSync("python3", [path.join(ROOT, "tools", "content", "extract-existing-feats.py")], { stdio: "pipe" });
  ok("B0 existing-feats.json is the source text's, as extracted", read("tools", "content", "existing-feats.json") === before);
}
const TEXT = JSON.parse(read("tools", "content", "existing-feats.json"));
const reading = (name) => E.EXISTING_FEAT_READINGS[name] ?? name;
const fromText = (list) => list.map((n) => {
  const m = /^(.*) \(([^)]+)\)$/.exec(n);
  return m ? { name: reading(m[1]), heritages: [m[2]] } : reading(n);
});
const plainList = (list) => list.map((f) => (typeof f === "string" ? f : { name: f.name, heritages: [...f.heritages] }));
equal("B1 the four races, each list the text's (Polygot Savant read as Polyglot Savant; a bracketed heritage limits the feat)",
  Object.fromEntries(Object.entries(E.EXISTING_RACIAL_FEATS).map(([r, l]) => [r, plainList(l)])), Object.fromEntries(Object.entries(TEXT.racial).map(([r, l]) => [r, fromText(l)])));
equal("B2 the five classes' archetypes", Object.fromEntries(Object.entries(E.EXISTING_ARCHETYPES).map(([c, l]) => [c, [...l]])), TEXT.archetype);
equal("B3 the class feats; the Mindweaver none (\"No additional class-specific feats\")",
  Object.fromEntries(Object.entries({ ...E.EXISTING_CLASS_FEATS, Mindweaver: [] }).map(([c, l]) => [c, [...l]]).sort()), Object.fromEntries(Object.entries(TEXT.class).sort()));
ok("B4 the Mindweaver's sentence is the text's", /^No additional class-specific feats\. Mindweavers may already select feats with the Adept trait/.test(TEXT.notes?.class?.Mindweaver ?? "") && !("Mindweaver" in E.EXISTING_CLASS_FEATS));
equal("B5 the only name read differently", Object.entries(E.EXISTING_FEAT_READINGS), [["Polygot Savant", "Polyglot Savant"]]);

/* F — every name is a core feat of the right kind */
{
  const { ClassicLevel } = await import(pathToFileURL(path.join(ROOT, "node_modules", "classic-level", "index.js")).href);
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "ds-core-feats-"));
  fs.cpSync(path.join(CORE, "packs", "feats"), copy, { recursive: true });
  const db = new ClassicLevel(copy, { valueEncoding: "json" });
  const feats = [];
  for await (const [k, v] of db.iterator()) if (k.startsWith("!items!")) feats.push({ name: v.name, category: v.system?.category });
  await db.close();
  fs.rmSync(copy, { recursive: true, force: true });
  const kindOf = (name) => feats.filter((f) => f.name === name).map((f) => f.category);
  const racial = [...new Set(Object.values(E.EXISTING_RACIAL_FEATS).flat().map((f) => (typeof f === "string" ? f : f.name)))];
  const bad = (names, cat) => names.filter((n) => JSON.stringify(kindOf(n)) !== JSON.stringify([cat]));
  equal("F1 every racial feat named is one core Racial feat", bad(racial, "Racial"), []);
  equal("F2 every archetype named is one core Archetype", bad([...new Set(Object.values(E.EXISTING_ARCHETYPES).flat())], "Archetype"), []);
  equal("F3 every class feat named is one core Class feat", bad([...new Set(Object.values(E.EXISTING_CLASS_FEATS).flat())], "Class"), []);
  const heritages = fs.readdirSync(path.join(ROOT, "packs-source", "ds-heritages")).map((f) => JSON.parse(read("packs-source", "ds-heritages", f)));
  ok("F4 Rukkar is a Goblin heritage of this book", heritages.some((h) => h.name === "Rukkar" && h.system?.sourceRace === "Goblin"));
  const races = fs.readdirSync(path.join(ROOT, "packs-source", "ds-races")).map((f) => JSON.parse(read("packs-source", "ds-races", f)).name).sort();
  equal("F5 the owners are this book's four races and five classes", [Object.keys(E.EXISTING_RACIAL_FEATS).sort(), Object.keys(E.EXISTING_ARCHETYPES).sort()],
    [races, fs.readdirSync(path.join(ROOT, "packs-source", "ds-classes")).map((f) => JSON.parse(read("packs-source", "ds-classes", f)).name).sort()]);
}

/* G — registration against a recording API; the core's reading */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module", "registration.mjs")).href);
  registerContent(api, "trg-dreams-and-shadows");
  const access = calls.filter((c) => c[0] === "registerFeatAccess");
  const byKind = (k) => Object.fromEntries(access.filter((c) => c[1] === k).map((c) => [c[2], c[3]]));
  equal("G1 the races registered, Small Folk Rider for the Rukkar only", byKind("race"), Object.fromEntries(Object.entries(E.EXISTING_RACIAL_FEATS).map(([r, l]) => [r, plainList(l)])));
  equal("G2 the archetypes and the class feats registered", [byKind("archetype"), byKind("class")],
    [Object.fromEntries(Object.entries(E.EXISTING_ARCHETYPES).map(([c, l]) => [c, [...l]])), Object.fromEntries(Object.entries(E.EXISTING_CLASS_FEATS).map(([c, l]) => [c, [...l]]))]);
  ok("G3 every registration names the module", access.length > 0 && access.every((c) => c[4] === "trg-dreams-and-shadows"));
  const M = await import(pathToFileURL(path.join(CORE, "module", "module-api.mjs")).href);
  M.registerFeatAccess("race", "Goblin", [{ name: "Small Folk Rider", heritages: ["Rukkar"] }, "Ambitious"], "test");
  M.registerFeatAccess("class", "Vexblade", ["Twin Riposte"], "test");
  M.registerFeatAccess("archetype", "Vexblade", ["Vanguard"], "test");
  const has = (k, o, n, h) => Boolean(M.hasRegisteredFeatAccess?.(k, o, n, h));
  ok("G4 the core opens them (Small Folk Rider to a Rukkar only)", [has("race", "Goblin", "Ambitious"), has("class", "Vexblade", "Twin Riposte"), has("archetype", "Vexblade", "Vanguard"), !has("class", "Explorer", "Twin Riposte"),
    has("race", "Goblin", "Small Folk Rider", "Rukkar"), !has("race", "Goblin", "Small Folk Rider", "Grubbin")].every(Boolean),
    typeof M.hasRegisteredFeatAccess);
}

/* M — manifest and records */
{
  const m = JSON.parse(read("module.json"));
  ok("M1 0.11.1 on core 3.721.59 (or later), in both places", ["0.11.1", "0.12.0", "0.13.0", "0.14.0", "0.15.0", "1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) && (["1.0.0-rc.1", "1.0.0", "1.0.1", "1.0.3", "1.0.10"].includes(m.version) ? ["3.721.65", "3.721.109"].includes(m.relationships.systems[0].compatibility.minimum) : m.version === "0.15.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.64" : m.version === "0.14.0" ? m.relationships.systems[0].compatibility.minimum === "3.721.63" : m.relationships.systems[0].compatibility.minimum === "3.721.59") && JSON.parse(read("package.json")).version === m.version);
  ok("M2 the release notes and the changelog", /Existing feats/i.test(read("docs/releases/0.11.1.md")) && /## 0\.11\.1/.test(read("CHANGELOG.md")));
}

if (failures.length) {
  console.log(`verify-existing-feats: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-existing-feats: ${checks} checks — all green.`);
