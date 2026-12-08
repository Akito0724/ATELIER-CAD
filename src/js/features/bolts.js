// ---------- v0.60: standard bolts & screws ----------
// Values: hexagon bolt JIS B 1180 (s, k, b for l<=125); hexagon socket head cap screw JIS B 1176 (dk, k, s, b);
// cross recessed pan head ISO 7045 / JIS B 1111 (dk, k); a domestic pan-head variant (MISUMI catalogue A/E);
// cross recessed countersunk ISO 7046 / JIS B 1111 (dk, k). Coarse pitches. Drawn per JIS simplified representation.
var PITCH60={'M2':0.4,'M2.5':0.45,'M3':0.5,'M4':0.7,'M5':0.8,'M6':1,'M8':1.25,'M10':1.5,'M12':1.75};
var BOLTS60={
 hex:{name:'六角ボルト',std:'JIS B 1180（ISO 4014・4017）',head:'hex',sizes:{M3:{s:5.5,k:2,b:12},M4:{s:7,k:2.8,b:14},M5:{s:8,k:3.5,b:16},M6:{s:10,k:4,b:18},M8:{s:13,k:5.3,b:22},M10:{s:16,k:6.4,b:26},M12:{s:18,k:7.5,b:30}}},
 socket:{name:'六角穴付きボルト',std:'JIS B 1176（ISO 4762）',head:'socket',sizes:{M3:{dk:5.5,k:3,s:2.5,b:18},M4:{dk:7,k:4,s:3,b:20},M5:{dk:8.5,k:5,s:4,b:22},M6:{dk:10,k:6,s:5,b:24},M8:{dk:13,k:8,s:6,b:28},M10:{dk:16,k:10,s:8,b:32},M12:{dk:18,k:12,s:10,b:36}}},
 pan:{name:'十字穴付きなべ小ねじ',std:'JIS B 1111（ISO 7045）',head:'pan',sizes:{M2:{dk:4,k:1.6},'M2.5':{dk:5,k:2.1},M3:{dk:5.6,k:2.4},M4:{dk:8,k:3.1},M5:{dk:9.5,k:3.7},M6:{dk:12,k:4.6},M8:{dk:16,k:6}}},
 panjp:{name:'十字穴付きなべ小ねじ',std:'国内流通品の寸法（ミスミ掲載値）',label:'十字穴付きなべ小ねじ（国内流通品の寸法）',head:'pan',sizes:{M2:{dk:3.5,k:1.3},'M2.5':{dk:4.5,k:1.7},M3:{dk:5.5,k:2},M4:{dk:7,k:2.6},M5:{dk:9,k:3.3},M6:{dk:10.5,k:3.9}}},
 csk:{name:'十字穴付き皿小ねじ',std:'JIS B 1111（ISO 7046）',head:'csk',sizes:{M2:{dk:3.8,k:1.2},'M2.5':{dk:4.7,k:1.5},M3:{dk:5.5,k:1.65},M4:{dk:8.4,k:2.7},M5:{dk:9.3,k:2.7},M6:{dk:11.3,k:3.3},M8:{dk:15.8,k:4.65}}}};
var BOLT_LENGTHS60=[3,4,5,6,8,10,12,14,16,18,20,22,25,28,30,35,40,45,50,55,60,65,70,75,80,90,100,110,120];
// Returns entities in local coordinates: axis on y=0, tip toward +x, origin = bearing face centre
// (countersunk: top of the head). Shapes are {t:'line'|'arc'|'circle', ..., w:'thin'|'center'|undefined}.
function boltShapes60(kind,size,len,view){
 const B=BOLTS60[kind],D=B?.sizes[size];if(!D)throw Error('この種類にない呼びです');
 const d=Number(size.slice(1)),P=PITCH60[size],d1=d-1.0825*P,c=(d-d1)/2,l=Number(len);
 const csk=B.head==='csk',minL=csk?D.k+c+0.5:c+0.5;
 if(!(l>=minL&&l<=300))throw Error(`長さは ${Math.ceil(minL)}〜300 mm で指定してください`);
 const out=[],L=(x1,y1,x2,y2,w)=>out.push({t:'line',x1,y1,x2,y2,w}),A=(x,y,r,a0,sw)=>out.push({t:'arc',x,y,r,start:a0,sweep:sw}),C=(x,y,r,w)=>out.push({t:'circle',x,y,r,w});
 const R=(D.dk||D.s/Math.cos(Math.PI/6))/2,headTop=csk?0:-D.k;
 let threadFrom=csk?D.k:0;
 if(B.sizes[size].b&&l>=D.b+2*d)threadFrom=l-D.b; // partial thread when the plain shank would be at least 2d long
 const info={d,P,d1,threadLen:l-threadFrom,full:threadFrom<=(csk?D.k:0)+1e-9,R};
 if(view!=='top'){
  const s0=csk?D.k:0;
  L(s0,d/2,l-c,d/2);L(s0,-d/2,l-c,-d/2);L(l-c,d/2,l,d1/2);L(l-c,-d/2,l,-d1/2);L(l,-d1/2,l,d1/2);
  L(Math.max(threadFrom,s0),d1/2,l,d1/2,'thin');L(Math.max(threadFrom,s0),-d1/2,l,-d1/2,'thin');
  if(!info.full)L(threadFrom,-d/2,threadFrom,d/2);
  if(B.head==='hex'){const e=D.s/Math.cos(Math.PI/6);L(-D.k,-e/2,0,-e/2);L(-D.k,e/2,0,e/2);L(-D.k,-e/2,-D.k,e/2);L(0,-e/2,0,e/2);L(-D.k,e/4,0,e/4);L(-D.k,-e/4,0,-e/4);}
  else if(B.head==='socket'){const h=D.dk/2;L(-D.k,-h,0,-h);L(-D.k,h,0,h);L(-D.k,-h,-D.k,h);L(0,-h,0,h);}
  else if(B.head==='pan'){const h=D.dk/2,r=Math.min(D.k*0.7,h*0.5);L(0,-h,0,h);L(0,h,-(D.k-r),h);L(0,-h,-(D.k-r),-h);L(-D.k,h-r,-D.k,-(h-r));A(-(D.k-r),h-r,r,Math.PI/2,Math.PI/2);A(-(D.k-r),-(h-r),r,Math.PI,Math.PI/2);}
  else{const h=D.dk/2,kc=Math.max(0,D.k-(D.dk-d)/2);L(0,-h,0,h);if(kc>1e-9){L(0,h,kc,h);L(0,-h,kc,-h);L(kc,-h,kc,h);}L(kc,h,D.k,d/2);L(kc,-h,D.k,-d/2);}
  L(headTop-1.5,0,l+1.5,0,'center');
 }
 if(view!=='side'){
  const cx=view==='top'?0:headTop-3-R*1.25,cy=0;
  if(B.head==='hex'){const e=D.s/Math.cos(Math.PI/6);for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3,b=a+Math.PI/3;L(cx+e/2*Math.cos(a),cy+e/2*Math.sin(a),cx+e/2*Math.cos(b),cy+e/2*Math.sin(b));}C(cx,cy,D.s/2*0.95,'thin');}
  else{C(cx,cy,D.dk/2);if(B.head==='socket'){const e=D.s/Math.cos(Math.PI/6);for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3,b=a+Math.PI/3;L(cx+e/2*Math.cos(a),cy+e/2*Math.sin(a),cx+e/2*Math.cos(b),cy+e/2*Math.sin(b));}}
   else{const q=D.dk*0.28,w=D.dk*0.06;L(cx-q,cy-w,cx+q,cy-w);L(cx-q,cy+w,cx+q,cy+w);L(cx-w,cy-q,cx-w,cy+q);L(cx+w,cy-q,cx+w,cy+q);}}
  const ext=R+1.5;L(cx-ext,cy,cx+ext,cy,'center');L(cx,cy-ext,cx,cy+ext,'center');
 }
 return {shapes:out,info,B,D,l};
}
function boltEntities60(p,spec){
 const g=boltShapes60(spec.kind,spec.size,spec.len,spec.view);
 const rot={right:0,up:Math.PI/2,left:Math.PI,down:-Math.PI/2}[spec.dir||'down'],cs=Math.cos(rot),sn=Math.sin(rot);
 const T=(x,y)=>({x:p.x+x*cs-y*sn,y:p.y+x*sn+y*cs}),rd=v=>Math.round(v*1e9)/1e9;
 const es=g.shapes.map(sh=>{
  const base={id:crypto.randomUUID(),...(sh.w==='thin'?{appearance:{width:0.7}}:{}),...(sh.w==='center'?{feature:'center'}:{})};
  if(sh.t==='line'){const a=T(sh.x1,sh.y1),b=T(sh.x2,sh.y2);return {...base,type:'line',x:rd(a.x),y:rd(a.y),x2:rd(b.x),y2:rd(b.y)};}
  const q=T(sh.x,sh.y);
  if(sh.t==='circle')return {...base,type:'circle',x:rd(q.x),y:rd(q.y),r:sh.r};
  let st=(sh.start+rot)%(2*Math.PI);if(st<0)st+=2*Math.PI;return {...base,type:'arc',x:rd(q.x),y:rd(q.y),r:sh.r,start:st,sweep:sh.sweep};
 });
 return {es,g};
}
function boltName60(spec){const B=BOLTS60[spec.kind];return `${B.label||B.name} ${spec.size}×${spec.len}${spec.view==='top'?'（頭部）':''}`;}
function placeBolt60(p,spec){
 const {es,g}=boltEntities60(p,spec),name=boltName60(spec);
 if(spec.note){const s=drawing.paper?.scale||1,off=g.info.R+2/s;es.push({id:crypto.randomUUID(),type:'text',text:`${spec.size}×${spec.len} ${BOLTS60[spec.kind].name}`,height:2.5/s,rotation:0,x:p.x+off,y:p.y+off});}
 // Reuse an identical definition so repeated bolts share one block; otherwise register a new one.
 // The parts list groups by block name, so the same bolt in other orientations still counts together.
 // Compare geometry only: ignore ids and field order, and treat numbers within 1e-6 mm as equal.
 const strip=list=>list.map(({id,block,nesting,circleId,...e})=>e);
 const flat=(v,out=[],path='')=>{if(v&&typeof v==='object'){for(const k of Object.keys(v).sort())flat(v[k],out,path+'.'+k);}else out.push([path,v]);return out;};
 const key=e=>e.type+':'+flat(e).filter(([,v])=>typeof v==='number').map(([,v])=>Math.round(v*1e3)).join(',');
 const sameGeometry=(a,b)=>{if(a.length!==b.length)return false;const A=strip(a).sort((x,y)=>key(x)<key(y)?-1:1),B=strip(b).sort((x,y)=>key(x)<key(y)?-1:1);
  return A.every((x,i)=>{const fx=flat(x),fy=flat(B[i]);return fx.length===fy.length&&fx.every(([k,v],j)=>k===fy[j][0]&&(typeof v==='number'&&typeof fy[j][1]==='number'?Math.abs(v-fy[j][1])<1e-6:v===fy[j][1]));});};
 const local=es.map(e=>shiftBlockEntity(e,-p.x,-p.y)),same=drawing.blocks.find(d=>!d.archived&&d.name===name&&sameGeometry(d.entities,local));
 if(same){commit([...drawing.entities,...instantiateBlock(same,p)],name+' を配置しました',drawing.blocks);return;}
 const all=[...drawing.entities,...es],ids=new Set(es.map(e=>e.id));
 const result=createBlock(all,ids,name,p,drawing.blocks),reg=registerBlock(drawing.blocks,result.definition,result.entities);
 for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;
 commit(result.entities,name+' を配置しました',reg.blocks);
}

