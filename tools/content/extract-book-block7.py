#!/usr/bin/env python3
"""Cut Block 7's text from the book (tools/inventory/ds.txt): Chapter 5's
archetype feats and the abilities they grant, the class feats, and the one
general feat Block 7 builds early (Tongue of Parlay, Graham's Q1).

Writes tools/content/book-text-block7.json:
  entries[KEY] = {"heading": the printed heading, "section": "archetype" |
                  "class" | "general", "traitsLine": the traits line under
                  the heading ("" when the book prints none), "lines": every
                  later line, in order}
  order        = the keys, in the book's order

The headings are the implementation matrix's names (built from the book's own
index), so nothing is found by guesswork and nothing is retyped. The one name
the book uses twice, GHOST ENTRY, is told apart by its section: the
Eaveswalker's ability (archetype section) is keyed "Ghost Entry (ability)"; the
general feat keeps "Ghost Entry" (and is not cut here: Block 8)."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
MATRIX = os.path.join(HERE, '..', '..', 'DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md')

a0 = L.index('## ARCHETYPE FEATS')
c0 = L.index('## CLASS FEATS')
g0 = L.index('## GENERAL FEATS')
g1 = L.index('## WEAPONS')

norm = lambda n: re.sub(r"[^A-Z0-9]", "", n.upper().replace('’', "'"))
rows = [[x.strip() for x in l.split('|')] for l in open(MATRIX, encoding='utf8')]
rows = [c for c in rows if len(c) > 6 and c[1] == '5 Feats' and c[2].isdigit()]
PRINTED = {"Shadow Ethereal": "Shadow Initiate", "Silent Hunt": "Silent Pursuit"}
def printed(name):
    base = re.sub(r"\s*\(.*\)$", "", name).strip()
    return PRINTED.get(base, base), base

# Which names belong to which section.
want = {'archetype': {}, 'class': {}, 'general': {}}
bounds = set()
for c in rows:
    pname, base = printed(c[3])
    kind = c[4]
    if kind.startswith('Archetype feat') or kind.startswith('Feat-granted action'):
        key = 'Ghost Entry (ability)' if base == 'Ghost Entry' else base
        want['archetype'][norm(pname)] = key
        # A class feat may grant an action too (False Trail's Lay False Trail).
        if kind.startswith('Feat-granted action') and base != 'Ghost Entry':
            want['class'][norm(pname)] = key
    elif kind.startswith('Class feat'):
        want['class'][norm(pname)] = base
    elif kind.startswith('General feat'):
        # Every general feat bounds the next; only Tongue of Parlay is cut (Q1).
        bounds.add(norm(pname))
        if base == 'Tongue Of Parlay':
            want['general'][norm(pname)] = 'Tongue of Parlay'

def cut(start, end, section):
    body = [l.strip() for l in L[start + 1:end]]
    names = want[section]
    isHead = lambda l, pool: l and norm(l.replace('**', '')) in pool and l.replace('**', '') == l.replace('**', '').upper()
    stops = [i for i, l in enumerate(body) if isHead(l, set(names) | (bounds if section == 'general' else set()))]
    heads = [i for i in stops if isHead(body[i], names)]
    out = []
    for i in heads:
        n = stops.index(i)
        j = stops[n + 1] if n + 1 < len(stops) else len(body)
        chunk = [l for l in body[i + 1:j] if l and l not in ('##', '## ')]
        key = names[norm(body[i].replace('**', ''))]
        trait = ''
        if chunk and re.fullmatch(r"[A-Z][A-Z\- ]*", chunk[0].replace('**', '').strip()) and not chunk[0].startswith('*') or (chunk and chunk[0].startswith('**') and chunk[0].endswith('**') and re.fullmatch(r"[A-Z\- ]+", chunk[0].strip('*'))):
            trait = chunk[0].replace('**', '').strip()
            chunk = chunk[1:]
        out.append((key, {'heading': body[i].replace('**', '').strip(), 'section': section, 'traitsLine': trait, 'lines': chunk}))
    return out

entries, order = {}, []
for key, e in cut(a0, c0, 'archetype') + cut(c0, g0, 'class') + cut(g0, g1, 'general'):
    if key in entries: raise SystemExit(f'twice: {key}')
    entries[key] = e
    order.append(key)

expected = set(want['archetype'].values()) | set(want['class'].values()) | set(want['general'].values())
missing = sorted(expected - set(entries))
if missing: raise SystemExit(f'not found in the book: {missing}')
with open(os.path.join(HERE, 'book-text-block7.json'), 'w', encoding='utf8') as f:
    json.dump({'entries': entries, 'order': order}, f, ensure_ascii=False, indent=1)
print(len(order), 'entries:', sum(1 for k in order if entries[k]['section'] == 'archetype'), 'archetype section,',
      sum(1 for k in order if entries[k]['section'] == 'class'), 'class,', sum(1 for k in order if entries[k]['section'] == 'general'), 'general')
