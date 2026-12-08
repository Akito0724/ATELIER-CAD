// ---------- PNG export and the help navigation ----------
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
 const help=$('help-dialog'),articles=[...help.querySelectorAll('article')],search=$('help-search'),nav=document.createElement('nav'),content=document.createElement('div'),layout=document.createElement('div'),aside=document.createElement('aside');layout.className='help-layout';content.className='help-content';aside.append(search,nav);layout.append(aside,content);help.append(layout);articles.forEach(a=>content.append(a));
 let current=0;const buttons=articles.map((a,i)=>{const b=document.createElement('button');b.type='button';b.textContent=a.querySelector('h3').textContent;b.onclick=()=>show(i);nav.append(b);return b;});
 function show(i){current=i;articles.forEach((a,j)=>a.hidden=i!==j);buttons.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'page':'false');});content.scrollTop=0;}
 search.oninput=()=>{const q=search.value.trim().toLowerCase();buttons.forEach((b,i)=>b.hidden=!articles[i].textContent.toLowerCase().includes(q));const first=buttons.findIndex(b=>!b.hidden);show(first);$('help-empty').hidden=first!==-1;};
 const empty=document.createElement('p');empty.id='help-empty';empty.hidden=true;empty.textContent='該当する項目はありません';content.append(empty);
 const art=document.createElement('article');art.innerHTML='<h3>PNG画像の保存</h3><ol><li>出力 → PNG保存を開きます。</li><li>用紙全体・図形全体・選択した図形を選びます。</li><li>白背景または透明背景、150dpiまたは300dpiを選択して保存します。</li></ol><p>用紙全体には表示設定に従って図枠・表題欄が入ります。グリッド・選択色・補助線は含みません。図形全体・選択範囲は現在の縮尺を使い、周囲に少し余白を加えます。</p>';content.append(art);articles.push(art);const pb=document.createElement('button');pb.textContent='PNG画像の保存';pb.onclick=()=>show(articles.length-1);nav.append(pb);buttons.push(pb);
 const figures=['<svg viewBox="0 0 420 100"><rect x="15" y="15" width="165" height="70" fill="#518abb20" stroke="#518abb"/><path d="M40 65h80V35" fill="none" stroke="#444" stroke-width="3"/><text x="22" y="96">左→右：完全に囲む</text><rect x="230" y="15" width="165" height="70" fill="#4c987820" stroke="#4c9878" stroke-dasharray="5 4"/><path d="M210 60h130V5" fill="none" stroke="#444" stroke-width="3"/><text x="232" y="96">右→左：一部に触れる</text></svg>'];figures.forEach((f,i)=>articles[i].insertAdjacentHTML('afterbegin',f));show(0);
 $('png-open').onclick=()=>$('png-dialog').showModal();$('png-close').onclick=()=>$('png-dialog').close();
 $('png-save').onclick=async()=>{const b=$('png-save'),msg=$('png-message');b.disabled=true;try{const d=pngData($('png-scope').value,Number($('png-dpi').value),$('png-bg').value==='transparent');msg.textContent=`${d.W} × ${d.H} px を生成中…`;const url=URL.createObjectURL(new Blob([d.svg],{type:'image/svg+xml;charset=utf-8'}));try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('画像の生成に失敗しました'));img.src=url;});const c=document.createElement('canvas');c.width=d.W;c.height=d.H;const ctx=c.getContext('2d');if(!d.transparent){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}ctx.drawImage(img,0,0);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('PNGを生成できません');const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=(documentName||'無題')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);msg.textContent=`PNGを保存しました（${d.W} × ${d.H} px）`;}finally{URL.revokeObjectURL(url);}}catch(e){msg.textContent=e.message;}finally{b.disabled=false;}};
}
installPngExport();

