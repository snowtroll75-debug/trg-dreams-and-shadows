#!/usr/bin/env node
/**
 * verify-release-links — the module publishes from GitHub like the other
 * rulebooks (Graham, 14 December 2026: "set up the auto release as you have
 * done for other modules"). Pushing main runs .github/workflows/release.yml,
 * which refuses a manifest whose links do not name the version; this checks
 * the same before a push.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const m = JSON.parse(fs.readFileSync(path.join(ROOT, "module.json"), "utf8"));
const wf = fs.readFileSync(path.join(ROOT, ".github", "workflows", "release.yml"), "utf8");
const BASE = "https://github.com/snowtroll75-debug/trg-dreams-and-shadows";
let checks = 0;
const failures = [];
const ok = (label, cond, detail = "") => { checks += 1; if (!cond) failures.push(`${label}${detail ? ` — ${detail}` : ""}`); };

ok("L1 the project link", m.url === BASE, m.url);
ok("L2 the manifest is main's module.json", m.manifest === "https://raw.githubusercontent.com/snowtroll75-debug/trg-dreams-and-shadows/main/module.json", m.manifest);
ok("L3 the download names this version", m.download === `${BASE}/releases/download/v${m.version}/trg-dreams-and-shadows.zip`, m.download);
ok("L4 the workflow publishes on a push to main, once per version, from this module", /on:\s*\n\s*push:\s*\n\s*branches: \[main\]/.test(wf) && /gh release view "\$TAG"/.test(wf) && /m\.id !== 'trg-dreams-and-shadows'/.test(wf) && /zip -qr \.\.\/trg-dreams-and-shadows\.zip \./.test(wf));
ok("L5 no zip-upload workflow beside it", !fs.existsSync(path.join(ROOT, ".github", "workflows", "publish.yml")));

if (failures.length) { console.log(`verify-release-links: FAILED ${failures.length} of ${checks}`); for (const f of failures) console.log(`  ✗ ${f}`); process.exit(1); }
console.log(`verify-release-links: OK — ${checks} checks.`);
