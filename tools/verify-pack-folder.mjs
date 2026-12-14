#!/usr/bin/env node
/**
 * verify-pack-folder — the module's compendiums sit in one folder named for
 * the book, like Eldritch Arts, Inner Tempest and Pillars of Faith (Graham,
 * 14 December 2026: "do not have their compendium entries placed in a folder
 * like the other rulebooks, can you please fix this").
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const m = JSON.parse(fs.readFileSync(path.join(ROOT, "module.json"), "utf8"));
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };

const folders = Array.isArray(m.packFolders) ? m.packFolders : [];
const packs = (m.packs ?? []).map((p) => p.name);
const listed = folders.flatMap((f) => f.packs ?? []);
ok("F1 one folder, named for the book, sorted by hand", folders.length === 1 && folders[0].name === "Dreams & Shadows" && folders[0].sorting === "m", JSON.stringify(folders.map((f) => f.name)));
ok("F2 every compendium is in it", packs.every((p) => listed.includes(p)), packs.filter((p) => !listed.includes(p)).join(", "));
ok("F3 and nothing else, each once", listed.length === new Set(listed).size && listed.every((p) => packs.includes(p)), listed.filter((p, i) => !packs.includes(p) || listed.indexOf(p) !== i).join(", "));
ok("F4 the book's order: character options first, then spells, then items", ["races", "heritages", "backgrounds", "classes", "abilities", "feats", "spells"].map((k) => listed.findIndex((p) => p.endsWith(`-${k}`))).every((i, n, a) => i === n && (n === 0 || i > a[n - 1])));

if (failures.length) { console.log(`verify-pack-folder: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-pack-folder: OK — ${checks} checks.`);
