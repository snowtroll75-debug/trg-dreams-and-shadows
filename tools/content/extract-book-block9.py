#!/usr/bin/env python3
"""Cut Block 9's text from the book (tools/inventory/ds.txt): Chapter 8's
Grimoire spells, from "### GRIMOIRE SPELLS" to "**SPECIALIST SPELLS**".
Writes tools/content/book-text-block9.json:
  intro                       the chapter's lines before the first spell
  spells[Name] = {pp, traitsLine, lines}   as Block 5 reads specialist spells
  order                       the names in the book's order
Nothing is retyped: every string is a line of the book."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
HEAD = re.compile(r"^\*\*([A-Z][A-Z &'’-]+)\*\*$")
SPELL = re.compile(r"^\*\*([A-Z][A-Z ’'-]+?) PP (\d+)\*\*$")
def idx(pred, start=0):
    return next(i for i in range(start, len(L)) if pred(L[i]))
def title(s):
    return ' '.join(w.capitalize() if w.lower() not in ('of', 'the', 'and', 'a', 'to', 'in', 'from') or i == 0 else w.lower() for i, w in enumerate(s.split()))
c8 = idx(lambda l: l.startswith('# CHAPTER 8'))
g0 = idx(lambda l: l.strip() == '### GRIMOIRE SPELLS', c8)
g1 = idx(lambda l: l.strip() == '**SPECIALIST SPELLS**', g0)
intro = [l.strip() for l in L[c8 + 1:g0] if l.strip() and l.strip() not in ('#', '###')]
out, order, cur = {}, [], None
for raw in L[g0 + 1:g1]:
    l = raw.strip()
    if not l or l in ('#', '###', '##'): continue
    m = SPELL.match(l)
    if m:
        cur = title(m.group(1)); out[cur] = {'pp': int(m.group(2)), 'traitsLine': '', 'lines': []}; order.append(cur); continue
    if cur is None: intro.append(l); continue
    if not out[cur]['traitsLine'] and not out[cur]['lines'] and HEAD.match(l): out[cur]['traitsLine'] = HEAD.match(l).group(1); continue
    out[cur]['lines'].append(l)
with open(os.path.join(HERE, 'book-text-block9.json'), 'w', encoding='utf8') as f:
    json.dump({'intro': intro, 'spells': out, 'order': order}, f, ensure_ascii=False, indent=1)
print(len(order), 'spells')
