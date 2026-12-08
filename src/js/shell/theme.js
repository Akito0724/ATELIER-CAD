// ---------- Theme: ライト (default) / ダーク / OSの設定に合わせる ----------
// The preference is stored separately from the effective theme (atelier-cad-theme), which the head script
// reads before first paint. A pre-0.61 "dark" setting carries over.
(function installThemePreference(){
 const select=$('theme-select'),mq=matchMedia('(prefers-color-scheme: dark)');
 let pref='paper';try{pref=localStorage.getItem('atelier-cad-theme-pref60')||(localStorage.getItem('atelier-cad-theme')==='dark'?'dark':'paper');}catch{}
 const effective=()=>pref==='system'?(mq.matches?'dark':'paper'):pref;
 const apply=()=>{applyTheme(effective());select.value=pref;};
 select.onchange=()=>{pref=select.value;try{localStorage.setItem('atelier-cad-theme-pref60',pref);}catch{}apply();};
 mq.addEventListener?.('change',()=>{if(pref==='system')apply();});
 apply();
 // Form-state restoration on reload can put an old option back: re-assert once loaded.
 addEventListener('load',()=>{select.value=pref;});
})();
