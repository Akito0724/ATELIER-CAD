// ---------- Tool bar and context bar ----------
// The context bar shows the active tool's icon and name next to the operation guide. setTool() calls this.
var contextChipSource=null;
function syncContextChip(){
 const chip=document.querySelector('#app-contextbar .ctx-tool');if(!chip)return;
 const src=document.querySelector('#app-toolbar .tb-btn[aria-pressed=true], .popmenu .mrow[aria-pressed=true]')||document.querySelector('#app-toolbar [data-tool="select"]');
 const icon=chip.querySelector('.ctx-icon');
 if(src!==contextChipSource){contextChipSource=src;const svg=src.querySelector('svg')?.cloneNode(true);icon.replaceChildren();if(svg){svg.setAttribute('width','18');svg.setAttribute('height','18');icon.append(svg);}}
 chip.querySelector('.ctx-name').textContent=$('tool-label')?.textContent||src.dataset.tipName||'';
}
syncContextChip();
