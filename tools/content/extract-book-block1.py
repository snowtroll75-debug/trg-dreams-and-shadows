#!/usr/bin/env python3
"""Cut Block 1's text from the book (tools/inventory/ds.txt, the V1.4 docx
through pandoc with image tags stripped, never whole paragraphs).

Writes tools/content/book-text-block1.json:
  races[name]        {intro: [...], mechanics: [...], abilities: {Name: text}}
  heritages[name]    {race, text: [...]}          (embedded ability blocks cut out)
  abilities[name]    [...]                         (heritage-granted actions/abilities)
  backgrounds[name]  {text: [...], feat, skills, specialist}
  feats[name]        [...]
  actions[key]       {name, skill, traits, meta: [...], text: [...], outcomes: {...}}
Nothing is retyped: every string is a line of the book."""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
L = open(os.path.join(HERE, '..', 'inventory', 'ds.txt'), encoding='utf8').read().split('\n')

def idx(pred, start=0):
    for i in range(start, len(L)):
        if pred(L[i]): return i
    raise KeyError(pred)

def find(line, start=0):
    return idx(lambda l: l.strip() == line, start)

CH2 = find('# CHAPTER 2 - RACES & BACKGROUNDS')
CH3 = find('# CHAPTER 3 - CLASSES')
BG = find('## BACKGROUNDS', CH2)
RACES = ['CORVETH', 'FELINARIS', 'GOBLIN', 'SOMNARI']
HERITAGES = {
  'CORVETH': ['CORAX', 'PICA', 'FRUGA', 'CORVI', 'MONED'],
  'FELINARIS': ['AERUNE', 'IDYIVA', 'MORASHA', 'KORTH', 'SALINE'],
  'GOBLIN': ['GHARVOK', 'NAZHKIR', 'RUKKAR', 'ZHULGRIK', 'SKAVRIK'],
  'SOMNARI': ['AELUN', 'MNETHRI', 'SYLARI', 'NARUUN', 'EIDRIN'],
}
# Ability blocks printed inside a heritage, and where they end (the next
# heritage name). The heritage keeps the text above the block.
EMBEDDED = {'GHARVOK': 'GOBLIN DEFIANCE', 'SKAVRIK': 'JURY-RIG', 'AELUN': 'LUCID AWAKENING',
            'MNETHRI': 'PERFECT RECOLLECTION', 'SYLARI': 'EMOTIONAL SENSE', 'EIDRIN': 'ETHEREAL AWARENESS'}
T = lambda s: s.strip().strip('*').strip()
cap = lambda s: ' '.join(w if w in ('of', 'the') else w.capitalize() for w in s.lower().split())

out = {'races': {}, 'heritages': {}, 'abilities': {}, 'backgrounds': {}, 'feats': {}, 'actions': {}}
starts = [idx(lambda l, r=r: l.strip() == f'## {r}', CH2) for r in RACES]
for r, a, b in zip(RACES, starts, starts[1:] + [BG]):
    sec = L[a + 1:b]
    mech = next(i for i, l in enumerate(sec) if T(l).endswith('RACIAL MECHANICS'))
    her = next(i for i, l in enumerate(sec) if T(l).replace('#', '').strip() == f'{r} HERITAGES')
    intro = [l for l in sec[:mech] if l.strip() and not l.startswith('#')]
    mechanics = [l for l in sec[mech + 1:her] if l.strip()]
    abilities = {}
    for l in mechanics:
        m = re.match(r'^\*\*([^*:]+):\*\*\s*(.*)$', l) or re.match(r'^\*\*(Nimble Escape)\*\*\s*(.*)$', l)
        if m and not m.group(1).strip().endswith('Languages'): abilities[m.group(1).strip()] = [m.group(2).strip()]
        elif abilities and not l.isupper() and not l.startswith('**'):
            # a continuation line of the last ability (Winged Descent's "This is a free action", its example)
            last = list(abilities)[-1]
            if last in ('Winged Descent', 'Nimble Escape', 'Shared Dream'): abilities[last].append(l)
    out['races'][cap(r)] = {'intro': intro, 'mechanics': mechanics, 'abilities': abilities}
    names = HERITAGES[r]
    hs = [idx(lambda l, n=n: l.strip() == n, a + her) for n in names]
    end = idx(lambda l: re.match(r'^(### )?[A-Z ]+ (AS ADVENTURERS|CULTURE)$', l.strip()) is not None, hs[-1])
    for n, h0, h1 in zip(names, hs, hs[1:] + [end]):
        block = [l for l in L[h0 + 1:h1] if l.strip()]
        if n in EMBEDDED:
            k = next(i for i, l in enumerate(block) if T(l) == EMBEDDED[n])
            out['abilities'][cap(EMBEDDED[n]).replace('Jury-rig', 'Jury-Rig')] = block[k + 1:]
            block = block[:k]
        out['heritages'][cap(n)] = {'race': cap(r), 'text': block}

# Backgrounds: bold name, text, then BONUS FEAT / SKILL BONUSES / SPECIALIST SKILL.
BGS = ['CARTOGRAPHER', 'CIPHER COURIER', 'DREAM SCRIBE', 'DREAMSCARRED', 'EXPEDITION QUARTERMASTER',
       'INFILTRATOR', 'INFORMATION BROKER', 'LOCKSMITH', 'THRESHOLD SURVEYOR']
bs = [idx(lambda l, n=n: T(l) == n, BG) for n in BGS]
for n, b0, b1 in zip(BGS, bs, bs[1:] + [CH3]):
    block = [l for l in L[b0 + 1:b1] if l.strip() and not l.startswith('#')]
    get = lambda head: block[block.index(f'**{head}**') + 1].strip()
    text = block[:block.index('**BONUS FEAT**')]
    out['backgrounds'][cap(n)] = {'text': text, 'feat': get('BONUS FEAT'), 'skills': get('SKILL BONUSES'), 'specialist': get('SPECIALIST SKILL')}

# The nine background feats, from the General Feats section.
GF = find('## GENERAL FEATS'); CH6 = find('# CHAPTER 6 - GEAR')
FEATS = ["CASE THE SITE", "DEAD DROP", "DREAM ANALYST", "FINE MECHANISMS", "MAPMAKER'S EYE",
         "PREPARED EXPEDITION", "RUMOUR NETWORK", "SEAM SENSE", "WAKEFUL MIND"]
name_line = lambda l: re.match(r"^\**[A-Z][A-Z’' ,&!-]{3,}\**$", l.strip()) is not None and not re.match(r'^\**(SECRET|DREAM|CONCENTRATE|MENTAL|FOCUS|MOVEMENT|LANGUAGE-MASTER)\**$', l.strip())
heads = [i for i in range(GF + 1, CH6) if name_line(L[i])]
for n in FEATS:
    i = next(k for k in heads if T(L[k]) == n)
    j = next((k for k in heads if k > i), CH6)
    out['feats'][cap(n).replace("Mapmaker's", "Mapmaker's")] = [l for l in L[i + 1:j] if l.strip()]

# Chapter 4's nine actions: skill heading (**DECEPTION (Cha)**), name, traits, meta, text, outcomes.
C4 = find('# CHAPTER 4 - SKILLS & ACTIONS'); C5 = find('# CHAPTER 5 - FEATS')
ACTIONS = [('ESTABLISH COVER', 'deception', 'establishCover'), ('MINGLE', 'deception', 'mingle'),
           ('INTERPRET DREAM', 'occultism', 'interpretDream'), ('FIND THE SEAM', 'occultism', 'findTheSeam'),
           ('SURVEILLANCE', 'perception', 'surveillance'), ('SHADOW TARGET', 'stealth', 'shadowTarget'),
           ('SECURE CAMPSITE', 'survival', 'secureCampsite'), ('CHART ROUTE', 'survival', 'chartRoute'),
           ('PLANT OBJECT', 'thievery', 'plantObject')]
ai = [idx(lambda l, n=n: T(l) == n, C4) for n, _, _ in ACTIONS]
skill_head = lambda l: re.match(r'^\*\*[A-Z ]+ \((Cha|Int|Wis|Dex|Str|Con)\)\*\*$', l.strip()) is not None
for (n, skill, key), a0 in zip(ACTIONS, ai):
    a1 = next((x for x in ai if x > a0), C5)
    block = [l for l in L[a0 + 1:a1] if l.strip() and not skill_head(l) and not l.startswith('#')]
    traits = T(block[0])
    meta, text, outcomes, tail = [], [], {}, []
    for l in block[1:]:
        m = re.match(r'^\**(Critical|Success|Partial|Failure|Fumble)\**\s+(.*)$', l)
        if m and not tail: outcomes[m.group(1).lower()] = m.group(2).strip(); continue
        if re.match(r'^\*\*(Action|Requirements?|Trigger)\*\*', l) and not outcomes: meta.append(l); continue
        (tail if outcomes else text).append(l)
    out['actions'][key] = {'name': cap(n), 'skill': skill, 'traits': traits, 'meta': meta, 'text': text, 'outcomes': outcomes, 'after': tail}

json.dump(out, open(os.path.join(HERE, 'book-text-block1.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print({k: len(v) for k, v in out.items()})
