// ---------- Inspector: プロパティ / レイヤー / ブロック / 部品表 as tabs on the right ----------
// Exactly one pane is visible. Code that used to open a floating pane calls showPane(key) instead.
function showPane(key){
 for(const pane of document.querySelectorAll('#app-inspector .insp-pane'))pane.hidden=pane.dataset.pane!==key;
 for(const tab of document.querySelectorAll('#app-inspector [role=tab]'))tab.setAttribute('aria-selected',String(tab.dataset.pane===key));
}
(function installInspector(){
 for(const tab of document.querySelectorAll('#app-inspector [role=tab]'))tab.onclick=()=>{
  if(tab.dataset.pane==='layers')showLayers(true);else if(tab.dataset.pane==='blocks')showBlocks();else if(tab.dataset.pane==='bom')$('bom-open').click();else showPane(tab.dataset.pane);
 };
})();
