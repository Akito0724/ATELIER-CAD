"""Split one source file into several at given line numbers and update the template include list in place.
usage: split_file.py <src-relative file> <line>:<new path> ...   (first line must be 1)"""
import sys,os
ROOT=os.path.join(os.path.dirname(__file__),'..','src')
rel=sys.argv[1]; cuts=[(int(a.split(':')[0]),a.split(':',1)[1]) for a in sys.argv[2:]]
assert cuts[0][0]==1
lines=open(os.path.join(ROOT,rel)).read().split('\n')
text='\n'.join(lines)
# keep exact content: split on line boundaries, the last piece keeps the trailing part
pieces=[]
for k,(ln,path) in enumerate(cuts):
    end=cuts[k+1][0]-1 if k+1<len(cuts) else len(lines)
    chunk=lines[ln-1:end]
    pieces.append((path,'\n'.join(chunk)+('\n' if k+1<len(cuts) else '')))
assert ''.join(p for _,p in pieces)==text
for path,p in pieces:
    full=os.path.join(ROOT,path); os.makedirs(os.path.dirname(full),exist_ok=True)
    assert path==rel or not os.path.exists(full),path
for path,p in pieces: open(os.path.join(ROOT,path),'w').write(p)
if rel not in [p for p,_ in pieces]: os.remove(os.path.join(ROOT,rel))
t=open(os.path.join(ROOT,'index.template.html')).read()
inc='@@include('+rel+')'; assert t.count(inc)==1
t=t.replace(inc,'\n'.join('@@include('+p+')' for p,_ in pieces))
open(os.path.join(ROOT,'index.template.html'),'w').write(t)
print('split',rel,'into',len(pieces))
