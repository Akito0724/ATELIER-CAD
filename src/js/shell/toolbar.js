// ---------- Tool bar and context bar ----------
// The context bar shows the active tool's icon and name next to the operation guide. setTool() calls this.
var contextChipSource=null;
function syncContextChip(){
 const chip=document.querySelector('#context60 .ctx60-tool');if(!chip)return;
 const src=document.querySelector('#toolbar60 .tb60-btn[aria-pressed=true], .menu60 .row60[aria-pressed=true]')||document.querySelector('#toolbar60 [data-tool="select"]');
 const icon=chip.querySelector('.ctx60-icon');
 if(src!==contextChipSource){contextChipSource=src;const svg=src.querySelector('svg')?.cloneNode(true);icon.replaceChildren();if(svg){svg.setAttribute('width','18');svg.setAttribute('height','18');icon.append(svg);}}
 chip.querySelector('.ctx60-name').textContent=$('tool-label')?.textContent||src.dataset.tipName||'';
}
syncContextChip();
