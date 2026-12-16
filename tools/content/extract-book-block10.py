#!/usr/bin/env python3
"""
extract-book-block10 — Dreams & Shadows Block 10: Chapter 6, Gear.

Cuts the chapter's four tables and their descriptions from the converted
book (tools/inventory/ds.md) into tools/content/book-text-block10.json.
Nothing is retyped: every name, statistic and sentence is the book's.

  weapons   11 rows + "WEAPON DESCRIPTIONS"
  armour     3 rows + "ARMOUR DESCRIPTIONS" and the Discreet trait
  gear      20 rows + their section descriptions
  poisons   50 entries (traits, level, price, usage, activation, the
            description paragraphs and the stage line, as printed)

Audit and rulings: docs/blocks/BLOCK10_AUDIT.md.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
L = (ROOT / "tools/inventory/ds.md").read_text(encoding="utf-8").split("\n")

def find(text, start=0):
    return next(i for i in range(start, len(L)) if L[i].strip() == text)

CH6 = find("# CHAPTER 6 - GEAR")
CH7 = next(i for i in range(CH6, len(L)) if L[i].startswith("# CHAPTER 7"))
plain = lambda s: re.sub(r"\*\*|\\", "", s).strip()
cells = lambda row: [plain(c) for c in row.strip().strip("|").split("|")]

def table(header_text, start):
    """The rows of the markdown table whose bold header cell reads header_text."""
    i = next(k for k in range(start, CH7) if L[k].strip().startswith(f"| **{header_text}**"))
    rows = []
    k = i + 3  # title row, separator, column-name row
    while k < CH7 and L[k].strip().startswith("|"):
        rows.append(cells(L[k]))
        k += 1
    return rows, k

def headed_paragraphs(start, stop, names):
    """name (upper case, as headed in the book) -> the paragraphs under its heading."""
    out = {}
    keys = {re.sub(r"[^A-Z]", "", n.upper()): n for n in names}
    current = None
    for k in range(start, stop):
        raw = L[k].strip()
        head = re.sub(r"[^A-Z]", "", plain(raw).split("(")[0].upper())
        if head in keys and plain(raw).upper() == plain(raw):
            current = keys[head]
            out[current] = []
            continue
        if not raw or raw.startswith("#") or raw.startswith("<img"):
            if raw.startswith("#"):
                current = None
            continue
        if current and plain(raw).upper() == plain(raw) and len(plain(raw)) > 3 and not re.search(r"[a-z]", plain(raw)):
            current = None  # another (unlisted) heading
            continue
        if current:
            out[current].append(plain(raw))
    return out

# ---- weapons -----------------------------------------------------------
WSEC = find("## WEAPONS", CH6)
wrows, wend = table("WEAPONS", WSEC)
weapons = []
for r in wrows:
    m = re.match(r"(.+?) \((Simple|Martial|Exotic)\)$", r[0])
    dmg = re.match(r"(\d*d\d+) ([PSB])$", r[3])
    weapons.append({
        "name": m.group(1), "category": m.group(2), "price": r[1], "level": int(r[2]),
        "damage": dmg.group(1), "damageType": {"P": "piercing", "S": "slashing", "B": "bludgeoning"}[dmg.group(2)],
        "size": r[4], "fumbleDC": int(r[5]), "weight": r[6], "group": r[7], "traits": r[8]
    })
ASEC = find("## ARMOUR", wend)
wdesc = headed_paragraphs(wend, ASEC, [w["name"] for w in weapons])

# ---- armour ------------------------------------------------------------
arows, aend = table("ARMOUR", ASEC)
armour = []
for r in arows:
    armour.append({"name": r[0], "level": int(r[1]), "price": r[2], "acp": int(r[3]), "maxDex": int(r[4]), "dr": int(r[5]),
                   "hp": int(r[6]), "speed": int(r[7]), "weight": r[8], "traits": "" if r[9] in ("-", "") else r[9]})
GSEC = find("## GEAR", aend)
adesc = headed_paragraphs(aend, GSEC, [a["name"] for a in armour] + ["Discreet Armour"])
acat = {}
for k in range(aend, GSEC):
    m = re.match(r"^([A-Z' ]+) \((LIGHT|MEDIUM|HEAVY)\)$", L[k].strip())
    if m:
        acat[m.group(1).title()] = m.group(2).title()
for a in armour:
    a["category"] = acat[a["name"]]

# ---- gear --------------------------------------------------------------
grows, gend = table("GEAR", GSEC)
gear = [{"name": r[0], "price": r[1], "size": r[2], "level": int(r[3]), "weight": r[4], "summary": r[5]} for r in grows]
ALC = find("## ALCHEMICAL ITEMS", gend)
gdesc = headed_paragraphs(gend, ALC, [g["name"] for g in gear])

# ---- poisons -----------------------------------------------------------
TRAIT = re.compile(r"^ALCHEMICAL CONSUMABLE (INGESTED|INJURY|CONTACT|INHALED) POISON$")
poisons = []
k = ALC
while k < CH7:
    if k + 2 < CH7 and TRAIT.match(L[k + 2].strip()) and L[k].strip():
        name, traits = L[k].strip(), L[k + 2].strip()
        body = []
        j = k + 3
        while j < CH7 and not (j + 2 < CH7 and TRAIT.match(L[j + 2].strip()) and L[j].strip()):
            if L[j].strip():
                body.append(L[j].strip())
            j += 1
        fields = {}
        paras, stages, notes = [], "", []
        for line in body:
            m = re.match(r"\*\*(Level|Price|Usage|Activate)\*\* (.*)$", line)
            if m:
                fields[m.group(1)] = m.group(2).strip()
            elif line.startswith("**Incubation**"):
                stages = plain(line)
            elif line.startswith("**Design Note.**"):
                notes.append(plain(line))  # the book's note to the reader, not this poison's text
            elif line == "#":
                continue  # a stray mark in the docx (audit F9)
            else:
                paras.append(plain(line))
        poisons.append({"name": name, "traits": traits, "level": int(fields["Level"]), "price": fields["Price"],
                        "usage": fields["Usage"], "activate": fields["Activate"], "description": paras, "stages": stages,
                        "bookNotes": notes})
        k = j
        continue
    k += 1

out = {
    "source": "TRG Prime: Dreams & Shadows V1.4, Chapter 6",
    "weapons": [{**w, "description": wdesc.get(w["name"], [])} for w in weapons],
    "armour": [{**a, "description": adesc.get(a["name"], [])} for a in armour],
    "discreet": adesc.get("Discreet Armour", []),
    "gear": [{**g, "description": gdesc.get(g["name"], [])} for g in gear],
    "poisons": poisons,
}
(ROOT / "tools/content/book-text-block10.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"extract-book-block10: {len(out['weapons'])} weapons, {len(out['armour'])} armour, {len(out['gear'])} gear, {len(out['poisons'])} poisons")
