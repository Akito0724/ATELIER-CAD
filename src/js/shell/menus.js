// ---------- Pop-over menus (ファイル / 書き出す / 設定 / tool flyouts / お気に入り) ----------
// A button with data-popmenu="<panel id>" opens that .popmenu panel below itself. Clicking a command in a panel
// closes it; labels marked data-keep-open (theme, UI size, check boxes) leave it open.
function closeMenus(except){
 for(const panel of document.querySelectorAll('.popmenu:not([hidden])'))if(panel!==except){panel.hidden=true;document.querySelector(`[data-popmenu="${panel.id}"]`)?.setAttribute('aria-expanded','false');}
}
function placeMenu(button,panel){
 const r=button.getBoundingClientRect();panel.style.top=Math.round(r.bottom+6)+'px';
 const width=panel.offsetWidth||280;let left=panel.dataset.align==='right'?r.right-width:r.left;
 panel.style.left=Math.round(Math.max(8,Math.min(innerWidth-width-8,left)))+'px';
}
(function installMenus(){
 for(const button of document.querySelectorAll('[data-popmenu]')){
  const panel=$(button.dataset.popmenu);
  button.addEventListener('click',e=>{e.stopPropagation();const open=panel.hidden;closeMenus(panel);panel.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open)placeMenu(button,panel);});
 }
 for(const panel of document.querySelectorAll('.popmenu')){
  panel.addEventListener('click',e=>{if(e.target.closest('[data-keep-open]'))return;if(e.target.closest('button,a'))setTimeout(closeMenus,0);});
 }
 document.addEventListener('click',e=>{if(!e.target.closest('.popmenu'))closeMenus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();},true);
})();
