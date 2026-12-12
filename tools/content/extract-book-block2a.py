#!/usr/bin/env python3
"""Cut Block 2a's text from the book (tools/inventory/ds.txt): Chapter 7 from
"Dreams & the Sleeping Mind" to the Shadescape.

Writes tools/content/book-text-block2a.json:
  sections[HEADING]  [...]   every line under each bold all-caps heading
  actions[key]       {name, traits, meta: [...], text: [...], outcomes: {...}, after: [...]}
  ladders[key]       {lead: [...], outcomes: {...}, after: [...]}   Nightmare Backlash, Dream Routes
Nothing is retyped: every string is a line of the book."""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')

def find(line, start=0):
    for i in range(start, len(L)):
        if L[i].strip() == line: return i
    raise KeyError(line)

START = find('**DREAMS & THE SLEEPING MIND**')
END = find('### THE SHADESCAPE', START)
HEAD = re.compile(r"^\*\*([A-Z][A-Z &'’-]+)\*\*$")
TRAITS = re.compile(r"^\*\*((?:CONCENTRATE|DREAM|MENTAL|SECRET|MANIPULATE)(?: (?:CONCENTRATE|DREAM|MENTAL|SECRET|MANIPULATE))*)\*\*$")
ROW = re.compile(r"^\*\*(Critical|Success|Partial|Failure|Fumble)\*\*\s+(.*)$")

sections, order = {}, []
current = None
for i in range(START, END):
    l = L[i].strip()
    if not l: continue
    m = HEAD.match(l)
    if m and not TRAITS.match(l):
        current = m.group(1); sections[current] = []; order.append(current); continue
    if current: sections[current].append(l)

ACTIONS = {
    'testTheDream': 'TEST THE DREAM', 'shapeTheDream': 'SHAPE THE DREAM', 'resistShaping': 'RESIST SHAPING',
    'discernDreamLaw': 'DISCERN DREAM LAW', 'wakeYourself': 'WAKE YOURSELF', 'followTheDream': 'FOLLOW THE DREAM'
}
def parse(lines):
    out = {'traits': '', 'meta': [], 'text': [], 'outcomes': {}, 'after': []}
    for l in lines:
        t = TRAITS.match(l)
        if t and not out['traits'] and not out['text']: out['traits'] = t.group(1); continue
        if l.startswith('**Action**') or l.startswith('**Requirements**'): out['meta'].append(l); continue
        r = ROW.match(l)
        if r: out['outcomes'][r.group(1).lower()] = r.group(2); continue
        (out['after'] if out['outcomes'] else out['text']).append(l)
    return out

def raw(name):
    """The section's lines, the traits line kept (HEAD skips it as a heading)."""
    i = find('**%s**' % name, START)
    lines = []
    for j in range(i + 1, END):
        l = L[j].strip()
        if not l: continue
        if HEAD.match(l) and not TRAITS.match(l): break
        lines.append(l)
    return lines

actions = {}
for key, name in ACTIONS.items():
    a = parse(raw(name)); a['name'] = name.title().replace("The ", "the "); actions[key] = a

def ladder(name):
    lines = sections[name]; out = {'lead': [], 'outcomes': {}, 'after': []}
    for l in lines:
        r = ROW.match(l)
        if r: out['outcomes'][r.group(1).lower()] = r.group(2); continue
        (out['after'] if out['outcomes'] else out['lead']).append(l)
    return out

data = {'order': order, 'sections': sections, 'actions': actions,
        'ladders': {'nightmareBacklash': ladder('NIGHTMARE BACKLASH'), 'dreamRoutes': ladder('DREAM ROUTES')}}
with open(os.path.join(HERE, 'book-text-block2a.json'), 'w', encoding='utf8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print('block2a: %d sections, %d actions' % (len(sections), len(actions)))
