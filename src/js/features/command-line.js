// ---------- Command line (L → Enter style commands) and its auto-hide behaviour ----------
  function commandDefinitions(){return [
    ['L','線分','line'],['PL','ポリライン','polyline'],['C','円','circle'],['A','円弧','arc'],['REC','長方形','rect'],['EL','楕円','ellipse'],['POL','ポリゴン','polygon'],['SPL','スプライン','spline'],['H','ハッチング','hatch'],['M','移動','move'],['CO','コピー','copy'],['CP','コピー','copy'],['O','オフセット','offset'],['TR','トリム','trim'],['EX','延長','extend'],['MI','ミラー','mirror'],['RO','回転','rotate'],['SC','拡大縮小','scale'],['S','ストレッチ','stretch'],['F','フィレット','fillet'],['CHA','面取り','chamfer'],['B','ブロック作成',null,'block-create'],['I','ブロック一覧・挿入',null,'block-library'],['X','ブロック解除',null,'block-explode'],['D','スマート寸法','dimension'],['DIM','スマート寸法','dimension'],['T','文字','text'],['LE','引出線注記','leader'],['BAL','バルーン',null,'balloon-open'],['BOM','部品表',null,'bom-open'],['ZE','全体表示',null,'fit'],['E','削除',null,'delete'],['V','選択','select']
  ];}
  function installCommands(){if(!document.createElement)return;const box=$('command-bar'),input=$('command-input'),suggest=$('command-suggestions'),history=$('command-history'),toggle=$('command-expand'),grip=$('command-grip'),defs=commandDefinitions();let last=null,entries=[],choice=-1,matches=[],position=null,drag=null;
    const log=t=>{if(!t||entries.at(-1)===t)return;entries.push(t);entries=entries.slice(-80);history.textContent=entries.join('\n');history.scrollTop=history.scrollHeight;};
    const oldStatus=status;status=t=>{log(t);return oldStatus(t);};
    new MutationObserver(()=>log($('operation-guide').textContent)).observe($('operation-guide'),{childList:true,characterData:true,subtree:true});
    function candidates(){const q=input.value.trim().toUpperCase();matches=q?defs.filter(d=>d[0].startsWith(q)):[];choice=-1;suggest.replaceChildren();suggest.hidden=!matches.length;for(const [i,d] of matches.entries()){const b=document.createElement('button');b.type='button';b.textContent=d[0]+'　'+d[1];b.onmousedown=e=>e.preventDefault();b.onclick=()=>execute(d[0]);suggest.append(b);} }
    function execute(raw){const key=raw.trim().toUpperCase();const d=key?defs.find(d=>d[0]===key):last;if(!d){if(key){status('未登録のコマンド：'+key);toggleHistory(true);input.select();}else if(lastCommand){setTool(lastCommand);canvas.focus();}return;}log('> '+d[0]+'　'+d[1]);input.value='';suggest.hidden=true;canvas.focus();try{if(d[2])setTool(d[2]);else{const b=$(d[3]);if(!b||b.disabled)throw Error('先に対象を選択してください：'+d[1]);b.click();}last=d;}catch(e){status(e.message);toggleHistory(true);} }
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

(function installCommandAutoHide(){
 // The command line is for keyboard users: hidden until a letter is typed (or always shown if the setting is on).
 const box=$('command-bar'),input=$('command-input'),always=$('command-always');
 let on=false;try{on=localStorage.getItem('atelier-command-always')==='1';}catch{}always.checked=on;
 const apply=()=>{box.classList.toggle('cmd-auto',!always.checked);};
 always.onchange=()=>{try{localStorage.setItem('atelier-command-always',always.checked?'1':'0');}catch{}apply();};
 input.addEventListener('focus',()=>box.classList.add('cmd-open'));
 input.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==input&&!box.contains(document.activeElement)&&$('command-history').hidden)box.classList.remove('cmd-open');},150));
 $('command-expand').addEventListener('click',()=>box.classList.add('cmd-open'));
 apply();
})();
