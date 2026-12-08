var match48=null,grid48=true;
try{grid48=localStorage.getItem('atelier-grid-visible')!=='false';}catch{}
function install48(){
 $('match48').onclick=()=>{setTool('select');match48={source:null};$('match48').classList.add('active');status('線属性コピー：コピー元をクリック');};
 canvas.addEventListener('pointerdown',e=>{if(!match48||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const id=pick(world(pos(e)),e=>isGeometry(e)&&!e.block),obj=drawing.entities.find(e=>e.id===id);if(!obj)return;if(!match48.source){const l=layerFor(obj,drawing.layers);match48.source={color:l.color,lineType:l.lineType,width:l.width};status('コピー先をクリック。続けて適用できます。Escで終了');}else{if(layerFor(obj,drawing.layers).locked){status('ロック中の図形には適用できません');return;}commit(drawing.entities.map(e=>e.id===id?{...e,appearance:{...e.appearance,...match48.source}}:e),'線属性をコピーしました');}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&match48){match48=null;$('match48').classList.remove('active');e.preventDefault();e.stopImmediatePropagation();status('線属性コピーを終了しました');}},true);
 document.getElementById('toolbar60').addEventListener('click',e=>{if(match48&&e.target.closest('button')?.id!=='match48'){match48=null;$('match48').classList.remove('active');}});
 const g=$('grid48'),refresh=()=>{g.classList.toggle('active',grid48);g.setAttribute('aria-pressed',String(grid48));draw();};g.onclick=()=>{grid48=!grid48;try{localStorage.setItem('atelier-grid-visible',String(grid48));}catch{}refresh();};refresh();
 $('help48').onclick=()=>$('help-dialog48').showModal();$('help-close48').onclick=()=>$('help-dialog48').close();$('help-search48').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('#help-dialog48 article').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(q));};
}
install48();
