// ---------- Keyboard editor: the 「キー」 tab, keycap view, placement preview, layout images ----------
// Works on the keys placed by the キーボード dialog (block instances whose centre point carries kbKey).
var kbView='cad';try{kbView=localStorage.getItem('atelier-kb-view')==='cap'?'cap':'cad';}catch{}
var kbPanelSig='',kbKeysCache={src:null,keys:[]};
function kbAllKeys(){if(!kbKeysCache||kbKeysCache.src!==drawing.entities){kbKeysCache={src:drawing.entities,keys:kbGroups().map(kbKeyFromGroup).filter(Boolean)};}return kbKeysCache.keys;}
function kbSelectedGroups(){return kbGroups().filter(g=>g.es.some(e=>selected.has(e.id)));}
// Outline of a key in world mm (polygon), from its centre, size, shape and rotation.
function kbKeyPolygon(k,inset=0){
 const {poly}=kbShape({x:0,y:0,w:k.w,h:k.h,x2:k.iso?.x2||0,y2:k.iso?.y2||0,w2:k.iso?.w2??k.w,h2:k.iso?.h2??k.h});
 const a=-k.r*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 return poly.map(([x,y])=>{const X=x*k.sw.px-Math.sign(x)*inset,Y=-y*k.sw.py+Math.sign(y)*inset;return {x:k.cx+X*cs-Y*sn,y:k.cy+X*sn+Y*cs};});
}
function kbShade(hex,f){const m=/^#?([0-9a-f]{6})/i.exec(hex||'');if(!m)return hex;const n=parseInt(m[1],16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(f<0?v*(1+f):v+(255-v)*f));return '#'+c.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');}
// Where each of the 12 legend positions sits on the key top, as fractions (x from left, y from top) of the top face.
var KB_LEGEND_POS=[[0,0,'left','top'],[0.5,0,'center','top'],[1,0,'right','top'],[0,0.5,'left','middle'],[0.5,0.5,'center','middle'],[1,0.5,'right','middle'],[0,1,'left','bottom'],[0.5,1,'center','bottom'],[1,1,'right','bottom']];

// --- drawing on the canvas (screen only; printing and DXF use the CAD geometry) ---
function paintKeycaps(){
 const keys=kbAllKeys();if(!keys.length)return;
 const sel=new Set(kbSelectedGroups().map(g=>g.id)),unit=keys[0].sw.px*view.s,cap=kbView==='cap';
 const path=ps=>{ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();};
 ctx.save();
 for(const k of keys){
  const c=screen({x:k.cx,y:k.cy}),w=k.w*k.sw.px*view.s,h=k.h*k.sw.py*view.s,reach=Math.max(w,h);
  if(c.x<-reach||c.y<-reach||c.x>canvas.width+reach||c.y>canvas.height+reach)continue;
  if(cap){
   const lift=Math.min(3,unit*0.05);
   path(kbKeyPolygon(k,0.4).map(p=>screen(p)));ctx.fillStyle=kbShade(k.color,-0.18);ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=kbShade(k.color,-0.45);ctx.stroke();
   path(kbKeyPolygon(k,Math.min(2.6,k.sw.px*0.14)).map(p=>{const q=screen(p);return {x:q.x,y:q.y-lift};}));ctx.fillStyle=kbShade(k.color,0.08);ctx.fill();
   if(sel.has(k.id)){path(kbKeyPolygon(k,0.4).map(p=>screen(p)));ctx.strokeStyle=uiColor('#66e0c4');ctx.lineWidth=2.5;ctx.stroke();}
  }
  // legends on the key top (KLE's 9 top positions; the front face only in the keycap view)
  const size=unit*(cap?0.2:0.15);if(size<5||!k.labels.some(Boolean))continue;
  const fw=w-unit*0.3,fh=h-unit*0.36;
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(k.r*Math.PI/180);ctx.fillStyle=cap?k.text:uiColor('#93a5b8');
  k.labels.forEach((t,i)=>{if(!t)return;
   if(i<9){const [fx,fy,al,bl]=KB_LEGEND_POS[i];ctx.font=`${size}px sans-serif`;ctx.textAlign=al;ctx.textBaseline=bl;ctx.fillText(t,-fw/2+fx*fw,-fh/2-unit*0.05+fy*fh,fw);}
   else if(cap){ctx.font=`${size*0.72}px sans-serif`;ctx.textAlign=['left','center','right'][i-9];ctx.textBaseline='bottom';ctx.fillText(t,-fw/2+(i-9)/2*fw,h/2-unit*0.02,fw);}});
  ctx.restore();
 }
 ctx.restore();
}
// Ghost of the layout under the cursor while placing.
var kbPreviewCache={spec:null,polys:[]};
function paintKeyboardPreview(){
 if(tool!=='keyboard-place'||!kbSpec||!pointer)return;
 if(kbPreviewCache.spec!==kbSpec){const sw=KB_SWITCH[kbSpec.switch],box=kbLayout(kbSpec.keys,sw);
  kbPreviewCache={spec:kbSpec,polys:kbSpec.keys.map(k=>{const c=kbCentre(k);return kbKeyPolygon({cx:(c.x-box.minX)*sw.px,cy:-(c.y-box.minY)*sw.py,w:k.w,h:k.h,r:k.r||0,sw,iso:(k.w2!==k.w||k.h2!==k.h||k.x2||k.y2)?{x2:k.x2,y2:k.y2,w2:k.w2,h2:k.h2}:null});}),cut:sw.cut,cs:kbSpec.keys.map(k=>{const c=kbCentre(k);return {x:(c.x-box.minX)*sw.px,y:-(c.y-box.minY)*sw.py,r:k.r||0};})};}
 const base=snapPoint||pointer;ctx.save();ctx.setLineDash([5,4]);ctx.lineWidth=1.2;ctx.strokeStyle=uiColor('#ffc873');ctx.fillStyle=uiColor('#ffc87315');
 for(const poly of kbPreviewCache.polys){ctx.beginPath();poly.forEach((p,i)=>{const q=screen({x:base.x+p.x,y:base.y+p.y});i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();ctx.fill();ctx.stroke();}
 ctx.restore();
}

// --- editing the selected keys ---
function kbRebuild(groups,change,message){
 const ids=new Set(groups.flatMap(g=>g.es.map(e=>e.id))),state={ents:drawing.entities.filter(e=>!ids.has(e.id)),blocks:drawing.blocks},newIds=[];
 for(const g of groups){const k=kbKeyFromGroup(g);if(!k)continue;const n=change({...k,labels:[...k.labels]});if(!n)continue;
  const before=new Set(state.ents.map(e=>e.id));
  kbAddKey(state,{x:n.cx,y:n.cy},{x:0,y:0,w:n.w,h:n.h,r:n.r,rx:0,ry:0,x2:n.iso?.x2||0,y2:n.iso?.y2||0,w2:n.iso?.w2??n.w,h2:n.iso?.h2??n.h,labels:n.labels,color:n.color,text:n.text},n.sw,n.draw);
  for(const e of state.ents)if(!before.has(e.id))newIds.push(e.id);}
 commit(state.ents,message,state.blocks);selected=new Set(newIds);update();draw();
}
const kbAxis=k=>{const a=-k.r*Math.PI/180;return {ux:{x:Math.cos(a),y:Math.sin(a)},uy:{x:-Math.sin(a),y:Math.cos(a)}};};
function kbResize(dw,dh){const gs=kbSelectedGroups();if(!gs.length)return;
 kbRebuild(gs,k=>{const w=Math.max(0.25,k.w+dw),h=Math.max(0.25,k.h+dh),{ux,uy}=kbAxis(k);
  // keep the left and top edges where they are, as KLE does
  return {...k,w,h,iso:null,cx:k.cx+ux.x*(w-k.w)*k.sw.px/2-uy.x*(h-k.h)*k.sw.py/2,cy:k.cy+ux.y*(w-k.w)*k.sw.px/2-uy.y*(h-k.h)*k.sw.py/2};},'キーの大きさを変えました');}
function kbMove(du,dv){const gs=kbSelectedGroups();if(!gs.length)return;const sw=kbKeyFromGroup(gs[0]).sw,dx=du*sw.px,dy=-dv*sw.py,ids=new Set(gs.flatMap(g=>g.es.map(e=>e.id)));
 commit(drawing.entities.map(e=>ids.has(e.id)?translate(e,dx,dy):e),'キーを移動しました');update();draw();}
function kbAdd(where){const gs=kbSelectedGroups();const g=gs.at(-1);if(!g)return;const k=kbKeyFromGroup(g),{ux,uy}=kbAxis(k);
 const off=where==='right'?{x:ux.x*(k.w/2+0.5)*k.sw.px,y:ux.y*(k.w/2+0.5)*k.sw.px}:{x:ux.x*(0.5-k.w/2)*k.sw.px-uy.x*(k.h/2+0.5)*k.sw.py,y:ux.y*(0.5-k.w/2)*k.sw.px-uy.y*(k.h/2+0.5)*k.sw.py};
 const state={ents:[...drawing.entities],blocks:drawing.blocks},before=new Set(state.ents.map(e=>e.id));
 kbAddKey(state,{x:k.cx+off.x,y:k.cy+off.y},{x:0,y:0,w:1,h:1,r:k.r,rx:0,ry:0,x2:0,y2:0,w2:1,h2:1,labels:Array(12).fill(''),color:k.color,text:k.text},k.sw,k.draw);
 commit(state.ents,'キーを追加しました',state.blocks);selected=new Set(state.ents.filter(e=>!before.has(e.id)).map(e=>e.id));update();draw();}
function kbSnapGrid(){
 const all=kbAllKeys();if(!all.length)return;const sel=new Set(kbSelectedGroups().map(g=>g.id)),targets=all.filter(k=>!k.r&&(!sel.size||sel.has(k.id)));if(!targets.length)return;
 const sw=all[0].sw,ox=Math.min(...all.map(k=>k.cx/sw.px-k.w/2)),oy=Math.min(...all.map(k=>-k.cy/sw.py-k.h/2)),q=v=>Math.round(v*4)/4,moves=new Map();
 for(const k of targets){const left=k.cx/sw.px-k.w/2-ox,top=-k.cy/sw.py-k.h/2-oy;moves.set(k.id,{dx:(q(left)-left)*sw.px,dy:-(q(top)-top)*sw.py});}
 commit(drawing.entities.map(e=>{const m=e.block&&moves.get(e.block.id);return m&&(Math.abs(m.dx)>1e-9||Math.abs(m.dy)>1e-9)?translate(e,m.dx,m.dy):e;}),'キーを0.25u単位にそろえました');update();draw();}
// Replace every key in the drawing with the keys of a KLE text (same top-left corner, same switch and drawing options).
function kbApplyRaw(text){
 const keys=kbKeysFrom(kbParseText(text)),old=kbAllKeys(),first=old[0],sw=first?.sw||KB_SWITCH.mx,opt=first?.draw||{outline:true,cutout:true,stab:true};
 let base={x:0,y:0};if(old.length){const ps=old.flatMap(k=>kbKeyPolygon(k));base={x:Math.min(...ps.map(p=>p.x)),y:Math.max(...ps.map(p=>p.y))};}
 const ids=new Set(kbGroups().flatMap(g=>g.es.map(e=>e.id))),state={ents:drawing.entities.filter(e=>!ids.has(e.id)),blocks:drawing.blocks},box=kbLayout(keys,sw);
 for(const k of keys){const c=kbCentre(k);kbAddKey(state,{x:base.x+(c.x-box.minX)*sw.px,y:base.y-(c.y-box.minY)*sw.py},k,sw,opt);}
 commit(state.ents,`Raw data から ${keys.length}キーを反映しました`,state.blocks);selected=new Set();update();draw();
}
// --- layout image (SVG; PNG is rendered from it) ---
function kbLayoutSVG(keys){
 const U=54,{order}=kbSorted(keys),xml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const shapes=order.map(k=>{const {poly}=kbShape({x:0,y:0,w:k.w,h:k.h,x2:k.iso?.x2||0,y2:k.iso?.y2||0,w2:k.iso?.w2??k.w,h2:k.iso?.h2??k.h});return {k,poly};});
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const {k,poly} of shapes){const a=k.r*Math.PI/180;for(const [x,y] of poly){const X=k.ux+x*Math.cos(a)-y*Math.sin(a),Y=k.uy+x*Math.sin(a)+y*Math.cos(a);minX=Math.min(minX,X);minY=Math.min(minY,Y);maxX=Math.max(maxX,X);maxY=Math.max(maxY,Y);}}
 const pad=0.3,W=(maxX-minX+pad*2)*U,H=(maxY-minY+pad*2)*U,body=[];
 for(const {k,poly} of shapes){
  const cx=(k.ux-minX+pad)*U,cy=(k.uy-minY+pad)*U,pts=(inset)=>poly.map(([x,y])=>`${(x*U-Math.sign(x)*inset).toFixed(2)},${(y*U-Math.sign(y)*inset).toFixed(2)}`).join(' ');
  const fw=k.w*U-15,fh=k.h*U-18,lab=k.labels.map((t,i)=>{if(!t)return '';if(i<9){const [fx,fy,al,bl]=KB_LEGEND_POS[i];return `<text x="${(-fw/2+fx*fw).toFixed(1)}" y="${(-fh/2-3+fy*fh).toFixed(1)}" text-anchor="${al==='left'?'start':al==='right'?'end':'middle'}" dominant-baseline="${bl==='top'?'hanging':bl==='bottom'?'text-after-edge':'central'}" font-size="11">${xml(t)}</text>`;}
   return `<text x="${(-fw/2+(i-9)/2*fw).toFixed(1)}" y="${(k.h*U/2-3).toFixed(1)}" text-anchor="${['start','middle','end'][i-9]}" font-size="8">${xml(t)}</text>`;}).join('');
  body.push(`<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${k.r})"><polygon points="${pts(1)}" fill="${kbShade(k.color,-0.18)}" stroke="${kbShade(k.color,-0.45)}"/><polygon points="${pts(6)}" transform="translate(0 -3)" fill="${kbShade(k.color,0.08)}"/><g fill="${k.text}" font-family="sans-serif">${lab}</g></g>`);
 }
 return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W)}" height="${Math.ceil(H)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}"><rect width="100%" height="100%" fill="#ffffff"/>${body.join('')}</svg>`,W:Math.ceil(W),H:Math.ceil(H)};
}

// --- the 「キー」 tab ---
const KB_SWATCHES=['#f5f5f0','#cccccc','#8c8c8c','#3a3a3a','#1e1e1e','#e8d8b0','#b8d3e8','#c7e3c0','#f2c0c0','#f4d58d','#c2410c','#1d4ed8'];
function kbRefreshPanel(){
 const pane=$('key-panel');if(!pane)return;
 const gs=kbSelectedGroups(),keys=gs.map(kbKeyFromGroup).filter(Boolean),sig=keys.map(k=>k.id+JSON.stringify(k)).join('|');
 // switch to this tab when only keys are selected
 if(keys.length&&sig!==kbPanelSig&&gs.flatMap(g=>g.es).length===selected.size&&!$('properties').hidden)showPane('keys');
 if(sig!==kbPanelSig){kbPanelSig=sig;
  $('kp-none').hidden=!!keys.length;$('kp-edit').hidden=!keys.length;
  if(keys.length){const k=keys[0],same=f=>keys.every(x=>f(x)===f(k));
   $('kp-count').textContent=keys.length===1?`キー ${kbFmt(k.w)}u${k.h!==1?'×'+kbFmt(k.h)+'u':''}（${k.sw.name}）`:`${keys.length}キーを選択中`;
   $('kp-w').value=same(x=>x.w)?k.w:'';$('kp-h').value=same(x=>x.h)?k.h:'';$('kp-r').value=same(x=>x.r)?k.r:'';$('kp-color').value=/^#[0-9a-f]{6}$/i.test(k.color)?k.color:'#cccccc';$('kp-text').value=/^#[0-9a-f]{6}$/i.test(k.text)?k.text:'#000000';
   [...$('kp-legends').querySelectorAll('input')].forEach((inp,i)=>{inp.value=same(x=>x.labels[i])?k.labels[i]:'';inp.placeholder=same(x=>x.labels[i])?'':'（複数）';});}
 }
 const raw=$('kp-raw');if(document.activeElement!==raw){const all=kbAllKeys();raw.value=all.length&&!all.some(k=>k.sw!==all[0].sw)?JSON.parse(kbToKLE(all)).map(r=>JSON.stringify(r)).join(',\n'):'';}
}
(function installKeyboardEditor(){
 const msg=t=>{$('kp-msg').textContent=t;};
 // legend inputs laid out like the key top: 3 x 3 plus the front face
 const box=$('kp-legends');const names=['左上','上','右上','左','中央','右','左下','下','右下','前面左','前面','前面右'];
 names.forEach((n,i)=>{const inp=document.createElement('input');inp.type='text';inp.maxLength=40;inp.title=n;inp.setAttribute('aria-label','刻印：'+n);inp.dataset.i=i;if(i>=9)inp.className='kp-front';box.append(inp);});
 box.addEventListener('change',e=>{const i=+e.target.dataset.i;kbRebuild(kbSelectedGroups(),k=>{k.labels[i]=e.target.value;return k;},'刻印を変えました');});
 for(const el of box.querySelectorAll('input'))el.addEventListener('keydown',e=>e.stopPropagation());
 const num=(id,f,label)=>{$(id).addEventListener('change',()=>{const v=parseFloat($(id).value);if(!Number.isFinite(v))return;kbRebuild(kbSelectedGroups(),k=>f(k,v),label);});$(id).addEventListener('keydown',e=>e.stopPropagation());};
 num('kp-w',(k,v)=>{const w=Math.max(0.25,v),{ux}=kbAxis(k);return {...k,w,iso:null,cx:k.cx+ux.x*(w-k.w)*k.sw.px/2,cy:k.cy+ux.y*(w-k.w)*k.sw.px/2};},'キーの幅を変えました');
 num('kp-h',(k,v)=>{const h=Math.max(0.25,v),{uy}=kbAxis(k);return {...k,h,iso:null,cx:k.cx-uy.x*(h-k.h)*k.sw.py/2,cy:k.cy-uy.y*(h-k.h)*k.sw.py/2};},'キーの高さを変えました');
 num('kp-r',(k,v)=>({...k,r:v}),'キーを回転しました');
 $('kp-color').addEventListener('change',()=>kbRebuild(kbSelectedGroups(),k=>({...k,color:$('kp-color').value}),'キーの色を変えました'));
 $('kp-text').addEventListener('change',()=>kbRebuild(kbSelectedGroups(),k=>({...k,text:$('kp-text').value}),'文字の色を変えました'));
 for(const c of KB_SWATCHES){const b=document.createElement('button');b.type='button';b.style.background=c;b.title=c;b.setAttribute('aria-label','キーの色 '+c);b.onclick=()=>kbRebuild(kbSelectedGroups(),k=>({...k,color:c,text:['#3a3a3a','#1e1e1e','#c2410c','#1d4ed8','#8c8c8c'].includes(c)?'#ffffff':'#000000'}),'キーの色を変えました');$('kp-swatches').append(b);}
 $('kp-add-right').onclick=()=>kbAdd('right');$('kp-add-below').onclick=()=>kbAdd('below');$('kp-snap').onclick=kbSnapGrid;
 const setView=v=>{kbView=v;try{localStorage.setItem('atelier-kb-view',v);}catch{}$('kp-view-cad').setAttribute('aria-pressed',String(v==='cad'));$('kp-view-cap').setAttribute('aria-pressed',String(v==='cap'));draw();};
 $('kp-view-cad').onclick=()=>setView('cad');$('kp-view-cap').onclick=()=>setView('cap');setView(kbView);
 $('kp-raw').addEventListener('keydown',e=>e.stopPropagation());
 $('kp-raw-apply').onclick=()=>{try{kbApplyRaw($('kp-raw').value);msg('Raw data を図面に反映しました');}catch(e){msg(e.message);}};
 const name=()=>(documentName||'keyboard').replace(/[\\/:*?"<>|]/g,'_');
 const keysForImage=()=>{const k=kbDrawingKeys(true);if(!k.length)throw Error('図面にキーがありません');return k;};
 $('kp-image-svg').onclick=()=>{try{kbDownload(name()+'-layout.svg',kbLayoutSVG(keysForImage()).svg,'image/svg+xml');msg('配列画像（SVG）を保存しました');}catch(e){msg(e.message);}};
 $('kp-image-png').onclick=async()=>{try{const {svg,W,H}=kbLayoutSVG(keysForImage()),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
   try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('画像を作れませんでした'));img.src=url;});const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);g.drawImage(img,0,0);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name()+'-layout.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);msg('配列画像（PNG）を保存しました');}finally{URL.revokeObjectURL(url);}}catch(e){msg(e.message);}};
 $('kp-open').onclick=()=>window.openKeyboardDialog();
 // arrow keys move the selected keys by 0.25u; Shift+arrows change their size
 window.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||document.querySelector('dialog[open]')||tool!=='select'||!kbSelectedGroups().length)return;
  e.preventDefault();e.stopImmediatePropagation();
  const d={ArrowLeft:[-0.25,0],ArrowRight:[0.25,0],ArrowUp:[0,-0.25],ArrowDown:[0,0.25]}[e.key];
  if(e.shiftKey)kbResize(d[0],d[1]);else kbMove(d[0],d[1]);
 },true);
 kbRefreshPanel();
})();
