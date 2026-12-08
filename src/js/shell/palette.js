// ---------- Command palette (Ctrl+K, 機能・コマンドを検索, すべての機能) ----------
// Lists every tool-bar button and menu command; typing filters (hiragana matches katakana).
(function installPalette(){
 const pal=$('palette60'),input=$('palette-input60'),box=$('palette-list60');
 const kata=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).replace(/\s+/g,'');
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 function entries(){
  const seen=new Set(),out=[];
  const add=(b,label,where)=>{if(!b||seen.has(b))return;seen.add(b);label=(label||b.getAttribute('aria-label')||b.textContent||'').trim();if(!label)return;out.push({b,label,where,key:b.dataset.tipCommand||'',hay:kata(label+' '+(b.title||'')+' '+(b.getAttribute('aria-label')||'')+' '+(b.dataset.tipDetail||''))});};
  for(const g of document.querySelectorAll('#toolbar60 .tb60-group'))for(const b of g.querySelectorAll('.tb60-btn'))add(b,b.querySelector('.tb60-label')?.textContent,g.getAttribute('aria-label'));
  for(const p of document.querySelectorAll('.menu60[data-group]'))for(const b of p.querySelectorAll('.row60'))add(b,b.querySelector('.row60-label')?.textContent,p.dataset.group);
  for(const [id,where] of [['file-menu-panel60','ファイル'],['export-menu-panel60','書き出す'],['settings-menu-panel60','設定']])for(const b of $(id).querySelectorAll('button.row60'))add(b,b.querySelector('.row60-label')?.textContent,where);
  for(const b of document.querySelectorAll('#favorite-buttons button'))add(b,null,'お気に入り');
  return out;
 }
 let list=[],sel=0;
 function render(){
  const qv=kata(input.value),all=entries();
  list=qv?all.map(e=>({e,s:e.hay.indexOf(qv)})).filter(x=>x.s>=0).sort((a,b)=>(kata(a.e.label).startsWith(qv)?0:1)-(kata(b.e.label).startsWith(qv)?0:1)||a.s-b.s).map(x=>x.e).slice(0,40):all.slice(0,40);
  sel=Math.min(sel,Math.max(0,list.length-1));box.replaceChildren();
  list.forEach((e,i)=>{const r=el('div','pal60-row'+(i===sel?' sel':''));r.setAttribute('role','option');r.setAttribute('aria-selected',String(i===sel));
   const holder=el('span','pal60-icon'),svg=e.b.querySelector('svg')?.cloneNode(true);if(svg){svg.setAttribute('width','16');svg.setAttribute('height','16');holder.append(svg);}
   r.append(holder,el('span','pal60-label',e.label),el('span','pal60-where',e.where),el('span','pal60-key',e.key));
   r.onmousemove=()=>{if(sel!==i){sel=i;mark();}};r.onclick=()=>run(i);box.append(r);});
  if(!list.length)box.append(el('div','pal60-empty','見つかりません。別の言葉で試してください（ひらがなでも探せます）。'));
 }
 const mark=()=>[...box.children].forEach((r,i)=>{r.classList.toggle('sel',i===sel);r.setAttribute('aria-selected',String(i===sel));});
 function run(i){const e=list[i];if(!e)return;close();setTimeout(()=>e.b.click(),0);}
 function open(){closeMenus();pal.hidden=false;input.value='';sel=0;render();input.focus();}
 function close(){pal.hidden=true;}
 input.addEventListener('input',()=>{sel=0;render();});
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){sel=e.key==='ArrowDown'?Math.min(list.length-1,sel+1):Math.max(0,sel-1);mark();box.children[sel]?.scrollIntoView({block:'nearest'});e.preventDefault();}
  else if(e.key==='Enter'){run(sel);e.preventDefault();}else if(e.key==='Escape'){close();e.preventDefault();}
  e.stopPropagation();});
 pal.addEventListener('mousedown',e=>{if(e.target===pal)close();});
 $('search60').onclick=open;$('all60').onclick=open;
 // Registered on window in the capture phase so it runs before the drawing shortcuts.
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!pal.hidden){close();e.preventDefault();e.stopImmediatePropagation();return;}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();pal.hidden?open():close();}
 },true);
 window.openPalette60=open;
})();
