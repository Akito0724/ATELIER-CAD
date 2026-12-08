// SVG export for laser cutters / cutting plotters: real-size mm units, optional hairline and annotation filter.
function svgData56({scope='all',size='model',color='layer',hairline=false,annotations=true}={}){
 const all=drawing.entities,ANN=['dimension','leader','text','hatch','fill','centermark'];
 let es=all.filter(e=>layerFor(e,drawing.layers).visible&&e.type!=='construction'&&(scope!=='selected'||selected.has(e.id))&&(annotations||!ANN.includes(e.type)));
 if(scope!=='paper'&&!es.length)throw Error(scope==='selected'?'出力する図形を選択してください':'出力する図形がありません');
 const paper=structuredClone(drawing.paper),s=paper.scale||1;let rect=paperRect(paper);
 if(scope!=='paper'){const b=bounds(es,all);if(!b)throw Error('出力する図形がありません');const gap=Math.max(1,Math.max(b.maxX-b.minX,b.maxY-b.minY)*.01);rect={minX:b.minX-gap,maxX:b.maxX+gap,minY:b.minY-gap,maxY:b.maxY+gap};paper.frame={...paper.frame,template:'none',borderVisible:false,titleVisible:false};}
 const k=size==='model'?1:s,w=(rect.maxX-rect.minX)*k,h=(rect.maxY-rect.minY)*k;
 if(!(w>0&&h>0))throw Error('出力範囲の大きさが0です');
 let svg=printSVG({entities:es,references:all,layers:drawing.layers,paper},{color:color==='layer',name:documentName}).svg;
 svg=svg.replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,`width="${n(w)}mm" height="${n(h)}mm" viewBox="${n(rect.minX)} ${n(-rect.maxY)} ${n(rect.maxX-rect.minX)} ${n(rect.maxY-rect.minY)}"`).replace(' style="background:white;overflow:hidden"','');
 // printSVG sizes strokes for the paper scale; restate them in output mm.
 svg=svg.replace(/stroke-width="([\d.e+-]+)"/g,(m,v)=>`stroke-width="${n(hairline?0.01/k:Number(v)*s/k)}"`);
 const name=xml(documentName||'無題');
 return {svg:`<?xml version="1.0" encoding="UTF-8"?>\n`+svg.replace('<svg ',`<svg version="1.1" `).replace(/>/,`><title>${name}</title>`),w,h,count:es.length};
}
function install56(){
 const dlg=$('svg-dialog56'),msg=$('svg-message56');
 $('svg-open56').onclick=()=>{msg.textContent='';$('svg-scope56').value=selected.size?'selected':'all';dlg.showModal();};
 $('svg-close56').onclick=()=>dlg.close();
 $('svg-save56').onclick=()=>{try{const d=svgData56({scope:$('svg-scope56').value,size:$('svg-size56').value,color:$('svg-color56').value,hairline:$('svg-hairline56').checked,annotations:$('svg-annot56').checked});
  const u=URL.createObjectURL(new Blob([d.svg],{type:'image/svg+xml;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=(documentName||'無題')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  msg.textContent=`SVGを保存しました（${d.count}図形・${fmt(d.w)} × ${fmt(d.h)} mm）`;}catch(e){msg.textContent=e.message;}};
}
install56();

