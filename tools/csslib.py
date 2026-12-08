"""Tiny CSS parser/serializer for this project's stylesheets (no strings containing braces, no url()).
Nodes: ('rule', selector, body) | ('at', prelude, [children]) | ('raw', text) for @keyframes etc. Comments are kept
as ('comment', text) at the level where they appear."""
import re
def parse(s):
    pos=0
    def block(end_brace):
        nonlocal pos
        out=[]
        while True:
            # skip whitespace
            m=re.compile(r'\s*').match(s,pos); pos=m.end()
            if pos>=len(s):
                assert not end_brace,'unexpected EOF'; return out
            if s.startswith('/*',pos):
                e=s.index('*/',pos)+2; out.append(('comment',s[pos:e])); pos=e; continue
            if s[pos]=='}':
                assert end_brace,'stray }'; pos+=1; return out
            j=s.index('{',pos); prelude=s[pos:j].strip()
            if prelude.startswith('@keyframes') or prelude.startswith('@font-face'):
                depth=0;k=j
                while True:
                    if s[k]=='{':depth+=1
                    elif s[k]=='}':
                        depth-=1
                        if depth==0:break
                    k+=1
                out.append(('raw',s[pos:k+1].strip()));pos=k+1;continue
            if prelude.startswith('@'):
                pos=j+1; out.append(('at',prelude,block(True))); continue
            k=s.index('}',j); body=s[j+1:k]
            assert '{' not in body,(prelude[:80],body[:80])
            out.append(('rule',prelude,body.strip())); pos=k+1
    return block(False)
def serialize(nodes,indent=''):
    out=[]
    for n in nodes:
        if n[0]=='comment': out.append(indent+n[1])
        elif n[0]=='raw': out.append(indent+n[1])
        elif n[0]=='rule': out.append(f'{indent}{n[1]}{{{n[2]}}}')
        else: out.append(f'{indent}{n[1]}{{\n'+serialize(n[2],indent+'  ')+f'\n{indent}}}')
    return '\n'.join(out)
def split_selectors(sel):
    parts=[];depth=0;cur=''
    for ch in sel:
        if ch in '([':depth+=1
        elif ch in ')]':depth-=1
        if ch==',' and depth==0: parts.append(cur.strip()); cur=''
        else: cur+=ch
    parts.append(cur.strip()); return [p for p in parts if p]
def decls(body):
    out=[];depth=0;cur=''
    for ch in body:
        if ch=='(':depth+=1
        elif ch==')':depth-=1
        if ch==';' and depth==0:
            if cur.strip(): out.append(cur.strip())
            cur=''
        else: cur+=ch
    if cur.strip(): out.append(cur.strip())
    return out
def walk(nodes,fn,ctx=()):
    """fn(node, ctx) -> replacement node list (or None to keep)."""
    res=[]
    for n in nodes:
        if n[0]=='at':
            kids=walk(n[2],fn,ctx+(n[1],))
            if kids: res.append(('at',n[1],kids))
            continue
        r=fn(n,ctx)
        res.extend([n] if r is None else r)
    return res
