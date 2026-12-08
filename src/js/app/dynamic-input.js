  // Dynamic input must register its capture listener before the command line, which claims letter keys.
  installDynamicInput56();
  installCommands43();
  function installDynamicInput56(){
    const form=$('dyn-input'),input=$('dyn-value'),preview=$('dyn-preview'),hint=$('dyn-hint');
    const POINT_TOOLS=['line','centerline','rect','circle','polyline','spline','arc','point','ellipse','polygon','hole56'];
    let open=false,target=null,savedPointer=null;
    const half=(t)=>t.replace(/[０-９＠＃，．－＜ｒＲ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/、/g,',').replace(/\s+/g,'');
    const num=(t)=>{if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t))throw Error('数値として読めません：'+t);const v=Number(t);if(!Number.isFinite(v)||Math.abs(v)>1e7)throw Error('数値が範囲外です');return v;};
    // cos/sin that are exact at multiples of 90°, so 50<90 gives x=0 exactly instead of 3e-15.
    function dirOf(deg){const q=((deg%360)+360)%360;if(q%90===0)return [[1,0],[0,1],[-1,0],[0,-1]][q/90];const a=deg*Math.PI/180;return [Math.cos(a),Math.sin(a)];}
    function refPoint(){if(['arc','ellipse','polygon'].includes(tool)&&sketchState.points.length)return sketchState.points.at(-1);return start||null;}
    function active(){return POINT_TOOLS.includes(tool)&&!quickDraw&&!numericState&&!stretch&&!pasteState;}
    function hintText(){const r=refPoint();if(!r)return '最初の点：X,Y（例 0,0）';if(tool==='circle')return '数値＝直径φ　R数値＝半径　@dX,dY　長さ<角度';if(tool==='rect')return '幅,高さ（例 100,60）　#X,Y＝絶対座標';return '長さ（カーソル方向）　dX,dY　長さ<角度　#X,Y＝絶対';}
    // Returns the world point the text refers to. After the first point, "x,y" is relative (AutoCAD dynamic-input convention); "#x,y" forces absolute.
    function parse(raw){
      let t=half(raw);if(!t)throw Error('値を入力してください');
      const r=refPoint();let abs=false,rel=false;
      if(t[0]==='#'){abs=true;t=t.slice(1);}else if(t[0]==='@'){rel=true;t=t.slice(1);}
      if(rel&&!r)throw Error('相対座標の基準点がありません。最初の点は X,Y で入力してください');
      const base=abs||!r?{x:0,y:0}:r;
      if(t.includes('<')){const [a,b]=t.split('<');const L=num(a),deg=num(b);if(L<=0&&!abs)throw Error('長さは0より大きくしてください');const [c,sn]=dirOf(deg);return {x:base.x+L*c,y:base.y+L*sn,label:`長さ ${round(L)} mm　角度 ${round(num(b))}°`};}
      if(t.includes(',')){const parts=t.split(',');if(parts.length!==2)throw Error('X,Y の形式で入力してください');const x=num(parts[0]),y=num(parts[1]);const p={x:base.x+x,y:base.y+y};return {...p,label:(abs||!r?'絶対':'相対')+` X ${round(p.x)}　Y ${round(p.y)}`};}
      if(!r)throw Error('最初の点は X,Y で入力してください（例 0,0）');
      if(abs)throw Error('# の後は X,Y で入力してください');
      let radius=false;if(/^r/i.test(t)){radius=true;t=t.slice(1);}
      const v=num(t);if(v<=0)throw Error('0より大きい値を入力してください');
      if(tool==='rect')throw Error('長方形は 幅,高さ で入力してください（例 100,60）');
      const cur=open?savedPointer:pointer;let dir=cur&&distance(cur,r)>1e-9?{x:cur.x-r.x,y:cur.y-r.y}:{x:1,y:0};const n=Math.hypot(dir.x,dir.y);dir={x:dir.x/n,y:dir.y/n};
      const L=tool==='circle'&&!radius?v/2:v;
      return {x:r.x+dir.x*L,y:r.y+dir.y*L,label:tool==='circle'?`φ${round(L*2)}　R${round(L)}`:`長さ ${round(L)} mm　角度 ${round(Math.atan2(dir.y,dir.x)*180/Math.PI)}°`};
    }
    function refresh(){
      try{target=parse(input.value);preview.textContent='→ '+target.label;preview.classList.remove('error');pointer={x:target.x,y:target.y};}
      catch(err){target=null;preview.textContent=input.value.trim()?err.message:'';preview.classList.add('error');pointer=savedPointer;}
      draw();
    }
    function show(first){
      open=true;savedPointer=pointer;form.hidden=false;hint.textContent=hintText();input.value=first;
      const at=lastPixel||(pointer?screen(pointer):{x:w*.5,y:h*.4});
      form.style.left=Math.max(8,Math.min(w-(form.offsetWidth||200)-8,at.x+22))+'px';form.style.top=Math.max(8,Math.min(h-(form.offsetHeight||70)-8,at.y+20))+'px';
      input.focus();input.setSelectionRange(first.length,first.length);refresh();
    }
    function hide(restore=true){if(!open)return;open=false;form.hidden=true;if(restore)pointer=savedPointer;target=null;canvas.focus();draw();}
    function submit(){
      try{const p=parse(input.value);hide(false);pointer={x:p.x,y:p.y};clickWorld({x:p.x,y:p.y},false);draw();}
      catch(err){preview.textContent=err.message;preview.classList.add('error');}
    }
    input.addEventListener('input',refresh);
    form.addEventListener('submit',e=>{e.preventDefault();submit();});
    input.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();submit();}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hide();}else e.stopPropagation();});
    // The app re-reads the cursor on every keyup; keep the typed point while this box is open.
    input.addEventListener('keyup',e=>e.stopPropagation());
    canvas.addEventListener('pointermove',()=>{if(!open)return;savedPointer=pointer;refresh();});
    input.addEventListener('blur',()=>setTimeout(()=>{if(open&&document.activeElement!==input)hide();},0));
    window.addEventListener('keydown',e=>{
      if(open||(e.isComposing&&e.key!=='Process')||e.ctrlKey||e.metaKey||e.altKey)return;
      if(['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;
      if(!active())return;
      // With the Japanese IME on, digits arrive as key "Process"; recover the character from the physical key.
      const imeKey=e.key==='Process'&&!e.shiftKey?({Period:'.',NumpadDecimal:'.',Minus:'-',NumpadSubtract:'-'}[e.code]||(/^(Digit|Numpad)[0-9]$/.test(e.code)?e.code.slice(-1):'')):'';
      const k=imeKey||(e.key.length===1?half(e.key):'');
      const radiusKey=/^[rR]$/.test(k)&&tool==='circle'&&!!refPoint();
      if(!radiusKey&&!/^[0-9.\-@#]$/.test(k))return;
      e.preventDefault();e.stopImmediatePropagation();show(radiusKey?'R':k);
    },true);
    window.atelierDynamicInput56={parse:(t)=>{const r=parse(t);return {x:r.x,y:r.y};},isOpen:()=>open};
  }
  install42();
  productUI=installProductivity();
  function installSnapCollapse(){
    if(!document.createElement)return;
    const pane=$('aid-settings'),grip=pane.querySelector('.pane-grip');
    if(!grip)return;
    const button=document.createElement('button');button.type='button';button.className='pane-collapse';
    // Start minimised so the panel does not cover the drawing; remember the user's choice.
    let collapsed=true;try{collapsed=localStorage.getItem('atelier-snap-collapsed')!=='0';}catch{}
    function refresh(){pane.classList.toggle('snap-collapsed',collapsed);button.textContent=collapsed?'＋':'−';button.title=collapsed?'スナップ設定を展開':'スナップ設定を最小化';button.setAttribute('aria-label',button.title);button.setAttribute('aria-expanded',String(!collapsed));}
    button.onclick=()=>{collapsed=!collapsed;try{localStorage.setItem('atelier-snap-collapsed',collapsed?'1':'0');}catch{}refresh();};grip.insertBefore(button,grip.querySelector('.pane-pin'));refresh();
    pane.hidden=false;$('toggle-aids').setAttribute('aria-expanded','true');
  }
  installSnapCollapse();

  function nextPartNumber42(){const used=new Set(bomRows42().map(r=>r.number));let n=1;while(used.has(String(n)))n++;return String(n);}
  function beginBaseCopy(){const clip=captureClipboard(drawing,selected);setTool('basecopy');baseCopy42=clip;status('コピーの基準点をクリック（Ctrl＋Shift＋C）。貼り付けはCtrl＋V。');}
  function overlap42(p){const seen=new Set(),list=sceneEntities().filter(e=>hit(e,p,drawing.entities)<9/view.s).filter(e=>{const k=e.block?.id||e.id;if(seen.has(k))return false;seen.add(k);return true;});if(!list.length){status('この位置に候補はありません');return;}const signature=list.map(e=>e.id).join('|');if(overlapState42?.signature===signature&&distance(overlapState42.p,p)*view.s<10)overlapState42.index=(overlapState42.index+1)%list.length;else overlapState42={signature,index:0,p};const e=list[overlapState42.index];selected=blockSelection(drawing.entities,new Set([e.id]));panel();update();status(`重なり ${overlapState42.index+1}/${list.length} · ${e.block?drawing.blocks.find(d=>d.id===e.block.definitionId)?.name:e.type} · Alt＋クリックで次へ`);}
  function chooseSnap42(kind){snapOnce42=kind;status('一時スナップ：'+({endpoint:'端点',midpoint:'中点',center:'中心',intersection:'交点',none:'なし'})[kind]+'（次の1点で解除／Escで取消）');}
  function snapSettings42(normal){if(!snapOnce42)return normal;const out={...normal,ortho:false,angle:false,grid:false};for(const k of aidKeys)out[k]=false;if(snapOnce42!=='none')out[snapOnce42]=true;return out;}
  function partKey42(e,defs=drawing.blocks){return e.block?'block:'+((defs.find(d=>d.id===e.block.definitionId)?.name)||e.block.definitionId):'object:'+e.id;}
  function bomRows42(es=drawing.entities,defs=drawing.blocks){const groups=new Map();for(const e of es){if(e.assembly42||!e.block)continue;const key=partKey42(e,defs);if(!groups.has(key))groups.set(key,{key,name:defs.find(d=>d.id===e.block.definitionId)?.name||'ブロック',ids:new Set()});groups.get(key).ids.add(e.block.id);}for(const e of es.filter(e=>e.assembly42?.kind==='balloon')){const m=e.assembly42,target=es.find(x=>x.id===m.target);if(!target)continue;const key=partKey42(target,defs);if(!groups.has(key))groups.set(key,{key,name:m.name||'図形',ids:new Set([target.id])});}
    const assigned=new Map();for(const e of es)if(e.part42)assigned.set(partKey42(e,defs),e.part42);for(const e of es){const m=e.assembly42;if(m?.kind==='balloon'){const target=es.find(x=>x.id===m.target);if(target&&!assigned.has(partKey42(target,defs)))assigned.set(partKey42(target,defs),m);}}
    const rows=[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ja'));const used=new Set([...assigned.values()].map(m=>m.number));let next=1;return rows.map(g=>{const m=assigned.get(g.key);while(used.has(String(next)))next++;const number=m?.number||String(next++);used.add(number);return {key:g.key,number,name:m?.name||g.name,material:m?.material||'',note:m?.note||'',quantity:g.ids.size};}).sort((a,b)=>a.number.localeCompare(b.number,'ja',{numeric:true}));}
  function assemblyText42(text,x,y,height){return {id:crypto.randomUUID(),type:'text',text:String(text)||'—',x,y,height,rotation:0,appearance:{lineType:'solid'},userLayer:currentUserLayer()};}
  function assemblyLine42(a,b){return {...entity('line',a,b),appearance:{lineType:'solid'},userLayer:currentUserLayer()};}
  function balloonEntities42(target,anchor,p,row){const scale=drawing.paper.scale,r=4/scale,h=3/scale,group=crypto.randomUUID(),dist=distance(anchor,p);if(dist<r*1.5)throw Error('バルーンを対象から少し離して配置してください。');const ux=(p.x-anchor.x)/dist,uy=(p.y-anchor.y)/dist,end={x:p.x-ux*r,y:p.y-uy*r},arrow=2/scale;
    const circle={...entity('circle',p,{x:p.x+r,y:p.y}),userLayer:currentUserLayer(),appearance:{lineType:'solid'}},label=assemblyText42(row.number,p.x-row.number.length*h*.3,p.y+h*.5,h);
    const es=[circle,label,assemblyLine42(anchor,end),assemblyLine42(anchor,{x:anchor.x+ux*arrow-uy*arrow*.35,y:anchor.y+uy*arrow+ux*arrow*.35}),assemblyLine42(anchor,{x:anchor.x+ux*arrow+uy*arrow*.35,y:anchor.y+uy*arrow-ux*arrow*.35})];
    es.forEach((e,i)=>e.assembly42={kind:i===0?'balloon':'balloon-piece',group,target:target.id,...row,quantity:undefined});return es;}
  function assemblyClick42(p){if(tool==='basecopy'){if(!baseCopy42)return true;cadClipboard={...baseCopy42,base:{...p}};setTool('select');status('基準点付きでコピーしました。別タブでもCtrl＋Vで貼り付けできます。');return true;}
    if(tool==='balloon'){if(!balloonState42){const id=pick(p),target=drawing.entities.find(e=>e.id===id);if(!target||target.assembly42){status('番号を付けるブロックまたは図形をクリック');return true;}const row=bomRows42().find(r=>r.key===partKey42(target))||{key:partKey42(target),number:nextPartNumber42(),name:'図形',material:'',note:''};balloonState42={target,anchor:{...p},row};status('丸い部品番号を置く位置をクリック');return true;}const st=balloonState42,es=balloonEntities42(st.target,st.anchor,p,st.row);commit([...drawing.entities,...es],'バルーンを追加しました');balloonState42=null;return true;}
    if(tool==='bom-place'){const rows=bomRows42();if(!rows.length)throw Error('ブロックを配置するか、図形にバルーンを付けてください。');commit([...drawing.entities,...tableEntities42(rows,p)],'部品表を配置しました（部品変更後は「部品表更新」）');setTool('select');return true;}return false;}
  function tableEntities42(rows,p,group=crypto.randomUUID()){const scale=drawing.paper.scale,widths=[12,44,14,28,42].map(n=>n/scale),rh=8/scale,total=widths.reduce((a,b)=>a+b,0),h=2.5/scale,out=[];const data=[['番号','部品名','数量','材質','備考'],...rows.map(r=>[r.number,r.name,r.quantity,r.material||'—',r.note||'—'])];for(let i=0;i<=data.length;i++)out.push(assemblyLine42({x:p.x,y:p.y-i*rh},{x:p.x+total,y:p.y-i*rh}));let x=p.x;for(let j=0;j<=widths.length;j++){out.push(assemblyLine42({x,y:p.y},{x,y:p.y-data.length*rh}));x+=widths[j]||0;}for(let i=0;i<data.length;i++){let x=p.x;data[i].forEach((s,j)=>{const text=String(s),fit=Math.min(h,(widths[j]-3/scale)/Math.max(1,text.length));out.push(assemblyText42(text,x+1.5/scale,p.y-i*rh-2/scale,fit));x+=widths[j];});}out.forEach(e=>e.assembly42={kind:'table',group});return out;}
  function updateTables42(){const groups=new Map();for(const e of drawing.entities)if(e.assembly42?.kind==='table'){const g=e.assembly42.group;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(e);}if(!groups.size){status('配置済みの部品表はありません');return;}const rows=bomRows42();let es=drawing.entities.filter(e=>e.assembly42?.kind!=='table');for(const [g,items]of groups){const b=bounds(items);es.push(...tableEntities42(rows,{x:b.minX,y:b.maxY},g));}commit(es,'配置済みの部品表を更新しました');}
  function showBom42(){const rows=bomRows42(),box=$('bom-rows42');box.replaceChildren();for(const r of rows){const tr=document.createElement('tr');tr.dataset.key=r.key;for(const k of ['number','name','quantity','material','note']){const td=document.createElement('td');if(k==='quantity')td.textContent=String(r[k]);else{const input=document.createElement('input');input.value=r[k];input.dataset.field=k;input.maxLength=k==='number'?8:80;input.setAttribute('aria-label',r.name+' '+k);td.append(input);}tr.append(td);}box.append(tr);}$('bom-panel42').hidden=false;}
  function saveBom42(){const rows=[...$('bom-rows42').children].map(tr=>{const r={key:tr.dataset.key};for(const el of tr.querySelectorAll('input'))r[el.dataset.field]=el.value.trim();return r;});if(rows.some(r=>!r.number||!r.name))throw Error('番号と部品名を入力してください');if(new Set(rows.map(r=>r.number)).size!==rows.length)throw Error('部品番号が重複しています');const byKey=new Map(rows.map(r=>[r.key,r]));let es=drawing.entities.filter(e=>e.assembly42?.kind!=='part');es=es.map(e=>{const m=e.assembly42;if(!m||!m.kind.startsWith('balloon'))return e;const target=es.find(t=>t.id===m.target),r=target&&byKey.get(partKey42(target));if(!r)return e;return {...e,...e.type==='text'?{text:r.number}:{},assembly42:{...m,...r}};});
    // Metadata is stored on an existing part entity, never as invisible geometry.
    for(const r of rows){const target=es.find(e=>!e.assembly42&&partKey42(e)===r.key);if(target){const i=es.indexOf(target);es[i]={...target,part42:r};}}
    commit(es,'部品情報を保存しました');showBom42();}
  function install42(){if(!document.createElement)return;
    $('snap-once-close42').onclick=()=>{$('snap-once42').hidden=true;};$('copy-base42').onclick=()=>safeAction(beginBaseCopy);$('repeat-command42').onclick=()=>safeAction(()=>lastCommand42&&setTool(lastCommand42));$('overlap42').onclick=()=>{overlapArmed42=true;status('重なった場所をクリック。続けてAlt＋クリックで候補切替。');};$('once-snap42').onclick=()=>{$('snap-once42').hidden=!$('snap-once42').hidden;};
    $('balloon42').onclick=()=>{setTool('balloon');status('番号を付けるブロックまたは図形 → 番号の配置位置をクリック');};$('bom42').onclick=showBom42;$('bom-close42').onclick=()=>{$('bom-panel42').hidden=true;};$('bom-save42').onclick=()=>safeAction(saveBom42);$('bom-place42').onclick=()=>safeAction(()=>{saveBom42();$('bom-panel42').hidden=true;setTool('bom-place');status('部品表の左上の位置をクリック');});$('bom-update42').onclick=()=>safeAction(updateTables42);
    for(const b of $('snap-once42').querySelectorAll('button[data-snap]'))b.onclick=()=>{chooseSnap42(b.dataset.snap);$('snap-once42').hidden=true;canvas.focus();};
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;if((e.altKey||overlapArmed42)&&tool==='select'){e.preventDefault();e.stopImmediatePropagation();overlapArmed42=false;overlap42(world(pos(e)));}},true);
    canvas.addEventListener('contextmenu',e=>{if(!e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();$('snap-once42').hidden=false;},true);
    window.addEventListener('keydown',e=>{if(e.isComposing||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||document.querySelector('dialog[open]'))return;const stop=()=>{e.preventDefault();e.stopImmediatePropagation();};if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='c'){stop();safeAction(beginBaseCopy);}else if(e.key==='Escape'){snapOnce42=null;overlapArmed42=false;}else if((e.key==='Enter'||e.key===' ')&&tool==='select'&&!selectionDrag&&!vertexDrag&&lastCommand42){stop();safeAction(()=>setTool(lastCommand42));}},true);
  }


  function commandDefinitions43(){return [
    ['L','線分','line'],['PL','ポリライン','polyline'],['C','円','circle'],['A','円弧','arc'],['REC','長方形','rect'],['EL','楕円','ellipse'],['POL','ポリゴン','polygon'],['SPL','スプライン','spline'],['H','ハッチング','hatch'],['M','移動','move'],['CO','コピー','copy'],['CP','コピー','copy'],['O','オフセット','offset'],['TR','トリム','trim'],['EX','延長','extend'],['MI','ミラー','mirror'],['RO','回転','rotate'],['SC','拡大縮小','scale'],['S','ストレッチ','stretch'],['F','フィレット','fillet'],['CHA','面取り','chamfer'],['B','ブロック作成',null,'block-create'],['I','ブロック一覧・挿入',null,'block-library'],['X','ブロック解除',null,'block-explode'],['D','スマート寸法','dimension'],['DIM','スマート寸法','dimension'],['T','文字','text'],['LE','引出線注記','leader'],['BAL','バルーン',null,'balloon42'],['BOM','部品表',null,'bom42'],['ZE','全体表示',null,'fit'],['E','削除',null,'delete'],['V','選択','select']
  ];}
  function installCommands43(){if(!document.createElement)return;const box=$('command43'),input=$('command-input43'),suggest=$('command-suggestions43'),history=$('command-history43'),toggle=$('command-expand43'),grip=$('command-grip43'),defs=commandDefinitions43();let last=null,entries=[],choice=-1,matches=[],position=null,drag=null;
    const log=t=>{if(!t||entries.at(-1)===t)return;entries.push(t);entries=entries.slice(-80);history.textContent=entries.join('\n');history.scrollTop=history.scrollHeight;};
    const oldStatus=status;status=t=>{log(t);return oldStatus(t);};
    new MutationObserver(()=>log($('operation-guide').textContent)).observe($('operation-guide'),{childList:true,characterData:true,subtree:true});
    function candidates(){const q=input.value.trim().toUpperCase();matches=q?defs.filter(d=>d[0].startsWith(q)):[];choice=-1;suggest.replaceChildren();suggest.hidden=!matches.length;for(const [i,d] of matches.entries()){const b=document.createElement('button');b.type='button';b.textContent=d[0]+'　'+d[1];b.onmousedown=e=>e.preventDefault();b.onclick=()=>execute(d[0]);suggest.append(b);} }
    function execute(raw){const key=raw.trim().toUpperCase();const d=key?defs.find(d=>d[0]===key):last;if(!d){if(key){status('未登録のコマンド：'+key);toggleHistory(true);input.select();}else if(lastCommand42){setTool(lastCommand42);canvas.focus();}return;}log('> '+d[0]+'　'+d[1]);input.value='';suggest.hidden=true;canvas.focus();try{if(d[2])setTool(d[2]);else{const b=$(d[3]);if(!b||b.disabled)throw Error('先に対象を選択してください：'+d[1]);b.click();}last=d;}catch(e){status(e.message);toggleHistory(true);} }
    function toggleHistory(on){history.hidden=!on;toggle.textContent=on?'⌄':'⌃';toggle.setAttribute('aria-expanded',String(on));toggle.title=on?'履歴を閉じる':'履歴・操作案内を表示';clamp();}
    input.addEventListener('input',candidates);input.addEventListener('blur',()=>{suggest.hidden=true;});toggle.onclick=()=>toggleHistory(history.hidden);
    function clamp(){if(!position)return;const r=box.getBoundingClientRect();position.x=Math.max(6,Math.min(innerWidth-r.width-6,position.x));position.y=Math.max(6,Math.min(innerHeight-r.height-6,position.y));Object.assign(box.style,{left:position.x+'px',top:position.y+'px',right:'auto',bottom:'auto'});}
    try{const p=JSON.parse(localStorage.getItem('atelier-command-position-v1'));if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))position=p;}catch{}clamp();window.addEventListener('resize',clamp);
    grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const r=box.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};grip.setPointerCapture(e.pointerId);};grip.onpointermove=e=>{if(!drag)return;position={x:drag.left+e.clientX-drag.x,y:drag.top+e.clientY-drag.y};clamp();};grip.onpointerup=()=>{drag=null;try{localStorage.setItem('atelier-command-position-v1',JSON.stringify(position));}catch{}};grip.onpointercancel=()=>drag=null;grip.ondblclick=()=>{position=null;box.removeAttribute('style');try{localStorage.removeItem('atelier-command-position-v1');}catch{}};
    window.addEventListener('keydown',e=>{if(e.isComposing||e.key==='Process')return;const stop=()=>{e.preventDefault();e.stopImmediatePropagation();};if(e.target===input){if(e.key==='Escape'){stop();input.value='';suggest.hidden=true;canvas.focus();return;}if(e.key==='Enter'){stop();execute(choice>=0?matches[choice][0]:input.value);return;}if(['ArrowDown','ArrowUp'].includes(e.key)&&matches.length){stop();choice=(choice+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;[...suggest.children].forEach((b,i)=>b.classList.toggle('chosen',i===choice));return;}e.stopImmediatePropagation();return;}
      if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable||document.querySelector('dialog[open]')||selectionDrag||vertexDrag)return;
      if(/^[a-zA-Z]$/.test(e.key)){stop();input.focus();input.value=e.key.toUpperCase();candidates();}
      else if(e.key==='Enter'&&tool==='select'&&last){stop();execute('');}
    },true);
  }

  function installRibbon44(){if(!document.createElement)return;
    const root=document.documentElement,check=$('show-labels44'),tip=$('tool-tip44');let timer=null,current=null;
    try{check.checked=localStorage.getItem('atelier-tool-labels-v1')!=='false';}catch{}
    function labels(){root.classList.toggle('tool-labels44',check.checked);try{localStorage.setItem('atelier-tool-labels-v1',String(check.checked));}catch{} }
    check.onchange=labels;labels();
    const defs=commandDefinitions43();
    for(const b of document.querySelectorAll('.ribbon .tool-tile')){const name=b.getAttribute('aria-label')||b.querySelector('.tool-name')?.textContent||b.textContent;const cmd=defs.find(d=>d[2]?d[2]===b.dataset.tool:d[3]===b.id);b.dataset.tipName=name;b.dataset.tipCommand=cmd?.[0]||'';b.dataset.tipDetail=b.title||name;b.removeAttribute('title');}
    function hide(){clearTimeout(timer);current=null;tip.hidden=true;}
    function show(b){if(!b?.isConnected)return;const name=b.dataset.tipName||b.getAttribute('aria-label')||b.textContent;tip.replaceChildren();const title=document.createElement('strong');title.textContent=name+(b.dataset.tipCommand?'（'+b.dataset.tipCommand+' → Enter）':'');tip.append(title);const detail=b.dataset.tipDetail;if(detail&&detail!==name){const line=document.createElement('span');line.textContent=detail;tip.append(line);}tip.hidden=false;const r=b.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.left=Math.max(6,Math.min(innerWidth-t.width-6,r.left+r.width/2-t.width/2))+'px';tip.style.top=(r.bottom+t.height+8<innerHeight?r.bottom+7:Math.max(6,r.top-t.height-7))+'px';}
    document.addEventListener('pointerover',e=>{const b=e.target.closest('.ribbon .tool-tile');if(!b||b===current)return;hide();current=b;timer=setTimeout(()=>show(b),400);});
    document.addEventListener('pointerout',e=>{if(current&&!current.contains(e.relatedTarget))hide();});
    document.addEventListener('focusin',e=>{const b=e.target.closest('.ribbon .tool-tile');if(b){hide();current=b;timer=setTimeout(()=>show(b),400);}});
    document.addEventListener('focusout',hide);document.addEventListener('pointerdown',hide);window.addEventListener('resize',hide);document.addEventListener('scroll',hide,true);
  }

function offsetPolyline47(e,d,side){
  const tol=1e-8; let vs=e.vertices.map(p=>({...p}));
  if(vs.length>2&&distance(vs[0],vs.at(-1))<tol)vs.pop();
  vs=vs.filter((p,i)=>!i||distance(p,vs[i-1])>tol);
  const closed=e.closed||distance(e.vertices[0],e.vertices.at(-1))<tol;
  if(vs.length<(closed?3:2))throw Error('オフセットできる長さの辺がありません');
  const edges=vs.slice(0,closed?vs.length:-1).map((a,i)=>{const b=vs[(i+1)%vs.length],l=distance(a,b);return {a,b,u:{x:(b.x-a.x)/l,y:(b.y-a.y)/l}};});
  const area=ps=>ps.reduce((s,p,i)=>{const q=ps[(i+1)%ps.length];return s+p.x*q.y-q.x*p.y;},0)/2;
  const inside=p=>{let yes=false;for(let i=0,j=vs.length-1;i<vs.length;j=i++){const a=vs[i],b=vs[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;};
  let near=edges.reduce((a,b)=>segDistance(side,b.a,b.b)<segDistance(side,a.a,a.b)?b:a);
  if(segDistance(side,near.a,near.b)<tol)throw Error('作成する側を線から離してクリックしてください');
  const inward=closed&&inside(side), sign=closed?Math.sign(area(vs))*(inward?1:-1):Math.sign(near.u.x*(side.y-near.a.y)-near.u.y*(side.x-near.a.x));
  if(!sign)throw Error('作成する側をクリックしてください');
  const shifted=edges.map(e=>({...e,a:{x:e.a.x-e.u.y*d*sign,y:e.a.y+e.u.x*d*sign},b:{x:e.b.x-e.u.y*d*sign,y:e.b.y+e.u.x*d*sign}}));
  const join=(a,b)=>{const den=a.u.x*b.u.y-a.u.y*b.u.x;if(Math.abs(den)<tol){if(a.u.x*b.u.x+a.u.y*b.u.y<0)throw Error('折り返しを含むポリラインはオフセットできません');return {...b.a};}const q={x:b.a.x-a.a.x,y:b.a.y-a.a.y},t=(q.x*b.u.y-q.y*b.u.x)/den;return {x:a.a.x+t*a.u.x,y:a.a.y+t*a.u.y};};
  const out=closed?shifted.map((b,i)=>join(shifted[(i+shifted.length-1)%shifted.length],b)):[shifted[0].a,...shifted.slice(1).map((b,i)=>join(shifted[i],b)),shifted.at(-1).b];
  const outEdges=out.slice(0,closed?out.length:-1).map((a,i)=>[a,out[(i+1)%out.length]]);
  for(let i=0;i<outEdges.length;i++){const [a,b]=outEdges[i],u=edges[i].u;if(![a.x,a.y,b.x,b.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7)||(b.x-a.x)*u.x+(b.y-a.y)*u.y<=tol)throw Error('距離が大きすぎて輪郭がつぶれます。距離を小さくしてください');for(let j=i+2;j<outEdges.length;j++){if(closed&&i===0&&j===outEdges.length-1)continue;const [c,f]=outEdges[j];if(intersections({type:'line',...a,x2:b.x,y2:b.y},{type:'line',...c,x2:f.x,y2:f.y}).length)throw Error('オフセット後の輪郭が交差します。距離を小さくしてください');}}
  if(closed&&(area(out)*area(vs)<=0||(inward&&out.some(p=>!inside(p)))))throw Error('内側の距離が大きすぎます');
  return {...e,id:crypto.randomUUID(),vertices:out,closed,appearance:{...e.appearance},userLayer:e.userLayer||'standard'};
}
var pointDimension47=false;
function pointDimensionSnap47(p){
 const candidates=aidAnchors(sceneEntities().filter(isGeometry),drawing.entities).filter(a=>a.kind==='endpoint'&&distance(a.point,p)<=10/view.s).sort((a,b)=>distance(a.point,p)-distance(b.point,p));
 if(candidates.length){const a=candidates[0];aidResult={...a,label:'端点'};snapPoint=a.point;return {...a.point};}
 return snapped(p);
}

if(window.atelierDesktop){window.atelierDesktop.onFile(openDesktopDocument);window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopImmediatePropagation();saveActiveDocument(true);}},true);$('save').title='保存（Ctrl＋S）／名前を付けて保存（Ctrl＋Shift＋S）';}

function trimEntity(target,others,p){const r=trimBase48(target,others,p);if(!['rect','polyline'].includes(target.type))return r;let edges=r.entities.slice(),out=[];while(edges.length){const first=edges.shift(),vs=[{x:first.x,y:first.y},{x:first.x2,y:first.y2}];let found=true;while(found){found=false;for(let i=0;i<edges.length;i++){let e=edges[i],a={x:e.x,y:e.y},b={x:e.x2,y:e.y2};if(distance(vs.at(-1),a)<1e-7)vs.push(b);else if(distance(vs.at(-1),b)<1e-7)vs.push(a);else if(distance(vs[0],b)<1e-7)vs.unshift(a);else if(distance(vs[0],a)<1e-7)vs.unshift(b);else continue;edges.splice(i,1);found=true;break;}}out.push({id:crypto.randomUUID(),type:'polyline',vertices:vs,closed:false,userLayer:target.userLayer,appearance:{...target.appearance}});}return {...r,entities:out};}
function windowSelection(es,a,b,references=es){es=es.filter(e=>!layerFor(e,drawing.layers).locked);if(a.x<=b.x)return windowBase48(es,a,b,references);const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y),inside=p=>p.x>=minX&&p.x<=maxX&&p.y>=minY&&p.y<=maxY,boxPoints=[{x:minX,y:minY},{x:maxX,y:minY},{x:maxX,y:maxY},{x:minX,y:maxY}],sides=boxPoints.map((p,i)=>({type:'line',...p,x2:boxPoints[(i+1)%4].x,y2:boxPoints[(i+1)%4].y}));return es.filter(e=>{if(e.type==='construction')return !!clipConstruction(e,{minX,maxX,minY,maxY});if(e.type==='circle'){const near=Math.hypot(Math.max(minX-e.x,0,e.x-maxX),Math.max(minY-e.y,0,e.y-maxY)),far=Math.max(...boxPoints.map(p=>distance(e,p)));return near<=e.r&&far>=e.r;}if(e.type==='arc'){return points(e,references).some(inside)||sides.some(s=>intersections(s,e).length);}let ps=points(e,references);if(['ellipse','spline'].includes(e.type))ps=extraPath(e,256);const segs=segments(e);if(ps.some(inside))return true;const lines=segs.length?segs:ps.slice(1).map((p,i)=>[ps[i],p]);return lines.some(([p,q])=>sides.some(s=>intersections({type:'line',...p,x2:q.x,y2:q.y},s).length));}).map(e=>e.id);}
var match48=null,grid48=true;
try{grid48=localStorage.getItem('atelier-grid-visible')!=='false';}catch{}
function install48(){
 $('match48').onclick=()=>{setTool('select');match48={source:null};$('match48').classList.add('active');status('線属性コピー：コピー元をクリック');};
 canvas.addEventListener('pointerdown',e=>{if(!match48||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const id=pick(world(pos(e)),e=>isGeometry(e)&&!e.block),obj=drawing.entities.find(e=>e.id===id);if(!obj)return;if(!match48.source){const l=layerFor(obj,drawing.layers);match48.source={color:l.color,lineType:l.lineType,width:l.width};status('コピー先をクリック。続けて適用できます。Escで終了');}else{if(layerFor(obj,drawing.layers).locked){status('ロック中の図形には適用できません');return;}commit(drawing.entities.map(e=>e.id===id?{...e,appearance:{...e.appearance,...match48.source}}:e),'線属性をコピーしました');}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&match48){match48=null;$('match48').classList.remove('active');e.preventDefault();e.stopImmediatePropagation();status('線属性コピーを終了しました');}},true);
 document.querySelector('.ribbon').addEventListener('click',e=>{if(match48&&e.target.closest('button')?.id!=='match48'){match48=null;$('match48').classList.remove('active');}});
 const g=$('grid48'),refresh=()=>{g.classList.toggle('active',grid48);g.setAttribute('aria-pressed',String(grid48));draw();};g.onclick=()=>{grid48=!grid48;try{localStorage.setItem('atelier-grid-visible',String(grid48));}catch{}refresh();};refresh();
 $('help48').onclick=()=>$('help-dialog48').showModal();$('help-close48').onclick=()=>$('help-dialog48').close();$('help-search48').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('#help-dialog48 article').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(q));};
}
install48();

function pngData49(scope,dpi,transparent){
 const all=drawing.entities;let es=all.filter(e=>layerFor(e,drawing.layers).visible&&e.type!=='construction'&&(scope!=='selected'||selected.has(e.id)));
 if(scope!=='paper'&&!es.length)throw Error(scope==='selected'?'出力する図形を選択してください':'出力する図形がありません');
 const paper=structuredClone(drawing.paper);let rect=paperRect(paper);
 if(scope!=='paper'){rect=bounds(es,all);const gap=Math.max(2/paper.scale,Math.max(rect.maxX-rect.minX,rect.maxY-rect.minY)*.02);rect={minX:rect.minX-gap,maxX:rect.maxX+gap,minY:rect.minY-gap,maxY:rect.maxY+gap};paper.frame={...paper.frame,template:'none',borderVisible:false,titleVisible:false};}
 const mmW=(rect.maxX-rect.minX)*paper.scale,mmH=(rect.maxY-rect.minY)*paper.scale,W=Math.max(1,Math.round(mmW*dpi/25.4)),H=Math.max(1,Math.round(mmH*dpi/25.4));
 if(W>16384||H>16384||W*H>64000000)throw Error('画像が大きすぎます。150dpiまたは小さい出力範囲を選んでください');
 let svg=printSVG({entities:es,references:all,layers:drawing.layers,paper},{color:true,name:documentName}).svg;
 svg=svg.replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,`width="${W}" height="${H}" viewBox="${rect.minX} ${-rect.maxY} ${rect.maxX-rect.minX} ${rect.maxY-rect.minY}"`).replace('background:white;','background:transparent;');
 return {svg,W,H,transparent};
}
function install49(){
 const help=$('help-dialog48'),articles=[...help.querySelectorAll('article')],search=$('help-search48'),nav=document.createElement('nav'),content=document.createElement('div'),layout=document.createElement('div'),aside=document.createElement('aside');layout.className='help-layout49';content.className='help-content49';aside.append(search,nav);layout.append(aside,content);help.append(layout);articles.forEach(a=>content.append(a));
 let current=0;const buttons=articles.map((a,i)=>{const b=document.createElement('button');b.type='button';b.textContent=a.querySelector('h3').textContent;b.onclick=()=>show(i);nav.append(b);return b;});
 function show(i){current=i;articles.forEach((a,j)=>a.hidden=i!==j);buttons.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'page':'false');});content.scrollTop=0;}
 search.oninput=()=>{const q=search.value.trim().toLowerCase();buttons.forEach((b,i)=>b.hidden=!articles[i].textContent.toLowerCase().includes(q));const first=buttons.findIndex(b=>!b.hidden);show(first);$('help-empty49').hidden=first!==-1;};
 const empty=document.createElement('p');empty.id='help-empty49';empty.hidden=true;empty.textContent='該当する項目はありません';content.append(empty);
 const art=document.createElement('article');art.innerHTML='<h3>PNG画像の保存</h3><ol><li>出力 → PNG保存を開きます。</li><li>用紙全体・図形全体・選択した図形を選びます。</li><li>白背景または透明背景、150dpiまたは300dpiを選択して保存します。</li></ol><p>用紙全体には表示設定に従って図枠・表題欄が入ります。グリッド・選択色・補助線は含みません。図形全体・選択範囲は現在の縮尺を使い、周囲に少し余白を加えます。</p>';content.append(art);articles.push(art);const pb=document.createElement('button');pb.textContent='PNG画像の保存';pb.onclick=()=>show(articles.length-1);nav.append(pb);buttons.push(pb);
 const figures=['<svg viewBox="0 0 420 100"><rect x="15" y="15" width="165" height="70" fill="#518abb20" stroke="#518abb"/><path d="M40 65h80V35" fill="none" stroke="#444" stroke-width="3"/><text x="22" y="96">左→右：完全に囲む</text><rect x="230" y="15" width="165" height="70" fill="#4c987820" stroke="#4c9878" stroke-dasharray="5 4"/><path d="M210 60h130V5" fill="none" stroke="#444" stroke-width="3"/><text x="232" y="96">右→左：一部に触れる</text></svg>'];figures.forEach((f,i)=>articles[i].insertAdjacentHTML('afterbegin',f));show(0);
 $('png-open49').onclick=()=>$('png-dialog49').showModal();$('png-close49').onclick=()=>$('png-dialog49').close();
 $('png-save49').onclick=async()=>{const b=$('png-save49'),msg=$('png-message49');b.disabled=true;try{const d=pngData49($('png-scope49').value,Number($('png-dpi49').value),$('png-bg49').value==='transparent');msg.textContent=`${d.W} × ${d.H} px を生成中…`;const url=URL.createObjectURL(new Blob([d.svg],{type:'image/svg+xml;charset=utf-8'}));try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('画像の生成に失敗しました'));img.src=url;});const c=document.createElement('canvas');c.width=d.W;c.height=d.H;const ctx=c.getContext('2d');if(!d.transparent){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}ctx.drawImage(img,0,0);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('PNGを生成できません');const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=(documentName||'無題')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);msg.textContent=`PNGを保存しました（${d.W} × ${d.H} px）`;}finally{URL.revokeObjectURL(url);}}catch(e){msg.textContent=e.message;}finally{b.disabled=false;}};
}
install49();

