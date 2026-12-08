"""Remove selectors that reference an id or class name that appears nowhere in the markup or scripts.
Writes the cleaned stylesheets in place and prints a summary."""
import sys,os,re,glob
sys.path.insert(0,os.path.dirname(__file__)); import csslib
SRC=os.path.join(os.path.dirname(__file__),'..','src')
corpus=''
for f in glob.glob(SRC+'/markup/*.html')+glob.glob(SRC+'/js/**/*.js',recursive=True)+glob.glob(SRC+'/head/*.js')+[SRC+'/index.template.html']:
    corpus+=open(f).read()+'\n'
words=set(re.findall(r'[A-Za-z_][\w-]*',corpus))
def tokens(sel):
    sel=re.sub(r'\[[^\]]*\]','',sel)   # attribute selectors can't be checked textually
    return re.findall(r'[#.](-?[A-Za-z_][\w-]*)',sel)
def alive(sel): return all(t in words for t in tokens(sel))
removed=[];kept_rules=0
for name in ['legacy','tones','shell']:
    path=f'{SRC}/styles/{name}.css'; nodes=csslib.parse(open(path).read())
    def fn(n,ctx):
        global kept_rules
        if n[0]!='rule':return None
        sels=csslib.split_selectors(n[1]); live=[s for s in sels if alive(s)]
        for s in sels:
            if s not in live: removed.append((name,s))
        if not live: return []
        kept_rules+=1
        return [('rule',','.join(live),n[2])]
    out=csslib.walk(nodes,fn)
    open(path,'w').write(csslib.serialize(out)+'\n')
print('removed selectors',len(removed),'rules kept',kept_rules)
import collections
print(collections.Counter(n for n,_ in removed))
for n,s in removed[:400]: print(' ',n,s[:110])
