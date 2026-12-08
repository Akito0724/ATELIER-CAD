// ---------- PNG export ----------
function pngData(scope,dpi,transparent){
 const all=drawing.entities;let es=all.filter(e=>layerFor(e,drawing.layers).visible&&e.type!=='construction'&&(scope!=='selected'||selected.has(e.id)));
 if(scope!=='paper'&&!es.length)throw Error(scope==='selected'?'出力する図形を選択してください':'出力する図形がありません');
 const paper=structuredClone(drawing.paper);let rect=paperRect(paper);
 if(scope!=='paper'){rect=bounds(es,all);const gap=Math.max(2/paper.scale,Math.max(rect.maxX-rect.minX,rect.maxY-rect.minY)*.02);rect={minX:rect.minX-gap,maxX:rect.maxX+gap,minY:rect.minY-gap,maxY:rect.maxY+gap};paper.frame={...paper.frame,template:'none',borderVisible:false,titleVisible:false};}
 const mmW=(rect.maxX-rect.minX)*paper.scale,mmH=(rect.maxY-rect.minY)*paper.scale,W=Math.max(1,Math.round(mmW*dpi/25.4)),H=Math.max(1,Math.round(mmH*dpi/25.4));
 if(W>16384||H>16384||W*H>64000000)throw Error('画像が大きすぎます。150dpiまたは小さい出力範囲を選んでください');
 let svg=printSVG({entities:es,references:all,layers:drawing.layers,paper},{color:true,name:documentName}).svg;
 svg=svg.replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,`width="${W}" height="${H}" viewBox="${rect.minX} ${-rect.maxY} ${rect.maxX-rect.minX} ${rect.maxY-rect.minY}"`).replace('background:white;','background:transparent;');
 return {svg,W,H,transparent};
}
function installPngExport(){
 $('png-open').onclick=()=>$('png-dialog').showModal();$('png-close').onclick=()=>$('png-dialog').close();
 $('png-save').onclick=async()=>{const b=$('png-save'),msg=$('png-message');b.disabled=true;try{const d=pngData($('png-scope').value,Number($('png-dpi').value),$('png-bg').value==='transparent');msg.textContent=`${d.W} × ${d.H} px を生成中…`;const url=URL.createObjectURL(new Blob([d.svg],{type:'image/svg+xml;charset=utf-8'}));try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('画像の生成に失敗しました'));img.src=url;});const c=document.createElement('canvas');c.width=d.W;c.height=d.H;const ctx=c.getContext('2d');if(!d.transparent){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}ctx.drawImage(img,0,0);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('PNGを生成できません');const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=(documentName||'無題')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);msg.textContent=`PNGを保存しました（${d.W} × ${d.H} px）`;}finally{URL.revokeObjectURL(url);}}catch(e){msg.textContent=e.message;}finally{b.disabled=false;}};
}
installPngExport();

