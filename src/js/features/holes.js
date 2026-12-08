// ---------- v0.59: hole & board presets ----------
// Through holes: JIS B 1001 grades 1/2/3. Counterbores for hexagon socket head cap screws: d', D', H'' (head sits below
// the surface). Tap drills: metric coarse thread recommended values (M8 6.8 = common drill size; tables list 6.75-6.8).
var HOLE_TABLE59={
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
var BOARDS59={
 rpi4:{name:'Raspberry Pi 4/5 取付穴',w:85,h:56,screw:'M2.5',holes:[[3.5,3.5],[61.5,3.5],[3.5,52.5],[61.5,52.5]]},
 rpi0:{name:'Raspberry Pi Zero 取付穴',w:65,h:30,screw:'M2.5',holes:[[3.5,3.5],[61.5,3.5],[3.5,26.5],[61.5,26.5]]},
 uno:{name:'Arduino UNO 取付穴',w:68.58,h:53.34,screw:'M3',holes:[[13.97,2.54],[15.24,50.8],[66.04,7.62],[66.04,35.56]]}};
var holeSpec59=null;
function holeGeometry59(kind,size,grade){
 const t=HOLE_TABLE59[size];if(!t)throw Error('ねじの呼びが不正です');
 const g=Math.min(3,Math.max(1,Number(grade)||2));
 if(kind==='tap')return {circles:[t.tap/2],note:`${size}タップ（下穴 φ${t.tap}）`,label:`${size} タップ下穴 φ${t.tap}`};
 if(kind==='cbore'){if(!t.cbore)throw Error(size+' にはざぐりの値がありません（M3〜M12）');const [d,D,H]=t.cbore;return {circles:[d/2,D/2],note:`φ${D} ざぐり深さ${H}、φ${d} キリ（${size}六角穴付きボルト）`,label:`${size} ざぐり φ${D} 深さ${H} ／ 通し穴 φ${d}`};}
 const d=t.clear[g-1];return {circles:[d/2],note:`φ${d} キリ（${size}通し・${g}級）`,label:`${size} 通し穴 φ${d}（${g}級）`};
}
function holeEntities59(p,geo,{mark=true,note=true}={}){
 const out=[];let first=null;
 for(const r of geo.circles){const c={id:crypto.randomUUID(),type:'circle',x:p.x,y:p.y,r};out.push(c);if(!first)first=c;}
 if(mark)out.push({id:crypto.randomUUID(),type:'centermark',circleId:first.id,x:p.x,y:p.y,r:first.r});
 if(note){const s=drawing.paper?.scale||1,R=Math.max(...geo.circles),hgt=2.5/s;out.push({id:crypto.randomUUID(),type:'text',text:geo.note,height:hgt,rotation:0,x:p.x+R+1.5/s,y:p.y+R+1/s});}
 return out;
}
function holeClick59(p){
 if(!holeSpec59){window.openHoleDialog59();return;}
 try{
  if(holeSpec59.mode==='bolt'){placeBolt60(p,holeSpec59.bolt);}
  else if(holeSpec59.mode==='hole'){commit([...drawing.entities,...holeEntities59(p,holeSpec59.geo,holeSpec59)],holeSpec59.geo.label+' を配置しました');}
  else{
   const b=BOARDS59[holeSpec59.board],geo=holeGeometry59(holeSpec59.holeKind,b.screw,2),es=[];
   if(holeSpec59.outline)es.push({id:crypto.randomUUID(),type:'rect',x:p.x,y:p.y,x2:p.x+b.w,y2:p.y+b.h});
   for(const [hx,hy] of b.holes)es.push(...holeEntities59({x:p.x+hx,y:p.y+hy},geo,{mark:holeSpec59.mark,note:false}));
   if(holeSpec59.note){const s=drawing.paper?.scale||1;es.push({id:crypto.randomUUID(),type:'text',text:`${b.holes.length}-${geo.note}`,height:2.5/s,rotation:0,x:p.x,y:p.y-4/s});}
   const all=[...drawing.entities,...es],ids=new Set(es.map(e=>e.id));
   const result=createBlock(all,ids,b.name,p,drawing.blocks),reg=registerBlock(drawing.blocks,result.definition,result.entities);
   for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;
   commit(result.entities,b.name+' を配置しました',reg.blocks);
  }
  update();
 }catch(err){status(err.message);}
}
(function installHoles59(){
 names2.hole56='穴・部品';
 const dlg=$('hole-dialog59'),size=$('hole-size59');
 let pane='hole';
 const fillSizes=()=>{const kind=$('hole-kind59').value,cur=size.value||'M4';size.innerHTML=Object.keys(HOLE_TABLE59).filter(k=>kind!=='cbore'||HOLE_TABLE59[k].cbore).map(k=>`<option>${k}</option>`).join('');size.value=[...size.options].some(o=>o.value===cur)?cur:'M4';};
 const summary=()=>{try{if(pane==='bolt'){$('hole-summary59').textContent=boltSummary60();}else if(pane==='hole'){$('hole-grade-row59').hidden=$('hole-kind59').value!=='clear';$('hole-summary59').textContent=holeGeometry59($('hole-kind59').value,size.value,$('hole-grade59').value).label;}else{const b=BOARDS59[$('board-kind59').value],g=holeGeometry59($('board-hole59').value,b.screw,2);$('hole-summary59').textContent=`${b.name}：${b.holes.length}か所 ${g.label}`;}}catch(e){$('hole-summary59').textContent=e.message;}};
 const setPane=v=>{pane=v;for(const k of ['hole','board'])$('hole-pane-'+k+'59').hidden=v!==k;$('hole-pane-bolt60').hidden=v!=='bolt';$('hole-tab-hole59').setAttribute('aria-selected',String(v==='hole'));$('hole-tab-board59').setAttribute('aria-selected',String(v==='board'));$('hole-tab-bolt60').setAttribute('aria-selected',String(v==='bolt'));$('hole-mark59').closest('label').hidden=$('hole-note59').closest('label').hidden=v==='bolt';summary();};
 $('hole-tab-hole59').onclick=()=>setPane('hole');$('hole-tab-bolt60').onclick=()=>setPane('bolt');window.openBoltDialog60=()=>{fillSizes();setPane('bolt');dlg.showModal();};$('hole-tab-board59').onclick=()=>setPane('board');
 for(const id of ['hole-kind59','hole-size59','hole-grade59','board-kind59','board-hole59'])$(id).addEventListener('change',()=>{if(id==='hole-kind59')fillSizes();summary();});
 window.openHoleDialog59=()=>{fillSizes();summary();dlg.showModal();};
 $('hole-cancel59').onclick=()=>{dlg.close();if(tool==='hole56'&&!holeSpec59)setTool('select');};
 $('hole-place59').onclick=()=>{try{
   holeSpec59=pane==='bolt'?{mode:'bolt',bolt:boltSpec60()}:pane==='hole'?{mode:'hole',geo:holeGeometry59($('hole-kind59').value,size.value,$('hole-grade59').value),mark:$('hole-mark59').checked,note:$('hole-note59').checked}
    :{mode:'board',board:$('board-kind59').value,holeKind:$('board-hole59').value,outline:$('board-outline59').checked,mark:$('hole-mark59').checked,note:$('hole-note59').checked};
   dlg.close();setTool('hole56');
  }catch(e){$('hole-summary59').textContent=e.message;}};
 window.holeInstruction59=()=>holeSpec59?(holeSpec59.mode==='bolt'?`${boltName60(holeSpec59.bolt)}：${BOLTS60[holeSpec59.bolt.kind].head==='csk'?'頭の上面（板の表面）':'座面（頭の下面）'}の中心をクリック。続けて配置できます。Escで終了。`:holeSpec59.mode==='hole'?`${holeSpec59.geo.label}：穴の中心をクリック（数字キーで X,Y 入力も可）。続けて配置できます。Escで終了。`:`${BOARDS59[holeSpec59.board].name}：基板の左下の角をクリック。Escで終了。`):'種類を選んでから配置します。';
 // The ribbon button opens the chooser first; placing happens after "クリックで配置する".
 document.querySelectorAll('[data-tool="hole56"]').forEach(b=>b.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();window.openHoleDialog59();},true));
 window.holeTable59=HOLE_TABLE59;window.boards59=BOARDS59;
})();
function boltSpec60(){return {kind:$('bolt-kind60').value,size:$('bolt-size60').value,len:Number($('bolt-len60').value),view:$('bolt-view60').value,dir:$('bolt-dir60').value,note:$('bolt-note60').checked};}
function boltSummary60(){const sp=boltSpec60(),g=boltShapes60(sp.kind,sp.size,sp.len,sp.view),D=g.D,head=g.B.head==='hex'?`二面幅${D.s} 頭部高さ${D.k}`:`頭部径φ${D.dk} 頭部高さ${D.k}${D.s?` 六角穴${D.s}`:''}`;
 return `${boltName60(sp)}：${head}、ねじ部 ${g.info.full?'全ねじ':Math.round(g.info.threadLen*100)/100+' mm（参考）'}　〔${g.B.std}〕`;}
(function installBolts60(){
 const kind=$('bolt-kind60'),size=$('bolt-size60'),len=$('bolt-len60');
 kind.innerHTML=Object.entries(BOLTS60).map(([k,b])=>`<option value="${k}">${b.label||b.name}</option>`).join('');kind.value='socket';
 $('bolt-lens60').innerHTML=BOLT_LENGTHS60.map(v=>`<option value="${v}">`).join('');
 const fill=()=>{const cur=size.value||'M6',keys=Object.keys(BOLTS60[kind.value].sizes);size.innerHTML=keys.map(k=>`<option>${k}</option>`).join('');size.value=keys.includes(cur)?cur:keys.includes('M6')?'M6':keys[0];};
 const note=()=>{const csk=BOLTS60[kind.value].head==='csk',v=Number(len.value);$('bolt-len-note60').textContent=(csk?'皿小ねじの長さは頭を含む全長です。':'長さは座面（頭の下面）からねじ先までです。')+(BOLT_LENGTHS60.includes(v)?'':'　※一般的な規格長さではありません（実在するか販売店で確認してください）。');};
 const upd=()=>{note();try{$('hole-summary59').textContent=boltSummary60();}catch(e){$('hole-summary59').textContent=e.message;}};
 kind.addEventListener('change',()=>{fill();upd();});for(const el of [size,len,$('bolt-view60'),$('bolt-dir60')])el.addEventListener('input',upd),el.addEventListener('change',upd);
 fill();note();
 $('bolt-open60').onclick=()=>{fill();upd();window.openBoltDialog60();upd();};
 const b=$('bolt-open60');b.dataset.simple56='1';layoutRibbon();
 window.bolts60=BOLTS60;window.boltShapes60=boltShapes60;
})();

