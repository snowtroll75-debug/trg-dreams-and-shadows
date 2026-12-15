#!/usr/bin/env python3
"""Cut Block 8's text from the book (tools/inventory/ds.txt): the 16 general
feats of Chapter 5 not built earlier. Nine were built in Block 1 as background
feats and Tongue of Parlay in Block 7a; every one of the 26 still bounds the
next, so nothing is cut short.

Writes tools/content/book-text-block8.json, shaped as book-text-block7.json:
  entries[KEY] = {"heading", "section": "general", "traitsLine", "lines"}
  order        = the keys, in the book's order"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
g0 = L.index('## GENERAL FEATS')
g1 = next(i for i in range(g0, len(L)) if L[i].startswith('# CHAPTER 6'))

norm = lambda n: re.sub(r"[^A-Z0-9]", "", n.upper().replace('’', "'"))
BUILD = ["Ambush Position", "Break Contact", "Crowd Ghost", "Eyes Behind You", "Ghost Entry", "Measured Dose",
         "Persuasive Linguist", "Poisoner's Hand", "Quiet Camp", "Refined Toxin", "Silent Hands", "Specialist Forgery",
         "Tail the Mark", "Under Their Nose", "Universal Speaker", "Unmoving Shadow"]
BUILT = ["Case the Site", "Dead Drop", "Dream Analyst", "Fine Mechanisms", "Mapmaker's Eye", "Prepared Expedition",
         "Rumour Network", "Seam Sense", "Wakeful Mind", "Tongue of Parlay"]
want = {norm(n): n for n in BUILD}
bounds = set(want) | {norm(n) for n in BUILT}

body = [l.strip() for l in L[g0 + 1:g1]]
isHead = lambda l, pool: bool(l) and norm(l.replace('**', '')) in pool and l.replace('**', '') == l.replace('**', '').upper()
stops = [i for i, l in enumerate(body) if isHead(l, bounds)]
if len(stops) != 26: raise SystemExit(f'expected 26 general feat headings, found {len(stops)}')
entries, order = {}, []
for n, i in enumerate(stops):
    if not isHead(body[i], want): continue
    j = stops[n + 1] if n + 1 < len(stops) else len(body)
    chunk = [l for l in body[i + 1:j] if l and l not in ('##', '## ')]
    trait = ''
    if chunk and re.fullmatch(r"[A-Z][A-Z\- ]*", chunk[0].replace('**', '').strip()):
        trait = chunk[0].replace('**', '').strip()
        chunk = chunk[1:]
    key = want[norm(body[i].replace('**', ''))]
    entries[key] = {'heading': body[i].replace('**', '').strip(), 'section': 'general', 'traitsLine': trait, 'lines': chunk}
    order.append(key)
missing = sorted(set(BUILD) - set(entries))
if missing: raise SystemExit(f'not found: {missing}')
with open(os.path.join(HERE, 'book-text-block8.json'), 'w', encoding='utf8') as f:
    json.dump({'entries': entries, 'order': order}, f, ensure_ascii=False, indent=1)
print(len(order), 'general feats cut')
