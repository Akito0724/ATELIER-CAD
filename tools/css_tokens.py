"""Replace the legacy --tone-XXXXXX colour variables with named role tokens defined once per theme."""
import re,os
os.chdir(os.path.join(os.path.dirname(__file__),'..'))
t=open('src/styles/tones.css').read()
blocks=re.findall(r'(:root[^{]*)\{([^}]*)\}',t)
P=dict(re.findall(r'--(tone-[0-9a-f]+):([^;]+)',blocks[0][1])); D=dict(re.findall(r'--(tone-[0-9a-f]+):([^;]+)',blocks[1][1]))
leg=open('src/styles/legacy.css').read()
m=re.search(r':root\[data-theme="paper"\]\{color-scheme:light;([^}]*)\}',leg)
LP=dict(re.findall(r'--(tone-[0-9a-f]+):([^;]+)',m.group(1)))
sh=open('src/styles/shell.css').read()
roles={}
for th,sel in [('paper',':root.shell60[data-theme=paper]'),('dark',':root.shell60[data-theme=dark]')]:
    body=sh[sh.index(sel):]; body=body[body.index('{')+1:body.index('}')]
    for k,v in re.findall(r'--([\w-]+):([^;]+)',body): roles.setdefault(k,{})[th]=v.strip().lower()
byval={(v.get('paper'),v.get('dark')):k for k,v in roles.items()}
# new tokens: (paper, dark) -> name
NEW={('#b42318','#ff8a80'):'danger',('#a7360a','#7cc0ff'):'accent-strong',('#a16207','#f2b84b'):'warning',('#fdecea','#3a1f22'):'danger-soft',('#fdf3d8','#3a2e14'):'warning-soft',
     ('#1e2024','#fff'):'on-danger',('#fffcf7ee','#10151ee8'):'overlay-translucent',('#fffcf7f5','#202b39f5'):'panel-translucent',
     ('#513a2920','#0002'):'shadow-1',('#513a2920','#0004'):'shadow-2',('#513a2920','#0005'):'shadow-3',('#513a2940','#0006'):'shadow-4',('#513a2940','#0007'):'shadow-5',('#513a2940','#0008'):'shadow-6'}
byval.update(NEW)
def resolve(name,fallback):
    # value each theme actually used: tones.css (6-digit), else the legacy paper block / the fallback literal
    paper=P.get(name) or LP.get(name) or fallback; dark=D.get(name) or fallback
    paper=paper.strip().lower(); dark=dark.strip().lower()
    if paper=='var(--text)': paper=roles['text']['paper']
    key=(paper,dark)
    if key not in byval: raise SystemExit(f'no token for {name}: {key}')
    return byval[key]
used=set()
def rep(s):
    def f(m):
        tok=resolve(m.group(1),m.group(2)); used.add(tok); return f'var(--{tok})'
    return re.sub(r'var\(--(tone-[0-9a-f]+),\s*(#[0-9a-fA-F]{3,8})\)',f,s)
leg=rep(leg); leg=leg.replace(m.group(0),':root[data-theme="paper"]{color-scheme:light}')
sh=rep(sh)
for sel,th in [(':root.shell60[data-theme=paper]','paper'),(':root.shell60[data-theme=dark]','dark')]:
    i=sh.index(sel);j=sh.index('}',i)
    extra=''.join(f';--{name}:{pair[0 if th=="paper" else 1]}' for pair,name in NEW.items() if name in used)
    sh=sh[:j]+extra+sh[j:]
assert '--tone-' not in leg and '--tone-' not in sh, re.findall(r'.{30}--tone-.{20}',leg+sh)[:5]
open('src/styles/legacy.css','w').write(leg);open('src/styles/shell.css','w').write(sh)
os.remove('src/styles/tones.css')
t=open('src/index.template.html').read();open('src/index.template.html','w').write(t.replace('@@include(styles/tones.css)\n',''))
print('tokens used',sorted(used))
