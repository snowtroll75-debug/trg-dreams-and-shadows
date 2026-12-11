import json,re
import string
def T(s): return re.sub(r"(^|[ \-(/])([a-z])", lambda m: m.group(1)+m.group(2).upper(), s.lower())
L=open('src/ds.txt').read().split('\n')
g=json.load(open('src/index.json'))
def find(name,lo,hi):
    n=name.replace("'","[’']").replace('’',"[’']")
    for i in range(lo-1,hi-1):
        if re.match(r'^\**'+n+r'\**\s*$',L[i].strip(),re.I) or re.match(r'^\*\*'+n+r' PP',L[i],re.I): return i
    return None
def info(i,span=14):
    blk=[]
    for b in L[i+1:i+span]:
        if blk and re.match(r"^[A-Z][A-Z’' ,&!()-]{3,}$",b.strip()) and not re.match(r"^\*\*",b): break
        blk.append(b)
    traits=''
    if blk and re.match(r"^\**[A-Z][A-Z\- ]+\**\s*$",blk[0].strip()) : traits=blk[0].strip('* ').strip()
    pre=next((re.sub(r'\*\*Prerequisites?\*\*\s*','',b).strip() for b in blk if b.startswith('**Prerequisite')),'')
    act=next((re.sub(r'\*\*Action\*\*\s*','',b).split(';')[0].strip() for b in blk if b.startswith('**Action**')),'')
    return traits,pre,act
rows=[]
def add(ch,page,name,typ,mech,pre,dep,impl,auto,test):
    rows.append([ch,page,name,typ,mech,pre,dep,impl,auto,test,'Not started','—'])
CH={1:'1 The Basics',2:'2 Races & Backgrounds',3:'3 Classes',4:'4 Skills & Actions',5:'5 Feats',6:'6 Gear',7:'7 Dreams & Shadows',8:'8 Grimoire',9:'9 Magical Items'}
def pg(e): return e.split('\t')[1] if '\t' in e else ''
add(CH[1],6,'Dream trait','Trait','Identifies effects that create, enter, alter, protect or exploit dreams; not automatically Mental; Sleep immunity does not cover it','—','registerTraits','Trait registration + pre-D&S dream effects mapped to Dream','A','Trait appears in trait lists; Sleep immunity does not block a Dream effect')
for e in g['RACES']: add(CH[2],pg(e),T(e.split("\t")[0]),'Race','See book: ability mods, size, speed, PP, languages, specialist skills, racial abilities','—','races pack (extends races); registerLanguage; registerRacialPP','Race item with modifiers and grants','A','Create actor, select race, check derived stats; remove race cleanly')
for e in g['HERITAGES']: add(CH[2],pg(e),T(e.split("\t")[0]),'Heritage','See book','Parent race','heritages pack; conditionals','Heritage item with modifiers, conditionals, granted abilities','A/B','Select on each race; check bonuses apply only in their scope')
for e in g['RACIAL ABILITIES']:
    n=e.split('\t')[0]; i=find(n,140,476); t,p,a=info(i) if i is not None else ('','','')
    add(CH[2],pg(e),T(n),'Racial ability'+(f' ({a})' if a else ''),(t+' ' if t else '')+'see book','—','abilities pack; reactions / passive automation','Ability item + automation','A/B','GM and player activation where activated')
i0=next(k for k,l in enumerate(L) if l.startswith('These backgrounds are'))
for n in re.findall(r'([A-Z][a-z]+(?: [A-Z][a-z]+)*)',L[i0].split('are ')[1]): add(CH[2],19,n,'Background','Bonus general feat, three skill bonuses, specialist skill','—','backgrounds pack','Background item granting feat, skill bonuses, specialist skill','A','Select, check feat granted once and removed with background')
for e in g['CLASSES']: add(CH[3],pg(e),T(e.split("\t")[0]),'Class','Progression table, proficiencies, class skills, HP, skill points, class abilities, bonus feats, spellcasting where applicable','—','classes pack; registerClass; progression','Class item with 20-level progression and grants','A/B','Test actor per level 1–20, level up/down, reload')
for n,p in [('Jack of All Trades',22),('Current Obsession',22),('Versatility',22),('Eclectic Magic',22),('Dilettante Cantrips',22),('Artifact Expert',24),('Mobile Strike',24),('Obsessive Resolve',24),('Expedition Expertise',24),('Danger Sense',24),('Shadow Bond',26),('Silent Caster (Mind component)',26),('Shadow Attack',26),('Nightblade Specialist Spells',26),('Focused Recovery',28),('Psychic Awakening',28),('Combat Glide',33),('Veiled Strike',33),('Step of the Shadow',33),('False Opening',33)]:
    add(CH[3],p,n,'Class ability','See book','Class','Class automation; core seams where noted in CORE_DEPENDENCIES','Ability item + automation','A/B','Per-level class test; GM and player')
for e in g['PSYCHIC AWAKENINGS']: add(CH[3],30,T(e.split("\t")[0])+' (Psychic Awakening)','Subclass','Bonus skill, unique ability, specialist spell, bonus spell sequence (Wilder: random)','Mindweaver 1','registerClass subclass; spell grants','Awakening ability + granted spells by level','A/B','Grant at 1st and each odd level; Undying alternate table; Wilder random tables')
for n in ['Third Eye','Aberrant Shape','Aura Vision','Undying Training','Chaotic Thoughts','Wild Psion (Psychic Surge table)','Wild Specialist','Uncontrolled Repertoire']:
    add(CH[3],30,n,'Awakening ability','See book','Awakening','Automation','Ability + automation','A/B','Trigger and effect tests')
for e in g['SKILL ACTIONS']:
    n=e.split('\t')[0]; i=find(n,1052,1221); t,p,a=info(i) if i is not None else ('','','')
    add(CH[4],pg(e),T(n),'Skill action ('+(a or '?')+')',t,'Trained (1 rank)','registerSkillActions','Skill action with degree ladder and timed bonuses','A/B','Each degree; feats that modify it')
for k,typ,lo,hi in [('FEATS, RACIAL','Racial feat',1232,1684),('FEATS, ARCHETYPE','Archetype feat',1684,1928),('FEATS, CLASS','Class feat',1928,2794),('FEATS, GENERAL','General feat',2794,2965),('FEAT ABILITIES','Feat-granted action',1232,2965)]:
    for e in g[k]:
        n=e.split('\t')[0]; i=find(n,lo,hi); t,p,a=info(i) if i is not None else ('','','')
        add(CH[5],pg(e),T(n),typ+(f' ({a})' if a else ''),(t or '—'),p or '—','feats pack; registerFeatAutomation/Passive; FEAT_AUTOMATION','Feat item + automation','A/B (D if purely narrative)','Passive/active/reaction per classification')
for k,typ in [('WEAPONS','Weapon'),('ARMOUR','Armour'),('GEAR','Gear')]:
    for e in g[k]: add(CH[6],pg(e),T(e.split("\t")[0]),typ,'See table and description','—',{'Weapon':'weapons pack; weapon traits','Armour':'armour pack; Discreet trait','Gear':'gear pack; conditionals'}[typ],'Item','A','Equip/unequip, bonuses only where they apply')
for e in g['POISONS']: add(CH[6],pg(e),T(e.split("\t")[0]),'Poison (alchemical)','Level, price, exposure, incubation, stages','—','alchemical/afflictions; core affliction engine','Alchemical consumable + affliction stages','A','Apply, stage saves up and down, quantity decrements')
for k,typ in [('SPELLS','Grimoire spell'),('SPELLS, SPECIALIST','Specialist spell')]:
    for e in g[k]:
        n=e.split('\t')[0]; s=next((x for x in json.load(open('spells.json')) if x['name']==n),None)
        add(CH[8],pg(e),T(n),typ+(f" PP {s['pp']}" if s else ''),(s['traits'] if s else ''),(s['trad'] if s and s['trad'] else 'Specialist access'),'spells pack; cast workflow; warping; metamagic','Spell item with effects data','A/B','Base cast, every warp, min/max warp, eligible metamagic, GM and player')
for k,typ in [('ARMOUR & SHIELD RUNES','Armour/shield rune'),('WEAPON RUNES','Weapon rune'),('SPECIFIC ARMOUR & SHIELDS','Specific armour/shield'),('SPECIFIC WEAPONS','Specific weapon'),('WONDROUS ITEMS','Wondrous item'),('CONSUMABLES','Magic consumable')]:
    for e in g[k]:
        if e.split('\t')[0].strip(): add(CH[9],pg(e),T(e.split("\t")[0]),typ,'See book','—','runes / specific-items / wondrous / consumables packs; registerRunes; registerItemAutomation','Item + automation','A/B','Equip/invest, activate, charges, removal')
for n,p,a in [('Test the Dream',88,'1 AP'),('Shape the Dream',88,'2 AP'),('Resist Shaping',89,'R'),('Discern Dream Law',89,'1 minute'),('Wake Yourself',90,'1 AP'),('Follow the Dream',94,'R'),('Dream Route navigation',93,'check'),('Lucidity (rules state)',88,'—'),('Dream Authority',88,'—'),('Dreamscape Level, DC and Stability',88,'—'),('Mental / Physical / Projected Entry',87,'—'),('Dream forms and Reflected Gear',87,'—'),('Dream Hit Points',90,'—'),('Dream Damage and Injury',90,'—'),('Dream Defeat',90,'—'),('Binding Dreamscapes',90,'—'),('Trapped Minds',90,'—'),('The Unattended Body',90,'—'),('Projected Entry interruption save',90,'—'),('Nightmare Backlash',91,'—'),('Waking Consequences',91,'—'),('Conditions on Waking',91,'—'),('Dreamscape Collapse',91,'—'),('Rest and Dreamscapes',91,'—'),('Dreamscape Profile',91,'GM'),('Dream Connections, Shared Dreamscapes, Dream Privacy',92,'—'),('Dream Contagion and Dream Beacons',93,'—'),('Shadescape Boundaries (Latent, Thin, Open, Breached)',94,'—'),('Shadescape travel, distance, hazards, natives, magic',94,'—'),('Detached Shadows and Shadow Walk',95,'—'),('Closing a Boundary',95,'—'),('False Perception and Altered Reality (illusions, hallucinations, false memories)',95,'—'),('Psychic Disturbances (profile, resolution, persistence, contamination)',97,'—'),('Rising Hostility',98,'—'),('Mental Interference / The Other Thought',98,'—'),('Sample Dreamscape: The House With No Morning',91,'GM'),('Sample Disturbances: The Last Argument, The Quiet Room',97,'GM')]:
    add(CH[7],p,n,'Subsystem rule'+(f' ({a})' if a not in ('—',) else ''),'See book','—','Dreamscape engine (module) + core seams D-series','Scene/actor state, actions and GM tools','A/B where mechanical; D where GM narrative','Enter/leave, Dream HP, defeat, backlash; GM and player')
with open('/home/claude/trg-dreams-and-shadows/DREAMS_AND_SHADOWS_IMPLEMENTATION_MATRIX.md','w') as f:
    f.write('# Dreams & Shadows — Implementation Matrix\n\nSource: *TRG Prime: Dreams & Shadows* V1.4 (docx, supplied 11 December 2026). Generated from the book\'s own index, cross-checked against the text (`tools/inventory/`). Page numbers are the book\'s index pages. **Mechanics** holds the printed traits; the full mechanics are read and recorded in each block\'s audit before it is built. **Status** and **Evidence** are filled as blocks are built and tested.\n\n')
    from collections import Counter
    c=Counter((r[0],r[3].split(' (')[0].split(' PP')[0]) for r in rows)
    f.write('## Counts\n\n| Chapter | Type | Count |\n|---|---|---|\n')
    for (a,b),n in sorted(c.items()): f.write(f'| {a} | {b} | {n} |\n')
    f.write(f'| **Total** | | **{len(rows)}** |\n\n## Inventory\n\n| Chapter | Page | Feature | Type | Mechanics (traits) | Prerequisites | Dependencies | Implementation | Automation | Testing | Status | Evidence |\n|'+'---|'*12+'\n')
    for r in rows: f.write('| '+' | '.join(str(x).replace('|','/') for x in r)+' |\n')
print(len(rows)); 
from collections import Counter
print(Counter(r[0] for r in rows))
print([r[2] for r in rows if r[3].startswith(('Racial feat','Class feat','General feat','Archetype feat')) and r[4]=='—' and r[5]=='—'][:15])
