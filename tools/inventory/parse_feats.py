import re, json, sys
lines = open(sys.argv[1]).read().split('\n')
secs = {'racial':(1232,1684),'archetype':(1684,1928),'class':(1928,2794),'general':(2794,2965)}
caps = re.compile(r"^\**[A-Z0-9][A-Z0-9 ’'&,\-\(\)/:!]*[A-Z\)!]\**\s*$")
out=[]
for sec,(a,b) in secs.items():
    L = lines[a-1:b-1]
    for i in range(len(L)-2):
        name=L[i].strip()
        if caps.match(name) and caps.match(L[i+1].strip()) and L[i+2].startswith('*') and not L[i+2].startswith('**'):
            traits=L[i+1].strip().strip('*').split()
            body=[]
            j=i+3
            while j<len(L) and not (caps.match(L[j].strip()) and j+2<len(L) and caps.match(L[j+1].strip()) and L[j+2].startswith('*') and not L[j+2].startswith('**')):
                body.append(L[j]); j+=1
            txt='\n'.join(body)
            pre=re.search(r'\*\*Prerequisites?\*\*\s*(.*)',txt)
            act=re.search(r'\*\*Action\*\*\s*([^;\n]*)',txt)
            out.append(dict(section=sec,line=a+i,name=name.strip('*').strip(),traits=traits,prereq=pre.group(1).strip() if pre else '',action=act.group(1).strip() if act else '',words=len(txt.split())))
json.dump(out,open(sys.argv[2],'w'),indent=1)
from collections import Counter
print(len(out), Counter(f['section'] for f in out))
print(Counter(f['traits'][0] for f in out if f['section']=='racial'))
print(Counter(t for f in out if f['section']=='class' for t in f['traits'] if t in ('DILETTANTE','EXPLORER','NIGHTBLADE','MINDWEAVER','VEXBLADE')))
