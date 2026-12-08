// ---------- Keyboard layouts (キーボード): presets, split generator, KLE import, KiCad export ----------
// Keys are kept in KLE units (1u = one key pitch) with kle-serial semantics: x,y = top-left of the first
// rectangle, w,h its size, optional second rectangle (x2,y2,w2,h2 relative to the first, for ISO/JIS Enter),
// r = rotation in degrees (clockwise on screen) about (rx,ry). Screen coordinates in u grow downwards.
var KB_SWITCH={mx:{px:19.05,py:19.05,cut:14,name:'MX'},choc:{px:18,py:17,cut:13.8,name:'Choc'}};
// Cherry-style stabiliser wire spacing (mm) by key length.
var KB_STAB=[[2,2.75,23.8],[3,3,38.1],[6,6,95.25],[6.25,6.25,100],[7,7,114.3]];
var kbSpec=null;
// KLE stores up to 12 legends per key; their order in the text depends on the alignment flag "a".
// Position numbers: 0-2 top (left, centre, right), 3-5 middle, 6-8 bottom, 9-11 front face.
var KB_LABEL_MAP=[[0,6,2,8,9,11,3,5,1,4,7,10],[1,7,-1,-1,9,11,4,-1,-1,-1,-1,10],[3,-1,5,-1,9,11,-1,-1,4,-1,-1,10],[4,-1,-1,-1,9,11,-1,-1,-1,-1,-1,10],
 [0,6,2,8,10,-1,3,5,1,4,7,-1],[1,7,-1,-1,10,-1,4,-1,-1,-1,-1,-1],[3,-1,5,-1,10,-1,-1,-1,4,-1,-1,-1],[4,-1,-1,-1,10,-1,-1,-1,-1,-1,-1,-1]];
var KB_DEFAULT_COLOR='#cccccc',KB_DEFAULT_TEXT='#000000';
// Validates the key data stored on a key's centre point when a drawing is opened.
function kbCleanMeta(m){
 const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('キーの情報が不正です');return v;},col=v=>typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v)?v:undefined;
 const out={w:num(m.w,0.25,24),h:num(m.h,0.25,12),sw:m.sw==='choc'?'choc':'mx',labels:Array.from({length:12},(_,i)=>typeof m.labels?.[i]==='string'?m.labels[i].slice(0,80):''),color:col(m.color)||KB_DEFAULT_COLOR,text:col(m.text)||KB_DEFAULT_TEXT,
  draw:{outline:m.draw?.outline!==false,cutout:m.draw?.cutout!==false,stab:m.draw?.stab!==false}};
 if(m.w2!=null){out.w2=num(m.w2,0.25,24);out.h2=num(m.h2,0.25,12);out.x2=num(m.x2||0,-12,12);out.y2=num(m.y2||0,-12,12);}
 return out;
}
function kbLabelsIn(raw,align){const out=Array(12).fill('');String(raw??'').split('\n').forEach((t,i)=>{const pos=KB_LABEL_MAP[align]?.[i]??-1;if(pos>=0&&t)out[pos]=t;});return out;}
function kbLabelsOut(labels){const inv=[];KB_LABEL_MAP[0].forEach((pos,i)=>{inv[pos]=i;});const arr=Array(12).fill('');(labels||[]).forEach((t,pos)=>{if(t)arr[inv[pos]]=t;});while(arr.length&&!arr.at(-1))arr.pop();return arr.join('\n');}

// --- presets (written here from the standard key sizes; no data copied from other projects) ---
function kbPresetRows(id){
 const F=['Esc',{x:1},'F1','F2','F3','F4',{x:0.5},'F5','F6','F7','F8',{x:0.5},'F9','F10','F11','F12'];
 const NAV0=[{x:0.25},'PrtSc','ScrLk','Pause'],NAV1=[{x:0.25},'Ins','Home','PgUp'],NAV2=[{x:0.25},'Del','End','PgDn'];
 const NUM1=[{x:0.25},'Num','/','*','-'],NUM2=[{x:0.25},'7','8','9',{h:2},'+'],NUM3=['4','5','6'],NUM4=['1','2','3',{h:2},'Enter'],NUM5=[{w:2},'0','.'];
 const A1=['`','1','2','3','4','5','6','7','8','9','0','-','=',{w:2},'Back'];
 const A2=[{w:1.5},'Tab','Q','W','E','R','T','Y','U','I','O','P','[',']',{w:1.5},'\\'];
 const A3=[{w:1.75},'Caps','A','S','D','F','G','H','J','K','L',';',"'",{w:2.25},'Enter'];
 const A4=[{w:2.25},'Shift','Z','X','C','V','B','N','M',',','.','/',{w:2.75},'Shift'];
 const A5=[{w:1.25},'Ctrl',{w:1.25},'Win',{w:1.25},'Alt',{w:6.25},'Space',{w:1.25},'Alt',{w:1.25},'Win',{w:1.25},'Menu',{w:1.25},'Ctrl'];
 const J1=['半/全','1','2','3','4','5','6','7','8','9','0','-','^','¥','BS'];
 const J2=[{w:1.5},'Tab','Q','W','E','R','T','Y','U','I','O','P','@','[',{x:0.25,w:1.25,h:2,w2:1.5,h2:1,x2:-0.25},'Enter'];
 const J3=[{w:1.75},'英数','A','S','D','F','G','H','J','K','L',';',':',']'];
 const J4=[{w:2.25},'Shift','Z','X','C','V','B','N','M',',','.','/','\\',{w:1.75},'Shift'];
 const J5=[{w:1.25},'Ctrl',{w:1.25},'Win',{w:1.25},'Alt',{w:1.25},'無変換',{w:2.5},'Space',{w:1.25},'変換',{w:1.25},'かな',{w:1.25},'Alt',{w:1.25},'Win',{w:1.25},'Menu',{w:1.25},'Ctrl'];
 const y=[{y:0.5}];
 switch(id){
  case 'ansi-full':return [[...F,...NAV0],[...y,...A1,...NAV1,...NUM1],[...A2,...NAV2,...NUM2],[...A3,{x:3.5},...NUM3],[...A4,{x:1.25},'↑',{x:1.25},...NUM4],[...A5,{x:0.25},'←','↓','→',{x:0.25},...NUM5]];
  case 'ansi-tkl':return [[...F,...NAV0],[...y,...A1,...NAV1],[...A2,...NAV2],A3,[...A4,{x:1.25},'↑'],[...A5,{x:0.25},'←','↓','→']];
  case 'ansi-60':return [A1,A2,A3,A4,A5];
  case 'ansi-65':return [['Esc',...A1.slice(1),'Del'],[...A2,'PgUp'],[...A3,'PgDn'],[{w:2.25},'Shift','Z','X','C','V','B','N','M',',','.','/',{w:1.75},'Shift','↑','End'],[{w:1.25},'Ctrl',{w:1.25},'Win',{w:1.25},'Alt',{w:6.25},'Space','Alt','Fn','Ctrl','←','↓','→']];
  case 'jis-full':return [[...F,...NAV0],[...y,...J1,...NAV1,...NUM1],[...J2,...NAV2,...NUM2],[...J3,{x:4.75},...NUM3],[...J4,{x:1.25},'↑',{x:1.25},...NUM4],[...J5,{x:0.25},'←','↓','→',{x:0.25},...NUM5]];
  case 'jis-tkl':return [[...F,...NAV0],[...y,...J1,...NAV1],[...J2,...NAV2],J3,[...J4,{x:1.25},'↑'],[...J5,{x:0.25},'←','↓','→']];
  case 'jis-60':return [J1,J2,J3,J4,J5];
  case 'ortho-4x10':case 'ortho-4x12':case 'ortho-5x12':case 'ortho-5x14':case 'ortho-5x15':case 'ortho-6x15':return kbOrthoRows(id);
  case 'numpad':return [['Num','/','*','-'],['7','8','9',{h:2},'+'],['4','5','6'],['1','2','3',{h:2},'Enter'],[{w:2},'0','.']];
 }
 throw Error('配列が見つかりません');
}
// Ortholinear (格子) layouts: every key 1u on a square grid. The labels follow the usual QWERTY places.
function kbOrthoRows(id){
 const R={
  '4x10':[['Q','W','E','R','T','Y','U','I','O','P'],['A','S','D','F','G','H','J','K','L',';'],['Z','X','C','V','B','N','M',',','.','/'],['Ctrl','Win','Alt','Lower','Space','Space','Raise','Alt','Fn','Enter']],
  '4x12':[['Tab','Q','W','E','R','T','Y','U','I','O','P','BS'],['Esc','A','S','D','F','G','H','J','K','L',';',"'"],['Shift','Z','X','C','V','B','N','M',',','.','/','Enter'],['Ctrl','Win','Alt','Fn','Lower','Space','Space','Raise','←','↓','↑','→']],
  '5x14':[['Esc','1','2','3','4','5','6','7','8','9','0','-','=','BS'],['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],['Caps','A','S','D','F','G','H','J','K','L',';',"'",'Enter','PgUp'],['Shift','Z','X','C','V','B','N','M',',','.','/','Shift','↑','PgDn'],['Ctrl','Win','Alt','Fn','Lower','Space','Space','Raise','Alt','Menu','Ctrl','←','↓','→']]};
 R['5x12']=[['`','1','2','3','4','5','6','7','8','9','0','Del'],...R['4x12']];
 // 15 columns: a middle column (Home/End/...) between the hands
 R['5x15']=R['5x14'].map((r,i)=>[...r.slice(0,7),['Home','End','Ins','Del','Space'][i],...r.slice(7)]);
 R['6x15']=[['Esc','F1','F2','F3','F4','F5','F6','PrtSc','F7','F8','F9','F10','F11','F12','Pause'],...R['5x15']];
 return R[id.replace('ortho-','')].map(r=>[...r]);
}
// Joins the two middle 1u space keys of the bottom row into one 2u key (the common "MIT" bottom row).
function kbMergeSpace(rows){const last=rows.at(-1),i=last.findIndex((t,k)=>t==='Space'&&last[k+1]==='Space');if(i<0)return rows;return [...rows.slice(0,-1),[...last.slice(0,i),{w:2},'Space',...last.slice(i+2)]];}
// Split keyboard with column stagger (generic, all values chosen by the user).
function kbSplitKeys({rows=3,cols=6,thumbs=3,angle=10,stagger='std',gap=40,pitch}){
 const STAG={std:[0,0,0.25,0.375,0.25,0.125],mild:[0,0,0.125,0.25,0.125,0],none:[0,0,0,0,0,0]}[stagger]||[0,0,0,0,0,0];
 const offs=cols===6?STAG:STAG.slice(1),top=Math.max(...offs),left=[];
 for(let c=0;c<cols;c++)for(let r=0;r<rows;r++)left.push({x:c,y:r+top-offs[c],w:1,h:1,r:0,rx:0,ry:0,label:''});
 // thumb keys fan out from under the index finger
 const baseX=cols-thumbs+(thumbs>2?0.5:1),baseY=rows+top-offs[cols-2]+0.15;
 for(let k=0;k<thumbs;k++){const a=k*angle,cx=baseX+k*1.04+0.5,cy=baseY+0.5+k*k*0.07+k*Math.sin(a*Math.PI/180)*0.35;left.push({x:cx-0.5,y:cy-0.5,w:1,h:1,r:a,rx:cx,ry:cy,label:''});}
 const widthU=Math.max(...left.map(k=>k.r?k.rx+0.75:k.x+k.w)),gapU=gap/pitch.px,right=left.map(k=>{const m=2*widthU+gapU;return k.r?{...k,x:m-k.x-k.w,rx:m-k.rx,r:-k.r}:{...k,x:m-k.x-k.w};});
 return [...left,...right].map(k=>({...k,x2:0,y2:0,w2:k.w,h2:k.h,labels:Array(12).fill(''),color:KB_DEFAULT_COLOR,text:KB_DEFAULT_TEXT}));
}
// Relaxed KLE text (unquoted keys, no outer brackets) -> JSON value.
function kbParseText(text){
 text=String(text||'').trim();if(!text)throw Error('KLEデータが空です');
 const tries=[text,'['+text+']'];
 for(const t of [...tries,...tries.map(t=>t.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":'))]){try{return JSON.parse(t);}catch{}}
 throw Error('KLE・VIA・QMK のどれとしても読めませんでした');
}
// Any supported format -> flat key list in KLE units.
function kbKeysFrom(data){
 if(!Array.isArray(data)){
  if(data?.layouts?.keymap)return kbKeysFrom(data.layouts.keymap);                      // VIA
  if(data?.layouts&&typeof data.layouts==='object'){const first=Object.values(data.layouts)[0];   // QMK info.json
   if(first?.layout)return first.layout.map(k=>({x:k.x,y:k.y,w:k.w||1,h:k.h||1,r:k.r||0,rx:k.rx||0,ry:k.ry||0,x2:0,y2:0,w2:k.w||1,h2:k.h||1,label:k.label||'',labels:kbLabelsIn(k.label||'',4),color:KB_DEFAULT_COLOR,text:KB_DEFAULT_TEXT}));}
  throw Error('対応していない形式です（KLE・VIA・QMK info.json）');
 }
 const keys=[];let c={x:0,y:0,w:1,h:1,x2:0,y2:0,w2:0,h2:0,r:0,rx:0,ry:0},clx=0,cly=0,align=4,color=KB_DEFAULT_COLOR,text=KB_DEFAULT_TEXT;
 for(const row of data){
  if(!Array.isArray(row))continue;                 // metadata object
  for(const item of row){
   if(typeof item==='string'){keys.push({...c,w2:c.w2||c.w,h2:c.h2||c.h,label:item,labels:kbLabelsIn(item,align),color,text});c.x+=c.w;c.w=c.h=1;c.x2=c.y2=c.w2=c.h2=0;}
   else if(item&&typeof item==='object'){
    if(item.a!=null)align=item.a;if(typeof item.c==='string')color=item.c;if(typeof item.t==='string')text=item.t.split('\n')[0]||KB_DEFAULT_TEXT;
    if(item.r!=null)c.r=item.r;
    if(item.rx!=null){c.rx=clx=item.rx;c.x=clx;c.y=cly;}
    if(item.ry!=null){c.ry=cly=item.ry;c.x=clx;c.y=cly;}
    if(item.x)c.x+=item.x;if(item.y)c.y+=item.y;
    if(item.w){c.w=c.w2=item.w;}if(item.h){c.h=c.h2=item.h;}
    if(item.x2)c.x2=item.x2;if(item.y2)c.y2=item.y2;if(item.w2)c.w2=item.w2;if(item.h2)c.h2=item.h2;
   }
  }
  c.y++;c.x=c.rx;
 }
 if(!keys.length)throw Error('キーが見つかりませんでした');
 return keys;
}
function kbLabel(raw){const parts=String(raw||'').split('\n').map(s=>s.trim()).filter(Boolean);return parts.find(p=>!/^\d+\s*,\s*\d+$/.test(p))||parts[0]||'';}
// Shape of one key around its switch centre, in u, unrotated: list of polygon points (screen orientation, y down).
function kbShape(k){
 const r1=[k.x,k.y,k.x+k.w,k.y+k.h],second=(k.w2!==k.w||k.h2!==k.h||k.x2||k.y2)?[k.x+k.x2,k.y+k.y2,k.x+k.x2+k.w2,k.y+k.y2+k.h2]:null;
 const cx=k.x+k.w/2,cy=k.y+k.h/2;
 let poly;
 if(!second)poly=[[r1[0],r1[1]],[r1[2],r1[1]],[r1[2],r1[3]],[r1[0],r1[3]]];
 else{ // outline of the union of two rectangles, traced on the grid of their edges
  const xs=[...new Set([r1[0],r1[2],second[0],second[2]])].sort((a,b)=>a-b),ys=[...new Set([r1[1],r1[3],second[1],second[3]])].sort((a,b)=>a-b);
  const inR=(r,x,y)=>x>r[0]-1e-9&&x<r[2]+1e-9&&y>r[1]-1e-9&&y<r[3]+1e-9,filled=(i,j)=>i>=0&&j>=0&&i<xs.length-1&&j<ys.length-1&&[r1,second].some(r=>inR(r,(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2));
  // boundary edges, directed clockwise on screen (filled cell on the right)
  const edges=new Map(),add=(a,b)=>edges.set(a.join(),b);
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){if(!filled(i,j))continue;
   if(!filled(i,j-1))add([xs[i],ys[j]],[xs[i+1],ys[j]]);if(!filled(i+1,j))add([xs[i+1],ys[j]],[xs[i+1],ys[j+1]]);
   if(!filled(i,j+1))add([xs[i+1],ys[j+1]],[xs[i],ys[j+1]]);if(!filled(i-1,j))add([xs[i],ys[j+1]],[xs[i],ys[j]]);}
  const start=[...edges.keys()][0].split(',').map(Number);poly=[start];let p=edges.get(start.join());
  while(p&&p.join()!==start.join()&&poly.length<40){poly.push(p);p=edges.get(p.join());}
  poly=poly.filter((q,i)=>{const a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length];return Math.abs((q[0]-a[0])*(b[1]-q[1])-(q[1]-a[1])*(b[0]-q[0]))>1e-9;});
  // start at the top-left-most corner so the first edge runs along +x
  const s=poly.reduce((best,q,i)=>q[1]<poly[best][1]-1e-9||(Math.abs(q[1]-poly[best][1])<1e-9&&q[0]<poly[best][0])?i:best,0);poly=[...poly.slice(s),...poly.slice(0,s)];
 }
 return {poly:poly.map(([x,y])=>[x-cx,y-cy]),second:!!second};
}
// Key centre in u after rotation (screen orientation).
function kbCentre(k){const cx=k.x+k.w/2,cy=k.y+k.h/2,a=(k.r||0)*Math.PI/180,dx=cx-k.rx,dy=cy-k.ry;return {x:k.rx+dx*Math.cos(a)-dy*Math.sin(a),y:k.ry+dx*Math.sin(a)+dy*Math.cos(a)};}
// u (screen) -> world mm, origin = top-left of the layout's bounding box at base.
function kbLayout(keys,sw){
 const pts=[];for(const k of keys){const c=kbCentre(k),{poly}=kbShape(k),a=(k.r||0)*Math.PI/180;for(const [x,y] of poly)pts.push([c.x+x*Math.cos(a)-y*Math.sin(a),c.y+x*Math.sin(a)+y*Math.cos(a)]);}
 const minX=Math.min(...pts.map(p=>p[0])),minY=Math.min(...pts.map(p=>p[1])),maxX=Math.max(...pts.map(p=>p[0])),maxY=Math.max(...pts.map(p=>p[1]));
 return {minX,minY,widthMM:(maxX-minX)*sw.px,heightMM:(maxY-minY)*sw.py};
}
const kbFmt=v=>String(Math.round(v*1000)/1000);
function kbKeyName(k,sw,angle){return `キー ${kbFmt(k.w)}u${k.h!==1?'×'+kbFmt(k.h)+'u':''}${(k.w2!==k.w||k.h2!==k.h||k.x2||k.y2)?'（L字）':''} ${sw.name}${angle?' '+kbFmt(angle)+'°':''}`;}
// Entities of one key around (0,0) in world mm (y up), rotated by -r.
function kbKeyEntities(k,sw,opt){
 const a=-(k.r||0)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),T=(x,y)=>({x:Math.round((x*cs-y*sn)*1e6)/1e6,y:Math.round((x*sn+y*cs)*1e6)/1e6});
 const es=[],id=()=>crypto.randomUUID(),{poly}=kbShape(k);
 const second=k.w2!==k.w||k.h2!==k.h||k.x2||k.y2;
 es.push({id:id(),type:'point',x:0,y:0,kbKey:{w:k.w,h:k.h,...(second?{x2:k.x2,y2:k.y2,w2:k.w2,h2:k.h2}:{}),sw:sw.name==='Choc'?'choc':'mx',labels:(k.labels||kbLabelsIn(k.label,4)).slice(0,12),color:k.color||KB_DEFAULT_COLOR,text:k.text||KB_DEFAULT_TEXT,draw:{outline:!!opt.outline,cutout:!!opt.cutout,stab:!!opt.stab}}});
 if(opt.outline)es.push({id:id(),type:'polyline',closed:true,appearance:{width:0.7},vertices:poly.map(([x,y])=>T(x*sw.px,-y*sw.py))});
 if(opt.cutout){const h=sw.cut/2;es.push({id:id(),type:'polyline',closed:true,vertices:[[-h,h],[h,h],[h,-h],[-h,-h]].map(([x,y])=>T(x,y))});}
 if(opt.stab){const len=Math.max(k.w,k.h),vertical=k.h>k.w,st=KB_STAB.find(([lo,hi])=>len>=lo-1e-9&&len<=hi+1e-9);
  if(st&&len>=2){const d=st[2]/2;for(const s of [-1,1]){const p=vertical?T(0,s*d):T(s*d,0);es.push({id:id(),type:'circle',x:p.x,y:p.y,r:1.5,appearance:{width:0.7}});}}}
 return es;
}
// Adds one key (as a block instance) to ents/blocks; reuses an identical block definition when there is one.
// The KLE data stays on the instance's centre point (kbKey), which block definitions do not keep.
function kbAddKey(state,centre,k,sw,opt){
 const strip=list=>list.map(({id,block,nesting,circleId,kbKey,...e})=>JSON.stringify(e,(key,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v)).sort().join('|');
 const angle=Math.round((k.r||0)*1000)/1000,name=kbKeyName(k,sw,angle),local=kbKeyEntities(k,sw,opt),meta=local.find(e=>e.kbKey).kbKey,sig=strip(local);
 const def=state.blocks.find(d=>!d.archived&&d.name===name&&strip(d.entities)===sig);
 let added;
 if(def){added=instantiateBlock(def,centre);state.ents.push(...added);}
 else{const es=local.map(e=>shiftBlockEntity(e,centre.x,centre.y)),ids=new Set(es.map(e=>e.id)),result=createBlock([...state.ents,...es],ids,name,centre,state.blocks),reg=registerBlock(state.blocks,result.definition,result.entities);
  for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;state.ents=result.entities;state.blocks=reg.blocks;added=result.entities.filter(e=>result.ids.has(e.id));}
 const pt=added.find(e=>e.type==='point');
 if(pt){const i=state.ents.indexOf(pt);state.ents[i]={...pt,kbKey:structuredClone(meta)};}
 return state;
}
function kbPlace(base,spec){
 const sw=KB_SWITCH[spec.switch],keys=spec.keys,box=kbLayout(keys,sw),state={ents:[...drawing.entities],blocks:drawing.blocks};
 for(const k of keys){const c=kbCentre(k);kbAddKey(state,{x:base.x+(c.x-box.minX)*sw.px,y:base.y-(c.y-box.minY)*sw.py},k,sw,spec);}
 commit(state.ents,`キー ${keys.length}個を配置しました（${kbFmt(box.widthMM)} × ${kbFmt(box.heightMM)} mm）`,state.blocks);
}
function keyboardClick(p){try{if(!kbSpec)return;kbPlace(p,kbSpec);kbSpec=null;setTool('select');update();}catch(err){status(err.message);}}
function keyboardInstruction(){return kbSpec?`配列の左上（左上のキーの外形の角）をクリック。座標を数字で入力しても置けます。Escで中止。`:'';}

// --- reading keys back from the drawing (for export) ---
function kbGroups(){
 const defs=new Map(drawing.blocks.map(d=>[d.id,d])),groups=new Map();
 for(const e of drawing.entities){if(!e.block)continue;const d=defs.get(e.block.definitionId);if(!d||!/^キー /.test(d.name))continue;
  if(!groups.has(e.block.id))groups.set(e.block.id,{id:e.block.id,name:d.name,es:[]});groups.get(e.block.id).es.push(e);}
 return [...groups.values()];
}
// One key read back from the drawing: centre (world mm), size and shape (u), rotation (deg, KLE sense), legends, colours.
function kbKeyFromGroup(g){
 const pt=g.es.find(e=>e.type==='point');if(!pt)return null;
 const m=g.name.match(/^キー ([\d.]+)u(?:×([\d.]+)u)?(（L字）)? (MX|Choc)(?: (-?[\d.]+)°)?/);if(!m&&!pt.kbKey)return null;
 const meta=pt.kbKey||{w:+m[1],h:m[2]?+m[2]:1,...(m[3]?{x2:-0.25,y2:0,w2:1.5,h2:1}:{}),sw:m[4]==='Choc'?'choc':'mx',labels:Array(12).fill(''),color:KB_DEFAULT_COLOR,text:KB_DEFAULT_TEXT,draw:{outline:true,cutout:true,stab:true}};
 const sw=KB_SWITCH[meta.sw]||KB_SWITCH.mx;
 // rotation from the geometry, so rotating the block with the rotate tool is picked up
 const poly=g.es.filter(e=>e.type==='polyline').sort((a,b)=>b.vertices.length-a.vertices.length||(Math.hypot(b.vertices[1].x-b.vertices[0].x,b.vertices[1].y-b.vertices[0].y)-Math.hypot(a.vertices[1].x-a.vertices[0].x,a.vertices[1].y-a.vertices[0].y)))[0];
 let r=poly?-Math.atan2(poly.vertices[1].y-poly.vertices[0].y,poly.vertices[1].x-poly.vertices[0].x)*180/Math.PI:(m?+(m[5]||0):0);
 r=Math.round(r*1000)/1000;if(Math.abs(r)<1e-6)r=0;
 const iso=meta.w2!=null&&(meta.w2!==meta.w||meta.h2!==meta.h||meta.x2||meta.y2)?{x2:meta.x2||0,y2:meta.y2||0,w2:meta.w2,h2:meta.h2}:null;
 return {id:g.id,cx:pt.x,cy:pt.y,w:meta.w,h:meta.h,r,iso,sw,labels:meta.labels||Array(12).fill(''),label:(meta.labels||[]).find(Boolean)||'',color:meta.color||KB_DEFAULT_COLOR,text:meta.text||KB_DEFAULT_TEXT,draw:meta.draw||{outline:true,cutout:true,stab:true}};
}
function kbDrawingKeys(onlySelected){
 let gs=kbGroups();
 if(onlySelected){const sel=gs.filter(g=>g.es.some(e=>selected.has(e.id)));if(sel.length)gs=sel;}
 return gs.map(kbKeyFromGroup).filter(Boolean);
}
// Sorted the way kbplacer numbers switches: rows from the top, left to right; rotated keys afterwards.
function kbSorted(keys){
 const sw=keys[0].sw,u=keys.map(k=>({...k,ux:k.cx/sw.px,uy:-k.cy/sw.py}));
 const minX=Math.min(...u.map(k=>k.ux-k.w/2)),minY=Math.min(...u.map(k=>k.uy-k.h/2));for(const k of u){k.ux-=minX;k.uy-=minY;}
 const flat=u.filter(k=>!k.r).sort((a,b)=>(a.uy-a.h/2)-(b.uy-b.h/2)||a.ux-b.ux),rot=u.filter(k=>k.r).sort((a,b)=>a.uy-b.uy||a.ux-b.ux);
 const rows=[];for(const k of flat){const top=k.uy-k.h/2,row=rows.find(r=>Math.abs(r.top-top)<0.05);if(row)row.keys.push(k);else rows.push({top,keys:[k]});}
 rows.sort((a,b)=>a.top-b.top);for(const r of rows)r.keys.sort((a,b)=>a.ux-b.ux);
 return {rows,rot,order:[...rows.flatMap(r=>r.keys),...rot]};
}
function kbToKLE(keys){
 const {rows,rot}=kbSorted(keys),R=v=>Math.round(v*1e4)/1e4,out=[];let curY=0,color=KB_DEFAULT_COLOR,text=KB_DEFAULT_TEXT,first=true;
 const props=(k,extra)=>{const p={...extra};if(first){p.a=0;first=false;}if(k.color!==color){p.c=k.color;color=k.color;}if(k.text!==text){p.t=k.text;text=k.text;}
  if(k.w!==1)p.w=R(k.w);if(k.h!==1)p.h=R(k.h);if(k.iso){if(k.iso.x2)p.x2=R(k.iso.x2);if(k.iso.y2)p.y2=R(k.iso.y2);p.w2=R(k.iso.w2);p.h2=R(k.iso.h2);}return p;};
 const label=k=>kbLabelsOut(k.labels&&k.labels.some(Boolean)?k.labels:[k.label||'']);
 for(const r of rows){const row=[];let curX=0;r.keys.forEach((k,i)=>{const x=R(k.ux-k.w/2),extra={};if(i===0&&Math.abs(r.top-curY)>1e-4)extra.y=R(r.top-curY);if(Math.abs(x-curX)>1e-4)extra.x=R(x-curX);const p=props(k,extra);if(Object.keys(p).length)row.push(p);row.push(label(k));curX=x+k.w;});out.push(row);curY=r.top+1;}
 for(const k of rot){out.push([props(k,{r:R(k.r),rx:R(k.ux),ry:R(k.uy),x:R(-k.w/2),y:R(-k.h/2)}),label(k)]);}
 return JSON.stringify(out);
}
// Board outline: convex hull of each group of keys, grown by margin with rounded corners of the given radius.
function kbOutline(keys,margin,radius,shape='rect'){
 const pts=k=>{const a=-k.r*Math.PI/180,hw=k.w*k.sw.px/2,hh=k.h*k.sw.py/2,cs=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]];if(k.iso){const x0=-hw,y0=hh;cs.push([x0+k.iso.x2*k.sw.px,y0],[x0+(k.iso.x2+k.iso.w2)*k.sw.px,y0],[x0+k.iso.x2*k.sw.px,y0-k.iso.h2*k.sw.py]);}
  return cs.map(([x,y])=>({x:k.cx+x*Math.cos(a)-y*Math.sin(a),y:k.cy+x*Math.sin(a)+y*Math.cos(a)}));};
 // keys less than 3/4 of a key apart form one board; farther groups (split halves) get their own outline
 const P=keys.map(pts),parent=keys.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 const bb=ps=>[Math.min(...ps.map(p=>p.x)),Math.min(...ps.map(p=>p.y)),Math.max(...ps.map(p=>p.x)),Math.max(...ps.map(p=>p.y))],B=P.map(bb),tol=keys[0].sw.px*0.75;
 for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)if(B[i][0]-tol<B[j][2]&&B[j][0]-tol<B[i][2]&&B[i][1]-tol<B[j][3]&&B[j][1]-tol<B[i][3])parent[find(i)]=find(j);
 const groups=new Map();keys.forEach((_,i)=>{const r=find(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(...P[i]);});
 radius=Math.max(0,Math.min(radius,margin));const es=[],id=()=>crypto.randomUUID(),rd=v=>Math.round(v*1e6)/1e6;
 for(const ps of groups.values()){
  // convex hull (counter-clockwise, world y up)
  const s=[...ps].sort((a,b)=>a.x-b.x||a.y-b.y),cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lo=[],hi=[];
  for(const p of s){while(lo.length>1&&cr(lo.at(-2),lo.at(-1),p)<=1e-9)lo.pop();lo.push(p);}
  for(const p of s.reverse()){while(hi.length>1&&cr(hi.at(-2),hi.at(-1),p)<=1e-9)hi.pop();hi.push(p);}
  let hull=[...lo.slice(0,-1),...hi.slice(0,-1)];
  if(shape==='rect'){const [x0,y0,x1,y1]=bb(ps);hull=[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];}
  const normal=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);return {x:dy/l,y:-dx/l};};
  // sharp offset by (margin - radius)
  const d1=margin-radius;if(d1>0){const n=hull.map((p,i)=>normal(p,hull[(i+1)%hull.length]));hull=hull.map((p,i)=>{const a=n[(i+hull.length-1)%hull.length],b=n[i],k=d1/(1+a.x*b.x+a.y*b.y);return {x:p.x+(a.x+b.x)*k,y:p.y+(a.y+b.y)*k};});}
  const n=hull.map((p,i)=>normal(p,hull[(i+1)%hull.length]));
  hull.forEach((p,i)=>{const q=hull[(i+1)%hull.length],m=n[i];es.push({id:id(),type:'line',x:rd(p.x+m.x*radius),y:rd(p.y+m.y*radius),x2:rd(q.x+m.x*radius),y2:rd(q.y+m.y*radius)});
   if(radius>0){const a=n[(i+hull.length-1)%hull.length],start=Math.atan2(a.y,a.x);let sweep=Math.atan2(m.y,m.x)-start;while(sweep<=0)sweep+=2*Math.PI;while(sweep>2*Math.PI)sweep-=2*Math.PI;
    if(sweep>1e-6&&sweep<Math.PI*2-1e-6){let st=start;if(st<0)st+=2*Math.PI;es.push({id:id(),type:'arc',x:rd(p.x),y:rd(p.y),r:radius,start:st,sweep});}}});
 }
 return es;
}
function kbDownload(name,text,type){const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}

(function installKeyboard(){
 names2['keyboard-place']='キーボード';
 const dlg=$('keyboard-dialog'),msg=t=>{$('kb-message').textContent=t;};
 let pane='make';
 const setPane=v=>{pane=v;$('kb-pane-make').hidden=v!=='make';$('kb-pane-kicad').hidden=v!=='kicad';$('kb-tab-make').setAttribute('aria-selected',String(v==='make'));$('kb-tab-kicad').setAttribute('aria-selected',String(v==='kicad'));if(v==='kicad')found();};
 $('kb-tab-make').onclick=()=>setPane('make');$('kb-tab-kicad').onclick=()=>setPane('kicad');
 const sw=()=>KB_SWITCH[$('kb-switch').value];
 function keys(){
  const p=$('kb-preset').value;
  if(p==='split')return kbSplitKeys({rows:+$('kb-rows').value,cols:+$('kb-cols').value,thumbs:+$('kb-thumbs').value,angle:+$('kb-thumb-angle').value||0,stagger:$('kb-stagger').value,gap:+$('kb-gap').value||0,pitch:sw()});
  if(p==='kle')return kbKeysFrom(kbParseText($('kb-kle-text').value));
  const rows=kbPresetRows(p);return kbKeysFrom(p.startsWith('ortho-')&&$('kb-mit').checked?kbMergeSpace(rows):rows);
 }
 function summary(){$('kb-split').hidden=$('kb-preset').value!=='split';$('kb-mit-row').hidden=!$('kb-preset').value.startsWith('ortho-');$('kb-kle').hidden=$('kb-preset').value!=='kle';
  try{const k=keys(),b=kbLayout(k,sw());$('kb-summary').textContent=`${k.length}キー・${kbFmt(b.widthMM)} × ${kbFmt(b.heightMM)} mm（${sw().name}）`;$('kb-place').disabled=false;}
  catch(e){$('kb-summary').textContent=$('kb-preset').value==='kle'&&!$('kb-kle-text').value.trim()?'KLEデータを貼り付けてください':e.message;$('kb-place').disabled=true;}}
 for(const id of ['kb-mit','kb-preset','kb-switch','kb-rows','kb-cols','kb-thumbs','kb-thumb-angle','kb-stagger','kb-gap','kb-kle-text'])$(id).addEventListener('input',summary);
 $('kb-kle-text').addEventListener('keydown',e=>e.stopPropagation());
 $('kb-kle-file').onchange=async()=>{const f=$('kb-kle-file').files[0];if(!f)return;$('kb-kle-text').value=await f.text();summary();};
 $('kb-place').onclick=()=>{try{if(!$('kb-outline').checked&&!$('kb-cutout').checked)throw Error('キーの外形かスイッチの穴のどちらかは描いてください');
   kbSpec={keys:keys(),switch:$('kb-switch').value,outline:$('kb-outline').checked,cutout:$('kb-cutout').checked,stab:$('kb-stab').checked};dlg.close();setTool('keyboard-place');}
  catch(e){$('kb-summary').textContent=e.message;}};
 $('kb-cancel').onclick=()=>dlg.close();$('kb-close2').onclick=()=>dlg.close();
 // KiCad export
 const target=()=>{const k=kbDrawingKeys(true);if(!k.length)throw Error('図面にキーがありません。「配列を作る」で置いてください');if(new Set(k.map(x=>x.sw.name)).size>1)throw Error('MX と Choc のキーが混ざっています。どちらかだけを選んでください');return k;};
 function found(){try{const k=kbDrawingKeys(true),all=kbDrawingKeys(false);$('kb-found').textContent=all.length?`${k.length}キーが対象${k.length<all.length?'（選択中）':''}・${k[0].sw.name}`:'図面にキーがありません';}catch(e){$('kb-found').textContent=e.message;}}
 const docName=()=>(documentName||'keyboard').replace(/[\\/:*?"<>|]/g,'_');
 $('kb-export-kle').onclick=()=>{try{const k=target();kbDownload(docName()+'-layout.json',kbToKLE(k),'application/json');msg(`KLE JSON を保存しました（${k.length}キー）`);}catch(e){msg(e.message);}};
 $('kb-copy-kle').onclick=async()=>{try{const k=target();await navigator.clipboard.writeText(kbToKLE(k));msg('KLE JSON をコピーしました。keyboard-layout-editor.com の Raw data に貼り付けられます');}catch(e){msg(e.message);}};
 const outline=()=>{const k=target(),m=+$('kb-margin').value,r=+$('kb-radius').value;if(!(m>=0)||!(r>=0))throw Error('余白と半径は0以上の数で入力してください');return {k,es:kbOutline(k,m,r,$('kb-shape').value)};};
 $('kb-draw-outline').onclick=()=>{try{const {es}=outline(),ul=currentUserLayer();commit([...drawing.entities,...es.map(e=>({...e,userLayer:ul}))],'基板の外形を描きました');dlg.close();update();}catch(e){msg(e.message);}};
 $('kb-export-dxf').onclick=()=>{try{const {k,es}=outline(),first=kbSorted(k).order[0],sh=e=>e.type==='line'?{...e,x:e.x-first.cx,y:e.y-first.cy,x2:e.x2-first.cx,y2:e.y2-first.cy}:{...e,x:e.x-first.cx,y:e.y-first.cy};
   const r=exportDXF({entities:es.map(sh),layers:drawing.layers,blocks:[],paper:drawing.paper},{name:docName()});kbDownload(docName()+'-edge-cuts.dxf',r.text,'application/dxf');msg('基板外形の DXF を保存しました。原点は左上のキー（SW1）のスイッチの中心です');}catch(e){msg(e.message);}};
 window.openKeyboardDialog=()=>{summary();msg('');setPane(pane);dlg.showModal();};
 $('keyboard-open').onclick=window.openKeyboardDialog;
 summary();
})();
// for tests and for anyone scripting the app from the developer console
window.atelierKeyboard={presetRows:kbPresetRows,keysFrom:kbKeysFrom,parseText:kbParseText,centre:kbCentre,splitKeys:kbSplitKeys,drawingKeys:kbDrawingKeys,toKLE:kbToKLE,outline:kbOutline,
 placedKeyNames:()=>{const defs=new Map(drawing.blocks.map(d=>[d.id,d.name])),g=new Map();for(const e of drawing.entities)if(e.block&&/^キー /.test(defs.get(e.block.definitionId)||''))g.set(e.block.id,defs.get(e.block.definitionId));return [...g.values()];}};
