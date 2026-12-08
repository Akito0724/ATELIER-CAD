// ---------- v0.59: cutting layout (板取り) with saw kerf ----------
// Guillotine packing: every cut runs edge to edge of the remaining piece, so the layout can be cut with a circular saw.
// Each free rectangle is bounded by board edges or by cut lines that already subtract the kerf, so a part may touch a
// free-rect edge exactly; the kerf is only reserved between neighbouring parts.
function nest59(parts,stock,{kerf=2,trim=0}={}){
 const W=stock.w-2*trim,H=stock.h-2*trim;if(!(W>0&&H>0))throw Error('端の切り落としが大きすぎます');
 if(!(kerf>=0&&kerf<=20))throw Error('鋸刃の厚さは0〜20mmで指定してください');
 const items=[],unplaced=[];
 parts.forEach((p,i)=>{const w=Number(p.w),h=Number(p.h),q=Math.round(Number(p.qty)||0);if(!(w>0&&h>0))throw Error(`「${p.name||i+1}」の寸法が不正です`);if(q<1||q>500)throw Error(`「${p.name||i+1}」の枚数は1〜500で指定してください`);
  for(let k=0;k<q;k++){const it={name:p.name||`部品${i+1}`,w,h,rot:!!p.rot,part:i};const fits=(w<=W+1e-9&&h<=H+1e-9)||(it.rot&&h<=W+1e-9&&w<=H+1e-9);(fits?items:unplaced).push(it);}});
 if(items.length>2000)throw Error('部品が多すぎます（最大2000枚）');
 const orders={area:(a,b)=>b.w*b.h-a.w*a.h||Math.max(b.w,b.h)-Math.max(a.w,a.h),side:(a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h,height:(a,b)=>b.h-a.h||b.w-a.w,width:(a,b)=>b.w-a.w||b.h-a.h};
 const splits=['horizontal','vertical','short','long'];
 function run(order,split,global=false,seq=null){
  const boards=[];
  for(const it of seq||[...items].sort(orders[order])){
   let best=null;
   const tryBoard=(b,bi)=>{for(const [fi,fr] of b.free.entries())for(const [ow,oh,rotated] of it.rot&&it.w!==it.h?[[it.w,it.h,false],[it.h,it.w,true]]:[[it.w,it.h,false]]){if(ow>fr.w+1e-9||oh>fr.h+1e-9)continue;const score=[global?0:bi,fr.w*fr.h-ow*oh,Math.min(fr.w-ow,fr.h-oh)];if(!best||score[0]<best.score[0]||score[0]===best.score[0]&&(score[1]<best.score[1]-1e-9||Math.abs(score[1]-best.score[1])<=1e-9&&score[2]<best.score[2]))best={b,fi,fr,ow,oh,rotated,score};}};
   boards.forEach(tryBoard);
   if(!best){const b={free:[{x:0,y:0,w:W,h:H}],parts:[]};boards.push(b);tryBoard(b,boards.length-1);}
   const {b,fi,fr,ow,oh,rotated}=best;b.free.splice(fi,1);
   b.parts.push({name:it.name,part:it.part,x:fr.x,y:fr.y,w:ow,h:oh,rotated});
   const rw=fr.w-ow-kerf,bh=fr.h-oh-kerf;
   let horiz=split==='horizontal'||split==='short'&&rw<bh||split==='long'&&rw>=bh;
   if(split==='vertical')horiz=false;
   const right=horiz?{x:fr.x+ow+kerf,y:fr.y,w:rw,h:oh}:{x:fr.x+ow+kerf,y:fr.y,w:rw,h:fr.h};
   const below=horiz?{x:fr.x,y:fr.y+oh+kerf,w:fr.w,h:bh}:{x:fr.x,y:fr.y+oh+kerf,w:ow,h:bh};
   for(const r of [right,below])if(r.w>1e-9&&r.h>1e-9)b.free.push(r);
  }
  return boards;
 }
 let best=null;
 const consider=(boards,o,sp)=>{const last=boards.at(-1),lastUsed=last?last.parts.reduce((s,q)=>s+q.w*q.h,0):0,score=[boards.length,lastUsed];if(!best||score[0]<best.score[0]||score[0]===best.score[0]&&score[1]<best.score[1])best={boards,score,order:o,split:sp};};
 // A few extra deterministic shuffles of the area order help when big parts dominate (seeded, so results are repeatable).
 let seed=12345;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const restarts=items.length<=200?40:items.length<=600?10:0;
 for(let r=0;r<restarts;r++){const seq=[...items].map(it=>({it,k:it.w*it.h*(0.7+0.6*rnd())})).sort((a,b)=>b.k-a.k).map(x=>x.it);for(const sp of splits)for(const g of [false,true])consider(run('area',sp,g,seq),'shuffle',sp);}
 for(const o in orders)for(const sp of splits)for(const g of [false,true])consider(run(o,sp,g),o,sp);
 const boards=(best?.boards||[]).map(b=>({parts:b.parts.map(q=>({...q,x:q.x+trim,y:q.y+trim})),used:b.parts.reduce((s,q)=>s+q.w*q.h,0)}));
 const used=boards.reduce((s,b)=>s+b.used,0);
 return {boards,unplaced,stock:{w:stock.w,h:stock.h},kerf,trim,usable:{w:W,h:H},yield:boards.length?used/(boards.length*stock.w*stock.h):0};
}
function nestDocument59(res,{stockName='',parts=[]}={}){
 const n=res.boards.length,W=res.stock.w,H=res.stock.h,GAP=Math.max(80,W*0.12);
 const boardsW=n*W+(n-1)*GAP;
 const scales=[1/5,1/10,1/20,1/25,1/50,1/100,1/200];
 const s=scales.find(k=>boardsW*k+GAP*k+150<=390&&H*k<=195)||1/200;
 const th=3/s,lh=5.2/s,es=[],T=(text,x,y,h=th)=>es.push({id:crypto.randomUUID(),type:'text',text,height:h,rotation:0,x,y});
 res.boards.forEach((b,bi)=>{
  const ox=bi*(W+GAP);
  es.push({id:crypto.randomUUID(),type:'rect',x:ox,y:0,x2:ox+W,y2:H});
  if(res.trim>0)es.push({id:crypto.randomUUID(),type:'rect',x:ox+res.trim,y:res.trim,x2:ox+W-res.trim,y2:H-res.trim,appearance:{lineType:'dashed'}});
  for(const q of b.parts){
   es.push({id:crypto.randomUUID(),type:'rect',x:ox+q.x,y:q.y,x2:ox+q.x+q.w,y2:q.y+q.h});
   const small=Math.min(q.w,q.h)<th*3.2,ht=small?th*0.7:th;
   T(q.name,ox+q.x+ht*0.6,q.y+q.h-ht*1.6,ht);
   if(!small||q.h>ht*3.5)T(`${fmtLen59(q.w)}×${fmtLen59(q.h)}${q.rotated?'（回転）':''}`,ox+q.x+ht*0.6,q.y+q.h-ht*3.1,ht*0.85);
  }
  T(`板${bi+1}（${fmtLen59(W)}×${fmtLen59(H)}）  使用率 ${Math.round(b.used/(W*H)*100)}%`,ox,H+th*1.2,th*1.1);
 });
 // cut list column
 const cx=boardsW+GAP;let y=H;
 const line=(t,h=th)=>{T(t,cx,y,h);y-=lh*(h/th);};
 line('カットリスト',th*1.4);y-=lh*0.2;
 const rows=parts.map((p,i)=>{const placed=res.boards.flatMap((b,bi)=>b.parts.filter(q=>q.part===i).map(()=>bi+1));return {p,placed};});
 for(const {p,placed} of rows){const where=[...new Set(placed)].map(k=>'板'+k).join('・');line(`${p.name}  ${fmtLen59(p.w)}×${fmtLen59(p.h)}  ×${p.qty}${where?'  （'+where+'）':''}${placed.length<p.qty?'  ※'+(p.qty-placed.length)+'枚入りません':''}`);}
 y-=lh*0.4;
 line(`必要な板：${stockName||fmtLen59(W)+'×'+fmtLen59(H)} ${n}枚　全体の使用率 ${Math.round(res.yield*100)}%`);
 line(`鋸刃の厚さ（切りしろ） ${res.kerf} mm　端の切り落とし ${res.trim} mm`);
 y-=lh*0.4;line('切るときの注意',th*1.15);
 for(const t of [`・部品のあいだに刃の厚さ ${res.kerf} mm の切りしろを空けてあります。`,'　この幅は切ると切り粉になって消えます。','・墨線は部品の寸法どおりに引き、刃は線の外側（捨てる側）に','　当てて切ってください。線の真ん中を切ると、部品が刃の厚さの','　半分ずつ小さくなります。','・切るたびに、切った面から測って墨線を引き直してください。','・板の端から端まで通して切れる順に並べてあります。大きな部品','　の境目から先に切ると楽です。',...(res.trim>0?[`・板の縁を ${res.trim} mm 切り落としてから寸法を測ってください（点線）。`]:[]),'・実際の刃の厚さは、ノコ刃の表示（刃厚・あさり幅）で確認を。'])line(t,th*0.9);
 const tpl=structuredClone(SAMPLES56[0].doc);
 // Place the A3 sheet so the boards sit above the title block (bottom-right, about 55 mm tall) and start at the left margin.
 const PW=tpl.paper.width||420,PH=tpl.paper.height||297;
 tpl.entities=es;tpl.name='板取り図';delete tpl.workspace;
 tpl.paper={...tpl.paper,scale:s,x:(PW/2-25)/s,y:Math.min(0,y)+(PH/2-62)/s};
 tpl.paper.frame={...tpl.paper.frame,fields:{...tpl.paper.frame.fields,title:'板取り図',number:'',material:stockName,quantity:String(n),thickness:''}};
 return tpl;
}
function fmtLen59(v){return String(Math.round(v*100)/100);}
(function installNest59(){
 const dlg=$('nest-dialog59'),rows=$('nest-rows59');let parts=[];
 const esc=t=>xml(String(t));
 const render=()=>{rows.innerHTML=parts.map((p,i)=>`<tr><td><input type="text" data-i="${i}" data-k="name" value="${esc(p.name)}" maxlength="40"></td><td><input type="number" data-i="${i}" data-k="w" value="${p.w}" min="1" step="0.5"></td><td><input type="number" data-i="${i}" data-k="h" value="${p.h}" min="1" step="0.5"></td><td><input type="number" data-i="${i}" data-k="qty" value="${p.qty}" min="1" max="500" step="1"></td><td><input type="checkbox" data-i="${i}" data-k="rot" ${p.rot?'checked':''}></td><td><button type="button" data-del="${i}" aria-label="この行を消す">×</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">部品がありません。図面で長方形を選んで「選択した図形から読み込む」か、「行を追加」で入力してください。</td></tr>';};
 rows.addEventListener('input',e=>{const t=e.target,i=+t.dataset.i,k=t.dataset.k;if(!k)return;parts[i][k]=k==='rot'?t.checked:k==='name'?t.value:Number(t.value);});
 rows.addEventListener('change',e=>{const t=e.target;if(t.dataset.k==='rot')parts[+t.dataset.i].rot=t.checked;});
 rows.addEventListener('click',e=>{const d=e.target.closest('[data-del]');if(d){parts.splice(+d.dataset.del,1);render();}});
 $('nest-add59').onclick=()=>{parts.push({name:`部品${parts.length+1}`,w:300,h:600,qty:1,rot:true});render();};
 $('nest-clear59').onclick=()=>{parts=[];render();};
 // Rectangles (and closed polylines, by their bounding box) become parts; identical sizes are merged.
 function fromSelection(){
  const es=drawing.entities.filter(e=>selected.has(e.id));let approx=0;const found=[];
  for(const e of es){let w,h;if(e.type==='rect'){w=Math.abs(e.x2-e.x);h=Math.abs(e.y2-e.y);}else if(e.type==='polyline'&&e.closed&&e.vertices?.length>2){const xs=e.vertices.map(v=>v.x),ys=e.vertices.map(v=>v.y);w=Math.max(...xs)-Math.min(...xs);h=Math.max(...ys)-Math.min(...ys);approx++;}else continue;
   w=Math.round(w*100)/100;h=Math.round(h*100)/100;const name=e.block?(drawing.blocks.find(d=>d.id===e.block.definitionId)?.name||'部品'):'';const hit=found.find(f=>f.w===w&&f.h===h&&f.name===(name||f.name));if(hit)hit.qty++;else found.push({name,w,h,qty:1,rot:true});}
  found.forEach((f,i)=>{if(!f.name)f.name=`部品${parts.length+i+1}`;});
  parts.push(...found);render();
  $('nest-sel-note59').textContent=found.length?`${found.reduce((s,f)=>s+f.qty,0)}枚分を読み込みました。${approx?`閉じたポリライン${approx}個は外側の長方形の大きさで計算します。`:''}`:'長方形（または閉じたポリライン）が選択されていません。';
 }
 $('nest-from-sel59').onclick=fromSelection;
 const syncStock=()=>{const v=$('nest-stock59').value;if(v!=='custom'){const [a,b]=v.split('x').map(Number);$('nest-sw59').value=a;$('nest-sh59').value=b;}$('nest-sw59').disabled=$('nest-sh59').disabled=v!=='custom';};
 $('nest-stock59').onchange=syncStock;
 $('nest-saw59').onchange=()=>{const v=$('nest-saw59').value;if(v!=='custom')$('nest-kerf59').value=v;$('nest-kerf59').disabled=v!=='custom';};
 $('nest-open59').onclick=()=>{$('nest-result59').textContent='';$('nest-sel-note59').textContent='';if(!parts.length&&selected.size)fromSelection();render();syncStock();$('nest-kerf59').disabled=$('nest-saw59').value!=='custom';dlg.showModal();};
 $('nest-cancel59').onclick=()=>dlg.close();
 $('nest-run59').onclick=()=>{try{
   if(!parts.length)throw Error('部品を1つ以上入力してください');
   const stock={w:Number($('nest-sw59').value),h:Number($('nest-sh59').value)};if(!(stock.w>0&&stock.h>0))throw Error('板の寸法を入力してください');
   const sel=$('nest-stock59'),stockName=sel.value==='custom'?`${stock.w}×${stock.h}`:sel.selectedOptions[0].textContent;
   const res=nest59(parts,stock,{kerf:Number($('nest-kerf59').value),trim:Number($('nest-trim59').value)});
   if(!res.boards.length)throw Error('板に入る部品がありません（部品が板より大きい）');
   const doc=nestDocument59(res,{stockName,parts});addDocument(readNativeFile(doc),'板取り図');
   const miss=res.unplaced.length?`　※板より大きく入らない部品が${res.unplaced.length}枚あります`:'';
   status(`板取り図を作りました：${stockName} ${res.boards.length}枚、使用率 ${Math.round(res.yield*100)}%${miss}`);
   $('nest-result59').textContent=`${res.boards.length}枚・使用率 ${Math.round(res.yield*100)}%${miss}`;
   dlg.close();
  }catch(e){$('nest-result59').textContent=e.message;}};
 window.nest59=nest59;window.nestDocument59=nestDocument59;
})();


