// ---------- Match properties (線属性コピー), grid toggle and the help dialog ----------
var matchProps=null,gridToggle=true;
try{gridToggle=localStorage.getItem('atelier-grid-visible')!=='false';}catch{}
function installMatchGridHelp(){
 $('match-props').onclick=()=>{setTool('select');matchProps={source:null};$('match-props').classList.add('active');status('線属性コピー：コピー元をクリック');};
 canvas.addEventListener('pointerdown',e=>{if(!matchProps||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const id=pick(world(pos(e)),e=>isGeometry(e)&&!e.block),obj=drawing.entities.find(e=>e.id===id);if(!obj)return;if(!matchProps.source){const l=layerFor(obj,drawing.layers);matchProps.source={color:l.color,lineType:l.lineType,width:l.width};status('コピー先をクリック。続けて適用できます。Escで終了');}else{if(layerFor(obj,drawing.layers).locked){status('ロック中の図形には適用できません');return;}commit(drawing.entities.map(e=>e.id===id?{...e,appearance:{...e.appearance,...matchProps.source}}:e),'線属性をコピーしました');}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&matchProps){matchProps=null;$('match-props').classList.remove('active');e.preventDefault();e.stopImmediatePropagation();status('線属性コピーを終了しました');}},true);
 document.getElementById('app-toolbar').addEventListener('click',e=>{if(matchProps&&e.target.closest('button')?.id!=='match-props'){matchProps=null;$('match-props').classList.remove('active');}});
 const g=$('grid-toggle'),refresh=()=>{g.classList.toggle('active',gridToggle);g.setAttribute('aria-pressed',String(gridToggle));draw();};g.onclick=()=>{gridToggle=!gridToggle;try{localStorage.setItem('atelier-grid-visible',String(gridToggle));}catch{}refresh();};refresh();
 $('help-open').onclick=()=>$('help-dialog').showModal();$('help-close').onclick=()=>$('help-dialog').close();$('help-search').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('#help-dialog article').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(q));};
}
installMatchGridHelp();
