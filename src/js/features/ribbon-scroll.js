// Ribbon groups that do not fit used to scroll out of sight behind an almost invisible scrollbar.
// Show ‹ › buttons only while content overflows, and let the mouse wheel scroll the ribbon sideways.
(function installRibbonScroll56(){
 const rows=[...document.querySelectorAll('.ribbon .ribbon-tools')],refreshers=[];
 for(const el of rows){
  const mk=dir=>{const b=document.createElement('button');b.type='button';b.className='ribbon-scroll56 '+dir;b.textContent=dir==='prev'?'‹':'›';b.title=dir==='prev'?'前のボタンを表示':'続きのボタンを表示（リボン上のホイールでも移動できます）';b.setAttribute('aria-label',b.title);b.hidden=true;b.onclick=()=>el.scrollBy({left:(dir==='prev'?-1:1)*Math.max(120,el.clientWidth*.7),behavior:'smooth'});return b;};
  const prev=mk('prev'),next=mk('next');el.prepend(prev);el.append(next);
  const refresh=()=>{if(el.hidden||!el.clientWidth)return;const over=el.scrollWidth>el.clientWidth+2;prev.hidden=!over||el.scrollLeft<=1;next.hidden=!over||el.scrollLeft+el.clientWidth>=el.scrollWidth-1;};
  el.addEventListener('scroll',refresh,{passive:true});
  el.addEventListener('wheel',e=>{if(e.ctrlKey||el.scrollWidth<=el.clientWidth+2)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;el.scrollLeft+=d;e.preventDefault();},{passive:false});
  new ResizeObserver(refresh).observe(el);refreshers.push(refresh);
 }
 window.refreshRibbonScroll56=()=>refreshers.forEach(f=>f());
 window.addEventListener('resize',window.refreshRibbonScroll56);
 document.querySelector('.ribbon [role=tablist]')?.addEventListener('click',()=>requestAnimationFrame(window.refreshRibbonScroll56));
 window.refreshRibbonScroll56();
})();
