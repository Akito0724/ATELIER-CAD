
  function installRibbon44(){if(!document.createElement)return;
    const root=document.documentElement,check=$('show-labels44'),tip=$('tool-tip44');let timer=null,current=null;
    try{check.checked=localStorage.getItem('atelier-tool-labels-v1')!=='false';}catch{}
    function labels(){root.classList.toggle('tool-labels44',check.checked);try{localStorage.setItem('atelier-tool-labels-v1',String(check.checked));}catch{} }
    check.onchange=labels;labels();
    const defs=commandDefinitions43();
    for(const b of document.querySelectorAll('.ribbon .tool-tile')){const name=b.getAttribute('aria-label')||b.querySelector('.tool-name')?.textContent||b.textContent;const cmd=defs.find(d=>d[2]?d[2]===b.dataset.tool:d[3]===b.id);b.dataset.tipName=name;b.dataset.tipCommand=cmd?.[0]||'';b.dataset.tipDetail=b.title||name;b.removeAttribute('title');}
    function hide(){clearTimeout(timer);current=null;tip.hidden=true;}
    function show(b){if(!b?.isConnected)return;const name=b.dataset.tipName||b.getAttribute('aria-label')||b.textContent;tip.replaceChildren();const title=document.createElement('strong');title.textContent=name+(b.dataset.tipCommand?'（'+b.dataset.tipCommand+' → Enter）':'');tip.append(title);const detail=b.dataset.tipDetail;if(detail&&detail!==name){const line=document.createElement('span');line.textContent=detail;tip.append(line);}tip.hidden=false;const r=b.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.left=Math.max(6,Math.min(innerWidth-t.width-6,r.left+r.width/2-t.width/2))+'px';tip.style.top=(r.bottom+t.height+8<innerHeight?r.bottom+7:Math.max(6,r.top-t.height-7))+'px';}
    document.addEventListener('pointerover',e=>{const b=e.target.closest('.ribbon .tool-tile');if(!b||b===current)return;hide();current=b;timer=setTimeout(()=>show(b),400);});
    document.addEventListener('pointerout',e=>{if(current&&!current.contains(e.relatedTarget))hide();});
    document.addEventListener('focusin',e=>{const b=e.target.closest('.ribbon .tool-tile');if(b){hide();current=b;timer=setTimeout(()=>show(b),400);}});
    document.addEventListener('focusout',hide);document.addEventListener('pointerdown',hide);window.addEventListener('resize',hide);document.addEventListener('scroll',hide,true);
  }

