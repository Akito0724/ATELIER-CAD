// ---------- Hole & board presets (穴・部品) ----------
// Through holes: JIS B 1001 grades 1/2/3. Counterbores for hexagon socket head cap screws: d', D', H'' (head sits below
// the surface). Tap drills: metric coarse thread recommended values (M8 6.8 = common drill size; tables list 6.75-6.8).
var HOLE_TABLE={
 'M2':  {clear:[2.2,2.4,2.6],tap:1.6},
 'M2.5':{clear:[2.7,2.9,3.1],tap:2.05},
 'M3':  {clear:[3.2,3.4,3.6],tap:2.5,cbore:[3.4,6.5,3.3]},
 'M4':  {clear:[4.3,4.5,4.8],tap:3.3,cbore:[4.5,8,4.4]},
 'M5':  {clear:[5.3,5.5,5.8],tap:4.2,cbore:[5.5,9.5,5.4]},
 'M6':  {clear:[6.4,6.6,7],tap:5,cbore:[6.6,11,6.5]},
 'M8':  {clear:[8.4,9,10],tap:6.8,cbore:[9,14,8.6]},
 'M10': {clear:[10.5,11,12],tap:8.5,cbore:[11,17.5,10.8]},
 'M12': {clear:[13,13.5,14.5],tap:10.2,cbore:[14,20,13]}};
// Mounting holes measured from the board's lower-left corner (mm).
var BOARDS={
 rpi4:{name:'Raspberry Pi 4/5 取付穴',w:85,h:56,screw:'M2.5',holes:[[3.5,3.5],[61.5,3.5],[3.5,52.5],[61.5,52.5]]},
 rpi0:{name:'Raspberry Pi Zero 取付穴',w:65,h:30,screw:'M2.5',holes:[[3.5,3.5],[61.5,3.5],[3.5,26.5],[61.5,26.5]]},
 uno:{name:'Arduino UNO 取付穴',w:68.58,h:53.34,screw:'M3',holes:[[13.97,2.54],[15.24,50.8],[66.04,7.62],[66.04,35.56]]}};
var holeSpec=null;
function holeGeometry(kind,size,grade){
 const t=HOLE_TABLE[size];if(!t)throw Error('ねじの呼びが不正です');
 const g=Math.min(3,Math.max(1,Number(grade)||2));
 if(kind==='tap')return {circles:[t.tap/2],note:`${size}タップ（下穴 φ${t.tap}）`,label:`${size} タップ下穴 φ${t.tap}`};
 if(kind==='cbore'){if(!t.cbore)throw Error(size+' にはざぐりの値がありません（M3〜M12）');const [d,D,H]=t.cbore;return {circles:[d/2,D/2],note:`φ${D} ざぐり深さ${H}、φ${d} キリ（${size}六角穴付きボルト）`,label:`${size} ざぐり φ${D} 深さ${H} ／ 通し穴 φ${d}`};}
 const d=t.clear[g-1];return {circles:[d/2],note:`φ${d} キリ（${size}通し・${g}級）`,label:`${size} 通し穴 φ${d}（${g}級）`};
}
function holeEntities(p,geo,{mark=true,note=true}={}){
 const out=[];let first=null;
 for(const r of geo.circles){const c={id:crypto.randomUUID(),type:'circle',x:p.x,y:p.y,r};out.push(c);if(!first)first=c;}
 if(mark)out.push({id:crypto.randomUUID(),type:'centermark',circleId:first.id,x:p.x,y:p.y,r:first.r});
 if(note){const s=drawing.paper?.scale||1,R=Math.max(...geo.circles),hgt=2.5/s;out.push({id:crypto.randomUUID(),type:'text',text:geo.note,height:hgt,rotation:0,x:p.x+R+1.5/s,y:p.y+R+1/s});}
 return out;
}
function holeClick(p){
 if(!holeSpec){window.openHoleDialog();return;}
 try{
  if(holeSpec.mode==='bolt'){placeBolt(p,holeSpec.bolt);}
  else if(holeSpec.mode==='hole'){commit([...drawing.entities,...holeEntities(p,holeSpec.geo,holeSpec)],holeSpec.geo.label+' を配置しました');}
  else{
   const b=BOARDS[holeSpec.board],geo=holeGeometry(holeSpec.holeKind,b.screw,2),es=[];
   if(holeSpec.outline)es.push({id:crypto.randomUUID(),type:'rect',x:p.x,y:p.y,x2:p.x+b.w,y2:p.y+b.h});
   for(const [hx,hy] of b.holes)es.push(...holeEntities({x:p.x+hx,y:p.y+hy},geo,{mark:holeSpec.mark,note:false}));
   if(holeSpec.note){const s=drawing.paper?.scale||1;es.push({id:crypto.randomUUID(),type:'text',text:`${b.holes.length}-${geo.note}`,height:2.5/s,rotation:0,x:p.x,y:p.y-4/s});}
   const all=[...drawing.entities,...es],ids=new Set(es.map(e=>e.id));
   const result=createBlock(all,ids,b.name,p,drawing.blocks),reg=registerBlock(drawing.blocks,result.definition,result.entities);
   for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;
   commit(result.entities,b.name+' を配置しました',reg.blocks);
  }
  update();
 }catch(err){status(err.message);}
}
(function installHoles(){
 names2['hole-tool']='穴・部品';
 const dlg=$('hole-dialog'),size=$('hole-size');
 let pane='hole';
 const fillSizes=()=>{const kind=$('hole-kind').value,cur=size.value||'M4';size.innerHTML=Object.keys(HOLE_TABLE).filter(k=>kind!=='cbore'||HOLE_TABLE[k].cbore).map(k=>`<option>${k}</option>`).join('');size.value=[...size.options].some(o=>o.value===cur)?cur:'M4';};
 const summary=()=>{try{if(pane==='bolt'){$('hole-summary').textContent=boltSummary();}else if(pane==='hole'){$('hole-grade-row').hidden=$('hole-kind').value!=='clear';$('hole-summary').textContent=holeGeometry($('hole-kind').value,size.value,$('hole-grade').value).label;}else{const b=BOARDS[$('board-kind').value],g=holeGeometry($('board-hole').value,b.screw,2);$('hole-summary').textContent=`${b.name}：${b.holes.length}か所 ${g.label}`;}}catch(e){$('hole-summary').textContent=e.message;}};
 const setPane=v=>{pane=v;for(const k of ['hole','board'])$('hole-pane-'+k).hidden=v!==k;$('hole-pane-bolt').hidden=v!=='bolt';$('hole-tab-hole').setAttribute('aria-selected',String(v==='hole'));$('hole-tab-board').setAttribute('aria-selected',String(v==='board'));$('hole-tab-bolt').setAttribute('aria-selected',String(v==='bolt'));$('hole-mark').closest('label').hidden=$('hole-note').closest('label').hidden=v==='bolt';summary();};
 $('hole-tab-hole').onclick=()=>setPane('hole');$('hole-tab-bolt').onclick=()=>setPane('bolt');window.openBoltDialog=()=>{fillSizes();setPane('bolt');dlg.showModal();};$('hole-tab-board').onclick=()=>setPane('board');
 for(const id of ['hole-kind','hole-size','hole-grade','board-kind','board-hole'])$(id).addEventListener('change',()=>{if(id==='hole-kind')fillSizes();summary();});
 window.openHoleDialog=()=>{fillSizes();summary();dlg.showModal();};
 $('hole-cancel').onclick=()=>{dlg.close();if(tool==='hole-tool'&&!holeSpec)setTool('select');};
 $('hole-place').onclick=()=>{try{
   holeSpec=pane==='bolt'?{mode:'bolt',bolt:boltSpec()}:pane==='hole'?{mode:'hole',geo:holeGeometry($('hole-kind').value,size.value,$('hole-grade').value),mark:$('hole-mark').checked,note:$('hole-note').checked}
    :{mode:'board',board:$('board-kind').value,holeKind:$('board-hole').value,outline:$('board-outline').checked,mark:$('hole-mark').checked,note:$('hole-note').checked};
   dlg.close();setTool('hole-tool');
  }catch(e){$('hole-summary').textContent=e.message;}};
 window.holeInstruction=()=>holeSpec?(holeSpec.mode==='bolt'?`${boltName(holeSpec.bolt)}：${BOLTS[holeSpec.bolt.kind].head==='csk'?'頭の上面（板の表面）':'座面（頭の下面）'}の中心をクリック。続けて配置できます。Escで終了。`:holeSpec.mode==='hole'?`${holeSpec.geo.label}：穴の中心をクリック（数字キーで X,Y 入力も可）。続けて配置できます。Escで終了。`:`${BOARDS[holeSpec.board].name}：基板の左下の角をクリック。Escで終了。`):'種類を選んでから配置します。';
 // The ribbon button opens the chooser first; placing happens after "クリックで配置する".
 document.querySelectorAll('[data-tool="hole-tool"]').forEach(b=>b.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();window.openHoleDialog();},true));
 window.holeTable=HOLE_TABLE;window.boardCatalog=BOARDS;
})();
function boltSpec(){return {kind:$('bolt-kind').value,size:$('bolt-size').value,len:Number($('bolt-len').value),view:$('bolt-view').value,dir:$('bolt-dir').value,note:$('bolt-note').checked};}
function boltSummary(){const sp=boltSpec(),g=boltShapes(sp.kind,sp.size,sp.len,sp.view),D=g.D,head=g.B.head==='hex'?`二面幅${D.s} 頭部高さ${D.k}`:`頭部径φ${D.dk} 頭部高さ${D.k}${D.s?` 六角穴${D.s}`:''}`;
 return `${boltName(sp)}：${head}、ねじ部 ${g.info.full?'全ねじ':Math.round(g.info.threadLen*100)/100+' mm（参考）'}　〔${g.B.std}〕`;}
(function installBolts(){
 const kind=$('bolt-kind'),size=$('bolt-size'),len=$('bolt-len');
 kind.innerHTML=Object.entries(BOLTS).map(([k,b])=>`<option value="${k}">${b.label||b.name}</option>`).join('');kind.value='socket';
 $('bolt-lens').innerHTML=BOLT_LENGTHS.map(v=>`<option value="${v}">`).join('');
 const fill=()=>{const cur=size.value||'M6',keys=Object.keys(BOLTS[kind.value].sizes);size.innerHTML=keys.map(k=>`<option>${k}</option>`).join('');size.value=keys.includes(cur)?cur:keys.includes('M6')?'M6':keys[0];};
 const note=()=>{const csk=BOLTS[kind.value].head==='csk',v=Number(len.value);$('bolt-len-note').textContent=(csk?'皿小ねじの長さは頭を含む全長です。':'長さは座面（頭の下面）からねじ先までです。')+(BOLT_LENGTHS.includes(v)?'':'　※一般的な規格長さではありません（実在するか販売店で確認してください）。');};
 const upd=()=>{note();try{$('hole-summary').textContent=boltSummary();}catch(e){$('hole-summary').textContent=e.message;}};
 kind.addEventListener('change',()=>{fill();upd();});for(const el of [size,len,$('bolt-view'),$('bolt-dir')])el.addEventListener('input',upd),el.addEventListener('change',upd);
 fill();note();
 $('bolt-open').onclick=()=>{fill();upd();window.openBoltDialog();upd();};
 window.boltCatalog=BOLTS;window.boltShapes=boltShapes;
})();

