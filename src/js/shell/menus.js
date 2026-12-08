// ---------- Pop-over menus (ファイル / 書き出す / 設定 / tool flyouts / お気に入り) ----------
// A button with data-menu60="<panel id>" opens that .menu60 panel below itself. Clicking a command in a panel
// closes it; labels marked data-keep-open (theme, UI size, check boxes) leave it open.
function closeMenus(except){
 for(const panel of document.querySelectorAll('.menu60:not([hidden])'))if(panel!==except){panel.hidden=true;document.querySelector(`[data-menu60="${panel.id}"]`)?.setAttribute('aria-expanded','false');}
}
function placeMenu(button,panel){
 const r=button.getBoundingClientRect();panel.style.top=Math.round(r.bottom+6)+'px';
 const width=panel.offsetWidth||280;let left=panel.dataset.align==='right'?r.right-width:r.left;
 panel.style.left=Math.round(Math.max(8,Math.min(innerWidth-width-8,left)))+'px';
}
(function installMenus(){
 for(const button of document.querySelectorAll('[data-menu60]')){
  const panel=$(button.dataset.menu60);
  button.addEventListener('click',e=>{e.stopPropagation();const open=panel.hidden;closeMenus(panel);panel.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open)placeMenu(button,panel);});
 }
 for(const panel of document.querySelectorAll('.menu60')){
  panel.addEventListener('click',e=>{if(e.target.closest('[data-keep-open]'))return;if(e.target.closest('button,a'))setTimeout(closeMenus,0);});
 }
 document.addEventListener('click',e=>{if(!e.target.closest('.menu60'))closeMenus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();},true);
 // Diagnostics rows exist only in the desktop app; the app un-hides them there.
 for(const b of [$('diag-logs58'),$('diag-compat58')]){const sync=()=>{b.style.display=b.hasAttribute('hidden')?'none':'';};new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['hidden']});sync();}
})();
