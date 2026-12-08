"""Rename identifiers that carry the version they were added in (bom42, hole59, row60 ...) to plain names.
Applies to markup, scripts, styles and tests. Keeps saved-data names (document fields, storage keys).
  python3 tools/rename_versions.py --dry   list the mapping
  python3 tools/rename_versions.py         apply"""
import re,os,glob,sys,collections
ROOT=os.path.join(os.path.dirname(__file__),'..')
FILES=[f for f in glob.glob(ROOT+'/src/**/*',recursive=True) if f.endswith(('.html','.js','.css'))]+glob.glob(ROOT+'/tests/*.js')
KEEP={'H58','x60','b42','v043','v044','v045','assembly42','part42','atelier-cad-theme-pref60','atelier-ui-v041','ae47','e555','M40','b42f48','a87540','ad4555','innerHeight-42','p60'}
# shell (0.61) names get descriptive replacements instead of just losing the number
PREFIX={'row60':'mrow','menu60':'popmenu','tb60':'tb','pal60':'pal','ctx60':'ctx','insp60':'insp','snap60':'snapbar','top60':'top','field60':'mfield','check60':'mcheck'}
EXACT={'shell60':'app-shell','toolbar60':'app-toolbar','topbar60':'app-topbar','context60':'app-contextbar','inspector60':'app-inspector','body60':'app-main','status60':'app-statusbar',
 'snap60':'snapbar','snap60-chip':'snap-chip','snap60-gear':'snap-gear','snap60-title':'snapbar-title','palette60':'cmd-palette','palette-input60':'cmd-palette-input','palette-list60':'cmd-palette-list',
 'search60':'search-button','export60':'export-button','settings60':'settings-button','file-menu60':'file-button','fav60':'fav-button','all60':'all-button',
 'fav-panel60':'fav-menu','file-menu-panel60':'file-menu','export-menu-panel60':'export-menu','settings-menu-panel60':'settings-menu','brand60':'brand',
 'icon60':'icon-button','zoom60':'zoombar','data-menu60':'data-popmenu','menu60':'popmenu','snap-more60':'snap-more','inline60':'inline-row','openPalette60':'openPalette',
 'screenInk61':'screenInk','row60':'mrow','export60':'export-button','search60':'search-button','p60':'p60',
 # generic words that would collide
 'grid48':'grid-toggle','help48':'help-open','match48':'match-props','check56':'check-ok','check59':'check-row','row59':'form-row','h59':'form-heading','small59':'note-small',
 'summary59':'summary-box','actions59':'dialog-actions','num59':'fmtNum','nest59':'nestParts','bom42':'bom-open','balloon42':'balloon-open','hole56':'hole-tool','ui-scale56':'ui-scale-select','bom-place42':'bom-place-button','annotations42':'assemblyAnnotations','groups42':'assemblyGroups','groupMap42':'assemblyGroupMap',
 'install42':'installAssembly','install48':'installMatchGridHelp','install49':'installPngExport','install56':'installHoleTool','overlap42':'overlapPick','cmd-open56':'cmd-open','cmd-auto56':'cmd-auto',
 'guide56':'guide-card','command43':'command-bar','bolts60':'boltCatalog','boards59':'boardCatalog','snapOnce42':'snapOnce','snap-once42':'snap-once',
 'pointDimension47':'pointDimensionMode','displayTool47':'displayTool','closeBlock47':'closeBlockPanel','lastCommand42':'lastCommand',
}
text={f:open(f).read() for f in FILES}
corpus='\n'.join(text.values())
tokens=collections.Counter(re.findall(r'[A-Za-z_$][\w$-]*',corpus))
VER=r'(?:04[0-9]|4[0-9]|5[0-9]|6[01])'
cands=[t for t in tokens if re.search(r'[A-Za-z]'+VER+r'(?=-|$)',t)]
mapping={};problems=[]
def is_noise(t): return t in KEEP or re.fullmatch(r'u[0-9A-F]{4,}\d*',t) or re.search(r'windows-|ANSI_|^[0-9a-f]{4,}-',t) or re.fullmatch(r'[0-9a-f]{6,8}',t) or t.startswith('atelier-')
for t in sorted(cands):
    if is_noise(t): continue
    if t in EXACT: new=EXACT[t]
    else:
        head=t.split('-')[0]
        if head in PREFIX: new=PREFIX[head]+t[len(head):]
        else: new=t
        if re.search(r'[A-Za-z]040$',new): new=new[:-3]+'Base'   # 0.40 base implementations wrapped later
        new=re.sub(r'(?<=[A-Za-z])'+VER+r'(?=-|$)','',new)
    if new==t: continue
    mapping[t]=new
targets=collections.Counter(mapping.values())
for t,n in mapping.items():
    if targets[n]>1: problems.append(f'two names map to {n}: '+', '.join(k for k,v in mapping.items() if v==n))
    elif n in tokens and n not in mapping: problems.append(f'{t} -> {n} collides with an existing name')
problems=sorted(set(problems))
if '--dry' in sys.argv or problems:
    for t,n in sorted(mapping.items()): print(f'{t} -> {n}')
    print('\n'.join(problems)); print(len(mapping),'renames,',len(problems),'problems')
    if problems: sys.exit(1)
    sys.exit(0)
pat=re.compile(r'(?<![\w$-])('+'|'.join(map(re.escape,sorted(mapping,key=len,reverse=True)))+r')(?![\w$-])')
camel=lambda n:re.sub(r'-([a-z])',lambda m:m.group(1).upper(),n)
def code_mask(src):
    """True for characters of JS code (not inside strings, template text or comments)."""
    mask=bytearray(len(src));i=0;stack=[]   # stack of '}' depths for template ${}
    prev=''  # last significant code char, to tell a regex literal from division
    while i<len(src):
        c=src[i]
        if c in '"\'':
            j=i+1
            while j<len(src) and src[j]!=c:
                j+=2 if src[j]=='\\' else 1
            i=j+1;prev='a';continue
        if c=='`':
            j=i+1
            while j<len(src) and src[j]!='`':
                if src[j]=='\\':j+=2;continue
                if src.startswith('${',j):
                    # scan the embedded expression as code until the matching }
                    depth=0;k=j+2;start=k
                    while k<len(src):
                        if src[k]=='{':depth+=1
                        elif src[k]=='}':
                            if depth==0:break
                            depth-=1
                        elif src[k] in '"\'`':
                            q=src[k];k+=1
                            while k<len(src) and src[k]!=q:k+=2 if src[k]=='\\' else 1
                        k+=1
                    sub=code_mask(src[start:k])
                    mask[start:k]=sub;j=k+1;continue
                j+=1
            i=j+1;prev='a';continue
        if src.startswith('//',i):
            j=src.find('\n',i);i=len(src) if j<0 else j;continue
        if src.startswith('/*',i):
            j=src.find('*/',i+2);i=len(src) if j<0 else j+2;continue
        if c=='/' and prev in '(,=:[!&|?{};+-*%<>~^' :
            j=i+1;cls=False
            while j<len(src) and (src[j]!='/' or cls) and src[j]!='\n':
                if src[j]=='\\':j+=2;continue
                if src[j]=='[':cls=True
                elif src[j]==']':cls=False
                j+=1
            i=j+1;prev='a';continue
        mask[i]=1
        if not c.isspace():prev=c
        i+=1
    return mask
def rename_js(src):
    mask=code_mask(src);out=[];pos=0
    for m in pat.finditer(src):
        new=mapping[m.group(1)]
        if mask[m.start()] and '-' in new: new=camel(new)
        out.append(src[pos:m.start()]);out.append(new);pos=m.end()
    out.append(src[pos:]);return ''.join(out)
for f,s in text.items():
    if f.endswith('.js'):
        n=rename_js(s)
        if '<script>' in s: raise SystemExit('script inside js?')
    else:
        n=pat.sub(lambda m:mapping[m.group(1)],s)
    if n!=s: open(f,'w').write(n)
print('renamed',len(mapping),'names')
