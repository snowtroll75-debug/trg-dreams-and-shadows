#!/usr/bin/env python3
"""Cut Block 2b's text from the book (tools/inventory/ds.txt): Chapter 7 from
"The Shadescape" to Chapter 8. Writes tools/content/book-text-block2b.json:
  sections[HEADING]  every line under each bold all-caps heading (the sample
                     disturbances' own headings included)
  table              False Perception's ten rows, as printed
Nothing is retyped: every string is a line of the book."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
start = next(i for i, l in enumerate(L) if l.strip() == '### THE SHADESCAPE')
end = next(i for i in range(start + 1, len(L)) if L[i].startswith('# CHAPTER 8'))
HEAD = re.compile(r"^\*\*([A-Z][A-Z &'’:-]+)\*\*$")
sections, order, current = {}, [], None
for l in (x.strip() for x in L[start:end]):
    if not l: continue
    m = HEAD.match(l)
    if m:
        current = m.group(1); sections[current] = []; order.append(current); continue
    if current: sections[current].append(l)
table = [l for l in sections['FALSE PERCEPTION & ALTERED REALITY'] if re.match(r'^\*\*[A-Z][^*]+\([^)]*\):\*\*', l)]
data = {'order': order, 'sections': sections, 'table': table}
with open(os.path.join(HERE, 'book-text-block2b.json'), 'w', encoding='utf8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print('block2b: %d sections, %d table rows' % (len(sections), len(table)))
