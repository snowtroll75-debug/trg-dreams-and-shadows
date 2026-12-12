/**
 * Block 2b's content (Chapter 7): the two sample Psychic Disturbances as core
 * perils, and the False Perception reference journal. Every sentence is the
 * book's, read from book-text-block2b.json; nothing is retyped here except the
 * labels and the Dreams & Shadows profile fields that drive the automation.
 */
import fs from "node:fs";

const book = JSON.parse(fs.readFileSync(new URL("./book-text-block2b.json", import.meta.url), "utf8"));
const sec = (h) => book.sections[h] ?? [];
const plain = (s) => String(s).replace(/\*\*/g, "").replace(/(^|[^*])\*([^*]+)\*/g, "$1$2").trim();
const field = (h, name) => plain((sec(h).find((l) => l.startsWith(`**${name}:**`)) ?? "").replace(`**${name}:**`, ""));
const prose = (h) => sec(h).filter((l) => !/^\*\*[A-Za-z/]+:\*\*/.test(l) && !/^\*\*(Critical|Success|Partial|Failure|Fumble)\*\*/.test(l)).map(plain);
const html = (lines) => lines.map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("\n");
const rows = (h) => sec(h).filter((l) => /^\*\*(Critical|Success|Partial|Failure|Fumble)\*\*/.test(l)).map(plain);
const last = (lines, re) => lines.find((l) => re.test(l)) ?? "";

const LA = "SAMPLE DISTURBANCE: THE LAST ARGUMENT";
const QR = "SAMPLE DISTURBANCE: THE QUIET ROOM";
const laProse = prose(LA), riseProse = prose("RISING HOSTILITY"), qrProse = prose(QR);
const interference = prose("MENTAL INTERFERENCE"), other = prose("THE OTHER THOUGHT");

function peril({ _id, name, level, traits, notes, biography, peril: pr, disturbance }) {
  return {
    _id, name, type: "npc", img: "icons/svg/aura.svg",
    system: {
      identity: { level, size: "medium" },
      details: { traits, biography },
      combat: { initiative: { other: 0 } },
      gm: {
        role: "Psychic Disturbance",
        notes,
        peril: {
          enabled: true, detection: "", disable: "", successes: 1, onDisable: "suppressed", suppressFor: "", state: "armed",
          actionType: "reaction", trigger: "", effectText: "", routine: "", anchor: "", resolution: "", reset: "",
          disableBonuses: "", spiritPresence: false, noBody: true, automation: "", ...pr
        }
      }
    },
    prototypeToken: { name, actorLink: false, disposition: 0, displayName: 20, texture: { src: "icons/svg/aura.svg" } },
    items: [], effects: [], folder: null, sort: 0, ownership: { default: 0 },
    flags: { "trg-dreams-and-shadows": { disturbance } }
  };
}

const laResolution = last(riseProse, /^Resolution:/).replace(/^Resolution:\s*/, "");
const laInvestigation = last(riseProse, /^Sense Magic/);
const LAST_ARGUMENT = peril({
  _id: "DsLastArgument01",
  name: "The Last Argument",
  level: Number(field(LA, "Level")),
  traits: field(LA, "Traits"),
  notes: html([`Level ${field(LA, "Level")} Psychic Disturbance (Dreams & Shadows, Chapter 7). Its DC is ${Number(field(LA, "Level")) + 10}.`, `Rising Hostility: target the two creatures (the one who openly contradicted, and the one contradicted) and press Trigger. Whether 10 minutes have passed and whether a contradiction happened are yours to judge.`]),
  biography: html([...laProse.filter((l) => !/^Resolution:/.test(l))]),
  peril: {
    detection: laInvestigation,
    trigger: riseProse[0],
    effectText: rows("RISING HOSTILITY").join("\n"),
    resolution: laResolution,
    reset: "Immediately: each further open contradiction triggers it again.",
    automation: "ds-rising-hostility"
  },
  disturbance: {
    types: field(LA, "Type").split(/,\s*/), traits: field(LA, "Traits"), tradition: field(LA, "Tradition"), area: field(LA, "Area"),
    persistence: field(LA, "Persistence").toLowerCase(), active: true,
    manifestation: laProse.slice(1, 3).join(" "), investigation: laInvestigation, resolution: laResolution
  }
});

const qrResolution = last(other, /^Resolution:/).replace(/^Resolution:\s*/, "");
const radius = Number((field(QR, "Area").match(/(\d+)-foot radius/) ?? [])[1] ?? 0);
const QUIET_ROOM = peril({
  _id: "DsQuietRoom00001",
  name: "The Quiet Room",
  level: Number(field(QR, "Level")),
  traits: field(QR, "Traits"),
  notes: html([`Level ${field(QR, "Level")} Psychic Disturbance (Dreams & Shadows, Chapter 7). Its DC is ${Number(field(QR, "Level")) + 10}.`, `Applied automatically while it is armed: the -2 circumstance penalty to Concentrate and Mental actions for any creature within ${radius} feet of its token, and the Other Thought on a Fumble. Telepathic range is yours to halve. When the chair is destroyed, use the Dreamscapes & Shadescape panel's "Make ticked disturbances Fading".`]),
  biography: html(qrProse),
  peril: {
    actionType: "",
    effectText: [...interference, ...other.filter((l) => !/^Resolution:/.test(l))].join("\n"),
    resolution: qrResolution,
    reset: "It does not reset: it is continuous."
  },
  disturbance: {
    types: field(QR, "Type").split(/,\s*/), traits: field(QR, "Traits"), tradition: field(QR, "Tradition"), area: field(QR, "Area"),
    radiusFeet: radius, persistence: field(QR, "Persistence").toLowerCase(), active: true,
    manifestation: qrProse[0], resolution: qrResolution,
    interference: -2, otherThought: (other[0].match(/“([^”]+)”/) ?? [])[1] ?? "", fadingHours: 24
  }
});

const fpLines = sec("FALSE PERCEPTION & ALTERED REALITY");
const FALSE_PERCEPTION = {
  _id: "DsFalsePercept01",
  name: "False Perception & Altered Reality (GM reference)",
  pages: [{
    _id: "DsFalsePercPage1", name: "What is deceiving them?", type: "text", sort: 0,
    text: { format: 1, content: [
      html(fpLines.filter((l) => !l.startsWith("**") && !l.startsWith("*"))),
      `<table><thead><tr><th>Kind</th><th>Resolved by</th></tr></thead><tbody>${book.table.map((r) => { const m = plain(r).match(/^(.+?\)):\s*(.+)$/); return `<tr><td>${m?.[1] ?? ""}</td><td>${m?.[2] ?? ""}</td></tr>`; }).join("")}</tbody></table>`,
      html(["False Perception in Play", ...prose("FALSE PERCEPTION IN PLAY")]),
      html(["Detecting Magic Is Not Detecting Lies", ...prose("DETECTING MAGIC IS NOT DETECTING LIES")]),
      html(["Contradictory Perception", ...prose("CONTRADICTORY PERCEPTION")])
    ].join("\n") }
  }],
  folder: null, sort: 0, ownership: { default: 0 }, flags: {}
};

export const PACKS_BLOCK2B = [
  { name: "ds-disturbances", type: "Actor", docs: [LAST_ARGUMENT, QUIET_ROOM] },
  { name: "ds-journals", type: "JournalEntry", docs: [FALSE_PERCEPTION] }
];
