#!/usr/bin/env python3
"""Cut Block 6's text from the book (tools/inventory/ds.txt): Chapter 5's racial
feats. Writes tools/content/book-text-block6.json:
  feats[NAME] = {"heading": the book's heading, "traitsLine": the line under it,
                 "lines": every later line of the feat, in order}
  order       = the names, in the book's order
The heading list comes from the book's own index (tools/inventory/index.json:
type "Racial feat"), so a feat is found by its printed name and nothing is
retyped. Every string is a line of the book."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
start = L.index('## RACIAL FEATS')
end = L.index('## ARCHETYPE FEATS')
body = [l.strip() for l in L[start + 1:end]]

SMALL = {'a', 'an', 'and', 'by', 'for', 'of', 'the', 'to', 'in', 'with', 'i'}
def title(s):
    s = s.replace('**', '').strip()
    words = s.split(' ')
    out = []
    for i, w in enumerate(words):
        low = w.lower()
        if i > 0 and low in SMALL and low != 'i':
            out.append(low)
        elif low == 'i':
            out.append('I')
        else:
            # "BRANCH-RUNNER", "NEEDLE-TOOTHED", "HUNTER’S", "CURIO'S", "SCUTTLE!", "SHADOW,"
            out.append('-'.join(p[:1].upper() + p[1:].lower() for p in w.split('-')))
    return ' '.join(out).replace('’', "'")

# The feat headings: an upper-case line followed by a traits line (bold or not)
# whose words are race names or traits. Checked against the index below.
RACES = {'HUMAN', 'CORVETH', 'GOBLIN', 'HALFLING', 'FELINARIS', 'SOMNARI', 'RHEVANI', 'ELF', 'MIRAKU', 'KORNARGON',
         'KYRAXI', 'NYRINN', 'DWARF', 'GNOME'}
def is_heading(i):
    l = body[i].replace('**', '')
    if not l or l != l.upper() or not re.search('[A-Z]', l) or l.startswith('#'): return False
    if i + 1 >= len(body): return False
    nxt = body[i + 1].replace('**', '').split()
    return bool(nxt) and any(w in RACES for w in nxt) and all(re.fullmatch(r'[A-Z]+', w) for w in nxt)

feats, order = {}, []
i = 0
while i < len(body):
    if is_heading(i):
        name = title(body[i])
        traits = body[i + 1].replace('**', '').strip()
        j = i + 2
        lines = []
        while j < len(body) and not is_heading(j):
            if body[j] and body[j] != '##':
                lines.append(body[j])
            j += 1
        feats[name] = {'heading': body[i].replace('**', '').strip(), 'traitsLine': traits, 'lines': lines}
        order.append(name)
        i = j
    else:
        i += 1

# Checked against the implementation matrix, built from the book's own index (72 racial feats).
norm = lambda n: re.sub(r"[^a-z]", "", n.lower())
matrix = [c[3] for c in ([x.strip() for x in l.split('|')] for l in open(os.path.join(HERE, '..', '..', 'DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md'), encoding='utf8'))
          if len(c) > 5 and c[2].isdigit() and c[4].startswith('Racial feat')]
out = {'feats': feats, 'order': order}
with open(os.path.join(HERE, 'book-text-block6.json'), 'w', encoding='utf8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print(len(order), 'feats; the matrix lists', len(matrix))
missing = [n for n in matrix if norm(n) not in {norm(o) for o in order}]
extra = [n for n in order if norm(n) not in {norm(m) for m in matrix}]
if missing or extra: raise SystemExit(f'matrix differs: missing {missing}, extra {extra}')
