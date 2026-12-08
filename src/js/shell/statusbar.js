// ---------- Status bar: snap chips ----------
// Each chip mirrors one check box of the snap settings (data-snap="<checkbox id>").
(function installSnapChips(){
 const chips=[...document.querySelectorAll('.snap60-chip[data-snap]')].map(c=>[c,$(c.dataset.snap)]);
 const sync=()=>{for(const [c,cb] of chips)c.setAttribute('aria-pressed',String(cb.checked));};
 for(const [c,cb] of chips){c.onclick=()=>{cb.click();sync();};cb.addEventListener('change',sync);}
 // Shortcuts (F-keys, Shift for ortho) and loaded settings set .checked without a change event: re-sync after them.
 window.addEventListener('keyup',sync,true);window.addEventListener('pointerup',sync,true);
 $('snap-more60').onclick=()=>$('toggle-aids').click();
 sync();
 // The snap details open as a pop-over above the status bar, so start closed.
 const aids=$('aid-settings');if(!aids.hidden)(aids.querySelector('.pane-close')||$('close-aids')).click();
})();
