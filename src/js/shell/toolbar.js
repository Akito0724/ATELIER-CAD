// ---------- Tool bar and context bar ----------
// The context bar shows the active tool's icon and name next to the operation guide.
(function installContextChip(){
 const chip=document.querySelector('#context60 .ctx60-tool'),icon=chip.querySelector('.ctx60-icon'),name=chip.querySelector('.ctx60-name');
 let last=null;
 function sync(){
  const src=document.querySelector('#toolbar60 .tb60-btn[aria-pressed=true], .menu60 .row60[aria-pressed=true]')||document.querySelector('[data-tool="select"]');
  if(src!==last){last=src;const svg=src.querySelector('svg')?.cloneNode(true);icon.replaceChildren();if(svg){svg.setAttribute('width','18');svg.setAttribute('height','18');icon.append(svg);}}
  name.textContent=$('tool-label')?.textContent||src.dataset.tipName||'';
 }
 // setTool() updates aria-pressed on the tool buttons; follow it.
 new MutationObserver(sync).observe($('toolbar60'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 for(const panel of document.querySelectorAll('.menu60[data-group]'))new MutationObserver(sync).observe(panel,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 sync();
})();
