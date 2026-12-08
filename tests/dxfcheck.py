"""Structural checks for an R2000+ (AC1021) ASCII DXF, modelled on what AutoCAD requires."""
import sys
def kind(c):
    if 0<=c<=9 or c in(100,102,105) or 300<=c<=369 or 390<=c<=399 or 410<=c<=419 or 430<=c<=439 or 470<=c<=481 or c==999 or 1000<=c<=1009: return 'str'
    if 10<=c<=59 or 110<=c<=149 or 210<=c<=239 or 460<=c<=469 or 1010<=c<=1059: return 'float'
    return 'int'
def check(path):
    raw=open(path,'rb').read(); txt=raw.decode('utf-8'); L=txt.split('\r\n')
    if L[-1]=='':L=L[:-1]
    assert len(L)%2==0,'odd line count'
    P=[(int(L[i].strip()),L[i+1]) for i in range(0,len(L),2)]
    errs=[]
    for c,v in P:
        k=kind(c)
        try:
            if k=='float': float(v)
            elif k=='int': int(v)
        except: errs.append(f'bad value for code {c}: {v!r}')
    # sections
    secs=[P[i+1][1] for i,(c,v) in enumerate(P) if c==0 and v=='SECTION']
    want=['HEADER','CLASSES','TABLES','BLOCKS','ENTITIES','OBJECTS']
    if secs!=want: errs.append(f'sections {secs} != {want}')
    if P[-1]!=(0,'EOF'): errs.append('no EOF')
    # objects split
    objs=[];cur=None
    for c,v in P:
        if c==0: cur=[(c,v)];objs.append(cur)
        else: cur.append((c,v))
    handles={};seed=None
    for i,(c,v) in enumerate(P):
        if c==9 and v=='$HANDSEED': seed=int(P[i+1][1],16)
    for o in objs:
        h=[v for c,v in o if c in(5,105)]
        if o[0][1] in('SECTION','ENDSEC','EOF','ENDTAB','TABLE') and o[0][1]!='TABLE': continue
        if not h: errs.append('no handle: '+o[0][1]);continue
        if h[0] in handles: errs.append('dup handle '+h[0])
        handles[h[0]]=o[0][1]
    if seed is None: errs.append('no $HANDSEED')
    elif seed<=max(int(x,16) for x in handles): errs.append('HANDSEED too small')
    for o in objs:
        for c,v in o:
            if c in(330,350,360,340) and v!='0' and v not in handles: errs.append(f'{o[0][1]} refs missing handle {v}')
    tables=[dict(o)[2] for o in objs if o[0][1]=='TABLE']
    for t in ['VPORT','LTYPE','LAYER','STYLE','VIEW','UCS','APPID','DIMSTYLE','BLOCK_RECORD']:
        if t not in tables: errs.append('missing table '+t)
    names={(o[0][1],dict(o).get(2,'').upper()) for o in objs}
    for need in [('LTYPE','BYBLOCK'),('LTYPE','BYLAYER'),('LTYPE','CONTINUOUS'),('LAYER','0'),('APPID','ACAD'),('BLOCK_RECORD','*MODEL_SPACE'),('BLOCK_RECORD','*PAPER_SPACE'),('VPORT','*ACTIVE'),('DIMSTYLE','STANDARD')]:
        if need not in names: errs.append('missing record %s %s'%need)
    # table record counts vs 70
    i=0
    while i<len(objs):
        o=objs[i]
        if o[0][1]=='TABLE':
            name=dict(o)[2];n=0;j=i+1
            while objs[j][0][1]!='ENDTAB': n+=1;j+=1
            if int(dict(o)[70])<n: errs.append(f'table {name} count {dict(o)[70]} < {n}')
            i=j
        i+=1
    # entity layers exist, linetypes exist
    layers={dict(o).get(2) for o in objs if o[0][1]=='LAYER'}
    ltypes={dict(o).get(2,'').upper() for o in objs if o[0][1]=='LTYPE'}
    ent=False;counts={}
    for o in objs:
        if o[0]==(0,'SECTION'): ent=dict(o)[2]=='ENTITIES';continue
        if ent and o[0][1] not in('ENDSEC',):
            d=dict(o);counts[o[0][1]]=counts.get(o[0][1],0)+1
            if d.get(8) not in layers: errs.append(f'{o[0][1]} on unknown layer {d.get(8)}')
            if 6 in d and d[6].upper() not in ltypes: errs.append(f'unknown linetype {d[6]}')
    for o in objs:
        if o[0][1]=='LAYER' and dict(o).get(6,'CONTINUOUS').upper() not in ltypes: errs.append('layer linetype missing')
    return errs,counts
if __name__=='__main__':
    errs,counts=check(sys.argv[1]); print('entities',counts)
    print('\n'.join(errs) if errs else 'DXF OK'); sys.exit(1 if errs else 0)
