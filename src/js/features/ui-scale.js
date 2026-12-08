(function installUiScale56(){
 const sel=$('ui-scale56');
 if(!window.atelierDesktop?.setZoom){sel.disabled=true;sel.title='ブラウザ版では Ctrl＋＋ / Ctrl＋− で拡大・縮小してください';sel.closest('label').title=sel.title;return;}
 let v='1.15';try{v=localStorage.getItem('atelier-ui-scale')||'1.15';}catch{}
 if(![...sel.options].some(o=>o.value===v))v='1';sel.value=v;
 sel.onchange=()=>{try{localStorage.setItem('atelier-ui-scale',sel.value);}catch{}window.applyUiScale56(sel.value);status('UIの大きさを '+sel.selectedOptions[0].textContent+' にしました');};
})();

var screenInk61={paper:{"#090e17":"#e9e6df","#17212e":"#ffffff","#17232f":"#ffffff","#1d2734":"#ece9e2","#354454":"#d6d1c8","#506577":"#bdb6ab","#5e7288":"#8a8f98","#66e0c4":"#c2410c","#66e0c418":"#c2410c1c","#6ce0c6":"#c2410c","#79968f":"#7c8a86","#7ca9b8":"#4a7a8c","#816b42":"#a16207","#8c9cac":"#9aa0a8","#93a5b8":"#6b7078","#ad6e76":"#b4646e","#b6c9d8":"#4b5058","#c2cbd5":"#565b63","#e0e7ef":"#2a2d33","#ff7d89":"#b42318","#ffaaaa":"#c24a4a","#ffc873":"#d97706","#ffc87315":"#d9770618","#ffd997":"#92400e","#d6e3ee":"#22252a","#eac48d":"#1d4ed8","#8997aa":"#8a8f98","#d68888":"#c0626c"},
dark:{"#090e17":"#0a0e12","#17212e":"#11171e","#17232f":"#11171e","#1d2734":"#1a222c","#354454":"#2a3441","#506577":"#3a4656","#66e0c4":"#4ea8ff","#66e0c418":"#4ea8ff22","#6ce0c6":"#4ea8ff","#e0e7ef":"#e6edf3","#d6e3ee":"#dce4ec","#ff7d89":"#ff8a80"}};
uiColor=(color)=>{const m=screenInk61[activeTheme]||{};const k=color&&String(color).toLowerCase();return k&&m[k]||color;};

