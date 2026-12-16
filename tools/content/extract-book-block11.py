#!/usr/bin/env python3
"""
Dreams & Shadows Block 11 (0.15.0): Chapter 9's magical items, read from the
book (tools/inventory/ds.md) into tools/content/book-text-block11.json.

Each entry: name (as printed), traits, level, price, usage, weight, activate
(the whole printed Activate line, Trigger and Frequency included), flavour
(the italic line), stats (a specific item's statistics line) and paragraphs
(the rules text, in order). Section introductions are kept apart as `notes`.

Audit and rulings: docs/blocks/BLOCK11_AUDIT.md.
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
L = (ROOT / "tools/inventory/ds.md").read_text(encoding="utf-8").split("\n")

def find(text, start=0):
    for i in range(start, len(L)):
        if L[i].strip() == text:
            return i
    raise SystemExit(f"not found: {text}")

SECTIONS = [
    ("armourRunes", "### ARMOUR & SHIELD RUNES", "### WEAPON RUNES"),
    ("weaponRunes", "### WEAPON RUNES", "### SPECIFIC ARMOUR & SHIELDS"),
    ("specificArmour", "### SPECIFIC ARMOUR & SHIELDS", "### SPECIFIC WEAPONS"),
    ("specificWeapons", "### SPECIFIC WEAPONS", "### WONDROUS ITEMS"),
    ("wondrous", "### WONDROUS ITEMS", "### CONSUMABLES"),
    ("consumables", "### CONSUMABLES", "# APPENDIX"),
]

clean = lambda s: re.sub(r"\s+", " ", s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')).strip()
unbold = lambda s: re.sub(r"\*\*", "", s).strip()

def is_heading(lines, i):
    """A heading is a line of capitals followed (after a blank) by a line of capitals in bold: the traits."""
    s = unbold(lines[i])
    if not s or not re.fullmatch(r"[A-Z0-9’'\- ,]+", s) or len(s) < 3:
        return False
    j = i + 1
    while j < len(lines) and not lines[j].strip():
        j += 1
    return j < len(lines) and re.fullmatch(r"\*\*[A-Z ]+\*\*", lines[j].strip()) is not None

def field(line, key):
    m = re.search(r"\*\*" + key + r"\*\*\s*([^;*]+?)(?:;|$)", line)
    return clean(m.group(1)) if m else ""

out = {"notes": {}}
for key, start, end in SECTIONS:
    a = find(start); b = find(end, a + 1)
    lines = L[a + 1:b]
    heads = [i for i in range(len(lines)) if is_heading(lines, i)]
    out["notes"][key] = clean(" ".join(l for l in lines[:heads[0]] if l.strip()))
    entries = []
    for n, h in enumerate(heads):
        block = [l for l in lines[h + 1:(heads[n + 1] if n + 1 < len(heads) else len(lines))] if l.strip()]
        e = {"name": clean(unbold(lines[h])), "traits": unbold(block[0]), "level": 0, "price": 0, "usage": "", "weight": "",
             "activate": "", "flavour": "", "stats": "", "paragraphs": []}
        for line in block[1:]:
            s = line.strip()
            if s.startswith("**Level**"):
                e["level"] = int(re.search(r"\*\*Level\*\*\s*(\d+)", s).group(1))
                e["price"] = int(re.search(r"\*\*Price\*\*\s*([\d,]+)", s).group(1).replace(",", ""))
            elif s.startswith("**Usage**"):
                e["usage"] = field(s, "Usage"); e["weight"] = field(s, "Weight")
            elif s.startswith("**Activate**"):
                e["activate"] = clean(unbold(s)[len("Activate"):])
            elif s.startswith("*") and s.endswith("*") and not s.startswith("**"):
                e["flavour"] = clean(s.strip("*"))
            elif s.startswith("**ACP**") or re.match(r"^[A-Z][\w' ]+; \*\*(AB|DB)\*\*", s):
                e["stats"] = clean(unbold(s))
            else:
                e["paragraphs"].append(clean(s))
        entries.append(e)
    out[key] = entries

(ROOT / "tools/content/book-text-block11.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print({k: len(v) for k, v in out.items() if k != "notes"})
