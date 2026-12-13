#!/usr/bin/env python3
"""Cut Block 5's text from the book (tools/inventory/ds.txt): the Mindweaver with
its Psychic Awakenings and Psychic Surge table (Chapter 3), the Appendix's
Mindweaver Undying Table, and Chapter 8's specialist spells with Warp Space.
Writes tools/content/book-text-block5.json:
  Mindweaver.sections[HEADING]   the class's sections (lines)
  Mindweaver.abilities[NAME]     {traitsLine, text}, class abilities in order
  Mindweaver.order               their names
  Mindweaver.table               twenty rows [bab, bdb, fort, ref, will, casterLevel, pp, bsb]
  Mindweaver.awakeningIntro      the PSYCHIC AWAKENING paragraph
  awakenings[Name]               {intro, bonusSkill, specialistSpell, abilities{NAME:{traitsLine,text}}, order,
                                  bonusSpells [[level, [names with PP]]], randomTradition [[range, tradition]]}
  surge                          twenty [d20, text] rows, and surgeIntro
  undyingTable                   twenty rows as the class table
  specialist                     {intro, spells{NAME:{pp, traitsLine, lines}}, order}
  warpSpace                      {pp, traitsLine, lines}
Nothing is retyped: every string is a line of the book."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')
HEAD = re.compile(r"^\*\*([A-Z][A-Z &'’-]+)\*\*$")
ROW = re.compile(r"^\|\s*(\d+)(?:st|nd|rd|th)\s*\|(.+)\|\s*$")
AWAKENINGS = ['ILLUMINATED', 'OUTLANDER', 'SENSITIVE', 'UNDYING', 'WILDER']
TRAIT_WORDS = {'ALTERATION', 'ETHEREAL', 'INSIGHT', 'MENTAL', 'MORPH', 'CONCENTRATE', 'FOCUS'}

def idx(pred, start=0):
    return next(i for i in range(start, len(L)) if pred(L[i]))

def title(s):
    return ' '.join(w.capitalize() if w.lower() not in ('of', 'the') or i == 0 else w.lower() for i, w in enumerate(s.split()))

def is_traits(l):
    m = HEAD.match(l)
    return bool(m) and all(w in TRAIT_WORDS for w in m.group(1).split())

def table_rows(lines, width):
    out = []
    for l in lines:
        r = ROW.match(l)
        if r:
            cells = [c.strip() for c in r.group(2).split('|')]
            out.append([int(c) for c in cells[:width]])
    return out

start = idx(lambda l: l.strip() == '## MINDWEAVER')
end = idx(lambda l: l.strip() == '## VEXBLADE', start)
block = [l.strip() for l in L[start + 1:end] if l.strip()]

# The class: sections and abilities up to "PSYCHIC AWAKENING".
pa = block.index('PSYCHIC AWAKENING')
sections, abilities, order = {}, {}, []
mode, current = 'sections', None
for l in block[:pa]:
    m = HEAD.match(l)
    if m and not is_traits(l):
        h = m.group(1)
        if h == 'CLASS ABILITIES': mode = 'intro'; sections[h] = []; current = h; continue
        if h in ('MAGICAL TRADITION', 'CANTRIPS', 'MAGICAL ABILITY SCORE', 'SPECIALIST SPELLS'): mode = 'sections'
        if mode == 'sections': sections[h] = []; current = h
        else:
            mode = 'abilities'; current = title(h); abilities[current] = {'traitsLine': '', 'text': []}; order.append(current)
        continue
    if mode == 'abilities':
        if is_traits(l) and not abilities[current]['text']: abilities[current]['traitsLine'] = HEAD.match(l).group(1)
        else: abilities[current]['text'].append(l)
    elif current: sections[current].append(l)

rest = block[pa + 1:]
intro = []
for l in rest:
    if l.startswith('|'): break
    intro.append(l)
table = table_rows(rest, 8)

# The Awakenings.
awakenings, surge, surgeIntro = {}, [], []
marks = [i for i, l in enumerate(rest) if l in AWAKENINGS]
surge_at = rest.index('**PSYCHIC SURGE**')
for n, i in enumerate(marks):
    stop = marks[n + 1] if n + 1 < len(marks) else surge_at
    lines = rest[i + 1:stop]
    a = {'intro': [], 'bonusSkill': '', 'specialistSpell': '', 'abilities': {}, 'order': [], 'bonusSpells': [], 'randomTradition': []}
    cur = None
    tbl = None
    for l in lines:
        if l.startswith('|'):
            if 'RANDOM TRADITION' in l: tbl = 'random'; continue
            if 'BONUS SPELLS' in l: tbl = 'bonus'; continue
            cells = [c.strip() for c in l.strip('|').split('|')]
            if set(''.join(cells)) <= set('-'): continue
            if cells[0].startswith('**'): continue
            if tbl == 'random': a['randomTradition'].append(cells[:2])
            elif tbl == 'bonus':
                lvl = int(re.match(r'(\d+)', cells[0]).group(1))
                a['bonusSpells'].append([lvl, [s.strip() for s in cells[1].split(',')]])
            continue
        if l.startswith('**Bonus Skill**'): a['bonusSkill'] = l.replace('**Bonus Skill**', '').strip(); continue
        if l.startswith('**Specialist Spell**'): a['specialistSpell'] = l.replace('**Specialist Spell**', '').strip(); continue
        m = HEAD.match(l)
        if m and not is_traits(l):
            cur = title(m.group(1)); a['abilities'][cur] = {'traitsLine': '', 'text': []}; a['order'].append(cur); continue
        if cur is None: a['intro'].append(l); continue
        if is_traits(l) and not a['abilities'][cur]['text']: a['abilities'][cur]['traitsLine'] = HEAD.match(l).group(1)
        else: a['abilities'][cur]['text'].append(l)
    awakenings[title(rest[i])] = a
for l in rest[surge_at + 1:]:
    if l.startswith('|'):
        cells = [c.strip() for c in l.strip('|').split('|')]
        if cells[0].isdigit(): surge.append([int(cells[0]), cells[1]])
    else: surgeIntro.append(l)

# The Appendix's Undying table.
u = idx(lambda l: 'MINDWEAVER UNDYING TABLE' in l)
u_end = idx(lambda l: l.startswith('###'), u)
undying = table_rows([l.strip() for l in L[u:u_end]], 8)

# Chapter 8: the specialist spells, and Warp Space from the Grimoire.
SPELL = re.compile(r"^\*\*([A-Z][A-Z ’'-]+?) PP (\d+)\*\*$")
def spells(lines):
    out, order, cur = {}, [], None
    for l in lines:
        m = SPELL.match(l)
        if m:
            cur = title(m.group(1)); out[cur] = {'pp': int(m.group(2)), 'traitsLine': '', 'lines': []}; order.append(cur); continue
        if cur is None: continue
        if not out[cur]['traitsLine'] and not out[cur]['lines'] and HEAD.match(l): out[cur]['traitsLine'] = HEAD.match(l).group(1); continue
        out[cur]['lines'].append(l)
    return out, order
s0 = idx(lambda l: l.strip() == '**SPECIALIST SPELLS**', idx(lambda l: l.startswith('# CHAPTER 8')))
s1 = idx(lambda l: l.startswith('# CHAPTER 9'), s0)
sl = [l.strip() for l in L[s0 + 1:s1] if l.strip() and l.strip() not in ('#', '###')]
spec_intro = []
for l in sl:
    if SPELL.match(l): break
    spec_intro.append(l)
spec, spec_order = spells(sl)
w0 = idx(lambda l: l.strip() == '**WARP SPACE PP 8**')
w1 = idx(lambda l: SPELL.match(l.strip()) is not None, w0 + 1)
ws, _ = spells([l.strip() for l in L[w0:w1] if l.strip() and l.strip() not in ('#', '###')])

data = {
    'Mindweaver': {'sections': sections, 'abilities': abilities, 'order': order, 'table': table, 'awakeningIntro': intro},
    'awakenings': awakenings, 'surge': surge, 'surgeIntro': surgeIntro, 'undyingTable': undying,
    'specialist': {'intro': spec_intro, 'spells': spec, 'order': spec_order}, 'warpSpace': ws['Warp Space']
}
with open(os.path.join(HERE, 'book-text-block5.json'), 'w', encoding='utf8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print('class', order, list(sections), len(table))
for k, v in awakenings.items(): print(k, v['bonusSkill'], '|', v['specialistSpell'], '|', v['order'], len(v['bonusSpells']), len(v['randomTradition']))
print('surge', len(surge), 'undying', len(undying), 'spells', len(spec_order), spec_order)
