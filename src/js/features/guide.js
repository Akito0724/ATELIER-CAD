// ---------- First-run guide (はじめてガイド): line → dimension → print ----------
(function installGuide(){
 const box=$('guide-card'),KEY='atelier-guide-v1';
 const STEPS=[
  {title:'線を引いてみる',text:'「線分」ボタン（またはキーボードの L → Enter）を押し、図面上で始点と終点をクリックします。2点目の前に数字キーで「100」と打つと、長さ100mmの線になります。',target:()=>document.querySelector('#app-toolbar [data-tool="line"]'),done:c=>c.line>0},
  {title:'寸法を入れる',text:'「スマート寸法」ボタン（または D → Enter）を押し、さっきの線をクリックしてから、寸法を置きたい位置をクリックします。',target:()=>document.querySelector('#app-toolbar [data-tool="dimension"]'),done:c=>c.dimension>0},
  {title:'印刷してみる',text:'右上の「書き出す」から「印刷・PDF」を押します。縮尺1:1・印刷倍率100%で印刷すると、図面の100mmが紙の上でも100mmになります。型紙や穴あけテンプレートに使えます。',target:()=>$('export-button')||$('menu-print'),done:c=>c.printed}];
 let step=-1,base=null,printed=false,pulsed=null;
 const counts=()=>({line:drawing.entities.filter(e=>e.type==='line').length,dimension:drawing.entities.filter(e=>e.type==='dimension').length,printed});
 const unpulse=()=>{pulsed?.classList.remove('guide-pulse');pulsed=null;};
 function render(){
  unpulse();
  if(step>=STEPS.length){$('guide-step').textContent='完了';$('guide-title').textContent='おつかれさまでした！';$('guide-text').textContent='基本の流れはこれで全部です。サンプル図面を開くと、穴あけテンプレートや棚板の図面の描き方を確認できます。困ったときは右上の歯車から「ヘルプ」へ。';$('guide-next').hidden=false;$('guide-next').textContent='ガイドを終える';return;}
  const s=STEPS[step];$('guide-step').textContent=`はじめてガイド　${step+1} / ${STEPS.length}`;$('guide-title').textContent=s.title;$('guide-text').textContent=s.text;$('guide-next').hidden=true;
  const t=s.target();if(t){pulsed=t;t.classList.add('guide-pulse');}
 }
 function go(i){step=i;base=counts();render();}
 function check(){if(box.hidden||step<0||step>=STEPS.length)return;const c=counts(),s=STEPS[step];const d={line:c.line-base.line,dimension:c.dimension-base.dimension,printed:c.printed};if(s.done(d))go(step+1);}
 function start(){printed=false;box.hidden=false;go(0);}
 function finish(){box.hidden=true;unpulse();try{localStorage.setItem(KEY,'done');}catch{}}
 $('menu-print').addEventListener('click',()=>{printed=true;setTimeout(check,0);},true);
 new MutationObserver(check).observe($('count'),{childList:true,characterData:true,subtree:true});
 $('guide-skip').onclick=finish;$('guide-next').onclick=finish;$('guide-sample').onclick=()=>window.openSamples();
 $('guide-open').onclick=start;window.startGuide=start;
 let seen=false;try{seen=!!localStorage.getItem(KEY);}catch{}
 if(!seen)setTimeout(start,600);
})();

