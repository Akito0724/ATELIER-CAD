// ---------- UI size setting (desktop app zoom) ----------
(function installUiScale(){
 const sel=$('ui-scale-select');
 if(!window.atelierDesktop?.setZoom){sel.disabled=true;sel.title='ブラウザ版では Ctrl＋＋ / Ctrl＋− で拡大・縮小してください';sel.closest('label').title=sel.title;return;}
 let v='1.15';try{v=localStorage.getItem('atelier-ui-scale')||'1.15';}catch{}
 if(![...sel.options].some(o=>o.value===v))v='1';sel.value=v;
 sel.onchange=()=>{try{localStorage.setItem('atelier-ui-scale',sel.value);}catch{}window.applyUiScale(sel.value);status('UIの大きさを '+sel.selectedOptions[0].textContent+' にしました');};
})();
