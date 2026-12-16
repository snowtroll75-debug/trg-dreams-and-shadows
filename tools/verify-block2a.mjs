#!/usr/bin/env node
/**
 * verify-block2a — Dreams & Shadows Block 2a, the Dreamscape engine (Chapter 7).
 *
 * Re-extracts the chapter from tools/inventory/ds.txt and holds the shipped
 * text to it; drives the pure rules (dreamscape.mjs) against the book's
 * numbers; reads the workflow for the places the rulings put things; and
 * registers the module against a recording API.
 *
 *   node tools/verify-block2a.mjs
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
const equal = (label, actual, expected) => ok(label, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

/* T — the book, extracted afresh */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ds-b2a-"));
const script = read("tools/content/extract-book-block2a.py")
  .replace("os.path.join(HERE, 'book-text-block2a.json')", JSON.stringify(path.join(tmp, "book.json")))
  .replace("os.path.join(HERE, '..', 'inventory', 'ds.txt')", JSON.stringify(path.join(ROOT, "tools/inventory/ds.txt")));
fs.writeFileSync(path.join(tmp, "x.py"), script);
execFileSync("python3", ["-I", path.join(tmp, "x.py")], { stdio: "pipe" });
const book = JSON.parse(fs.readFileSync(path.join(tmp, "book.json"), "utf8"));
equal("T1 the shipped book text is a fresh extraction", JSON.parse(read("tools/content/book-text-block2a.json")), book);
const shippedText = read("module/block2a-text.mjs");
execFileSync(process.execPath, [path.join(ROOT, "tools/content/build-block2a-text.mjs")], { stdio: "pipe" });
equal("T2 the runtime text is a fresh build", read("module/block2a-text.mjs"), shippedText);
equal("T3 the six actions", Object.keys(book.actions), ["testTheDream", "shapeTheDream", "resistShaping", "discernDreamLaw", "wakeYourself", "followTheDream"]);
ok("T4 every checked action has its five rows", ["testTheDream", "shapeTheDream", "discernDreamLaw", "wakeYourself", "followTheDream"].every((k) => Object.keys(book.actions[k].outcomes).length === 5));
ok("T5 Nightmare Backlash's five rows", Object.keys(book.ladders.nightmareBacklash.outcomes).length === 5);

const R = await import(pathToFileURL(path.join(ROOT, "module/dreamscape.mjs")).href);
const { BOOK_B2A } = await import(pathToFileURL(path.join(ROOT, "module/block2a-text.mjs")).href);
const words = (s) => String(s).replace(/\*\*/g, "");
const sec = (h) => book.sections[h].map(words).join(" ");

/* B — the numbers, held to the book's own words */
{
  const stab = sec("DREAMSCAPE STABILITY");
  for (const [k, n] of Object.entries(R.STABILITY)) ok(`B1 Stability ${k} ${n >= 0 ? "+" : ""}${n}`, new RegExp(`${k}[^.]*?\\(${n >= 0 ? "\\+" : "−|-"}${Math.abs(n)}\\)`, "i").test(stab), stab.slice(0, 200));
  const shape = book.actions.shapeTheDream.text.map(words).join(" ");
  for (const [k, s] of Object.entries(R.SCALES)) ok(`B2 scale ${s.label} +${s.modifier}`, shape.includes(`${s.label} (+${s.modifier})`));
  ok("B3 Fundamental is Authority's only", /Only a creature possessing Dream Authority may attempt a Fundamental change/.test(shape) && R.SCALES.fundamental.authorityOnly === true && !R.SCALES.major.authorityOnly);
  const p0 = R.normaliseProfile({ enabled: true, name: "House", level: 5, stability: "rigid" });
  equal("B4 the Dreamscape DC is its Level DC", R.dreamscapeDC(p0), 15);
  equal("B5 or the DC the effect sets", R.dreamscapeDC(R.normaliseProfile({ enabled: true, level: 5, dcOverride: 19 })), 19);
  equal("B6 Shape the Dream's DC: DC + Stability + scale", R.shapeDC(p0, "major", []), { modified: 22, resisted: null, dc: 22 });
  equal("B7 Resist Shaping: the higher of the modified DC or the Mental Focus DC", R.shapeDC(p0, "subtle", [21, 19]), { modified: 17, resisted: 21, dc: 21 });
  equal("B8 a lower resisting DC changes nothing", R.shapeDC(p0, "major", [18]), { modified: 22, resisted: null, dc: 22 });
  equal("B9 a Mental Focus DC is 10 + the total", R.skillDC(7), 17);
  ok("B10 Resist Shaping's DC, in the book's words", /A skill DC is 10 \+ your total modifier for that skill/.test(book.actions.resistShaping.text.join(" ")));
  equal("B11 Fundamental refused without Authority", R.shapeRefusal(p0, "fundamental", { authority: false, lucid: true }), "only a creature with Dream Authority may attempt a Fundamental change");
  equal("B12 and allowed with it", R.shapeRefusal(p0, "fundamental", { authority: true, lucid: true }), "");
  ok("B13 not Lucid: refused", /not Lucid/.test(R.shapeRefusal(p0, "subtle", { lucid: false })));
  ok("B14 a profile that forbids shaping refuses it", /cannot be shaped/.test(R.shapeRefusal(R.normaliseProfile({ enabled: true, level: 1, noShaping: true }), "subtle", { lucid: true })));
  const rows = BOOK_B2A.actions.shapeTheDream.outcomes;
  ok("B15 shaping's durations follow the rows", /remains until deliberately changed/.test(rows.critical) && R.shapeDuration("critical").startsWith("until deliberately changed")
    && /10 minutes/.test(rows.success) && R.shapeDuration("success").startsWith("10 minutes")
    && /end of your next turn/.test(rows.partial) && R.shapeDuration("partial").startsWith("until the end of your next turn")
    && R.shapeDuration("failure") === "");
  equal("B16 Authority by name or UUID", [R.holdsAuthority(R.normaliseProfile({ enabled: true, level: 1, authority: "Mira\nActor.x" }), { name: "mira", id: "q", uuid: "Actor.q" }), R.holdsAuthority(R.normaliseProfile({ enabled: true, level: 1, authority: "Actor.x" }), { name: "Z", id: "x", uuid: "Actor.x" }), R.holdsAuthority(R.normaliseProfile({ enabled: true, level: 1, authority: "Mira", noAuthority: true }), { name: "Mira" })], [true, true, false]);
}

/* H — Dream HP */
{
  const hp = sec("DREAM HIT POINTS");
  ok("H0 the book: current HP, normal maximum, temporary HP duplicated", /Dream HP begins equal to the creature's current physical HP/.test(hp) && /Maximum Dream HP equals the creature's normal maximum HP/.test(hp) && /Temporary HP are duplicated/.test(hp));
  equal("H1 Dream HP at entry", R.dreamHPAtEntry({ value: 18, max: 30, temp: 5 }), { hp: 18, max: 30, temp: 5 });
  equal("H2 a blow meets Dream Temporary HP first", R.dreamDamage({ hp: 18, temp: 5 }, 8), { hp: 15, temp: 0, absorbed: 5, taken: 3, defeated: false });
  equal("H3 0 Dream HP is Dream Defeat", R.dreamDamage({ hp: 4, temp: 0 }, 9), { hp: 0, temp: 0, absorbed: 0, taken: 9, defeated: true });
  equal("H4 healing restores Dream HP to the maximum", R.dreamHeal({ hp: 25, max: 30 }, 9), { hp: 30, healed: 5 });
  ok("H5 Dream Defeat: no Dying, physical HP unchanged", /does not gain the normal Dying condition/.test(sec("DREAM DEFEAT")) && /Its physical HP are unchanged/.test(sec("DREAM DEFEAT")));
}

/* N — Nightmare Backlash */
{
  const rows = BOOK_B2A.ladders.nightmareBacklash.outcomes;
  equal("N1 Critical: nothing", R.backlashPlan("critical", 5), { formula: "", frightened: 0, fatigued: 0 });
  equal("N2 Success: the Level", R.backlashPlan("success", 5), { formula: "5", frightened: 0, fatigued: 0 });
  equal("N3 Partial: 1d6 + Level, Frightened 1", R.backlashPlan("partial", 5), { formula: "1d6 + 5", frightened: 1, fatigued: 0 });
  equal("N4 Failure: 2d6 + Level, Frightened 2, Fatigued +1", R.backlashPlan("failure", 5), { formula: "2d6 + 5", frightened: 2, fatigued: 1 });
  equal("N5 Fumble: 2d6 + twice the Level, Frightened 3, Fatigued +1", R.backlashPlan("fumble", 5), { formula: "2d6 + 10", frightened: 3, fatigued: 1 });
  ok("N6 the plans read the rows", /mental damage equal to the Dreamscape's Level/.test(rows.success) && /1d6 \+ the Dreamscape's Level/.test(rows.partial) && /Frightened 1/.test(rows.partial)
    && /2d6 \+ the Dreamscape's Level/.test(rows.failure) && /Frightened 2/.test(rows.failure) && /increases by 1/.test(rows.failure)
    && /2d6 \+ twice the Dreamscape's Level/.test(rows.fumble) && /Frightened 3/.test(rows.fumble));
  equal("N7 a Heroic reads as the Critical, a Blunder as the Fumble", [R.bookDegree({ key: "heroic" }), R.bookDegree("blunder"), R.bookDegree("success")], ["critical", "fumble", "success"]);
}

/* W — waking, projection, Laws */
{
  const plain = R.normaliseProfile({ enabled: true, level: 3 });
  const binding = R.normaliseProfile({ enabled: true, level: 3, properties: ["binding"] });
  equal("W1 Wake Yourself is automatic in an ordinary Dreamscape", R.wakeOutcome(plain), { escapes: true, automatic: true });
  equal("W2 Binding: a Success escapes", R.wakeOutcome(binding, "success").escapes, true);
  equal("W3 Binding: a Partial stays, +2 next time", [R.wakeOutcome(binding, "partial").escapes, R.wakeOutcome(binding, "partial").retryBonus], [false, true]);
  equal("W4 Binding: a Fumble locks it out", R.wakeOutcome(binding, "fumble").lockedOut, true);
  ok("W5 the book: automatic unless Binding", /automatically succeeds\. If the Dreamscape has the Binding property, attempt a Will saving throw/.test(book.actions.wakeYourself.text.join(" ")));
  equal("W6 a projection holds on Success or better only", ["heroic", "critical", "success", "partial", "failure", "fumble"].map(R.projectionHolds), [true, true, true, false, false, false]);
  ok("W7 the book: Success or better maintains it", /On a Success or better, the projection is maintained\. On a Partial or worse, the projection ends/.test(sec("PROJECTED ENTRY & INTERRUPTION")));
  const laws = R.normaliseProfile({ enabled: true, level: 1, laws: [{ text: "A", discoveredBy: ["x"] }, "B", "C"] });
  equal("W8 a Critical reveals two Laws, a Success one", [R.lawsRevealed("critical"), R.lawsRevealed("success"), R.lawsRevealed("partial")], [2, 1, 0]);
  equal("W9 the next undiscovered Laws", R.nextLaws(laws, "x", 2), [1, 2]);
  equal("W10 or all remaining when fewer", R.nextLaws(laws, "y", 5), [0, 1, 2]);
  equal("W11 the sheet: Test while not Lucid; Shape and Discern while Lucid; Wake while Lucid and not physical",
    [R.showsTest({ lucid: false }), R.showsTest({ lucid: true }), R.showsLucid({ lucid: true }), R.showsWake({ lucid: true, entry: "physical" }), R.showsWake({ lucid: true, entry: "mental" }), R.showsTest(null)],
    [true, false, true, false, true, false]);
  equal("W12 dream-only conditions, not for a physical entrant", [R.dreamOnlyEffects({ entry: "mental" }), R.dreamOnlyEffects({ entry: "projected" }), R.dreamOnlyEffects({ entry: "physical" })], [true, true, false]);
  ok("W13 the book: conditions made only in the dream end", /conditions created purely within the Dreamscape end when the creature leaves it/.test(sec("CONDITIONS ON WAKING")));
  equal("W14 not a Dreamscape: no profile", R.normaliseProfile({ enabled: false, name: "X", level: 2 }), null);
}

/* F — the workflow puts things where the rulings said */
const wf = strip(read("module/dreamscape-workflow.mjs"));
{
  ok("F1 Q1: the dream token is linked", /actorLink: true, name: dreamTokenName\(actor, state\)/.test(read("module/dreamscape-workflow.mjs")) || /\.\.\.base, \.\.\.at, actorLink: true, name: dreamTokenName/.test(wf));
  ok("F2 the route claims only the dream token", /s\.entry !== "physical" && ctx\?\.tokenUuid && ctx\.tokenUuid === s\.tokenUuid/.test(wf));
  ok("F3 0 Dream HP expels with Dream Defeat", /if \(out\.defeated\) await leaveDreamscape\(actor, \{ defeat: true/.test(wf));
  ok("F4 a Death critical becomes Dream Defeat", /async death\(actor\) \{[\s\S]{0,200}hp: 0, temp: 0[\s\S]{0,200}defeat: true/.test(wf));
  ok("F5 Q6: Dream Defeat of a sleeper denies the rest", /if \(state\.entry === "mental"\) await denyRest\(actor, "Dream Defeat during this sleep"\)/.test(wf) && /restDenied: reason/.test(wf));
  ok("F6 Q6: Backlash denies it too (not on a Critical)", /if \(degree !== "critical"\) await denyRest\(actor, "Nightmare Backlash during this sleep"\)/.test(wf));
  ok("F7 Backlash only in a Nightmare Dreamscape", /if \(hasProperty\(profile, "nightmare"\)\) await nightmareBacklash/.test(wf));
  ok("F8 Backlash's damage is mental, and genuine", /type: "mental"/.test(wf) && /applyTypedDamage\(actor,/.test(wf));
  ok("F9 Q7: the item refusal is for a dream form only", /if \(!s \|\| s\.entry === "physical"\) return "";/.test(wf));
  ok("F10 ammunition is not deducted", /if \(Number\(next\) < before\) \{[\s\S]{0,200}return false;/.test(wf));
  ok("F11 the body at 0 HP ends the connection", /if \(hp <= 0\) \{\s*await leaveDreamscape\(actor/.test(wf));
  ok("F12 Q5: the projection save is the effect's DC, else the Dreamscape's", /const dc = Number\(state\.projectionDC \?\? dreamscapeDC\(profile\)\);/.test(wf));
  ok("F12b Q5 confirmed: a projecting body is Flat-Footed, after the dream state exists", (() => { const at = wf.indexOf('key: "flatFooted", label: "Flat-Footed"'); return at > 0 && at > wf.indexOf("await setState(actor, state);") && at < wf.indexOf("async function leaveDreamscapeHere"); })());
  ok("F13 the body's own blows only, by the core's token", /if \(!state \|\| state\.entry === "physical" \|\| !\(amount > 0\) \|\| routed\) return;/.test(wf) && /if \(tokenUuid && tokenUuid === state\.tokenUuid\) return;/.test(wf));
  ok("F13b one sleep, one lost rest", /if \(Array\.from\(actor\.effects \?\? \[\]\)\.some\(\(e\) => e\.flags\?\.\[SYSTEM_ID\]\?\.restDenied\)\) return;/.test(wf));
  ok("F14 dream-only conditions are marked while dreaming and removed on leaving", /setFlag\(MODULE_ID, DREAM_MADE_FLAG, true\)/.test(wf) && /getFlag\?\.\(MODULE_ID, DREAM_MADE_FLAG\)/.test(wf));
  ok("F15 Resist Shaping is asked before the roll", wf.indexOf('"Resist Shaping",') > 0 && wf.indexOf('"Resist Shaping",') < wf.indexOf("const rollIt = () => helpers().rollCheck(")); // re-anchored at 0.13.0 (Block 9b's options); at 0.15.0 (the Archivist's Last Word's title)
  ok("F16 Authority's +2 and Aelun's +1 on Shape the Dream", /label: "Dream Authority", value: 2, type: "circumstance"/.test(wf) && /label: "Aelun", value: 1, type: "racial"/.test(wf));
  ok("F17 Wakeful Mind's +2 on Wake Yourself and Backlash", (wf.match(/label: "Wakeful Mind", value: 2, type: "circumstance"/g) ?? []).length === 2);
  ok("F18 Wakeful Mind shortens the Fumble's lockout", /wakeful \? untilNextTurnEnd\(\) : \{ at: worldTime\(\) \+ 60 \}/.test(wf));
  ok("F19 Q2: no player Enter button; the GM's panel and the API", /export async function openPanel\(\) \{\s*if \(!game\.user\.isGM\) return;/.test(wf));
  ok("F20 Q3: an Open Exit Region expels a dream form", /leaveDreamscapeHere\(actor, \{ reason: `\$\{actor\.name\} leaves through/.test(wf));
  ok("F21 Q4: the change itself is the GM's", /The GM makes the change on the map\./.test(wf));
  ok("F22 tokens are made and removed on the GM's client", /export async function asGM\(op, data\) \{\s*if \(game\.user\.isGM\) return GM_OPS\[op\]\(data\);/.test(wf));
  // RE-SCOPED AT 0.8.0: Test the Dream's AP is "" for Block 7a's free test (Lucid Instinct, Lucid Guide), "1" otherwise.
  ok("F22b a cancelled dialog refunds its AP", /await refundActionCost\(actor, apCost\);/.test(wf) && (wf.match(/, actor, "[12]"\);/g) ?? []).length === 0 && /, actor, opts\.apCost \?\? "2"\);/.test(wf) && /actor, extra \? "" : "1"\);/.test(wf));
  ok("F23 a requirement refuses before AP is spent", /export function onActionAttempt\(attempt\)/.test(wf) && /Hooks\.on\("trgPrimeActionAttempt", \(attempt\) => onActionAttempt\(attempt\)\);/.test(read("scripts/dreams-and-shadows.mjs")));
  ok("F24 Dream Awareness: Lucid on entry, +1 on Discern and Follow", /Boolean\(own\(actor, "Dream Awareness"\)\)/.test(wf) && (wf.match(/label: "Dream Awareness", value: 1, type: "racial"/g) ?? []).length === 2);
  ok("F25 Lucid Awakening (Q8): any failed save in a Dreamscape", /if \(dreamscape\) return true;/.test(read("module/block1-automations.mjs")));
}

/* G — registration */
{
  const calls = [];
  const api = new Proxy({}, { get: (t, name) => (...args) => { calls.push([name, ...args]); return true; } });
  const { registerContent } = await import(pathToFileURL(path.join(ROOT, "module/registration.mjs")).href);
  registerContent(api, "trg-dreams-and-shadows");
  const called = (n) => calls.filter((c) => c[0] === n);
  const basics = called("registerBasicActions").flatMap((c) => c[1]);
  equal("G1 four Dream actions on the Actions tab", basics.map((a) => a.key), ["dsTestTheDream", "dsShapeTheDream", "dsDiscernDreamLaw", "dsWakeYourself"]);
  ok("G2 each with a shownWhen and the book's text", basics.every((a) => typeof a.shownWhen === "function" && a.description && a.requirements && a.checkType === "none"));
  equal("G3 AP as printed", basics.map((a) => a.apCost), ["1", "2", "1 minute", "1"]);
  ok("G4 out of a Dreamscape they are not shown", basics.every((a) => a.shownWhen({ getFlag: () => null }) === false));
  // RE-SCOPED AT 0.8.0: Block 7a adds the Detached Shadow's damage route; the dream form's is first.
  equal("G5 the damage route and the item refusal", [called("registerDamageRoute").map((c) => c[1]).filter((k) => k !== "ds-detached-shadow"), called("registerItemUseRefusal").map((c) => c[1])], [["ds-dream-form"], ["ds-dream-form"]]);
  const route = called("registerDamageRoute")[0][2];
  ok("G6 the route answers all four", ["claims", "damage", "heal", "death"].every((k) => typeof route[k] === "function"));
  ok("G7 the route claims nothing outside a dream", route.claims({ getFlag: () => null }, { tokenUuid: "x" }) === false);
  ok("G8 and claims the dream token", route.claims({ getFlag: () => ({ sceneId: "s", entry: "mental", tokenUuid: "T" }) }, { tokenUuid: "T" }) === true
    && route.claims({ getFlag: () => ({ sceneId: "s", entry: "mental", tokenUuid: "T" }) }, { tokenUuid: "B" }) === false
    && route.claims({ getFlag: () => ({ sceneId: "s", entry: "physical", tokenUuid: "T" }) }, { tokenUuid: "T" }) === false);
}

/* M — the manifest */
{
  const manifest = JSON.parse(read("module.json"));
  const v = (x) => String(x ?? "").split(".").map(Number);
  const atLeast = (x, y) => { const a = v(x), b = v(y); for (let i = 0; i < 3; i++) { if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0); } return true; };
  ok("M1 the version is 0.2.0 or later", atLeast(manifest.version, "0.2.0"), manifest.version);
  ok("M2 the core it needs is 3.721.46 or later", atLeast(manifest.relationships.systems[0].compatibility.minimum, "3.721.46"), manifest.relationships.systems[0].compatibility.minimum);
}

if (failures.length) {
  console.log(`verify-block2a: ${checks} checks — ${failures.length} FAILED`);
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`verify-block2a: ${checks} checks — all green.`);
