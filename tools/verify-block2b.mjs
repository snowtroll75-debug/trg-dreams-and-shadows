#!/usr/bin/env node
/**
 * verify-block2b — Dreams & Shadows Block 2b: Shadescape Boundaries, False
 * Perception and Psychic Disturbances (Chapter 7, second half).
 *
 * Re-extracts the text from tools/inventory/ds.txt and holds the shipped text
 * and content to it; drives the pure rules (shadows.mjs) against the book's
 * words; reads the workflow for where the rulings put things; registers the
 * module against a recording API.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };
const equal = (label, a, b) => ok(label, JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b2b-"));
fs.writeFileSync(path.join(tmp, "x.py"), read("tools/content/extract-book-block2b.py")
  .replace("os.path.join(HERE, 'book-text-block2b.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt"))));
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block2b.json")), book);
equal("T2 False Perception's ten rows", book.table.length, 10);
const words = (h) => (book.sections[h] ?? []).join(" ").replace(/\*\*/g, "");

const R = await import(pathToFileURL(path.join(ROOT, "module/shadows.mjs")).href);

/* B — boundaries */
{
  for (const [k, s] of Object.entries(R.BOUNDARY_STATES)) ok(`B1 ${s.label}, as printed`, words("SHADESCAPE BOUNDARIES").includes(`${s.label}: ${s.note}`), s.note);
  equal("B2 only Open and Breached let creatures cross", Object.entries(R.BOUNDARY_STATES).filter(([, s]) => s.passage).map(([k]) => k), ["open", "breached"]);
  ok("B3 the book: Open crossing is normal movement; Thin needs a method", /crossing uses normal movement/.test(words("OPEN BOUNDARIES")) && /cannot physically cross unless they possess a specific method/.test(words("THIN BOUNDARIES")));
  equal("B4 a boundary's DC: its own, else its Level DC, else the GM's", [R.boundaryDC(R.normaliseBoundary({ dc: 18, level: 3 })), R.boundaryDC(R.normaliseBoundary({ level: 6 })), R.boundaryDC(R.normaliseBoundary({}))], [18, 16, null]);
  const thin = R.normaliseBoundary({ kind: "shadescape", state: "thin", stable: false, direction: "oneWay" });
  equal("B5 Find the Seam, Success: only the kind of space", R.seamReveals("success", thin, "Cellar Mirror"), ["It belongs principally to the Shadescape."]);
  const crit = R.seamReveals("critical", thin, "Cellar Mirror");
  ok("B6 Critical: the exact point, the kind, stability, passage, and a Shadescape state", crit[0].includes("Cellar Mirror") && crit.some((l) => /unstable/.test(l)) && crit.some((l) => /does not currently function/.test(l)) && crit.some((l) => /^It is Thin:/.test(l)), crit.join(" | "));
  ok("B7 an Open one says which way", R.seamReveals("critical", R.normaliseBoundary({ state: "open", direction: "oneWay" }), "x").some((l) => /functions \(One-Way\)/.test(l)));
  ok("B8 a Dreamscape boundary names no Shadescape state", !R.seamReveals("critical", R.normaliseBoundary({ kind: "dreamscape", state: "open" }), "x").some((l) => /^It is /.test(l)));
  equal("B9 Partial and worse reveal nothing here", [R.seamReveals("partial", thin, "x"), R.seamReveals("failure", thin, "x")], [[], []]);
  ok("B10 the book: a Critical gives state, stability, passage and direction", /whether the boundary is Latent, Thin, Open or Breached, whether it appears stable or unstable, whether passage currently functions and in which direction/.test(words("FINDING A BOUNDARY")));
  ok("B11 not a Boundary: no marking", R.normaliseBoundary(null) === null);
}

/* P — disturbances */
{
  equal("P1 the seven types, as printed", R.DISTURBANCE_TYPES, ["Psychic Imprint", "Thought Echo", "Emotional Residue", "Psychic Scar", "Collective Resonance", "Mental Static", "Precognitive Echo"]);
  ok("P2 each type is the book's", R.DISTURBANCE_TYPES.every((t) => words("TYPES OF PSYCHIC PHENOMENA").includes(`${t}:`)));
  ok("P3 the four persistences, as printed", Object.values(R.PERSISTENCE).every((t) => words("PERSISTENCE").includes(t.split(": ")[1])));
  const qr = R.normaliseDisturbance({ interference: -2, otherThought: "Let me finish." });
  equal("P4 Mental Interference: Concentrate or Mental actions only", [R.interferenceFor(qr, { type: "skill", traits: "Concentrate, Mental" }), R.interferenceFor(qr, { type: "attack", traits: "Mental" }), R.interferenceFor(qr, { type: "skill", traits: "Manipulate" }), R.interferenceFor(qr, { type: "skill", traits: "" })], [-2, -2, 0, 0]);
  equal("P5 reading 3: not a save against a Mental effect", R.interferenceFor(qr, { type: "save", traits: "Mental" }), 0);
  ok("P6 'Mentality' or 'Concentrated' are not the traits", !R.mentalOrConcentrate("Mentality") && !R.mentalOrConcentrate("Concentrated") && R.mentalOrConcentrate("Visual, Mental") && R.mentalOrConcentrate("CONCENTRATE"));
  equal("P7 the Other Thought: a Fumble or Blunder on such an action", [R.otherThoughtFires(qr, { type: "skill", traits: "Mental", degree: "fumble" }), R.otherThoughtFires(qr, { type: "skill", traits: "Mental", degree: "blunder" }), R.otherThoughtFires(qr, { type: "skill", traits: "Mental", degree: "failure" }), R.otherThoughtFires(qr, { type: "save", traits: "Mental", degree: "fumble" })], [true, true, false, false]);
  ok("P8 the book: -2 circumstance to Concentrate and Mental actions; the Other Thought on a Fumble", /-2-circumstance penalty to Concentrate and Mental actions/.test(words("MENTAL INTERFERENCE")) && /achieves a Fumble on a Mental or Concentrate action/.test(words("THE OTHER THOUGHT")));
  equal("P9 Rising Hostility, by degree", ["critical", "success", "partial", "failure", "fumble", "heroic", "blunder"].map((d) => { const x = R.risingHostility(d); return [x.frightened, x.immuneSeconds, x.minuteHostile]; }),
    [[0, 3600, false], [0, 0, false], [0, 0, false], [1, 0, false], [1, 0, true], [0, 3600, false], [1, 0, true]]);
  const rows = book.sections["RISING HOSTILITY"].join(" ");
  ok("P10 the rows say so", /immune to Rising Hostility for 1 hour/.test(rows) && /\*\*Failure\*\* The creature becomes Frightened 1/.test(rows) && /\*\*Fumble\*\* As Failure, and for 1 minute/.test(rows));
  equal("P11 immunity runs until its time", [R.immuneUntil(100, 50), R.immuneUntil(100, 100), R.immuneUntil(undefined, 0)], [true, false, false]);
  equal("P12 a Fading disturbance is done at its time", [R.fadingDone({ fadingEndsAt: 500 }, 499), R.fadingDone({ fadingEndsAt: 500 }, 500), R.fadingDone({ fadingEndsAt: null }, 1e9)], [false, true, false]);
  equal("P13 within 20 feet of a one-square emitter (grid 100 px = 5 ft)", [R.withinRadius({ from: { x: 0, y: 0 }, to: { x: 400, y: 0 }, radiusFeet: 20 }), R.withinRadius({ from: { x: 0, y: 0 }, to: { x: 450, y: 0 }, radiusFeet: 20 }), R.withinRadius({ from: { x: 0, y: 0 }, to: { x: 500, y: 0 }, radiusFeet: 20 })], [true, true, false]);
}

/* C — the shipped content, from the book */
const pack = (n) => fs.readdirSync(path.join(ROOT, "packs-source", n)).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "packs-source", n, f), "utf8")));
{
  const perils = pack("ds-disturbances");
  const la = perils.find((d) => d.name === "The Last Argument"), qr = perils.find((d) => d.name === "The Quiet Room");
  equal("C1 two disturbances", perils.map((d) => d.name).sort(), ["The Last Argument", "The Quiet Room"]);
  equal("C2 their Levels, as printed", [la.system.identity.level, qr.system.identity.level], [4, 7]);
  ok("C3 both are perils (Q1)", [la, qr].every((d) => d.type === "npc" && d.system.gm.peril.enabled === true && d.system.gm.peril.state === "armed"));
  equal("C4 the Last Argument Triggers Rising Hostility (Q3)", la.system.gm.peril.automation, "ds-rising-hostility");
  ok("C5 its rows, its trigger and its resolution are the book's", la.system.gm.peril.effectText.split("\n").length === 5 && /openly contradicts another/.test(la.system.gm.peril.trigger) && /reading its contents aloud in the room/.test(la.system.gm.peril.resolution));
  const qd = qr.flags["trg-dreams-and-shadows"].disturbance, ld = la.flags["trg-dreams-and-shadows"].disturbance;
  equal("C6 the Quiet Room: 20 feet, -2, the thought, 24 hours", [qd.radiusFeet, qd.interference, qd.otherThought, qd.fadingHours], [20, -2, "Let me finish.", 24]);
  equal("C7 types and persistence, as printed", [ld.types, ld.persistence, qd.types, qd.persistence], [["Thought Echo", "Emotional Residue"], "fixed", ["Mental Static", "Psychic Scar"], "fixed"]);
  ok("C8 the Quiet Room's resolution: the chair, then 24 hours", /iron restraint chair/.test(qr.system.gm.peril.resolution) && /24 hours/.test(qr.system.gm.peril.resolution));
  const j = pack("ds-journals");
  equal("C9 the False Perception reference", j.map((d) => d.name), ["False Perception & Altered Reality (GM reference)"]);
  ok("C10 with all ten rows", (j[0].pages[0].text.content.match(/<tr><td>/g) ?? []).length === 10);
  equal("C11 the five named hazards are not built (Q6)", fs.readdirSync(path.join(ROOT, "packs-source")).flatMap((n) => pack(n)).filter((d) => /Distance Fold|False Reflection|Hungry Dark|Shadow Lag|Threshold Shear/.test(d.name)).length, 0);
}

/* F — the workflow */
{
  const wf = strip(read("module/shadows-workflow.mjs"));
  ok("F1 an inactive peril does nothing", /const INACTIVE = new Set\(\["disabled", "suppressed", "resolved", "broken", "destroyed"\]\);/.test(wf) && /if \(!profile \|\| !perilActive\(peril\)\) continue;/.test(wf));
  ok("F2 the area: a radius from its token, or its Region", /inRegion\(profile\.regionUuid, m\)\s*\|\| withinRadius\(/.test(wf));
  ok("F3 Rising Hostility needs both creatures targeted", /if \(targets\.length < 2\)/.test(wf));
  ok("F4 an immune creature does not roll", /if \(immuneUntil\(immune, worldTime\(\)\)\) \{/.test(wf));
  ok("F5 the save is Will against the Level DC", /type: "save", subject: "will", label: `\$\{peril\.name\} — Rising Hostility \(Will\)`, dc/.test(wf) && /Number\(h\.levelOf\(peril\)\) \+ 10/.test(wf));
  ok("F6b including a placed (unlinked) disturbance's own actor", /for \(const scene of game\.scenes\) for \(const t of scene\.tokens\) if \(t\.actor && !t\.actorLink\) perils\.add\(t\.actor\);/.test(wf));
  ok("F6 Fading resolves the peril on the world clock", /fadingDone\(profile, worldTime\(\)\)/.test(wf) && /"system\.gm\.peril\.state": "resolved"/.test(wf));
  ok("F7 Find the Seam reads the nearest marked Boundary or Exit (Q5)", /export function nearestBoundary\(actor\)/.test(wf) && /region\.getFlag\(MODULE_ID, "exit"\)/.test(wf) && /if \(!best \|\| d < best\.d\)/.test(wf));
  ok("F8 and says what it does not reveal", /It does not reveal what lies on the other side, or how a closed threshold can be opened\./.test(read("module/shadows-workflow.mjs")));
  ok("F9 Open crossings: Foundry's Teleport Token, no module crossing (Q4)", /add Foundry's own Teleport Token behaviour to the Region/.test(read("module/shadows-workflow.mjs")) && !/createEmbeddedDocuments\("Token"/.test(wf));
  ok("F10 the Shadescape marking changes no rule", /It changes no light, shadow or magic rule\./.test(read("module/shadows-workflow.mjs")) && (read("module/shadows-workflow.mjs").match(/"shadescape"\)/g) ?? []).length <= 3);
  const b1 = strip(read("module/block1-actions.mjs")), b1a = strip(read("module/block1-automations.mjs"));
  ok("F11 Find the Seam takes the boundary's DC", /resolveDC: async \(ctx\) => \(await import\("\.\/shadows-workflow\.mjs"\)\)\.seamDC\(ctx\)/.test(b1));
  ok("F12 and reports what it found", /await \(await import\("\.\/shadows-workflow\.mjs"\)\)\.seamReport\(actor, d\);/.test(b1a));
  const entry = read("scripts/dreams-and-shadows.mjs");
  ok("F13 the Other Thought and Fading are hooked", /Hooks\.on\("trgPrimeCheckResolved", \(ctx\) => \{ onCheckResolved\(ctx\)/.test(entry) && /Hooks\.on\("updateWorldTime", \(\) => \{ onWorldTime\(\)/.test(entry));
}

/* G — registration */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module/registration.mjs")).href);
  registerContent(api, "trg-dreams-and-shadows");
  const called = (n) => calls.filter((c) => c[0] === n).map((c) => c[1]);
  equal("G1 the check modifier (Q2, core E1)", called("registerCheckModifier").filter((k) => k !== "ds-practised-amateur"), ["ds-mental-interference"]); // re-scoped at 0.10.0: Block 7c's Practised Amateur registers beside it
  equal("G2 the peril automation (Q3)", called("registerPerilAutomation"), ["ds-rising-hostility"]);
  const mod = calls.find((c) => c[0] === "registerCheckModifier")[2];
  equal("G3 with no scenes it adds nothing", mod({ actor: { id: "a" }, type: "skill", traits: "Mental" }), []);
}

/* M — manifest */
{
  const m = JSON.parse(read("module.json"));
  const num = (x) => String(x).split("-")[0].split(".").map(Number).reduce((t, n) => t * 10000 + n, 0); // a pre-release (1.0.0-rc.1) counts as its release (re-scoped at 1.0.0-rc.1)
  ok("M1 the version and the core, at least Block 2b's", num(m.version) >= num("0.3.0") && num(m.relationships.systems[0].compatibility.minimum) >= num("3.721.47") && m.relationships.systems[0].compatibility.minimum === /REQUIRED_SYSTEM = "([^"]+)"/.exec(read("scripts/dreams-and-shadows.mjs"))?.[1]);
  equal("M2 the two new packs", m.packs.filter((p) => ["ds-disturbances", "ds-journals"].includes(p.name)).map((p) => [p.name, p.type]), [["ds-disturbances", "Actor"], ["ds-journals", "JournalEntry"]]);
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { console.log(`verify-block2b: ${checks} checks — ${failures.length} FAILED`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-block2b: ${checks} checks — all green.`);
