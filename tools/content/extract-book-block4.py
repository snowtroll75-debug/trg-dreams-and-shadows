#!/usr/bin/env python3
"""Cut Block 4's text from the book (tools/inventory/ds.txt): the Dilettante and
the Nightblade (Chapter 3). Writes tools/content/book-text-block4.json:
  <Class>.sections[HEADING]   the lines under each heading before the abilities
  <Class>.abilities[NAME]     {traitsLine, text: [...]}, in the book's order
  <Class>.order               ability names in order
  <Class>.table               twenty rows [bab, bdb, fort, ref, will, bonusFeats, casterLevel, pp, bsb]
Nothing is retyped: every string is a line of the book."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
HEAD = re.compile(r"^\*\*([A-Z][A-Z &'’-]+)\*\*$")
TRAITS = re.compile(r"^\*\*((?:FOCUS|MOVEMENT|CONCENTRATE|MENTAL|MANIPULATE)(?: (?:FOCUS|MOVEMENT|CONCENTRATE|MENTAL|MANIPULATE))*)\*\*$")
ROW = re.compile(r"^\|\s*(\d+)(?:st|nd|rd|th)\s*\|(.+)\|\s*$")

def cut(name, stop):
    start = next(i for i, l in enumerate(L) if l.strip() == '## ' + name)
    end = next(i for i in range(start + 1, len(L)) if L[i].startswith(stop))
    return [l.strip() for l in L[start + 1:end] if l.strip()]

def title(s):
    return ' '.join(w.capitalize() if w.lower() not in ('of', 'the') or i == 0 else w.lower() for i, w in enumerate(s.split()))

def parse(lines):
    sections, abilities, order, table = {}, {}, [], []
    mode, current = 'sections', None
    for l in lines:
        r = ROW.match(l)
        if r:
            cells = [c.strip().replace('\\-', '0') for c in r.group(2).split('|')]
            table.append([int(c or 0) for c in cells[:9]])
            continue
        if l.startswith('|'): continue
        m = HEAD.match(l)
        if m and not TRAITS.match(l):
            h = m.group(1)
            if h == 'CLASS ABILITIES': mode = 'intro'; sections[h] = []; current = h; continue
            if h in ('BONUS FEATS', 'MAGICAL TRADITION', 'ECLECTIC MAGIC', 'CANTRIPS', 'MAGICAL ABILITY SCORE'): mode = 'sections'
            if mode == 'sections': sections[h] = []; current = h
            else:
                mode = 'abilities'; current = title(h); abilities[current] = {'traitsLine': '', 'text': []}; order.append(current)
            continue
        if mode == 'abilities':
            t = TRAITS.match(l)
            if t and not abilities[current]['text']: abilities[current]['traitsLine'] = t.group(1)
            else: abilities[current]['text'].append(l)
        elif current: sections[current].append(l)
    return {'sections': sections, 'abilities': abilities, 'order': order, 'table': table}

data = {'Dilettante': parse(cut('DILETTANTE', '## EXPLORER')), 'Nightblade': parse(cut('NIGHTBLADE', '## MINDWEAVER'))}
with open(os.path.join(HERE, 'book-text-block4.json'), 'w', encoding='utf8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
for k, v in data.items(): print(k, len(v['table']), v['order'], list(v['sections']))
